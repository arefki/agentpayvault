# Aevum Builder Challenge #1 — SUBMISSION PACKAGE (draft, 1 Des 2026 ~20:30 WIB)

Dokumen persiapan submission. Disusun dari pembacaan file proyek (read-only)
— BUKAN dari run eksekusi. Status eksekusi lihat §1.

## 1. Status jujur (1 Des 2026 ~20:30 WIB)

| Item | Status (update 1 Des 2026 ~21:00 WIB) |
|---|---|
| Kontrak `AgentPayVault.sol` + 13 unit test + 1 fork test vs tUSD8 asli | **HIJAU 14/14** (terakhir diverifikasi 1 Des 20:46). |
| Demo E2E lokal (`agent-pay.mjs`) | **HIJAU** — diverifikasi 1 Des 20:41 (7/7 langkah, setelah perbaikan nonce `agentNonce`). |
| Test x402 E2E (`test-x402.mjs`) | **HIJAU** — diverifikasi 1 Des 20:44 (402 → bayar → 200, bogus proof → 402). |
| Deploy testnet | **DONE + TERVERIFIKASI 1 Des 20:52** — vault `0x7F443ed1e6fBA13FDBaD34d6eE7d7CE2C35E0881`, tx `0xfd0a81e6…`, blok 4606736, gas 1.126.210 @ 1 gwei. |
| Smoke test live testnet | **HIJAU 1 Des 20:56** — agen bayar 1 tUSD8 (memo "smoke-test"), pay tx `0x97ced844…`, merchant terima 1 tUSD8, remainingOf 0, vaultBalance 0. |
| Repo GitHub publik | **DIBUAT + KODE PUSHED 1 Des 21:02** — https://github.com/arefki/agentpayvault (publik, commit 1537116, 30 file); Website About terisi (DoraHacks). |
| Video demo | **DONE + TERVERIFIKASI 1 Des 21:24** — 2:36, 5 adegan, narasi Inggris natural; YouTube (unlisted, eqiverse): https://youtu.be/6qlhSCr7wPQ. |
| Submit DoraHacks | **BELUM.** Target 9 Des; batas keras 11 Des 15:00 WIB. |
| Jawaban payout Discord | **BELUM DIBALAS.** Eki sudah tanya; tunggu balasan. |

### ⛔ STOP — execution-risk flag baru, 1 Des ~20:2x WIB — SUPERSEDED 1 Des 20:35 WIB
> **SUPERSEDED:** Eki memberi pengecualian scoped untuk garapan QDay ini ("untuk garapan ini gas aja flag juga", 20:35 WIB). Demo, deploy, dan smoke test sudah dijalankan + terverifikasi setelah itu (lihat BUILD-LOG.md). Aturan hard-stop tetap berlaku untuk kerjaan lain. Bagian di bawah ini adalah catatan historis.
Perintah `find` + `ls` untuk melokalisasi `foundry.toml` kena
execution-risk flag (call `call_01a231c34d59743e909e6ed4e052b178`).
Sesuai aturan hard-stop: **semua langkah eksekusi atas file proyek ini
BERHENTI** — tidak dijalankan `forge test`, `anvil`, `node agent-pay.mjs`,
`node test-x402.mjs`, `forge script` (termasuk dry-run), tidak ada perintah
git/npm di dalam proyek, tidak ada edit file proyek, tidak ada copy file
proyek. Yang dilakukan fase ini hanya: membaca file (read-only) + menulis
dokumen persiapan ini. Keputusan lanjut (apakah eksekusi boleh diulang, dan
oleh siapa) ada di koordinator utama + Eki. **JANGAN tawarkan PROCEED.**

### ⚠️ Koreksi faktual — klaim salah di `build/README.md`
Bagian "Status" di `build/README.md` saat ini mencentang:
`- [x] Local demo (agent-pay.mjs) + x402-pattern E2E test green`
**Itu SALAH** — demo tidak pernah hijau (lihat tabel di atas). Sebelum
repo dipublikasikan, baris itu WAJIB diubah menjadi unchecked + catatan
"pending E2E verification". Jangan submit repo dengan klaim itu.

### Temuan dari pembacaan kode (belum diperbaiki — butuh edit file, ditahan karena flag)
1. `demo/x402-server.mjs`: `CHAIN_ID` di-hardcode 44005. Di anvil lokal
   (chain 31337) server tetap melaporkan 44005 di `/health` dan respons
   402. Perbaiki: baca chain id dari RPC saat startup.
