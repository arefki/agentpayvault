// agent-pay.mjs — end-to-end AgentPayVault demo.
// LOCAL mode (default): starts against a local anvil, deploys MockUSD8 +
// AgentPayVault from the compiled artifacts, then runs the full agent flow:
//   deposit -> grant session -> pay (ok) -> pay over cap (fails) ->
//   pay after revoke (fails) -> audit events.
// AEVUM mode: attach to an already-deployed vault on Aevum testnet
// (MODE=aevum, RPC_URL, TOKEN, VAULT, OWNER_KEY, AGENT_KEY in .env).
// Keys are read from env only. Never commit .env. Testnet keys only.
//
// Local anvil account 0 key below is anvil's PUBLIC default test key
// (well-known, funds only exist on a local anvil). Local use only.

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { ethers } from "ethers";

// NonceManager: anvil + ethers v6 can race on automatic nonce fetching
// (deploy "resolves" before the nonce advances, next tx reuses the nonce).
// Serializing nonces locally makes the demo deterministic.
// NOTE: NonceManager is used ONLY for the owner (whose txs all succeed).
// The agent's nonce is tracked LOCALLY instead (see agentNonce below):
// the demo deliberately includes REVERTING pays (over-limit / over-cap /
// after-revoke). A NonceManager consumes the nonce at populate time even
// when the tx reverts during gas estimation, so the next real pay gets a
// nonce gap and hangs forever waiting for its receipt — and a plain
// wallet is no better: ethers v6 reuses a stale cached nonce across
// sequential contract calls on anvil (observed 1 Dec: the step-5 pay
// was signed with nonce 0 after step-3 had already mined with nonce 0,
// rejected "nonce too low"). Sequential awaits make a locally tracked
// nonce correct here: it advances only after a mined pay, and a
// reverting attempt sends no tx so it must NOT advance.
const nm = (w) => new ethers.NonceManager(w);

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

