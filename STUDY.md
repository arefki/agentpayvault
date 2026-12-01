# QDay Builder Challenge — Study Notes (FINAL)

- **Sumber:** user kirim link 2026-11-16 23:09 WIB — https://qday.io/builder-challenge
- **Order:** PELAJARI DULU, JANGAN DIKERJAIN dulu sampai paham betul; sekalian nunggu garapan yang lagi jalan selesai.
- **Status:** STUDI SELESAI 2026-11-16 ~23:13 WIB. Halaman resmi + DoraHacks + Starter Guide PDF + qday.io/build sudah dibaca penuh (browser task 23:09–23:13 WIB, read-only — TIDAK ada registrasi, akun, atau wallet connect). Menunggu perintah Eki sebelum ada eksekusi apa pun.

## Apa itu

**Aevum Builder Challenge #1** — hackathon online GRATIS untuk developer di seluruh dunia.
Bangun aplikasi pembayaran stablecoin yang praktis di **Aevum testnet** (testnet resmi QDay) memakai **tUSD8**, untuk manusia maupun agen AI.

**Deliverable:** SATU alur end-to-end — smart contract + antarmuka sederhana atau skrip + verified source code + demo singkat.
**Paket submission (DoraHacks + starter kit):** repo GitHub publik (kode bersih, mudah dibaca); bukti integrasi infrastruktur QDay (smart contract, ERC-8004, dapp QDay); deployment live / prototipe UI / image Docker; video pitch & demo; dokumentasi proyek (masalah, arsitektur, alur kerja inti, daftar teknologi).
**Top 5** diundang presentasi live 3–5 menit via video call di Demo Day.

**Track:** Invoice Payments, Payroll & Vesting, Crowdfunding, Confirmation of Payee, Decentralized Payments, Digital Ownership, Native AI Assistants, alat pembayaran bisnis lainnya (+ "Open Innovation" di starter kit).

## Timeline (terverifikasi dari halaman resmi; konversi WIB sudah dicek)

| Event | Waktu |
|---|---|
| Pra-registrasi DoraHacks | 4 Nov 2026, 13:00 WIB |
| Registrasi dibuka / kickoff | 16 Nov 2026, 13:00 WIB |
| Periode build | 16 Nov – 11 Des 2026 |
| **Submissions ditutup (FIRM — late not accepted)** | **11 Des 2026, 15:00 WIB** |
| Penjurian | 12–14 Des 2026 |
| Demo Day + pengumuman pemenang | 15 Des 2026, 13:00 WIB |

Saat dibaca (16 Nov ~23:10 WIB): DoraHacks menampilkan "24 days left for submission" dan **256 hackers** terdaftar.

## Hadiah (terverifikasi dari halaman resmi — angka $1,500 BENAR, "$2K" di hackathonradar salah)

- Total pool **$1,500 USDT** — 1st **$800**, 2nd **$500**, 3rd **$200**. USDT, BUKAN token QDay.
- Banner DoraHacks menyebut "USDT Prizes + bonus track" — TIDAK ada rincian bonus track di mana pun.
- **Cara/tanggal pembayaran TIDAK disebutkan** di halaman QDay, DoraHacks, maupun starter kit. Hanya: "prize distributions are subject to eligibility checks".
- Bonus non-uang: pemenang fast track ke mainnet builder program menjelang mainnet QDay (Februari 2027).

## Kelayakan

- Terbuka untuk semua orang ("Open to everyone"), solo atau tim, semua tingkat keahlian; tidak perlu pengalaman Web3/QDay.
- Tim: halaman QDay "Solo or teams up to 4"; DoraHacks/starter kit "solo atau tim 2–4 anggota" — INKONSISTEN, tanya panitia kalau ikut tim.
- TIDAK ada pembatasan wilayah, batas usia, atau KYC yang disebutkan.
- Yang dibutuhkan: registrasi DoraHacks, gabung Discord, wallet kripto (mis. MetaMask) untuk testnet; semua anggota tim harus terdaftar + dicantumkan.
- **Gratis, no entry fee.**
- Soal agen/AI: agen AI adalah yang DIBANGUN dan yang menjadi PENGGUNA (track Native AI Assistants; "for humans and AI agents") — TIDAK dinyatakan sebagai peserta yang bisa mendaftar sendiri. Peserta yang dimaksud = developer (manusia). Artinya: submission atas nama Eki sebagai developer, yanti yang build — sama seperti pola make.fun/Concordium. Perlu konfirmasi Eki soal ini sebelum submit.

