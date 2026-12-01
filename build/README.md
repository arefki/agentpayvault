# AgentPayVault — session-scoped tUSD8 spending for AI agents

> Aevum Builder Challenge #1 (QDay) — **Native AI Assistants** track.
> One end-to-end flow: a human owner funds a vault with tUSD8, grants a
> time-bounded, capped spending session to an AI agent, and the agent pays
> merchants on-chain — never holding the owner's key, never spending past
> its budget.

**Demo video (2:36):** https://youtu.be/6qlhSCr7wPQ — problem, local demo,
x402 flow, verified on-chain deployment + live payment, and the closing
argument. Unlisted, channel eqiverse.

## The problem

AI agents that pay on a human's behalf must not hold the owner's key and
must not spend without limits. If an agent key leaks, or the agent is
tricked (prompt injection), the damage must be bounded.

## The flow

1. Owner deposits tUSD8 into `AgentPayVault`.
2. Owner grants a session to one agent: `cap` (total budget),
   `expiresAt`, `maxPerPayment`, and an optional payee allowlist.
3. The agent calls `pay(sessionId, payee, amount, memo)` — only inside
   its cap, before expiry, under the per-payment max, and only to an
   allowlisted payee.
4. The owner can top up the cap, revoke the session instantly, and
   withdraw remaining funds at any time.
5. Every action emits an event — a full on-chain audit trail.

A demo HTTP layer (`demo/x402-server.mjs`) shows the same vault behind an
x402-style flow: `GET /report` → `402` → agent pays via the vault →
retry with the tx hash → `200` with the content.

## LIVE vs MOCK — read this first

| Part | Status |
|---|---|
| `AgentPayVault.sol` (session, cap, expiry, allowlist, revoke, audit trail) | **LIVE on-chain** (Aevum testnet, after deploy) |
| Payments in real tUSD8 (`0x456569838f1d43009A91ebA4263147Afd7233483`, 6 decimals) | **LIVE** — fork test vs the real token passes |
| QDay x402 facilitator | **Not usable yet** — endpoints/addresses not published (qday.io/build, 1 Dec 2026) |
| HTTP 402 layer in `demo/` | **Own implementation of the x402 pattern**, clearly labelled — not the QDay facilitator |
| QDay stablecoin paymaster | **Not used** — demo pays gas in tQDAY (~1 gwei, cheap) |
| ERC-8004 registry | **Not open** (internal testing) — agent registry lives in the vault contract, ready to migrate |
| ERC-4337 smart accounts (QDay) | **Not used directly** — session keys are implemented in the vault contract |

## Contracts

- `build/src/AgentPayVault.sol` — the vault (no external dependencies,
  checks-effects-interactions + reentrancy lock, Shanghai-safe).
- Chain: Aevum testnet, **44005** (`0xABE5`). RPC: `https://rpc-test.qday.info`.
  tUSD8: `0x456569838f1d43009A91ebA4263147Afd7233483`.
- Deployed addresses (testnet, 1 Dec 2026 ~20:52 WIB — verified on-chain):
  - `AgentPayVault`: `0x7F443ed1e6fBA13FDBaD34d6eE7d7CE2C35E0881` — tx `0xfd0a81e6d9205913bbcf2d6695ac1ac7f60f48a56160b4637ea847b529854482`, block 4606736, gas 1,126,210 @ 1 gwei. Explorer: https://explorer-test.qday.info/address/0x7F443ed1e6fBA13FDBaD34d6eE7d7CE2C35E0881
  - Owner (reward wallet): `0x25f7b5812ff069c1D7b4682004a7A68964d8CD40` (1 tQDAY + 5 tUSD8 from faucet; 0.99887 tQDAY left after deploy gas)
  - Smoke test live (1 Dec 2026 ~20:56 WIB): agent paid 1 tUSD8 to a merchant via the vault (memo "smoke-test") — pay tx `0x97ced8442325b47efb25cc620aa2169bd6aa854586bfbb705f624c9376a91e70`, block 4605084; merchant balance verified 1 tUSD8, remainingOf 0, vaultBalance 0.