// --- tiny .env loader (no dependency) ---
for (const f of [join(__dirname, ".env")]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

const MODE = process.env.MODE || "local";
const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const ANVIL_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // anvil account 0, PUBLIC test key, local only
const fmt = (n) => (Number(n) / 1e6).toFixed(6); // tUSD8: 6 decimals

const provider = new ethers.JsonRpcProvider(RPC_URL);

function artifact(name) {
  const p = join(ROOT, "build", "out", `${name}.sol`, `${name}.json`);
  return JSON.parse(readFileSync(p, "utf8"));
}

async function main() {
  console.log(`== AgentPayVault demo [mode=${MODE}] rpc=${RPC_URL} ==`);
  const net = await provider.getNetwork();
  console.log(`chainId=${net.chainId} block=${await provider.getBlockNumber()}`);

  let token, vault, owner, agent, ownerWallet, agentWallet;
  let agentNonce = 0; // tracked locally — see the NonceManager note above
  // queryFrom bounds the step-7 event query (Aevum caps log queries at
  // 1,000 blocks; an unbounded queryFilter fails there).
  let queryFrom = 0;
  // merchant is just a payee address; use a fresh random address each run
  const merchant = { address: ethers.Wallet.createRandom().address };

  if (MODE === "local") {
    ownerWallet = new ethers.Wallet(ANVIL_KEY, provider);
    owner = nm(ownerWallet);
    agentWallet = ethers.Wallet.createRandom().connect(provider);
    agent = agentWallet; // plain wallet — see NonceManager note above
    agentNonce = await provider.getTransactionCount(agentWallet.address, "latest"); // fresh wallet: 0
    console.log(`owner=${ownerWallet.address} (anvil #0)`);
    console.log(`agent=${agentWallet.address} (fresh random)`);
    await (await owner.sendTransaction({ to: agentWallet.address, value: ethers.parseEther("1") })).wait();
    console.log(`agent funded with 1 ETH for gas`);
    console.log(`merchant=${merchant.address}`);
    const mock = artifact("MockUSD8");
    const vaultArt = artifact("AgentPayVault");
    const MockF = new ethers.ContractFactory(mock.abi, mock.bytecode.object, owner);
    token = await MockF.deploy();
    await token.waitForDeployment();
    console.log(`MockUSD8 deployed: ${await token.getAddress()}`);
    await (await token.mint(ownerWallet.address, 1_000_000_000000n)).wait(); // 1,000,000 tUSD8
    const VaultF = new ethers.ContractFactory(vaultArt.abi, vaultArt.bytecode.object, owner);
    vault = await VaultF.deploy(await token.getAddress(), ownerWallet.address);
    await vault.waitForDeployment();
    console.log(`AgentPayVault deployed: ${await vault.getAddress()}`);
    queryFrom = await provider.getBlockNumber();
  } else {
    if (!process.env.TOKEN || !process.env.VAULT || !process.env.OWNER_KEY || !process.env.AGENT_KEY) {
      throw new Error("AEVUM mode needs TOKEN, VAULT, OWNER_KEY, AGENT_KEY in .env");
    }
    ownerWallet = new ethers.Wallet(process.env.OWNER_KEY, provider);
    owner = nm(ownerWallet);
    agentWallet = new ethers.Wallet(process.env.AGENT_KEY, provider);
    agent = agentWallet; // plain wallet — see NonceManager note above
    agentNonce = await provider.getTransactionCount(agentWallet.address, "latest");
    const vaultArt = artifact("AgentPayVault");
    token = new ethers.Contract(process.env.TOKEN, ["function balanceOf(address) view returns (uint256)", "function approve(address,uint256) returns (bool)", "function decimals() view returns (uint8)"], provider);
    vault = new ethers.Contract(process.env.VAULT, vaultArt.abi, provider);
    console.log(`owner=${ownerWallet.address} agent=${agentWallet.address} merchant=${merchant.address}`);
    await (await owner.sendTransaction({ to: agentWallet.address, value: ethers.parseEther("0.5") })).wait();
    console.log(`agent funded with 0.5 tQDAY for gas`);
    console.log(`token=${process.env.TOKEN} vault=${process.env.VAULT}`);
    queryFrom = await provider.getBlockNumber();
  }

  // Agent pays go through this helper so the nonce advances only after a
  // mined pay. Reverting attempts call pay() directly with the current
  // agentNonce and must NOT advance it (no tx was sent).
  async function agentPay(sessionId, payee, amount, memo) {
    const tx = await vault.connect(agent).pay(sessionId, payee, amount, memo, { nonce: agentNonce });
    const rc = await tx.wait();
    agentNonce += 1;
    return rc;
  }

  const vaultAddr = await vault.getAddress();
  const tokenAddr = await token.getAddress();
  console.log(`\n-- 1. owner deposits 100 tUSD8 --`);
  const tokenOwner = token.connect(owner);
  await (await tokenOwner.approve(vaultAddr, 100_000000n)).wait();
  await (await vault.connect(owner).deposit(100_000000n)).wait();
  console.log(`vault balance: ${fmt(await vault.vaultBalance())} tUSD8`);

  console.log(`\n-- 2. owner grants agent a session: cap 10, max/pay 5, expiry +1h, allowlist=[merchant] --`);
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const tx = await vault.connect(owner).grantSession(agentWallet.address, 10_000000n, expiresAt, 5_000000n, [merchant.address]);
  const rc = await tx.wait();
  const grantLog = rc.logs.map((l) => { try { return vault.interface.parseLog(l); } catch { return null; } }).find((p) => p?.name === "SessionGranted");
  const sessionId = grantLog.args.sessionId;
  console.log(`sessionId=${sessionId}`);

  console.log(`\n-- 3. agent pays merchant 3 tUSD8 ("api-call #1") --`);
  await agentPay(sessionId, merchant.address, 3_000000n, "api-call #1");
  console.log(`merchant balance: ${fmt(await token.balanceOf(merchant.address))} tUSD8`);
  console.log(`remaining budget: ${fmt(await vault.remainingOf(sessionId))} tUSD8`);

  console.log(`\n-- 4. agent tries to pay 6 tUSD8 (over maxPerPayment 5) — must FAIL --`);
  try {
    await (await vault.connect(agent).pay(sessionId, merchant.address, 6_000000n, "too big", { nonce: agentNonce })).wait();
    console.log("!! UNEXPECTED: over-limit payment went through");
  } catch (e) {
    console.log(`reverted as expected: ${String(e.shortMessage || e.message).slice(0, 120)}`);
  }

  console.log(`\n-- 5. agent pays 5 tUSD8 ("api-call #2"), then tries 3 more (over cap 10) — must FAIL --`);
  await agentPay(sessionId, merchant.address, 5_000000n, "api-call #2");
  console.log(`remaining budget: ${fmt(await vault.remainingOf(sessionId))} tUSD8`);
  try {
    await (await vault.connect(agent).pay(sessionId, merchant.address, 3_000000n, "over cap", { nonce: agentNonce })).wait();
    console.log("!! UNEXPECTED: over-cap payment went through");
  } catch (e) {
    console.log(`reverted as expected: ${String(e.shortMessage || e.message).slice(0, 120)}`);
  }

  console.log(`\n-- 6. owner revokes the session; agent payment must FAIL --`);
  await (await vault.connect(owner).revokeSession(sessionId)).wait();
  try {
    await (await vault.connect(agent).pay(sessionId, merchant.address, 1_000000n, "after revoke", { nonce: agentNonce })).wait();
    console.log("!! UNEXPECTED: payment after revoke went through");
  } catch (e) {
    console.log(`reverted as expected: ${String(e.shortMessage || e.message).slice(0, 120)}`);
  }

  console.log(`\n-- 7. audit trail (Payment events) --`);
  const payments = await vault.queryFilter(vault.filters.Payment, queryFrom);
  for (const ev of payments) {
    console.log(`  Payment session=${String(ev.args.sessionId).slice(0, 10)}… payee=${ev.args.payee} amount=${fmt(ev.args.amount)} memo="${ev.args.memo}" remaining=${fmt(ev.args.remaining)} tx=${ev.transactionHash}`);
  }
  console.log(`\nDONE. vault=${vaultAddr} token=${tokenAddr}`);
}

main().catch((e) => { console.error("DEMO FAILED:", e.shortMessage || e.message); process.exit(1); });