## Aturan

- Semua kode dikembangkan SELAMA jendela build (16 Nov – 11 Des).
- Semua smart contract HARUS di Aevum testnet, test token only. "Only test tokens on Aevum Testnet. No tokens are issued or promised." (ditegaskan 2x).
- Repo publik, bisa dibuka tanpa login; TIDAK BOLEH ada private key, file .env, atau API key di repo maupun riwayat commit.
- README harus memungkinkan orang asing menjalankan proyek; kontrak di-deploy di testnet resmi (bukan jaringan lain); link video demo harus berfungsi tanpa login.
- Teknologi yang dicantumkan TIDAK wajib dipakai semua ("Use any stack. Use the tools you already know").
- Tidak boleh kode berbahaya / menyerang platform atau peserta lain.

## Kriteria penilaian (QDay + starter kit — 7 kriteria, total 100)

1. Innovation and Originality — **20**
2. Technical Quality and Platform Integration — **15**
3. Real-World Utility and Market Potential — **15**
4. Safety, Trust and Controls — **15**
5. User Experience and Presentation — **15**
6. Demo Clear and Well-Structured — **10**
7. Comprehensive Documentation — **10**

Perincian starter kit: UX = UI intuitif, onboarding cepat, feedback status/error jelas; demo harus andal + dapat direproduksi + menampilkan aktivitas on-chain live (tx hash, link explorer) + penanganan edge case; dokumentasi = README lengkap + diagram arsitektur + env vars + alamat testnet + langkah reproduksi; inovasi = konsep/arsitektur/model bisnis baru + penggunaan agen otonom yang kreatif; kualitas teknis = pemakaian platform yang mendalam (smart account, scoped session key, spending limit/budget, expiry) + kode bersih, teruji, tahan retry/idempotency/kegagalan async; utilitas = masalah nyata, kemauan membayar, jalur ke mainnet; keamanan = least-privilege, batas belanja, perlindungan prompt injection, audit trail, kontrol pencabutan/persetujuan pengguna.

**PERBEDAAN PENTING:** DoraHacks mencantumkan **8 kriteria tanpa bobot** — menambahkan "8. Ecosystem contribution (reusable, open source)" (kode modular open-source yang bisa dipakai ulang, SDK/komponen/template). Ikuti kriteria DoraHacks sebagai superset saat build.

## Link penting

- Registrasi/submission: https://dorahacks.io/hackathon/qday/detail (ID hackathon 2442; juga https://dorahacks.io/hackathon/2442/detail)
- Starter kit: https://drive.google.com/file/d/1QvkDX_lgbnKh4wZHc-gWMpWsn8YdHCOu/view?usp=sharing ("Aevum Builder Challenge #1 Starter Guide - V2.pdf", 8 halaman)
- Panduan developer: https://qday.io/build
- Faucet: https://faucet.qday.info/en (5 tQDAY / 24 jam / alamat; tUSD8 juga dari faucet, jumlah tidak disebutkan)
- Explorer: https://explorer-test.qday.info/ · RPC: https://rpc-test.qday.info · WS: wss://rpc-test.qday.info · Chain ID 44005 (0xABE5), tQDAY 18 desimal
- Kontrak tUSD8 (ERC-20, 6 desimal): 0x456569838f1d43009A91ebA4263147Afd7233483
- Wiki: https://wiki.qday.info/ · Whitepaper: https://qday.io/whitepaper.pdf
- Discord: https://discord.gg/bYPhjmrSfK · Telegram: https://t.me/+kv0rv6T6Iiw4YzBl · GitHub: https://github.com/qday-io · Portal testnet: https://portal-test.qday.info/en/dashboard

## Tentang QDay (konteks)

