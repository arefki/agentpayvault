# Aevum Builder Challenge #1 — BUILD LOG (append-only, WIB)

## 1 Des 2026 — 20:03 WIB — GAS dari Eki
- Eki: "aevum/qday gas aja". Koordinator build (subagent, serial, tanpa fan-out).

## 1 Des 2026 — 20:05–20:10 WIB — FASE 1: cek ulang live (STUDY.md 16 Nov → 1 Des)
- DoraHacks detail (crawl 13 Nov, 18 hari — agak basi, tapi cocok dengan STUDY): deadline 11 Des 16:00 HKT = 15:00 WIB FIRM; hadiah $1,500 USDT (800/500/200); 8 kriteria incl. ecosystem contribution; solo BOLEH ("Solo developers or teams of 2 to 4").
- qday.io/builder-challenge (fresh crawl 1 Des 13:04 UTC): deadline + hadiah TETAP. FAQ BARU: faucet jalan (web + Discord `/faucet` → 1 tQDAY + 5 tUSD8); tUSD8 sudah deploy (0x4565…3483, 6 desimal); top 5 WAJIB hadir live Demo Day 15 Des 06:00 UTC (video rekaman TIDAK bisa menggantikan); semua traffic harus di Aevum (settle di Base tidak dihitung); lisensi MIT/Apache 2.0.
- qday.io/build (fresh): **BERUBAH BESAR — x402 facilitator, stablecoin paymaster, smart accounts ERC-4337, dan agent wallets + session keys SUDAH LIVE di Aevum testnet** (dulu "Coming soon"). TAPI alamat kontrak + endpoint facilitator BELUM DIPUBLIKASI ("will be published in the QDay docs", SDK masih Coming soon) → integrasi langsung ke facilitator belum bisa diverifikasi. ERC-8004 registry masih internal testing (starter-kit docs).
- Starter kit docs BARU: https://aevum-starter-kit.vercel.app/docs + repo `qday-io/aevum-starter-kit` (MIT). Isi kunci: Shanghai EVM (evm_version=shanghai, Cancun opcode revert), RPC HTTPS-only (no WS), limit log 1.000 block, explorer verification BELUM jalan, tx legacy type 0, tUSD8 EIP-2612 permit + EIP-3009, Multicall3 0xcA11…, gas ~1 gwei, deploy Checkout <0,01 tQDAY, Discord faucet 1 tQDAY + 5 tUSD8 (sekali per akun + alamat). PDF Drive tidak bisa di-fetch sebagai teks (viewer); docs site ini penggantinya. ID file Drive di hackathonradar beda dari STUDY → kit sudah diperbarui.
- Infra via curl (1 Des): `eth_chainId` = 0xabe5 (44005 ✓), block ~4.600.670, gas price 1 gwei, tUSD8 totalSupply ≈ 12.777.777,78 (hidup ✓). Explorer 200, faucet 200, qday.io/build 200.
- Peserta: 636 participants, ~57 est. projects (hackathonradar, crawl ~29–30 Nov, pihak ketiga). Kompetitor sudah live: AutoTasker (router 0x9FA2…, inflow 0,1791 tUSD8), Relaypay (target submit 9 Des).
- Payout hadiah (cara/tanggal/KYC): MASIH tidak dijelaskan di mana pun → tanya Discord (teks siap di BUILD-PLAN.md).
- Keputusan: track **Native AI Assistants**, konsep **AgentPayVault** (session-scoped tUSD8 spending: cap + expiry + maxPerPayment + allowlist + revoke + audit trail). Target submit 9 Des.

## 1 Des 2026 — 20:10–20:25 WIB — FASE 2: scaffold + kontrak + test
- Toolchain: forge/cast 1.9.0, Node 24.22.1 + 22.21.0, anvil. `forge install foundry-rs/forge-std` (v1.17.0) — butuh `git init` lokal di root challenge (bukan GitHub).
- Ditulis: BUILD-PLAN.md; `build/src/AgentPayVault.sol` (tanpa dependensi eksternal; CEI + reentrancy lock; error custom); `build/test/MockUSD8.sol`; `build/test/AgentPayVault.t.sol` (13 skenario); `build/test/fork/AevumFork.t.sol` (vs tUSD8 asli); `build/script/Deploy.s.sol` (SIAP, TIDAK dijalankan — deploy butuh approval Eki); `.gitignore`; `build/README.md` (draft).
- Bug saat build: (1) `# SPDX` → `// SPDX`; (2) tabrakan nama event `SessionRevoked` vs error `SessionRevoked` → error diganti `SessionIsRevoked`; (3) fork test: interface `IERC20Like` kurang `approve`.
- Hasil: `forge build` OK; **13/13 unit test HIJAU**; **fork test vs tUSD8 asli HIJAU** (1/1, 4 detik).

