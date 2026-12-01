// x402-server.mjs — a paid HTTP resource behind an x402-style flow.
// Own implementation of the x402 PATTERN (HTTP 402 -> pay -> retry with
// proof -> 200). This is NOT QDay's x402 facilitator: its endpoints and
// contract addresses are not published yet (qday.io/build, 1 Dec 2026).
// Settlement here is real and on-chain: the client pays through an
// AgentPayVault session on Aevum testnet (or a local anvil); this server
// only VERIFIES the payment on-chain (read-only, no keys).
//
// Flow:
//   GET /report                       -> 402 + {amount, token, payee, orderId, vault, chainId, memo}
//   client: vault.pay(sessionId, payee, amount, "order:<orderId>")
//   GET /report  + headers X-Payment-Proof: <txHash>, X-Session-Id: <sessionId>,
//                  X-Order-Id: <orderId>
//                                      -> server checks the tx receipt + Payment
//                                         event for that orderId -> 200 + content
//   GET /health                       -> 200 {ok, chainId, block}
//
// Env: RPC_URL, VAULT, TOKEN, PAYEE, PRICE (base units, default 100000 = 0.1 tUSD8), PORT.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
for (const f of [join(__dirname, ".env")]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const VAULT = (process.env.VAULT || "").toLowerCase();
const TOKEN = process.env.TOKEN || "";
const PAYEE = (process.env.PAYEE || process.env.MERCHANT || "").toLowerCase();
const PRICE = BigInt(process.env.PRICE || "100000"); // 0.1 tUSD8 (6 decimals)
const PORT = Number(process.env.PORT || "8787");
// Chain id is read from the RPC at startup (local anvil = 31337, Aevum
// testnet = 44005); falls back to 44005 if the RPC is unreachable.
// (It is only reported in /health and the 402 JSON — verifyPayment does
// not depend on it — but a hardcoded value is wrong on anvil.)
const CHAIN_ID = await rpc("eth_chainId", []).then((id) => parseInt(id, 16)).catch(() => 44005);

// Minimal JSON-RPC helper (no dependency).
async function rpc(method, params) {
  const r = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const j = await r.json();
  if (j.error) throw new Error(`RPC ${method}: ${j.error.message}`);
  return j.result;
}

// Verify a vault Payment for this order inside a tx receipt.
// Payment(bytes32,address,address,uint256,string,uint256):
//   topics[1]=sessionId, topics[2]=agent, topics[3]=payee;
//   data = amount (32B) + string offset/len + memo + remaining.
async function verifyPayment(txHash, sessionId, orderId) {
  const receipt = await rpc("eth_getTransactionReceipt", [txHash]);
  if (!receipt || receipt.status !== "0x1") return { ok: false, reason: "tx not found or failed" };
  if (receipt.to?.toLowerCase() !== VAULT) return { ok: false, reason: "tx not sent to the vault" };
  for (const log of receipt.logs || []) {
    if (log.address?.toLowerCase() !== VAULT) continue;
    const topics = log.topics || [];
    if (topics.length < 4) continue;
    if (topics[1]?.toLowerCase() !== sessionId.toLowerCase()) continue;
    // topics[3] is the payee address left-padded to 32 bytes; PAYEE is 20 bytes
    if (topics[3]?.toLowerCase() !== ("0x" + "0".repeat(24) + PAYEE.slice(2)).toLowerCase()) continue;
    const data = log.data || "0x";
    if (data.length < 66) continue;
    if (BigInt("0x" + data.slice(2, 66)) !== PRICE) continue;
    const raw = Buffer.from(data.slice(2), "hex").toString("utf8");
    if (!raw.includes(orderId)) continue;
    return { ok: true, txHash, blockNumber: receipt.blockNumber };
  }
  return { ok: false, reason: "no matching Payment event in tx" };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  res.setHeader("content-type", "application/json");
  if (url.pathname === "/health") {
    const block = await rpc("eth_blockNumber", []).catch(() => "0x0");
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, chainId: CHAIN_ID, block: parseInt(block, 16), vault: VAULT || null }));
    return;
  }
  if (url.pathname !== "/report") {
    res.writeHead(404);
    res.end(JSON.stringify({ error: "not found. try GET /report or /health" }));
    return;
  }
  const orderId = `order-${Date.now().toString(36)}`;
  const proof = req.headers["x-payment-proof"];
  const sessionId = req.headers["x-session-id"];
  const clientOrderId = req.headers["x-order-id"] ? String(req.headers["x-order-id"]) : null;
  if (proof && sessionId && clientOrderId) {
    try {
      const v = await verifyPayment(String(proof), String(sessionId), clientOrderId);
      if (!v.ok) {
        res.writeHead(402);
        res.end(JSON.stringify({ error: "payment not verified", reason: v.reason, amount: PRICE.toString(), token: TOKEN, payee: PAYEE, orderId, vault: VAULT, chainId: CHAIN_ID }));
        return;
      }
      res.writeHead(200);
      res.end(JSON.stringify({
        report: "AgentPayVault x402-pattern demo: payment verified on-chain.",
        paid: { txHash: proof, blockNumber: v.blockNumber, amount: PRICE.toString(), token: TOKEN },
        content: { title: "QDay Aevum agent-economy brief", body: "An AI agent paid 0.1 tUSD8 through a session-scoped vault (cap + expiry + allowlist) and got this report. No owner key was ever exposed." },
      }));
      return;
    } catch (e) {
      res.writeHead(502);
      res.end(JSON.stringify({ error: "verification failed", detail: String(e.message).slice(0, 200) }));
      return;
    }
  }
  res.writeHead(402);
  res.end(JSON.stringify({
    error: "Payment Required (x402 pattern — own implementation, not the QDay facilitator)",
    amount: PRICE.toString(),
    token: TOKEN,
    payee: PAYEE,
    orderId,
    vault: VAULT,
    chainId: CHAIN_ID,
    memo: `order:${orderId}`,
    howTo: "1) vault.pay(sessionId, payee, amount, 'order:<orderId>')  2) retry GET /report with headers X-Payment-Proof: <txHash>, X-Session-Id: <sessionId>, X-Order-Id: <orderId>",
  }));
});

server.listen(PORT, () => console.log(`x402-pattern demo server on :${PORT} (vault=${VAULT || "unset — set VAULT in .env"})`));