## Run it locally (no funds needed)

```bash
# 1. contracts: build + unit tests (local, no network)
export PATH="$HOME/.foundry/bin:$PATH"
forge build
forge test

# 2. fork test against the REAL tUSD8 on Aevum
forge test --fork-url https://rpc-test.qday.info --match-path "build/test/fork/*"

# 3. demo end-to-end on a local anvil (Shanghai rules, like Aevum)
anvil --hardfork shanghai --port 8545
cd demo && npm install
node agent-pay.mjs        # full agent flow incl. expected reverts
node test-x402.mjs        # 402 -> pay -> 200, plus a bogus-proof negative test
```

Notes: Aevum is **Shanghai** EVM — `evm_version = "shanghai"` in
`foundry.toml`; Cancun opcodes revert. The RPC is HTTPS-only (no
WebSocket); `eth_getLogs` is limited to 1,000 blocks. Transactions here
are legacy (type 0), like QDay's own faucet.

## Run it on Aevum testnet

```bash
# deploy (needs a TESTNET-ONLY deployer key in Foundry's keystore;
# never a main wallet; never paste a key into chat or a file)
export DEPLOY_OWNER=<owner address>
forge script build/script/Deploy.s.sol --rpc-url https://rpc-test.qday.info \
  --account aevum-deployer --broadcast --legacy

# demo against the deployed vault (keys from .env — see demo/.env.example)
cd demo && cp .env.example .env   # fill TOKEN, VAULT, OWNER_KEY, AGENT_KEY
MODE=aevum node agent-pay.mjs
```

Get test tokens: web faucet https://faucet.qday.info/en (5 tQDAY / 24h),
or the Discord `/faucet` (verified members: 1 tQDAY + 5 tUSD8).

## Project layout

```
build/src/AgentPayVault.sol   the vault
build/test/                   unit tests (13) + fork test (real tUSD8)
build/script/Deploy.s.sol     deploy script (prepared, run only on approval)
demo/agent-pay.mjs            agent flow demo (local anvil or Aevum)
demo/x402-server.mjs          x402-pattern HTTP server (own implementation)
demo/test-x402.mjs            end-to-end test of the 402 flow
STUDY.md / BUILD-PLAN.md / BUILD-LOG.md   study, plan, progress log
```

## Credits

- Built during the Aevum Builder Challenge #1 build window (16 Nov – 11 Dec 2026).
- Patterns learned from the official starter kit docs
  (https://aevum-starter-kit.vercel.app/docs, MIT): Shanghai rules,
  EIP-3009 gasless pattern, chunked log reading, legacy transactions.
  All contract code in `src/` is written fresh for this project.
- License: MIT.

## Status

- [x] Contract + 13 unit tests green
- [x] Fork test vs real tUSD8 green
- [x] Local demo (`agent-pay.mjs`) + x402-pattern E2E test green (verified 1 Dec 2026 20:41/20:44 WIB)
- [x] Testnet deploy (1 Dec 2026 ~20:52 WIB — vault `0x7F443ed1e6fBA13FDBaD34d6eE7d7CE2C35E0881`, tx `0xfd0a81e6…`, verified on-chain)
- [x] Live testnet smoke test (1 Dec 2026 ~20:56 WIB — agent paid 1 tUSD8 to a merchant, pay tx `0x97ced844…`, verified on-chain)
- [x] Video demo + pitch (1 Dec 2026 — 2:36, 5 scenes, verified; YouTube unlisted: https://youtu.be/6qlhSCr7wPQ)
- [x] Public GitHub repo (https://github.com/arefki/agentpayvault — commit 1537116, 30 files)
- [ ] DoraHacks submit (target 9 Dec 2026)