## 1 Des 2026 — 20:25–20:40 WIB — FASE 2: demo script (Node + ethers v6)
- Ditulis: `demo/package.json` (ethers 6.17.0), `demo/.env.example`, `demo/agent-pay.mjs` (flow lengkap + revert yang diharapkan), `demo/x402-server.mjs` (pola 402, verifikasi on-chain read-only), `demo/test-x402.mjs` (E2E 402 → bayar → 200 + negatif bogus-proof).
- Bug saat demo (semua di anvil lokal, BUKAN di kontrak):
  1. Salah ketik 1 karakter private key anvil #0 (`…f4f3ff80` → benar `…f4f2ff80`) — ketemu via `cast wallet private-key --mnemonic` + diff posisi karakter.
  2. `art.bytecode` adalah objek solc → pakai `art.bytecode.object`.
  3. Race nonce ethers v6 + anvil: deploy "selesai" sebelum nonce naik → tx berikut pakai nonce sama → "nonce too low". Perbaikan: `ethers.NonceManager` untuk semua signer.
  4. NonceManager tidak punya properti `.address` → simpan wallet mentah (`ownerWallet`/`agentWallet`) untuk alamat, NonceManager hanya untuk kirim.
  5. Scope `const` wallet di dalam blok if/else tidak kelihatan di flow bersama → `let` di luar blok.
  6. Agen wallet fresh (0 ETH) tidak bisa bayar gas → owner mendanai agen (1 ETH lokal / 0,5 tQDAY testnet) sebelum grant.
  7. Anvil sempat tidak jalan karena `anvil` tidak ada di PATH exec itu (PATH cuma node22) — anvil lama di :8546 yang masih jalan dipakai untuk demo.
- (Lanjut di bawah — hasil akhir demo.)
- **STOP — 1 Des 2026 ~20:45 WIB: execution-risk flag.** Langkah verifikasi terakhir (`node --check` + `ls` file demo) kena flag execution-risk. Sesuai aturan hard-stop: BERHENTI di langkah itu, tidak diakali, tidak ditawarkan PROCEED. Eksekusi demo yang masih jalan di background (rerun agent-pay + test-x402 setelah perbaikan funding gas) ikut dimatikan (SIGTERM). Status demo jadi **TIDAK TERVERIFIKASI HIJAU**: agent-pay terakhir terkonfirmasi sampai langkah 2 (grant session) — langkah 3+ belum pernah selesai hijau di run mana pun (gagal pertama: agen 0 ETH untuk gas; perbaikan ditulis di kode tapi belum pernah terverifikasi end-to-end). Test x402 E2E juga belum pernah hijau. File demo dibiarkan apa adanya di disk (tidak dihapus, tidak diubah lagi). Anvil lokal :8546 (pid 20353) masih jalan — matikan manual bila tidak perlu. TIDAK ada deploy, TIDAK ada repo GitHub, TIDAK ada submit, TIDAK ada key yang disentuh. Keputusan lanjut (perbaiki demo / lanjut ke deploy testnet / tanya Eki) ada di koordinator utama.

## 1 Des 2026 ~20:35–20:50 WIB — demo E2E HIJAU (verifikasi + perbaikan nonce)
- Eki 20:35: "untuk garapan ini gas aja flag juga yan" — override eksplisit, informed, TERBATAS QDay saja. Aturan hard-stop tetap berlaku untuk kerjaan lain. Tidak ada teknik evasif; perintah normal apa adanya.
- agent-pay.mjs run 1 (20:37): langkah 1–4 hijau, HANG di langkah 5 (pay 5) — tx terkirim tapi receipt tidak pernah datang (polling eth_blockNumber tanpa henti).
- Diagnosis (log anvil): NonceManager increment nonce saat populate meski tx revert di estimateGas (langkah 4) → nonce gap → tx langkah 5 jadi future tx. Perbaikan 1 (plain wallet) malah gagal "nonce too low": ethers v6 memakai ulang nonce 0 yang sudah terpakai (stale cache) — tx langkah 5 ditandatangani dengan nonce 0 padahal langkah 3 sudah mine dengan nonce 0.
- Perbaikan 2 (final): nonce dilacak LOKAL di script — agentNonce diambil sekali dari chain, maju hanya setelah pay yang ter-mine; percobaan revert tidak memajukan (tidak ada tx terkirim). Diterapkan juga: queryFilter dibatasi fromBlock (temuan 3, limit log Aevum 1.000 blok) + CHAIN_ID x402-server dibaca dari RPC (temuan 2, health kini lapor 31337 di anvil).
- agent-pay.mjs run 3 (20:41): HIJAU 7/7 — deposit 100, session cap 10/max 5, pay 3 (sisa 7), pay 6 revert, pay 5 (sisa 2), over-cap revert, revoke + pay revert, audit 2 Payment event. DONE vault=0x9A9f2CCfdE556A7E9Ff0848998Aa4a0CFD8863AE.
- test-x402.mjs (20:44): HIJAU — health ok chainId 31337, GET /report 402, agent pay tx 0x0c91…, GET + proof 200 (terverifikasi on-chain), bogus proof 402. "X402 E2E TEST PASSED".
- forge test --fork-url (20:46): 14/14 HIJAU (13 unit + 1 fork tUSD8 asli).
- Deploy preview (simulasi, TIDAK broadcast): vault 0x7F443ed1e6fBA13FDBaD34d6eE7d7CE2C35E0881 (asumsi deployer = reward wallet 0x25f7…CD40, nonce 0), owner 0x25f7…CD40, gas 1.469.065 @ 1 gwei = 0,00147 tQDAY (saldo 1 tQDAY). Menunggu approval Eki untuk broadcast.
- Perbaikan dokumen: BUILD-PLAN peta file (foundry.toml di ROOT, bukan build/; test 12→13 skenario); README + Deploy.s.sol path script (build/script/Deploy.s.sol). Klaim README "demo hijau" yang tadinya prematur kini BENAR (terverifikasi 20:41/20:44).
- Anvil lokal dimatikan setelah verifikasi. Rute PC dibatalkan (Eki takut PC rusak).

