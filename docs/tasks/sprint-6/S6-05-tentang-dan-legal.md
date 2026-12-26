# S6-05 · Halaman Tentang Kami + tiga halaman legal, dan persetujuan penelitian

| | |
|---|---|
| **Pemilik** | Agent — satu sesi, satu branch, satu PR |
| **Bergantung pada** | S5-05 (profil), A-12/A-13 (daftar & masuk), A-14a (footer). Semua sudah di `main` |
| **Target** | Urutan pemilik 24 Des: sesudah B3, sebelum Modul Artikel. Perkiraan **±2,5 hari**. Tanggal tayang sementara **Sen 4 Jan 2027**; batas penting **16 Jan 2027** (PP 33/2026 berlaku) |
| **Branch** | `s6/s6-05-tentang-legal` |

> **Dibuat 26 Des 2026** di Claude chat terhadap `main` `16bc435` (#187). Teks keempat halaman sudah final di [`docs/content/legal/`](../../content/legal/README.md). **Agent tidak menulis atau mengubah kalimat**; agent menyalin teks itu ke halaman. Bila menurut agent ada kalimat yang salah fakta terhadap kode, sebutkan di rencana, jangan diubah diam-diam.
>
> **Keputusan pemilik 25–26 Des** (dasar teks dan kartu ini):
> 1. **Tanpa batas usia.** Teks: pengguna di bawah 18 tahun mendaftar atas persetujuan orang tua atau wali. **Tidak ada** centang usia di form daftar.
> 2. **Kontak `halo@binzi.id`** (penerus email ImprovMX, aktif 25 Des). **Tanpa formulir kontak** (ABT-05 diganti alamat email).
> 3. **Penelitian = persetujuan terpisah, tidak wajib.** Kartu ini menambah penyimpanannya (keputusan kartu no. 3–6).
> 4. **Tanpa banner cookie.** Cookie YouTube diungkapkan di Kebijakan Privasi bagian 6.
> 5. **Hapus/unduh data lewat email** sampai fitur B4 ada. Runbook-nya ditulis Claude chat, bukan bagian kartu ini.
> 6. **Pengelola:** Pundra Dara Avindharin, Jakarta Barat.
>
> **Keputusan teknis kartu** (usulan Claude chat; agent boleh mengusulkan alternatif di rencana dengan alasan):
> 1. **Teks di kode, bukan dibaca dari berkas markdown saat runtime.** Halaman ditulis sebagai komponen TSX yang menyalin teks `docs/content/legal/*.md` apa adanya. Tanpa pustaka markdown baru. Tes komponen memastikan kalimat kunci ada (lihat Tes).
> 2. **Satu konstanta tanggal berlaku**, `src/config/legal.ts`: `LEGAL_EFFECTIVE_DATE = "2027-01-04"` dan `LEGAL_VERSION = "1.0"`, dipakai ketiga halaman legal (`{LEGAL_EFFECTIVE_DATE}` di berkas teks), ditampilkan dengan pemformat tanggal WIB yang sudah ada ("4 Januari 2027"). Pada hari tayang pemilik/agent cukup mengganti satu nilai ini.
> 3. **Migrasi aditif `0005`**, dijalankan pemilik di binzi-dev **sebelum** merge:
>    - `users.research_consent boolean null` dan `users.research_consent_at timestamptz null`;
>    - `CHECK ((research_consent is null) = (research_consent_at is null))`;
>    - `null` = belum pernah ditanya (semua akun yang sudah ada dan pendaftar Google); `true`/`false` = pilihan terakhir pengguna, `research_consent_at` = waktu server saat pilihan itu dibuat.
>    - Catatan: kartu **S4-01** memakai `0006` (diubah di patch yang sama dengan kartu ini).
> 4. **Daftar lewat email:** centang **tidak wajib**, tidak tercentang secara bawaan, di bawah centang S&K yang sudah ada. Nilainya ikut permintaan daftar dan tersimpan **bersama pembuatan akun** (satu transaksi/hook Better Auth), dengan waktu dari server. Klien tidak pernah mengirim waktu. Daftar dengan email yang sudah terdaftar (respons 200 yang disamarkan) **tidak** mengubah akun yang ada.
> 5. **Pertanyaan sekali** untuk akun ber-`research_consent` null: kartu kecil di `/belajar` (di atas daftar kursus) dengan dua tombol, "Ya, boleh" dan "Tidak". Setelah dipilih, kartu hilang. Kartu ini tidak memblokir apa pun dan tidak muncul lagi setelah ada pilihan.
> 6. **Ubah kapan saja di `/profil`:** bagian baru "Penelitian" berisi satu centang + tombol simpan, memakai `PUT /api/user/research-consent` `{ "granted": boolean }` (MEMBER+, sesi sendiri, body `strictObject`). Setiap penulisan mengisi **kedua** kolom sekaligus.
> 7. **Bukan lingkup:** ekspor data penelitian, tampilan persetujuan di CMS, verifikasi orang tua.
> 8. **JSON-LD (ABT-06)** di `/tentang`: `Organization` (nama BINZI, `url` `https://binzi.id`, `email` `halo@binzi.id`, `logo`) + `Person` Pundra (nama, `jobTitle` "Nutrisionis", `worksFor` → Organization). **Tanpa** nomor STR dan tanpa data engineer. `<script type="application/ld+json">` dengan `<` di-escape (`\u003c`). Script data tidak dieksekusi, jadi CSP tidak berubah; buktikan di PR (konsol bersih di Production-mode build).
> 9. **Tanpa dependensi baru, tanpa token warna baru.** Hex dari desain dipetakan ke token sesuai tabel di `12c.md`/`4a.md`.

## Tujuan
Keempat halaman yang sekarang "Segera hadir" berisi teks final, bisa diindeks Google, dan tersambung dari form daftar dan masuk. Pengguna bisa memilih, dan mengubah, apakah data belajarnya boleh dipakai untuk penelitian, dan pilihan itu tersimpan beserta waktunya.

## Baca dulu (hanya ini)
- `CLAUDE.md`
- `docs/content/legal/*.md` (teks final, **sumber kebenaran**)
- `docs/design/screens/4a.md + 4a.png`, `4b`, `4t`, `12c`, `12d`, `12e`, `12f`, `12t`
- `docs/prd/sections/06-6-halaman-tentang-kami.md` (ABT-01…06)
- `src/app/(public)/{tentang,syarat-ketentuan,kebijakan-privasi,disclaimer}/page.tsx` (placeholder sekarang)
- `src/components/shared/auth/register-form.tsx`, `login-form.tsx`
- `src/modules/auth/better-auth.ts` (bagian `user.additionalFields`, hook pembuatan user), `src/db/schema/auth.ts`
- `src/app/(learn)/profil/page.tsx` + `src/components/learn/profile/**`, `src/app/(learn)/belajar/(dashboard)/page.tsx`

## Kerjakan
1. **Empat halaman** sesuai desain (4a/4b/4t; 12c/12d/12e + 12f/12t):
   - teks persis dari `docs/content/legal/*.md`. `<!-- … -->` **tidak** ditampilkan;
   - `/tentang`: bagian sesuai berkas teks, dua kartu tim (foto Pundra = foto yang sama dengan beranda, `AHLI_GIZI` di `src/components/public/beranda/beranda-content.ts`; kartu engineer tanpa foto), blok kontak **email saja** (tanpa formulir), tombol Tanya Ahli Gizi memakai komponen/tautan WhatsApp yang sudah ada;
   - tiga halaman legal: satu pola bersama (12c: navigasi isi di kiri menempel pada desktop; 12f: navigasi isi jadi kartu di atas pada mobile), tanggal dari `src/config/legal.ts`, kotak "Keadaan darurat" di atas Disclaimer (12e);
   - metadata: judul + `description` per halaman, `alternates.canonical`, **hapus `robots: { index: false }`**;
   - tautan internal (`/kebijakan-privasi`, `/disclaimer`, `mailto:halo@binzi.id`) bisa difokus keyboard.
2. **Tautan di form auth**:
   - `register-form.tsx`: dua `<span>` placeholder "Syarat & Ketentuan" dan "Kebijakan Privasi" menjadi tautan sungguhan yang **membuka tab baru** (`target="_blank" rel="noopener noreferrer"`), supaya isian form tidak hilang. Hapus komentar placeholder.
   - `login-form.tsx`: kalimat "Dengan masuk, Anda menyetujui…" diberi tautan yang sama.
3. **Persetujuan penelitian** (keputusan kartu no. 3–6):
   - migrasi `0005` + skema;
   - centang di form daftar. Copy: **"Boleh pakai data belajar saya, tanpa nama, untuk penelitian ahli gizi BINZI. Tidak wajib; bisa diubah kapan saja di Profil."** Tautan "Kebijakan Privasi" boleh ditambahkan di akhir kalimat;
   - kartu sekali di `/belajar`. Judul **"Bantu penelitian gizi BINZI?"**, isi **"Kami ingin memakai data belajar Anda, tanpa nama, untuk menilai seberapa efektif materi kami. Tidak wajib, dan bisa diubah kapan saja di Profil."**, tombol **"Ya, boleh"** / **"Tidak"**, tautan kecil "Baca Kebijakan Privasi";
   - bagian "Penelitian" di `/profil`. Label centang sama dengan form daftar. Di bawahnya teks status: "Terakhir diubah {tanggal WIB}" atau "Belum pernah dipilih". Pesan sukses mengikuti pola simpan nama yang sudah ada;
   - route `PUT /api/user/research-consent` (pola `src/app/api/user/profile/route.ts`).
4. **Tes**:
   - komponen: setiap halaman memuat kalimat kunci (nama pengelola di S&K dan Kebijakan Privasi, `halo@binzi.id`, "119", tanggal berlaku dari konstanta, kelima baris lokasi server). Tidak ada sisa "[ISI" / "KONFIRMASI" / "Segera hadir" di keempat halaman;
   - integrasi: daftar dengan centang → `true` + waktu terisi; tanpa centang → `false` + waktu terisi; daftar duplikat tidak mengubah akun yang ada; akun Google baru → `null`; `PUT` mengisi kedua kolom; body dengan kunci lain → 400; tanpa sesi → 401; constraint menolak satu kolom terisi tanpa yang lain;
   - e2e: (a) daftar dengan centang → verifikasi → `/belajar` **tanpa** kartu pertanyaan → `/profil` centang tercentang; (b) akun lama (seed, `null`) → kartu tampil → "Tidak" → kartu hilang setelah muat ulang → `/profil` tidak tercentang → ubah → tersimpan; (c) keempat halaman publik tanpa login, 360/768/1280, axe tanpa pelanggaran baru; (d) tautan S&K di form daftar membuka tab baru dan isian form tetap ada.

## Bukan lingkup tugas ini
- Formulir kontak, banner cookie, centang usia, verifikasi orang tua.
- Hapus akun / unduh data (B4). Ekspor data penelitian.
- `sitemap.xml` (S4-04). Mengubah PRD (pemilik mencatat keputusan di STATUS).
- Mengubah kalimat di `docs/content/legal/*.md`.

Jika pekerjaan menuntut menyentuh hal di luar lingkup, **berhenti dan tanyakan**.

## Berkas yang boleh dibuat/diubah
- `src/app/(public)/{tentang,syarat-ketentuan,kebijakan-privasi,disclaimer}/**`
- `src/components/public/**` (komponen halaman legal/tentang baru)
- `src/config/legal.ts` (baru)
- `src/components/shared/auth/register-form.tsx`, `login-form.tsx` (+ tesnya)
- `src/modules/auth/**` (field + hook persetujuan saat daftar), `src/modules/user/**` (service persetujuan)
- `src/app/api/user/research-consent/**` (baru)
- `src/app/(learn)/profil/**`, `src/components/learn/profile/**`, `src/app/(learn)/belajar/(dashboard)/**`, `src/components/learn/learn-dashboard*` (kartu pertanyaan)
- `src/db/schema/auth.ts`, `src/db/migrations/0005_*` (+ `meta/`)
- `e2e/**`

## Selesai jika
- [ ] Keempat halaman sesuai desain di 360/768/1280, teks sama persis dengan `docs/content/legal/*.md`, dan bisa diindeks.
- [ ] Form daftar dan masuk menautkan S&K dan Kebijakan Privasi.
- [ ] Persetujuan penelitian: tersimpan saat daftar, ditanya sekali bila belum ada, bisa diubah di Profil; kedua kolom selalu terisi bersama.
- [ ] Migrasi `0005` aditif; kode `main` lama tetap lolos di atas skema baru (pola S5-07).
- [ ] JSON-LD valid (tempel hasil Rich Results Test atau validator schema.org di PR) dan tidak ada error CSP di konsol.
- [ ] Definisi selesai di `CLAUDE.md` terpenuhi.

## Verifikasi otomatis (agent menjalankan, hasilnya dilampirkan di PR)
- `npm run check` · `npm run build` · `npm run e2e` penuh · `node scripts/check-audit.mjs`
- Tabel mutasi (minimal): waktu persetujuan tidak ditulis di salah satu jalur → tes integrasi merah; kartu `/belajar` tidak memeriksa `null` → e2e (a) merah; route menerima kunci tambahan → tes 400 merah; daftar duplikat menimpa persetujuan → tes merah.

## Verifikasi oleh kamu
- [ ] **Sebelum merge:** jalankan migrasi `0005` di binzi-dev (`npm run db:migrate:binzi-dev`), lalu cek `select count(*) from users where research_consent is not null` = 0.
- [ ] **Setelah deploy:** buka keempat halaman di `https://binzi.id` (tanpa login). Lalu, dengan akun UAT Peserta Lima: `/belajar` menampilkan kartu "Bantu penelitian gizi BINZI?" → pilih → kartu hilang → `/profil` menampilkan pilihan itu.
- [ ] **Google Cloud Console** → OAuth consent screen: isi *Privacy policy* `https://binzi.id/kebijakan-privasi` dan *Terms of service* `https://binzi.id/syarat-ketentuan` (prasyarat publish consent screen, STATUS 24 Des).
- [ ] **Hari tayang:** bila bukan 4 Januari 2027, ganti `LEGAL_EFFECTIVE_DATE` (satu baris, PR kecil).

---
Akhiri sesi dengan **ringkasan PR** sesuai format di `docs/tasks/README.md`.

## Catatan tinjauan 26 Des (fakta kode di `16bc435`)
- Keempat route sudah ada sebagai placeholder `ComingSoon` dengan `robots: { index: false }`. Footer (`site-footer.tsx`) sudah menautkan ketiga halaman legal; `attempt-report-form.tsx` sudah menautkan `/syarat-ketentuan`.
- `register-form.tsx` punya centang S&K wajib dengan dua `<span>` bergaya tautan yang sengaja tidak bisa diklik ("Placeholder marks until the legal pages exist"). `login-form.tsx` punya kalimat "Dengan masuk, Anda menyetujui…" tanpa tautan.
- Better Auth: `user.additionalFields` hanya `role` dan `status` (keduanya `input: false`). Pendaftaran email memakai `/sign-up/email` dengan respons duplikat yang disamarkan (`customSyntheticUser`). Ini yang membuat keputusan kartu no. 4 perlu tes duplikat.
- Cookie sesi: `useSecureCookies` di https, `sameSite: "lax"`, `httpOnly: true`, sesuai klaim Kebijakan Privasi bagian 6. Tidak ada `localStorage`, `sessionStorage`, atau `document.cookie` di kode aplikasi.
- `users.phone` ada di skema, tapi tidak ada route yang mengisinya (`/api/user/profile` hanya menerima `name`). Karena itu nomor telepon **tidak** tercantum di daftar data Kebijakan Privasi. Kalau kelak ada form telepon, Kebijakan Privasi wajib diubah dulu.
- Region dicek 26 Des: Vercel `sin1` (`x-vercel-id`), Supabase `aws-0-ap-southeast-1`, Resend/SES `ap-northeast-1`.
- Migrasi terakhir di repo: `0004_enrollment_cycles`.