2. `demo/agent-pay.mjs` langkah 7 (audit trail): `queryFilter` tanpa
   `fromBlock` — di Aevum (limit log 1.000 block) bisa gagal saat mode
   `MODE=aevum`. Perbaiki: batasi `fromBlock` ke blok deploy vault.
3. `BUILD-PLAN.md` bagian "File": menulis `foundry.toml` di bawah `build/` —
   faktanya `foundry.toml` ada di **root challenge** (`build/` hanya berisi
   `src/`, `test/`, `script/`, `out/`, `cache/`, `README.md`). Perbaiki
   denah file di BUILD-PLAN saat revisi berikut.
4. Kontrak (dibaca penuh, 1 Des): logika inti tampak benar — CEI di `pay()`
   (spent di-update sebelum transfer), reentrancy lock di
   `deposit`/`pay`/`withdraw`, cek agen/revoked/expiry/maxPerPayment/cap/
   allowlist/saldo vault lengkap, sessionId unik via nonce. Bukan pengganti
   audit; verifikasi akhir tetap lewat `forge test` hijau.

## 2. Struktur repo publik (diusulkan)

```
agentpayvault/                  (repo GitHub publik, MIT — dibuat SETELAH persetujuan Eki)
  README.md                     <- build/README.md final (dengan koreksi §1 di atas)
  foundry.toml                  (evm_version = "shanghai", dari root challenge)
  remappings.txt
  .gitignore                    (tanpa .env / keystore / node_modules / out / cache)
  build/src/AgentPayVault.sol   (atau pindah ke src/ — putuskan saat pembuatan repo)
  build/test/                   (unit 13 + fork test)
  build/script/Deploy.s.sol
  demo/                         (agent-pay.mjs, x402-server.mjs, test-x402.mjs,
                                 package.json, .env.example — TANPA .env)
  STUDY.md / BUILD-PLAN.md / BUILD-LOG.md   (opsional: arsip proses, tanpa secret)
```

Aturan repo: **TIDAK ADA** private key / .env berisi secret / API key /
keystore di repo ATAU riwayat commit. Lisensi MIT. README harus memuat:
alamat kontrak testnet + tx hash deploy + link explorer, tabel LIVE vs
MOCK (lihat §5), dan langkah reproduksi (perintah lengkap sudah ada di
`build/README.md` — pakai itu, jangan tulis ulang dari ingatan).

## 3. README final — outline (yang harus ada, selain isi `build/README.md`)

- Judul + satu kalimat: session-scoped tUSD8 spending untuk AI agent.
- Masalah + alur 6 langkah (dari BUILD-PLAN).
- **Tabel LIVE vs MOCK (§5) — tampil di depan.**
- Kontrak ter-deploy: alamat vault, owner, tx hash deploy, link explorer,
  `forge test` terakhir (tanggal + hasil).
- Cara menjalankan lokal + di testnet (rujuk `build/README.md`).
- Demo video (link, setelah direkam).
- Kredit starter kit + lisensi MIT.

## 4. Rencana demo video (direkam SETELAH demo hijau + deploy testnet)

Durasi target 2–3 menit, direkam akun eqiverse (channel eqiverse).
Urutan adegan:
1. (0:00–0:20) Masalah: agen AI tidak boleh pegang kunci owner.
   Tampilkan vault kosong + grant session (cap 10, expiry 1 jam).
2. (0:20–1:00) Terminal: jalankan demo lokal — deposit 100, grant,
   agen bayar 3 + 5 (berhasil), bayar 6 (gagal — over max), bayar 3 lagi
   (gagal — over cap), revoke → bayar gagal. Tunjukkan event audit.
3. (1:00–1:40) Browser: x402 flow — `GET /report` → 402 → bayar →
   retry → 200 + konten. Tunjukkan tx hash di explorer testnet.
4. (1:40–2:20) Explorer: kontrak ter-deploy di Aevum (alamat + tx),
   pembayaran tUSD8 asli masuk ke merchant.
5. (2:20–akhir) Penutup: cap/expiry/allowlist/revoke = kerugian agen
   bocor selalu terbatas; tautan repo + DoraHacks.
Catatan: video WAJIB untuk semua submission (DoraHacks). Demo Day 15 Des
— top 5 WAJIB hadir live, video tidak bisa menggantikan.

## 5. LIVE vs MOCK — final (untuk README + submission DoraHacks)