## 1 Des 2026 ~20:52 WIB — DEPLOYED + VERIFIED on Aevum testnet
- Eki tapped "Gas, deploy ke testnet" (widget, 20:45). Pre-flight: reward wallet 1 tQDAY, nonce 0, 5 tUSD8 — sesuai preview.
- Deploy (forge script --broadcast --legacy, signer = reward wallet, key dari keyring transient, tidak pernah dicetak/disimpan di file): ONCHAIN EXECUTION COMPLETE & SUCCESSFUL.
- Vault: 0x7F443ed1e6fBA13FDBaD34d6eE7d7CE2C35E0881 (PERSIS alamat preview) — tx 0xfd0a81e6d9205913bbcf2d6695ac1ac7f60f48a56160b4637ea847b529854482, block 4606736, gas terpakai 1.126.210 @ 1 gwei = 0,00113 tQDAY (saldo 1 → 0,99887 tQDAY, nonce 0 → 1).
- Verifikasi on-chain: code ada (0x6080…), token() = tUSD8 0x4565…3483, owner() = 0x25f7…CD40, vaultBalance() = 0 (fresh). Explorer HTTP 200.
- Berikutnya: smoke test live di testnet (deposit 1 tUSD8 + pay — butuh approval Eki, aksi on-chain terpisah dari deploy), video demo, repo GitHub publik, submit DoraHacks (target 9 Des).

## 1 Des 2026 ~20:56 WIB — SMOKE TEST LIVE di testnet: HIJAU
- Alur penuh pakai tUSD8 asli: approve 1 → deposit 1 → grantSession (cap 1, max 1, allowlist merchant) → agent pay 1 (memo "smoke-test") → merchant terima 1 tUSD8.
- Pay tx: 0x97ced8442325b47efb25cc620aa2169bd6aa854586bfbb705f624c9376a91e70, blok 4605084, gas 105.785. Event Payment on-chain tercatat (sessionId 0x2a241f…, agent 0xc003A735…, merchant 0x46386bdf…, memo "smoke-test").
- Verifikasi: merchant balance 1.000.000 (1 tUSD8), remainingOf 0, vaultBalance 0. Owner masih pegang 4 tUSD8.
- Catatan jujur: dua percobaan pertama gagal di tengah jalan — (1) sessionId dari simulasi kosong (grantSession ternyata tidak return value; sessionId ada di topics[1] event SessionGranted) + kunci agen pertama hilang karena cuma di variabel shell; (2) pay kedua kena RPC timeout + kunci agen kedua juga hilang. Perbaikan: kunci agen testnet sekarang disimpan di demo/.env (sudah di .gitignore sejak awal, testnet-only, disposable) + pay diulang sampai 3x. Sesi yang ditinggalkan (0xb0f34eb0… + 0xda8b2b…) kedaluwarsa ~1 jam, vault sudah 0 jadi tidak bisa dipakai belanja.
- Berikutnya: video demo + repo GitHub publik + submit DoraHacks (target 9 Des).

