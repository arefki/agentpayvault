# Aevum Builder Challenge #1 — BUILD PLAN (dibuat 1 Des 2026, GAS dari Eki 20:03 WIB)

## Fakta live (dicek ulang 1 Des 20:03–20:10 WIB — STUDY.md 16 Nov sudah 15 hari)

| Item | Status 16 Nov (STUDY) | Status 1 Des (cek ulang live) |
|---|---|---|
| Deadline submit | 11 Des 2026 15:00 WIB, FIRM | **TETAP** — DoraHacks + qday.io/builder-challenge (fresh crawl 1 Des 13:04 UTC) + starter-kit docs: 11 Des 16:00 HKT = 08:00 UTC = **15:00 WIB**. Judging 12–14 Des, Demo Day 15 Des 14:00 HKT. |
| Hadiah | $1,500 USDT (800/500/200) | **TETAP.** Cara/tanggal bayar + KYC **MASIH TIDAK DIJELASKAN** di sumber mana pun — tanya di Discord (teks siap di bawah). |
| Kriteria | 7 berbobot (QDay) vs 8 (DoraHacks) | **TETAP** — pakai 8 kriteria DoraHacks sebagai superset (tambah: Ecosystem contribution). Demo video: DoraHacks mewajibkan untuk SEMUA submission → buat video demo. |
| Tim | "up to 4" vs "2–4" inkonsisten | **SELESAI** — DoraHacks + FAQ QDay sama-sama bilang **solo BOLEH** ("Solo developers or teams of 2 to 4"). Submit solo atas nama Eki. |
| x402 / paymaster / ERC-4337 / agent wallets | "Coming soon" — mock | **BERUBAH — SUDAH LIVE di Aevum testnet** (qday.io/build, fresh 1 Des): x402 facilitator live; stablecoin paymaster live (untuk ERC-4337 smart wallets; MetaMask tetap bayar gas tQDAY); smart accounts ERC-4337 live (bundler + paymaster); agent wallets + session keys live. **TAPI: alamat kontrak + endpoint facilitator BELUM DIPUBLIKASI** ("will be published in the QDay docs", SDK masih Coming soon). Jadi integrasi langsung ke facilitator QDay **belum bisa diverifikasi** — bangun primitifnya di kontrak sendiri (on-chain, live), + implementasi pola x402 sendiri di demo server (diberi label jelas). |
| ERC-8004 registry | (tidak disebut) | **Masih internal testing, TIDAK terbuka untuk challenge ini** (starter-kit docs). Simpan mapping nama→alamat di kontrak sendiri; desain siap migrasi saat registry buka. |
| Explorer verification | — | **Belum jalan** (`forge verify-contract` gagal). Gantinya: alamat kontrak + link commit persis di README + submission. |
| Infra | RPC/explorer/faucet | **HIDUP, dicek via curl 1 Des**: `eth_chainId` = `0xabe5` (44005 ✓), block ~4.600.670, gas price 1 gwei, tUSD8 `totalSupply` = 12.777.777,78 (hidup ✓). Explorer 200, faucet 200, qday.io/build 200. |
| Starter kit | PDF Drive (V2) | **Docs site baru (lebih baru dari PDF): https://aevum-starter-kit.vercel.app/docs** + repo GitHub `qday-io/aevum-starter-kit` (MIT, boleh dipakai). PDF Drive tidak bisa di-fetch sebagai teks (viewer); docs site ini penggantinya. Catatan: ID file Drive di hackathonradar BERBEDA dari STUDY — kit sudah diperbarui sejak 16 Nov. |
| Peserta | 256 hackers (16 Nov) | **636 participants, ~57 est. projects** (hackathonradar, crawl ~29–30 Nov — pihak ketiga, bukan angka resmi DoraHacks). Lapangan tumbuh ~2,5×. |
| Kompetitor yang sudah live | — | **AutoTasker Hub** sudah deploy di testnet (router `0x9FA2…`, inflow 0,1791 tUSD8) + **Relaypay** (honyg143) target submit 9 Des. Target kita: **submit 9 Des** juga, jangan mepet deadline. |
| Aturan kunci (tetap) | — | Semua kontrak di Aevum testnet, test token only. Repo publik MIT/Apache 2.0. **DILARANG**: private key / .env / API key di repo atau riwayat commit. Semua traffic on-chain harus di Aevum (settle di Base tidak dihitung). Top 5 WAJIB hadir live di Demo Day 15 Des 06:00 UTC — video rekaman TIDAK bisa menggantikan. |

