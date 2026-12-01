// test-x402.mjs — end-to-end test of the x402-pattern server against a local anvil.
// Spawns x402-server.mjs as a child process, then:
//   GET /report            -> expect 402 with orderId
//   agent pays via vault   -> real on-chain Payment event
//   GET /report + proof    -> expect 200 with content
// Run: anvil must be up first (anvil --hardfork shanghai --port 8545),
// then: node test-x402.mjs
// Uses anvil's PUBLIC default test key for the owner (local only).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { spawn } from "node:child_process";
import { ethers } from "ethers";

// NonceManager: anvil + ethers v6 can race on automatic nonce fetching
// (deploy "resolves" before the nonce advances, next tx reuses the nonce).
// Serializing nonces locally makes the demo deterministic.
const nm = (w) => new ethers.NonceManager(w);

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const ANVIL_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // anvil account 0, PUBLIC test key, local only

const provider = new ethers.JsonRpcProvider(RPC_URL);
const artifact = (n) => JSON.parse(readFileSync(join(ROOT, "build", "out", `${n}.sol`, `${n}.json`), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const ownerWallet = new ethers.Wallet(ANVIL_KEY, provider);
  const owner = nm(ownerWallet);
  const agentWallet = ethers.Wallet.createRandom().connect(provider);
  const agent = agentWallet; // plain wallet — one pay only, explicit nonce below (same nonce note as agent-pay.mjs)
  await (await owner.sendTransaction({ to: agentWallet.address, value: ethers.parseEther("1") })).wait();
  console.log(`agent ${agentWallet.address} funded with 1 ETH for gas`);
  const payee = ethers.Wallet.createRandom().address;

  const MockF = new ethers.ContractFactory(artifact("MockUSD8").abi, artifact("MockUSD8").bytecode.object, owner);
  const token = await MockF.deploy();
  await token.waitForDeployment();
  await (await token.mint(ownerWallet.address, 1_000_000_000000n)).wait();
  const VaultF = new ethers.ContractFactory(artifact("AgentPayVault").abi, artifact("AgentPayVault").bytecode.object, owner);
  const vault = await VaultF.deploy(await token.getAddress(), ownerWallet.address);
  await vault.waitForDeployment();
  const vaultAddr = await vault.getAddress();
  const tokenAddr = await token.getAddress();
  await (await token.connect(owner).approve(vaultAddr, 100_000000n)).wait();
  await (await vault.connect(owner).deposit(100_000000n)).wait();
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const tx = await vault.connect(owner).grantSession(agentWallet.address, 10_000000n, expiresAt, 5_000000n, [payee]);
  const sessionId = (await tx.wait()).logs
    .map((l) => { try { return vault.interface.parseLog(l); } catch { return null; } })
    .find((p) => p?.name === "SessionGranted").args.sessionId;
  console.log(`vault=${vaultAddr} token=${tokenAddr} session=${sessionId.slice(0, 12)}… payee=${payee}`);

  const server = spawn(process.execPath, ["x402-server.mjs"], {
    cwd: __dirname,
    env: { ...process.env, RPC_URL, VAULT: vaultAddr, TOKEN: tokenAddr, PAYEE: payee, PRICE: "100000", PORT: "8787" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (d) => process.stdout.write("[server] " + d));
  server.stderr.on("data", (d) => process.stdout.write("[server:err] " + d));
  try {
    await sleep(1500);
    const h = await (await fetch("http://127.0.0.1:8787/health")).json();
    console.log("health:", JSON.stringify(h));
    if (!h.ok) throw new Error("health not ok");

    const r402 = await fetch("http://127.0.0.1:8787/report");
    const b402 = await r402.json();
    console.log(`GET /report -> ${r402.status} orderId=${b402.orderId} amount=${b402.amount}`);
    if (r402.status !== 402) throw new Error("expected 402");
    const orderId = b402.orderId;

    const payTx = await vault.connect(agent).pay(sessionId, payee, 100000n, `order:${orderId}`, { nonce: await provider.getTransactionCount(agentWallet.address, "latest") });
    const payRc = await payTx.wait();
    console.log(`agent paid, tx=${payRc.hash}`);

    const r200 = await fetch("http://127.0.0.1:8787/report", {
      headers: { "X-Payment-Proof": payRc.hash, "X-Session-Id": sessionId, "X-Order-Id": orderId },
    });
    const b200 = await r200.json();
    console.log(`GET /report + proof -> ${r200.status} ${JSON.stringify(b200).slice(0, 200)}`);
    if (r200.status !== 200) throw new Error("expected 200 after payment");

    // negative: bogus proof must 402 again
    const rBad = await fetch("http://127.0.0.1:8787/report", {
      headers: { "X-Payment-Proof": "0x" + "00".repeat(32), "X-Session-Id": sessionId, "X-Order-Id": orderId },
    });
    console.log(`GET /report + bogus proof -> ${rBad.status} (expect 402)`);
    if (rBad.status !== 402) throw new Error("expected 402 for bogus proof");
    console.log("X402 E2E TEST PASSED");
  } finally {
    server.kill();
  }
}

main().catch((e) => { console.error("X402 TEST FAILED:", e.message); process.exit(1); });