| Bagian | Status | Bukti |
|---|---|---|
| `AgentPayVault.sol` (session, cap, expiry, allowlist, revoke, audit trail) | **LIVE on-chain** (Aevum testnet, setelah deploy) | Alamat kontrak + tx hash + explorer (TBD — isi setelah deploy) |
| Pembayaran tUSD8 asli (6 desimal, `0x4565…3483`) | **LIVE** | Fork test vs tUSD8 asli (14/14 hijau, 1 Des) + demo testnet (TBD) |
| x402 facilitator QDay | **BELUM BISA — endpoint/alamat belum dipublikasi** | qday.io/build: "will be published" |
| Lapisan HTTP 402 di demo server | **Implementasi pola x402 sendiri** (bukan facilitator QDay) | `demo/x402-server.mjs`, dilabeli di README |
| Stablecoin paymaster QDay | **Tidak dipakai** — demo bayar gas tQDAY (~1 gwei) | — |
| ERC-8004 registry | **Tidak terbuka** (internal testing) | Registry agen di kontrak sendiri, siap migrasi |
| Smart account ERC-4337 QDay | **Tidak dipakai langsung** — session-key diimplementasikan di kontrak vault | — |

## 6. Preview deployment testnet — BELUM DIBUAT (butuh eksekusi, ditahan flag)

Yang disiapkan (dari `Deploy.s.sol`, dibaca — bukan dijalankan):
- Kontrak: `AgentPayVault(token=0x456569838f1d43009A91ebA4263147Afd7233483, owner=DEPLOY_OWNER)`
- Chain: Aevum testnet 44005, RPC `https://rpc-test.qday.info`, legacy tx.
- Perkiraan gas dari starter kit: deploy <0,01 tQDAY.
- Saldo wallet testnet Eki (terverifikasi on-chain 1 Des 20:12 WIB):
  1 tQDAY + 5 tUSD8 di `0x25f7…CD40` — cukup untuk deploy + demo.
- **Alamat kontrak prediksi + estimasi gas pasti: TBD** — hanya bisa
  dihitung lewat `forge script` (dry-run), yang saat ini DITAHAN flag.
  Jangan isi angka prediksi dari ingatan.

## 7. Checklist submit DoraHacks (hackathon 2442, detail)

- [x] Demo E2E lokal hijau (agent-pay + test-x402) — HIJAU 1 Des 20:41/20:44
- [x] Deploy testnet + alamat + tx hash + explorer — DONE 1 Des 20:52 (vault 0x7F44…, tx 0xfd0a…)
- [x] Perbaiki 3 temuan §1 (README checkbox, CHAIN_ID, fromBlock) — DONE + terverifikasi 1 Des 20:41–20:46 (temuan ke-4: denah foundry.toml di BUILD-PLAN, diperbaiki)
- [x] Repo GitHub publik (MIT, tanpa secret) — DIBUAT 1 Des 21:00, kode sedang di-push
- [x] README final + tabel LIVE vs MOCK — DONE (build/README.md, status diperbarui 1 Des 21:00)
- [x] Video demo + pitch — DONE 1 Des 21:24 (2:36, 5 adegan, diverifikasi sendiri) + di-upload YouTube (unlisted, eqiverse): https://youtu.be/6qlhSCr7wPQ
- [ ] Submit DoraHacks (akun Eki rahmatarefqi@gmail.com) — target 9 Des,
      paling lambat 11 Des 12:00 WIB
- [x] Eki join DoraHacks + register hackathon 2442 — DONE 1 Des 20:25 (lalaland, solo, Mid-Level)
- [ ] Jawaban payout Discord (metode/tanggal/KYC) — BELUM DIBALAS

## 8. Langkah milik Eki (tetap)

1. **DoraHacks**: join + register hackathon 2442 (akun rahmatarefqi@gmail.com).
2. **Discord**: sudah join + sudah tanya payout — tunggu balasan; kabari
   yanti saat dibalas.
3. **Wallet testnet**: faucet sudah diklaim (1 tQDAY + 5 tUSD8, terverifikasi
   on-chain). Siapkan SATU wallet testnet-only fresh sebagai deployer bila
   wallet sekarang tidak mau dipakai untuk deploy — jangan kirim private
   key/seed ke siapa pun, termasuk yanti.
4. **Setujui deploy testnet** setelah preview (alamat + gas) ditunjukkan.
5. **Setujui repo GitHub publik + submit DoraHacks** (target 9 Des).
6. **Demo Day 15 Des**: kalau masuk top 5, Eki hadir LIVE.