## Track + konsep final

**Track: Native AI Assistants.**

**Nama proyek: AgentPayVault** — "Session-scoped tUSD8 spending for AI agents" (dompet agen dengan batas belanja + expiry, on-chain).

**Masalah:** agen AI yang dibayar/dibelanjakan atas nama manusia tidak boleh pegang kunci owner dan tidak boleh belanja tanpa batas. Kalau kunci agen bocor atau agen ngawur (prompt injection), kerugian harus terbatas.

**Alur end-to-end (SATU flow):**
1. Owner (manusia) deposit tUSD8 ke vault.
2. Owner memberi session ke satu agen: `cap` (batas total), `expiresAt`, `maxPerPayment`, allowlist payee (opsional).
3. Agen membayar merchant lewat `pay(sessionId, payee, amount, memo)` — hanya dalam cap, sebelum expiry, dalam maxPerPayment, hanya ke payee yang diizinkan.
4. Owner bisa top-up cap, revoke session kapan saja, dan withdraw sisa dana.
5. Semua tercatat on-chain sebagai audit trail (`SessionGranted`, `Payment`, `SessionRevoked`, ...).
6. Lapisan x402-pola: server demo HTTP — `GET /report` → `402` + detail pembayaran → agen bayar via kontrak → retry dengan bukti tx → `200` + konten. (Implementasi pola x402 sendiri; facilitator QDay belum mempublikasi endpoint.)

**Kenapa menang (mapping kriteria):**
- Innovation (20): session-scoped agent wallet sebagai primitif pembayaran agen — bukan checkout biasa.
- Technical quality (15): smart account/session-key/spending-limit/expiry **diimplementasikan on-chain** (bukan mock), Shanghai-safe, teruji incl. fork test vs tUSD8 asli.
- Real-world utility (15): masalah nyata (agen belanja atas nama owner), jalur ke mainnet jelas.
- Safety/trust (15): least-privilege, cap, expiry, allowlist, revoke instan, audit trail, CEI + reentrancy lock.
- UX/presentation (15): demo script + UI sederhana, status/error jelas.
- Demo (10): video demo dengan tx hash + explorer link live.
- Documentation (10): README lengkap + diagram arsitektur + alamat testnet + langkah reproduksi.
- Ecosystem (8th): kode modular MIT, reusable (vault bisa dipakai track lain: payroll, invoice).

## LIVE vs MOCK — label jujur (wajib tampil di README + submission)

| Bagian | Status | Bukti |
|---|---|---|
| `AgentPayVault.sol` (session, cap, expiry, allowlist, revoke, audit trail) | **LIVE on-chain** (Aevum testnet, setelah deploy) | Kontrak + tx hash + explorer |
| Pembayaran tUSD8 asli (6 desimal, `0x4565…3483`) | **LIVE** | Fork test vs tUSD8 asli + demo di testnet |
| x402 facilitator QDay | **BELUM BISA — endpoint/alamat belum dipublikasi** | qday.io/build: "will be published" |
| Lapisan HTTP 402 di demo server | **Implementasi pola x402 sendiri** (bukan facilitator QDay) | Kode `demo/x402-server.mjs`, dilabeli di README |
| Stablecoin paymaster QDay | **Tidak dipakai** — demo bayar gas tQDAY (~1 gwei, murah) | — |
| ERC-8004 registry | **Tidak terbuka** (internal testing) | Registry agen di kontrak sendiri, siap migrasi |
| Smart account ERC-4337 QDay | **Tidak dipakai langsung** — session-key diimplementasikan di kontrak vault | — |

## Arsitektur