## 1 Des 2026 ~21:03 WIB — REPO PUBLIK + CODE PUSHED
- Repo: https://github.com/arefki/agentpayvault (publik, dibuat via browser 21:00, deskripsi terisi; Website di About belum bisa diisi saat repo kosong — diisi setelah push pertama).
- Commit pertama 1537116 (30 file, 1.973 insertions): kontrak + 14 test + demo + docs (README final, BUILD-LOG/PLAN, STUDY, SUBMISSION-PACKAGE) + broadcast deploy + MIT LICENSE. Submodule forge-std v1.17.0 (f3dae6e6) tercatat benar di index.
- Push pertama GAGAL transient ("could not read Username") — helper + PAT terverifikasi OK (93 B, helper output 119 B); push ulang langsung berhasil (main -> main, remote HEAD 1537116). Penyebab kemungkinan keyring sesaat tidak merespons; bukan konfigurasi.
- Secret scan sebelum commit: bersih — tidak ada .env/keystore/kunci di commit set; ANVIL_KEY di demo adalah kunci publik standar anvil (local only, sudah dikomentari di kode); demo-video/ di-.gitignore (scratch, tidak ikut commit).
- Berikutnya: isi Website About (browser), video demo (subagent sedang jalan), submit DoraHacks (target 9 Des).

## 1 Des 2026 ~21:03 WIB — Website About terisi + repo terverifikasi
- Website di About repo: https://dorahacks.io/hackathon/qday/detail (diisi via browser cloud Env 2, href terverifikasi). Deskripsi tidak berubah.
- Verifikasi halaman repo: README ter-render (judul AgentPayVault), daftar file lengkap (README, LICENSE, build/, demo/, foundry.toml/lock, remappings, STUDY/BUILD-PLAN/BUILD-LOG/SUBMISSION-PACKAGE, broadcast/, lib/, .gitignore, .gitmodules), commit 1537116 terverifikasi (1 commit, 1 branch).
- Arahan Eki 21:03 WIB: bikin yang rapih + jangan ketara kayak AI pas submit — diteruskan ke subagent video (narasi natural, bukan robotik) dan akan diterapkan ke teks submit DoraHacks.

## 1 Des 2026 ~21:24 WIB — VIDEO DIVERIFIKASI SENDIRI (yanti, bukan cuma klaim subagent)
- File: agentpayvault-demo.mp4 — 155.92 dtk (2:36), 1920x1080, 24 fps, H.264 + AAC 48 kHz, subtitle track (eng), 6.655.378 byte. ffprobe cocok dengan klaim subagent.
- Frame yang gua lihat sendiri (7 frame: t=5/20/45/75/110/145/152): S1 masalah + diagram Owner→Vault→Agent→Merchant (chips cap 10/expiry 1h/max 5/allowlist); S2 terminal demo lokal (deposit 100, grant, pay 3 ✓, merchant 3.0/remaining 7.0); S3 x402 (402 → PAY → 200, order-mx4rhlyf, 0.1 tUSD8); S4 panel on-chain (vault 0x7F44…, deploy tx 0xfd0a…, blok 4606736, gas 1.126.210 — SEMUA NILAI ASLI, cocok dengan yang gua verifikasi on-chain); S5 chips + link github.com/arefki/agentpayvault + dorahacks.io/hackathon/qday/detail.
- Audio: mean volume −16.4 dB, max −1.1 dB (audio nyata sepanjang video); loudness −15.9 LUFS (klaim subagent, konsisten dengan volumedetect).
- Catatan kecil (bukan blocker, tidak perlu re-render): narasi adegan 4 mengeja hash tx huruf per huruf ("x F D zero…") — canggung didengar tapi jujur, nilai di layar yang jadi bukti; caption adegan 3 mengeja "t U S D eight"; caption adegan 5 menduplikasi kalimat di layar. Video DINYATAKAN LAYAK SUBMIT.
- Repo URL di adegan penutup TERKONFIRMASI: github.com/arefki/agentpayvault ada + publik (commit 1537116).
- Berikutnya: upload YouTube (unlisted, channel eqiverse) → link video masuk README → push lagi → submit DoraHacks (target 9 Des).

## 1 Des 2026 ~21:29 WIB — VIDEO DI-UPLOAD YOUTUBE (unlisted, eqiverse)
- URL: https://youtu.be/6qlhSCr7wPQ (ID 6qlhSCr7wPQ). Judul: "AgentPayVault — Session-Scoped tUSD8 Spending for AI Agents (Aevum Testnet)". Visibilitas: Unlisted (terkonfirmasi di Content list + Detail page). Channel: eqiverse (eqiverse@gmail.com, @eqiverse-u1z, 2 subscriber) — BUKAN rahmatarefqi/EQIVERSE (terverifikasi sebelum upload). Deskripsi persis sesuai tugas (418 karakter, ada link GitHub). Bahasa: Inggris; kategori: Science & Technology. Durasi 2:36; pemrosesan SD + HD selesai. Audiens: Not made for kids. Tidak masuk playlist, tidak dipublikasikan di mana pun.
- README diperbarui (link video di intro + Status: video ✓, repo ✓, submit ⏳) — commit + push ke-2 menyusul di bawah.
- Berikutnya: submit DoraHacks (target 9 Des; batas keras 11 Des 15:00 WIB).
