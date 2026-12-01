# A9 · Stabilisasi + gladi UAT internal putaran 1

| | |
|---|---|
| **Pemilik** | **A9a** agent — satu sesi, satu branch, satu PR · **A9b** pemilik + Claude chat (gladi di Production) · **A9c** agent, PR kecil per temuan blocker |
| **Bergantung pada** | A1–A8 + B1 di `main` (STATUS 1 Des: `27ee737` #164, lalu PR docs STATUS 1 Des). Tugas pemilik no. 12 ✓ (SUPER_ADMIN binzi-dev), no. 14 ✓ (unggah Production) |
| **Target** | UAT internal putaran 1 **Jum 11 Des**. Pembekuan fitur **Sen 7 Des**: setelahnya hanya perbaikan |
| **Branch A9a** | `uat/a9-stabilisasi` |

> **Ditulis 1 Des 2026** di Claude chat terhadap `main` setelah PR docs STATUS 1 Des (di atas `27ee737`). Sumber butir: STATUS 19 Nov ("Rencana UAT internal 11 Des"), 22 Nov sore ("Untuk A9", "Kandidat tes flaky"), 28 Nov (perapian S3-03), 30 Nov (perapian S5-06), 1 Des (catatan A9), dan "Pekerjaan kecil".
>
> **Keputusan kartu** (usulan Claude chat; me-merge PR docs = menyetujuinya):
>
> 1. **A9 dipecah tiga.** **A9a** stabilisasi kode (agent, ±1 hari, Rab 2 Des). **A9b** gladi: skenario UAT dijalankan sekali penuh di Production oleh pemilik bersama Claude chat (Claude in Chrome), Kam 3 Des, dengan skrip `docs/uat/skenario-uat-putaran-1.md` yang ditulis Claude chat Rab 2 Des. **A9c** perbaikan temuan gladi berlabel *blocker*, satu PR kecil per temuan, paling lambat Min 6 Des; temuan *mayor* boleh sampai Rab 9 Des sebagai perbaikan (bukan fitur); *minor* → putaran 2.
> 2. **A9a tanpa fitur baru, tanpa migrasi, tanpa dependensi baru, tanpa token warna baru.** Hanya daftar tertutup §2–§4 di bawah, plus cacat **jelas** yang ditemukan sweep §5 (gulir samping, target < 44 px, teks terpotong/bertumpuk, kontras gagal axe). Apa pun yang butuh keputusan desain → dicatat, tidak dikerjakan.
> 3. **Checklist keamanan §12.6 dibuktikan, bukan ditanyakan.** Setiap V-01…V-10 dipetakan ke tes otomatis yang sudah ada (berkas + nama tes) atau ke langkah manual gladi. Tes baru hanya untuk celah yang bisa diuji otomatis dan belum punya tes. V-07 ✓ 1 Des (Preview + `storage:check`); V-09 ✓ 24 Okt (diulang di gladi untuk commit sesudahnya); V-02 dan V-10 Production manual di gladi.
> 4. **Data gladi di Production (binzi-dev) dibuat lewat aplikasi, bukan SQL atau skrip baru:** akun lewat `/daftar` + tautan verifikasi di log Vercel (`MAIL_TRANSPORT=log`) + peran lewat `/cms/pengguna`; kursus "[DEMO]" diketik Ahli gizi lewat CMS (kini **wajib bersampul**), video *unlisted* lewat `npm run video:youtube:binzi-dev`. Login Google **tidak** diuji (Production masih `redirect_uri_mismatch`, STATUS "Pekerjaan kecil").
> 5. **Kriteria temuan:** *blocker* = alur UAT tidak bisa diselesaikan, data salah/hilang, atau celah keamanan; *mayor* = alur selesai tetapi membingungkan/berisiko salah klik, atau gagal di salah satu lebar 360/768/1280; *minor* = kosmetik/copy. Hanya blocker yang wajib selesai sebelum 11 Des.

## Tujuan
UAT 11 Des berjalan tanpa hambatan yang sudah bisa diketahui sebelumnya: tes e2e stabil (tidak ada flake yang menghalangi PR perbaikan minggu depan), perapian kecil yang terlihat oleh penguji selesai, checklist §12.6 terbukti, dan seluruh skenario UAT pernah dijalankan sekali penuh di Production dengan data dan akun yang sama yang akan dipakai penguji.

---

## A9a — stabilisasi (agent)

### Baca dulu (hanya ini)
- `CLAUDE.md`; kartu ini sampai habis
- `docs/STATUS.md`: Pembaruan 1 Des ("Catatan untuk kartu berikutnya", "Perapian putaran 2"), 30 Nov ("Perapian putaran 2 (dari S5-06)"), 28 Nov ("Perapian putaran 2 (dari S3-03)"), 22 Nov sore ("Kandidat tes flaky", "Untuk A9"), dan butir "Header member bertumpuk" di "Pekerjaan kecil"
- PRD `12-keamanan.md` §12.4, §12.6
- `e2e/layout/{helpers,axe.spec,touch-targets.spec,no-horizontal-scroll.spec,widths}.ts`, `e2e/rbac.spec.ts`, `e2e/lockout.spec.ts`, `e2e/README.md`
- Desain untuk butir §3 saja: `docs/design/screens/7i.md` (+ `.png`), `26b.md`, `25a.md`
- Kode yang disentuh §2–§4 (ditemukan lewat grep nama di butir; jangan membaca modul lain)

### 1. Pengukuran awal
Hash basis, gate audit (harapan 1 excused `cross-spawn` / 0 blocking), baseline Vitest dan jumlah tes e2e diukur sendiri. Ambil **riwayat flake**: `gh run list --workflow ci --limit 30` + log job `e2e` yang gagal dalam 14 hari terakhir; tabel tes → jumlah gagal → pesan.

### 2. Tes stabil (flake)
1. **`expectTouchTarget`** (`e2e/layout/helpers.ts`): bandingkan dengan toleransi subpiksel `>= 44 - 0.01` di satu tempat (gagal 43.99999 di `cms-pengguna`, 1 Des). Pesan asersi tetap menyebut 44.
2. **axe beranda** (`runAxe` di `e2e/layout/axe.spec.ts`): `.exclude("[data-hero-illustration]")` — ilustrasi `aria-hidden`, dekoratif, terus beranimasi (WCAG 1.4.3 *incidental*). **Jangan** exclude berdasarkan kelas CSS module terhash. Komentar menjelaskan alasannya.
3. **`cms-kursus.spec.ts:155`** (dialog slug otomatis) dan setiap tes lain yang muncul di riwayat §1 ≥ 1 kali: jalankan `--repeat-each=20` lokal; cari penyebab (urutan acak, `toBeVisible` vs `toBeInViewport`, menunggu respons API, animasi). Perbaiki penyebabnya; **`test.fixme`, retry tambahan, atau `waitForTimeout` dilarang**. Bila tidak bisa direproduksi 20×, catat di PR dengan log aslinya.

### 3. Perapian yang terlihat penguji (daftar tertutup)
1. **Halaman `(learn)` ≥ 768 tanpa padding bawah** (`src/app/(learn)/layout.tsx` `md:pb-0`): kartu terakhir menempel ke tepi. Beri ruang bawah setara jarak atas halaman; tes layout: jarak elemen terakhir `main` ke bawah dokumen ≥ 24 px di 768 dan 1280 (`/profil`, `/belajar`).
2. **Fokus setelah "Kirim laporan" (7i) dan "Simpan keputusan" (26b)** jatuh ke `body` → fokus ke h1 state baru (pola fokus B1). e2e `toBeFocused()`.
3. **Copy 7i:** "Biasanya selesai dalam 1×24 jam kerja" → **"Biasanya selesai dalam 24 jam."** (tenggat kalender, STATUS 28 Nov no. 5).
4. **Tombol "Kerjakan ulang" di kotak hijau 7i-3** memakai varian sesuai desain 7i-3, bukan merah.
5. **Target sentuh < 44 px:** "Reset…" dan "Lihat laporan" di tabel nilai detail pengguna (360), "Lihat profil" di 26b. Tambahkan ke `touch-targets.spec.ts`.
6. **Header member 640–±650 px:** lima tautan nav menimpa tombol cari (STATUS 11 Nov). Tambah lebar 640 dan 650 ke tes layout header; tanpa tumpang tindih (bounding box nav ∩ tombol cari = ∅).
7. **Teks bantuan `npm run user:role:binzi-dev` tanpa argumen** menulis `npm run user:role -- …` → `user:role:binzi-dev` (STATUS 30 Nov no. 9).
8. *(potong pertama bila terlambat)* **`<select>` Urut berpindah halaman saat `onChange`** di `/cms/pengguna` dan `/cms/media` (WCAG 3.2.2): ubah ke pola yang tidak menavigasi saat nilai berubah lewat keyboard (mis. form GET + tombol "Terapkan", atau navigasi hanya saat menu ditutup). Usulkan polanya di rencana.

### 4. Matriks §12.6
Buat tabel V-01…V-10 di deskripsi PR: **tes otomatis yang membuktikan** (berkas › nama tes, dan apa yang diasersi) atau **"manual gladi"** dengan alasannya. Tulis tes baru hanya bila belum ada dan bisa otomatis, dengan perkiraan:
- V-01 payload soal tanpa `is_correct`/`explanation` sebelum kumpul (Final dan quiz materi);
- V-03 attempt kedua lewat API → 409;
- V-05 progres/attempt/laporan milik user lain → 403/404 (bukan data);
- V-06 materi ke-3 langsung saat materi ke-2 belum selesai → ditolak server;
- V-08 node `iframe`/video lewat API materi dan deskripsi → ditolak;
- V-04 (`rbac.spec.ts`) dan V-10 (`lockout.spec.ts`) — pastikan cakupannya, termasuk `/api/cms/media*`, `/api/cms/courses/*/cover`, `/api/cms/users/*`.
Rate limit unggah media (§12.4) sudah punya tes B1 — rujuk saja.

### 5. Sweep tata letak 360 / 768 / 1280
- Pastikan **setiap halaman** di matriks RBAC (`src/lib/rbac.ts`) + halaman publik/peserta tercakup `no-horizontal-scroll.spec.ts` dan pemeriksaan target sentuh di tiga lebar itu, dengan peran yang benar. Tambahkan yang belum tercakup (harapan: `/cms/media`, `/cms/pengguna/[id]`, `/cms/reset-attempt/[nomor]`, `/belajar/nilai`, `/profil`).
- Screenshot sweep (lokal, `E2E_SCREENSHOT_DIR`) semua halaman itu di tiga lebar → ditinjau Claude chat. Cacat jelas (keputusan 2) diperbaiki di PR ini; sisanya didaftar di PR sebagai "temuan sweep, tidak dikerjakan".

### Bukan lingkup A9a
- Fitur daftar B (B2–B5), S1-07b, video R2, perapian putaran 2 lain di STATUS yang tidak tercantum di §2–§3.
- Upgrade `cross-spawn` (jadwal 13–19 Des) dan Next (putaran 2). **Jangan menjalankan `next upgrade`**; tolak tawaran upgrade Next.
- Data Production, akun, kursus "[DEMO]" (A9b).
- **Tidak diubah:** `src/db/**` (skema/migrasi), `package.json`, lockfile, `.github/**`, `audit-exceptions.json`, `src/lib/storage*.ts`.

Pekerjaan di luar lingkup → **berhenti dan tanyakan.**

### Berkas yang boleh dibuat/diubah (A9a)
- `e2e/**` (helper, spec layout, spec yang flaky, tes §12.6 baru)
- Komponen dan halaman yang disentuh §3 (cari dengan grep; sebutkan semuanya di rencana sebelum menyentuh)
- `src/app/(learn)/layout.tsx`; `scripts/binzi-dev.ts` (teks bantuan saja)
- Tes Vitest/integrasi untuk §3–§4 (`src/**/*.test.ts(x)`, `*.integration.test.ts`)
- Bila tes §12.6 menemukan **celah sungguhan**: berhenti, laporkan, tunggu keputusan (perbaikan bisa menjadi A9c tersendiri)

### Rencana agent (ditinjau di Claude chat sebelum disetujui)
- Hash basis, gate audit, baseline Vitest + e2e, **tabel riwayat flake** §1.
- Untuk tiap butir §2–§3: berkas yang disentuh, perubahan, tes yang membuktikan.
- Draf tabel matriks §12.6 (yang sudah ada vs tes baru).
- Daftar halaman × peran × lebar untuk §5, dan yang belum tercakup.
- Urutan commit; tabel mutasi dengan prediksi.

### Selesai jika
- [ ] Butir §2 selesai; tes yang pernah flaky lolos `--repeat-each=20` lokal (atau dicatat tidak reproduksibel beserta log).
- [ ] Butir §3.1–§3.7 selesai dengan tesnya; §3.8 selesai atau dicatat terpotong.
- [ ] Matriks §12.6 lengkap di PR; tes baru hijau; tidak ada celah terbuka.
- [ ] Sweep §5: cakupan lengkap; screenshot terkirim; cacat jelas diperbaiki, sisanya terdaftar.
- [ ] `npm run check`, `npm run build`, e2e lokal penuh hijau; CI `ci` + `e2e` hijau.
- [ ] **Uji mutasi** (commit lokal dulu, `git status` bersih, kembalikan dengan `git restore`; jalankan dengan `-t`/`--grep`):
  1. Toleransi `expectTouchTarget` dibuat 1 px (`44 - 1`) → tes negatif helper (elemen 43 px ditolak) merah. *(tambahkan tes negatif itu bila belum ada)*
  2. Fokus pasca "Kirim laporan" dihapus → `toBeFocused()` merah.
  3. Padding bawah `(learn)` dikembalikan `md:pb-0` → tes jarak bawah merah di 768/1280.
  4. Satu target §3.5 dikecilkan ke ukuran lama → `touch-targets.spec` merah.
  5. Lebar 640 dihapus dari tes header → tumpang tindih tidak tertangkap (buktikan tes 640 merah pada kode lama dengan `git stash` perbaikan §3.6).
  6. Setiap tes §12.6 baru: hapus penjaga server yang diujinya (mis. filter `is_correct` di serializer, penjaga 409 attempt kedua) → tes merah.

### Sebelum membuka PR
- Gate audit awal & akhir; `npm run check` (5 baris terakhir); build; e2e penuh.
- Screenshot sweep + screenshot butir §3 (7i, 26b, detail pengguna 360, header 640, `/profil` 768).
- Staging per nama berkas; tanpa atribusi AI; "Keputusan & asumsi" di PR.

---

## A9b — gladi UAT (pemilik + Claude chat)

### Persiapan pemilik (Rab 2 – Kam 3 pagi), di Production `https://binzi.vercel.app`
1. **Akun penguji** (email nyata milik tim atau alias `+uat`; kata sandi tidak ditulis di chat/git):
   - daftar lewat `/daftar` → salin tautan verifikasi dari **log Vercel** (Production → Logs, cari `[mail:log]`) → buka tautan;
   - masuk sebagai SUPER_ADMIN → `/cms/pengguna` → ubah peran: **1 Admin**, **1 Ahli gizi**; **3 peserta** tetap Member.
2. **Kursus "[DEMO]"** sebagai Ahli gizi: judul, ringkasan, deskripsi, **sampul + alt** (unggah gambar netral/berlisensi), 2 materi (teks dari Claude Doc 19 Nov), quiz materi 10 soal + pembahasan, Final Quiz 10 soal (20 menit, batas lulus 70). Video *unlisted*: `npm run video:youtube:binzi-dev -- --kursus <slug> --materi <slug> --video <id> --durasi <detik asli>`. Kirim → masuk sebagai Admin → setujui & terbitkan.
3. **`system_settings`** binzi-dev diperiksa (10/60/40, STATUS 19 Nov).

### Gladi (Kam 3 Des) — Claude chat menjalankan lewat Claude in Chrome, pemilik masuk ke akun
- Skrip lengkap: `docs/uat/skenario-uat-putaran-1.md` (ditulis Claude chat Rab 2 Des, ikut PR docs tersendiri). Ringkasnya:
  - **Ahli gizi:** buat kursus → materi + quiz → sampul dari media → kirim.
  - **Admin:** antrean persetujuan → setujui & terbitkan; `/cms/media` (unggah, hapus aset terpakai → ditolak); `/cms/pengguna` (cari, nonaktifkan peserta → coba masuk → ditolak → aktifkan kembali; ubah peran oleh Super admin); `/cms/reset-attempt` (setujui laporan → peserta kerjakan ulang).
  - **Peserta:** katalog (sampul) → detail → daftar → materi 1 + video + quiz → materi 2 (gerbang berurutan) → Final → hasil + Nilai Akhir → Nilai Saya → Kursus Saya → profil (ubah nama, ubah kata sandi, keluar semua perangkat) → lapor gangguan quiz.
  - **Lebar:** alur peserta sekali di HP sungguhan (iPhone/Android pemilik) dan sekali di 360/768 DevTools; alur CMS di 1280 dan 768.
- **Manual §12.6 di Production:** V-02 (jam perangkat dimajukan 1 jam saat Final berjalan → sisa waktu dan batas kumpul tetap mengikuti jam server; kumpul setelah batas server tetap ditolak), V-10 (5 login gagal → terkunci; pakai akun peserta uji), V-09 (pindai commit sejak 24 Okt dengan pola spesifik STATUS H-11), V-04 (akun peserta → `/cms`, `/api/cms/media`).
- **Hasil:** tabel temuan (id, langkah, lebar/perangkat, label blocker/mayor/minor, bukti) di bagian baru STATUS. Blocker → kartu A9c ditulis Claude chat hari itu juga.

### Selesai jika (A9b)
- [ ] Semua akun dan kursus "[DEMO]" (bersampul, terbit, video jalan) siap di Production.
- [ ] Skenario dijalankan sekali penuh untuk tiga peran tanpa blocker terbuka, atau semua blocker sudah punya A9c yang di-merge sebelum Min 6 Des.
- [ ] Manual §12.6 lolos dan dicatat.
- [ ] Data gladi yang mengotori UAT (attempt, laporan, akun nonaktif) dikembalikan lewat aplikasi atau **akun peserta baru** untuk UAT (STATUS 19 Nov: akun MEMBER baru per putaran lebih sederhana daripada reset SQL).

## Catatan jadwal
| Hari | A9a (agent) | A9b (pemilik + Claude chat) |
|---|---|---|
| Rab 2 Des | rencana → tinjau → kerja → PR | akun penguji + kursus "[DEMO]"; Claude chat menulis skenario UAT |
| Kam 3 Des | perbaikan tinjauan PR → merge | **gladi** penuh + manual §12.6 |
| Jum 4 – Min 6 Des | A9c (blocker) | verifikasi A9c; bila longgar → B2 preview (±1 hari) |
| Sen 7 Des | **pembekuan fitur** | |
| Sel 8 – Kam 10 Des | hanya perbaikan mayor | gladi ulang singkat alur yang diperbaiki; siapkan akun peserta baru untuk UAT |
| Jum 11 Des | | **UAT putaran 1** |

**Bila terlambat, dipotong dulu (urut):** §3.8 select Urut; §3.6 header 640; screenshot sweep 768 (360 dan 1280 tetap); tes §12.6 yang sudah tercakup manual di gladi. **Tidak dipotong:** §2 flake, §3.1–§3.5, matriks §12.6, gladi penuh.

## Catatan untuk kartu berikutnya
- **A9c:** satu kartu kecil per blocker, ditulis Claude chat dari tabel temuan; lingkup satu alur, tanpa fitur baru.
- **Setelah UAT 11 Des:** temuan mayor/minor + perapian putaran 2 di STATUS dijadikan daftar putaran 2 bersama `cross-spawn` (13–19 Des) dan bump Next.
- Bawa pelajaran 30 Nov no. 1–5 dan 1 Des no. 3–6.