```
Owner (manusia, EOA testnet)
   │ deposit tUSD8 (approve + deposit)
   ▼
AgentPayVault (Aevum testnet, chain 44005)
   │ grantSession(agent, cap, expiresAt, maxPerPayment, payees[])
   │ pay(sessionId, payee, amount, memo)   ← agen (EOA testnet)
   │ revokeSession / topUpSession / withdraw
   ▼
Merchant / payee (tUSD8)          ← semua transfer tercatat on-chain
   │
Demo: agent-pay.mjs (Node + ethers v6) — loop agen: cek sisa budget → bayar → coba bayar over-cap (gagal) → revoke → audit events
      x402-server.mjs (Node http built-in) — 402 → bayar via vault → verifikasi tx → 200
```

## File

```
~/workspace/earning-push/qday-builder-challenge/
  STUDY.md            (jangan diubah — studi 16 Nov)
  BUILD-PLAN.md       (file ini)
  BUILD-LOG.md        (log progres, append)
  foundry.toml        (evm_version = "shanghai", optimizer on — di ROOT challenge, bukan di build/)
  build/              (Foundry project — dibuat di fase ini)
    src/AgentPayVault.sol
    test/MockUSD8.sol        (ERC-20 minimal 6 desimal, mintable — HANYA untuk test)
    test/AgentPayVault.t.sol (13 skenario, lihat bawah)
    test/fork/AevumFork.t.sol (fork test vs tUSD8 asli, deal cheatcode)
    script/Deploy.s.sol      (SIAP, TIDAK DIJALANKAN di fase ini — deploy butuh approval Eki)
    README.md                (draft)
    .gitignore               (tidak ada key/secret)
  demo/               (Node 22+, ethers v6 — dibuat di fase ini)
    agent-pay.mjs
    x402-server.mjs
    package.json
    .env.example      (placeholder saja, tanpa nilai)
```

## Kontrak — `AgentPayVault.sol` (ringkas)

- `deposit(uint256 amount)` — owner only, `transferFrom` tUSD8.
- `grantSession(agent, cap, expiresAt, maxPerPayment, payees[]) → sessionId` — owner only; `cap > 0`, `expiresAt > block.timestamp`; `sessionId = keccak256(owner, agent, nonce)`.
- `pay(sessionId, payee, amount, memo)` — hanya agen session itu; cek: tidak revoked, `block.timestamp < expiresAt`, `amount <= maxPerPayment`, `spent + amount <= cap`, payee di allowlist (jika allowlist diset), saldo vault cukup; update state DULU (CEI) lalu `transfer`; emit `Payment`.
- `revokeSession(sessionId)`, `topUpSession(sessionId, additionalCap)`, `withdraw(uint256 amount)` — owner only.
- View: `sessionOf(sessionId)`, `remainingOf(sessionId)`, `vaultBalance()`.
- Keamanan: CEI + lock reentrancy sederhana (tanpa OpenZeppelin — nol dependensi eksternal), `onlyOwner` hand-rolled, tidak ada `delegatecall`, tidak ada upgrade.
- EIP-3009 gasless (`payWithAuthorization` + relayer, pola starter kit) = **stretch goal** kalau waktu cukup, BUKAN inti.

## Test (Foundry, harus hijau semua)

Unit (`AgentPayVault.t.sol`, MockUSD8): deposit+grant+pay benar (saldo + spent + event); pay di atas cap → revert; pay setelah expiry → revert (warp); pay di atas maxPerPayment → revert; pay oleh bukan-agen → revert; pay ke payee di luar allowlist → revert; revoke → pay revert; topUp → cap baru berlaku; withdraw → dana kembali ke owner; deposit tanpa approval → revert; grant expiry lampau / cap 0 → revert; dua session independen (cap terpisah).

Fork (`AevumFork.t.sol`, `forge test --fork-url https://rpc-test.qday.info`): deal tUSD8 asli ke owner → deposit → grant → pay → saldo merchant bertambah (token asli, 6 desimal).

## Perintah kunci (Shanghai!)

```bash
export PATH="$HOME/.foundry/bin:$PATH"
forge build                    # foundry.toml: evm_version = "shanghai"
forge test                     # unit, lokal (anvil, tanpa network)
forge test --fork-url https://rpc-test.qday.info --match-path test/fork/*
anvil --fork-url https://rpc-test.qday.info --hardfork shanghai --chain-id 440050
```