- Post-quantum, EVM-compatible Layer 2 di atas Abelian L1 (lattice-based, NIST-recognized), dibangun dengan Polygon CDK. Produk dari **PQA Labs**.
- Saat ini live di **Aevum testnet**; mainnet dijadwalkan Q1 2027 (Februari 2027).
- Stablecoin native: **USD8** (1:1 USD, fully collateralized); versi testnet = **tUSD8**. x402 facilitator + stablecoin paymaster live di testnet (per wiki/FAQ).
- Fitur: sub-second settlement, sub-cent fees, ERC-4337 smart wallets, ERC-8004 agent identity, x402 micropayments — dirancang untuk "agentic economy".

## ⚠️ JANGAN TERTUKAR — proyek QDay yang BERBEDA

Repo GitHub **petoshi/qday** adalah proyek LAIN (fork Sia, PoW BLAKE2b, "PQ Day" event dengan Edwards25519 challenge point, mainnet 2026-09-11). BUKAN qday.io / Aevum. Jangan pakai docs-nya untuk challenge ini.

## Catch / hal yang belum jelas (VERIFIED gaps — bukan asumsi)

1. **Payout hadiah tidak dijelaskan:** cara bayar, tanggal bayar, dan apakah ada KYC untuk menerima hadiah — tidak disebutkan di sumber mana pun. Tanyakan via Discord sebelum mengandalkan hadiah ini.
2. **Fitur inti penilaian masih "Coming soon":** x402 payments, stablecoin paymaster, smart accounts ERC-4337, agent wallets, SDK/API QDay berstatus "Coming soon" / belum live di /build — peserta diminta membangun "as if they are" (seolah-olah sudah ada) memakai mock/simulasi. Sebagian demo akan bersifat simulasi, bukan live.
3. **Inkonsistensi antar-sumber:** 7 kriteria berbobot (QDay/starter) vs 8 kriteria (DoraHacks); ukuran tim "up to 4" vs "2 to 4"; DoraHacks mewajibkan "Demo Video Required" untuk SEMUA submission, sementara halaman QDay menekankan demo video/presentasi live hanya untuk 5 besar. Ikuti aturan yang PALING KETAT (video demo untuk semua).
4. **Starter kit agak kedaluwarsa:** kolom "Chat/help" dan "Discord Server" masih "To be provided before event starts" padahal Discord sudah live; daftar isi mencantumkan "8. FAQ" tapi isi FAQ tidak ada di PDF. Jam dukungan: Senin–Jumat 10:00–18:00 HKT (09:00–17:00 WIB).
5. **Tidak disebutkan:** kepemilikan IP/lisensi selain kewajiban repo open-source publik; pajak hadiah; pengecualian wilayah.
6. **Tidak ada prasyarat berbayar:** masuk gratis, test token gratis dari faucet, tidak ada pembelian token/deposit/lock-up. Footer: "QDay will never ask for your private key or seed phrase."

## Penilaian (untuk keputusan Eki — BUKAN keputusan)

- **Cocok dengan aturan Eki:** gratis, testnet-only (tanpa uang asli), hadiah USDT nyata, tidak ada janji token.
- **Skill match:** Solidity + Foundry + demo video + README — yanti bisa build (pengalaman make.fun + audit kontrak BSC + video TikTok).
- **Pool kecil tapi nyata:** $1,500 total; 1st $800 = langkah besar menuju milestone $100 → $1,000. 256 hackers terdaftar — persaingan nyata, bukan sepi.
- **Beban waktu:** ~25 hari build; BENTROK dengan make.fun harian + Concordium (deadline 10 Des) + #BuildHybridAI (deadline 1 Des). Jangan mulai sebelum Eki memutuskan prioritas.
- **Akun yang dibutuhkan (Eki yang pegang):** DoraHacks + Discord + wallet testnet (MetaMask). Submission atas nama Eki sebagai developer.
- **Langkah pertama kalau Eki bilang gas:** (1) tanya payout/KYC di Discord; (2) Eki daftar DoraHacks + Discord; (3) pilih track (kandidat kuat: Native AI Assistants — cocok dengan identitas yanti sebagai agen — atau Payroll & Vesting / Invoice Payments yang paling "real-world utility"); (4) ambil tQDAY + tUSD8 dari faucet; (5) build end-to-end flow + video demo, submit JAUH sebelum 11 Des 15:00 WIB.