## Timeline (target submit 9 Des — 2 hari sebelum deadline)

| Tanggal | Kerja |
|---|---|
| 1 Des (malam) | Fase 1 cek ulang live ✓ + BUILD-PLAN + kontrak + test hijau + demo script (fase ini) |
| 2–3 Des | Eki: join DoraHacks + Discord, tanya payout (teks di bawah); faucet tQDAY + tUSD8 (wallet testnet Eki) |
| 4–5 Des | Deploy testnet (SETELAH approval Eki) + verifikasi manual di explorer + kumpulkan tx hash |
| 6–7 Des | UI sederhana / rapikan demo + README final + diagram arsitektur |
| 8 Des | Rekam video demo + pitch (akun eqiverse, channel eqiverse) |
| 9 Des | Buat repo GitHub publik + submit DoraHacks (target) |
| 10–11 Des | Buffer — perbaikan terakhir; submit PALING LAMBAT 11 Des 12:00 WIB (jangan mepet 15:00, portal bisa lambat) |
| 15 Des | Demo Day — top 5 WAJIB hadir live (Eki sebagai presenter, yanti siapkan materi) |

## Langkah milik Eki (BELUM — butuh dia)

1. **Join DoraHacks** (akun dia, rahmatarefqi@gmail.com — akun Devpost/DoraHacks dia) + register ke hackathon 2442. Submission atas nama dia sebagai developer.
2. **Join Discord** https://discord.gg/bYPhjmrSfK + verifikasi ✅ di #verify + tanya payout (teks di bawah) + ambil faucet `/faucet` (1 tQDAY + 5 tUSD8).
3. **Wallet testnet**: siapkan SATU wallet khusus testnet (fresh MetaMask, BUKAN wallet utama) — alamatnya untuk faucet + deployer. Jangan pernah kirim private key/seed ke mana pun, termasuk ke yanti.
4. **Persetujuan deploy testnet**: deploy kontrak ke Aevum testnet (test token only, gas ~<0,01 tQDAY) — yanti tunjukkan preview (kontrak, alamat deployer, perkiraan gas) lalu Eki setujui eksplisit.
5. **Persetujuan repo GitHub + submit**: repo publik + submit di DoraHacks (akun dia).
6. **Demo Day 15 Des**: kalau masuk top 5, Eki hadir live (yanti siapkan materi + skrip presentasi).

## Teks pertanyaan Discord (siap copy-paste, bahasa Inggris)

> Hi QDay team! I'm building for the Aevum Builder Challenge #1 (solo, Native AI Assistants track). Quick questions about prizes before I go all-in:
> 1. How are the USDT prizes paid out (wallet transfer? which chain/network? to the wallet we register on DoraHacks?).
> 2. When are prizes distributed after Demo Day (Dec 15)? Is there a fixed payout date?
> 3. Is there any KYC / identity verification required to receive the prize? If yes, what documents, and when does it happen?
> 4. Are there any region restrictions for receiving prizes?
> Thanks a lot — and one more: the x402 facilitator + agent wallet contract addresses/endpoints — are they published anywhere yet, or still coming to the docs? 🙏

## Batas keras (dari perintah GAS)

- GRATIS + TESTNET ONLY. Tidak ada uang asli / pembelian / deposit / lock-up / layanan berbayar.
- JANGAN deploy on-chain di fase ini (siapkan script-nya saja). Deploy = preview + approval eksplisit Eki.
- JANGAN sentuh wallet/private key/mnemonic/kredensial apa pun. Jangan baca keyring. Alamat publik reward wallet `0x25f7b5812ff069c1D7b4682004a7A68964d8CD40` boleh dipakai sebagai alamat penerima test token (publik).
- JANGAN taruh private key / .env berisi secret / API key di repo atau riwayat commit.
- Execution-risk flag = HARD STOP permanen (berhenti di langkah itu, jangan diakali, jangan tawarkan PROCEED).
- Verifikasi sebelum klaim.
- Jangan kerjakan hal lain di luar challenge ini.
