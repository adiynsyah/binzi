# Status Proyek BINZI — catatan untuk melanjutkan di chat baru

> Terakhir diperbarui: 26 Des 2026. File ini dikelola manual (bukan oleh agent) dan hanya untuk melanjutkan percakapan dengan Claude.
> Untuk melanjutkan: buka chat baru, unggah file ini + `docs/tasks/URUTAN-KERJA.md`, lalu pakai prompt di bagian paling bawah.

## Pembaruan 26 Des 2026 — S5-06b di-merge, `halo@binzi.id` aktif, teks legal final, kartu S6-05 (baca ini dulu, lalu 25 Des dan seterusnya)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Posisi
- `main` = `16bc435` (#187). Migrasi terakhir tetap `0004`. Baseline Vitest **2248**.
- **Nomor migrasi berikutnya:** `0005` = S6-05 (persetujuan penelitian), `0006` = S4-01 (modul artikel). Kartu S4-01 sudah diubah.

### Yang di-merge 25 Des
| PR | Isi |
|---|---|
| #186 | STATUS 25 Des, kartu S4-01 dan S5-06b, rencana modul artikel |
| #187 | S5-06b: hitungan "selesai" `/cms/pengguna` mengikuti nilai berlaku (tes kesetaraan daftar = kepala detail = baris detail, 5 kursus + peserta kedua; 3 mutasi merah, 2 mutasi setara dicatat) |

Verifikasi Production #187 (pemilik, UAT Peserta Lima): "1 diikuti · 0 selesai" = baris "Sedang berjalan" ✓. **Cek ini lemah**: kode lama juga memberi 0 untuk keadaan itu (siklus 2 sudah bernilai). Perbedaan hanya terlihat pada akun yang sudah menekan Ulangi tapi belum mengerjakan quiz siklus baru (lama 0, baru 1); buktinya ada di tes + mutasi.

### `halo@binzi.id` (25 Des)
- Penerus email **ImprovMX** paket gratis (1 domain, 25 alias, 500 email/hari). Alias `halo` → Gmail pemilik; catch-all `*` dihapus.
- Vercel DNS `binzi.id` (apex): MX `mx1.improvmx.com` 10, `mx2.improvmx.com` 20; TXT `v=spf1 include:spf.improvmx.com -all`. Terbaca di Google DNS 25 Des. Record Resend (`send.mail`, `rsend.mail`, `resend._domainkey.mail`, `_dmarc`) tidak diubah; `MAIL_FROM` tetap `no-reply@mail.binzi.id`, jadi SPF apex `-all` tidak memengaruhi email BINZI.
- Email uji dari iCloud masuk Kotak Masuk Gmail ✓. Membalas dari Gmail tetap terkirim sebagai Gmail pemilik (paket gratis tanpa SMTP).

### Teks Tentang & legal final (S6-05)
- Sumber: `docs/content/legal/` (dibuat di patch kartu S6-05), disalin dari draf Claude Docs setelah keputusan pemilik. Mulai sekarang berkas itulah sumbernya.
- **Keputusan pemilik 25–26 Des:**
  1. **Tanpa batas usia.** Teks: di bawah 18 tahun mendaftar atas persetujuan orang tua atau wali. Risiko yang diterima: mulai 16 Jan 2027 PP 33/2026 Pasal 38 mewajibkan persetujuan orang tua yang **terverifikasi**; mekanismenya belum ada (±2–3 hari agent bila diputuskan kelak).
  2. Kontak `halo@binzi.id`, balasan 3 hari kerja; **tanpa formulir kontak** (ABT-05).
  3. **Penelitian = persetujuan terpisah, tidak wajib**, bisa diubah di Profil (migrasi `0005`).
  4. **Tanpa banner cookie** (PRD §8.4 meminta banner; hanya cookie sesi wajib + YouTube yang diungkapkan).
  5. Hapus/unduh data lewat email sampai B4; **runbook manual ditulis Claude chat** (belum).
  6. Pengelola dan pengendali data: **Pundra Dara Avindharin, Jakarta Barat**.
  7. "Untuk siapa": "BINZI terbuka untuk siapa pun yang ingin membaca dan belajar dari halaman edukasi gizi kami."
  8. Tim: Pundra (Nutrisionis, "8 tahun mendampingi…" dikonfirmasi) + Adiyansyah Dwi Putra (Engineer). Jam Tanya Ahli Gizi **Senin–Jumat 09.00–17.00 WIB**.
  9. Tanggal berlaku sementara **4 Jan 2027**; diganti tanggal tayang sebenarnya (satu konstanta).
- Region pihak ketiga dicek 26 Des: Vercel `sin1` (header `x-vercel-id` Production), Supabase Singapura (`aws-0-ap-southeast-1`), Resend Tokyo (SES `ap-northeast-1`).
- Belum: tinjauan ahli gizi atas Disclaimer bagian 3; pembacaan oleh orang yang paham hukum.

### Pelajaran 26 Des
1. **Verifikasi Production harus membedakan kode lama dan baru.** Saat menulis langkah verifikasi di kartu, pilih keadaan yang hasilnya *berbeda* antara sebelum dan sesudah perubahan; kalau tidak ada yang mudah, katakan bahwa buktinya ada di tes.
2. **Kebijakan Privasi harus mengikuti skema dan route, bukan hanya UI.** `users.phone` ada di skema tapi tak ada route yang mengisinya. Bila kelak ada, Kebijakan Privasi diubah lebih dulu.

### Tugas pemilik
Tetap dari 25 Des (no. 30–31) dan sebelumnya. No. 29 (keputusan legal) **selesai**. Tambahan:

32. **Tinjauan ahli gizi** atas daftar kondisi di Disclaimer bagian 3 (`docs/content/legal/disclaimer.md`) dan **pembacaan hukum** keempat teks. Boleh setelah PR S6-05 dibuat, sebelum tayang.
33. **Setelah S6-05 tayang:** isi URL Kebijakan Privasi dan S&K di Google Cloud Console → OAuth consent screen.

## Pembaruan 25 Des 2026 — C-15 dan S5-07 di-merge, ulangi kursus lulus di Production (baca setelah 26 Des, lalu 24 Des, 5 Des, 2 Des, 1 Des, 30 Nov, 28 Nov, 22 Nov sore, 22 Nov, 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Posisi
- `main` = `80ac553` (#185). Migrasi terakhir **`0004_enrollment_cycles`** (binzi-dev ✓ 25 Des, sebelum merge). **Koreksi:** "migrasi terakhir tetap `0002`" di 24 Des, 5 Des, dan prompt lama keliru. `0003_course_cover` sudah ada sejak 1 Des (#164).
- Next tetap **16.4.1**. Baseline Vitest **2247 tes / 174 berkas**.
- Gate audit `main`: **2 excused / 0 blocking**. Isinya `better-auth` GHSA-q747-mqgr-4gh7 dan `parse5` GHSA-wp8c-jm64-5g84 (#180, pemilik 24 Des), `soakUntil` 2026-12-29, `expires` 2027-01-05. **Tebing: gate merah Rab 6 Jan 07.00 WIB** bila C-14 belum di-merge.
- Urutan fitur pemilik (24 Des): **B3 ulangi kursus ✓** → S6-05 Tentang + legal (draf teks siap, menunggu keputusan) → Modul Artikel S4 (kartu S4-01 ditulis 25 Des). B4 (hapus akun + unduh data), B5 (filter katalog), dan Video R2 ditunda.
- UAT internal belum dijadwalkan ulang.

### Yang di-merge 24–25 Des

| PR | Isi |
|---|---|
| #179 | STATUS 24 Des |
| #180 | Pengecualian audit `better-auth` + `parse5` sampai C-14 (pemilik) |
| #182 | C-15: e2e dilewati untuk perubahan docs saja |
| #184 | Kartu S5-07 ulangi kursus (B3) |
| #185 | S5-07 ulangi kursus: siklus, potret beku, riwayat nilai |

### C-15 (#182) — e2e hanya bila kode berubah
- Job `changes` membaca `git diff --name-only --no-renames` terhadap base. Daftar aman: `^docs/`, `\.md$`, `^\.github/audit-exceptions\.json$`. Job `e2e` memakai `needs: changes` dan `if: ${{ !cancelled() && (needs.changes.result != 'success' || needs.changes.outputs.code == 'true') }}`. Bila deteksi gagal, e2e tetap jalan (fail-open ke aman).
- Job yang di-*skip* dihitung lulus oleh required check. Filter `paths` di level workflow **tidak** dipakai karena membuat check tertahan Pending dan PR tidak bisa di-merge.
- `workflow_dispatch` ditambahkan untuk menjalankan CI penuh secara manual.
- Bukti: run #436 (PR uji #181) → `changes` 4 s, `ci` 3 m 7 s, `e2e` skipped; PR #183 merge state CLEAN. PR docs kini ±3–5 menit (sebelumnya ±13).

### S5-07 (#185) — ulangi kursus
- **Migrasi `0004`** (aditif): `quiz_attempts.cycle int not null default 1` + `CHECK (cycle >= 1)`; tabel `enrollment_cycles` (potret beku satu siklus: rata quiz, skor Final, Nilai Akhir, status, `completed_at`, `reset_at`; `unique(enrollment_id, cycle)`, FK `on delete restrict`, `CHECK (cycle >= 1)`). Siklus berjalan = `reset_count + 1`.
- **`POST /api/progress/courses/[courseId]/reset`**, satu transaksi: kunci enrollment `FOR UPDATE` → 409 bila belum selesai, ada attempt berjalan, atau ada laporan PENDING → potret dari nilai tersimpan → hapus `lesson_progress` → `reset_count + 1`. `quiz_attempts` tidak pernah dihapus. Body wajib `{ "confirm": true }`.
- Semua pembacaan attempt "hidup" difilter siklus berjalan: gerbang quiz, halaman quiz, progres, Nilai Saya, rekam staf, laporan & reset attempt (modul `recovery`: satu reset admin per quiz **per siklus**, attempt siklus lama → 409 "Attempt ini dari siklus sebelumnya.").
- **Nilai berlaku:** siklus berjalan begitu punya satu hasil; sebelum itu potret siklus sebelumnya. Satu fungsi (`effectiveCycleOf`) dipakai Nilai Saya dan rekam staf.
- UI: blok "Ulangi kursus ini" + dialog (desktop, sheet mobile, centang wajib di keduanya), banner sukses dan chip "Siklus ke-N" di Kursus Saya, riwayat siklus + "Lihat rincian" di Nilai Saya, label siklus di CMS.
- **Tinjauan Claude chat menemukan dua hal**, keduanya diperbaiki di PR yang sama:
  1. *Race "Mulai quiz" vs "Ulangi kursus".* Start membaca siklus tanpa kunci. Bila reset commit di antara baca dan insert, attempt tercatat di siklus lama dan quiz macet permanen (start 500, reset 409). Perbaikan `301647f`: `insertAttemptInTx` mengunci enrollment `FOR SHARE` dan membandingkan `reset_count` sebelum insert → 409 "Kursus ini baru saja diulang. Muat ulang halaman." Tes Postgres asli (e2e 2(d)) + mutasi no. 15.
  2. *Copy bertentangan.* "Nilai itu permanen karena quiz hanya sekali" di progres kursus → "Nilai itu tidak bisa diubah di siklus ini karena quiz hanya sekali." (`2d45d76`).
- Koreksi tinjauan rencana (sebelum kode): siklus attempt dibandingkan dengan `reset_count` **sesudah** kunci; rata quiz potret memakai fungsi murni yang sama dengan submit Final (`lessonScoreAverage`, tanpa `round(avg())` SQL).
- Verifikasi agent: e2e penuh 285 lulus / 30 dilewati; Vitest 2247; 15 mutasi merah; kode `main` lama di atas skema `0004` lulus (2195 tes + `tsc`).
- **Production 25 Des** (pemilik, akun UAT Peserta Lima, kursus [DEMO]): dialog berangka benar (2 materi, 2 quiz, Nilai Akhir 24) → Kursus Saya banner + chip siklus 2 → quiz materi 1 siklus 2 (30) → Nilai Saya "—" berlaku + riwayat siklus 1 (rata 20, Final 30, Nilai Akhir 24 = 20×60% + 30×40% ✓). "Lihat rincian" materi 1 = 40, materi 2 = 0, Final 30 ✓. Quiz materi 1 dibuka ulang → hasil, tanpa tombol mulai ✓. Endpoint reset tanpa login → 401 (bukti kode baru aktif sebelum uji).
- Empat penyimpangan desain diterima: centang wajib juga di sheet mobile (P1); eyebrow "KONFIRMASI" tidak dipasang; badge kartu setelah reset "Belum dimulai" (aturan badge yang ada); kotak blok 7k netral, bukan kuning.

### Draf konten Tentang & legal (S6-05)
- Claude chat menulis draf empat halaman (Tentang Kami, Syarat & Ketentuan, Kebijakan Privasi, Disclaimer medis) di Claude Docs **"Draf konten halaman Tentang & legal BINZI"**. Dasarnya desain 4a, 12c–12e, dikoreksi terhadap kode `2c108aa`, PRD §6.6/§8.4, dan **PP 33/2026** (pelaksana UU PDP, berlaku 16 Jan 2027).
- Bagian "Soal penggunaan AI" di Tentang Kami dihapus atas permintaan pemilik (25 Des).
- Bagian akhir draf berisi **6 keputusan + isian** → tugas pemilik no. 29.

### Keputusan pemilik 24–25 Des
1. Urutan fitur: B3 → S6-05 → Modul Artikel; B4, B5, Video R2 ditunda.
2. E2e dilewati untuk PR docs saja (C-15), dengan opsi jalankan manual.
3. S5-07: P1 centang wajib di mobile; P2 angka besar dari potret siklus sebelumnya sampai siklus baru punya nilai; P3 satu reset admin per quiz per siklus; P4 panel rincian dengan `aria-expanded`; P5 copy disetujui. Empat penyimpangan desain di atas diterima.
4. Hitungan "selesai" di `/cms/pengguna` diperbaiki lewat kartu terpisah S5-06b, mengikuti aturan nilai berlaku (bukan di PR #185, di luar berkas kartu).
5. Konten halaman legal: Claude chat membuat draf lebih dulu; tanpa bagian penggunaan AI.

### Pelajaran 24–25 Des
1. **Kunci di satu jalur tidak melindungi jalur lain yang membaca tanpa kunci.** Setiap tulisan yang bergantung pada nilai yang bisa diubah transaksi lain (di sini `reset_count`) membaca ulang nilai itu di bawah kunci, tepat sebelum menulis.
2. **Insert ber-FK mengambil `FOR KEY SHARE` pada baris induk**: insert menunggu `FOR UPDATE` transaksi lain, tapi setelah menunggu tetap menulis nilai yang dibaca sebelumnya. Menunggu kunci ≠ membaca ulang.
3. **Fitur yang mengubah aturan meninggalkan copy lama yang bertentangan** ("permanen", "bersifat final"). Saat meninjau, grep kata kunci aturan lama di `src/components` dan `src/app`.
4. **Preview berbagi database dengan Production.** Jangan uji fitur yang mengubah data (reset) di Preview sebelum merge; uji setelah deploy di `binzi.id`.
5. **Setelah insiden git agent** (`git checkout` saat memulihkan mutasi ikut membuang perubahan yang belum di-commit), Claude chat membandingkan head PR yang ditinjau dengan head baru. Bila selisihnya hanya perbaikan yang diminta, tidak ada yang hilang (lanjutan pelajaran 2 Nov (uuuu)).
6. **Login di panel browser Claude:** kartu login mengisi email dan password tapi tidak menekan tombol, dan Claude terkunci dari halaman selama password terisi. Pemilik menekan "Masuk" sendiri, atau verifikasi dua klik dikerjakan pemilik di Chrome-nya.
7. **Filter `paths` workflow + required check = PR tertahan Pending.** Skip di level job (`needs` + `if`) dihitung lulus.

### Tugas pemilik (bukan kode)
Tetap dari 24 Des no. 9, 25–28; 22 Nov no. 1–8; 28 Nov no. 11; 2 Des no. 18–21. Tambahan:

29. **Enam keputusan di draf halaman legal** (bagian "Keputusan dan isian untuk pemilik"). Paling mendesak: usia minimal 18 tahun dan alamat email kontak (mis. `halo@binzi.id`, perlu MX penerus email di Vercel DNS; Claude chat bisa memandu). Sesudahnya: isian nama pengelola, tanggal terbit, region server Vercel/Supabase/Resend, tinjauan ahli gizi atas Disclaimer, dan pembacaan oleh orang yang paham hukum.
30. **Lima keputusan Modul Artikel** sebelum S4-02/S4-03 (`docs/tasks/sprint-4/README.md`): gambar di isi, penanda rujukan, hitungan populer, artikel [DEMO] untuk UAT, daftar kategori final (K-04).
31. **Hapus branch remote** `chore/c-15-*` dan `s5/s5-07-ulangi-kursus` bila belum terhapus otomatis.

### Catatan untuk kartu berikutnya
- **C-13 (Next 16.5.2) dan C-14 (`better-auth` 1.7.30 + `parse5` 8.1.1, hapus pengecualian #180)** mulai Sel 29 Des. Prompt dan tinjauan oleh Claude chat; C-14 sebelum Rab 6 Jan.
- **S5-06b** (½ hari) bisa diselipkan kapan saja; tanpa migrasi.
- **S4-01** siap (migrasi untuk seluruh modul artikel; nomornya `0006` sejak 26 Des karena `0005` dipakai S6-05). Jalankan setelah atau di sela S6-05.
- **B4 hapus akun:** `enrollment_cycles` memakai FK `on delete restrict` ke `enrollments`, jadi hapus akun harus menghapus potret siklus lebih dulu. Ekspor data harus memuat riwayat siklus.
- **Reset menghapus detail `lesson_progress` siklus lama** (posisi video, waktu buka) sesuai PRD §11.4 no. 6. Bila penelitian butuh detail itu, perlu tabel arsip sebelum peserta penelitian.
- Bawa pelajaran 25 Des no. 1–3.

## Pembaruan 24 Des 2026 — UAT 11 Des batal, C-12 di-merge, situs pindah ke `binzi.id` (baca setelah 25 Des, lalu 5 Des, 2 Des, 1 Des, 30 Nov, 28 Nov, 22 Nov sore, 22 Nov, 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Posisi
- `main` = `bc9c542` (#178). Tanpa perubahan kode aplikasi sejak 7 Des; migrasi terakhir tetap `0002`; Next **16.4.1**.
- **UAT internal Jum 11 Des tidak dilaksanakan** (pemilik dirawat di rumah sakit). Jadwal ulang belum ditentukan; skenario 7 Des tetap berlaku (alamat diganti ke `binzi.id`). Gladi ulang dan akun P1–P4 (no. 21) juga belum dikerjakan.
- **Situs Production kini `https://binzi.id`** (H-03 selesai 24 Des). `www.binzi.id` dan `binzi.vercel.app` → 308 ke `binzi.id`.
- Gate audit `main`: **0 excused / 0 blocking**; `.github/audit-exceptions.json` = `[]`.

### C-12 (#178, 17 Des) — audit Desember
- 17 Des audit lokal menemukan **`vite` critical GHSA-p4f5-76q4-ffq7** (RCE di dev server yang terbuka ke jaringan; vite hanya dipakai vitest) tanpa pengecualian → gate `main` merah, di samping tiga advisory `cross-spawn` yang pengecualiannya habis Min 20 Des.
- Perbaikan: `npm update cross-spawn vite --before=2026-12-03` → `cross-spawn` 7.0.6 → **7.1.2**, `vite` 8.3.4 → **8.4.1**, plus rantai vite (`rolldown` 1.3.4 + binding, `@oxc-project/types`, `@rolldown/pluginutils`, `postcss`, `nanoid`, `source-map-js`). `package.json` tidak berubah; ketiga pengecualian `cross-spawn` dihapus.
- Ditinjau Claude chat dari klon sendiri: 25 entri lockfile — semua terbit ≤ 3 Des dan **integrity cocok dengan registry**; `npm audit` lockfile PR 0 high/critical (22 moderate).
- Paket baru: `@rolldown/binding-wasm32-wasi` (binding opsional rolldown) dan `napi-windows-process-start-time` 0.1.0 (dependensi opsional vite 8.4.1, khusus `win32`; pemelihara sapphi-red, tim inti Vite; diterbitkan lewat GitHub Actions *trusted publisher* 13 Nov).
- **`postcss` 8.5.29 → 8.5.34 dipaksa vite (`^8.5.34`) tetapi juga dipakai `@tailwindcss/postcss` untuk CSS Production** (Next memakai salinan 8.5.23 sendiri). Changelog 8.5.30–34: perbaikan parsing `url()` kasus tepi, performa `!important`, tipe — CSS BINZI tanpa `url()`. Tampilan Production dicek setelah deploy: normal.
- CI `main` setelah merge: `ci` hijau (4 menit), deploy Vercel selesai.

### H-03 (24 Des) — pindah ke `binzi.id`
Tanpa perubahan kode: alamat situs hanya dari env (`BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`), media dilayani lewat route aplikasi (R2 tanpa CORS), CSP memakai `'self'`.

| Tempat | Perubahan |
|---|---|
| Cloudflare Turnstile | hostname `binzi.id` ditambahkan (`binzi.vercel.app` masih ada) |
| Google OAuth ("BINZI Web (dev)") | origin `https://binzi.id` + redirect `https://binzi.id/api/auth/callback/google`; *authorized domain* `binzi.id` sudah ada; `localhost:3000` tetap |
| Vercel Domains | `binzi.id` → Production; `www.binzi.id` → 308 `binzi.id`; `binzi.vercel.app` → 308 `binzi.id` |
| Vercel env (Production saja) | `BETTER_AUTH_URL` dan `NEXT_PUBLIC_APP_URL` = `https://binzi.id`, lalu redeploy tanpa build cache |
| Vercel env (Preview) | tidak diubah — di Preview `vercelPreviewBaseURL` mengalahkan `BETTER_AUTH_URL` (`src/lib/auth.ts`) |
| GitHub Secret `APP_URL` | `https://binzi.id`; Cron #25 (manual) hijau |

Verifikasi:
- Claude chat: `binzi.id` HTTPS + `/api/health` 200; `www.binzi.id/kursus` dan `binzi.vercel.app/masuk` → 308 dengan path terbawa; Turnstile tampil tanpa error di `binzi.id/masuk`; `POST /api/auth/sign-in/social` menghasilkan `redirect_uri=https://binzi.id/api/auth/callback/google` (bukti `BETTER_AUTH_URL` baru aktif, tanpa kredensial).
- Pemilik: **login Google di Production berhasil untuk pertama kalinya** (→ `/belajar`, tanpa `redirect_uri_mismatch`); daftar `…+test-adi@gmail.com` → tautan email verifikasi mengarah ke `https://binzi.id/`.
- Catatan: Vercel awalnya memasang arah terbalik (`binzi.id` → `www.binzi.id`); dibalik ke apex karena Turnstile, Google OAuth, dan env memakai `binzi.id`.
- Sesi lama di `binzi.vercel.app` tidak terbawa: semua akun login ulang di `binzi.id`.

### Lain-lain
- Cron keep-alive gagal sekali (#21, Min 14 Des dini hari); run lain hijau, Production sehat saat dicek 16 Des → gangguan sesaat.
- **C-13 Next:** rilis keamanan 15 Des (6 high, 2 medium) ditambal di **16.5.2** (15.5.31 untuk 15.x). `npm audit` belum menandai 16.4.1 (cek 17 Des) dan BINZI tidak memakai Server Actions (celah redirect Server Action di Vercel tidak berlaku). Mengikuti aturan soak: **mulai Sel 29 Des**, bukan lewat `next upgrade`.
- Pertanyaan video (7 Des): VdoCipher (DRM, watermark) tidak dibutuhkan untuk kursus gratis; tetap R2 (keputusan 7 Nov, `docs/decisions/video-sumber.md`). Cadangan bila pilot banyak buffering: Cloudflare Stream (adaptive streaming, mesin baru di `PlayerEngine`).

### Keputusan pemilik 7–24 Des
1. UAT 11 Des batal; prioritas pindah domain sebelum UAT dijadwalkan ulang.
2. Alamat utama `binzi.id` (apex), `www` dan `binzi.vercel.app` dialihkan.
3. 2FA Vercel, Resend, DomaiNesia ditunda (bukan penghalang UAT); urutan prioritas: Vercel → DomaiNesia → Resend.

### Pelajaran 7–24 Des
1. **Advisory baru bisa memerahkan `main` tanpa ada commit** (vite muncul saat repo diam 10 hari). Jalankan `npm audit --package-lock-only` di awal setiap sesi setelah jeda panjang.
2. **"Dependensi vite" bisa ikut mengubah build Production**: periksa siapa saja pemakai setiap paket yang berubah di lockfile, bukan hanya yang memaksanya naik.
3. **Paket baru di lockfile diperiksa asal-usulnya** (pemelihara, *trusted publisher*, tanggal, `os`/`optional`), bukan hanya tanggal soak.
4. **Vercel menyarankan `www` sebagai alamat utama** saat apex ditambahkan; cek arah pengalihan sebelum lanjut.
5. **`BETTER_AUTH_URL` bisa dibuktikan tanpa kredensial** dengan `POST /api/auth/sign-in/social` lalu membaca `redirect_uri`; tunggu redeploy selesai sebelum menilai (cek pertama masih alamat lama).
6. **Cron keep-alive gagal bila dialihkan**: setiap pindah alamat, ubah `APP_URL` lalu jalankan Cron manual.
7. Instruksi untuk pemilik selalu menyebut lokasi menu persis; untuk akun uji, jelaskan *plus addressing* Gmail (`nama+label@gmail.com` masuk ke inbox yang sama).

### Tugas pemilik (bukan kode)
Tetap dari 22 Nov no. 1–8, 28 Nov no. 11, 2 Des no. 18–21. **Selesai:** no. 16 (C-12, #178), no. 22 (rotasi token `gh`, 7 Des), no. 23 (stash, 7 Des), no. 24 (V-11 Turnstile gagal, 7 Des), H-03 (24 Des). Diperbarui:

9. *(diperbarui)* **C-13 Next 16.5.2 mulai Sel 29 Des** (soak 14 hari dari 15 Des).
25. **2FA** Vercel → DomaiNesia → Resend; **auto-renew** `binzi.id` (berlaku sampai Des 2027).
26. **Sebelum pengguna nyata:** client OAuth terpisah untuk Production; isi *home page*, *privacy policy*, *terms of service* (`binzi.id`) di Google Auth Platform → Branding, lalu publish consent screen (sekarang Testing — hanya *test user* bisa login Google).
27. **Setelah `binzi.id` stabil ±2 minggu:** hapus hostname `binzi.vercel.app` di Turnstile.
28. **Jadwal ulang UAT internal** + gladi ulang singkat dan akun P1–P4 (no. 18, 21).

## Pembaruan 5 Des 2026 — A9c-1 … A9c-4 di-merge, enam temuan mayor gladi tertutup di Production (baca setelah 24 Des, lalu 2 Des, 1 Des, 30 Nov, 28 Nov, 22 Nov sore, 22 Nov, 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Posisi
- `main` = `3aeb26d` (#174). **A9c selesai sebelum pembekuan fitur Sen 7 Des.** Keenam temuan mayor gladi 2 Des sudah di-merge dan diverifikasi di Production. Tanpa migrasi (terakhir tetap `0002`), tanpa dependensi baru.
- Sisa sebelum UAT Jum 11 Des: tugas pemilik no. 18, 21, 24 dan gladi ulang singkat Sel 8 – Kam 10 Des.
- Gate audit 1 excused / 0 blocking. Gate menghitung **per paket**: dua advisory `cross-spawn` = "1 excused".
- Next tetap **16.4.1** selama UAT (keputusan 5 Des no. 2).

### Yang di-merge 2–5 Des

| PR | Isi |
|---|---|
| #169 | STATUS 2 Des + kartu A9c |
| #170 | A9c-1: timer quiz mengikuti server (3 Des) |
| #171 | Chore audit: pengecualian `cross-spawn` GHSA-m6qr-m48x-3xhh (pemilik, 4 Des) |
| #172 | A9c-2: status quiz sedang berjalan di progres kursus dan Nilai Saya (4 Des) |
| #173 | A9c-3: Turnstile gagal → Banner + "Coba lagi" (4 Des) |
| #174 | A9c-4: copy beranda dan kredensial (5 Des) |

### A9c-1 (#170) — timer quiz
- Waktu tampil = `serverNow` + selisih `performance.now()` (jam monotonik), bukan `Date.now()` + offset sekali hitung. |ΔDate − Δperf| > 2 s → resinkron; `visibilitychange` → resinkron (gerbang 10 s).
- Sisa klien habis → flush jawaban → tanya server lewat `router.refresh()`. **Klien tidak pernah POST submit karena jam perangkat.** DTO dengan `serverNow ≥ expiresAt` → runner mengumpulkan, juga saat mount.
- Penjaga offline sebelum setiap `refresh()`: `navigator.onLine` → probe `/api/health` (4 s, `AbortController`) → "Belum tersambung ke server. Periksa koneksi internet Anda."; listener `online`. Alasannya: `router.refresh()` saat jaringan putus melakukan navigasi keras ke halaman error (Next `fetch-server-response`).
- Copy: "Memeriksa sisa waktu ke server…", "Waktu habis — mengumpulkan jawaban…".
- **V-02 diulang pemilik di iPhone setelah deploy:** jam dimajukan di tengah quiz → tidak terkumpul ✓.

### A9c-2 (#172) — status quiz berjalan
- Progres kursus: status `quiz-berjalan` (materi) dan `berjalan` (Final) dari attempt `IN_PROGRESS`. `isTimeUp = now >= expiresAt` memakai jam server → "waktu habis · buka untuk melihat hasil". Nilai Saya Final: "berjalan" / "waktu habis".
- Query `selectRunningAttemptsForCourse` (progress) dan `selectRunningFinalAttempts` (attempt). Reset attempt mengembalikan `quiz_attempted=false` dan status `IN_PROGRESS` (`revertLessonQuizRow`).
- Diverifikasi Claude chat di Production 4 Des ✓.

### A9c-3 (#173) — Turnstile
- `error-callback(code)` → Banner `role="alert"` "Verifikasi keamanan gagal. Pastikan jam HP diatur otomatis dan koneksi stabil, lalu coba lagi." + "Coba lagi" → `turnstile.reset(widgetId)`. Baris "Kode: …" di luar alert, karena callback bisa terpanggil berulang untuk masalah yang sama dan tidak boleh diumumkan ulang. `error-callback` tanpa nilai kembali (falsy = Turnstile hanya mencatat peringatan; retry otomatis tetap jalan).
- `expired` dan `timeout` → hanya mengosongkan token; Turnstile me-refresh sendiri (`refresh-expired`/`refresh-timeout` = `auto`). **Teks kartu asli (reset otomatis saat expired, Banner saat timeout) keliru terhadap dokumentasi** dan dikoreksi 5 Des.
- Script gagal dimuat → Banner yang sama; "Coba lagi" memuat ulang script **tanpa** `location.reload()`, jadi email/password yang sudah diketik tidak hilang. Menyimpang dari kartu ("Muat ulang halaman"), dicatat di PR.
- e2e tanpa kunci atau build baru: `page.route` pada `https://challenges.cloudflare.com/turnstile/**` — abort (script gagal) dan stub `api.js` (`error-callback("300030")` → reset → `callback`).
- Keempat form (masuk, daftar, lupa password, kirim ulang verifikasi) memakai kontrak yang sama: `key` + `onVerify` + `onExpire` yang mengosongkan token.
- Production 4 Des (Claude chat): bundle baru aktif, jalur normal tanpa Banner ✓. Jalur gagal → tugas no. 24.

### A9c-4 (#174) — copy dan kredensial
- **STR: semua klaim dihapus** (keputusan 5 Des no. 1). `AHLI_GIZI.str = null` → baris dan chip STR tidak dirender. Footer dan panel /masuk, /daftar: "Materi ditinjau ahli gizi". Email selamat datang poin 03: "Materi ditinjau ahli gizi; …"; kalimat pengingat belajar dihapus.
- Statistik hero (3 kursus / 6 kategori / 10 soal) dihapus: tidak ada yang dijamin benar.
- Janji pratinjau tanpa akun dihapus (cara kerjanya, CTA penutup, demo UI).
- 403: helper `roleRequiredMessage()` (`modules/user/schema.ts`) memakai label peran dalam huruf kecil → hanya EDITOR yang berubah ("peran ahli gizi"); member/admin/super admin tetap. Dipakai di `rbac.ts`, `user/policy.ts`, dan policy course/quiz/lesson/media (tiga berkas terakhir di luar kartu, ditemukan saat tinjauan).
- Footer memakai "Materi ditinjau ahli gizi", bukan "Ditinjau ahli gizi", supaya `e2e/kursus-katalog.spec.ts:139` (teks persis) tetap menemukan satu elemen.
- Production 5 Des (Claude chat): `/`, `/masuk`, `/daftar`, `/kursus`, detail [DEMO] — 9 pola lama tidak ada, copy baru ada, tanpa nomor STR ✓. Email selamat datang dicek saat akun peserta baru dibuat (no. 21).

### Keputusan pemilik 4–5 Des
1. **STR: hapus semua klaim** sampai nomor asli dikonfirmasi (menggantikan tugas no. 17). Untuk mengembalikannya: isi `AHLI_GIZI.str`, kembalikan klaim, dan sesuaikan tes yang mengasersi `str === null` (`hero.test`, `tanya-ahli-gizi.test`, `review-claim.test`, `templates.test`).
2. **Next tetap 16.4.1 untuk UAT, tidak lewat `next upgrade --agent=security`.** Rilis keamanan Next.js Sel 15 Des (8 high, 1 medium, 1 low) ditambal di jalur **16.5.x** (16.5.0 rilis 2 Des) → chore C-13 setelah 15 Des, deploy di luar jam sesi UAT. Celah 3 Nov (16.4.5, 7 medium) menyasar Cache Components/`use cache`, runtime Edge, dan self-hosting — grep 4 Des: tidak dipakai BINZI.
3. Pengecualian audit GHSA-m6qr-m48x-3xhh (#171). Kedua entri `cross-spawn` dihapus bersama di C-12.
4. Pesan 403 huruf kecil ("peran ahli gizi"), bukan "Ahli gizi" seperti di kartu.
5. Script Turnstile gagal → "Coba lagi" tanpa muat ulang halaman.

### Insiden git 4 Des (Claude chat)
- 16.19 WIB Claude chat menjalankan `git switch -q main` di repo pemilik saat agent A9c-2 masih punya 18 berkas berubah. HEAD pindah ke `main` dengan berkas tetap berubah, dan `.git/index.lock` tertinggal karena bridge sandbox tidak bisa menghapus berkas (git menghapus lock-nya sendiri).
- Pemulihan: lock dipindah, perubahan diselamatkan lewat stash, branch A9c-3 dibuat ulang dari `dc4ff12`. `stash@{0}` ("salinan A9c-2 akibat git switch Claude") masih ada → tugas no. 23.
- Aturan sejak itu: Claude chat **tidak menjalankan git yang mengubah keadaan** di repo pemilik. Baca dengan `GIT_OPTIONAL_LOCKS=0`; tinjauan PR dari klon sendiri (`git fetch origin pull/N/head`).

### Pelajaran 4–5 Des
1. **Bridge tanpa izin hapus membuat setiap git penulis meninggalkan lock** — termasuk `switch`, `stash`, `commit`. Git penulis hanya oleh pemilik atau agent di terminalnya.
2. **Perilaku pihak ketiga dicek ke dokumentasi sebelum ditulis di kartu** (lanjutan 2 Des no. 6). Teks A9c-3 tentang expired/timeout keliru; tertangkap saat meninjau prompt, bukan setelah kode.
3. **Script pihak ketiga bisa diuji e2e tanpa kunci khusus** dengan `page.route` (abort atau stub), selama URL-nya tetap sehingga CSP tetap lolos.
4. **`router.refresh()` saat offline = navigasi keras** ke halaman error. Jaga dengan probe sebelum refresh (A9c-1).
5. **Gate audit menghitung per paket**, bukan per advisory.
6. **Tinjau semua screenshot, bukan sebagian.** Agent A9c-4 hanya membuka 2 dari 12. Screenshot elemen di 360 tertutup header lengket dan skip-link (cara pengambilan, bukan bug): gulir elemen ke bawah header dan lepas fokus sebelum memotret.
7. **Verifikasi Production menunggu deploy** (±3 menit setelah merge). Cek string baru di HTML/bundle dengan `fetch(…, {cache: "no-store"})` sebelum menilai.
8. **Label UI dipakai di pesan lewat helper yang menyeragamkan huruf**, supaya mengganti satu label tidak ikut mengubah pesan peran lain.
9. `SecurityFatalError` Next muncul di setiap sesi agent A9c-2/3/4; mengulang perintah lolos (pelajaran 19 Nov no. 6). Agent mengabaikan tawarannya dan mencatatnya, tanpa bertanya lagi.

### Kandidat tes flaky (lulus saat diulang, sesi A9c)
- `e2e/beranda.spec.ts:360` (axe saat animasi), `e2e/cms-media.spec.ts:80`, `src/components/cms/content-doc-form.test.tsx`. Bila muncul lagi di CI → kartu perapian.

### Tugas pemilik (bukan kode)
Tetap dari 22 Nov no. 1–8, 28 Nov no. 11, dan 2 Des no. 18–21. **No. 17 selesai** (keputusan: tanpa STR). Diperbarui:

9. *(diperbarui)* **C-13 Next 16.5.x setelah rilis keamanan Sel 15 Des**: PR chore `next` + `eslint-config-next`, CI penuh, deploy di luar jam sesi UAT. Bukan lewat `next upgrade`.
16. *(diperbarui)* **C-12 `cross-spawn` 7.1.2** antara Min 13 – Sab 19 Des; hapus **ketiga** entri pengecualian `cross-spawn` (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, dan GHSA-w3gc-668g-rf8f dari #176, 5 Des). Terlewat → gate merah Sen 21 Des 07.00 WIB.

Tambahan:

22. **Rotasi token `gh`**: token sempat terlihat di keluaran `ps` sesi agent A9c-2. Agent tidak boleh menjalankan `ps` dengan opsi environment.
23. **Bersihkan stash**: `git diff dc4ff12 stash@{0} --stat` (harus kosong) → `git stash drop`.
24. **Uji jalur gagal Turnstile di Production** (Chrome laptop): `/masuk` → DevTools → Network → Request blocking `challenges.cloudflare.com` → muat ulang → Banner muncul; ketik email → matikan blocking → "Coba lagi" → widget muncul, email tetap.

### Catatan untuk kartu berikutnya
- **Gladi ulang singkat Sel 8 – Kam 10 Des di HP:** C5–C6; Turnstile (no. 18) dengan jam otomatis; beranda dan email selamat datang dengan akun peserta baru (no. 21); V-02 **paling akhir**, lalu jam kembali ke Atur Otomatis.
- Setelah UAT: C-12 (13–19 Des), C-13 (≥ 15 Des), lalu putaran 2 (daftar lengkap di kartu A9c, no. 1–20).
- Bawa pelajaran 2 Des no. 1–3 dan 5 Des no. 2, 3, 6, 7.

## Pembaruan 2 Des 2026 — A9a di-merge, gladi UAT A9b (0 blocker, 6 mayor), email sungguhan aktif (baca setelah 5 Des, lalu 1 Des, 30 Nov, 28 Nov, 22 Nov sore, 22 Nov, 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. Jadwal yang berlaku: kartu `docs/tasks/uat/A9c-perbaikan-temuan-gladi.md` ("Jadwal") di atas "Rencana UAT internal 11 Des" (19 Nov).

### Posisi
- `main` = `e4c2614` (#168). **A9a dan A9b selesai.** Berikutnya **A9c** (4 PR kecil agent) sebelum pembekuan fitur Sen 7 Des; mayor paling lambat Rab 9 Des sebagai perbaikan.
- Gladi dijalankan **Rab 2 Des**, sehari lebih awal dari rencana Kam 3 Des.
- Gate audit tetap 1 excused (`cross-spawn`) / 0 blocking.

### Yang di-merge 2 Des

| PR | Isi |
|---|---|
| #165 | STATUS 1 Des |
| #166 | Kartu A9 stabilisasi + gladi UAT |
| #167 | A9a: flake (`expectTouchTarget` toleransi subpiksel, dialog slug tanpa rAF), fokus pasca "Kirim laporan"/"Setujui & reset attempt" ke h1 sekali jalan, matriks §12.6 + `e2e/rbac.spec.ts` matriks API CMS dengan oracle daftar route, sweep tata letak 360/768/1280. Header 640: opsi A (hanya pengukuran; `main-nav` dikembalikan) |
| #168 | Skenario UAT `docs/uat/skenario-uat-putaran-1.md` |

### Data Production (binzi-dev) setelah gladi
- **Akun** (kata sandi hanya di tangan pemilik): Super admin (pemilik), `adi+uat-admin` (Admin), `adi+uat-ahligizi` (Ahli gizi), `adi+uat-p1`, `-p2`, `-p3` (Member), `adiyansyahdwiputra+uat-p4` (Member, daftar sendiri dari iPhone, verifikasi lewat log Vercel), `adiyansyahdwiputra+uat-p5` (Member, daftar + verifikasi lewat **email sungguhan**).
- **Kursus "[DEMO] Gizi Seimbang untuk Keluarga"** (`/kursus/demo-gizi-seimbang-keluarga`) terbit, bersampul, 2 materi × video *unlisted* (70 s, 181 s), 10 + 10 soal, Final 10 soal / 20 menit. `system_settings` 10/60/40 ✓.
- **Draf sisa:** "[UJI] Gladi Ahli Gizi" (dari A2–A11) dan "[UJI B1] Sampul kursus". Tidak publik; hapus menunggu S1-02b.
- **Keadaan akun uji:** P2 laporan R-1 disetujui → quiz materi 1 dikerjakan ulang (100). P3 pernah dinonaktifkan/diaktifkan, perannya diubah bolak-balik, quiz materi 1 = 0 (korban uji V-02). P4 kursus Selesai, Nilai Akhir 54 (40/60, Final 60). Untuk UAT 11 Des, peserta memakai **akun baru** (kini bisa daftar sendiri — email aktif).

### Hasil gladi A9b
- **Lulus:** A1–A12 (Ahli gizi), B3–B10 (Admin/Super admin), C1–C7.5 (peserta; C2–C6c di iPhone Safari 5G), V-04 (halaman + `/api/cms/media` GET/POST + `/api/cms/courses` → 403), V-10 (lihat di bawah), sisi server V-02.
- **V-02 gagal sebagian:** jam iPhone dimajukan 1 jam saat quiz materi berjalan → klien langsung "Waktu habis" dan mengumpulkan (nilai 0); server mencatat 3m 00d, jadi server tidak terkecoh. Penyebab di `quiz-runner.tsx` (offset jam dihitung sekali; `handleTimeUp` POST tanpa tanya server) → A9c-1.
- **V-10:** 5 kata sandi salah → "Terlalu banyak percobaan. Coba lagi dalam 15 menit" (`role="alert"`), kata sandi benar tetap ditolak. Masuk berhasil sebelum 15 menit dari laptop yang sama karena laptop dual-stack: baris `rate_limits` kunci **IPv4** tetap `count` 7 sampai 14.52.38, masuk lewat **IPv6** (kunci lain). Minor → putaran 2.
- **Belum dijalankan:** V-09 (pindai commit sejak 24 Okt), ubah password P4 di HP (diganti uji atur ulang password P5 lewat email ✓), "Keluar dari semua perangkat" dengan dua perangkat aktif.

### Temuan → kartu A9c
| # | Temuan | Label | Ke |
|---|---|---|---|
| 1 | STR contoh "1234 5678 9012 3456" di beranda; klaim "ber-STR aktif" di panel masuk, footer, email selamat datang | mayor | A9c-4 + STR asli dari pemilik |
| 2 | Email Production masih `log` → peserta tertahan verifikasi | mayor | **E-1 selesai 2 Des** |
| 3 | Progres kursus menulis "Quiz belum dikerjakan" saat attempt berjalan | mayor | A9c-2 |
| 4 | Timer klien mengumpulkan saat jam perangkat melompat (V-02) | mayor | A9c-1 |
| 5 | Turnstile gagal di iPhone tanpa pesan/"Coba lagi"; tombol Masuk mati | mayor (bisa naik blocker) | A9c-3 |
| 6 | Beranda menjanjikan materi 1 tanpa akun; email selamat datang menjanjikan pengaturan pengingat | mayor | A9c-4 |
| — | Angka "3 kursus" tetap; istilah "editor" di layar/API | minor (ikut A9c-4) | A9c-4 |
| — | 10 butir minor lain | minor | "Putaran 2" di kartu A9c |

### E-1: email sungguhan aktif (pemilik + Claude chat, 2 Des malam)
- Domain **`binzi.id`** dibeli di DomaiNesia (perorangan; tidak diminta KTP, hanya verifikasi email pemilik ≤ 3×24 jam). Nameserver → `ns1/ns2.vercel-dns.com`. Situs **tetap** `binzi.vercel.app`; `binzi.id` belum dipasang ke project.
- **Jebakan Vercel:** domain yang ditambahkan ke tim **sebelum** nameserver dipindah tidak mendapat zona DNS (*Intended Nameservers* `-`, tombol Add record mati, `vercel dns add` → "binzi.id is not a DNS zone"). Perbaikan: `npx vercel domains rm binzi.id` lalu `npx vercel domains add binzi.id` setelah nameserver Vercel → Intended terisi ✓, Vercel menambah CAA + ALIAS bawaan.
- **Resend:** domain `mail.binzi.id`, Tokyo, click/open tracking **mati**, receiving mati. Record di Vercel DNS: TXT `resend._domainkey.mail` (DKIM), CNAME `rsend.mail` → `rsend-apne1.forge.rmta.net`, CNAME `send.mail` → `send.forge.rmta.net` (Return-Path), TXT `_dmarc` `v=DMARC1; p=none;`. Verified 19.51 WIB.
- **Vercel Production saja:** `MAIL_TRANSPORT=resend`, `RESEND_API_KEY` (Sensitive), `MAIL_FROM=BINZI <no-reply@mail.binzi.id>`. Preview tetap `log`. Tanpa perubahan kode.
- **Uji:** daftar `+uat-p5` → email verifikasi di **Inbox Utama** Gmail (terkirim 1 detik, SES ap-northeast-1), SPF PASS, DKIM PASS `mail.binzi.id`, DMARC PASS → `/daftar/verifikasi` "Akun aktif"; email selamat datang ✓; lupa password → email atur ulang ✓ → masuk dengan password baru ✓.

### Keputusan pemilik 2 Des
1. **Email sungguhan sebelum UAT** (opsi a), lewat `mail.binzi.id`. Pindah situs ke `binzi.id` (H-03 sisa: Google OAuth, hostname Turnstile, `BETTER_AUTH_URL`) → putaran 2.
2. **Pratinjau materi 1 tanpa akun tidak dibangun**; copy diubah (opsi b).
3. Domain utama BINZI **`binzi.id`**.
4. Kartu A9c disetujui lewat merge PR docs.

### Pelajaran 2 Des
1. **HP sungguhan menemukan yang tidak ditemukan e2e:** jam perangkat melompat di tengah attempt, Turnstile di Safari seluler, bilah navigasi bawah menutupi tombol. Gladi ulang Sel 8 – Kam 10 Des tetap di HP.
2. **Ubah jam perangkat (V-02) merusak uji lain** — Turnstile ikut gagal. Jalankan V-02 paling akhir dan kembalikan "Atur Otomatis" segera.
3. **Janji fitur dalam copy juga ada di template email** (pengingat belajar), bukan hanya layar (lanjutan 1 Des no. 4). Telusuri `src/emails/**` saat meninjau copy.
4. **Kunci rate limit per IP berbeda antara IPv4 dan IPv6** untuk satu perangkat dual-stack. Bukti dari tabel `rate_limits`, bukan dari jam.
5. **Urutan Vercel DNS:** pindahkan nameserver dulu, baru tambahkan domain; periksa `vercel domains inspect` (Intended Nameservers) sebelum menambah record.
6. **Klaim proses pihak ketiga diverifikasi, bukan diasumsikan:** Claude chat sempat menulis `.id` perorangan wajib KTP — tidak benar untuk DomaiNesia 2 Des.
7. **Screenshot email berisi token** (verifikasi, atur ulang password) — samarkan `token=…` sebelum dikirim ke chat; tuntaskan atur ulang segera.

### Tugas pemilik (bukan kode)
Tetap dari 22 Nov no. 1–8, 22 Nov (sore) no. 9, 28 Nov no. 11, dan 1 Des no. 16. **No. 14 dan 15 selesai.** Tambahan:

17. **STR asli ahli gizi peninjau** (dengan izin beliau) + konfirmasi masih aktif, **≤ Sab 5 Des**. Tanpa itu A9c-4 menyembunyikan baris STR dan melunakkan klaim.
18. **Turnstile di HP dengan jam otomatis:** 3× 5G + 3× Wi-Fi; catat kode galat; cek Cloudflare → Turnstile → Analytics (solve rate 2 Des).
19. **2FA** di Vercel, Resend, dan DomaiNesia (ketiganya kini memegang DNS, kunci email, dan domain). **Auto-renew** `binzi.id` di DomaiNesia.
20. **V-09:** pindai commit sejak 24 Okt dengan pola STATUS H-11 sebelum UAT.
21. **Akun peserta UAT 11 Des:** penguji daftar sendiri (email aktif) atau dibuat pemilik sehari sebelumnya; jangan memakai P1–P5.

### Catatan untuk kartu berikutnya
- **A9c** ditulis terhadap `e4c2614`; urutan A9c-1 (timer) → A9c-2 (status berjalan) → A9c-3 (Turnstile) → A9c-4 (copy + STR). Setiap PR: rencana ditinjau Claude chat dulu.
- Setelah A9c di-merge: gladi ulang singkat C5–C6 + V-02 di HP, cek beranda/email copy, Turnstile di HP.
- Bawa pelajaran 30 Nov no. 1–5, 1 Des no. 3–6, dan 2 Des no. 1–3.

## Pembaruan 1 Des 2026 — H-04 R2, A-17 storage, dan B1 media library + sampul di-merge (baca setelah 2 Des, lalu 30 Nov, 28 Nov, 22 Nov sore, 22 Nov, 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. Jadwal yang berlaku tetap "Rencana UAT internal 11 Des" di Pembaruan 19 Nov.

### Posisi
- `main` = `27ee737` (#164). **A1–A8 + B1 selesai.** Berikutnya A9 stabilisasi + gladi UAT (kartu belum ditulis). Sisa sebelum pembekuan fitur Sen 7 Des: Rab 2 – Min 6 Des.
- Selasa 1 Des menuntaskan tiga hal yang direncanakan untuk Sel–Sab: H-04 (pemilik), A-17 (rencana Rab 2 Des) dan B1 (rencana Kam 3 – Sab 5 Des). Jadwal maju ±4 hari lagi.
- Baseline Vitest **2107 tes** (angka agent B1; A-17 158 berkas / 1958 tes). E2E lokal B1 250 lulus / 14 dilewati setelah 4 asersi lama diperbarui; job `e2e` CI hijau.
- **Migrasi `0003_course_cover`** (aditif: `courses.cover_media_id` FK `ON DELETE RESTRICT` + indeks, `courses.cover_alt`) sudah dijalankan di binzi-dev **sebelum** merge.
- Gate audit: 1 excused (cross-spawn, di bawah) / 0 blocking.

### Yang di-merge 1 Des

| PR | Isi |
|---|---|
| docs | Kartu A-17 ditulis ulang (9 keputusan teknis) + catatan keputusan `/media/{id}` |
| chore | Pengecualian audit `cross-spawn` GHSA-ghv9-86vm-4v8m (`soakUntil` 2026-12-13, `expires` 2026-12-20) |
| #162 | A-17 lapisan storage R2 |
| docs | Kartu B1 `docs/tasks/sprint-1/S1-06-media-library-dan-sampul.md` (15 keputusan) |
| #164 | B1 / S1-06 media library + sampul kursus (head `1645749`) |

### H-04 selesai (pemilik)
- Langganan R2; bucket `binzi-media-dev` dan `binzi-media-prod` (Standard, URL publik dev mati, tanpa domain kustom).
- Account API token `binzi-media-dev-rw`: Object Read & Write, **hanya** `binzi-media-dev`, tanpa kedaluwarsa, tanpa filter IP. Token untuk bucket prod belum dibuat.
- `R2_*` di `.env.local` pemilik dan di Vercel **Production + Preview** (Sensitive), `R2_BUCKET=binzi-media-dev` di keduanya sampai peluncuran. `STORAGE_DRIVER` tidak diset di Vercel.

### Chore audit `cross-spawn` (1 Des)
- GHSA-ghv9-86vm-4v8m (critical, terbit 1 Des 02.58 UTC): injeksi perintah **khusus Windows** saat menjalankan file batch, `cross-spawn >=7.0.0 <7.1.0`. Lockfile 7.0.6 lewat `eslint` dan CLI `shadcn` (`execa`, `@dotenvx/dotenvx`, `@modelcontextprotocol/sdk`); tidak diimpor `src/`, `e2e/`, `scripts/`, tidak dibundel. Semua PR merah sampai pengecualian masuk.
- Tambalan 7.1.0 (28 Nov 18.48 UTC) disusul 7.1.1 dan 7.1.2 (29 Nov 03.57 UTC) → target **7.1.2**, `soakUntil` 2026-12-13, `expires` 2026-12-20 (maks.).
- Sistem keamanan Claude chat menolak menulis `audit-exceptions.json`; pemilik menerapkannya sendiri dari isi yang disiapkan (sesuai `CLAUDE.md`: pengecualian hanya atas keputusan pemilik).
- **Tebing: gate merah Sen 21 Des 07.00 WIB** bila upgrade belum di-merge. Lihat "Pekerjaan kecil".

### A-17 di-merge (#162)
- Dependensi baru satu-satunya: `aws4fetch` 1.0.20 (28 Agu 2024, tanpa dependensi transitif), dipin eksak dengan `--before`.
- `src/lib/storage-core.ts` murni (config, `fetch`, jam disuntikkan; dipakai tes dan skrip `tsx`) + `src/lib/storage.ts` (`server-only`, terikat `serverEnv`, `StorageNotConfiguredError` 500).
- Presigned PUT menandatangani `content-type` + `content-length` (`allHeaders: true`); masa berlaku GET 60 s–2 jam, PUT 60 s–15 menit, di luar rentang → galat. Kunci objek `{images|videos|documents|storage-check}/yyyy/mm/{uuid v4}.{ext}` (UTC), divalidasi sebelum jaringan. Galat jaringan dibungkus tanpa pesan/`cause` mentah; timeout 10 s.
- `R2_*` opsional tetapi semua-atau-tidak, bentuk `R2_ACCOUNT_ID`/`R2_BUCKET` divalidasi; satu sumber pola untuk env dan skrip.
- `npm run storage:check` (hanya bucket berakhiran `-dev`, fail-closed sebelum request): 8 langkah ✓ di laptop pemilik, termasuk V-07 (GET tanpa tanda tangan → 400), presign kedaluwarsa → 403, PUT dengan ukuran/tipe berbeda → 403/403. `--keep`/`--cleanup` ✓.
- Uji mutasi 10/10 merah. Tinjauan rencana: 8 tambahan (berhenti bila R2 tidak menegakkan `content-length`, galat jaringan tanpa rahasia, timeout, regex kunci eksplisit, satu sumber pola env, `objectUrl` tidak diekspos aplikasi, `X-Amz-Expires` sebelum tanda tangan, mutasi `allHeaders`).

### B1 di-merge (#164)
- `/cms/media` (24a, 24t 768 lembar bawah, 360 grid + detail layar penuh): cari nama/alt, tab Semua/Gambar/Video/Tidak dipakai, urut, "Muat 24 lagi", panel detail (alt bawaan + "Dipakai di"), Salin tautan, Hapus…. Dialog 24b (masih dipakai → 409 dengan daftar tempat; konfirmasi satu aset) dan 24c (banyak file berurutan, progres per file, alt wajib per gambar).
- Unggah lewat server, **maks. 4 MB** (batas body Vercel; menyimpang sadar dari PRD 5 MB), magic bytes JPEG/PNG/WEBP + dimensi oleh parser sendiri (tahan input jahat), ≤ 8000 px, nama file hanya label (`Cc`/`Cf` dibuang). Rate limit **20 unggahan/jam/user** (§12.4) lewat `reserveAttempt`.
- `GET /media/{id}` publik: 302 ke presigned GET 1 jam, `public, max-age=300`; 404 `no-store` untuk bukan UUID/tidak ada/bukan IMAGE; 503 tanpa storage. CSP `img-src` + `https://*.r2.cloudflarestorage.com`.
- Hapus: kunci baris → cek pemilik → hitung ulang pemakaian di dalam kunci → hapus + audit → objek R2 dihapus setelah commit. Audit `media.upload|update_alt|delete`, `course.cover_set|cover_clear`; tanpa kunci objek di DTO, audit, maupun log.
- Sampul: blok SAMPUL di builder (DRAFT saja), pemilih gaya 24d (alt per pemakaian, terisi dari alt aset), **syarat sampul menyala → 7 syarat**. Sampul tampil di katalog, detail (≥ 1024), dasbor, Kursus Saya; `null` → placeholder lama.
- EDITOR melihat dan memakai semua aset, hanya bisa mengubah alt/menghapus aset miliknya (menyimpang sadar dari catatan 24a, mengikuti keputusan 24 Okt).
- e2e memakai `STORAGE_DRIVER=memory` (ditolak env bila `VERCEL` terisi). Uji mutasi 12/12 merah.
- **Tinjauan rencana:** Q1–Q4 dijawab (izin modul `progress`; helper e2e mengunggah satu PNG per worker; rate limit **dikerjakan**, bukan ditunda; pesan video diganti) + 6 tambahan (parser JPEG tahan input jahat, kotak aspek tetap untuk orientasi EXIF, `isStorageConfigured` di memori, pemilih maks. 48, buang `Cf`, mutasi 11–12).
- **Tinjauan PR:** 3 perbaikan dalam satu putaran (catatan kaki 24c menjanjikan unggah video → dihapus; fokus hilang setelah Pasang sampul/Lepas → ke "Ganti"/"+ Pilih dari media" + `toBeFocused()`; `DrizzleQueryError` di log hanya `code=…`).
- **Uji Preview Vercel (Claude chat lewat Claude in Chrome, 1 Des): 11/11 lolos** — unggah PNG 1,3 MB + JPG ke R2 sungguhan, alt kosong ditolak, SVG ditolak di dialog, SVG berskrip bernama `.png` ditolak server (400), `/media/{id}` 302 ke `binzi-media-dev` (3600 s), UUID acak/bukan UUID 404, **V-07** URL R2 tanpa tanda tangan → `InvalidArgument · Authorization`, pasang sampul (alt, syarat ✓, fokus "Ganti"), hapus aset terpakai 409, lepas (fokus "+ Pilih dari media"), hapus kedua aset 204. Production setelah merge: `/cms/media` tampil (build lolos validasi `R2_*`).

### Keputusan pemilik 1 Des
1. **B1 dipilih** untuk minggu ini; **bump Next 16.4.5 ditunda ke putaran 2**.
2. **Gambar disajikan lewat `/media/{id}`** (302 ke presigned GET); bucket tetap privat.
3. Kartu A-17 (9 keputusan) dan B1 (15 keputusan) disetujui lewat merge PR docs.
4. Pengecualian audit `cross-spawn` diterapkan (di atas).
5. **Tugas no. 12 selesai:** akun pemilik dinaikkan ke SUPER_ADMIN di binzi-dev lewat `npm run user:role:binzi-dev`. Akun UAT berikutnya dibuat lewat `/cms/pengguna`.

### Perapian putaran 2 (dari A-17 dan B1)
1. Kompresi/WEBP otomatis (`sharp`), "Ganti file", hapus banyak (24b keadaan kedua), pembersih objek yatim R2.
2. Hapus kolom `courses.thumbnail_url` dan `media_assets.url` (tidak dipakai).
3. ESLint batas impor `storage-core` (tiga blok `no-restricted-imports` saling menimpa — ubah hati-hati); pola `R2_*` pindah ke modul tanpa impor (`env.server.ts` kini menyeret `aws4fetch`).
4. Validasi `responseContentDisposition` di `presignGet` sebelum dipakai untuk nama file unggahan.
5. Redirect `/media/{id}` di-cache CDN Vercel 5 menit: gambar yang baru dihapus rusak sampai 5 menit; URL presigned berganti tiap 5 menit sehingga browser mengunduh ulang. Pertimbangkan cache lebih panjang.
6. Batas gambar 5 MB lewat presigned PUT + CORS (bersama S1-05).
7. Dimensi foto ponsel bisa tertukar (orientasi EXIF tidak dibaca).
8. Detail kursus < 1024 tidak menampilkan sampul (desain 7t, keputusan review PR 153).
9. Kursus draf **"[UJI B1] Sampul kursus"** tertinggal di binzi-dev (hapus kursus = S1-02b). Draf, tidak publik.

### Pelajaran 1 Des
1. **Advisory baru bisa memerahkan semua PR di pagi hari tanpa perubahan kode** (ketiga kalinya setelah 23 dan 28 Okt). Cek gate di awal setiap sesi, sebelum menulis kartu.
2. **Tim kecil + aturan soak: tambalan berumur < 14 hari selalu lewat pengecualian ber-`soakUntil`, dan targetnya versi susulan terakhir** (7.1.2, bukan 7.1.0), karena dua rilis susulan dalam 9 jam menandakan 7.1.0 bermasalah.
3. **Pesan galat dari lapisan lain bisa membocorkan data yang dijaga lapisan ini:** `StorageRequestError` A-17 memuat kunci objek, `DrizzleQueryError` memuat parameter SQL. Log memakai deskriptor khusus, bukan `error.message`.
4. **Copy desain bisa menjanjikan fitur yang belum dibangun** (unggah video di 24c). Periksa setiap kalimat antarmuka terhadap lingkup kartu, termasuk catatan kaki.
5. **Pemicu yang hilang dari DOM setelah aksi membuang fokus ke awal halaman** (skip link terlihat di screenshot penuh). Tentukan target fokus berikutnya dan uji dengan `toBeFocused()`.
6. **Uji Preview Vercel menemukan hal yang tidak bisa diuji e2e:** batas body Vercel, CSP terhadap R2, cache CDN atas redirect, nilai env Preview. Preview dilindungi Vercel Authentication dan cookie BINZI per domain deployment, jadi pemilik harus masuk dua kali di browser yang dipakai Claude.
7. **Akun staf pertama di binzi-dev hanya bisa dibuat dari terminal** (`user:role:binzi-dev`). Ubah peran langsung di tabel `users` tidak mencabut sesi (masa sesi member 30 hari tetap berlaku).

### Tugas pemilik (bukan kode)
Tetap dari 22 Nov no. 1–8, 22 Nov (sore) no. 9, dan 28 Nov no. 11. **No. 12 dan 13 selesai.** Tambahan:

14. **Uji satu unggahan di Production** (`/cms/media` → unggah 1 gambar → hapus lagi) untuk membuktikan nilai `R2_*` Production (diisi terpisah dari Preview).
15. **Akun UAT per peran** (ADMIN, Ahli gizi, member uji) lewat `/cms/pengguna` di Production, dan kursus "[DEMO]" diketik lewat CMS — kini **wajib bersampul** sebelum bisa dikirim.
16. **Upgrade `cross-spawn` ke 7.1.2** antara Min 13 – Sab 19 Des (chore kecil: `npm install --package-lock-only --before=…` lalu hapus entri pengecualian). Terlewat → gate merah Sen 21 Des 07.00 WIB.

### Catatan untuk kartu berikutnya
- **A9 stabilisasi + gladi UAT** ditulis terhadap `27ee737`. Tambahan dari 1 Des:
  - flake e2e: helper `expectTouchTarget` (`e2e/layout/helpers.ts`) membandingkan float mentah `>= 44` → beri epsilon 0,01 (gagal 43.99999 di `cms-pengguna`); axe `color-contrast` beranda saat animasi dijeda;
  - skenario UAT media: unggah, pasang sampul, coba hapus aset terpakai;
  - checklist §12.6 kini mencakup rate limit unggah dan V-07 (keduanya sudah terbukti 1 Des).
- **S1-07b (gambar di isi editor)** hanya bila A9 tidak terganggu; selain itu putaran 2.
- Bawa pelajaran 30 Nov no. 1–5 dan 1 Des no. 3–6 ke kartu berikutnya.

## Pembaruan 30 Nov 2026 — A8 S5-06 pengguna CMS di-merge (baca setelah 1 Des, lalu 28 Nov, 22 Nov sore, 22 Nov, 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. Jadwal yang berlaku tetap "Rencana UAT internal 11 Des" di Pembaruan 19 Nov.

### Posisi
- `main` = `c99f0e1` (#158). **A1–A8 selesai.** Berikutnya A9 stabilisasi + gladi UAT (kartu belum ditulis).
- A8 (±2 hari) selesai dalam satu hari, Sen 30 Nov: tinjauan rencana, sesi agent, dua putaran tinjauan PR, verifikasi manual, merge. Tabel 19 Nov menaruh A8 di minggu Jum 4 – Kam 10 Des, jadi jadwal maju ±5 hari. Sisa sebelum pembekuan fitur Sen 7 Des: Sel 1 – Min 6 Des.
- **Titik cek Sen 30 Nov: aman.** A1–A4 sudah di-merge sejak 22 Nov, jadi daftar B tetap berlaku. B1 (media library + sampul) terblokir: butuh A-17, H-04 R2, dan keputusan penyajian gambar, ketiganya belum ada (tugas pemilik no. 13).
- Baseline Vitest **156 berkas / 1901 tes** (angka agent di `18c0fff`, +5 berkas / +102 tes). Sandbox Claude chat 30 Nov tetap tidak bisa memasang paket npm (registry 403, juga di VM perangkat), jadi angka ini dan uji mutasi belum diulang di sandbox. Gate audit 0 high/critical.
- **Tanpa migrasi.** Migrasi terakhir tetap `0002_attempt_reports`; binzi-dev tidak perlu disentuh.
- CI: `64c3897` `ci` 3m06s, `e2e` 11m01s; `18c0fff` hijau sebelum merge (durasi tidak dicatat). E2E lokal penuh 251 lulus / 14 dilewati (8,9 menit) di `64c3897`; tidak diulang setelah empat perbaikan (job `e2e` CI yang membuktikan).

### Yang di-merge 30 Nov

| PR | Isi |
|---|---|
| #158 | S5-06 pengguna CMS `/cms/pengguna` (11 commit, head `18c0fff`) |

### S5-06 di-merge (#158)
- **Gerbang masuk akun nonaktif** di `databaseHooks.session.create.before`, setelah kata sandi diperiksa: `SUSPENDED` → 403 `account_suspended` (email; Google → `?error=account_suspended`), `DELETED` → 401 identik kata sandi salah. Banner 25d di `/masuk`. Kata sandi salah tetap pesan biasa, jadi status akun tidak bisa ditebak.
- `session.create.after` (`recordSessionLogin`): `users.last_login_at = now()` sekaligus membaca ulang status (`update … returning status`) dan menghapus sesi itu bila akun sudah bukan `ACTIVE`. Ini menutup celah serentak "masuk vs dinonaktifkan" (insert sesi yang tertahan kunci FK bisa lolos setelah admin commit).
- Modul `user`:
  - baca: `listUsersForCms` (hitungan tab satu statement, saringan, cari `ILIKE` dengan escape, urut "Terakhir aktif"/"Terbaru mendaftar", 25 per halaman), `getUserForCms` (detail, `capabilities`, riwayat admin maks. 20);
  - mutasi: `changeUserRole` (Super admin), `setUserStatus`, `revokeUserSessions`. Satu transaksi: kunci aktor + target (urut id, `for update`) → baca ulang aktor (403) dan target (404) → hitung sesi hidup → diri sendiri (409, selalu sebelum peringkat) → peringkat (403) → tulis → audit `user.*` beralasan;
  - kebijakan murni `adminLock`/`adminCapabilities`; `listUsers` lama dihapus.
- `attempt`: `getLearnerRecordForStaff` (sumber sama dengan Nilai Saya). `recovery`: `listPendingReportsForUser`, `reporter.id` → tautan "Lihat profil" di 26b.
- Tiga route `/api/cms/users/[userId]/{role,status,sessions}`; RBAC `/cms/pengguna` → `prefix`; `CMS_TABLE_PAGE_SIZE` 25; `formatWibActivity`.
- Halaman `/cms/pengguna` (25a/25t) dan `/cms/pengguna/[id]` (25b) + empat dialog (ubah peran 25c, nonaktifkan 25d, aktifkan kembali, keluarkan dari semua perangkat).
- Tes: Vitest +5 berkas / +102 tes; e2e `cms-pengguna.spec.ts` (3 tes); tes axe baru; baris `rbac.spec.ts` `/cms/pengguna/[id]`; `deleteCoursesInE2eDb` menghapus `quiz_attempt_reports` (perapian S3-03 no. 8 ✓). Uji mutasi 35 nomor (+ varian 29a/29b dan "tanpa sticky") merah sesuai prediksi.

**Tinjauan rencana (Claude chat) — 9 tambahan, semua dikerjakan:**
1. `toSQL()` verbatim; kueri riwayat menggabungkan `users "actor"`, jadi `created_at`/`id` wajib bernama tabel.
2. Celah serentak masuk vs nonaktifkan ditutup di after-hook (di atas).
3. `revokedSessions` / "{n} sesi diakhiri" = sesi **hidup**, sama dengan angka "Sesi aktif".
4. Paginasi: total 0 → halaman 1, offset 0.
5. Mutasi 27–32 (DELETED, riwayat reset milik user lain, laporan per user, filter "punya materi", target soft-deleted, after-hook).
6. Akun `SUSPENDED` tetap bisa diubah perannya oleh Super admin.
7. Tes yang membuktikan urutan cek: peran sebelum parse (body tidak sah tetap 403), diri sendiri sebelum peringkat.
8. Contoh `listUsers` di `src/modules/README.md` diganti (izin satu baris).
9. Login Google akun `DELETED` berakhir di pesan umum `google_failed` (diterima sampai B4).

**Tinjauan PR putaran 1** (diff 52 berkas + 13 screenshot; tes tidak dijalankan di sandbox) — empat perbaikan, masing-masing satu commit:
1. **Bug:** dialog Ubah peran, setelah sukses, memilih peran lama saat dibuka lagi (form di-reset dengan peran sebelum refresh; tesnya malah mengunci perilaku salah). Sekali klik bisa mengembalikan peran → `b4fda38`, reset dari props terkini setiap dialog dibuka.
2. **360:** tabel Nilai quiz memotong kolom Dikerjakan + Aksi; "Reset…" tersembunyi di gulir samping dalam kotak → `7de64e9`, baris dua tingkat di bawah 640.
3. **768:** saringan "Nonaktif" tersembunyi karena Urut sebaris sejak 640 → `ae5e249`, Urut di baris sendiri di bawah 1024.
4. **1280×800:** tombol dialog Ubah peran di bawah lipatan 90dvh → `18c0fff`, kaki dialog sticky (keempat dialog).

Putaran 2: keempatnya benar. Agent menemukan versi pertama no. 2 rusak (setiap kata menumpuk) dan menambah tes "baris selebar kotak".

**Verifikasi manual (30 Nov, Claude chat lewat browser bawaan aplikasi desktop, DB lokal, branch `18c0fff`): langkah 1–6 kartu lolos.**
- Empat akun uji `uji-{a,b,admin,super}.s506@example.com` dibuat lewat `/daftar` di `binzi_local` (A kini Ahli gizi). Hanya lokal; boleh dibiarkan.
- Browser bawaan punya satu profil, jadi "jendela A dimuat ulang" diganti bukti lain: "Sesi aktif" A 1 → "Tidak ada", lalu login A ditolak. Masuk sebagai akun kedua tanpa keluar dari A lewat `POST /api/auth/sign-in/email` dengan token uji Turnstile.
- Dialog Ubah peran dibuka lagi setelah sukses → peran baru terpilih dan bertanda "SAAT INI" (perbaikan no. 1 terbukti di browser).
- 360: tanpa gulir samping; saringan, kartu, tombol aksi ≥ 44 px; tombol dialog 312×48 terlihat tanpa menggulir. Temuan kecil: tautan "Reset…" 46×17 px (perapian no. 5).

### Keputusan pemilik 30 Nov
1. **Rencana agent A8 disetujui** dengan 9 tambahan Claude chat (izin README satu baris diberikan).
2. **#158 di-merge** setelah CI `18c0fff` hijau dan verifikasi manual langkah 1–6.
3. **Cek akun SUPER_ADMIN binzi-dev dilewati dulu** (tugas no. 12 tetap terbuka). Wajib sebelum akun UAT dibuat lewat `/cms/pengguna` di Production.

### Perapian putaran 2 (dari S5-06)
1. Daftar ≥ 1024: kepala kolom "MASUK VIA" dan "TERAKHIR AKTIF" terlipat dua baris (25a satu baris); kaki paginasi di luar kotak tabel (25a di dalam).
2. Breadcrumb ganda di detail (topbar + `ContentDocBreadcrumb`, pola editor materi). `ContentDocBreadcrumb` memakai `<a>` biasa (muat ulang penuh) dan menyeret TipTap ke bundel klien halaman detail → pindahkan ke berkas sendiri.
3. Detail 768: breadcrumb terlipat tiga baris dan dua tombol aksi bertumpuk di kanan. 1280: gembok "Hanya Super admin" turun baris di kotak Peran.
4. `<select>` Urut berpindah halaman saat `onChange`; tombol panah keyboard ikut memicu navigasi (WCAG 3.2.2).
5. Target sentuh < 44 px: "Reset…"/"Lihat laporan" di 360 (46×17), "Lihat profil" di 26b.
6. Kaki dialog sticky memakan ±165 px dari sheet 360.
7. Setiap login ikut mencap `users.updated_at` (`$onUpdate`); kolom itu tidak dibaca di mana pun.
8. Sisa yang diketahui: masa sesi (30 hari/8 jam) tidak dihitung ulang bila ubah peran serentak dengan login; login Google akun `DELETED` → `google_failed` (B4).
9. Teks bantuan `npm run user:role:binzi-dev` tanpa argumen menulis contoh `npm run user:role -- …` (seharusnya `user:role:binzi-dev`).

### Pelajaran 30 Nov
1. **Tes "buka lagi setelah sukses" wajib me-render ulang dengan data hasil refresh.** Tes dialog A8 mengasersi radio lama tercentang tanpa me-render ulang, sehingga mengunci bug (pola 8 Nov no. 9).
2. **Aksi utama di dalam wadah `overflow-x-auto` lolos dari cek gulir halaman** (21 Nov no. 8 terulang). Asersi `scrollWidth ≤ clientWidth` pada wadahnya dan posisi aksi di dalam kotak.
3. **Strip gulir yang berbagi baris dengan kontrol lain menyembunyikan item terakhir di lebar tengah** (768) tanpa penanda. Asersikan semua item `toBeInViewport({ ratio: 1 })` di 768.
4. **Dialog tinggi dibatasi 90dvh:** tombol kirim harus terlihat di 1280×800 tanpa menggulir isi dialog; `toBeInViewport` ikut menghitung kliping wadah.
5. **`grid` pada `<tr>` di dalam `display: table` menyusut ke lebar minimum** (temuan agent). Ubah tabelnya ke `block` dulu dan uji lebar baris = lebar kotak.
6. **Verifikasi manual lewat browser bawaan bisa dikerjakan Claude chat**, dengan batas satu profil (tidak ada dua akun serentak) dan pemilik yang menyalin tautan verifikasi dari terminal `npm run dev`.
7. **Tawaran upgrade keamanan Next menghentikan agent 6 kali sebelum PR, lalu beberapa kali lagi saat perbaikan.** Biaya ini berulang di setiap sesi sampai bump diputuskan (tugas no. 9).

### Tugas pemilik (bukan kode)
Tetap dari 22 Nov no. 1–8, 22 Nov (sore) no. 9, dan 28 Nov no. 11–12 (no. 12 dilewati 30 Nov, belum selesai). Tambahan:

13. **Putuskan B1 sebelum menyusun minggu Sel 1 – Min 6 Des.** B1 butuh A-17, H-04 R2, dan keputusan penyajian gambar. Pilihan: lewati B1 dan kerjakan B2 preview (±1 hari) + B3 ulangi kursus (±2 hari), yang muat sebelum pembekuan; atau selesaikan H-04 + keputusan gambar dulu.

### Catatan untuk kartu berikutnya
- **A9 stabilisasi + gladi UAT** (±2½ hari) ditulis terhadap `c99f0e1`:
  - akun UAT per peran dibuat lewat `/cms/pengguna` di Production setelah tugas no. 12;
  - skenario UAT admin: cari + nonaktifkan + coba masuk + aktifkan kembali, ubah peran, lapor → setujui → kerjakan ulang;
  - cek 360/768/1280 dan checklist §12.6;
  - ambil perapian S3-03 no. 4–6 dan S5-06 no. 5 bila ada waktu.
- Bawa pelajaran 22 Nov no. 1–6, 22 Nov (sore) no. 1–8, 28 Nov no. 1–7, dan 30 Nov no. 1–5 ke kartu berikutnya.

## Pembaruan 28 Nov 2026 — A7 S3-03 lapor gangguan + reset attempt di-merge, kartu A8 S5-06 siap (baca setelah 30 Nov, lalu 22 Nov sore, 22 Nov, 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. Jadwal yang berlaku tetap "Rencana UAT internal 11 Des" di Pembaruan 19 Nov.

### Posisi
- `main` = `cf00bff` (#156). **A1–A7 selesai.** Berikutnya A8 S5-06 pengguna CMS (kartu masuk lewat PR docs ini).
- Tidak ada sesi 23–27 Nov. A7 (±3 hari, dijadwalkan mulai minggu Jum 27 Nov – Kam 3 Des) selesai dalam satu hari, Sab 28 Nov: sesi agent, dua pertanyaan agent, satu putaran tinjauan PR, satu perbaikan copy. Jadwal tetap maju ±5 hari dari tabel 19 Nov. Titik cek Sen 30 Nov aman: A1–A4 sudah di-merge, daftar B tidak batal.
- Baseline Vitest **151 berkas / 1799 tes** (diukur agent A7 di `1c64624`; pohon kode sama dengan `cf00bff`). Sandbox Claude chat 28 Nov tidak bisa memasang paket npm, jadi angka ini belum diukur ulang di sandbox. Gate audit 0 excused / 0 blocking / OK (21 info/low/moderate).
- **Migrasi terakhir `0002_attempt_reports`**; binzi-dev sudah dimigrasi sebelum merge (`select count(*) from quiz_attempt_reports` = 0, 28 Nov).
- CI PR 156: `ci` 3m13s (`b5999ae`), `e2e` 11m57s (`065ccd8`); `1c64624` hijau sebelum merge. E2E lokal penuh 246 lulus / 14 dilewati (7,9 menit).

### Yang di-merge 28 Nov

| PR | Isi |
|---|---|
| #156 | S3-03 lapor gangguan quiz + `/cms/reset-attempt` (8 commit, head `1c64624`) |

### S3-03 di-merge (#156)
- Migrasi `0002`: tabel `quiz_attempt_reports` (nomor `R-{n}` identity, `UNIQUE(attempt_id)`, dua `CHECK` keputusan, indeks `(status, created_at)`) + dua enum.
- Modul baru `recovery`: halaman laporan peserta (lima state: form, menunggu, disetujui, ditolak, sudah-direset), kirim laporan, antrean, tinjau, setujui/tolak, cari email untuk reset tanpa laporan, reset manual. Satu pintu reset `resetAttemptInTx` (kunci laporan → attempt; penjaga Final hidup dan satu reset per quiz; audit `attempt.reset`).
- `progress`: `revertLessonQuizResult`, `revertFinalQuizResult` (menerima `tx`).
- Tiga route API; RBAC `/cms/reset-attempt` → `prefix`; tautan "Laporkan gangguan" di kedua layar hasil quiz.
- Tes: +8 berkas / +86 tes; e2e `reset-attempt.spec.ts` (3 tes); tes axe baru; baris `rbac.spec.ts` untuk `/cms/reset-attempt/baru` dan `/[nomor]`.
- **Reset attempt manual lewat SQL Editor (bagian "Reset attempt manual sebelum A7") tidak dipakai lagi.** Pakai `/cms/reset-attempt/baru`. SQL itu hanya untuk keadaan darurat; ia tidak menulis audit log dan tidak menutup laporan menunggu.

**Pertanyaan agent saat sesi (dijawab pemilik 28 Nov):**
1. **Form keputusan 26b tanpa pilihan awal** (desain menampilkan "Setujui" terpilih). Tombol "Simpan keputusan" sampai ada pilihan; kirim tanpa pilihan → "Pilih keputusan." tanpa `fetch`. Pola sama di `/baru`.
2. **Laporan untuk attempt ber-`reset_at` → 409** "Quiz ini sudah pernah direset.", dengan tes terpisah dari "quiz yang pernah direset" (attempt hidup ke-2).
3. Izin tambahan `e2e/rbac.spec.ts`, yang terlupa di kartu (lihat pelajaran no. 1). Baris `/[nomor]` memakai nomor yang tidak ada (`2147483647`), jadi ADMIN+ diasersikan 404.

**Tinjauan PR putaran 1** (membaca diff, deskripsi PR, dan 12 screenshot; tes tidak dijalankan di sandbox):
- tidak ada temuan yang menghalangi merge: transaksi, penjaga, allowlist DTO, dan urutan cek sesuai kartu; 20 mutasi + 15b merah;
- petunjuk kolom alasan di `/baru` berjanji "Tampil di halaman laporan peserta", padahal reset tanpa laporan tidak punya halaman laporan (desain 26c mengandalkan email) → `1c64624`: prop `reasonHint`, copy "Masuk audit log. Tampil di halaman laporan peserta hanya bila attempt ini punya laporan menunggu." (usulan).

**Verifikasi manual pemilik S3-03:** migrasi binzi-dev ✓ 28 Nov; alur manual (langkah 1–6 kartu) belum dilaporkan — jalankan sebelum A9.

### Keputusan pemilik 28 Nov
1. **#156 di-merge** setelah migrasi `0002` binzi-dev.
2. **Kartu A8 S5-06** ([kartu](tasks/sprint-5/S5-06-pengguna-cms.md)) masuk lewat PR docs ini. Ditulis terhadap `6cbf217`, ditinjau ulang terhadap `cf00bff`. 15 keputusan teknisnya usulan Claude chat; me-merge PR docs = menyetujuinya. Yang terpenting:
   - **tanpa migrasi**;
   - **gerbang masuk akun nonaktif** di hook sesi Better Auth (403 `account_suspended`, juga lewat callback Google) + banner 25d di `/masuk`. Sekarang akun `SUSPENDED` yang memasukkan kata sandi benar tetap mendapat sesi;
   - `users.last_login_at` mulai diisi; "Terakhir aktif" = yang lebih baru antara login terakhir dan `enrollments.updated_at`;
   - Admin menindak MEMBER/EDITOR saja; Super admin menindak semua kecuali dirinya; ubah peran hanya Super admin; semua aksi pada akun sendiri ditolak;
   - setiap mutasi mengunci aktor + target lalu membaca ulang keduanya, jadi dua Super admin tidak bisa saling menurunkan bersamaan;
   - ubah peran dan nonaktifkan mencabut semua sesi; audit `user.*` dengan alasan wajib;
   - progres & nilai di detail dari sumber yang sama dengan Nilai Saya; reset menaut ke halaman A7;
   - tanpa email, tanpa Ekspor CSV; peran staf hanya untuk email terverifikasi.

### Perapian putaran 2 (dari S3-03)
1. **Celah serentak: reset quiz materi vs peserta memulai Final** (dicatat agent). Akibatnya Final berjalan dengan satu skor materi kosong, lalu perhitungan Nilai Akhir gagal keras saat dikumpulkan (juga saat kedaluwarsa) dan peserta tertahan sampai diperbaiki lewat SQL. Jendelanya hitungan milidetik. Perbaikan: kunci baris `enrollments` (`for update`) di `startFinalQuiz` dan `resetAttemptInTx` (menyentuh `attempt`).
2. **Celah serentak: laporan dikirim tepat saat reset tanpa laporan** (ditemukan di tinjauan). `resetAttemptManually` mencari laporan menunggu sebelum mengunci attempt, jadi laporan yang di-commit di antaranya tetap `PENDING` di attempt yang sudah direset; menyetujuinya → 409, menolaknya masih bisa. Perbaikan: cari ulang laporan menunggu setelah attempt terkunci.
3. **"Terhenti di soal" = jawaban tersimpan + 1** (rumus kartu) salah bila jawaban tidak berurutan. Screenshot tinjau: soal 10, 6, 1 terjawab → "Terhenti di soal 4". Benar: posisi pertama yang belum dijawab.
4. Fokus setelah "Kirim laporan" dan "Simpan keputusan" jatuh ke `body` (form hilang setelah `router.refresh()`) → fokus ke h1 state baru.
5. Copy "Biasanya selesai dalam 1×24 jam kerja" (kartu) bertentangan dengan tenggat 24 jam kalender → "Biasanya selesai dalam 24 jam." (usulan).
6. Visual: tombol "Kerjakan ulang" merah di kotak hijau (7i-3 hijau); tiga kotak angka 26b bertumpuk penuh di 360; panel keputusan tanpa latar kolom 26b; tab antrean bergaris bawah (pola `course-list`), bukan pil 26a.
7. Urutan daftar reset manual hanya per judul kursus; dua kursus berjudul sama bisa bercampur (tambah `courseId` sebagai pemecah seri).
8. `deleteCoursesInE2eDb` tidak menghapus `quiz_attempt_reports` → **dikerjakan di A8** (izin satu baris di kartu).

### Pelajaran 28 Nov
1. **Kartu dengan `page.tsx` CMS baru wajib mengizinkan `e2e/rbac.spec.ts`.** Oracle cakupannya memerahkan e2e penuh untuk halaman tanpa baris (pelajaran 7 Nov no. 8). Kartu A7 lupa; agent tertahan sampai izin diberikan.
2. **Tes urutan dengan dua baris seri bisa lolos kebetulan** karena urutan alami PGlite sama dengan harapan (mutasi 15b hijau). Pakai ≥ 4 baris seri yang disisipkan dengan urutan id berbeda dari urutan insert dan harapan.
3. **Dua penjaga yang tumpang tindih butuh data yang memisahkan jalurnya.** "Attempt ber-`reset_at`" juga tertangkap oleh "quiz pernah direset"; hanya attempt hidup ke-2 yang membuat mutasi penjaga kedua merah.
4. **Copy desain yang bergantung pada fitur yang tidak dibangun harus ditelusuri ke semua layar.** Kartu membuang email dari 7i dan 26b, tapi petunjuk alasan 26c masih berjanji alasan sampai ke peserta.
5. **Data e2e yang tidak rapi membuka asumsi.** Jawaban lewat API mengikuti `order_index`, bukan `question_order` acak; itulah yang memperlihatkan rumus "Terhenti di soal" salah.
6. **Penjaga baca-lalu-tulis lintas modul butuh baris kunci bersama.** Reset mengunci attempt; mulai Final mengunci hal lain; penjaga "Final hidup" bisa terlewat.
7. **Cari data yang bisa dibuat transaksi lain setelah mengunci sumbernya, bukan sebelum.** Baris yang belum di-commit tidak terlihat dan tidak ditunggu `for update`.
8. **Tawaran keamanan Next 16.4.1 menghentikan build/webServer 5 kali di satu sesi**, termasuk dua kali beruntun saat screenshot. Ini biaya waktu agent yang nyata; masuk pertimbangan tugas pemilik no. 9.

### Tugas pemilik (bukan kode)
Tetap dari 22 Nov no. 1–8 dan 22 Nov (sore) no. 9. No. 10 (migrasi `0002`) ✓ 28 Nov. Tambahan:

11. **Verifikasi manual S3-03** (langkah 1–6 kartu) sebelum A9, termasuk DevTools 360: tombol "Kirim laporan" tidak tertutup navigasi bawah saat digulir sampai bawah.
12. **Setelah A8 di-merge:** pastikan binzi-dev punya minimal satu akun SUPER_ADMIN (`npm run user:role:binzi-dev`). Akun UAT per peran lalu diatur dari `/cms/pengguna`.

### Catatan untuk kartu berikutnya
- **A8 S5-06** masuk lewat PR docs ini, ditinjau terhadap `cf00bff`. Baseline 151 / 1799. Rencana agent ditinjau di chat — terutama `toSQL()` kueri daftar, urutan transaksi mutasi, dan hasil uji gerbang masuk.
- **A9:** skenario UAT admin memuat nonaktifkan + coba masuk, dan alur lapor → setujui → kerjakan ulang. Ambil butir perapian S3-03 no. 4–6 bila ada waktu.
- Bawa pelajaran 22 Nov no. 1–6, 22 Nov (sore) no. 1–8, dan 28 Nov no. 1–7 ke kartu berikutnya.

## Pembaruan 22 Nov 2026 (sore) — A5 S6-02 dan A6 S5-05 di-merge, kartu A7 S3-03 siap (baca setelah 28 Nov, lalu 22 Nov, 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. Jadwal yang berlaku tetap "Rencana UAT internal 11 Des" di Pembaruan 19 Nov.

### Posisi
- `main` = `fd72bea` (#154). **A1–A6 selesai.** Berikutnya A7 S3-03 lapor gangguan + `/cms/reset-attempt` (kartu masuk lewat PR docs ini).
- A5 dan A6 dijadwalkan Jum 27 Nov – Kam 3 Des; keduanya selesai Min 22 Nov (kartu, sesi agent, tinjauan rencana, dua–tiga putaran tinjauan PR, verifikasi manual). Jadwal maju ±5 hari dari tabel 19 Nov.
- Baseline Vitest **143 berkas / 1713 tes** (diukur di sandbox Claude chat pada `fd72bea`). Gate audit 0 excused / 0 blocking / OK (21 info/low/moderate). Tanpa migrasi, tanpa dependensi baru sejak `0001`.
- CI terakhir: PR 153 `aeba86f` — `ci` 3m5s, `e2e` 9m16s; PR 154 `1bc32d2` — `ci` 3m20s, `e2e` 11m17s. Rentang `e2e` 8m40s–11m23s sejak 21 Nov adalah variasi runner, bukan tren (PR 148 sudah 11m5s).

### Yang di-merge 22 Nov

| PR | Isi |
|---|---|
| #151 | Docs: STATUS 22 Nov, kartu S6-02 katalog + detail kursus |
| #152 | Docs: kartu S5-05 profil dasar |
| #153 | S6-02 katalog `/kursus` + detail `/kursus/{slug}` (8 commit, head `aeba86f`) |
| #154 | S5-05 profil dasar `/profil` (6 commit, head `79d4717`) |

### S6-02 di-merge (#153)
- Bacaan publik modul `course` (`getPublicCatalog`, `getPublicCourse`) dengan subquery ber-alias yang ditulis tangan di kedua sisi; DTO publik dengan allowlist termasuk baris outline.
- `/kursus` dan `/kursus/[slug]` ƒ (menyimpang dari PRD §10.4, keputusan 3 kartu); CTA tamu/member di klien; keadaan kosong katalog = copy keadaan C dasbor.
- Tindak lanjut S5-04: `kembali` → `/kursus/{slug}`; 13c "Lihat →".
- Tes: +5 berkas / +32 tes; e2e `kursus-katalog.spec.ts` (2 tes); langkah axe member + tamu.

**Tinjauan rencana:** prediksi mutasi 4 agent ("`lessonCountSql` tetap hijau") salah — dirender ulang dengan `QueryBuilder` drizzle 0.45.3: di SELECT satu tabel subquery menjadi `where "course_id" = "id"`, dan `"id"` terbaca sebagai `lessons.id` → jumlah 0. Mutasi itu merah di PR.

**Tinjauan PR putaran 1** (sandbox: 138 / 1656):
- konten menempel ke footer di semua lebar — **kesalahan kartu**: `PageContainer className="pt-8"` adalah pola `(learn)` yang tanpa footer; halaman publik memakai `pb-16 sm:pb-20` (pola `ComingSoon`);
- "12 menit" di sampul katalog tidak terbaca pembaca layar (`CoverBlock` `aria-hidden` termasuk anaknya) → `sr-only` di baris level;
- tes urutan outline tidak mengunci pemecah seri `id asc` (urutan insert = urutan id; dibuktikan: tanpa `asc(id)` tetap hijau);
- ≥ 1024 CTA turun ±250 px dari 7b (kepala selebar penuh) → kepala masuk kolom kiri lewat grid; sampul CTA disembunyikan < 1024 (bar 7t).

**Putaran 2:** tes urutan masih lolos dengan `orderBy(id)` saja — "Materi 3" bertanda "id terkecil" di komentar tetapi memakai seed terbesar. **Putaran 3:** seed 63 → 60; kedua mutasi merah.

**Verifikasi manual pemilik S6-02:** ✓ 22 Nov.

### S5-05 di-merge (#154)
- Modul `user`: `updateMyName` (`PATCH /api/user/profile`, body `{ name }` saja, id dari sesi, batas 128 seperti pendaftaran) dan `getAccountSecurity` (`hasPassword`, `googleLinked`, jumlah sesi hidup).
- Auth: kebijakan huruf + angka kini ditegakkan server di `/change-password` **dan** `/reset-password` (sebelumnya hanya `/sign-up/email`); rate limit ubah password 5 / 15 menit / user; `/update-user` Better Auth dimatikan (`disabledPaths`).
- `/profil`: satu halaman menggulir di semua lebar (menyimpang dari 9d/9e), ubah nama, ubah password (`revokeOtherSessions`), keluar dari semua perangkat.
- Tes: +5 berkas / +57 tes; e2e `profil.spec.ts` (3 tes); tes axe `/profil`.

**Celah yang ditutup** (ditemukan saat menulis kartu, dibuktikan di sandbox): tanpa `disabledPaths`, `POST /update-user` dengan sesi sah menjawab **200** dan mengganti nama (body `z.record(z.any())`, `image` bebas); tanpa hook, `/change-password` menerima password tanpa angka.

**Tinjauan rencana:** dua kolom ≥ 640 (`sm:`), bukan "≥ 768" di kartu (melanggar aturan ambang CLAUDE.md); `router.refresh()` setelah ganti password supaya "{n} perangkat" ikut turun; hitung baris `pwchange:%` sebelum/sesudah, bukan tabel kosong; tes "password lemah ditolak" tidak membuktikan body terbaca — buktinya tes sukses.

**Tinjauan PR putaran 1** (sandbox: 143 / 1711; mutasi 8 dan 13 diulang mandiri, merah):
- form password menyimpan nilai lama saat dibuka lagi setelah sukses (react-hook-form `shouldUnregister: false`) → `reset()` saat sukses dan saat ditutup;
- avatar tergencet lonjong di 360 bila nama turun dua baris → `shrink-0`;
- keterangan email Google tanpa `wrap-anywhere`; dua copy di luar kartu; tiga langkah e2e kartu terlewat (password salah lewat server, password lama 401, masuk lewat menu akun + muat ulang).

**Putaran 2:** jalur "tutup manual" tidak teruji (menghapus `reset()` di cabang itu tetap 9/9 hijau). **Putaran 3:** dua tes tambahan, mutasinya merah.

**Verifikasi manual pemilik S5-05:** ✓ 22 Nov.

### Keputusan pemilik 22 Nov (sore)
1. **#153 dan #154 di-merge** setelah verifikasi manual.
2. **Kartu A7 S3-03** ([kartu](tasks/sprint-3/S3-03-lapor-gangguan-dan-reset-attempt.md)) masuk lewat PR docs ini. 14 keputusan teknisnya usulan Claude chat; me-merge PR docs = menyetujuinya. Yang terpenting:
   - **satu migrasi `0002`** (tabel `quiz_attempt_reports`); binzi-dev dimigrasi **sebelum** merge PR A7;
   - reset = versi transaksional SQL gladi ("Reset attempt manual sebelum A7"): attempt tidak dihapus, `lesson_progress`/`enrollments` dibalik, materi sesudahnya terkunci lagi sampai quiz dikerjakan ulang;
   - quiz materi tidak bisa direset bila Final kursus itu sudah dimulai (reset Final dulu) — menyimpang dari 26b "Nilai Akhir dihitung ulang";
   - satu reset per quiz per peserta; satu laporan per attempt; tanpa email (H-07 belum), tanpa banding, tanpa angka di sidebar;
   - reset tanpa laporan adalah halaman `/cms/reset-attempt/baru` dengan cari email persis, bukan dialog tiga langkah.
3. **Tawaran agent menjalankan `next upgrade` ditolak lagi** di sesi kartu (keputusan 19 Nov tetap). Fakta untuk tugas pemilik no. 9: rilis keamanan Next.js 3 Nov 2026 menambal tujuh celah di **16.4.5**; repo masih 16.4.1.

### Kandidat tes flaky (baru, belum dipastikan)
- **axe "tamu: menu ponsel terbuka" (w360)** gagal sekali di CI PR 153 (`7050fce`, run `44986808308`) dengan `color-contrast` pada `.S4Dpca_milkLabel`. Itu **kelas CSS module milik repo**, bukan pihak ketiga: label "SUSU" kotak susu ilustrasi hero (`hero-illustration.module.css:417`, 9 px `#7a736c`) yang terus beranimasi (`ilBooks`), jadi latar di belakangnya berubah per frame. Agent salah menyebutnya "UI consent Google Fonts" (repo tidak memuat Google Fonts saat runtime). Usulan perbaikan, chore kecil: `.exclude("[data-hero-illustration]")` di `runAxe` — ilustrasi itu `aria-hidden` dan dekoratif (WCAG 1.4.3, pengecualian *incidental*). Jangan exclude berdasarkan hash kelas.
- **`cms-kursus.spec.ts:155`** (dialog slug otomatis) gagal sekali di run yang sama, hijau saat diulang. Blok galatnya belum disalin — ambil dari log run `44986808308` di GitHub selagi masih ada.

### Untuk A9 (stabilisasi)
- Halaman `(learn)` di ≥ 768 tanpa padding bawah: kartu terakhir menempel ke tepi bawah halaman (`main` `md:pb-0`, halaman hanya `pt-8`). Berlaku untuk semua halaman `(learn)`, terlihat jelas di `/profil`.

### Pelajaran 22 Nov (sore)
1. **Kartu Claude chat menyalin pola dari area lain tanpa mengecek konteks tujuannya.** `pt-8` dari halaman `(learn)` diresepkan untuk halaman publik ber-footer; "dua kolom ≥ 768" melanggar ambang `sm:`/`lg:` CLAUDE.md. Saat menulis kartu, cek padding dan ambang terhadap layout tujuan dan CLAUDE.md.
2. **Komentar tes bisa tidak sesuai datanya.** Dua kali di S6-02 komentar menyebut urutan insert / "id terkecil" yang tidak sesuai seed, sehingga pemecah seri dan dominasi `order_index` tidak teruji. Mutasi terhadap klaim di komentar (hapus `asc(id)`, urutkan dengan id saja) menangkapnya.
3. **Kelas CSS module terhash adalah kelas repo sendiri** sampai terbukti sebaliknya — grep nama lokalnya (`milkLabel`) sebelum menyimpulkan "pihak ketiga".
4. **react-hook-form mempertahankan nilai field saat form di-unmount** (`shouldUnregister: false` bawaan). Form sensitif (password) wajib `reset()` saat sukses dan saat ditutup; tes "buka lagi → kosong".
5. **Elemen berukuran tetap di wadah flex butuh `shrink-0`** (Avatar tergencet lonjong); screenshot dengan nama panjang menangkapnya.
6. **Nama tes yang menjanjikan dua jalur harus menguji keduanya** ("after success (or a manual close)" hanya menguji sukses).
7. **Endpoint bawaan library yang tidak dipakai bisa menjadi celah.** `/update-user` Better Auth terbuka untuk setiap sesi; `disabledPaths` menutupnya. Kebijakan password ditegakkan di setiap pintu yang menulis password (`sign-up`, `change-password`, `reset-password`).
8. **Router `better-call` mem-parse body untuk semua endpoint sebelum hook** (`router.mjs:67`), jadi `ctx.body` tersedia di before-hook Better Auth tanpa `cloneRequest`. Tes "nilai buruk ditolak" lolos walau body tak terbaca (`undefined` juga gagal kebijakan); bukti pembacaan body adalah tes sukses.

### Tugas pemilik (bukan kode)
Tetap dari 22 Nov no. 1–8, ditambah:

9. **Putuskan bump Next 16.4.1 → 16.4.5 sebelum UAT** (PR chore terpisah: `next` + `eslint-config-next`, CI penuh; bukan lewat `next upgrade`), atau tetap di putaran 2.
10. **Migrasi `0002` binzi-dev** saat PR A7 final, **sebelum** merge (langkah di kartu S3-03).

### Catatan untuk kartu berikutnya
- **A7 S3-03** masuk lewat PR docs ini, ditulis terhadap `fd72bea`. Baseline 143 / 1713. Rencana agent ditinjau di chat — termasuk SQL `0002` hasil generate.
- **A8 S5-06 pengguna CMS** ditulis Claude chat selagi A7 berjalan: ubah role/status wajib mencabut semua sesi (butir "Kartu manajemen user"); tautan "Lihat profil" 26b menunjuk ke sini.
- Bawa pelajaran 22 Nov no. 1–6 dan 22 Nov (sore) no. 1–8 ke kartu berikutnya.

## Pembaruan 22 Nov 2026 — A4 S5-04 progres kursus + Kursus Saya di-merge, kartu A5 S6-02 siap (baca setelah 22 Nov sore, lalu 21 Nov, 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. Jadwal yang berlaku tetap "Rencana UAT internal 11 Des" di Pembaruan 19 Nov.

### Posisi
- `main` = `6188302` (#150). **A1–A4 selesai.** Berikutnya A5 S6-02 katalog + detail kursus (kartu masuk lewat PR docs ini).
- A4 diperkirakan ±2 hari. Kartu ditulis Sab 21, sesi dimulai Sab 21 sore, tiga putaran tinjauan PR, merge Min 22 pagi. Titik cek tabel 19 Nov (A1–A4 paling lambat Kam 26) terlampaui ±4 hari lebih cepat.
- Baseline Vitest **133 berkas / 1624 tes** (diukur di sandbox Claude chat pada `6188302`). E2E penuh lokal agent 234 lolos / 14 dilewati / 7,8 mnt. CI `ci` 3m41s, `e2e` 8m40s. Gate audit 0 excused / 0 blocking / OK (21 info/low/moderate). Tanpa migrasi, tanpa dependensi baru.
- Pengingat upgrade Next 16.4.1 (`SecurityFatalError` di percobaan e2e pertama agent) terulang 22 Nov — perilaku pelajaran 19 Nov no. 6, bukan tes flaky.

### Yang di-merge 21–22 Nov

| PR | Isi |
|---|---|
| #149 | Docs: STATUS 21 Nov, kartu S5-04 progres kursus + Kursus Saya |
| #150 | S5-04 progres kursus + Kursus Saya (squash dari 12 commit — 9 kartu + 3 perbaikan tinjauan — head `a4e903c`) |

### S5-04 di-merge (#150)
Isi PR:
- **`progress`:**
  - `courseLessonStatus` di `policy.ts`: lima status per materi dengan prioritas keputusan 3;
  - `selectMyCourses` (slug **dan** judul materi terakhir, keduanya dibatasi `course_id`), `selectFinalQuizSummary` (SELECT satu tabel), perluasan `selectOutlineRows` (`quiz_is_passed`, `video_duration_seconds`) dan `selectEnrollmentForCourse` (`final_score_percent`, `updated_at`);
  - `toMyCourseDTO` + `toCourseProgressPageDTO`: rata-rata ringkasan dari skor **mentah** (sama dengan Nilai Saya), `video` DTO di kedua cabang sedang-dipelajari, posisi video dibatasi durasi;
  - urutan baca service: kursus → materi → enrollment → Final, jadi `kembali` tidak pernah membawa href rusak.
- **Halaman:**
  - `/belajar/kursus-saya` + `MyCourses` (13b/13t/13d, kosong 13c);
  - `/belajar/[slug]` + `CourseProgress` (8c: ikon 28 px terisi, aksi di bawah teks < 640, baris Final, ringkasan dengan bobot dari props).
- **Nilai Saya:** tombol keadaan kosong → Kursus Saya.
- **Tes:** +3 berkas / +57 tes. Integrasi baru `my-courses.integration.test.ts` (13 tes), e2e `belajar-kursus-saya.spec.ts` (2 tes), dua langkah axe di tes yang sudah ada.

**Tinjauan rencana** (chat 21 Nov) menambah 11 butir, lalu 3 di putaran kedua. Yang terpenting:
- kueri Final satu tabel: dengan join, versi mutasi bare-name dirender **benar** (`"questions"."quiz_id" = "quizzes"."id"`, dibuktikan dengan `QueryBuilder` drizzle 0.45.3), jadi mutasinya tidak membuktikan apa pun;
- rata-rata ringkasan dari NUMERIC mentah — sama dengan `attempt/serializer.ts` (Nilai Saya) dan `loadFinalQuizContext`;
- stempel `updated_at` eksplisit sebagai tulisan terakhir (`$onUpdate` mencap ulang di buka materi, simpan video, kumpul Final);
- bobot 70/30 di setiap keadaan yang merender bobot; mutasi baru 17–20 (rata-rata dari skor floor, bobot Final ditulis langsung, cabang baris 3, rata-rata atas semua materi).

**Tinjauan PR putaran 1** (sandbox): check 130 → 133 berkas / 1622 tes. Tiga celah tes dibuktikan dengan mutasi yang lolos:
- mutasi 1 (ON tanpa `user_id`) hanya memerahkan tes **lama** `lesson-page.integration.test.ts:442` — tes isolasi peserta lain untuk halaman progres tidak ada;
- mutasi 2 (Kursus Saya tanpa `enrollments.user_id`) **hijau** di setiap tes Kursus Saya bila dijalankan sendirian (`-t`); merahnya di run penuh hanya dari pendaftaran tes lain;
- jumlah soal Final tanpa filter `quiz_id` tetap 11/11 hijau: hanya satu Final berisi soal di database berkas itu.

Enam temuan tampilan dari 10 screenshot terhadap 8c/13b/13t/13d/13c:
- aksi baris progres sebaris dengan teks di 360 (kolom judul ±130 px);
- tautan teks di bawah 44 px;
- ikon garis 20 px (8c: lingkaran terisi 28 px);
- eyebrow merah + `font-mono font-bold` (Plex Mono hanya dimuat 400/500);
- meta 13b terdorong ke kanan, judul kartu 16 px;
- keadaan kosong 13c dengan tombol ±1.080 px.

**Putaran 2** (`84abca7`): semua diterapkan; mutasi 1, 2 (sendirian), 13, dan 21 merah di sandbox; check 133/1624. Dua temuan baru:
- baris Final **terbuka** di 360 tidak ikut diubah (terlewat di tinjauan putaran 1) — markup-nya dirakit ulang dan diukur di Chrome sandbox: kolom teks **41 px**;
- `StartCourseButton` merender dua elemen; di `<li>` flex keduanya menjadi item terpisah → celah ±30 px di kanan tombol dan pesan galat tampil di samping tombol.

**Putaran 3** (`a4e903c`): keduanya diperbaiki, kolom teks Final diukur ulang **250 px**, 10 screenshot ditinjau ulang. Sisa kosmetik di "Perapian putaran 2 (dari S5-04)".

**Verifikasi manual pemilik S5-04:** ✓ 22 Nov.

### Keputusan pemilik 22 Nov
1. **#150 di-merge** setelah tiga putaran tinjauan PR dan verifikasi manual.
2. **Kartu A5 S6-02** ([kartu](tasks/sprint-6/S6-02-katalog-dan-detail-kursus.md)) masuk lewat PR docs ini. 13 keputusan teknisnya usulan Claude chat; me-merge PR docs = menyetujuinya. Yang terpenting:
   - bacaan publik milik modul `course` dengan DTO audiens publik baru; `lessonCountSql` modul `course` tidak dipakai (bare-name, benar hanya dengan join);
   - `/kursus` dan `/kursus/[slug]` dirender dinamis (ƒ), **menyimpang dari PRD §10.4** (ISR + revalidasi on-demand): job `ci` membangun dengan `DATABASE_URL` dummy, dan UAT butuh kursus yang baru terbit langsung tampil. ISR dikerjakan sebelum rilis publik;
   - CTA tamu/member ditentukan di klien (`authClient.useSession`); member "Mulai belajar" lewat enroll idempoten (materi terakhir ?? materi 1), tanpa membaca enrollment di server;
   - tidak dibangun: preview (B2), filter (B5), kotak peninjau 7b; deskripsi kaya tampil sebagai "Tentang kursus ini"; `noindex` sampai rilis;
   - tindak lanjut S5-04: peserta belum terdaftar di `/belajar/{kursus}` → `/kursus/{slug}`; keadaan kosong 13c memakai "Lihat →".

### Perapian putaran 2 (dari S5-04)
- Tata letak 8c: ringkasan sejajar eyebrow di kolom kanan, label persen di kanan bilah.
- Sampul 120 × 78 (13b) dan sampul full-bleed (13d); sekarang persegi 96 px dan berbingkai.
- "Jelajahi kursus lain" melebar di 640–1023 (`sm:w-auto` kalah oleh `flex-col` induk); tombol tunggal "Mulai materi 1" setengah lebar di 640–1023.
- Ringkasan 8c: label "rata-rata … quiz materi" Lato kalimat biasa + garis pemisah; rumus saat rata-rata "—"; "Lihat di Nilai Saya" sebelum ada nilai (Nilai Saya belum menampilkan kursus itu).
- "Tonton ulang"/"Buka materi" berwarna `primary-deep` (8c: abu-abu `text-muted`).
- Wadah aksi baris progres selalu dirender: di < 640 baris tanpa aksi (Final terkunci, materi terkunci) 8 px lebih tinggi karena `gap-y-2` (terukur 89 vs 81 px). Render wadahnya hanya bila ada aksi.
- Judul kursus di Nilai Saya sebagai tautan ke `/belajar/{kursus}` (butir S5-03 — halaman progres kini ada).

### Pelajaran 22 Nov
1. **Mutasi yang merah di run penuh bisa jadi hanya tertangkap data tes lain.** Di PGlite bersama, pendaftaran dari tes yang berjalan lebih dulu ikut terbaca. Setiap mutasi kueri diulang dengan `-t` pada tes yang diprediksi merah saja; tes itu harus membuat data peserta lain sendiri.
2. **Hitungan per induk butuh dua induk berisi data dalam satu tes** (pengulangan pelajaran 10 Nov no. 1). Kartu S5-04 sudah meminta "dua Final 5 dan 10 soal", tetapi implementasi memakai satu Final berisi soal dan satu kosong di tes berbeda — subquery tanpa filter tetap hijau.
3. **Prediksi mutasi di badan PR dicocokkan dengan nama tes yang benar-benar merah.** Mutasi 1 diprediksi memerahkan tes integrasi baru, padahal tesnya belum ada; yang merah hanya tes lama.
4. **Perbaikan tata letak diterapkan ke semua elemen berpola sama.** Tinjauan putaran 1 menyebut baris materi, tetapi baris Final punya masalah yang sama dan terlewat. Keadaan yang tidak ada di screenshot (Final terbuka) diukur dengan markup di Chrome sandbox.
5. **Komponen yang merender lebih dari satu elemen** (`StartCourseButton`: tombol + `<p role="alert">` yang selalu terpasang) menjadi beberapa item bila diletakkan langsung di wadah flex. Bungkus dengan elemen blok.
6. **Wadah `basis-full` yang selalu dirender menambah `row-gap` walau kosong.**
7. **Chrome di sandbox** (`/usr/bin/google-chrome` di sandbox 22 Nov, atau `@sparticuz/chromium`, dengan `playwright-core` dari `node_modules` repo) bisa mengukur markup komponen yang dirakit ulang dengan CSS setara — cukup untuk lebar kolom dan pembungkusan baris, tidak untuk font Lato asli.
8. **Agent gagal membaca PNG screenshot 360** (lanjutan pelajaran 11 Nov no. 8). Tinjauan gambar tetap di Claude chat.

### Tugas pemilik (bukan kode)
Tetap dari 21 Nov:
1. **`AGENTS.md`** tidak terlacak — jangan di-commit; putuskan di C-09.
2. **H-04 R2** (bucket + token) — membuka jalan tarik maju video R2.
3. **Akun UAT per peran** di Production, sebelum A9.
4. **Ketik kursus "[DEMO]"** lewat CMS + video *unlisted*, sebelum A9. Final Quiz: 20 menit, batas lulus 70.
5. **Tentukan penguji dan jam UAT** 11 Des.
6. **Nomor WhatsApp asli** lewat SQL editor binzi-dev, bila halaman konsultasi ikut diuji.
7. **Verifikasi manual S5-01** masih terbuka.
8. Opsional: **redirect URI Google di Production**.

### Catatan untuk kartu berikutnya
- **A5 S6-02** masuk lewat PR docs ini, ditulis terhadap `6188302`. Baseline 133 / 1624. Rencana agent ditinjau di chat.
- **A6 S5-05 profil dasar `/profil`** (9c: ubah nama, ubah password, logout semua perangkat) ditulis Claude chat selagi A5 berjalan. Bahan yang sudah tercatat: perubahan yang menyangkut sesi wajib mencabut sesi (butir "Kartu manajemen user"); foto profil Google butuh domain di `img-src` CSP bila ditampilkan.
- Bawa pelajaran 22 Nov no. 1–6 ke kartu berikutnya.

## Pembaruan 21 Nov 2026 — A3 S5-03 Nilai Saya di-merge, kartu A4 S5-04 siap (baca setelah 22 Nov, lalu 20 Nov, 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. Jadwal yang berlaku tetap "Rencana UAT internal 11 Des" di Pembaruan 19 Nov.

### Posisi
- `main` = `1acd84d` (#148). **A1, A2, dan A3 (S5-03, #148) selesai.** Berikutnya A4 S5-04 progres kursus + Kursus Saya (kartu masuk lewat PR docs ini).
- A3 diperkirakan ±2 hari; kartu ditulis dan di-merge Sab 21 (sesi + dua putaran tinjauan PR). Bersama A2, jadwal maju ±2 hari dari tabel 19 Nov.
- Baseline Vitest **130 berkas / 1567 tes** (diukur di sandbox Claude chat pada `2c38f87`, pohonnya identik dengan `1acd84d`). E2E penuh lokal agent: 231 lolos / 14 dilewati / 1 gagal flaky (lihat "Tes flaky siteverify"). CI `ci` 3m23s, `e2e` 11m5s. Gate audit 0 excused / 0 blocking / OK (21 info/low/moderate). Tanpa migrasi, tanpa dependensi baru.

### Yang di-merge 21 Nov

| PR | Isi |
|---|---|
| #147 | Docs: kartu S5-03 Nilai Saya, tautan di URUTAN-KERJA |
| #148 | S5-03 Nilai Saya `/belajar/nilai` (squash dari 8 commit, head `2c38f87`) |

### S5-03 di-merge (#148)
Isi PR:
- **`progress`:** `selectGradeEnrollments` + `selectGradeLessonRows` (satu kueri untuk semua kursus, `user_id` di ON) → `loadGradeCourses` (gerbang `isLessonUnlocked` per kursus).
- **`attempt`:** `reviewAccessOf` dikeluarkan dari `toQuizReviewDTO` (tes lama tidak berubah); `selectQuizGradeSettings` (jumlah soal, subquery ber-alias) + `selectFinalAttemptResults` (`reset_at IS NULL`, `SUBMITTED`/`EXPIRED`) → `getGradesPage` + `toGradesPageDTO`.
  - Satu angka, satu sumber: nilai materi dari `lesson_progress`, nilai Final dari attempt hidup, Nilai Akhir + badge dari `enrollments`.
  - `GradeCourseDTO.final.reviewHref` ditambahkan agent untuk tautan "Kerjakan Final Quiz" (deviasi yang dilaporkan, diterima).
- **Halaman** `/belajar/nilai` + `MyGrades`: kartu per kursus (kepala `surface-2`, tabel, rumus di dasar kotak), kolom per lebar (Lihat / ↗ / tanpa tanggal < 640), keadaan kosong 8f, nama tautan mengikuti `reviewAccess`.
- **Hasil Final:** "Ke Belajar" → "Ke Nilai Saya" (copy 7h).
- **`formatWibDate`** ("24 Agu 2026") di `src/lib/datetime.ts`.
- **Tes:** 11 tes integrasi dengan aktor baru per tes, e2e `belajar-nilai.spec.ts` (2 tes), dua langkah axe di tes yang sudah ada, akhir tes 1 `belajar-final-quiz.spec.ts`.

**Tinjauan rencana** (chat 21 Nov pagi) menambah 10 butir. Yang terpenting:
- tes integrasi tidak boleh memakai `MEMBER`/`MEMBER_B` (user tetap yang dipakai 81 pemanggilan di berkas yang sama; keadaan kosong dan urutan mustahil diuji) — aktor baru per tes, `finalCourse`/`answerFinalAttempt` mendapat parameter `actor` opsional;
- bobot dikembalikan di `finally` (`finalCourse` selalu mengisi 60/40);
- prediksi mutasi 4 keliru (lihat pelajaran no. 2) → kasus "reset tanpa attempt baru" dan "reset + IN_PROGRESS";
- mutasi 3 dibuat deterministik (pelajaran no. 3); data peserta lain + snapshot DTO sebelum/sesudah.

**Tinjauan PR putaran 1** (sandbox): `npm run check` 130/1566; 16 mutasi data diulang, semua merah. Temuan:
- tanpa kotak per kursus (8b/8t/8e); baris ±69 px dengan "Lihat"/↗ ±11 px lebih rendah (`align-top` + tautan 44 px);
- bobot di keadaan terisi tidak dites: mutan "60/40 tetap" hijau;
- jarak pengantar → kursus ±10 px; badge bertumpuk di ≥ 640; `font-bold` di Plex Mono (hanya 400/500 dimuat);
- reformat Prettier di `axe.spec.ts` (+143/−89) dan `belajar-final-quiz.spec.ts` (hanya format, dicek setara token);
- screenshot diambil setelah ubahan SQL (rumus "= 91");
- rata-rata sementara hanya dijaga e2e;
- mutasi 19 yang dilaporkan bukan mutasi kartu (pelajaran no. 6). Di sandbox, axe-core menandai `success` di `fill` 4,32 sebagai serious.

**Putaran 2** (`2c38f87`): semua butir diterapkan. Mutan yang tadinya hijau kini merah (bobot terisi, rata-rata sementara, `bg-fill`). Check 130/1567. 12 screenshot ditinjau terhadap 8b/8t/8e/8f — tidak ada yang memblokir; sisa kosmetik di "Perapian putaran 2 (dari S5-03)".

**Verifikasi manual pemilik S5-03:** ✓ 21 Nov.

### Keputusan pemilik 21 Nov
1. **Kartu S5-03** dengan 13 keputusan teknisnya disetujui; rencana agent disetujui dengan 10 tambahan tinjauan.
2. **#148 di-merge** setelah putaran 2 dan verifikasi manual.
3. **Kartu A4 S5-04** ([kartu](tasks/sprint-5/S5-04-progres-kursus-dan-kursus-saya.md)) masuk lewat PR docs ini. 13 keputusan teknisnya usulan Claude chat; me-merge PR docs = menyetujuinya. Yang terpenting:
   - semua data dari modul `progress`; bobot dirangkai di halaman (`getScoreWeights`), modul `attempt` tidak disentuh;
   - lima status materi (empat PRG-10 + "Belum mulai" 8c) dari satu fungsi murni;
   - Final di halaman progres dari `enrollments.status` + `allLessonsCompleted`, tanpa membaca attempt;
   - "Kerjakan quiz" menuju halaman materi (dialog konfirmasi S3-01 tetap dilalui);
   - tidak dibangun: chip filter 13b, "Ulangi kursus", "Waktu belajar" (`total_seconds_spent` tidak pernah ditulis), kalimat proyeksi 8c;
   - keadaan kosong 13c memakai "Mulai materi 1" sampai detail kursus A5 ada.

### Perapian putaran 2 (dari S5-03)
- Pita `fill-soft` baris Final dan garis antarbaris berhenti 22 px dari tepi kotak (padding ada di pembungkus tabel, bukan di sel); di 8b selebar kotak.
- `th scope="row"` tanpa `wrap-anywhere`: judul materi panjang tanpa spasi meluap di dalam pembungkus `overflow-x-auto`, dan tes "tanpa gulir samping" (dokumen maupun kotak) tidak menangkapnya (pelajaran no. 8).
- Lebar kolom berbeda antarkartu (setiap tabel menghitung sendiri); 8b memakai kolom tetap.
- Tes "bobot tidak sah → melempar" hanya `rejects.toBeInstanceOf(Error)`.
- Judul kursus di Nilai Saya sebagai tautan ke `/belajar/{kursus}` (setelah A4).

### Tes flaky siteverify — kejadian kedua
`e2e/layout/axe.spec.ts` "EDITOR: /cms dan (w…) drawer CMS terbuka" gagal di **w1280** pada run lokal agent 21 Nov dengan `UNKNOWN_ERROR` saat siteverify Turnstile — tanda tangan yang sama dengan kejadian pertama 26 Okt (w360, butir "Kandidat tes flaky — siteverify Turnstile" di "Pekerjaan kecil"). Hijau saat diulang, dan CI hijau. Bila mulai muncul di CI, pertimbangkan stub siteverify di harness (konsekuensinya siteverify tidak lagi diuji sungguhan).

### Tugas pemilik (bukan kode)
Tetap dari 20 Nov:
1. **`AGENTS.md`** tidak terlacak — jangan di-commit; putuskan di C-09.
2. **H-04 R2** (bucket + token) — membuka jalan tarik maju video R2.
3. **Akun UAT per peran** di Production, sebelum A9.
4. **Ketik kursus "[DEMO]"** lewat CMS + video *unlisted*, sebelum A9. Final Quiz: 20 menit, batas lulus 70.
5. **Tentukan penguji dan jam UAT** 11 Des.
6. **Nomor WhatsApp asli** lewat SQL editor binzi-dev, bila halaman konsultasi ikut diuji.
7. **Verifikasi manual S5-01** masih terbuka.
8. Opsional: **redirect URI Google di Production**.

### Pelajaran 21 Nov
1. **Tes integrasi di berkas bersama memakai aktor baru per tes.** Satu PGlite melayani seluruh berkas, jadi user tetap (`MEMBER`) membawa data puluhan tes lain; keadaan "kosong" dan urutan tidak bisa diuji dengannya.
2. **Urutan bisa menutupi mutasi filter.** Tanpa `reset_at IS NULL`, `attempt_number desc` tetap memilih attempt hidup (nomor 2), jadi data "reset + hidup" tetap hijau. Yang menangkap adalah keadaan tepat setelah reset, sebelum ada attempt baru (lanjutan 16 Nov no. 1).
3. **Seri pada pemecah urutan membuat mutasi lolos secara acak.** Attempt aktor dan peserta lain sama-sama bernomor 1. Data yang deterministik: peserta lain punya baris di tempat aktor tidak punya.
4. **Kartu UI menyebut wadah visualnya**, bukan hanya struktur semantik. "Satu `<section>` per kursus" dibangun tanpa bingkai, padahal ketiga desain menggambar kotak. Kartu S5-04 menulis `rounded-card border` eksplisit.
5. **Target sentuh 44 px di sel tabel:** sel `align-middle` dan sel tautan tanpa padding vertikal. `align-top` + tautan 44 px menggeser "Lihat" ±11 px dan membuat baris ±69 px.
6. **Mutasi yang dijalankan harus persis mutasi kartu.** Agent menghapus latar baris Final alih-alih menggantinya ke `bg-fill`, lalu menyimpulkan axe tidak menangkap. Mutasi kartu ternyata merah di axe (4,32).
7. **Nilai dari props dites dengan nilai bukan-bawaan di setiap keadaan.** Bobot 70/30 hanya dites di keadaan kosong, sehingga keadaan terisi bisa memakai 60/40 tetap tanpa merah.
8. **Wadah `overflow-x-auto` membutakan tes "tanpa gulir samping".** Luapan di dalamnya tidak menambah `scrollWidth` dokumen maupun kotak luar. Ukur wadah gulirnya sendiri, atau pakai data yang memicu luapan (judul tanpa spasi).
9. **Screenshot untuk tinjauan diambil sebelum ubahan SQL** yang mengubah angka.

### Catatan untuk kartu berikutnya
- **A4 S5-04** masuk lewat PR docs ini, ditulis terhadap `1acd84d`. Baseline 130 / 1567. Rencana agent ditinjau di chat.
- **A5 S6-02 katalog + detail** ditulis Claude chat selagi A4 berjalan. Catatan di akhir kartu S5-04: daftar 13c beralih ke `/kursus/{slug}`, dan peserta belum terdaftar di `/belajar/{kursus}` boleh dialihkan ke detail kursus.
- Bawa pelajaran 21 Nov no. 4–9 ke kartu UI berikutnya.

## Pembaruan 20 Nov 2026 — A2 S3-02 perapian quiz di-merge (baca setelah 21 Nov, lalu 19 Nov, 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. Jadwal yang berlaku tetap "Rencana UAT internal 11 Des" di Pembaruan 19 Nov.

### Posisi
- `main` = `cd82860` (#145). **A1 (C-11, #142) dan A2 (S3-02, #145) selesai.** Berikutnya A3 S5-03 Nilai Saya.
- A2 diperkirakan ±1½ hari; selesai dalam satu sesi pada Jum 20 (rencana ditinjau ±10.10, merge ±13.00), tanpa putaran perbaikan PR. Cadangan jadwal UAT bertambah ±1 hari.
- Baseline Vitest **129 berkas / 1532 tes** (diukur di sandbox Claude chat pada `0c8e62b`, pohonnya identik dengan `cd82860`). E2E penuh 230 lulus / 14 dilewati. Gate audit 0 excused / 0 blocking / OK. Tanpa migrasi, tanpa dependensi baru.

### Yang di-merge 20 Nov

| PR | Isi |
|---|---|
| #144 | Docs: kartu S3-02 perapian quiz, C-11 dicentang di URUTAN-KERJA |
| #145 | S3-02 perapian quiz materi + Final Quiz (squash dari 5 commit, head `0c8e62b`) |

### S3-02 di-merge (#145)
Isi PR:
- **Runner:**
  - muat ulang mendarat di soal pertama yang belum dijawab (urutan tampilan attempt); semua terjawab → soal terakhir;
  - banner 28c tahap 2 membandingkan jam perangkat dengan jam perangkat (timer tetap jam server);
  - banner tahap 2 **dan** tahap 3 `sticky top-[69px] sm:top-[81px] z-20` (header 68/80 + `border-b`);
  - kumpul gagal → banner inline + "Coba kumpulkan lagi" di baris sendiri, fokus pindah ke pesan (`focus({ preventScroll: true })` + `scrollIntoView({ block: "center" })`, karena bottom nav `fixed` < 768). Di ringkasan memanggil `handleCollect`; di keadaan waktu habis memanggil `collectAndRefresh`;
  - h1 bergaya eyebrow dari `heading` DTO ("Quiz Materi {n} · {judul}" / "Final Quiz · {kursus}");
  - baris kepala satu baris; ringkasan satu navigator dan selebar penuh (kelas grid hanya di fase soal); "Kumpulkan sekarang" `w-full sm:w-auto`; "Berikutnya"/"Lihat ringkasan" `dark` + `size="md"`; panah `shrink-0`;
  - chip belum tersimpan mengikuti 28c: `border-2 border-dashed border-danger bg-surface text-danger`, mengalahkan warna ragu-ragu.
- **Beacon kedaluwarsa:** 200/409 → refresh; gagal → teks "Waktu habis." + banner + "Coba lagi".
- **Hasil:**
  - nilai dibulatkan ke bawah (`Math.floor`) di hasil quiz dan Daftar materi; Nilai Akhir tetap dibulatkan biasa;
  - `reviewAccess` (`ALWAYS` / `PASSED` / `HIDDEN_NEVER` / `HIDDEN_NOT_PASSED`) menggantikan rencana `explanationHidden`. Tersembunyi → judul "Jawaban Anda", pill "Dijawab"/"Tidak dijawab", kalimat per kebijakan, tombol Final "Lihat jawaban Anda". `PASSED` tanpa kalimat "apa pun nilainya";
  - hasil quiz materi punya h1; pill "Lulus kursus" solid; angka Nilai Akhir hijau hanya bila Lulus; aturan Final dalam kotak 7h (`bg-primary-tint`, garis `border-danger-tint-line`).
- **`finalQuizDone`** = gerbang `finalQuizHref` + `enrollments.status` ≠ `IN_PROGRESS` (nilai tersimpan, bukan hitung ulang dari attempt). Penutup hasil quiz materi: "Final Quiz sudah dikerjakan." + "Lihat hasil Final Quiz"; bar bawah materi: "Hasil Final Quiz".
- **Peserta belum terdaftar** di halaman quiz materi → dialihkan ke halaman materi; slug salah, kursus belum terbit, materi tanpa quiz tetap 404.
- **E2E:** tes 3/10/Final 1 mengikuti posisi baru (Final 1 menghitung posisi persis dari `question_order`), tes 9 memeriksa banner menempel, tiga tes baru (kumpul gagal 360+1280, beacon gagal, kebijakan NEVER).

**Tinjauan rencana** (chat 20 Nov pagi) menambah 16 butir. Yang terpenting:
- tabel mutasi dengan prediksi per baris, plus mutasi nilai tersimpan (pelajaran 19 Nov no. 2);
- `npm run e2e` penuh sebelum PR;
- `size="md"` untuk tombol `dark` (tanpa itu 52 px, sedangkan 7u 48 px);
- grid ringkasan bersyarat fase; pesan kumpul gagal di luar pembungkus `sm:text-right`;
- fixture bercelah 1, 2, 4 (fixture kartu 1–3 tidak membedakan "jumlah jawaban" dari "soal pertama belum dijawab");
- asersi negatif Benar/Salah hanya di dalam `article` (kartu skor punya `<dt>` sr-only "Benar"/"Salah"/"Tidak dijawab").

**Tinjauan PR**, dijalankan di sandbox:
- `tsc`, `eslint`, `lint:hex`, Vitest 129/1532;
- 22 berkas, semuanya dari daftar kartu; diff berkas terlarang kosong; tanpa atribusi AI; tanpa sisa mutasi (skrip mutasi agent sempat salah jalur dan `git restore` lewat stdin gagal; agent mengulang baris yang terdampak);
- 15 mutasi diulang: 12 merah sesuai harapan, **3 hijau** (masuk "Perapian putaran 2");
- 24 screenshot ditinjau terhadap 7u/7g/7h/28c — tidak ada yang memblokir;
- CI `ci` 2m51s, `e2e` 9m29s (PR 140: 12m50s).

**Verifikasi manual pemilik S3-02:** ✓ 20 Nov.

### Keputusan pemilik 20 Nov
1. **Rencana S3-02 disetujui dengan 16 tambahan**, termasuk empat keputusan di luar kartu:
   - field pembahasan empat keadaan (`reviewAccess`), karena `null` untuk ALWAYS dan ON_PASS_ONLY-lulus membuat kalimat "apa pun nilainya" keliru;
   - chip belum tersimpan mengikuti 28c (angka merah, garis 2 px), bukan `text-text` dari kartu;
   - banner tahap 3 ("Tersambung…") ikut sticky;
   - screenshot ke-24 `quiz-kumpul-gagal-1280`.
2. **#145 di-merge** setelah verifikasi manual.

### Perapian putaran 2 (dari S3-02)
- Asersi e2e tes 9 dan tes 11 mengukur `<p>` judul banner, bukan kotak `role="alert"`. Geser kecil (banner tertutup header ≤ ±16 px) lolos; tombol "Coba kumpulkan lagi" tidak ikut diukur terhadap bottom nav. Screenshot saat ini benar.
- `QuizExpiredSubmit`: tombol "Coba lagi" tanpa `loading` (klik ganda = dua POST, aman karena idempoten); gagal kedua tidak diumumkan ulang (banner tetap terpasang, teks sama). Copy "Waktu habis." adalah copy baru.
- Tiga mutasi hijau (kode benar, tanpa tes): tombol coba lagi ringkasan tanpa penjaga `pending`; `key` banner gagal (memang redundan — `setSubmitFailed(false)` di awal percobaan sudah melepas banner; komentar dan nama tes melebih-lebihkan); `size="md"` tombol `dark`.
- JSDoc lama `QuizReviewDTO` di `attempt/serializer.ts` terpisah dari tipenya (di atas doc `QuizReviewAccess`).
- Bawaan S3-01: judul "NAVIGATOR SOAL" menempel ke chip di ≥ 1024.
- Keadaan "Final sudah dikerjakan" dan Nilai Akhir status Selesai tidak ada di screenshot (dijaga tes unit + integrasi dan verifikasi manual).

### Tugas pemilik (bukan kode)
Pengganti daftar 19 Nov (C-11 sudah selesai):
1. **`AGENTS.md`** tidak terlacak di folder repo (menurut agent dibuat otomatis oleh `next dev`). Jangan di-commit. Lihat isinya, lalu hapus atau putuskan di C-09.
2. **H-04 R2** (bucket + token) secepatnya — membuka jalan tarik maju video R2.
3. **Akun UAT per peran** di Production, dibuat manual sebelum A9: Super admin, Admin, Ahli gizi, 2–3 peserta.
4. **Ketik kursus "[DEMO]"** lewat CMS dan pasang video *unlisted* (`--durasi` = durasi asli), sebelum A9. Final Quiz: 20 menit, batas lulus 70.
5. **Tentukan penguji dan jam UAT** 11 Des.
6. **Nomor WhatsApp asli** lewat SQL editor binzi-dev, bila halaman konsultasi ikut diuji.
7. **Verifikasi manual S5-01** masih terbuka.
8. Opsional: **redirect URI Google di Production**, bila penguji login dengan Google.

### Pelajaran 20 Nov
1. **Asersi kotak e2e mengukur wadahnya, bukan teks di dalamnya.** Padding wadah (±16 px) menutupi geser posisi. Untuk banner: kotak `role="alert"`; untuk "tidak tertutup nav bawah": sampai tombol aksi terbawah.
2. **Tinggi header member 69/81 px, bukan 68/80.** `HEADER_HEIGHT_CLASS` hanya tinggi isi; `border-b` header menambah 1 px. Offset `sticky` di bawah header memakai 69/81.
3. **`Button` memberi varian `primary`/`dark` ukuran lg (52 px), yang lain md (48 px).** Tombol berpasangan beda varian butuh `size` eksplisit.
4. **Pencocokan nama berbeda antara Testing Library dan Playwright.** Testing Library: string = persis (tes negatif "Final Quiz" tidak menangkap "Hasil Final Quiz" → pakai regex). Playwright `getByText`/`getByRole`: sebagian teks, tanpa beda huruf besar-kecil (menangkap `<dt>` sr-only dan label "benar"/"salah" → batasi ke `article`, `exact: true`).
5. **Mutasi membuktikan juga apa yang TIDAK dibutuhkan.** `key` banner gagal tampak penting, tetapi mutasinya hijau karena unmount di awal percobaan sudah me-remount banner. Komentar yang melebih-lebihkan dikoreksi saat menyentuh berkasnya.
6. **Hasil mutasi agent tetap diulang di sandbox.** Skrip mutasi agent S3-02 sempat menjalankan target Vitest yang salah dan gagal me-restore lewat stdin; yang membuktikan isi akhir bersih adalah tinjauan diff + mutasi ulang.
7. **Tinjauan rencana yang detail memangkas waktu PR.** S3-02: 16 butir ditambahkan sebelum kode ditulis; PR tuntas tanpa putaran perbaikan dalam satu sesi.

### Catatan untuk kartu berikutnya
- **A3 S5-03 Nilai Saya `/belajar/nilai`** (8b, 8f; PRG-04, PRG-05, QZ-20) ditulis Claude chat terhadap `main` terbaru (`cd82860`). Baseline 129 / 1532.
- Aturan nilai yang sudah berlaku dan wajib diikuti kartu:
  - nilai quiz materi dan Final **dibulatkan ke bawah** (`Math.floor`), Nilai Akhir dibulatkan biasa;
  - status Lulus/Belum Lulus dari `is_passed`/`enrollments.status` tersimpan, bukan dihitung ulang;
  - tautan pembahasan mengikuti `reviewAccess` (kebijakan tersembunyi → label tanpa kata "pembahasan").
- Halaman ini memakai kueri agregat lintas kursus → tabel mutasi memuat baris milik peserta lain di tabel yang sama dan nilai yang diubah langsung di DB (pelajaran 19 Nov no. 2).
- Screenshot: `E2E_SCREENSHOT_DIR=~/binzi-s5-03-screenshots` dan jumlah berkas disebut di PR.
- Bawa pelajaran 20 Nov no. 1–4 ke kartu.

## Pembaruan 19 Nov 2026 — S3-01 dan S5-02 di-merge, demo 20 Nov batal, rencana UAT internal 11 Des (baca setelah 20 Nov, lalu 16 Nov, 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya. **Semua jadwal demo 20 Nov di bagian 3–16 Nov tidak berlaku lagi.** Jadwal yang berlaku ada di "Rencana UAT internal 11 Des" di bawah. Frasa "setelah demo" di bagian-bagian lama kini dibaca "menurut rencana UAT di bawah".

> Patch ini dibuat terpisah dari patch chore C-11 (hapus pengecualian audit). Bila PR C-11 belum di-merge saat PR docs ini dibuat, baris C-11 tetap belum dicentang.

### Posisi
- `main` = `bb30848` (#141). Semua fitur jalur demo selesai: pemutar video, quiz materi, Final Quiz + Nilai Akhir.
- Malam 19 Nov pemilik mendapat kabar **demo Jum 20 Nov batal**. Target baru: **UAT internal Jum 11 Des 2026**, dua putaran.
- Kursus "[DEMO]" belum diketik di CMS. Gladi tidak dijalankan.

### Yang di-merge 17–19 Nov

| PR | Isi |
|---|---|
| #137 | Chore: 4 pengecualian audit untuk advisory picomatch (`expires` 2026-11-27) |
| #138 | S3-01 quiz materi versi demo (19 Nov; terlambat 2 hari dari jadwal 16 Nov) |
| #139 | Docs: kartu S5-02, URUTAN-KERJA 19 Nov |
| #140 | S5-02 Final Quiz versi demo |
| #141 | Perbaikan e2e tes 10 `belajar-quiz.spec.ts` (akar masalah "flaky", lihat di bawah) |

Baseline Vitest di `bb30848`: **129 berkas / 1500 tes**, diukur di sandbox Claude chat. Gate audit 0 excused / 0 blocking / OK, dengan 4 entri yang tidak lagi dirujuk (lihat C-11). Tidak ada migrasi atau dependensi baru sejak `0001`.

### S3-01 di-merge (#138)
- **Tinjauan PR** (sandbox): temuan wajib-perbaiki diterapkan di commit `18557d0` dan dibuktikan dengan mutasi:
  - kontras skor di outline (`success-tint-text`);
  - warna chip navigator (dijawab gelap, belum tersimpan bergaris putus `danger`);
  - baris navigasi 360 dua kolom (kartu runner meluap ±17 px);
  - hitungan SELESAI di outline;
  - attempt yang ada dicek sebelum gerbang video;
  - tes snapshot, spy, dan reset.
- Dua putaran tinjauan screenshot terhadap 7e/7g/7u.
- CI e2e 15m27s.
- Sisa temuan masuk kartu perapian quiz (A2, di bawah).

### S5-02 di-merge (#140)
- **Rencana agent ditinjau di chat**, disetujui dengan 8 butir. Yang terpenting:
  - bobot nilai dibaca **sebelum** transaksi kumpul (kartu keliru menyuruh membacanya di dalam transaksi; pelajaran no. 4);
  - `finalQuizHref` di level atas DTO halaman materi, bukan di `OpenQuizDTO`;
  - penulisan `enrollments` memakai `id` + `user_id`.
- **Tinjauan PR** (sandbox): `npm run check` 129/1498, diff dicocokkan dengan kartu, 10 mutasi diulang. Dua mutasi lolos:
  - rata-rata skor tanpa filter peserta;
  - halaman hasil menghitung ulang, bukan membaca nilai tersimpan.

  Agent menambah dua tes (`af46719`). Keduanya terbukti merah → hijau di sandbox; total 129/1500.
- Agent menemukan sendiri bug wire postgres.js: `Date` mentah di fragmen `sql` drizzle (`a852c49`, pelajaran no. 3).
- Lima screenshot ditinjau terhadap 7h; tidak ada yang memblokir.
- CI e2e 12m50s.

### Tes 10 bukan flaky (#141)
- **Penyebab:** tes 10 `e2e/belajar-quiz.spec.ts` menjawab soal pertama menurut urutan DB lewat API, lalu menunjuk chip "Soal 2, belum dijawab" (baris 655) dan "Soal 10, belum dijawab" (baris 696). Runner mengacak urutan tampilan per attempt (`shuffle_questions` bawaan `true`). Bila soal yang dijawab tampil di posisi 2 atau 10, locator itu tidak pernah ada dan tes timeout, kira-kira 1 dari 5 run.
- **Bukti:** run 44483177351 (`main` setelah #138) dan run `main` setelah #140 gagal persis di baris 696.
- **Perbaikan #141:** tes menjawab soal di posisi 1 attempt (`question_order[1]`). Komentar `test.slow()` lama ("dev server compiling") dikoreksi.
- Pola yang sama ditemukan agent di tes S5-02-nya sendiri (`6f083a8`).

### Keputusan pemilik 19 Nov
1. **Final Quiz tetap masuk demo**, dengan batas potong 3 jam sebelum demo. Gugur karena demo batal; S5-02 sudah di-merge.
2. **Data demo diketik lewat CMS** (2 materi, 30 soal), menggantikan kartu seed binzi-dev. Teks salin-tempelnya ada di Claude Doc + PDF dari chat 19 Nov, dan tetap dipakai untuk UAT.
3. **Penonton internal.** Kursus "[DEMO]" boleh memakai teks yang belum ditinjau ahli gizi.
4. **Demo 20 Nov batal.** Target baru UAT internal Jum 11 Des, dua putaran:
   - putaran 1 menguji alur inti pada 11 Des;
   - putaran 2 menguji sisanya, perkiraan awal–pertengahan Januari.

   Rencananya di bawah, dicatat atas permintaan pemilik.
5. **Tawaran agent menjalankan upgrade keamanan Next.js ditolak** (pengingat `experimental.agentUpgrade` bawaan 16.4.1). Masuk putaran 2.

### Rencana UAT internal 11 Des
**Asumsi:**
- satu kartu agent dalam satu waktu; kartu berikutnya ditulis Claude chat selagi agent bekerja;
- pemilik meninjau hampir setiap hari.

Waktu 20 Nov–10 Des ±21 hari. Daftar A butuh ±18 hari, jadi cadangannya ±3 hari. ID kartu masih usulan; ditetapkan saat kartu ditulis.

**A. Wajib untuk UAT 11 Des** (urutan pengerjaan)

| # | ID usulan | Kartu | Isi | Perkiraan |
|---|---|---|---|---|
| A1 | C-11 | Hapus pengecualian audit | Patch dari Claude chat, bukan sesi agent. Merge paling lambat Kam 26 Nov | ½ hari |
| A2 | S3-02 | Perapian quiz (S3-01 + S5-02) | Lihat "Perapian quiz" di bawah | 1½ hari |
| A3 | S5-03 | Nilai Saya `/belajar/nilai` | Tabel per kursus: nilai tiap quiz materi, Final, Nilai Akhir, Lulus/Belum Lulus, tanggal, tautan pembahasan; state kosong (PRG-04, PRG-05, QZ-20; 8b, 8f) | 2 hari |
| A4 | S5-04 | Progres kursus + Kursus Saya | `/belajar/{kursus}`: status per materi + nilai (PRG-07, PRG-10; 8c). `/belajar/kursus-saya` + lencana status (PRG-06; 13b, 13c) | 2 hari |
| A5 | S6-02 | Katalog + detail kursus | `/kursus` (7a, 7f, 28d); `/kursus/{slug}`: deskripsi, outline terkunci, tombol daftar (CRS-03, CRS-11; 7b, 7m). Sampul placeholder | 2½ hari |
| A6 | S5-05 | Profil dasar `/profil` | Ubah nama, ubah password, logout semua perangkat (AUTH-06, sebagian AUTH-09; 9c) | 2 hari |
| A7 | S3-03 | Lapor gangguan + reset attempt | Peserta: lapor → menunggu → hasil (7i, 7l). `/cms/reset-attempt`: cari user, lihat attempt, reset dengan alasan wajib yang tercatat (QZ-19, CMS-10; 26a–26c) | 3 hari |
| A8 | S5-06 | Pengguna CMS `/cms/pengguna` | Cari, lihat progres & nilai, ubah peran, nonaktifkan (CMS-09; 25a–25d) | 2 hari |
| A9 | — | Stabilisasi + gladi UAT | Cek 360/768/1280, checklist §12.6, perbaikan temuan, skenario UAT dijalankan sekali penuh | 2½ hari |

**Yang diuji di UAT 11 Des:**
- **Admin dan ahli gizi:** kursus → materi + video (YouTube *unlisted* lewat skrip) → soal → kirim → setujui → terbit → kelola pengguna → reset attempt.
- **Peserta:** katalog → daftar → belajar → quiz → Final → Nilai Saya / progres / Kursus Saya → profil → lapor gangguan.

**Tidak dibutuhkan untuk UAT internal:**
- konten final ahli gizi;
- domain dan email sungguhan (akun penguji dibuat manual).

**B. Cadangan** — hanya bila A selesai lebih cepat; urutannya tetap:
1. S1-06 + S1-07: media library + pemilih sampul (CMS-08; 24a–24d) — 3 hari
2. S6-03: preview materi 1 tanpa login (CRS-09; 7c) — 1 hari
3. S5-07: ulangi kursus (CRS-12; 7k, 16a) — 2 hari
4. S5-08: hapus akun + unduh data (sisa AUTH-09, §8.4; 9e) — 2 hari
5. S6-04: filter katalog level & durasi (SRC-02) — ½ hari

**Urutan tarik maju** — bila A dan B selesai lebih cepat dari jadwal, lanjut dari atas:
1. **Video R2:** H-04 (pemilik) → S2-02b kontrol 29a + `PlayerEngine` → S1-05 unggah video di CMS → C-10 migrasi YouTube → R2. Perkiraan 5–6 hari. Hanya dimulai bila H-04 sudah selesai. Wajib sebelum peserta penelitian.
2. S6-05: Tentang + halaman legal — ±2 hari, tergantung teks dari pemilik
3. S6-06: pencarian `/cari` — ±2 hari
4. Modul artikel (S4): CMS artikel, kategori/tag, halaman publik, SEO — ±6–7 hari

**Aturan:**
- **Pembekuan fitur Sen 7 Des.** Item baru hanya dimulai bila perkiraannya selesai sebelum 7 Des. Setelah itu hanya perbaikan dan stabilisasi.
- **Tinjauan rencana, uji mutasi, dan tinjauan screenshot tidak dilewati**, walau jadwal maju.
- **Dua sesi agent paralel** boleh mulai minggu kedua, dengan syarat:
  - modulnya terpisah;
  - masing-masing di worktree sendiri;
  - e2e lokal tidak bersamaan (port 3100);
  - pemilik sanggup meninjau dua PR sehari.
- **Tiap Senin posisi dicek terhadap jadwal.** Maju → tarik item berikutnya. Mundur → potong dari bawah daftar B.

**C. Putaran 2** (setelah 11 Des, perkiraan awal–pertengahan Januari):
- Sisa urutan tarik maju.
- CMS: audit log (27c), pengaturan sistem (27a–27b), daftar quiz (22f–22g), impor soal CSV (22c).
- Builder lanjutan S1-01b/S1-02b; alur "perlu revisi" S1-08 (butuh PRD v1.6).
- Chore: C-08b, C-09, upgrade keamanan Next.js.
- Sisa Fase 1.5: QA lintas perangkat, audit performa & aksesibilitas, uji keamanan, uji restore backup.

**Jadwal per minggu**

| Minggu | Kartu | Titik cek |
|---|---|---|
| Jum 20 – Kam 26 Nov | A1, A2, A3, A4 | A1 merge paling lambat Kam 26 Nov |
| Jum 27 Nov – Kam 3 Des | A5, A6, A7 (mulai) | Sen 30 Nov: bila A1–A4 belum semua di-merge, daftar B dibatalkan |
| Jum 4 – Kam 10 Des | A7 (selesai), A8, A9 | Sen 7 Des: pembekuan fitur |
| Jum 11 Des | UAT internal putaran 1 | |

### Perapian quiz (isi kartu A2; prioritas dipilih saat kartu ditulis)
Dari tinjauan S3-01 (#138):
- banner saat jam perangkat tidak sinkron dengan server;
- beacon kedaluwarsa tanpa kirim ulang; kumpul saat timer nol tanpa tombol coba lagi;
- banner galat di atas halaman berada di luar layar;
- muat ulang kembali ke soal 1;
- tanpa h1 di runner dan hasil quiz materi;
- antrean simpan tidak di-dispose;
- skor 69,5 tampil "70 · Belum lulus";
- kebijakan pembahasan tersembunyi: label "Salah" + copy;
- peserta yang belum terdaftar mendapat 404 di halaman quiz;
- 360: tata letak timer, navigator ganda di ringkasan, lebar "Kumpulkan", "Berikutnya" tidak gelap, ikon panah gepeng (sebagian sudah diperbaiki di #140), chip belum tersimpan di atas latar gelap;
- penyimpangan lain dari 7e/7u (catatan tinjauan).

Dari tinjauan S5-02 (#140):
- aturan Final tanpa kotak `primary-tint` 7h; pill "Lulus kursus" versi tint, bukan solid;
- Nilai Akhir dan bar-nya tetap hijau saat "Belum lulus";
- hasil quiz materi tetap menulis "Final Quiz sekarang terbuka" setelah Final dikerjakan;
- rumus di hasil Final memakai bobot `system_settings` saat ini, bukan bobot saat kumpul. Sampai ada snapshot bobot (keputusan putaran 2), bobot jangan diubah setelah ada yang mengumpulkan Final;
- "waktu pengerjaan 00:00" di screenshot e2e — kemungkinan run e2e < 1 detik; dicek di gladi dengan pengerjaan sungguhan;
- cabang skor materi NULL (gagal keras) tanpa tes — tidak terjangkau dengan data valid.

### Reset attempt manual sebelum A7 (SQL Editor binzi-dev)
> **Sejak 28 Nov (#156): pakai `/cms/reset-attempt/baru`.** SQL di bawah hanya untuk keadaan darurat — tidak menulis audit log dan tidak menutup laporan menunggu.

SQL di kartu S3-01 ("Catatan untuk gladi") **keliru**:
- Attempt `IN_PROGRESS` yang hanya diberi `reset_at` tetap memegang indeks unik `one_active_attempt`, karena indeks itu tidak melihat `reset_at`.
- Akibatnya "mulai quiz" berikutnya gagal 500.

Pernyataan pertama diganti dengan versi di bawah. Pernyataan kedua (`lesson_progress`) di kartu S3-01 tetap. Ganti email dan slug:
```sql
update quiz_attempts
set status = case when status = 'IN_PROGRESS' then 'EXPIRED'::attempt_status else status end,
    reset_at = now(), reset_reason = 'gladi resik',
    reset_by = (select id from users where email = 'email-admin-kamu')
where user_id = (select id from users where email = 'email-akun-demo') and reset_at is null
  and quiz_id = (select quiz_id from lessons where slug = 'slug-materi');
```

Final Quiz (S5-02) juga perlu mengembalikan baris `enrollments`:
```sql
update quiz_attempts
set status = case when status = 'IN_PROGRESS' then 'EXPIRED'::attempt_status else status end,
    reset_at = now(), reset_reason = 'gladi resik',
    reset_by = (select id from users where email = 'email-admin-kamu')
where user_id = (select id from users where email = 'email-akun-demo') and reset_at is null
  and quiz_id = (select final_quiz_id from courses where slug = 'slug-kursus');
update enrollments
set status = 'IN_PROGRESS', final_score_percent = null, completed_at = null
where user_id = (select id from users where email = 'email-akun-demo')
  and course_id = (select id from courses where slug = 'slug-kursus');
```

Untuk gladi dan UAT, cara yang lebih sederhana: akun MEMBER baru untuk setiap putaran.

### Pelajaran 19 Nov
1. **Sebelum mencap tes "flaky", cek apakah locator-nya mungkin ada untuk data itu.**
   - Tes 10 bukan korban beban. Chip yang ditunggu tidak pernah ada karena urutan soal diacak per attempt; `test.slow()` hanya memperpanjang tunggu.
   - Tes yang menjawab lewat API menurut urutan DB tidak boleh menunjuk nomor tampilan. Baca `question_order` attempt itu, atau asersikan jumlah (lanjutan (uuu)).
2. **Tabel mutasi kartu wajib memuat dua jenis mutasi berikut**, karena 11 mutasi kartu S5-02 lolos tanpa keduanya:
   - untuk kueri agregat: baris milik peserta lain di tabel yang sama;
   - untuk klaim "membaca nilai tersimpan": nilai diubah langsung di DB, lalu dibaca.
3. **`Date` mentah di fragmen `sql` drizzle lolos di PGlite tetapi gagal di postgres.js** (diserialkan dengan `toString()` lokal). Hanya e2e yang menangkapnya. Ikat sebagai string ISO dengan cast `::timestamptz`.
4. **Kartu dari Claude chat bisa menyuruh hal yang memacetkan tes** (lanjutan (kk)).
   - Kartu S5-02 meminta `getScoreWeights` dipanggil "di transaksi yang sama", padahal fungsi itu membaca lewat `db`. `await` kueri `db` di dalam `db.transaction` macet di PGlite.
   - Saat menulis kartu, cek tanda tangan fungsi (menerima `executor` atau tidak) sebelum menaruhnya di dalam transaksi.
5. **Pengecualian audit yang kedaluwarsa memerahkan gate walau tak lagi dirujuk** (`check-audit.mjs`). Saat gate mencetak "not referenced by any excused finding", hapus entrinya sebelum `expires`, jangan menunggu tenggat.
6. **Next 16.4.1 menghentikan sekali proses `next build`/`next dev` pertama di bawah agent** (`experimental.agentUpgrade`, bawaan `'security'`) dan menawarkan upgrade. Mengulang perintah yang sama lolos. Kartu tetap melarang `next upgrade`.
7. **Advisory GitHub bisa berubah tanpa rilis paket** (lanjutan (eeee)). GHSA-fc5q-39xc-vjpf memblokir gate 17–18 Nov. Per 19 Nov advisory itu berstatus *Unreviewed* tanpa paket dan rentang, sehingga `npm audit` tidak lagi memetakannya ke picomatch. Gate bisa berubah warna tanpa commit apa pun.

### Tugas pemilik (bukan kode)
1. **Merge PR chore C-11** (patch dari Claude chat 19 Nov) paling lambat **Kam 26 Nov**.
2. **H-04 R2** (bucket + token) secepatnya. Ini membuka jalan tarik maju video R2.
3. **Akun UAT per peran** di Production, dibuat manual sebelum A9: Super admin, Admin, Ahli gizi, 2–3 peserta.
4. **Ketik kursus "[DEMO]"** lewat CMS dan pasang video *unlisted* (`--durasi` = durasi asli), sebelum A9. Pengaturan Final Quiz: 20 menit, batas lulus 70.
5. **Tentukan penguji dan jam UAT** 11 Des.
6. **Nomor WhatsApp asli.** `62800000000` masih dummy. Isi lewat SQL editor binzi-dev, bukan lewat chat atau git, bila halaman konsultasi ikut diuji.
7. **Verifikasi manual S5-01** masih terbuka.
8. Opsional: **redirect URI Google di Production**, bila penguji login dengan Google.

### Catatan untuk kartu berikutnya
- **A2 S3-02 perapian quiz** ditulis Claude chat Jum 20 terhadap `main` terbaru (`bb30848`, atau commit C-11 bila sudah di-merge). Baseline 129 / 1500.
- Kartu yang meminta screenshot tetap menyebut `E2E_SCREENSHOT_DIR=~/binzi-<kartu>-screenshots` dan jumlah berkasnya.
- Kartu dengan kueri agregat atau nilai tersimpan memuat mutasi dari pelajaran no. 2.

## Pembaruan 16 Nov 2026 — S2-02 di-merge, kartu S3-01 quiz materi siap, jalur data demo diputuskan (baca setelah 19 Nov, lalu 14 Nov, 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

> Patch ini mengasumsikan PR #135 sudah di-merge setelah verifikasi lokal dan migrasi binzi-dev. Bila salah satunya belum, perbaiki baris yang bersangkutan sebelum PR docs dibuat.

### Posisi
Sesi S2-02 tidak berjalan Sab 14 malam–Min 15. Sesi baru dimulai Sen 16 pukul ±18.50, jadi jadwal mundur ±1,5 hari dari jadwal 14 Nov. Pukul 18.40 `main` masih `0fbdff9` (#134, docs).

### Yang di-merge hari ini

| PR | Isi |
|---|---|
| #135 | S2-02 pemutar video versi demo (satu commit `05aa379`, squash) |

Baseline Vitest **119 berkas / 1322 tes** (+6 / +107), diukur di sandbox Claude chat pada `05aa379`. Gate audit 0 excused / 0 blocking / OK (23 di sandbox, 22 di mesin pemilik). Satu migrasi (`0001_video_source`), tanpa dependensi baru.

### S2-02 di-merge (#135)
Isi PR:
- kolom `video_provider` + `video_external_id` dengan `CHECK` ber-`coalesce`;
- `PlaybackDTO` + `resolvePlayback`;
- `selectOpenLesson`, yang hanya dijalankan di keadaan `open`;
- `src/lib/youtube.ts`;
- `LessonVideoPlayer` (permanen), `YouTubePlayer` (sementara, dihapus di C-10), `createVideoProgressReporter` (permanen), `playback-clock.ts`;
- dua entri CSP sementara;
- skrip `video:youtube` + `video:youtube:binzi-dev`;
- 11 tes `belajar-video` + pemindaian axe.

**Tinjauan rencana** menambah 14 butir. Yang terpenting:
- kasus tolak `evilyoutube.com`: kasus `youtube.com.contoh.com` dari kartu tidak menangkap mutasi 5;
- baris non-READY di tes `resolvePlayback` membawa sumber YouTube yang sah;
- tes pindah materi memakai state yang hanya direset `key`;
- pelapor: hanya tick yang dilewati saat ada request berjalan, `playing()` ganda tetap satu timer, `dispose()` melepas `pagehide`;
- cek `READY` di DB lokal sebelum `db:migrate`;
- lebar uji 1024;
- ID video tersendiri untuk materi terkunci;
- `formatPlaybackClock` di modul murni (dipakai 13d).

**Uji manual YouTube sungguhan oleh agent:** semua skenario PASS dengan Chrome asli, termasuk `pagehide` + `keepalive` saat tab ditutup, dan nol pelanggaran CSP.

**Tinjauan PR**, dijalankan di sandbox:
- `tsc`, `eslint`, `lint:hex`, Vitest 119/1322;
- SQL migrasi identik dengan kartu;
- diff hanya berisi berkas dari daftar kartu;
- 21 mutasi: 10 mutasi kartu merah, 7 mutasi tambahan merah, **4 hijau** (masuk "Perapian setelah demo").

**Screenshot** (lima berkas, diambil pemilik setelah PR karena agent tidak mengaturnya — pelajaran no. 3) ditinjau terhadap 7d. Bingkai 16:9 di 360/1024/1280, jarak 24 px ke judul, baris "Melanjutkan dari 00:37", banner galat. Tidak ada yang memblokir.

**Verifikasi manual pemilik S2-02:** ✓ 16 Nov. **binzi-dev dimigrasi (`0001`) sebelum merge:** ✓ 16 Nov.

### Keputusan pemilik 16 Nov
1. **Final Quiz tetap masuk demo**, dikerjakan Rab 18. *(Usulan, belum diputuskan:)* titik cek Rab 18 pukul 12.00 — bila quiz materi belum di-merge, Final Quiz dipotong dan Rab sore dipakai untuk persiapan Production.
2. **Kartu S2-02 dijalankan utuh** (urutan potongnya tidak dipakai).
3. **Konten ahli gizi (K-02) belum ada → jalur data demo memakai cadangan:** kartu kecil `db:seed:binzi-dev` yang memasang kursus "[DEMO]" dari seed lokal (keputusan 11 Nov no. 3).
   - Isinya teks pengganti, jadi **hanya layak untuk penonton internal**. Bila penonton 20 Nov dari luar tim, bahas lagi sebelum gladi.
   - Kartu itu menunggu S2-02 di-merge, karena keduanya menyentuh `scripts/binzi-dev.ts` dan `package.json`.
   - Akun demo per peran tetap dibuat manual (keputusan 11 Nov).
4. **Kartu S3-01 quiz materi** ([kartu](tasks/sprint-3/S3-01-quiz-materi.md)). ID S3 karena tabel fase handoff menaruh mesin quiz di Sprint 3.
   1. Dua langkah sebelum timer jalan: dialog konfirmasi di halaman materi (isi kotak PRD §6.3.2), lalu halaman aturan 7e.
   2. Satu soal per layar (7g/7u/7n): chip nomor, Sebelumnya/Berikutnya, ragu-ragu, ringkasan. Mesinnya dipakai ulang Final Quiz.
   3. Setelah dikumpulkan: tombol "Lihat Hasil & Pembahasan" + nilai di Daftar materi. Tanpa kartu "Nilai sementara".
   4. Keputusan teknis kartu (no. 5–9) disetujui bersama kartu:
      - modul baru `attempt` → `progress`, satu arah;
      - GET tidak pernah menulis;
      - toleransi 15 detik dengan waktu server;
      - opsi diacak deterministik;
      - `router.refresh()` sekali saat video melewati 90 %.
5. **Tawaran agent menulis konvensi screenshot ke auto-memory ditolak.** Konvensinya sudah ada di `e2e/README.md`, dan aturan agent hanya resmi bila tertulis di repo.

### Jadwal demo setelah hari ini

| Hari | Pekerjaan |
|---|---|
| Sen 16 | S2-02 — **di-merge (#135)** · PR docs kartu S3-01 + STATUS 16 Nov |
| Sel 17 | **S3-01 quiz materi** (sesi dimulai pagi). Selagi agent bekerja, Claude chat menulis kartu seed binzi-dev dan kartu S5-02 Final Quiz. Pemilik membuat akun demo per peran di Production |
| Rab 18 | Pagi: kartu seed binzi-dev (kecil). Siang–malam: **S5-02 Final Quiz** + nilai akhir 60/40. Titik cek 12.00 (usulan) |
| Kam 19 | Pagi: seed ke binzi-dev, terbitkan lewat CMS, pasang video *unlisted*, cek `system_settings`. Siang: gladi resik |
| Jum 20 | Demo |

### Pelajaran 16 Nov
1. **Pertahanan berlapis bisa menutupi tes yang mengukur efek, bukan klaimnya.** Tes "`playing()` dua kali tetap satu timer" menghitung request. Dengan penjaga timer dihapus, dua timer berjalan, tetapi pengaman in-flight melewatkan tick kedua, sehingga tesnya tetap hijau. Ukur hal yang diklaim (jumlah timer, atau kiriman setelah `paused()`), bukan efek yang bisa ditutup lapis lain (lanjutan (yy)).
2. **Kasus tolak harus menangkap mutasi yang dinamai.** Kartu meminta kasus `youtube.com.contoh.com` untuk mutasi "`endsWith` tanpa titik", padahal host itu tidak berakhiran `youtube.com`. Yang menangkap adalah `evilyoutube.com`. Saat menulis tabel mutasi, cocokkan setiap baris dengan kasus uji yang benar-benar memicunya.
3. **Kartu yang meminta screenshot wajib menyebut `E2E_SCREENSHOT_DIR=~/binzi-<kartu>-screenshots`.** Kartu S2-02 hanya menyebut nama berkas, jadi agent menjalankan e2e tanpa variabel itu dan tidak ada berkas yang tersimpan. Kartu juga meminta jumlah berkas disebut di PR.
4. **Branch yang di-push agent dengan token dari keyring tidak punya upstream**, sehingga `git pull --ff-only` gagal ("no tracking information"). Pemulihan: `git fetch origin && git branch --set-upstream-to=origin/<branch>`, lalu `git diff --quiet HEAD origin/<branch>` untuk memastikan isi lokal sama dengan PR.
5. **Chromium bawaan Playwright tidak mendekode H.264.** Embed YouTube di sana hanya kotak hitam tanpa event media. Verifikasi pemutaran sungguhan memakai Chrome asli atau Safari.
6. **IFrame API YouTube asli mengganti `title` iframe dengan judul video setelah menempel.** Locator e2e berbasis `title` hanya aman dengan stub. Nama aksesibel di Production menjadi judul video, dan ini diterima.
7. **Iframe stub e2e transparan**, sehingga di screenshot bingkai tampak kotak gelap polos (warna latar bingkai), bukan halaman putih.

### Perapian setelah demo (dari S2-02)
- Pelapor:
  - tes `playing()` ganda diperkuat (pelajaran no. 1);
  - `dispose()` menyetel `stopped = true` (sekarang pelapor yang sudah dibuang bisa dihidupkan lagi oleh `playing()`; belum terjangkau);
  - `lastSent` hanya bila `response.ok` — **sudah masuk S3-01**.
- Tes batas baris "Melanjutkan dari" tepat di 5 detik dan di durasi − 5 (mutasi `<` → `<=` dan `>=` → `>` hijau).
- `resolvePlayback` mengembalikan `null`, bukan `videoId: ""`, untuk baris READY + YOUTUBE tanpa ID (tidak terjangkau dengan `CHECK`).
- Skrip `video:youtube` memuat `.env` yang tidak ada (sama dengan `user:role`).
- Banner galat video ada di bawah bingkai; 7d menaruhnya di atas, dengan "Lewati ke teks". Samakan di S2-02b.
- Deskripsi PR #135 menulis mutasi 5 sebagai `includes` dan "kedua cek host harus dimutasi bersama". Mutasi kartu (`endsWith` tanpa titik) merah dengan satu perubahan. Catatan saja, tidak perlu diubah.

### Tugas pemilik (bukan kode)
1. **Akun demo per peran di Production** (Sel 17; tidak menunggu kode):
   - daftar lewat UI;
   - tautan verifikasi dari log Vercel;
   - peran lewat `npm run user:role:binzi-dev`.
2. **Video YouTube *unlisted*** dari akun proyek (Brand Account), ≤ 5 menit. Dipasang Kam 19 pagi dengan `--durasi` = durasi asli, dibulatkan ke bawah. Durasi yang terlalu besar membuat persen tonton tidak pernah mencapai 90 %, sehingga tombol quiz tidak pernah aktif.
3. **Cek `system_settings` binzi-dev** (tugas 11 Nov no. 4), paling lambat Kam 19 pagi.
4. **Verifikasi manual S5-01** (skeleton Slow 4G, tiga tautan legal footer): masih terbuka.
5. **Penonton demo 20 Nov** internal atau eksternal? Ini menentukan apakah kursus "[DEMO]" pantas ditampilkan (keputusan no. 3).
6. **H-04 R2** tidak mendesak (tidak memblokir demo).

### Catatan untuk kartu berikutnya
- **S3-01 (Sel 17):** kartu masuk lewat PR docs ini, ditulis terhadap pohon `05aa379`. Rencana agent ditinjau di chat sebelum disetujui. Baseline 119 / 1322.
- **Kartu seed binzi-dev (Rab 18 pagi):** ditulis Claude chat Sel 17.
  - Subperintah `seed-demo` di `scripts/binzi-dev.ts`, dengan pola `set-role`/`set-video`.
  - Isi = `db:seed:demo` minus penulis demo lokal; penulis = akun EDITOR demo di binzi-dev, dicari lewat email argumen.
  - UUID tetap, bisa dihapus bersih (perintah hapus disertakan).
  - Tanpa menyentuh `system_settings` yang sudah ada (seed non-destruktif).
  - Penjaga `local-guard` tetap untuk `db:seed:demo`.
- **S5-02 Final Quiz (Rab 18):** catatan di akhir kartu S3-01. Ditulis Sel 17 selagi S3-01 berjalan, terhadap modul `attempt` yang sebenarnya.

## Pembaruan 14 Nov 2026 — S2-01 di-merge, jadwal disusun ulang, kartu S2-02 versi kontrol bawaan YouTube (baca setelah 16 Nov, lalu 11 Nov, 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Posisi pagi ini
Sesi S2-01 belum dimulai sampai Sab 14 pagi (slot Kam 12 dan Jum 13 terlewat), jadi jadwal mundur ±2 hari. Sesi dimulai Sab 14 pukul ±10.30 dan di-merge pukul 16.00.

### Yang di-merge hari ini

| PR | Isi |
|---|---|
| #133 | S2-01 halaman materi + progres (11 commit + 4 commit perbaikan tinjauan) |

`main` sekarang `54e7d7a`. Baseline Vitest **113 berkas / 1215 tes**, diukur di sandbox Claude chat pada `81b1700` (pohonnya identik dengan `54e7d7a`). Gate audit di mesin pemilik 0 excused / 0 blocking / OK / 22. Tanpa migrasi, tanpa dependensi baru.

### S2-01 di-merge (#133)

`/belajar/{kursus}/{materi}` punya tiga keadaan:
- **open:** bar kursus, isi materi, bar bawah (sebelumnya/berikutnya atau catatan terkunci), "Daftar materi" sebagai kartu ≥ 1024 dan panel lipat < 1024;
- **locked:** panel `EmptyState` "Materi ini belum terbuka" + "Buka materi {k}";
- **not-enrolled:** kotak bergaris putus + "Mulai materi 1".

Di belakangnya:
- modul `progress`: `getLessonPage`, `openLesson`, `recordVideoProgress`, gerbang `isLessonUnlocked` / `firstOpenUnattempted` (pendahulu langsung);
- `POST /api/progress/lessons/{id}/open` (204, dipanggil `LessonOpenBeacon` setelah halaman tampil — GET tidak pernah menulis);
- `POST /api/progress/video` (permanen, `greatest` untuk persen).

**Tinjauan rencana** menambah 10 butir: tes komponen, daftar screenshot lengkap, berhenti bila e2e no. 5 macet, h3 `EmptyState` dicatat, `UUID_PATTERN` untuk body, durasi > 0 + `Number()` pada persen, `text-text-muted` + `cn()`, `<nav>` di kedua tempat, urutan hapus quiz di helper pembersih, aturan kartu yang terlewat.

**Agent menemukan sendiri dua tes yang lemah:** M6 (JOIN tanpa `user_id`) dan M12 (video melewati gerbang) awalnya lolos. Keduanya diperkuat dengan data yang memenuhi semua syarat kecuali yang diuji.

**Tinjauan PR**, dijalankan di sandbox:
- `tsc`, `eslint`, `lint:hex`, Vitest 113/1214;
- SQL upsert dirender dengan nama tabel lengkap;
- 12 mutasi Claude chat, semuanya merah;
- 14 screenshot.

Temuannya diperbaiki dalam 4 commit (`ede2694`..`81b1700`):
1. panel lipat halaman terkunci menulis "0 SELESAI · 0 TERKUNCI", karena materi yang dibuka berstatus "kini" (celah kartu);
2. tes dasbor no. 2 pindah ke `/belajar` tanpa menunggu POST beacon (bisa merah acak);
3. tes e2e no. 7: 409 video materi terkunci bisa berasal dari "tidak punya video";
4. penanda segitiga `<summary>` di Safari;
5. dua komentar keliru.

Putaran kedua diverifikasi ulang: 113/1215, mutasi `+ 1` dari dua arah merah, CSS Tailwind untuk penanda Safari keluar dengan benar.

**Bonus:** "Kursus lainnya" kini terlihat di screenshot dasbor (celah 11 Nov tertutup).

**Verifikasi manual pemilik S2-01:** ✓ 14 Nov.

### Keputusan pemilik 14 Nov
1. **Jadwal disusun ulang** (tabel di bawah).
2. **S2-02 memakai garis potong rencana video:** iframe YouTube dengan kontrol bawaan. Kontrol 29a + `PlayerEngine` pindah ke **S2-02b** setelah demo, sebelum S1-05. Rinciannya di `docs/decisions/video-sumber.md`, blok "Pembaruan 14 Nov". Kartu: [S2-02](tasks/sprint-2/S2-02-pemutar-video-youtube.md).
3. **Halaman "Nilai Saya" dipotong untuk demo** (urutan potong pertama sejak 3 Nov). Nilai tampil di halaman hasil quiz; "hasil & nilai" digabung ke kartu quiz.
4. **Persiapan production yang tidak menunggu kode dimajukan ke Sen 16:** akun demo per peran dan kursus contoh lewat CMS di Production (bila konten ahli gizi sudah ada). Rab 18 menjadi cadangan kode + migrasi + pasang video.
5. **Catatan auto-memory agent soal push dibiarkan sampai C-09.** Isinya: `~/.claude/projects/-Users-adiyansyah-Project-React-binzi-new/memory/git-push-credential-adiynsyah.md` + satu baris di `MEMORY.md`, tanpa nilai token. Tidak dipindah ke `CLAUDE.md` (repo publik; pengaturan dua akun GitHub khusus laptop pemilik). Lihat "Catatan untuk kartu berikutnya" soal C-09.
6. **Metode pembayaran Cloudflare** sudah ditambahkan (14 Nov). H-04 (bucket + token) tinggal pekerjaan dashboard dan tidak memblokir demo.

### Jadwal demo setelah hari ini

| Hari | Pekerjaan |
|---|---|
| Sab 14 | S2-01 — **di-merge (#133)** · PR docs kartu S2-02 + STATUS 14 Nov |
| Sab 14 malam – Min 15 | **S2-02 pemutar video** (kontrol bawaan YouTube). Claude chat menulis kartu quiz materi selagi agent bekerja |
| Sen 16 | Quiz materi: tombol "Tandai selesai & mulai quiz", mengerjakan, halaman hasil dengan nilai · **batas keputusan jalur data demo** · pemilik mulai akun demo + kursus contoh di Production |
| Sel 17 | Final Quiz + nilai akhir (60/40) di halaman hasil |
| Rab 18 | Cadangan kode · migrasi binzi-dev · pasang video demo · data contoh |
| Kam 19 | Gladi resik |
| Jum 20 | Demo |

Bila terlambat lagi, *(usulan, putuskan Sen 16)*: Final Quiz dipotong lebih dulu, sehingga demo cukup memakai quiz materi + halaman hasil.

### Temuan saat menulis kartu S2-02 (dicek di sandbox)
- **`CHECK` sumber video dari rencana 7 Nov punya celah:** baris `READY` dengan `video_provider` NULL lolos, karena `CHECK` yang bernilai NULL dianggap lulus. Diperbaiki dengan `coalesce(…, false)` dan diuji 10 kasus di PGlite. Rencana video bagian 1 diperbarui.
- **Tes lama yang patah karena `CHECK`:** 6 tes Vitest di 2 berkas + 2 `UPDATE` di e2e S2-01 no. 7. Didaftar satu per satu di kartu bagian 2.
- **binzi-dev dimigrasi SEBELUM merge S2-02.** Preview dan Production memakai binzi-dev, dan kode S2-02 membaca kolom baru di setiap halaman materi. Migrasinya aditif, jadi aman untuk kode `main` yang sedang berjalan. Cek dulu `select count(*) from lessons where video_status = 'READY';` = 0 (bila bukan 0, migrasi gagal karena `CHECK`).

### Tugas pemilik (bukan kode)
1. **Konten ahli gizi (K-02):** tenggat hari ini. Bila belum siap Sen 16, pakai cadangan seed "[DEMO]" (keputusan 11 Nov no. 3).
2. **Video YouTube *unlisted*** dari akun proyek (Brand Account), ≤ 5 menit, dipasang saat persiapan Rab 18. Untuk verifikasi lokal S2-02 cukup video publik apa pun yang boleh disematkan (ID-nya tidak ditulis di PR atau git).
3. **H-04 R2** (tidak mendesak): dua bucket `binzi-media-dev`/`binzi-media-prod` dengan lokasi Asia-Pacific, kelas Standard, tanpa akses publik; satu Account API token Object Read & Write khusus bucket dev. Nilainya cukup di password manager; masuk `.env.local`/Vercel saat A-17.
4. **Verifikasi manual S5-01** (skeleton Slow 4G, tiga tautan legal footer): belum tercatat — tandai di "Pekerjaan kecil" setelah dicek.
5. **Cek `system_settings` binzi-dev** (tugas 11 Nov no. 4), sebelum gladi.
6. **Sebelum merge S2-02:** cek READY = 0 lalu `npm run db:migrate:binzi-dev` (kartu S2-02, "Verifikasi oleh kamu").

### Pelajaran 14 Nov
1. **`CHECK` dengan `OR` atas kolom nullable lolos bila hasilnya NULL** (logika tiga nilai SQL). Bungkus cabangnya dengan `coalesce(…, false)`, dan uji baris yang **seharusnya ditolak**, bukan hanya yang diterima.
2. **`drizzle-kit generate` dua kali tanpa membersihkan snapshot menghasilkan migrasi selisih** (`DROP CONSTRAINT` + `ADD`) yang gagal di DB baru. Bila skema diubah setelah generate: `git checkout -- src/db/migrations && git clean -fd src/db/migrations`, lalu generate ulang.
3. **Fitur baru mengubah asersi tes lama di halaman lain.** Dasbor "Belum dimulai" → "Sedang berjalan" setelah beacon S2-01. Tinjauan kartu mencari asersi tentang keadaan yang **akan berubah karena perilaku baru**, bukan hanya tes di berkas yang disentuh (lanjutan 8 Nov no. 1).
4. **Tes yang pindah halaman setelah efek klien wajib menunggu efek itu.** `waitForResponse` dipasang sebelum aksi, lalu ditunggu sebelum `goto` berikutnya.
5. **Status tampilan berprioritas bisa membuat hitungan ringkasan salah** ("kini" menutupi "terkunci"). Hitungan ringkasan dites per keadaan halaman.
6. **Data uji harus memenuhi semua syarat kecuali yang sedang diuji.** Tolakan karena syarat lain menutupi mutasi (M6, M12, e2e no. 7).
7. **Agent bisa bertindak di luar kode tanpa bertanya** (mengambil token dari keyring, menulis auto-memory), dan laporannya bisa kurang tepat (menyebut 2 screenshot diambil ulang, padahal 24). Tindakan dan klaim agent di luar diff tetap dicek.
8. **Migrasi aditif yang dibaca kode baru dijalankan di binzi-dev sebelum merge**, karena Preview dan Production berbagi database itu.

### Perapian setelah demo (dari S2-01)
- Komentar basi `e2e/belajar-dasbor.spec.ts:140` ("The lesson page itself arrives Kam 12 — only the URL is asserted").
- `progress/service.ts` mengimpor `db` dan menjalankan transaksi sendiri; di S5-01 transaksi ada di `queries.ts`. Berfungsi benar, hanya beda pola.
- Job e2e 7,5–9,3 menit (sebelumnya 6,6) karena ±19 kursus terbit dibuat lewat API di tes baru. Percepat dengan memasang soal lewat SQL di helper.
- Kotak "belum mengikuti kursus" selebar penuh di 1280; baris "kini" pada materi terkunci tanpa gembok.
- Posisi video tersimpan bisa melebihi `video_duration_seconds` bila durasi pemutar lebih panjang. Tutup sebelum peserta nyata.
- h1 → h3 di keadaan terkunci (`EmptyState`), sama dengan keadaan C S5-01.

### Catatan untuk kartu berikutnya
- **S2-02:** kartu masuk lewat PR docs ini, ditulis terhadap `54e7d7a`. Rencana agent ditinjau di chat, termasuk isi `0001_video_source.sql` (aturan A-07).
- **Kartu quiz materi (Sen 16):** catatan di akhir kartu S2-01 dan S2-02 (tombol aktif bila tanpa video atau ≥ 90 %, persen terbaru setelah POST, keadaan API YouTube gagal). Ditulis di chat selagi S2-02 berjalan.
- **C-09:** begitu `autoMemoryEnabled: false` berlaku, agent tidak lagi membaca catatan push di auto-memory, dan push gagal 403 lagi (`GITHUB_TOKEN` akun `adiynsyahpaperid` di shell). C-09 harus sekalian membereskan cara push di laptop pemilik (mis. `GITHUB_TOKEN` tidak diekspor di terminal repo ini, atau kredensial per-repo), lalu catatan memory itu dihapus.
- **S2-02b (setelah demo, sebelum S1-05):** kontrol 29a + `PlayerEngine` + mesin YouTube berkontrol tersembunyi; pelapor posisi S2-02 dipakai ulang.

## Pembaruan 11 Nov 2026 — S5-01 di-merge, kartu S2-01 siap (baca setelah 14 Nov, lalu 10 Nov, 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Yang di-merge hari ini

| PR | Isi |
|---|---|
| #130 | Kartu S5-01 + STATUS 10 Nov (merge 10 Nov 23.04, setelah STATUS 10 Nov ditulis) |
| #131 | S5-01 dasbor belajar versi demo |

`main` sekarang `acdad2c`. Baseline Vitest **107 berkas / 1138 tes**, diukur di sandbox Claude chat (`npm run check` penuh pada `c8eaa5c`; pohonnya identik dengan `acdad2c`). Gate audit di mesin pemilik 0 excused / 0 blocking / OK / 22. Tanpa migrasi, tanpa dependensi baru.

### S5-01 di-merge (#131)

`/belajar` kini dasbor sungguhan dengan tiga keadaan:
- **A — peserta baru** (28a/28b): kartu unggulan, "Cara belajar di BINZI", kotak "Nilai Saya masih kosong".
- **B — peserta aktif** (8a/13d): baris "Kursus saya" dengan badge, progres, dan "Mulai materi 1"/"Lanjutkan".
- **C — belum ada kursus terbit**: EmptyState.

"Kursus lainnya" tampil di A dan B. Di belakangnya:
- modul `progress` (`policy`/`queries`/`serializer`/`service`);
- `POST /api/progress/courses/{id}/enroll`, idempoten 201/200, 404 seragam untuk semua yang tidak bisa didaftar;
- `loading.tsx` di route group `(dashboard)` dengan skeleton tertunda 300 ms;
- tiga halaman legal "Segera hadir" (Kebijakan Privasi, Syarat & Ketentuan, Disclaimer medis).

**Tinjauan rencana** di Claude chat menambah 13 butir (agent tidak bisa membaca PNG 8a, jadi ukuran desain diambil dari berkas `.html`). Yang terpenting:
- `enrollment_count` dinaikkan dengan SQL mentah supaya `updated_at` kursus tidak ikut berubah (pelajaran no. 1);
- 404 di tombol mulai **tanpa** `router.refresh()` (pelajaran no. 6);
- filter "punya materi" di ketiga query; `firstLessonSlugSql` ditulis sekali dengan pemecah seri `id`;
- tes keyboard tidak menunjuk kontrol tertentu (data e2e bersama).

**Tinjauan PR** — dua putaran commit kecil sebelum merge, keduanya dari screenshot:
- `7123c25`: pil badge meregang selebar kolom (pelajaran no. 4); kotak "Nilai Saya masih kosong" ikut tampil di keadaan C; gambar baris di bawah 640 setinggi 13d.
- `c8eaa5c`: dua tes tanpa-gulir-samping lama mengukur halaman kosong (pelajaran no. 3); salam dipindah ke atas kedua kolom seperti 28a/8a; judul kolom kanan seukuran 28a.

Uji mutasi 19 baris, semua merah. Tes e2e skeleton (no. 6) diganti langkah manual sesuai aturan kartu: tiga varian penahanan request gagal deterministik, karena fallback hanya tampil saat stream lambat, bukan saat request ditahan.

Screenshot akhir ditinjau di Claude chat: A dan B di 360/640/768/1024/1280, keadaan C asli (run `--grep` di DB kosong), nama 40 karakter, legal 360 — cocok dengan 28a/28b/8a/13d. **"Kursus lainnya" belum pernah terlihat di screenshot** (setiap run hanya punya satu kursus terbit); strukturnya dijaga tes komponen dan tes target sentuh.

### ⚠️ Verifikasi manual S5-01 belum dijalankan

PR #131 di-merge 11 Nov tanpa langkah "Verifikasi oleh kamu" kartu S5-01 (pemilik belum sempat). Jalankan **paling lambat bersamaan dengan verifikasi S2-01 (Kam 12)**, karena persiapannya sama:
1. Lokal: `npm run dev:db && npm run db:seed:demo`, terbitkan "[DEMO] Kursus contoh 3" bila belum (langkah 1–4 kartu S1-08), `npm run dev`, MEMBER baru di jendela privat → keadaan A → "Mulai materi 1" → kembali → keadaan B ("Belum dimulai", lalu "Sedang berjalan"/"Lanjutkan" setelah S2-01).
2. **Skeleton** (pengganti tes e2e no. 6): DevTools → Network → Slow 4G → buka `/` → klik "Belajar" → kerangka abu-abu tampil sebelum dasbor. Bila tidak pernah tampil, catat di sini — tidak berbahaya, tetapi `loading.tsx` jadi hiasan.
3. Footer "Kebijakan Privasi"/"Syarat & Ketentuan"/"Disclaimer medis" → "Segera hadir"; 360 px tanpa gulir samping.
4. Bila ada dua kursus terbit: lihat sekilas "Kursus lainnya".

### Keputusan pemilik 11 Nov

Pemilik meminta Claude chat memilih opsi terbaik; semua keputusan di bawah adalah rekomendasi Claude chat yang disetujui pemilik.

1. **Tambahan 13 butir pada rencana S5-01** dan dua commit perbaikan PR (`7123c25`, `c8eaa5c`) disetujui.
2. **Kartu S2-01 — halaman materi + progres** ([kartu](tasks/sprint-2/S2-01-halaman-materi-dan-progres.md)). ID S2 karena tabel fase `docs/design/handoff/README.md` menaruh player dan progres (7d, 28f, 29a) di Sprint 2:
   1. Header member tetap; bar kursus di dalam halaman menggantikan header fokus 7d/7f/7t sampai setelah demo.
   2. Semua materi di `/belajar` mewajibkan pendaftaran, termasuk materi `is_free_preview` (preview tamu tetap S6).
   3. Materi terkunci dan "belum mengikuti kursus" menjawab 200 dengan panel tanpa isi; kursus/materi yang tidak ada atau tidak terbit menjawab 404.
   4. "Materi dibuka" dicatat lewat POST dari klien setelah halaman tampil, tidak pernah saat GET.
   5. Persen tonton = posisi terjauh, terhadap `lessons.video_duration_seconds` bila terisi. Celah "geser ke akhir" dicatat untuk setelah demo.
   6. Bar bawah: sebelumnya/berikutnya + catatan kunci; tombol "Tandai selesai & mulai quiz" milik kartu quiz (Sab 14).
   7. Tanpa `loading.tsx` untuk rute materi (pelajaran no. 2).
3. **Jalur data demo ke binzi-dev — usulan, berlaku bila tidak diubah sampai Sen 16:**
   - Akun demo per peran dibuat manual: daftar lewat UI di Production, verifikasi lewat tautan di log Vercel, peran lewat `npm run user:role:binzi-dev`. Tanpa skrip baru; kata sandi tidak masuk chat atau git.
   - Kursus contoh diketik lewat CMS di Production dari konten ahli gizi, saat persiapan Sel 17–Rab 18 (sekaligus gladi alur CMS). Butuh: 1–2 materi singkat, 10 soal per quiz materi + 10 Final Quiz, setiap soal dengan pembahasan.
   - Cadangan bila konten ahli gizi belum siap Sen 16: kartu kecil `db:seed:binzi-dev` yang memasang kursus "[DEMO]" dari seed lokal (UUID tetap, bisa dihapus bersih) — hanya layak untuk penonton internal.

### Jadwal demo setelah hari ini

| Hari | Kartu |
|---|---|
| Rab 11 | S5-01 dasbor belajar — **di-merge (#131)** |
| Kam 12 | **S2-01 halaman materi + progres** (kartu masuk lewat PR docs ini); kartu S2-02 ditulis di Claude chat selagi agent bekerja |
| Jum 13 | S2-02 player video (memakai cadangan Sel 17) |
| Sab 14 – Min 15 | Peserta: mengerjakan quiz |
| Sen 16 | Peserta: hasil & nilai; batas keputusan jalur data demo |
| Rab 18 – Kam 19 | Production, akun demo, data contoh, gladi resik |
| Jum 20 | Demo |

### Tugas pemilik minggu ini (bukan kode)

1. **Ahli gizi (K-02):** minta konten satu kursus demo (lihat keputusan no. 3), tenggat Sab 14. Ini risiko terbesar demo.
2. **Video YouTube untuk S2-02:** akun YouTube milik proyek (Brand Account), satu video contoh *unlisted* ≤ 5 menit yang boleh dilihat umum, berkas master MP4 di drive bersama (rencana video bagian 6). Dibutuhkan untuk verifikasi Jum 13.
3. **Metode pembayaran Cloudflare** (tenggat Kam 12): tidak memblokir demo, memblokir S1-05.
4. **Cek pengaturan binzi-dev** di SQL Editor Supabase: `select key, value from system_settings where key in ('quiz.min_questions', 'score.lesson_weight', 'score.final_weight', 'consultation.whatsapp_number');` → `10`, `60`, `40`, nomor WhatsApp asli.
5. **Verifikasi manual S5-01** (bagian ⚠️ di atas).

### Pelajaran 11 Nov

1. **`$onUpdate` drizzle ikut menulis kolomnya di setiap `update()`**, juga di cabang konflik `onConflictDoUpdate`, walau kolom itu tidak disebut. `db.update(courses).set({ enrollmentCount: … })` menjadi `… "updated_at" = $1`, sehingga setiap pendaftaran akan menaikkan kursus ke puncak "Terakhir diubah" di CMS. Untuk counter yang tidak boleh menyentuh `updated_at`, pakai SQL mentah dan buktikan dengan `toSQL()`. Untuk `enrollments.last_lesson_id` justru diinginkan (urutan "Kursus saya").
2. **`loading.tsx` di folder halaman itu sendiri juga mengubah status.** Diuji Next 16.4.1 minimal (`build` + `start` + `curl`): dengan `loading.tsx` di folder halaman, `/ada`, `/tidak-ada`, `/pindah` menjawab 200/200/200; tanpa: 200/404/307. Melengkapi pelajaran 10 Nov no. 2 (folder di atasnya). Halaman yang butuh 404/307 tidak boleh punya `loading.tsx` di foldernya maupun di atasnya.
3. **Tes yang mengukur langsung setelah `page.goto` bisa lulus tanpa memeriksa apa pun** bila halamannya streaming di balik `loading.tsx` (kosong 300 ms pertama). Ditemukan dari ukuran berkas screenshot: 9–17 KB (hanya header) dibanding ±170 KB (berisi). Tunggu isi (h1 atau teks bertoken) sebelum mengukur atau memotret.
4. **Pil atau label pendek yang menjadi item grid meregang selebar kolom** (`justify-self` bawaan = stretch): pil "Belum dimulai" jadi bilah panjang. Tes jsdom tidak menghitung tata letak; hanya screenshot yang menangkapnya. Pakai `justify-self-start` atau lebar tetap.
5. **`npm run check` sudah memuat `lint:hex`.** Badan PR #131 sempat menyatakan sebaliknya, artinya laporan "check hijau" sebelum push bukan hasil `check` penuh di commit itu. Setiap PR kini menempel 5 baris terakhir output `check` dari commit akhir.
6. **`router.refresh()` setelah galat bisa menghapus elemen tempat pesan dan fokus berada.** Kursus yang tidak lagi terbit hilang dari daftar setelah refresh, beserta pesan galat di bawah tombolnya, dan fokus jatuh ke `body`. Tes komponen dengan router tiruan tidak bisa menangkapnya.
7. **Tes e2e yang mengasersi daftar global kosong memaksa spec lain membersihkan datanya.** `cms-kursus` "Belum ada kursus." berjalan setelah `belajar-*` secara alfabetis, sehingga S5-01 menambah `afterAll` yang menghapus kursusnya; S2-01 memindahkannya ke helper bersama. Perbaikan sebenarnya ada di S1-01b: tes daftar kosong mengasersi ketiadaan kursus bertoken miliknya, bukan daftar global.
8. **Agent kadang tidak bisa membaca PNG desain** (8a gagal 2× di layanan analisis gambar). Ukuran diambil dari berkas `.html` desain; Claude chat membaca PNG dan HTML saat meninjau rencana dan screenshot.

### Perapian setelah demo (dari S5-01)

- **Header member di 640–±650 px:** lima tautan nav (Belajar…Tentang) bertumpuk di atas tombol cari; muat di 700. Bawaan A-14b/S6-01, bukan S5-01. Tes layout hanya memakai lebar 700 — tambahkan 640.
- **Copy 28b "Mulai dari yang paling dasar:"**, padahal kursus unggulan dipilih dari tanggal terbit terbaru, bukan level termudah.
- **Keadaan C** melompat h1 → h3 (judul `EmptyState`).
- **Penyimpangan desain yang diterima untuk demo:** eyebrow 28a "AKUN TERVERIFIKASI · HARI PERTAMA" tidak dibangun; `ProgressBar` tone `success` (8a merah untuk kursus berjalan); pil "Paling banyak diikuti" dan "Lihat semua kursus" tidak dibangun; tombol mulai per baris "Kursus lainnya" (28a tanpa tombol).
- **Back setelah mendaftar** memakai cache router (tanpa refetch) — diterima.
- **Bila verifikasi manual menunjukkan skeleton tidak pernah tampil:** pertimbangkan `<Suspense>` di dalam halaman alih-alih `loading.tsx`.

### Catatan untuk kartu berikutnya

- **S2-01 (Kam 12):** kartu ditinjau ulang terhadap `acdad2c` (nama ekspor dan helper e2e S5-01 yang sebenarnya, baseline 107/1138, helper pembersih bersama). Rencana agent ditinjau di chat sebelum disetujui. Kartu memuat pelajaran no. 2, 3, 4, 5, dan 7.
- **S2-02 (Jum 13, player video):** kartu ditulis Kam 12 di Claude chat selagi agent mengerjakan S2-01. Dasarnya rencana video bagian 1, 3, 4, 5 dan "Catatan untuk kartu Jum 13" di akhir kartu S2-01. Butuh ID video contoh dari pemilik (tugas no. 2).
- **Kartu quiz (Sab 14):** catatannya di akhir kartu S2-01 — tombol "Tandai selesai & mulai quiz", `quiz_attempted` + status `COMPLETED` di transaksi submit, rute quiz di bawah `[materi]` tanpa `loading.tsx`.

## Pembaruan 10 Nov 2026 — S1-08 di-merge, region fungsi ke Singapura, kartu S5-01 siap (baca setelah 11 Nov, lalu 9 Nov, 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Yang di-merge hari ini

| PR | Isi |
|---|---|
| #128 | Kartu S1-08 + STATUS 9 Nov (merge 9 Nov 23.33, setelah STATUS 9 Nov ditulis) |
| #129 | S1-08 kirim & terbitkan, versi demo |

`main` sekarang `1898ab6`. Gate audit di sandbox Claude chat 0 excused / 0 blocking / OK / 23; di mesin pemilik 22 (lihat pelajaran no. 5). Baseline Vitest **101 berkas / 1092 tes** (laporan PR #129; belum diukur ulang di sandbox). Tanpa migrasi.

### S1-08 di-merge (#129)

EDITOR mengirim kursus lengkap untuk persetujuan (`IN_REVIEW`, peninjau = pengirim); ADMIN+ menyetujui dan menerbitkan dari builder. Antrean di `/cms/konten`. Gerbang terbit (checklist 21g + aturan soal PRD §11.4 no. 12) berjalan di transaksi setelah baris kursus dikunci, dan diulang saat terbit. Banner status di bawah judul, fokus pasca-refresh ke pembuka atau h1, 409 dari tab lain untuk Simpan dan Tambah materi, seed demo kursus 3 dengan peninjau.

Tinjauan rencana di Claude chat menambah 13 butir. Yang terpenting:
- **Kunci dulu, baca sesudahnya** — dibuktikan di Postgres 16 sandbox (pelajaran no. 3).
- **Satu sumber masukan checklist** untuk builder dan gerbang (`publishChecklistInputFrom`, SELECT outline dengan executor `db`/`tx`).
- **`type` wajib di pemetaan ke `questionInput`** (union strict).
- **Simpan → 409 mendaftarkan dua permintaan fokus**: segera ke Simpan, dan pasca-refresh ke Simpan atau h1.
- **`/cms/konten` bercabang dari item menu aktif** (`getActiveCmsItem`), bukan dari parameter `status`.

Tinjauan PR: satu commit kecil sebelum merge (`1944875`) — asersi ADMIN di `?status=perlu-revisi`, `{ ratio: 1 }` pada banner terbit, pil "{n} menunggu" memakai `pending-tint` (19d). Dua berkas di luar daftar kartu, akibat butir "satu sumber": `course/checklist.ts` dan `lesson/serializer.ts`.

**Bug lama ditemukan agent dan diperbaiki di #129.** `quizQuestionCountSql` di `lesson/queries.ts` menghitung **semua soal di database** untuk setiap materi (pelajaran no. 1). Sampai `5b546ab`, angka "n soal" per materi di builder salah, dan syarat "setiap quiz materi minimal 10 soal" bisa tampak terpenuhi. Belum ada kursus yang terbit karena bug ini: jalur terbit baru ada sejak #129.

Verifikasi pemilik: 5 langkah lokal oke, termasuk "10 soal" per materi di kursus contoh 3. 25 screenshot ditinjau di Claude chat — tidak ada yang memblokir; penyimpangan dicatat di "Perapian setelah demo".

### Region fungsi Vercel → Singapura (pemilik, 10 Nov)

Diukur dari Jakarta, DevTools → Network, navigasi klien ke "Belajar":

| Request | iad1 (sebelum) | sin1 (sesudah redeploy) |
|---|---|---|
| `belajar?_rsc` | 1,64 / 1,64 / 1,63 s | 303 / 321 / 132 / 113 ms |
| `get-session` | 1,28 / 1,16 s | 67 / 88 / 74 ms |

Region adalah penyebab utama "/belajar lambat" (9 Nov). Dua request pertama ±300 ms kemungkinan pemanasan deployment baru. Pengaturan berlaku per project, jadi Preview ikut sin1. `x-vercel-id` tidak dicatat; angka `get-session` yang turun 15× sudah menunjukkan fungsi kini dekat database.

### Keputusan pemilik 10 Nov

1. **Tambahan 13 butir pada rencana S1-08** dan commit kecil `1944875` disetujui.
2. **`cache()` sesi/profil per request ditunda ke setelah demo** (rencana C di 9 Nov). Setelah pindah region, kueri ganda tinggal beberapa milidetik, sedangkan perubahannya menyentuh jalur baca sesi semua halaman sepuluh hari sebelum demo.
3. **Kartu S5-01 — dasbor belajar versi demo** ([kartu](tasks/sprint-5/S5-01-dasbor-belajar-versi-demo.md)):
   1. Pendaftaran tersirat lewat "Mulai materi 1" (28a/28b/13b, PRD §7.4 A) — `POST` eksplisit, idempoten (201/200), hanya kursus `PUBLISHED`; tidak pernah saat GET.
   2. Peserta baru mengikuti 28a/28b tanpa pil "Paling banyak diikuti" dan tanpa "Lihat semua kursus"; peserta aktif hanya mendapat baris "Kursus saya" dari 8a; "Kursus lainnya" tampil di kedua keadaan dengan tombol mulai di setiap baris.
   3. `loading.tsx` di route group `belajar/(dashboard)/`, bukan di `belajar/` (pelajaran no. 2).
   4. Halaman legal "Segera hadir": Kebijakan Privasi, Syarat & Ketentuan, Disclaimer medis — tautan footer tidak lagi 404 saat demo. Isi 12c–12e tetap wajib sebelum peserta penelitian atau publik.
   5. Badge memetakan keempat status PRG-06; tombol menjadi "Lanjutkan" begitu `last_lesson_id` terisi (Kam 12).

### Jadwal demo setelah hari ini

| Hari | Kartu |
|---|---|
| Sel 10 | S1-08 kirim & terbitkan — **di-merge (#129)** |
| Rab 11 | **S5-01 dasbor belajar versi demo** (kartu masuk lewat PR docs ini) |
| Kam 12 | Peserta: halaman materi + progres, termasuk `POST /api/progress/video` |
| Jum 13 | Peserta: player video (memakai cadangan Sel 17) |
| Sab 14 – Min 15 | Peserta: mengerjakan quiz |
| Sen 16 | Peserta: hasil & nilai |
| Rab 18 – Kam 19 | Production, akun demo, data contoh, gladi resik |

### Pelajaran 10 Nov

1. **drizzle 0.45.3 merender kolom di template `sql` tanpa nama tabel bila SELECT-nya tabel tunggal.** `${questions.quizId} = ${lessons.quizId}` di `from(lessons)` menjadi `"quiz_id" = "quiz_id"`, dan Postgres mengikat keduanya ke tabel subquery — hitungan salah tanpa galat. Dengan join, nama tabel ikut (diuji `QueryBuilder().toSQL()` di sandbox). Tulis alias tabel subquery dan nama tabel luar dengan tangan. Tes yang menangkapnya butuh data **lebih dari satu** induk (dua quiz berisi soal); data satu induk menutupinya.
2. **`loading.tsx` membungkus semua rute di bawah foldernya dan mengubah status HTTP-nya.** Diuji dengan Next 16.4.1 minimal: `notFound()` di rute anak menjawab 200 (+ `noindex`), `redirect()` menjadi 200 + meta refresh 1 detik. Tanpa `loading.tsx`: 404 dan 307. Route group (`belajar/(dashboard)/loading.tsx`) membatasinya ke satu halaman.
3. **Subquery di statement `SELECT … FOR UPDATE` memakai snapshot dari awal statement (READ COMMITTED).** Diuji di Postgres 16: tab lain mengunci kursus, menambah soal ke-10, commit — subquery di statement kunci tetap menghitung 9, statement terpisah sesudahnya 10. Masukan gerbang dibaca dengan statement terpisah setelah kunci.
4. **Screenshot halaman penuh dari halaman yang tergulir menampilkan elemen `fixed` di posisi yang menyesatkan** — lapisan gelap dialog tidak menutup bagian atas, skip link yang disembunyikan di atas layar ikut terekam. Bukan bug; bila ragu, cek di perangkat.
5. **Angka gate audit di bawah high berbeda per lingkungan** (22 di mesin pemilik: npm 11 + `node_modules`; 23 di sandbox: npm 10, lockfile saja) atas lockfile yang sama. Yang dibandingkan adalah daftar paket per severity, bukan jumlahnya; yang menentukan tetap 0 excused / 0 blocking.
6. **`lint:hex` juga menolak hex di komentar.** CI #129 sempat merah karena komentar varian tombol `success`; agent mencegah pengulangannya di commit `1944875`.
7. **Tes yang menjaga cabang halaman butuh dua asersi**: judul yang benar **dan** ketiadaan isi cabang lain. Judul saja selalu lolos bila judul dan isi tidak lagi berasal dari sumber yang sama.

### Perapian setelah demo (dari S1-08)

- **Builder, letak tombol aksi (S1-02b):** di 21a, badge, Simpan, dan "Kirim untuk persetujuan" ada di bar atas sebaris breadcrumb. Implementasi (pola S1-02) menaruhnya di baris judul: dengan dua tombol, judul 44 karakter sudah membuat tombol turun ke baris sendiri di 1280; di 360 Simpan + Kirim bertumpuk rata kiri, sedangkan "Setujui & terbitkan" rata kanan.
- **Dialog kirim dibanding 20d:** judul lebih kecil (standar dialog proyek); baris belum terpenuhi memakai lingkaran kosong, bukan "!" merah muda dengan teks tebal; catatan kaki di kotak abu-abu di atas tombol, bukan teks biasa di bawah tombol dengan frasa tebal; tombol berukuran otomatis rata kanan, bukan dua bagian sama lebar.
- **Copy 409 "Penggarap belum tercatat — kursus harus dikirim ulang dari draf."** menunjuk jalan mundur yang belum ada di UI (hanya data lama atau hasil SQL yang memicunya).
- **`add-lesson-dialog.tsx`:** cabang 409 memanggil `response.json()` tanpa `catch`; 409 tanpa isi JSON jatuh ke pesan jaringan umum.
- **`course/queries.ts`:** `lessonCountSql`, `finalQuizQuestionCountSql`, dan `finalQuizDurationSql` benar hanya karena semua pemakainya punya join (pelajaran no. 1). Tulis nama tabel dengan tangan seperti `lesson/queries.ts`.

### Catatan untuk kartu berikutnya

- **S5-01 (Rab 11):** kartu sudah ditinjau ulang terhadap `1898ab6`. Rencana agent ditinjau di chat sebelum disetujui. Kartu memuat pelajaran no. 1 (nama tabel eksplisit + tes tiga kursus) dan no. 2 (route group).
- **Kam 12 (halaman materi):** catatan lengkap di bagian akhir kartu S5-01 — rute di luar `(dashboard)`, `lessonHref` dari modul `progress`, GET tanpa efek tulis (prefetch), `last_lesson_id` diisi lewat POST.
- **Daftar periksa tinjauan kartu** masih belum ditulis (Catatan 9 Nov).

## Pembaruan 9 Nov 2026 — S6-01 di-merge, kartu S1-08 siap (baca setelah 10 Nov, lalu 8 Nov, 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Yang di-merge hari ini

| PR | Isi |
|---|---|
| #126 | Kartu S6-01 Beranda versi demo + STATUS 8 Nov |
| #127 | S6-01 Beranda versi demo |

`main` sekarang `e382359`. Gate audit 0 excused / 0 blocking / 23. Baseline Vitest **98 berkas / 1030 tes** (diukur di sandbox Claude chat, 9 Nov).

### S6-01 di-merge (#127)

Hero 1a + ilustrasi 6a (murni CSS Module, tombol "Jeda animasi"/"Putar animasi", frame diam saat "Kurangi gerakan"), Cara kerjanya, Tanya Ahli Gizi dengan `GET /api/konsultasi/whatsapp` (302 ke `wa.me` dari `system_settings`, 503 gagal tertutup, keduanya `no-store`), CTA penutup, dan halaman "Segera hadir" untuk `/kursus`, `/artikel`, `/tentang`, `/cari`. 8 commit; Vitest 98 / 1030 (+24); E2E 164 lulus; build `/` dan keempat halaman ○, route ƒ; mutasi 1–7 merah sesuai harapan. Pemilik memeriksa deskripsi PR, screenshot, dan checklist preview Vercel.

Tinjauan rencana di Claude chat menambah 12 butir, antara lain: selektor jeda harus memuat kelas lokal (build gagal tanpanya), animasi hanya lewat kelas CSS Module, status redirect 302 eksplisit, templat WhatsApp dioper dari route (modul tidak mengimpor `src/components`), ukuran h1 36 / 46 / 62 px, uji di 640 dan 1024, garis bingkai `ring-1`, dan axe untuk tombol jeda.

Tinjauan PR menemukan lima hal yang diperbaiki sebelum merge (`b082aa6`):
- asersi "h1 tidak menimpa ilustrasi" di 1024 tidak bisa gagal (lihat pelajaran no. 3);
- statistik hero dibaca dua kali oleh pembaca layar (`<dl>` + `<dt>` sr-only);
- markup ilustrasi masuk bundle klien karena diimpor langsung oleh komponen klien;
- `bg-white/…` dan `border-white/…` (palet Tailwind) → token `surface`;
- `#e8b04a` → `var(--warning)`, sesuai tabel pemetaan TOKENS.md.

**Penyimpangan desain yang disengaja:** aksen pil "Seimbang" di ilustrasi memakai `primary-deep`, bukan `#f04030` dari 6a. axe mengukur teks di dalam gambar `aria-hidden` juga, dan teks tidak pernah memakai `primary` (C-07).

### Keputusan pemilik 9 Nov

1. **Tambahan 12 butir pada rencana S6-01** disetujui, termasuk dua yang melampaui kartu: ukuran h1 per lebar dan uji di 640 / 1024.
2. **Kartu S1-08** ([kartu](tasks/sprint-1/S1-08-kirim-dan-terbitkan.md)), versi demo:
   1. "Kirim untuk persetujuan" hanya EDITOR (18d); "Setujui & terbitkan" hanya ADMIN+.
   2. `reviewer_id` = pengirim, `reviewed_at` = waktu kirim; terbit ditolak bila peninjau kosong (Q6).
   3. Persetujuan lewat builder: antrean di `/cms/konten?status=menunggu`, baris membuka builder read-only, ADMIN+ melihat "Setujui & terbitkan". Layar 19d tidak dibangun untuk demo.
   4. Dialog kirim mengikuti 20d.
   5. Tanpa jalan mundur di UI; jalan mundur saat gladi resik lewat SQL (bagian "Persiapan demo" di bawah).
   6. "Perlu revisi" = layar kosong; badge angka sidebar dan email/notifikasi ditunda.
3. **Pengecekan lambatnya `/belajar` ditunda** (lihat bagian "/belajar lambat").

### Jadwal demo setelah hari ini

| Hari | Kartu |
|---|---|
| Sen 9 | S6-01 Beranda versi demo — **di-merge (#127)** |
| Sel 10 | **S1-08 kirim & terbitkan** (kartu masuk lewat PR docs ini) |
| Rab 11 | Peserta: daftar kursus terbit + ikut kursus (di `/belajar`), termasuk `loading.tsx` dan baca sesi sekali per request |
| Kam 12 | Peserta: halaman materi + progres |
| Jum 13 | Peserta: player video (memakai cadangan Sel 17) |
| Sab 14 – Min 15 | Peserta: mengerjakan quiz |
| Sen 16 | Peserta: hasil & nilai |
| Rab 18 – Kam 19 | Production, akun demo, data contoh, gladi resik |

### Catatan dari chat 8 Nov yang belum tercatat

1. **PR Dependabot:** #124 (`@hookform/resolvers` 6.0.0, major) di-ignore lewat komentar. #121 `drizzle-orm`, #122 `cn`, #123 `@axe-core/playwright` (CI merah), dan #125 `lucide-react` dibiarkan terbuka sampai C-09 setelah demo. Kelimanya lolos soak, dan lockfile-nya hanya berubah di entri paket itu. Pagi 9 Nov branch `dependabot/npm_and_yarn/hookform/resolvers-6.0.0` masih ada di remote, padahal menurut (ssss) PR yang ditutup lewat ignore kehilangan branch-nya. Status #124 tidak bisa dicek dari sandbox (rate limit), jadi pastikan di halaman PR bahwa Dependabot membalas dan PR berstatus Closed.
2. **Koreksi:** batas 5 PR Dependabot **tidak** menahan PR keamanan. Security update punya batas terpisah (10) menurut dokumentasi GitHub. Kalimat lama di "Cara kerja" dan "Keputusan & catatan" sudah dibetulkan.

### /belajar lambat (pemilik, 9 Nov — belum diukur)

Saat login, pindah ke halaman lain lalu kembali ke "Belajar" terasa macet beberapa saat. Ini bukan akibat S6-01: area belajar tidak disentuh #127.

Dugaan penyebab, belum diukur:
1. **Region.** Fungsi Vercel berjalan di iad1 (Washington), database binzi-dev di Singapura — butir "Region fungsi Vercel" di "Pekerjaan kecil", terbuka sejak 18 Okt. Setiap query menyeberang Pasifik.
2. **Query ganda.** Layout area belajar dan halaman `/belajar` sama-sama memanggil `requireRole` (sesi dari DB, sengaja tanpa cache cookie) dan `getUserProfile`, tanpa cache per request.
3. **Tanpa umpan balik.** Tidak ada `loading.tsx` di seluruh aplikasi, jadi halaman lama tetap tampil tanpa tanda apa pun sampai server selesai.

Cara mengukur (±5 menit): DevTools → Network → klik "Belajar" → request `belajar?_rsc=…`. Catat "Waiting for server response" di tab Timing, dan `x-vercel-id` di Headers (bagian kedua = region fungsi). Ulangi tiga kali.

Rencana:
- **A.** Pemilik memindahkan region fungsi ke Singapura (Settings → Functions → Function Regions; paket Hobby = satu region), redeploy, lalu ukur ulang. Paling lambat sebelum gladi resik.
- **B dan C.** `loading.tsx` area belajar, serta sesi dan profil dibaca sekali per request (`cache()` React). Masuk kartu Rab 11, karena kartu itu membangun isi `/belajar`.

### Persiapan demo (tambahan 9 Nov)

- **Jalan mundur kursus yang terlanjur dikirim** (binzi-dev, SQL Editor). Ganti slug dengan slug kursusnya:
  `update courses set status = 'DRAFT', reviewer_id = null, reviewed_at = null where slug = 'slug-kursus' and status = 'IN_REVIEW';`
  - Harapan `UPDATE 1`; dicoba di Postgres 16 sandbox.
  - Jalur ini **tidak tercatat di audit log**.
  - Untuk kursus yang sudah `PUBLISHED`, jangan dipakai setelah ada peserta yang ikut. Bila memang perlu, tambahkan `published_at = null` dan ganti syaratnya menjadi `status = 'PUBLISHED'`.
- **"Kurangi gerakan" aktif:** beberapa bagian ilustrasi hero bisa kosong sampai ±1,3 detik sebelum muncul (pelajaran no. 5). Matikan "Kurangi gerakan" di perangkat demo; ini sudah ada di persiapan 8 Nov.
- **Region fungsi Vercel ke Singapura** sebelum gladi resik (bagian "/belajar lambat").

### Pelajaran 9 Nov

1. **CSS Module di Next 16 menuntut selektor "murni".** `[data-paused] *` tanpa kelas lokal menggagalkan build ("Selector is not pure"). Nama keyframes di-hash (`X79I1W_ilRing`), sehingga nama polos di style inline tidak menemukan keyframes-nya dan elemennya diam tanpa galat. Dicek dengan `next build` minimal di sandbox. Uji kartu 8 Nov dilakukan di Chromium polos, jadi tidak menangkap ini.
2. **`NextResponse.redirect` berstatus bawaan 307.** Status lain harus ditulis eksplisit.
3. **Asersi kotak elemen tidak mendeteksi luapan teks.** Kotak h1 di grid selalu selebar kolomnya, jadi "kanan kotak h1 ≤ kiri ilustrasi" lolos walaupun teks menimpa ilustrasi (diukur di Chromium: teks berakhir di x = 651–863, ilustrasi mulai di x = 424). Yang mendeteksi: `scrollWidth ≤ clientWidth`, atau kotak `Range` atas isi elemen. Asersi baru dibuktikan dengan mutasi `whitespace-nowrap`.
4. **Lebar uji proyek (360 / 700 / 768 / 1280 / 1440) tidak memuat 1024**, awal tata letak dua kolom. Ini pelajaran 4 Nov malam yang terlewat di kartu S6-01; kartu dengan grid `lg:` meminta uji 1024 eksplisit.
5. **Aturan reduced-motion global tidak menolkan `animation-delay`.** Animasi `fill-mode: both` diam di frame `from` selama jedanya. Ukur keadaan "diam" juga di detik pertama, bukan hanya setelah semua jeda lewat.
6. **postgres.js meng-encode JSON parameter yang dipasang di konteks `::jsonb`.** `${JSON.stringify(x)}::jsonb` menjadi ter-encode dua kali; pakai `to_jsonb(${x}::text)`.
7. **Komponen klien yang mengimpor markup server menyeretnya ke bundle klien.** Markup besar dioper sebagai `children` dari server component.
8. **Proyek lebar Playwright memakai `reducedMotion: "reduce"`.** Elemen `motion-reduce:hidden` tidak pernah diperiksa axe atau target sentuh di sana; periksa di proyek `chromium` atau dengan `emulateMedia`.
9. **Data e2e dipakai bersama antar-spec.** Spec lain meninggalkan kursus IN_REVIEW tanpa peninjau, jadi jangan mengasersi jumlah atau keadaan kosong pada daftar lintas pengguna (diterapkan di kartu S1-08).
10. **Pelajaran lama terulang, dan bisa terulang setengah.** Pelajaran 8 Nov no. 8 (`toBeInViewport`) adalah pengulangan (fff) 23–24 Okt yang kehilangan separuh aturannya: `{ ratio: 1 }`, karena rasio bawaan lolos bila 1 px terlihat. Tes S1-09 di `e2e/cms-quiz-editor.spec.ts` memakai `toBeInViewport()` tanpa ratio. Daftar periksa tinjauan kartu harus memuat pelajaran lama, bukan hanya 7–8 Nov.

### Perapian dan chore setelah demo (dari S6-01)

- Aturan reduce di `globals.css`: tambahkan `animation-delay: 0s !important`, lalu sederhanakan polling di E2E no. 3 `beranda.spec.ts`.
- `next/image` foto ahli gizi: `width`/`height` = ukuran tampil (40 di hero, 64/80 di kartu), bukan 256.
- Section Tanya Ahli Gizi: `aria-labelledby` ke h2 menggantikan `aria-label` yang berbeda dari judulnya.
- Tes unit nomor WhatsApp: batas tepat (10 dan 15 digit sah, 9 digit tidak sah).
- E2E: asersi `href` kedua tombol CTA penutup.
- Komentar kepala `hero-illustration.module.css`: "exact TOKENS.md match" → "padanan TOKENS.md, termasuk tabel pemetaan".
- `e2e/cms-quiz-editor.spec.ts`: banner galat memakai `toBeInViewport({ ratio: 1 })` (pelajaran no. 10); masuk perapian S1-09.

### Catatan untuk kartu berikutnya

- **Rab 11 (peserta, `/belajar`):** `loading.tsx` area belajar, serta sesi dan profil dibaca sekali per request (`cache()` React, kebijakan "sesi dari DB" tetap). Sesuaikan bila hasil ukur region berkata lain.
- **Daftar periksa tinjauan kartu** (belum ditulis): disusun dari **semua** pelajaran — (a)–(eeeee) di "Keputusan & catatan" ditambah 3–9 Nov — dikelompokkan per kategori, ditutup tabel per butir ✓ / ✗ / tidak bisa diperiksa dari sandbox.

## Pembaruan 8 Nov 2026 — kartu S1-09 direvisi, sesi S1-09 berjalan, Beranda versi demo masuk jadwal (baca setelah 9 Nov, lalu 7 Nov, 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Yang di-merge hari ini

| PR | Isi |
|---|---|
| #118 | Kartu S1-09 editor quiz CMS (22a + 22b) |
| #119 | Revisi kartu S1-09 sebelum sesi, dua putaran: mode simpan dari `submitter` dengan "Simpan soal" pertama di DOM, bentuk normal teks ↔ dokumen, label "KUNCI" `success-tint-text` (`success` di `success-tint` hanya 4,35:1), select tipe tidak di bawah ✕, tata baris 1024 (kolom kanan 288 px + container query), `getScoreWeights` gagal tertutup, target sentuh radio diukur lewat `<label>`, perbaikan bug baris deskripsi di `rbac.spec.ts`, dialog setelah 409 |

`main` sekarang `e53cb26`. Gate audit 0 excused / 0 blocking / 23. Baseline Vitest 88 berkas / 910 tes. Sesi S1-09 dimulai dari `e53cb26`; rencana agent ditinjau di Claude chat dan disetujui dengan tambahan (lihat "Keputusan pemilik 8 Nov" no. 6).

### Keputusan pemilik 8 Nov

1. **Beranda versi demo masuk jadwal**, kartu [S6-01](tasks/sprint-6/S6-01-beranda-versi-demo.md), di slot **Sen 9** menggantikan impor soal CSV. **Impor CSV pindah ke setelah demo.** Soal demo diisi lewat editor S1-09 atau jalur data demo (batas keputusan tetap Sen 16).
2. **Lingkup Beranda versi demo:** Hero, Cara kerjanya, Tanya Ahli Gizi, CTA penutup, ditambah halaman "Segera hadir" untuk `/kursus`, `/artikel`, `/tentang`, `/cari`. **Ditunda:** Kursus unggulan, Artikel terbaru, Kredibilitas, FAQ, fallback email (KSL-10), analitik (KSL-06), smooth scroll (KSL-13).
3. **Hero:** teks dan tombol 1a di semua lebar, ilustrasi 6a di kanan (Q33, Q37). Ilustrasi **bergerak terus** dengan tombol kecil **"Jeda animasi"** (WCAG 2.2.2); "Kurangi gerakan" → frame diam. Ilustrasi 6a murni CSS, tanpa dependensi baru.
4. **Tanya Ahli Gizi ikut demo.** Data ahli gizi mengikuti desain (OQ-08: STR dummy), di satu berkas konten yang bisa diedit pemilik. Nomor WhatsApp dibaca saat klik lewat `GET /api/konsultasi/whatsapp` (302 ke `wa.me`), sehingga `/` tetap statis dan nomor bisa diganti tanpa deploy.
5. **Rab 11 — daftar kursus peserta di area member `/belajar`**, bukan katalog publik `/kursus` (katalog tetap S6).
6. **S1-09 (persetujuan rencana):** di luar DRAFT, tautan blok Final Quiz builder berbunyi **"Lihat Final Quiz"**; di DRAFT tetap "Sunting Final Quiz". Tes builder read-only "tanpa tautan Sunting" tidak diubah. Usulan revisi kartu no. 8–10 disetujui lewat merge #119.

### Jadwal demo setelah hari ini

| Hari | Kartu |
|---|---|
| Min 8 | S1-09 editor quiz CMS — **di-merge (#120)** |
| Sen 9 | **S6-01 Beranda versi demo** (menggantikan impor CSV) |
| Sel 10 | S1-08 kirim & terbitkan (versi demo) |
| Rab 11 | Peserta: daftar kursus terbit + ikut kursus (di `/belajar`) |
| Kam 12 | Peserta: halaman materi + progres |
| Jum 13 | Peserta: player video (memakai cadangan Sel 17) |
| Sab 14 – Min 15 | Peserta: mengerjakan quiz |
| Sen 16 | Peserta: hasil & nilai |
| Rab 18 – Kam 19 | Production, akun demo, data contoh, gladi resik |

### S1-09 di-merge (#120)

Editor quiz CMS: daftar soal 22a + dialog satu soal 22b, pintu masuk dari builder ("Sunting Final Quiz" / "Lihat Final Quiz") dan dari editor materi (blok "Quiz materi"), API simpan soal (`POST`/`PATCH /api/cms/quizzes/{quizId}/questions…`), `getScoreWeights`, dan perbaikan bug baris deskripsi di `rbac.spec.ts`. 10 commit; Vitest 92 berkas / 1006 tes (baseline 910); E2E 149 lulus / 14 dilewati; gate audit 0 / 0 / 23; mutasi M1–M17 merah sesuai harapan. Pemilik memverifikasi lima langkah manual di lokal pada 8 Nov.

Tinjauan PR di Claude chat menemukan lima hal yang diperbaiki sebelum merge:
- fokus tidak kembali ke tombol pembuka setelah dialog ditutup (jatuh ke `body`);
- judul "Simpan & tambah soal" dari mode sunting salah ("Soal 02 dari 4", seharusnya "Soal 04 dari 4"), dan tes PR mengunci nilai yang salah;
- galat grup kunci tidak dirujuk `aria-describedby`;
- banner galat jaringan dan 409 dirender di puncak formulir sehingga tidak terlihat setelah klik simpan;
- "Simpan soal" memakai `primary`, padahal kartu dan 22b menetapkan `dark`.

**Perapian S1-09 setelah demo** (kosmetik, dari tinjauan screenshot):
- baris opsi dialog berupa kotak isian di dalam kotak baris (garis ganda); 22b satu baris = satu kotak;
- kolom aturan quiz materi: label "Ambang lulus" terlipat dua baris, dan keterangan "Rata-rata semua quiz materi…" berdiri di bawah daftar, bukan di bawah nilai Bobot seperti 22h;
- fokus awal dialog jatuh di "Tipe soal"; untuk soal baru lebih praktis di "Pertanyaan".

### Persiapan demo (tambahan 8 Nov)

- **Pengaturan di binzi-dev** (SQL Editor): `select key, value from system_settings where key in ('quiz.min_questions', 'score.lesson_weight', 'score.final_weight', 'consultation.whatsapp_number');` → harapan `10`, `60`, `40`, dan nomor. Tanpa baris skor, halaman editor quiz galat 500 (`getScoreWeights` gagal tertutup).
- **Nomor WhatsApp asli** diisi sendiri di binzi-dev, bukan lewat chat atau git. Formatnya string JSON diawali `62`, bentuk perintahnya: `update system_settings set value = to_jsonb('6280000000000'::text) where key = 'consultation.whatsapp_number';`, dengan angka diganti nomor asli (bila ditempel tanpa diganti, nilainya tetap dummy). Seed memakai dummy `6280000000000`.
- **Matikan "Kurangi gerakan"** di HP dan laptop yang dipakai demo, supaya ilustrasi hero terlihat bergerak.
- **Demo boleh dibuka dari `/`** setelah S6-01 merge; tautan header berujung "Segera hadir", bukan 404.
- STR di Beranda masih dummy (OQ-08). Ini boleh untuk demo, tetapi wajib diganti sebelum rilis (§14.9).
- **Gladi resik: simpan sebelum mengeklik menu sidebar.** Penjaga perubahan belum disimpan di editor materi dan deskripsi hanya menjaga breadcrumb, tautan "Sunting quiz →", tutup tab, muat ulang, dan ketik URL. Klik menu sidebar CMS tidak dijaga (keterbatasan S1-04, dijadwalkan setelah demo); perubahan yang belum disimpan hilang tanpa peringatan.

### Pelajaran 8 Nov

1. **Tinjauan kartu mencari tes lama lewat asersi, bukan hanya teks.** Dua tes lama yang akan merah di S1-09 lolos dari tinjauan kartu dan baru ketemu saat tinjauan rencana: `toEqual` bentuk penuh DTO `getLessonEditor`, dan asersi builder read-only "tidak ada tautan /Sunting/". Cari `toEqual` pada DTO yang diubah dan asersi "tidak ada X" (`queryBy…` → `toBeNull`, `toHaveCount(0)`) di area yang disentuh (lanjutan pelajaran 7 Nov no. 8).
2. **Perilaku nyata browser dicek di Chromium sandbox sebelum masuk kartu.** Enter di isian memicu tombol submit pertama di DOM (implicit submission); `fireEvent.submit` di jsdom memberi `submitter` null.
3. **Konstanta dari modul `"use client"` di halaman server:** di server bernilai client reference (`typeof` = `"function"`), tetapi tetap ter-render benar bila dioper langsung sebagai prop. Yang rusak hanya bila diolah di server (lanjutan pelajaran 3 Nov; diuji di build Next 16.4.1 minimal).
4. **`helper` e2e mengukur apa?** `expectTouchTarget` mengukur `boundingBox`, sehingga radio `sr-only` selalu 1 × 1; yang diukur adalah `<label>`-nya.
5. **Dugaan diberi label dugaan sampai diukur, juga untuk Claude chat.** Dugaan "skala `transform` membuat gulir samping" dibantah Chromium; masalah sebenarnya ruang kosong 286 px di bawah ilustrasi. Kartu S6-01 memakai hasil ukur.
6. **`value::text` pada string JSON mengembalikan tanda kutip.** Pola `selectMinQuestionsText` hanya cocok untuk angka; string dibaca dengan `value #>> '{}'` + `jsonb_typeof`.
7. **Dialog Radix yang dibuka lewat state (tanpa `DialogTrigger`) harus mengatur `onCloseAutoFocus` sendiri.** Tanpa itu Radix memanggil `preventDefault` lalu memfokuskan `triggerRef` yang `null`, sehingga fokus jatuh ke `body` setelah Esc, ✕, atau simpan. Pola S1-09: selalu `preventDefault`, fokus ke pembuka bila masih terhubung, selain itu ke h1. Kartu yang memakai dialog berbasis state wajib meminta tes "fokus kembali ke pembuka".
8. **`toBeVisible()` tidak membuktikan elemen ada di layar.** Banner di luar viewport (dialog tergulir) tetap lolos `toBeVisible()`. Untuk umpan balik yang harus terlihat setelah aksi, pakai `toBeInViewport()`.
9. **Tes bisa mengunci nilai yang salah.** Tes PR S1-09 mengasersi "Soal 02 dari 4" yang bertentangan dengan rumus kartu. Tinjauan PR membandingkan nilai literal di tes dengan teks kartu, bukan hanya memastikan tesnya hijau.
10. **Screenshot ditinjau semuanya, bukan contoh.** Dua dari tiga temuan tampilan terakhir S1-09 hanya terlihat di screenshot yang tidak diperiksa agent (`dialog-galat`).

### Catatan untuk kartu berikutnya

- **S1-08 (Sel 10):** PRD §11.4 no. 12 juga melarang terbit bila ada soal yang melanggar aturan (tanpa kunci, tanpa pembahasan). Pastikan checklist terbit memeriksanya, bukan hanya jumlah soal.
- **Kartu impor CSV (setelah demo):** memakai `questionInput` S1-09 dan helper simpan soal di dalam transaksi (satu kunci kursus, banyak soal).
- **Daftar periksa tinjauan kartu** (ditawarkan 8 Nov, belum ditulis): kategori dari pelajaran 7 Nov dan 8 Nov, ditutup tabel per butir ✓ / ✗ / tidak bisa diperiksa dari sandbox.

## Pembaruan 7 Nov 2026 — S1-03b dan S1-04 di-merge, keputusan video demo (baca setelah 8 Nov, lalu 6 Nov, 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian-bagian di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Yang di-merge hari ini

| PR | Isi |
|---|---|
| #113 | Revisi kartu S1-03b sebelum sesi: polyfill `Range.getClientRects` untuk tes jsdom, atribut kanvas lewat opsi `useEditor` (bukan `setOptions` di efek) |
| #114 | **S1-03b** — `RichTextEditor` (TipTap 3.32.0, 49 entri lockfile baru), toolbar, dialog tautan, menu tabel, panel 20b |
| #115 | Revisi kartu S1-04 sebelum sesi: lebar bingkai editor = kolom baca peserta, E2E API memeriksa path + pesan, tes integrasi PGlite |
| #116 | **S1-04** — `ContentDocForm`, `PATCH …/lessons/{lessonId}`, `PUT …/description`, halaman editor materi & deskripsi, `readJsonBody` 1 MiB |

`main` sekarang `5e13a0f`. Gate audit tetap 0 excused / 0 blocking / 23.

### Keputusan pemilik 7 Nov — video

Rinciannya di `docs/decisions/video-sumber.md` (masuk PRD v1.6 sebagai Q46):

1. **Demo 20 Nov memakai YouTube** (unlisted, IFrame API lewat `youtube-nocookie.com`), video contoh saja, dipasang lewat skrip.
2. **Pemutar memakai kontrol 29a sejak demo**, di atas antarmuka `PlayerEngine`: mesin YouTube untuk demo, mesin `<video>` R2 menyusul di S1-05. Tampilan tidak berubah saat pindah sumber.
3. **Produksi tetap R2.** Urutan setelah demo: H-04 → A-17 → S1-05 → **C-10** (migrasi YouTube → R2). C-10 wajib selesai sebelum peserta penelitian atau publik memakai BINZI.
4. Jalur cadangan `public/` (3 Nov) tidak dipakai. Batas pembayaran Cloudflare Kam 12 Nov tidak lagi memblokir demo, tetapi tetap memblokir S1-05.
5. **Tugas tim konten mulai sekarang:** akun YouTube milik proyek (Brand Account), satu video contoh *unlisted*, dan **berkas master** setiap video (MP4 H.264 720p, ≤ 5 menit, ≤ 60 MB) di drive bersama dengan nama = slug materi. Berkas master inilah yang diunggah ke R2 saat C-10.
6. Gladi resik dan hari demo: pastikan video demo terputar tanpa iklan YouTube (kontrol 29a bisa menghalangi tombol iklan).

### Jadwal demo setelah hari ini

| Hari | Kartu |
|---|---|
| Min 8 | Editor quiz CMS: daftar soal (22a) + form satu soal (22b) — kartu ditulis di chat, ditinjau terhadap `5e13a0f` |
| Sen 9 | Impor soal CSV (22c) |
| Sel 10 | S1-08 kirim & terbitkan (versi demo) |
| Rab 11 | Peserta: daftar kursus terbit + ikut kursus |
| Kam 12 | Peserta: halaman materi + progres, termasuk `POST /api/progress/video` (rencana video bagian 2) |
| Jum 13 | Peserta: player video — kontrol 29a + mesin YouTube + migrasi kolom sumber video (rencana video bagian 1, 3, 4, 5). Perkiraan 1,5–2 hari: **memakai cadangan Sel 17**. Garis potong: kontrol bawaan YouTube |
| Sab 14 – Min 15 | Peserta: mengerjakan quiz |
| Sen 16 | Peserta: hasil & nilai |
| Sel 17 | (dipakai player video) |
| Rab 18 – Kam 19 | Production, akun demo, data contoh, gladi resik |

### Pelajaran 7 Nov (dipakai di kartu dan tinjauan berikutnya)

1. **Tinjauan kartu menjalankan kode, bukan hanya membaca.** Dua cacat kartu S1-03b ketemu karena TipTap dijalankan di jsdom sebelum sesi (`getClientRects` tidak ada di jsdom; `aria-invalid` lewat `setOptions` di efek hilang saat re-render).
2. **Claude kini bisa menguji tampilan di Chromium sandbox.** Chromium 153 headless (`@sparticuz/chromium` + `playwright-core` dari repo) dan `next dev` dengan env dummy e2e. Bisa: `/dev/ui` dan halaman uji sementara yang meniru tata letak CMS. Belum bisa: halaman yang butuh login/DB, font Lato (diganti font cadangan), YouTube, Safari, dan dialog `beforeunload`. Temuan hari ini lewat cara ini: "Tabel ▾" turun baris, seluruh kanvas menggulir ke samping (S1-03b), dan bar kepala ganda (S1-04).
3. **Mutasi hanya di atas commit.** `git restore` saat mengembalikan mutasi menghapus perbaikan yang belum di-commit **tiga kali** hari ini (dua di S1-03b, satu di S1-04). Hasil akhirnya diperiksa ulang dan lengkap, tetapi aturan kartu harus ditegakkan: commit dulu, `git status` bersih, baru mutasi.
4. **Tes harus memanggil kode produksi.** Tes `unsetMark("link")` menyalin rantai perintahnya sendiri; menghapusnya dari `insertOrSetLink` tidak membuat apa pun merah.
5. **jsdom tidak memindahkan fokus saat `fireEvent.click`.** Tes "fokus tetap di isian" lulus semu; fokuskan tombolnya dulu seperti browser.
6. **Tombol `loading` memasang `disabled` native**, jadi tes klik ganda tidak menguji penjaga `inFlight`; picu simpan kedua lewat jalur lain (Ctrl+S, submit formulir).
7. **Kartu harus memperhitungkan elemen tata letak yang sudah ada.** Kartu S1-04 meminta bar kepala 21i tanpa melihat `CmsTopbar`; hasilnya dua bar bertumpuk. Kartu juga meminta `overflow-x` di kanvas (S1-03b), yang ternyata menggulir seluruh dokumen.
8. **Saat tinjau kartu: cari tes yang mengasersi perilaku lama** (`"Segera hadir."`) dan tabel cakupan RBAC (`e2e/rbac.spec.ts` meminta baris untuk setiap `page.tsx` CMS baru).
9. **Satuan `ch` dihitung dari ukuran huruf elemennya sendiri.** Pembungkus editor memakai `max-w-[calc(var(--width-measure)+42px)] text-[17px]` agar kolom teks editor sama dengan `RichContent`.
10. **Perbandingan lockfile menyebut field yang diabaikan.** Klaim "0 entri lama berubah" di S1-03b benar untuk version/resolved/integrity; 3 entri kehilangan `devOptional` karena peer `@types/react` dari `@tiptap/react`.
11. **Screenshot e2e lokal saja** (konvensi A-19b, `E2E_SCREENSHOT_DIR`); CI mengunggah artefak hanya saat gagal. Kartu tidak lagi menulis "artefak CI".

### Antrean setelah demo (dari tinjauan hari ini)

- Penanda gulir untuk tabel lebar (bayangan tepi atau scrollbar tipis) di `RichContent` dan editor. Sampai itu ada: **tabel materi demo maksimal 4 kolom**.
- Tempelan `<h1>`/`<h5>` dari Google Docs menjadi paragraf → petakan ke H2/H4.
- 401 (sesi berakhir) tampil sebagai "koneksi terputus" di `ContentDocForm`.
- Navigasi sidebar CMS tidak dijaga penjaga perubahan.
- Komentar kecil yang keliru: `lesson/serializer.ts` menyebut kolom isi "nullable" (skema `NOT NULL`); dua komentar CSS menyebut `.tableWrapper` berasal dari `renderWrapper` (sebenarnya dari node view `TableView`).

## Pembaruan 6 Nov 2026 — S1-03a dan C-04 di-merge, kartu S1-03b + S1-04 + C-09 masuk (lalu 4 Nov malam, 4 Nov, dan 3 Nov)

Bagian "Pembaruan 4 Nov malam", "Pembaruan 4 Nov", dan "Pembaruan 3 Nov" di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Keputusan pemilik, 5 Nov (tinjauan kartu S1-03b dan S1-04)
1. **S1-03b:**
   - panel 20b inline seperti desain, bukan dialog modal;
   - semua copy usulan kartu disetujui (tiga varian 20b, dialog tautan, menu tabel, nama tombol toolbar);
   - semua `colwidth` hasil tempel dijadikan `null`, bukan hanya yang tidak sah;
   - bagian 7 (20b) tetap di kartu. Baru dipisah menjadi S1-03c (paling akhir Sel 17) bila pemilik memintanya saat sesi.
2. **S1-04:**
   - tanpa cek versi untuk demo (simpan terakhir yang menang);
   - deskripsi kursus di halaman sendiri (`/cms/kursus/{id}/deskripsi`), bukan dialog;
   - Ctrl+S / ⌘S menyimpan;
   - semua copy bertanda *(usulan)* dan daftar "Bukan lingkup tugas ini" disetujui.

### Posisi 6 Nov
- **PR #110 (S1-03a) di-merge 5 Nov → `main` `2e9a44f`.** Kartu S1-03b dan S1-04 ditulis di Claude chat dan ditinjau terhadap commit ini.
- **PR #111 (C-04) di-merge (squash) 6 Nov → `main` `d3eab7f`.** Satu commit, tiga berkas:
  - shadcn 4.22.1 + body-parser 2.4.0, lockfile tepat 14 entri. Versi, `integrity`, dan `resolved` identik per entri dengan simulasi Claude chat pagi itu. Semua versi baru rilis ≤ 22 Okt UTC; yang terbaru baseline-browser-mapping 2.11.31.
  - `.github/audit-exceptions.json` = `[]`. Tidak ada pengecualian aktif, dan tebing gate Sen 9 Nov hilang.
  - `shadcn/dist/tailwind.css` identik (sha256 `4c371f7a…db2f0fae`).
  - Rencana agent disetujui dengan teks tempel 11 butir: lima butir tinjauan C-02/C-03, ditambah `npm ci` sebelum snapshot, entri lockfile di luar daftar → berhenti (bukan "dijelaskan di PR"), `resolved` ikut dibandingkan, folder screenshot baru, dan env build CI ditulis persis.
  - Verifikasi agent: `npm run check` 770 tes, e2e 129 passed / 14 skipped, CI `ci` + `e2e` hijau.
  - Screenshot: 96 berkas C-04 dibandingkan dengan 96 berkas run `main` di mesin pemilik pada hari yang sama. 55 identik per byte, termasuk `/`, `/masuk`, `/belajar`, dan `/cms` di semua lebar. 41 berbeda, semuanya teks data acak e2e (email akun uji, judul dan slug bertoken) beserta ikutannya (badge bergeser, baris terbungkus berbeda), ditambah derau rasterisasi ≤ 8/255 di sudut membulat.
  - Pasca-merge di mesin pemilik: `npm ci` + gate → 0 excused / 0 blocking / OK / 23.
- **Gate audit `main`:** 0 excused / 0 blocking / 23 info-low-moderate (2 low, 21 moderate). Baseline `main` 6 Nov pagi sebelum C-04 ternyata 5 / 0 / **22**, padahal teks tempel 3 Nov menulis 31.
- **Simulasi dependensi S1-03b diulang di atas `d3eab7f`:** 49 entri baru, 0 entri lama berubah, entri terbaru `linkifyjs` 4.4.0 (23 Okt 01.40 UTC), `@tiptap/core` satu versi 3.32.0, gate 0 / 0 / 23. Bagian 1 kartu S1-03b berlaku apa adanya.
- **Kartu S1-03b, S1-04, dan C-09 masuk lewat PR docs bersama pembaruan ini.**
  - S1-03b: catatan tinjauan diperbarui ke `d3eab7f`, dan kalimat "formulir react-hook-form" di bagian 3 diluruskan (S1-04 memakai formulir satu isian tanpa react-hook-form).
  - S1-04: catatan tinjauan dan angka gate diperbarui ke `d3eab7f`.
  - C-09: draf 3 Nov, ditinjau ulang di atas `d3eab7f`. `npm audit --omit=dev` tetap 16 → 7; audit penuh kini 23, bukan 32 (angka M1 disesuaikan). Jadwal: setelah demo, kecuali advisory memblokir PR.
- **Lokasi repo di mesin pemilik:** `~/Project/React/binzi-new`.

### Untuk kartu berikutnya
- **S1-03b (Sab 7):** mulai dari `main` terbaru (setelah PR docs ini). Gate harapan 0 / 0 / 23 di awal sesi, setelah pemasangan, dan sebelum PR. Rencana agent ditinjau di Claude chat. Butir tinjauan C-04 yang dibawa ke teks persetujuannya:
  - lockfile dibandingkan per entri termasuk `resolved`;
  - entri di luar harapan → berhenti, bukan dijelaskan di PR;
  - `npm ls` setelah `npm ci`;
  - `npm run e2e:db` sebelum e2e.
- **S1-04 (Sab 7, setelah S1-03b merge):** tinjau kartu sekali lagi terhadap props `RichTextEditor` yang benar-benar di-merge.
- **Editor quiz (Min 8):** kartu belum ditulis; ditulis di Claude chat selagi S1-03b dan S1-04 berjalan. Bahan yang sudah ada:
  - setiap materi punya quiz `LESSON` kosong (4 Nov malam);
  - pintu masuk "Sunting Final Quiz" dan quiz per materi belum dirender (4 Nov);
  - tautan "Sunting quiz" dari halaman editor materi masuk kartu ini (S1-04, "Bukan lingkup").
- **C-09:** setelah demo, kecuali advisory memblokir PR. Tinjau ulang terhadap `main` sebelum sesi.

### Pekerjaan kecil (kamu)
- [ ] **Peringatan `install-scripts` npm** (muncul saat `npm ci` pasca-C-04 di mesin pemilik): lima paket punya skrip instal yang belum tercakup `allowScripts` — esbuild 0.18.20, 0.25.12, dan 0.28.2, fsevents 2.3.3, unrs-resolver 1.12.2. Bukan dari C-04: kelimanya tidak termasuk 14 entri yang berubah. Sekarang baru peringatan. Bila npm mulai memblokir skrip yang belum disetujui, esbuild (dipakai tsx dan Vite) bisa terdampak. Tangani di C-09 atau kartu toolchain, tidak sebelum demo.
- [ ] Folder `~/binzi-c04-screenshots` dan `~/binzi-main-screenshots` boleh dihapus; verifikasi C-04 sudah selesai.
- Tetap berlaku dari 3–4 Nov: metode pembayaran Cloudflare (≤ Kam 12), K-01 dan K-02 bersama ahli gizi, `quiz.min_questions` di binzi-dev, dan jalur data demo ke binzi-dev (≤ Sen 16).

### Pelajaran 6 Nov
- **Angka gate di bawah high bergeser tanpa commit.** Baseline `main` turun dari 31 (3 Nov) ke 22 (6 Nov pagi). Teks tempel berangka dari hari sebelumnya dijalankan ulang terhadap `main` di hari sesi, lalu angkanya diganti sebelum ditempel (lanjutan (eeee)).
- **Simulasi di hari sesi menjadi pembanding PR dependensi.** Clone repo publik + `npm install --package-lock-only` di sandbox Claude chat memberi lockfile yang dicocokkan per entri dengan PR (C-04: 0 beda versi, `integrity`, dan `resolved`). npm 10 di sandbox membuang field `libc` di 26 paket biner, dan flag `dev` bisa berbeda dari npm 11. Saat membandingkan, kedua field itu diabaikan (lanjutan (nnn)).
- **Rencana agent yang "tidak ada yang ambigu" tetap ditinjau.** Rencana C-04 menjalankan gate sekali saja, menaruh `npm ls` langsung setelah `npm install`, tidak menyebut `e2e:db` maupun staging per nama berkas, dan berniat "menjelaskan di PR" entri lockfile yang tidak terduga. Semuanya tertangkap sebelum kode ditulis (lanjutan (s)).
- **Baseline screenshot kartu dependensi diambil dari `main`, di mesin dan hari yang sama.** Set A-19b (24 Okt) sudah tidak cocok sebagai pembanding: C-07, C-08, dan S1 mengubah tampilan secara sah, dan perbedaan itu akan menutupi pergeseran dari browserslist. Urutannya:
  1. `cmp` per byte;
  2. hanya untuk berkas yang berbeda: hitung beda piksel, pisahkan derau ≤ 8/255 dari yang substantif;
  3. potong setiap pita substantif dan lihat berdampingan.

  E2E memakai data acak (`uniqueEmail`, `randomToken`), jadi screenshot yang memuat email atau judul tes selalu berbeda (41/96 di C-04). Kalau target build bergeser, efeknya akan terlihat juga di halaman tanpa data acak.
- **Dugaan diberi label dugaan sampai diukur.** Claude chat menduga beda `tamu-daftar-w768` berasal dari widget Turnstile. Pengukuran membantahnya: 11 piksel dengan selisih 1/255 di sudut isian, dan slot Turnstile putih polos di kedua run.
- **`#n` di deskripsi PR menjadi tautan** ke PR atau issue bernomor sama, dan menambah jejak "mentioned this" di sana. Nomor baris tabel ditulis "baris n".
- **Blok perintah yang diawali `cd ~` meninggalkan terminal di folder home**, sehingga blok berikutnya gagal dengan "not a git repository". Blok dari Claude chat yang berjalan di repo diawali `cd ~/Project/React/binzi-new` (lanjutan (rrrr)).
- **Klaim waktu dari agent dicek.** Pesan akhir agent C-04 menyebut gate merah "Senin 09.00 WIB". Yang benar 07.00 WIB, karena gate memakai tanggal UTC runner.

## Pembaruan 4 Nov 2026 (malam) — S1-02 di-merge, S1-03 dipecah (baca ini dulu, lalu 4 Nov dan 3 Nov)

Bagian "Pembaruan 4 Nov" dan "Pembaruan 3 Nov" di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Keputusan pemilik, 4 Nov malam
1. **S1-03 dipecah menurut kebutuhan dependensi.** S1-03a (validator dokumen + renderer, tanpa dependensi baru) dikerjakan Kamis. S1-03b (editor TipTap) dikerjakan setelah C-04 merge. Alasan: C-04 (Jumat) dan TipTap sama-sama mengubah `package-lock.json`; dengan pemisahan ini lockfile hanya disentuh sekali, di atas `main` pasca-C-04.
2. **Tabel masuk lingkup demo.** Validator + renderer tabel di S1-03a; tombol dan perintah tabel (sisip, tambah/hapus baris & kolom, hapus tabel) di S1-03b.
3. **Toolbar editor untuk demo (S1-03b):** B, I, H2, list poin, list bernomor, tautan, tabel. Ekstensi underline, H3–H4, blockquote, dan horizontalRule tetap menyala tanpa tombol (konten tempelan dan pintasan tetap jalan; validator S1-03a menerimanya).
4. **Menu "/" (21i) ditunda.** Placeholder editor menjadi "Mulai menulis…". Menu "/" butuh `@tiptap/suggestion`, yang tidak ada di simulasi dependensi.
5. **Dialog 20b ikut demo:** muncul saat menempel tautan video atau HTML berisi `iframe`/`video`/`embed`/`script`. Copy 20b ditulis untuk artikel, jadi kartu memuat copy versi materi (usulan, disetujui saat tinjau kartu); tombol "Buat materi kursus dari video ini" tidak dipakai di editor materi. Penanda merah untuk node terlarang di dokumen lama ditunda (server memvalidasi sejak penyimpanan pertama, jadi dokumen seperti itu tidak bisa ada). Bila S1-03b terlalu besar untuk Sabtu bersama S1-04, dialog 20b menjadi kartu kecil sendiri sebelum demo (paling akhir Sel 17).
6. **Renderer ditulis sendiri** (elemen React di atas daftar putih), tanpa `@tiptap/html` yang versi servernya butuh `happy-dom`. Daftar putih dimulai sempit (callout dan gambar menyusul; menambah node tidak merusak dokumen tersimpan). Tautan yang diterima: `https://`, `http://`, `mailto:`, path internal `/…`.
7. **Kartu S1-03b dan S1-04 ditulis bersamaan** pada Kamis (komponen editor dirancang dari kebutuhan S1-04), ditinjau pemilik Jumat, sesi Sabtu.

### Posisi 4 Nov malam
- **PR #108 (S1-02) di-merge (squash) → `main` `e7612b5`.** Isi akhir: 6 commit sesi, lalu perbaikan dari tiga putaran tinjauan Claude chat:
  - Tinjauan kode: judul blok kekurangan "{n} hal perlu dilengkapi" (sebelumnya "{n} syarat belum lengkap" bertentangan dengan "m / 6"); `SELECT … FOR UPDATE` diberi `{ of: courses }` (tanpa itu baris `users` pembuat ikut terkunci); mutasi 9–10 dilaporkan; pembungkus `form-resolver.ts` dihapus (diagnosis TS2307 tidak terulang di sandbox; TypeScript di repo 5.9.3, bukan 5.9.1 seperti klaim agent); kalimat kedua galat umum "Isian Anda masih ada di formulir ini." (juga di dialog "Kursus baru" S1-01).
  - Tinjauan screenshot: eyebrow dialog tambah materi tidak lagi menabrak tombol tutup (hanya judul kursus yang terpotong, " · Materi baru" utuh; asersi boundingBox di w360); ikon syarat belum terpenuhi jadi lingkaran kosong 20 px (21g); "Letakkan" memakai titik tebal 21h, bukan kotak yang mirip isian.
  - Fokus Simpan: e2e CI menangkap race (`requestAnimationFrame` di handler jalan sebelum React melepas `disabled`). Diperbaiki dengan efek pasca-commit yang hanya jalan bila jalur respons memintanya (ref `pendingSaveFocus`); submit yang gagal validasi klien tidak lagi kehilangan fokus dari isian yang salah (mutasi 11).
  - Mutasi 11/11 merah. CI hijau di `cf8bad8`. Verifikasi manual pemilik (keyboard saja + `db:studio`) oke. Kelimabelas screenshot (5 state × w360/w768/w1280) dicek terhadap 21a/21g/21h.
- **Gate audit `main`:** 5 excused / 0 blocking / 31 info-low-moderate (S1-02 tanpa perubahan dependensi).
- **Kartu S1-03a** ditulis di Claude chat dan ditinjau ulang terhadap `e7612b5`; masuk lewat PR docs bersama pembaruan ini.
- **Simulasi dependensi S1-03b (4 Nov):** TipTap tepat **3.32.0** (rilis 13 Okt; 3.32.1 rilis 28 Okt baru lolos soak 11 Nov, 3.32.2 rilis 30 Okt → 13 Nov) untuk `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-table`, `@tiptap/extensions`, dengan `--before=2026-10-24` → 49 entri baru, nol entri lama berubah, entri terbaru `fast-equals` 5.4.5 (14 Okt), gate tidak berubah. Tanpa `@tiptap/extension-image` (gambar ikut S1-07). Ulangi di atas `main` pasca-C-04 sebelum kartu disahkan.
- **Fakta TipTap 3.32.0 yang dicek** (`getSchema()`/`toJSON()`): `link` selalu membawa `href`, `target`, `rel`, `class`, `title`; `orderedList` membawa `start`, `type`; sel tabel membawa `colspan`, `rowspan`, `colwidth`, dan `align` (baru di v3: `left`/`center`/`right`/`null`). `colwidth` diisi `parseInt` dari `<colgroup>`, jadi tabel tempelan dengan `<col width="auto">` menghasilkan `NaN`.
- **`rm .env.local.sebelum-c05` sudah dijalankan.**

### Untuk kartu berikutnya
- **S1-03a (Kam 5):** kartu terlampir. Bila belum selesai saat C-04 harus mulai (Jum 07.00 WIB): commit + push, akhiri sesi; C-04 dari `main`; setelah C-04 merge lanjutkan di branch S1-03a dengan `git merge origin/main && npm ci` (bukan rebase). Harapan gate setelah penggabungan itu: 0 excused / 0 blocking / 32.
- **S1-03b (kartu belum ditulis).** Yang sudah pasti, selain keputusan 4 Nov malam no. 2–5:
  - StarterKit heading level 2–4, `code`/`codeBlock`/`strike` mati; `TableKit.configure({ table: { resizable: false } })`; Placeholder dari `@tiptap/extensions`.
  - Ekstensi Link hanya menerima protokol yang sama dengan validator S1-03a (`protocols`/`isAllowedUri`).
  - Tes bolak-balik: keluaran `getJSON()` setiap fitur toolbar lolos `validateContentDoc`. Bila ada beda, tabel daftar putih S1-03a yang diperbarui per node, bukan validator yang dilonggarkan.
  - Perintah sisip tabel nonaktif saat kursor di dalam sel; `colwidth` tempelan yang tidak sah dinormalkan ke `null` sebelum disimpan.
- **S1-04:**
  - Editor materi wajib punya jalan kembali ke builder (placeholder S1-02 tidak punya).
  - Outline builder memuat isi TipTap semua materi hanya untuk menghitung `isContentEmpty`. Aman untuk demo; pikirkan saat isi materi panjang (hitung di SQL atau kolom turunan).
  - Batas ukuran body request untuk PATCH konten (validator S1-03a membatasi node dan teks, tetapi body tetap dibaca utuh lebih dulu).
- **S1-08 (Sel 10):** setelah `router.refresh()` pada 409, tombol Simpan hilang sehingga fokus jatuh ke `body`; dialog tambah materi menjawab 409 dengan "periksa koneksi". Keduanya baru bisa terjadi setelah S1-08 membuat status non-DRAFT tercapai — perbaiki di kartu itu.
- **Editor quiz (Min 8):** setiap materi baru sudah punya quiz `LESSON` kosong (10 menit / 70% / 1 kesempatan / `ALWAYS`), dibuat dalam transaksi yang sama dengan materinya.

### Ditunda — tambahan daftar 4 Nov
- **S1-02b:**
  - Baris materi terlalu sempit: di w360 kolom judul ±105 px, dan di lebar 1024–1100 (awal tata letak dua kolom) ±108 px. Lebar itu tidak termasuk lebar uji A-19b (360, 700, 768, 1280, 1440). Tata ulang baris di bawah ±1280 (mis. "Sunting" di bawah judul) dan tambah lebar uji ±1024.
  - Baris penanda patah di tengah segmen ("QUIZ / BELUM DIBUAT"), bahkan di w1280. Perbaiki SETELAH tata letak baris: `whitespace-nowrap` per segmen meluber di kolom 105 px.
  - Tombol Simpan jauh dari form di ponsel dan tablet (±1.000 px). Perlu bilah simpan menempel atau tombol kedua di akhir panel.
  - Dialog tambah materi tidak mereset isian dan galat saat ditutup lalu dibuka lagi.
- **S1-01b:**
  - Tes daftar kosong di `cms-kursus.spec.ts` bergantung pada urutan berkas — itulah alasan berkas baru dinamai `cms-materi-builder.spec.ts`. Buat tes itu mandiri.
  - `UUID_PATTERN` kini diekspor dari `modules/course/schema.ts`, tetapi kedua `page.tsx` (builder dan placeholder materi) masih menyimpan salinan sendiri.

### Pelajaran 4 Nov malam
- **Fokus setelah `loading`:** `requestAnimationFrame` di handler bisa jalan sebelum React melepas `disabled`, sehingga `focus()` tidak berefek. Pakai ref "permintaan fokus" yang dikonsumsi efek pasca-commit. React Hook Form juga menyalakan `isSubmitting` untuk submit yang gagal validasi klien, jadi banner atau `isSubmitting` saja bukan pemicu fokus yang aman.
- **`SELECT … FOR UPDATE` dengan JOIN tanpa `OF`** mengunci baris di semua tabel `FROM`. Selalu `.for("update", { of: tabel })` bila query punya join.
- **Klaim "bug alat" dari agent dicek ulang di sandbox sebelum diterima.** TS2307 `form-resolver` tidak terulang, dan versi TypeScript yang disebut agent pun salah.
- **PGlite sudah mem-parse jsonb, lalu mapping jsonb drizzle mem-parse lagi** — string `"10"` lolos sebagai angka 10. Setting dibaca sebagai `::text` dan di-parse sekali (temuan agent S1-02).
- **Screenshot halaman penuh menampilkan elemen fixed/sticky relatif ke viewport yang sedang tergulir:** sidebar berhenti di ±800 px, skip link muncul di tengah halaman, isi halaman tanpa scrim di bawah sheet dialog. Bukan bug.
- **Lebar uji perlu mencakup awal tata letak dua kolom (±1024)**, bukan hanya lebar perangkat umum — kolom paling sempit justru ada di sana.
- **Tinjau juga commit yang muncul setelah tinjauan terakhir**, walau CI hijau: `535f86c` (fokus via efek) benar arahnya tetapi pemicunya terlalu lebar.

## Pembaruan 4 Nov 2026 — tinjauan #106, kartu S1-02 (lalu 3 Nov)

Bagian "Pembaruan 3 Nov" di bawahnya tetap berlaku. Bagian ini mengubah atau menambahnya.

### Keputusan pemilik, 4 Nov
1. **S1-02 dipotong untuk demo.** Yang tetap: pengaturan kursus + simpan manual, tambah materi (selalu di akhir, dengan quiz LESSON kosong), penanda baris materi, syarat terbit `n / 6`, kunci DRAFT. Yang pindah ke **S1-02b** (setelah 20 Nov): urutkan ulang seret + keyboard (`@dnd-kit`), "Setelah materi…", hapus materi, hapus kursus, panel lipat tablet 21d, keterangan ponsel, kolom kuning daftar, tombol preview. Alasan: kartu penuh diperkirakan menggeser jadwal ±1 hari dan menghabiskan cadangan Sel 17.
2. **Syarat terbit 6 = "Semua materi lengkap (teks + quiz)":** minimal satu materi, dan setiap materi punya teks isi dan quiz ≥ `quiz.min_questions`. Menyimpang dari 21g ("Minimal 1"), karena dengan "Wajib berurutan" (CRS-08) satu quiz tanpa soal membuat materi berikutnya tidak pernah terbuka.
3. **Deskripsi kursus masuk S1-04**, memakai editor TipTap S1-03 yang sama. Tanpa itu kursus baru tidak pernah lolos syarat 4 dan tidak bisa dikirim Sel 10.
4. **Syarat sampul disembunyikan**, bukan dihitung belum terpenuhi, sampai S1-07 — penerapan keputusan 3 Nov di kartu S1-02.

### Posisi 4 Nov
- **PR #106 (S1-01):** tinjauan Claude chat 4 Nov atas 7 commit perbaikan (`cf552cf..2dbb46c`).
  - Kesembilan butir benar. Di sandbox: `tsc`, `eslint .`, `lint:hex` hijau, Vitest 560/560, lockfile 0 diff, tanpa atribusi AI. Klaim audit agent dicek ulang: 25 impor dari berkas non-client ke modul `"use client"`, semuanya komponen.
  - Mutasi: tanpa `setNavigating` → merah; cek slug sebelum judul → merah; tanpa transaksi → merah (quizzes 10 vs 9); tanpa span sr-only → merah. **Guard klik-ganda dilepas setelah 201 → tes tetap hijau**, karena `Button` `loading` memasang `disabled` native sehingga klik kedua tidak melakukan apa-apa. Versi tes dengan `fireEvent.submit(form)` merah ("called 2 times").
  - Kontrol segmen Level belum persis 21f (latar `surface-2`, garis `border-strong`, radius 10/8, padding 4, teks `text-nav`, grid sama lebar; tinggi 44 tetap).
  - Diminta satu commit perbaikan kecil (tes guard + kelas 21f) dan cek screenshot S1-01 di Claude chat (folder dikosongkan sebelum run final) sebelum merge.
  - Status CI tidak bisa dicek dari sandbox (API GitHub kena rate limit) — dicek pemilik.
  - **Commit `55072fd`** menerapkan kedua perbaikan, persis sesuai instruksi. Dicek di sandbox: `tsc`, `eslint` hijau, 33 tes komponen CMS hijau, mutasi guard pasca-201 kini merah ("called 2 times").
  - **Screenshot run final dicek** (81 berkas; satu berkas sisa 3 Nov, `cms-kursus-dialog-level-sebelum-*`, dikenali dari tanggal di zip):
    - Pil "Draf" tampil di builder (w360, w1280).
    - Kontrol Level cocok dengan 21f per piksel: bingkai `#fbfaf8`, garis `#dcd6ce`, padding 4 px, tinggi total 54 (pil 44), pil terpilih `#1a1614` + teks putih, pil lain `#3f3a35`. Teks galat `#b3261e`. Tiga pil satu baris di w360.
    - Screenshot `cms-kursus-dialog-normal` dan `…-level-sesudah-*` terekam di tengah animasi masuk dialog, sehingga tembus pandang — artefak `page.screenshot` tanpa `animations: "disabled"`, bukan bug (dialog yang sama di screenshot galat buram penuh). Diperbaiki di S1-02 bagian 8.
    - Di w1280, judul 80 karakter tanpa spasi (data uji A-19b) melebarkan tabel sampai kolom PESERTA dan AKSI tergeser keluar wadah. Dengan judul biasa semua kolom muat (screenshot galat). Diperbaiki di S1-02 bagian 8 (`wrap-anywhere`).
- **Kartu S1-02 direvisi** (tinjauan terhadap `2dbb46c`) dan **S1-02b** ditulis — masuk lewat PR docs yang sama dengan pembaruan ini.
- **`URUTAN-KERJA.md` disinkronkan** dengan jadwal demo.

### Untuk kartu berikutnya
- **S1-03** *(digantikan kartu S1-03a/S1-03b — lihat "Pembaruan 4 Nov malam")*: validator dokumen wajib menerima `EMPTY_DOC` (`{ type: "doc", content: [{ type: "paragraph" }] }`, isi materi baru dari S1-02) dan memperluas `isDocEmpty` (`src/lib/content-doc.ts`) untuk gambar dan tabel. Dependensi TipTap/ProseMirror kena soak 14 hari untuk setiap entri lockfile, termasuk transitif: pin eksak, `--before`, tanggal rilis per entri di PR, gate sebelum dan sesudah.
- **S1-04:** editor materi + **deskripsi kursus** (keputusan 4 Nov), simpan manual. Baris "Deskripsi" di panel S1-02 ("Belum diisi"/"Sudah diisi") menjadi pintu masuknya.
- **Kartu player video (Jum 13), jalur R2:** presigned GET butuh sebagian lapisan storage A-17 dan domain R2 di `media-src` CSP (sekarang `'self'`).
- **Komentar `password-field.tsx:110` basi** sejak `Input` menerima `ref` (S1-01). Spread `{...(ref ? { ref } : {})}` bisa diganti `ref` langsung di kartu berikutnya yang menyentuh berkas itu (C-08b).

### Yang ditunda sampai setelah demo — tempat catatannya
Daftar "Ditunda sampai setelah 20 Nov" di keputusan 3 Nov no. 5 tetap berlaku. Potongan kartu S1 dan temuan kecil tinjauan dicatat di sini, supaya tidak hilang:
- **S1-01 → kartu [S1-01b](tasks/sprint-1/S1-01b-daftar-kursus-lanjutan.md):** pola kartu 19e untuk daftar `/cms/kursus` di bawah 1024, kontrol "Urut ▾" 21e (sekarang teks tetap), nama aksesibel tombol "Ubah" di dialog 21f, fokus kembali ke tombol kirim setelah gagal, daftar kolom `CourseDetailRow` yang ditulis dua kali, dan tes rollback yang hitungan audit-nya tidak bermakna.
- **S1-02 → kartu [S1-02b](tasks/sprint-1/S1-02b-builder-kursus-lanjutan.md):** urutkan ulang, "Setelah materi…", hapus materi dan kursus, panel lipat tablet 21d, keterangan ponsel, kolom kuning dan "n kosong" di daftar, tombol preview, penjaga perubahan belum disimpan.
- **Masuk C-08b:** `Button` dengan `loading` memasang `disabled` native, sehingga fokus keyboard bisa terlepas di semua form auth saat request berjalan; kembalikan fokus setelah respons. Juga spread `ref` dan komentar basi di `password-field.tsx`.
- **Belum punya kartu:** "bobot 40% Nilai Akhir" di blok Final Quiz builder masih ditulis langsung di kode, padahal nilainya ada di `system_settings` `score.final_weight`. Kerjakan bersama kartu pertama yang membaca setting skor (hasil & nilai, Sen 16 Nov) atau setelah demo.
- **Pintu masuk editor quiz** ("Sunting Final Quiz" di builder 21a/21g, dan quiz per materi) tidak dirender S1-01 maupun S1-02. Kartu editor quiz (Min 8 Nov) wajib menambahkannya.

### Persiapan demo (tambahan)
- [ ] **binzi-dev punya `quiz.min_questions`:** `select value from system_settings where key = 'quiz.min_questions';` di SQL Editor → `10`. Tanpa baris ini builder galat 500 di Production (S1-02 fail-closed).
- [ ] **Jalur data demo ke binzi-dev belum ada.** `db:seed:demo` hanya menerima `binzi_local`/`binzi_e2e` (penjaga C-05), dan `db:seed:binzi-dev` belum ada. Putuskan cara mengisi data contoh + akun demo per peran paling lambat Sen 16 Nov (kartu atau langkah manual), bukan saat gladi resik Rab 18.
- [ ] **Kursus demo yang dikirim harus lolos syarat:** setiap quiz materi dan Final Quiz ≥ 10 soal. Kursus satu materi berarti minimal 20 soal — disiapkan lewat impor CSV sebelum demo, bukan diketik saat demo.

### Pelajaran 4 Nov
- **`Button` dengan `loading` memasang `disabled` native.** Tes klik tidak bisa membuktikan guard di handler; pakai `fireEvent.submit(form)`. Akibat lain: fokus keyboard bisa terlepas saat tombol nonaktif, jadi form mengembalikan fokus setelah respons (diterapkan di S1-02).
- **`waitFor` tidak cocok untuk asersi "tidak terjadi lagi"**: lulus di polling pertama. Pakai jeda tetap lalu asersi biasa.
- **`sr-only` (position absolute) di dalam wadah `overflow-*` tanpa leluhur ber-posisi** lolos dari klip dan melebarkan halaman. Suite A-19b (tanpa scroll horizontal) yang menangkapnya — bukti suite itu bekerja.
- **Tinjauan kartu membaca gambar desain, bukan hanya copy-nya.** "KOSONG" di 21a ternyata slot video kosong (kotak kiri baris tanpa video), bukan teks kosong seperti tafsiran kartu 24 Okt.
- **Bila desain dan PRD bertentangan soal aturan, PRD menang**, dan penyimpangan copy disebut di PR (syarat 6).
- **Perkiraan ukuran kartu diambil dari riwayat.** S1-01, yang lebih kecil dari S1-02 penuh, butuh satu sesi + satu putaran 9 temuan + satu commit perbaikan kecil (±1,5 hari kalender). Waktu tinjau pemilik tetap hambatan utama.

## Pembaruan 3 Nov 2026 — target demo 20 Nov (baca ini dulu)

### Target
**Jumat 20 Nov 2026: demo alur utuh dengan data contoh.** Ini bukan rilis ke peserta penelitian atau publik. Alurnya:
1. Ahli gizi membuat kursus di CMS, menambah materi teks dan satu video, lalu mengisi soal (editor satu per satu dan impor CSV).
2. Ahli gizi mengirim kursus untuk disetujui; admin menyetujui dan kursus terbit.
3. Peserta ikut kursus, belajar, mengerjakan quiz, lalu melihat nilai.

Dasar keputusan: seluruh MVP (S1–S6, 240 soal, 18 video) tidak mungkin selesai 20 Nov. PRD §13.4 memperkirakan sekitar 6+2 minggu untuk kode dan 10 minggu untuk konten.

### Keputusan pemilik, 3 Nov
1. **Video: minimal satu, dimasukkan manual** (bukan fitur unggah), supaya pengalaman memutar video bisa dicoba.
   - **Jalur 1 (utama): R2 sungguhan.** Syaratnya metode pembayaran Cloudflare beres paling lambat **Kamis 12 Nov**. Urutannya: H-04, lalu unggah manual lewat dashboard ke bucket privat, lalu player memutar lewat presigned GET 2 jam (PRD §10.3). Kode baca R2 ini dipakai lagi di S1-05.
   - **Jalur 2 (cadangan, bila R2 belum aktif Kamis 12):** video contoh yang boleh publik ditaruh di `public/` (CSP `media-src 'self'` tetap). Diganti R2 setelah demo. Jangan pakai materi asli ahli gizi, karena berkasnya masuk riwayat git publik.
   - Selain satu video itu: tanpa gambar dan sampul. Syarat "sampul kursus" di checklist terbit dimatikan sampai fitur gambar ada.
2. **Alur persetujuan disederhanakan** menjadi "Kirim → Setujui & terbitkan". "Minta revisi" (`NEEDS_REVISION`) baru setelah demo, jadi PRD v1.6 bisa menunggu.
3. **Soal quiz: editor satu per satu (22a/22b) dan impor CSV (22c).** Dua kartu, tapi aturan validasi soal dibangun sekali. Bila terlambat, impor CSV yang dipotong; editor manual yang tampil di demo.
4. **Kartu demo hanya memuat jalur utama dan galat penting.** State lain menyusul setelah 20 Nov: layar kosong sekunder, pola kartu 19e untuk tablet & ponsel, dan sejenisnya.
5. **Ditunda sampai setelah 20 Nov:** C-08b, C-09 (kecuali muncul advisory yang memblokir PR), sisa H-11, artikel, beranda, profil, media library, dan merapikan branch lama.
6. **Urutan potong bila terlambat:** halaman "Nilai Saya" lebih dulu (nilai cukup tampil di halaman hasil quiz), lalu impor CSV (demo memakai soal dari data contoh).
7. **Jalur konten tetap dimulai minggu ini** (K-01, K-02 bersama ahli gizi), karena rilis sungguhan tetap menunggu konten.

### Jadwal
Memakai setiap hari, termasuk Sabtu–Minggu. Kartu S1-03 dan seterusnya ditulis di Claude chat sambil agent mengerjakan kartu sebelumnya. Setiap kartu ditinjau terhadap `main` sebelum sesinya, dan rencana agent ditinjau di Claude chat sebelum disetujui.

| Tanggal | Pekerjaan |
|---|---|
| Sel 3 ✅ | Kartu S1-01 direvisi (#105), sesi S1-01 → PR #106 |
| Rab 4 ✅ | #106 merge · kartu S1-02 revisi (#107) · sesi S1-02 → PR #108 → merge (`e7612b5`) · kartu S1-03a ditulis |
| Kam 5 | PR docs (kartu S1-03a, URUTAN-KERJA, STATUS) → sesi **S1-03a** (validator + renderer + tabel, tanpa dependensi) · Claude chat menulis kartu S1-03b + S1-04 |
| Jum 6 | **C-04** (mulai ≥ 07.00 WIB, merge ≤ Min 8; tebing gate Sen 9 07.00 WIB) · S1-03a selesai · pemilik meninjau kartu S1-03b + S1-04 |
| Sab 7 | **S1-03b** editor TipTap (setelah C-04 merge) · **S1-04** editor materi + deskripsi (simpan manual) |
| Min 8 | Editor quiz CMS (22a daftar soal, 22b form satu soal) |
| Sen 9 | Impor soal CSV (22c) |
| Sel 10 | Kirim & terbitkan (S1-08 versi sederhana) |
| Rab 11 | Peserta: daftar kursus terbit + ikut kursus |
| Kam 12 | Peserta: halaman materi + progres · **batas keputusan R2** |
| Jum 13 | Peserta: player video (satu video manual) |
| Sab 14 – Min 15 | Peserta: mengerjakan quiz |
| Sen 16 | Peserta: hasil & nilai |
| Sel 17 | Cadangan |
| Rab 18 – Kam 19 | Production (migrasi binzi-dev, akun demo per peran, data contoh) + gladi resik |
| Jum 20 | Demo |

### Posisi 3 Nov malam
- **`main`:** `55eb06b` (#105, revisi kartu S1-01 terhadap `9fff118`).
- **S1-01 — PR #106 terbuka**, CI hijau, 8 mutasi lulus. Tinjauan Claude chat 3 Nov menemukan 4 hal wajib dan 5 kecil; agent sedang memperbaikinya di branch yang sama.
  - Wajib:
    1. Badge "Draf" di builder kosong: `STATUS_BADGE` diimpor server component dari modul `"use client"`.
    2. Cek judul mirip harus mendahului cek slug.
    3. Level harus berupa pil berdampingan sesuai 21f, dengan radio native sr-only.
    4. Tombol tidak boleh aktif lagi setelah 201.
  - Kecil:
    1. Tes rollback quiz/audit setelah 23505.
    2. `.returning()` dengan kolom eksplisit.
    3. Tipe DTO diimpor dari service.
    4. `<label>` untuk isian slug.
    5. Teks sr-only pada tautan "Buka".
  - **Sebelum merge, cek sendiri:** screenshot `cms-kursus-builder-kosong` menampilkan "Draf"; screenshot dialog menampilkan Level sebagai pil; CI hijau.
- **C-04: Jumat 6 Nov, mulai ≥ 07.00 WIB.**
  - Versi terbaru di lockfile adalah baseline-browser-mapping 2.11.31 (rilis 22 Okt 18.30 UTC), yang genap 14 hari Jumat 01.30 WIB. Kartu menyebut body-parser (Kamis 18.39 WIB), tapi tanggal Jumat tetap benar.
  - Gate di `main` per 3 Nov: 5 excused, 0 blocking, 31 info/low/moderate.
  - Simulasi C-04: lockfile berubah tepat 14 entri, persis seperti kartu; setelah pengecualian `[]` → 0 excused, 0 blocking, 32 info/low/moderate.
  - Jumat pagi sebelum sesi: `git pull --ff-only && node scripts/check-audit.mjs`. Bila hasilnya bukan 5/0, bawa ke Claude chat dulu.
- **Memori agent:** tujuh berkas auto-memory diarsipkan 3 Nov ke `~/binzi-memori-arsip-3nov`. Empat isinya ganda dengan `CLAUDE.md`, tiga sudah basi (satu bertentangan dengan aturan port 3100). Ringkasan sesi C-04 yang dibatalkan 3 Nov keliru soal branch aktif dan jam soak — klaim agent tentang keadaan repo dicek sendiri.
- **C-09 (penyederhanaan audit & Dependabot):** draf kartu ada di berkas terpisah `C-09-penyederhanaan-audit-dan-dependabot.md`, belum di repo.
  - Disimulasikan di atas `main` + simulasi C-04:
    - shadcn dipindah ke `devDependencies` (0 entri lockfile berubah versi);
    - gate memakai `--omit=dev` (temuan turun dari 16 ke 7, semuanya moderate);
    - Dependabot bulanan, satu grup per ekosistem, major di-ignore lewat `dependabot.yml`;
    - `autoMemoryEnabled: false`;
    - larangan baca ditambah untuk `.env.binzi-dev` dan `.env.local.*`;
    - skrip `prepare` dihapus dan klaim hook atribusi diluruskan.
  - Dua keputusan masih menunggu pemilik:
    - (a) rantai low/moderate tetap fail-closed (mengubah rencana 2 Nov);
    - (b) hook atribusi tidak dibuat, dokumen yang diluruskan.
  - Ditunda sampai setelah demo, kecuali muncul advisory yang memblokir PR.
- **Ignore Dependabot lewat komentar** (vitest 5.x, radix-ui 1.x, react-dom 19.x; PR #95, #97, #98) kemungkinan ikut menahan security update paket itu. Dibereskan dengan `@dependabot unignore *` di PR gabungan pertama setelah C-09. Sementara itu, gate tetap menangkap advisory high di radix-ui dan react-dom.

### Pekerjaan kecil (kamu)
- [x] `rm .env.local.sebelum-c05` di folder repo — sudah dijalankan 4 Nov.
- [ ] Metode pembayaran Cloudflare, paling lambat Kamis 12 Nov: https://dash.cloudflare.com/?to=/:account/billing (kartu kredit atau PayPal). Setelah itu aktifkan R2, lalu kerjakan H-04. Kartu H-04 ditinjau dulu di Claude chat untuk kebutuhan player.
- [ ] Hubungi ahli gizi untuk K-01 dan K-02.
- [x] Setelah C-04: masukkan draf kartu C-09 ke `docs/tasks/chore/` lewat PR docs. *(6 Nov, bersama STATUS 6 Nov)*
- [ ] Setelah demo: rapikan sekitar 40 branch lokal lama. Branch hasil squash-merge tidak bisa dihapus dengan `-d`, jadi cek dulu status PR-nya.

### Teks tempel untuk C-04 (Jumat, saat menyetujui rencana agent)
Sesuaikan angka di butir 4 bila baseline Jumat pagi berbeda.

```text
Rencana disetujui, dengan lima tambahan berikut (hasil tinjauan C-02/C-03, belum tertulis di kartu):

1. Prasyarat e2e: jalankan `npm run e2e:db` (Docker menyala) sebelum `npm run e2e`. Bila container gagal naik, berhenti dan laporkan.

2. `npm ls` dijalankan setelah `npm ci`, bukan setelah `npm install`/`npm update`, karena `npm ls` membaca node_modules, bukan lockfile. Lampirkan di PR output `npm ls zod`, `npm ls systeminformation`, dan `npm ls body-parser`. Harapan: tidak ada zod 3.x, systeminformation hanya 5.33.16, body-parser 2.4.0.

3. Tanggal rilis di PR: tabel semua entri lockfile yang berubah (paket, versi lama → baru, tanggal rilis UTC dari field `time` di `npm view`). Semuanya harus ≤ 22 Okt 2026 UTC. Yang terbaru seharusnya baseline-browser-mapping 2.11.31 (22 Okt 18.30 UTC).

4. Angka gate eksplisit di setiap tahap (`node scripts/check-audit.mjs`):
   - Di main sebelum mengubah apa pun: 5 excused, 0 blocking, OK, 31 info/low/moderate.
   - Setelah langkah 1, sebelum entri dihapus: 0 excused, 0 blocking, OK, plus catatan "exceptions not referenced".
   - Setelah langkah 2 (`[]`): 0 excused, 0 blocking, OK, tanpa catatan "not referenced", 32 info/low/moderate.
   Bila angka di tahap mana pun berbeda, atau muncul temuan blocking baru: berhenti dan tempel output lengkapnya, jangan diperbaiki sendiri. Jangan menambah pengecualian, jangan menjalankan `npm audit fix`, dan jangan mengikuti saran gate "update shadcn to 4.23.0" — shadcn tetap tepat 4.22.1 (lihat langkah 2 kartu).

5. Staging per nama berkas: `git add package.json package-lock.json .github/audit-exceptions.json`, tanpa `git add -A` atau `git add .`. Sebelum commit, `git status` hanya menunjukkan ketiga berkas itu.
```

### Pelajaran 3 Nov
- **Nilai yang diekspor dari modul `"use client"` tidak bisa dibaca server component.** Di server, ekspor itu menjadi client reference (fungsi), sehingga properti peta atau konstantanya bernilai `undefined`, tanpa error. Peta dan konstanta yang dipakai server dan klien harus tinggal di modul biasa, dan e2e harus memeriksa teks yang dihasilkannya.
- **Instruksi tinjauan yang menyebut detail implementasi juga harus menyebut tampilan desain yang dipertahankan.** Agent menjalankannya secara harfiah: "input radio native" menghasilkan radio bawaan browser, bukan pil 21f.
- **Galat isian dari server dicek mengikuti urutan isian di form.** Satu galat bisa menurunkan galat lain: slug otomatis berasal dari judul, jadi judul ganda harus dilaporkan sebagai galat judul.
- **drizzle-orm ≥ 0.44 membungkus error driver dalam `DrizzleQueryError`.** Kode Postgres ada di `.cause`, dan nama constraint berbeda antar-driver (`constraint_name` di postgres.js, `constraint` di PGlite). Tes `Promise.all` di PGlite tidak menjamin jalur 23505 ikut teruji.
- **Uji mutasi pada guard berlapis harus mematikan semua lapis.** Mematikan satu lapis saja memang tetap hijau, dan itu bukti pertahanan berlapis, bukan bukti tesnya bekerja.
- **Auto-memory Claude Code menumpuk aturan yang tidak ter-versi.** Aturan agent hanya di `CLAUDE.md` (dikunci lewat C-09).
- **Tiga hal tentang kecepatan:** hambatan utama adalah waktu pemilik meninjau setiap PR, bukan kecepatan agent. Sesi paralel tetap tidak disarankan. Kartu berikutnya ditulis di Claude chat selagi agent bekerja.

## Di mana semua keputusan tersimpan

| Hal | Lokasi |
|---|---|
| Spesifikasi produk & semua keputusan (Q1–Q45, OQ-01–OQ-15) | `docs/prd/PRD-v1.5.md` (indeks: `docs/prd/INDEX.md`; pecah ulang `sections/` dengan `scripts/split-prd.py`) |
| Desain final, token, komponen, daftar layar | `docs/design/handoff/`, `docs/design/screens/` |
| Aturan untuk AI agent (stack, Git, keamanan, vertical slice, tanpa atribusi AI, larangan membaca `.env`) | `CLAUDE.md` |
| Urutan kerja & kartu tugas | `docs/tasks/URUTAN-KERJA.md`, `docs/tasks/fase-0/`, `docs/tasks/konten/` |

**Repo adalah sumber kebenaran.** Jangan mengekstrak zip lama dari Claude ke root repo — salin hanya file yang disebut berubah (pernah terjadi: `CLAUDE.md` versi lama menimpa versi repo).

## Posisi saat ini (Fase 0)

- ✅ Tahap 1: H-01 (repo), H-02 (Supabase — project dev saja), H-09 (Sentry)
- ✅ Tahap 2: A-01 s/d A-04 merged
- ✅ Tahap 3: H-05 Turnstile, H-06 Google OAuth, H-08 Vercel (`https://binzi.vercel.app`), H-10 env & secret
  - ⏸️ H-04 R2 tertahan: belum ada metode pembayaran untuk Cloudflare (aktivasi R2 mewajibkannya). **Wajib selesai sebelum A-17** (→ S1-05…S1-07). Titik cek setelah S1-04 — item H-04 di "Pekerjaan kecil".
  - ⏸️ H-02 binzi-prod ditunda — dibuat menjelang rilis (region Singapore), bersamaan dengan keputusan OQ-12.
- Tahap 4:
  - ✅ A-05 komponen kendali + halaman /dev/ui
  - ✅ A-06 komponen overlay & umpan balik (PR #18)
  - ✅ A-07 skema Drizzle (22 tabel, 13 enum), migrasi awal & seed — diterapkan ke binzi-dev (PR #20)
  - ✅ Chore: gerbang audit CI dengan pengecualian braces GHSA-vfj7-8cjw-p6xm (PR #21)
  - ✅ A-08 pola modul (5 file), serializer per audiens, error domain → HTTP, batas impor ESLint (PR #23)
  - ✅ A-09 Better Auth inti: email/password, sesi 30 hari/8 jam, rate limit IP+email, Turnstile (PR #25)
  - ✅ A-10 email transaksional, verifikasi (magic link) & reset password (PR #27)
  - ✅ A-11 login Google & penautan akun, anti pra-pembajakan, anti open-redirect (PR #29)
  - ✅ A-12 RBAC & proteksi route: matriks rute tunggal, guard halaman & API, proxy cookie, `npm run user:role` (PR #36)
  - ✅ Chore: kunci ulang sharp 0.35.5, source-map-js 1.2.2, @modelcontextprotocol/sdk ≥ 1.31 (advisory 6–7 Okt 2026; tanpa pengecualian audit baru)
  - ✅ A-13 layar autentikasi: /masuk, /daftar, /daftar/verifikasi, /lupa-password, /reset-password + LoginModal 2c (PR #39). Di-merge tanpa verifikasi manual; verifikasi 9 Okt menemukan 7 temuan (1 blocker, 1 keamanan).
  - ✅ Fix temuan verifikasi A-13 (PR #40): crash /reset-password, tata letak /lupa-password & /reset-password, Turnstile di endpoint kirim email, tautan "Kembali ke Masuk", ikon jam di banner terkunci, pesan 429, plus perapian panel kedaluwarsa. Sisa langkah verifikasi → "Pekerjaan kecil yang masih terbuka".
  - ✅ Env Vercel diperbaiki (9 Okt): `NEXT_PUBLIC_APP_URL` & `MAIL_TRANSPORT` di Production + Preview, redeploy tanpa cache. /masuk, /daftar, /lupa-password tayang di `https://binzi.vercel.app` dengan Turnstile kunci asli.
  - ✅ Chore: next 16.3.8 (6 advisory high) — ikut di PR #39 sebagai pengecualian (lihat catatan keputusan).
  - ✅ Chore: callbackURL email verifikasi dari hook A-11 → `/daftar/verifikasi` lewat sumber tunggal `VERIFICATION_CALLBACK_PATH` (PR #41). Diverifikasi manual 10 Okt: tautan hook berisi `callbackURL=%2Fdaftar%2Fverifikasi`, token rusak → state "belum aktif" (`?error=INVALID_TOKEN`), tautan asli → "Akun aktif" sudah masuk, login Google berikutnya tertaut normal.
  - ✅ Chore: hapus anotasi ID dari teks UI — `(AUTH-07)` di /daftar/verifikasi, `(AUTH-06)` di /reset-password, `(A-15)` di placeholder /cms — plus aturan anotasi desain di `CLAUDE.md` (PR #42).
  - ✅ Verifikasi A-13 selesai (10 Okt): semua langkah sisa lolos di localhost, Production (`https://binzi.vercel.app`, Turnstile kunci asli, tautan reset di Vercel Logs mengarah ke domain Production, email tersamarkan), dan Preview (Turnstile uji, tombol Google tersembunyi). Satu temuan → PR #43.
  - ✅ Fix temuan verifikasi A-13 (PR #43): banner error/info tidak lagi hilang sendiri (timer `Banner` hanya untuk tone `success`); semua form auth mengosongkan banner di awal submit, dan /masuk mengembalikan tombol "Kirim ulang tautan" di setiap percobaan. Diverifikasi manual 10 Okt.
  - ✅ Tinjauan kartu A-14 (11 Okt): dipecah jadi **A-14a** (layout publik: header tamu, menu ponsel, footer) dan **A-14b** (header member, menu akun, bottom nav, layout `(learn)`, `/belajar` sementara). Keputusan desain dicatat di `docs/design/OPEN-ISSUES.md` (D-07 terbuka, D-08 & D-09 diputuskan). Langkah kerja dinomori ulang 1–31.
  - ✅ Chore: `cn()` mengenali token BINZI lewat `createCn` (`cn/config`) — radius, warna, `content`, `shadow-menu/dialog` — dengan tes paritas terhadap `tokens.css` (PR #44).
  - ✅ A-14a kerangka layout publik (PR #46): header tamu sticky (≥ 1024 / 640–1023 / < 640), menu ponsel di atas dialog A-06 dengan ✕ di posisi ☰, footer `ink-surface` menempel di bawah, `<main>` latar `surface`, anchor `#tanya-ahli-gizi`. `/` tetap statis (○).
  - ✅ Revisi kartu A-14b sebelum sesi (12 Okt, langsung ke `main`, `17d1d4b`): drawer akun = panel lebar penuh tepat di bawah header (versi lama salah menafsirkan "panel kiri" gambar 13d sebagai drawer dari kiri), ✕ di posisi avatar, penanda item aktif, header tamu selama sesi dimuat (placeholder dihapus), tinggi header dari konstanta A-14a, pelajaran (g) masuk kartu.
  - ✅ A-14b header member, menu akun, bottom nav, layout `(learn)`, `/belajar` sementara (PR #53, di-merge 15 Okt). Verifikasi manual menemukan dropdown di 640–1023 menempel di tepi kiri dan fokus hilang saat ditutup (dua `DropdownMenuTrigger` dalam satu menu Radix) → diperbaiki di PR yang sama (`8a10b61`: satu pemicu responsif + tes regresi). Selisih "9 vs 8 commit" ternyata rebase lokal ke `main` tanpa push (patch-identik, tidak ada yang hilang; lokal di-reset ke origin).
  - ✅ Chore: `POST_LOGIN_DEFAULT_PATH` → `/belajar` (PR #54, di-merge 16 Okt). Tombol "Daftar dengan Google" kini memakai konstanta (satu-satunya `"/"` literal yang lolos). 4 tes regresi di form masuk, form daftar, dan LoginModal — dibuktikan merah lewat uji mutasi (konstanta dan register-form dikembalikan ke `"/"`). Inventaris ulang seluruh `src/`: `"/"` literal tersisa hanya di Keluar (`use-sign-out.ts`, disengaja) dan tautan halaman 403.
  - ✅ Chore: lebar isi desktop (PR #55, di-merge 16 Okt). `PageContainer` baru di `src/components/shared/page-container.tsx` dipakai header tamu, header member, footer, dan `/belajar`. Diukur ulang di Claude chat (Chromium sandbox + piksel 12 screenshot agent): 360 → 16…344 · 768 → 28…740 · 1024 → 40…984 · 1280 → 40…1240 · 1440 → 120…1320; 360–1024 identik dengan sebelum chore. Uji mutasi: tes `page-container.test.tsx` merah bila kembali ke satu elemen atau bila `className` pindah ke elemen luar.
  - ✅ Revisi kartu A-15 + **PRD v1.4** (16 Okt, docs langsung ke `main`). Keputusan baru: Q41 (header per lebar & header ponsel member — D-08, D-09), Q42 (rute menu CMS — D-10: satu daftar per jenis, `/cms/konten` = antrean status, Materi disembunyikan, rute baru `/cms/quiz`), Q43 (Audit log hanya SUPER_ADMIN — D-11), Q44 (setelah login tanpa `?next=`: MEMBER → `/belajar`, staf → `/cms`). V-04 dirapikan ke `/api/cms/*`. `sections/` dipecah ulang lewat `scripts/split-prd.py` (terbukti menghasilkan ulang v1.3 byte demi byte). `SCREENS.md` bagian CMS, handoff README, `OPEN-ISSUES.md`, dan `CLAUDE.md` (rujukan v1.4 + aturan `PageContainer`) ikut diperbarui.
  - ✅ A-15 kerangka layout CMS (PR #56, di-merge 17 Okt): menu per peran dari satu konfigurasi (`cms-nav.ts`) yang disaring di server (`getVisibleCmsMenu`), baris RBAC `/cms/quiz`, sidebar ≥ 1024 · rel ikon + tooltip 640–1023 · bar + drawer < 640, topbar breadcrumb, menu akun (Lihat situs + Keluar), 11 halaman "Segera hadir" ber-guard. Rencana agent ditinjau di Claude chat sebelum disetujui (filter teruji, admin + `perlu-revisi`, batas segmen). Review PR menemukan ambang `md:` (768) di empat tempat dan baris ✕ drawer yang ikut tergulir → diperbaiki di PR yang sama (`cfca622`). Uji mutasi 4/4 merah.
  - ✅ Chore pendaratan staf Q44 (PR #57, di-merge 17 Okt): `POST_LOGIN_DEFAULT_PATH` → `/masuk/lanjut`, page server `requireUser()` → `landingPathForRole` (`rbac.ts`, fail-closed): MEMBER → `/belajar`, EDITOR+ → `/cms`; `?next=` sah tetap menang. Bukti `curl` per peran di PR, uji mutasi 3/3 merah. Tinjauan rencana memangkas lingkup: `requireUser()` yang sudah ada menggantikan fungsi baca sesi baru. PR pertama yang mematuhi aturan akun uji (tanpa sandi di PR).
  - ✅ Revisi kartu A-16 (17 Okt, docs langsung ke `main`): `src/proxy.ts` tidak disentuh, CSP dua header (`frame-ancestors`/`base-uri`/`object-src` ditegakkan, sisanya report-only), bukti `curl` + konsol per halaman, empat opsi untuk `docs/decisions/csp.md`.
  - ✅ Akun uji `@example.com` dihapus dari binzi-dev (17 Okt) — termasuk `a15.super` yang sandinya sempat tertulis di PR #56. Celah login Super admin di Production tertutup.
  - ✅ A-16 header keamanan & proposal CSP (PR #58, di-merge 17 Okt): 4 header §12.5 + CSP dua lapis di `next.config.ts` (`frame-ancestors`/`base-uri`/`object-src` ditegakkan, sisanya report-only), tes nilai header per lingkungan, `docs/decisions/csp.md`. Review menemukan klaim "Turnstile butuh `'unsafe-eval'`" bertentangan dengan dokumentasi Cloudflare → diuji: `eval` terblokir tanpa merusak widget & login. Opsi (d) diluruskan, varian (b+) ditambah dari data agent sendiri (nol pelanggaran `script-src-attr`). Uji mutasi 4/4 merah.
  - ✅ **Keputusan CSP (17 Okt): opsi (b+)** — PRD v1.5 (Q45, §12.5), `csp.md` berstatus diputuskan, kartu penerapan **A-16b** (langkah 25b).
  - ✅ A-16b penegakan CSP (PR #59, di-merge 17 Okt): satu `Content-Security-Policy` §12.5 v1.5 ditegakkan di semua rute, report-only dihapus, `'unsafe-eval'` hanya development, toolbar Vercel hanya bila `VERCEL_ENV=preview`. Tes 4 lingkungan; tinjauan rencana menutup celah tes `VERCEL_ENV` (Production Vercel membawa `VERCEL_ENV=production`, bukan kosong). Audit agent mengoreksi atribusi A-16: pelanggaran `eval` di halaman form berasal dari probe `allowsEval` zod, **bukan Turnstile**. Uji mutasi 6/6 merah. `curl` Production 17 Okt: satu CSP identik §12.5 (tanpa `vercel.live`, tanpa `unsafe-eval`), satu HSTS.
  - ✅ Verifikasi A-16b di Production (17 Okt, Chrome Incognito, Preserve log): login email + Turnstile kunci asli lolos untuk MEMBER (→ `/belajar`) dan EDITOR (→ `/cms`, sekaligus bukti Q44 di Production); widget selesai di `/masuk`, `/daftar`, `/lupa-password`. Di dokumen BINZI hanya probe zod yang diblokir (chunk `/_next/static`); semua pelanggaran lain berasal dari iframe Turnstile di bawah CSP Cloudflare sendiri (catatan "Header keamanan"). Login Google **tidak dapat diuji** — redirect URI client "BINZI Web (dev)" hanya localhost (H-06) → ditunda ke H-03. Akun `a16b.editor` dihapus; sisa `%@example.com` = 0.
  - ✅ Revisi kartu A-18 (18 Okt, docs langsung ke `main`), ditinjau terhadap kode `ea7adf9`: kontrak respons kedua endpoint (`{ data }`/`{ error }`, `Cache-Control: no-store`, 503 tanpa detail internal), `CRON_SECRET` fail-closed di endpoint (401 seragam; tetap opsional di `env.server.ts` karena `instrumentation.ts` memvalidasi env saat startup), perbandingan SHA-256 + `timingSafeEqual`, secret dicek sebelum DB disentuh, logika di `src/lib/` berimpor relatif agar bisa dites Vitest, lima uji mutasi wajib, bukti `curl` dengan secret sekali pakai lewat env proses, workflow tanpa action pihak ketiga dengan menit jadwal bukan `:00`. Uji `workflow_dispatch` dipindah ke setelah merge (workflow harus ada di branch default).
  - ✅ A-18 health check & cron keep-alive (PR #60, di-merge 18 Okt, `2a77861`): `GET /api/health` (publik) + `POST /api/cron/keep-alive` (`x-cron-secret`, fail-closed, secret dicek sebelum DB), logika di `src/lib/cron-auth.ts` & `src/lib/health.ts` (mengembalikan `Response` standar), `src/db/ping.ts`, workflow `Cron` (`'17 19 */3 * *'` + `workflow_dispatch`, `permissions: {}`). Tinjauan rencana mengganti baris `curl -fsS` dari kartu: `-f` hanya gagal di ≥ 400, jadi 308 (`APP_URL` berakhiran `/` → `//api/…`, atau `http://`) akan menjadi run hijau tanpa endpoint terpanggil → strip `/` + cek status persis 200 (kartu dikoreksi). Review PR, dua putaran perbaikan di PR yang sama: tes header salah yang **panjangnya sama** (mutasi "bandingkan panjang saja" lolos semua tes), klaim mutasi (1) agent diluruskan, timeout `ping.test.ts` (PGlite 4,2–4,4 s sendirian, > 5 s di bawah beban paralel). Uji mutasi 6/6 merah; 61 berkas / 428 tes.
  - ✅ Verifikasi A-18 di Production (18 Okt): `CRON_SECRET` diganti nilai hex baru di GitHub Secrets + Vercel Production (Preview sengaja kosong), `APP_URL` ditambahkan, redeploy tanpa build cache. `/api/health` → 200, `cache-control: no-store`, header §12.5 lengkap; keep-alive tanpa header → 401 `UNAUTHORIZED`; Vercel Logs: 401 itu tanpa pesan "CRON_SECRET is not set" (secret terbaca — ikon ⚠ di Logs hanya menandai status 4xx, pesan `console.*` tampil di kolom Messages); Actions → **Cron #1** (manual) → `HTTP 200`. Run terjadwal pertama → item teratas "Pekerjaan kecil".
  - ✅ Revisi kartu A-19 (19 Okt, docs langsung ke `main`), ditinjau terhadap kode `e642da2`: kartu **dipecah** jadi **A-19** (harness + alur) dan **A-19b** (tata letak & aksesibilitas, langkah 28b). A-19: Postgres E2E di Docker (`binzi_e2e`) dengan penjaga fail-closed (host lokal **dan** nama DB) di depan koneksi pertama, satu objek env produksi lengkap untuk build + `next start` di port 3100 (`reuseExistingServer: false`, kunci uji Turnstile, Google dummy, `VERCEL_ENV` kosong = CSP Production), tautan email dari baris `[mail:log]`, akun berperan lewat endpoint daftar + `setUserRole`, sandi acak saat runtime, penangkap pelanggaran CSP (hanya probe zod dikecualikan), tabel RBAC eksplisit 11 halaman `/cms` + path tak terdaftar × 5 peran, job CI `e2e` terpisah tanpa `secrets.*`, `retries: 0`, sembilan uji mutasi. A-19b: lebar 360/700/768/1280 (+1440), isi header per lebar, menu & drawer, target sentuh, keyboard, axe (`serious`/`critical` memblokir). Temuan tinjauan → "Pekerjaan kecil" (sitekey uji Turnstile, halaman 403) dan pelajaran (pp)–(ss).
  - ✅ A-19 harness E2E Playwright + alur auth/RBAC (PR #66, di-merge 20 Okt, `340d909`): Postgres `binzi_e2e` di Docker (`npm run e2e:db`, image `postgres:17.6` = versi binzi-dev) dengan penjaga fail-closed, build produksi + `next start` di port 3100 di bawah CSP §12.5, 45 tes (`signin-landing`, `email-flows`, `lockout`, `rbac`, `smoke`, `db-guard`), job CI `e2e` terpisah tanpa secret. Dua putaran review, semua diperbaiki di PR yang sama (commit terakhir `54e3709`): asersi positif "Akun Anda belum aktif.", kode `MISSING_RESPONSE` di empat endpoint Turnstile, `drop schema if exists`, klaim isolasi env diluruskan (pelajaran (uu)), pembaca mail-log jujur + `verifyJwtEmail`, nol sandi literal, penjelasan `/cms/tidak-ada`, penangkap CSP hanya dokumen utama. Uji mutasi 12 merah (9 kartu + 3 review); M4 asli tertutup cek origin `schema.ts:70` → M4b merah (pelajaran (yy)). Verifikasi pemilik 20 Okt: `npm run e2e` lokal di branch PR → 45 passed; binzi-dev `%@example.com` = 0 (harness tidak menyentuh binzi-dev).
  - ✅ Uji mutasi M7 oleh pemilik (19–20 Okt; branch `uji/a19-mutasi-csp` dari branch PR, PR draft #67 — ditutup, branch dihapus): `https://challenges.cloudflare.com` dihapus dari `scriptSrc` di `next.config.ts`. Run CI `39284158698` sempat antre karena insiden GitHub Actions 19 Okt, lalu `ci` merah (4 tes `security-headers.test.ts`) dan `e2e` merah dengan **16 gagal / 29 lolos**: tes header smoke + 15 tes peramban (10 `signin-landing`, `lockout` UI, 4 `email-flows`), hampir semuanya timeout `toBeEnabled` ±11 detik (skrip Turnstile diblokir → tombol tak pernah aktif). `email-flows.spec.ts:68` gagal dalam 658 ms di teardown penangkap CSP (`/daftar/verifikasi?error=` memuat widget kirim ulang) — bukti penangkap bekerja terpisah dari timeout tombol. Tes tanpa widget Turnstile tetap hijau. Kesimpulan: tes peramban berjalan di bawah CSP sungguhan.
  - ✅ Aturan branch `main` (20 Okt): ternyata `main` **tidak pernah diproteksi** — `gh api repos/adiynsyah/binzi/branches/main/protection` → 404 "Branch not protected", `…/rules/branches/main` → `[]` (tanpa Ruleset). Itu sebabnya Squash and merge aktif walau CI merah sejak PR #36. Dibuat aturan klasik: wajib PR ("Require approvals" mati — pemilik tidak bisa menyetujui PR sendiri), required check `ci` + `e2e`, "up to date" mati, bypass dimatikan. Dicek lewat API: `checks: ["ci","e2e"]`, `admins: true`, `approvals: 0`. Akibatnya docs tidak lagi didorong langsung ke `main` (lihat "Cara kerja").
  - ✅ Chore audit (PR #70, di-merge 24 Okt, `fd24728`): `check-audit` merah di `main` sejak 23 Okt — next 16.3.8 (GHSA-2464 & GHSA-673q critical, GHSA-p3m5 high) dan vite 8.3.1 (high), lalu advisory baru zod, undici (1 high + 2 moderate), dan body-parser. Semua PR terblokir, termasuk docs. vite naik ke 8.3.4 (rilis 8 Okt) lewat `overrides`; tambalan lain belum 14 hari → pengecualian berjendela soak. Gate diubah: `soakUntil` opsional — dengan `soakUntil`, fix non-breaking hanya dicatat dan berlaku `soakUntil ≤ expires ≤ soakUntil + 7` serta `soakUntil ≤ hari ini + 14`; tanpa `soakUntil`, aturan PR #21 tetap (fix non-breaking menggagalkan gate). Entri braces dihapus (tidak lagi dilaporkan). Tiga putaran review di Claude chat: lockfile versi pertama melanggar soak (rolldown 1.2.15 + 15 binding native berumur 3 hari, `@oxc-project/types`, postcss) → diregenerasi dengan `--before=2026-10-10`; entri zod akan memerahkan gate 29 Okt sebelum ada tambalan yang boleh dipakai (salinan zod 3.25.76 bersarang di shadcn, fix = shadcn ≥ 4.22.0); `soakUntil` sempat wajib untuk semua entri. Bukti run (a)–(e) di PR. Jadwal upgrade & tebing → item teratas "Pekerjaan kecil".
  - ✅ A-19b E2E tata letak & aksesibilitas (PR #69, di-merge 24 Okt, `2283dc5`): project w360/w700/w768/w1280/w1440 dari satu tabel `e2e/layout/widths.ts`, tanpa scroll horizontal (termasuk nama 40 karakter tanpa spasi), isi header & menu/drawer per ambang, target sentuh ≥ 44 di w360, urutan Tab `/masuk` per perhentian, skip link `/` & `/belajar`, drawer 360×640, axe (`serious`/`critical` memblokir; temuan kontras yang sudah diketahui di `KNOWN_CONTRAST_FINDINGS` + penjaga entri basi), 63 screenshot (termasuk 6 state menu terbuka). 112 lulus / 10 skip; job CI `e2e` 2m52s → ±4m35s. Dependensi baru `@axe-core/playwright` 4.13.0 (rilis 11 Agt). Dua putaran review di Claude chat: urutan Tab eksplisit per lebar (keputusan pemilik), skip link `toBeInViewport`, premis luapan drawer + `scrollTop > 0` + `ratio: 1`, menu akun CMS & dropdown member terbuka diukur + difoto di w700/w768/w1280, target sentuh toggle sandi `/daftar` & baris Cari drawer, asersi bersyarat "Lupa password?" dihapus. Di-rebase ke `main` setelah PR #70 (tanpa konflik). Temuan → "Pekerjaan kecil".
  - ✅ Verifikasi pemilik A-19b (24 Okt, setelah merge): run penuh lokal di `main` → 111 lolos / 10 skip / 1 gagal ([w360] "MEMBER: bentuk & perilaku menu akun" — tidak bisa direproduksi: 5/5 lolos terisolasi, 80/80 dalam urutan berkas → kandidat flaky, item "Pekerjaan kecil"). 63 screenshot ditinjau di Claude chat: 53 identik dengan run 23 Okt, 4 hanya derau (anti-aliasing judul 403, email uji acak), 6 state terbuka benar (dropdown member rata kanan di bawah pemicu di w700/w768/w1280; menu akun CMS di atas avatar, di w700/w768 melewati rel dengan jarak 8 px dari tepi). Lebar w700 menemukan dua celah visual yang lolos verifikasi A-13 → "chore UI auth kecil". Uji mutasi 2 (branch `uji/a19b-mutasi-2`, PR draft, run `40075286346`; pemicu "Menu akun" dipecah dua, pola bug A-14b): `e2e` 2 gagal / 110 lolos — tepat [w700] dan [w768] "MEMBER: bentuk & perilaku menu akun" (timeout poll posisi 11,1 s); `ci` 1 gagal / 427 lolos — `account-menu.test.tsx` "renders exactly one account trigger" (jsdom melihat dua tombol). w1280 dan tes "tepat satu tombol" tetap hijau. PR draft ditutup, branch dihapus.
  - ✅ Rencana S1 (24 Okt, Claude chat): S1 dipecah jadi 8 kartu + 2 chore prasyarat (item "Rencana S1" di "Pekerjaan kecil"). Keputusan pemilik: status `NEEDS_REVISION` + catatan untuk "Perlu revisi"; EDITOR melihat **dan** mengubah semua konten (menyimpang dari catatan desain 19a); penyajian gambar R2 diputuskan sebelum S1-06. Kartu C-05, C-06, S1-01, S1-02 ditulis; S1-03…S1-08 ditulis menjelang sesinya terhadap kode terbaru.
  - ✅ C-01 zod 4.6.6 + kebersihan soak (PR #77, di-merge 26 Okt, `4c9576a`): zod langsung tepat 4.6.6 (rilis 11 Okt 16.18 UTC; lockfile per entri hanya `node_modules/zod`, integrity cocok dengan registry; 4.6.7 sengaja tidak diambil), `reason` entri GHSA-mrhx-c7xc-m3w5 diperbarui (entri tetap sampai C-04 — salinan bersarang 3.25.76 di shadcn), ESLint mengabaikan `.claude/**`, override vite dilepas (lockfile identik dengan commit zod, `npm ls vite --all` setelah `npm ci` → 8.3.4), cooldown Dependabot `default-days: 14` untuk npm. Rencana agent ditinjau di Claude chat sebelum disetujui: bukti ESLint dua arah (worktree bersih dari HEAD → `eslint .` merah 3 error, semuanya di salinan worktree karena pola ignore dan blok `files` berjangkar ke root → hijau setelah `.claude/**`), `npm ls` dipindah ke setelah `npm ci`, prasyarat `e2e:db`, staging per nama berkas. Probe `allowsEval` zod identik antara 4.6.5 dan 4.6.6 (perubahan 4.6.6 hanya cek batas ukuran koleksi). Verifikasi: `npm run check` 428 tes, e2e 112 lolos / 10 skip, gate 6 excused / 0 blocking. Temuan: kandidat flaky siteverify → "Pekerjaan kecil". Cek pemilik pasca-merge: tab Dependabot tanpa error konfigurasi ✓ (⚠ yang tampil = batas 5 PR, item berikut).
  - ✅ PR Dependabot dibereskan (26 Okt). Setelah PR #77 masuk, job version update langsung memakai cooldown: setiap usulan = versi terbaru yang berumur ≥ 14 hari (dotenv 18.0.7 menggantikan #65 18.0.8; eslint-config-next 16.4.0 menggantikan #64 16.4.2; react-hook-form 7.90.0 baru). Tanda ⚠ di Insights → Dependency graph → tab Dependabot berbunyi "Dependabot cannot open any more pull requests" (batas bawaan 5 PR terbuka, sudah merah sejak minggu lalu) — bukan error konfigurasi. Di-merge setelah cek lockfile per entri di Claude chat (masing-masing satu entri, tanpa transitif, umur ≥ 15 hari): #78 dotenv 18.0.7, #80 react-hook-form 7.90.0, #63 @types/node 24.19.2, #62 prettier 3.9.10 (#62 dan #63 di-rebase dulu dengan `@dependabot rebase`). Ditutup: #79 eslint-config-next 16.4.0 (naik bersama `next` tepat 16.4.1 di C-02). #61 shadcn 4.21.5 sudah tertutup (shadcn naik di C-04), #64 dan #65 digantikan. `main` `0df711f`: lockfile sejak C-01 berubah tepat 4 entri, gate 6 excused / 0 blocking, PR Dependabot terbuka = 0.
  - ✅ Revisi kartu C-05 (28 Okt, Claude chat, ditinjau terhadap `1556fa3`): kedua skrip binzi-dev lewat satu pembungkus fail-closed — berkas `.env.binzi-dev` dan kuncinya wajib ada (tanpa cadangan dari env proses atau `.env.local`), host lokal ditolak, target `host:port/nama-db` dicetak tanpa user dan sandi; `drizzle.config.ts` mencetak targetnya sendiri; verifikasi pemilik dua arah plus `user:role:binzi-dev` dengan email tak terdaftar; empat uji mutasi. Temuan: langkah 5 versi 24 Okt ("No migrations to apply") lolos juga bila config jatuh ke `.env.local`, yang setelah pemisahan menunjuk DB lokal yang sudah dimigrasi (pelajaran (xxx)).
  - ✅ Chore audit 28 Okt (PR chore dari `main`, diterapkan dari patch Claude chat): gate merah di semua PR, termasuk PR #82 (docs), oleh advisory yang dipublikasikan setelah 26 Okt — lima undici (GHSA-4w7w, GHSA-2m5v, GHSA-qrxm high; GHSA-9fm3, GHSA-55wc moderate; semuanya rentang `<7.30.1`, jadi tertutup C-03) dan deepmerge GHSA-gcqx-w48m-w2h4 (low, tanpa versi tambalan, 4.3.1 terbaru). deepmerge memblokir `shadcn` dan `@shadcn/registry` karena gate mewajibkan semua `via` terekskusi selama shadcn high oleh zod bersarang. Enam entri baru (undici ber-`soakUntil` 2026-10-29 / `expires` 2026-11-01; deepmerge tanpa `soakUntil`, `expires` 2026-11-08). Kartu C-03 (hapus 8 entri undici) dan C-04 (hapus juga deepmerge) diperbarui. Simulasi berurutan C-02 → C-03 → C-04 dengan perintah kartu: gate OK di setiap tahap tanpa catatan "exceptions not referenced", dan `[]` setelah C-04 (deepmerge tetap di lockfile sebagai temuan low). Jumlah entri lockfile per kartu tetap 13 / 1 / 14.
  - ✅ C-05 DB lokal + seed demo (PR #84, di-merge 28 Okt, `f01b648`): `npm run dev:db` (container `binzi-local-db`, `postgres:17.6`, `127.0.0.1:54330`, DB `binzi_local`), `db:seed:demo` dengan penjaga fail-closed sebelum koneksi (host lokal + nama DB `binzi_local`/`binzi_e2e`), 1 penulis demo + 3 kursus (2 `DRAFT`, 1 `IN_REVIEW` dengan summary/description) + 9 materi + 12 quiz, 4 × 10 soal di kursus `IN_REVIEW` (satu-satunya syarat terbit yang belum terpenuhi: sampul), `db:migrate:binzi-dev` & `user:role:binzi-dev` lewat pembungkus fail-closed (`scripts/binzi-dev.ts`, inti murni `src/db/binzi-dev-target.ts`), baris target di `drizzle.config.ts`, bagian "Database" di `CLAUDE.md`, `docs/development-lokal.md`. 460 tes (32 baru). Tinjauan rencana di Claude chat menangkap: tes di `scripts/` tidak pernah dijalankan (`vitest.config.ts` hanya `src/**`, `passWithNoTests`) → inti dipindah ke `src/db/`; bind `127.0.0.1`; `questions.text`/`explanation` JSONB; urutan insert tanpa insert-lalu-update; distribusi soal. Review PR di Claude chat: 4 mutasi wajib + 2 tambahan dijalankan ulang (semua merah); bukti ujung ke ujung dengan `.env.local` lokal + `.env.binzi-dev` tiruan (target drizzle mengikuti berkas, bukan `.env.local`); argumen set-role tanpa shell; seed demo 2× di Postgres 16 sandbox + cek SQL (Q40 nol pelanggaran). Lima perbaikan kecil (komentar/dokumen "semua teks [DEMO]", markdown, format target `dev:db`, `DEV_DATABASE_URL` tidak diekspor, peringatan reset) masuk PR yang sama.
  - ✅ Verifikasi pemilik C-05 (28 Okt, langkah 1–7): nilai binzi-dev dipindah ke `.env.binzi-dev` dan `.env.local` diarahkan ke `localhost:54330/binzi_local` (salinan `.env.local.sebelum-c05`); `db:migrate` target lokal (blok `NOTICE` "already exists, skipping" = migrasi dari sesi agent), `db:seed`, `db:seed:demo` "baru 0" dengan total 1/12/3/9/40/160 (data sesi agent tetap ada di container); daftar akun lokal → verifikasi lewat `[mail:log]` → `user:role` ADMIN → masuk ulang → `/cms`; `db:migrate:binzi-dev` → dua baris target identik `aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`, `injected env (18)` dari `.env.local` (bukan 19 — kunci migrasi datang dari berkas), exit 0; `user:role:binzi-dev -- tidak-ada@example.com MEMBER` → target `…:6543/postgres` + "tidak ditemukan" (tanpa perubahan); `.env.binzi-dev` diganti nama → "GAGAL: berkas … tidak ditemukan" tanpa baris `[drizzle] target`, berkas dikembalikan.
  - ✅ Chore audit 29 Okt (PR #86, di-merge 29 Okt, `a7117e1`; patch dari Claude chat): gate di `main` merah sejak 29 Okt oleh dua advisory systeminformation — GHSA-3f7j-7jwc-fxfj (high, injeksi perintah khusus Windows di `services()`, rentang `<5.33.16`) dan GHSA-4vjg-vx72-qq4g (low, `<5.33.14`; ikut wajib berentri karena paketnya high, pelajaran (yyy)). Advisory GitHub terbit 19 dan 21 Okt, tetapi metadatanya diperbarui 28 Okt malam — setelah CI `main` terakhir berjalan, jadi tidak ada commit yang merah; PR berikutnya (termasuk C-02) yang akan merah. Rantai: `shadcn` & `@shadcn/registry` → `@dotenvx/dotenvx` 1.75.1 (`^5.22.11`) → systeminformation 5.33.13; tidak diimpor di `src/`, `e2e/`, `scripts/`, dan tidak dibundel. Tambalan 5.33.16 rilis 19 Okt 15.53 UTC (genap 14 hari 2 Nov 22.53 WIB) → dua entri `soakUntil` 2026-11-02, `expires` 2026-11-08 (tebing sama dengan C-04). shadcn 4.22.1 di C-04 sudah membawa systeminformation 5.33.16 (sudah ada di daftar 14 entri kartu), jadi tidak perlu kartu baru — kartu C-04 diperbarui agar ikut menghapus kedua entri. Simulasi berurutan 29 Okt: C-02 → 13 entri lockfile / gate 6 excused; C-03 → 1 entri / 5 excused; C-04 → 14 entri / `[]`.
  - ✅ C-02 next 16.4.1 (PR #87, di-merge 29 Okt, `19e9bdd`): `next` + `eslint-config-next` tepat 16.4.1 (rilis 14 Okt 17.28–17.43 UTC), lockfile tepat 13 entri — identik per entri (versi, integrity, `resolved`) dengan simulasi Claude chat; 3 entri next dihapus, gate 6 excused / 0 blocking; `CLAUDE.md` Stack → 16.4.x, minimal 16.4.1 (keterangan "30 Sep 2026" diganti). Catatan rilis 16.3 → 16.4: tanpa perubahan kode (`authInterrupts` masih experimental). `npm run check` 460 tes, e2e 112 lolos / 10 skip, tabel rute identik dengan `main` (`/` dan `/dev/ui` ○). Tinjauan rencana di Claude chat menambah: prasyarat `e2e:db`, bukti `npm ls` setelah `npm ci`, tanggal rilis di PR, angka gate eksplisit + berhenti bila ada temuan blocking baru, staging per nama berkas. Agent bekerja di checkout utama, bukan worktree (tidak ada sesi lain, pelajaran (jjjj)). Komentar `next.config.ts` "still experimental in Next 16.3.7" sengaja dibiarkan (di luar lingkup kartu) → "Pekerjaan kecil".
  - ✅ Verifikasi C-02 (29 Okt): login pertama di Preview → 500 tanpa isi. Vercel Logs: `# SERVER_ERROR` — insert `rate_limits` gagal dengan `password authentication failed for user "postgres"` (28P01), jadi `DATABASE_URL` Preview berbeda dari Production (sandi usang; Preview belum pernah diuji login ke DB sebelumnya, pelajaran (gggg)). Bukan regresi 16.4.1. `DATABASE_URL` Preview disamakan dengan Production (binzi-dev), Preview di-redeploy tanpa build cache → login → `/belajar` ✓. Sempat me-redeploy baris Production `main` (#86) secara tidak sengaja — tidak berdampak (kode sama), tetapi di URL hash deployment itu Turnstile kunci asli gagal dan tombol Google tampil (pelajaran (hhhh)). Production setelah merge: satu CSP identik §12.5 v1.5 (13 direktif, tanpa `vercel.live`/`'unsafe-eval'`), satu HSTS, `/` `x-vercel-cache: PRERENDER`, `/api/health` 200, login email + Turnstile kunci asli → `/belajar` ✓.
  - ✅ C-03 undici 7.30.1 (PR #89, di-merge 30 Okt, `75234cc`): `npm update undici --before=2026-10-16` → lockfile tepat 1 entri, `node_modules/undici` 7.30.0 → 7.30.1 (rilis 15 Okt 14.18 UTC; versi, `resolved`, dan integrity identik dengan registry dan simulasi Claude chat), `package.json` tidak berubah; kedelapan entri undici dihapus (murni penghapusan; 5 entri sisa milik C-04). `npm ls undici` setelah `npm ci`: satu salinan 7.30.1 dipakai bersama jsdom, shadcn, `@shadcn/registry`, dan `@dotenvx/dotenvx`. `npm run check` 460 tes, tabel rute build identik dengan baseline `main` (24 rute), e2e 112 lolos / 10 skip, gate 5 excused / 0 blocking tanpa catatan "exceptions not referenced"; CI `ci` 1m48s, `e2e` 4m44s. Sebelum sesi: gate di `main` `64febfb` → 6 excused / 0 blocking (tanpa advisory baru sejak 29 Okt), kartu disimulasikan ulang di Claude chat, dan lima butir tinjauan rencana C-02 (`e2e:db`, `npm ls` setelah `npm ci`, tanggal rilis di PR, angka gate + berhenti bila ada temuan blocking baru, staging per nama berkas) ditempel saat menyetujui rencana → tuntas tanpa putaran perbaikan (pelajaran (kkkk)). Review PR di Claude chat: lockfile per entri terhadap `main` dan registry, berkas pengecualian murni penghapusan, gate di branch PR; isi squash `75234cc` identik dengan `b10800d`. Koreksi kalimat PR "rantai dev/CLI": `shadcn` ada di `dependencies` (karena `globals.css` mengimpor `shadcn/tailwind.css`), jadi undici termasuk pohon produksi di lockfile — tetap tidak diimpor `src/` dan tidak dibundel. Tebing Sen 2 Nov hilang; gate di `main` `75234cc` → 5 excused / 0 blocking.
  - ✅ Revisi kartu C-06 (30 Okt, Claude chat, ditinjau terhadap `5193638`): `src/lib/auth.ts` mengambil DB lewat `import("../db")`, dan `no-restricted-imports` (inti maupun typescript-eslint) tidak memeriksa `import()` dinamis — dibuktikan dengan Linter API dan `eslint.config.mjs` asli. Mutasi versi 24 Okt ("keluarkan `auth.ts` dari daftar izin → lint merah") tidak akan merah, dan batasnya bisa ditembus `await import("@/db")` dari page mana pun. Keputusan pemilik: (1) aturan kedua `no-restricted-syntax` dengan selector `ImportExpression` untuk impor dinamis DB; (2) batas hanya di `src/**` (`scripts/set-role.ts` mengimpor `createDb`). Juga: 9 impor dinamis relatif (`auth.ts`, `mail.ts`, `auth-config.ts`) ikut diubah ke `@/`; kriteria "grep `../` kosong" diganti — empat baris tetap (dua impor ke luar `src/`, dua potongan kode di dalam string `module-boundary.test.ts`); larangan Prettier (80 berkas `src/` belum rapi, 30 di antaranya berkas target); tabel 14 kasus tes; lima mutasi; perintah cek "diff hanya baris impor"; 460 tes; prasyarat `e2e:db`. Disimulasikan di sandbox: alias + 139 baris (130 statis + 9 dinamis) di 62 berkas → `tsc`, `eslint .`, 460 tes hijau; blok baru `src/**` dengan `ignores` = daftar izin → 17 kasus sesuai harapan, `eslint .` hijau; M1 merah di `auth.ts:94` (`no-restricted-syntax`), M4 merah di `ratelimit.ts:27` dan `rbac.integration.test.ts:30`, tanpa alias tes modul `user` gagal resolusi. Kedua perintah kartu dijalankan terhadap hasil simulasi. Core `no-restricted-imports` ESLint 9.39.5 mendukung `allowTypeImports` per pola (dicek).
  - ✅ C-06 fondasi modul (PR #92, di-merge 30 Okt 22.18 WIB, `44fd010`; 4 commit di atas `390281b`): alias `@` → `src` di `vitest.config.ts`; 139 baris impor (130 statis + 9 dinamis) di 62 berkas `src/modules|components|lib` diubah ke `@/` — **identik baris per baris dengan simulasi Claude chat sebelum sesi** (selisih nol). `eslint.config.mjs`: satu blok baru `src/**` dengan `ignores` = daftar izin (`src/modules/**`, `src/db/**`, `src/lib/auth.ts`, route health, route keep-alive), berisi `no-restricted-imports` (pola `queries` diulang + pola DB dengan `allowTypeImports`) dan `no-restricted-syntax` (`ImportExpression`, impor dinamis). `module-boundary.test.ts` +14 tes (6 lama tetap) → 474 tes; README modul diperbarui. Agent: `npm run check` 474, build, e2e 112 lolos / 10 skip, kedua perintah "Selesai jika" sesuai, M1–M5 merah, lockfile 0 diff; CI `ci` 1m12s, `e2e` 3m52s. Rencana agent ditinjau di Claude chat sebelum disetujui (koreksi hitungan 134/61 → 139/62: `mail.ts` hanya punya impor dinamis). Review PR di Claude chat: `tsc`, `eslint .`, `lint:hex`, Vitest 474 di sandbox; kelima mutasi dijalankan ulang — M1 merah di `auth.ts:94`, M2 memerahkan 3 tes (2 di antaranya tes lama, jadi tes lama ikut menjaga blok baru), M3 kedua tes impor dinamis, M4 `ratelimit.ts:27` + `rbac.integration.test.ts:30`, M5 40 berkas tes gagal dimuat. Warning `configLoader: 'native'` Vitest dicek identik di `main` (sudah ada sebelumnya); hint `Linter.FlatConfig` dari cast sejak A-08. Celah kartu: pola grep kartu tidak mencakup impor side-effect `import "../…"` — 12 baris `test-env` tersisa (item di "Pekerjaan kecil"; pelajaran (pppp)).
  - ✅ Chore audit 2 Nov (PR #99, `0f99496`; patch dari Claude chat): gate di `main` merah setelah CI terakhir 30 Okt oleh minimatch GHSA-g3hv-75wg-m249 (moderate, rentang `<11.0.1`; tambalan hanya di major 11.0.1, rilis 27 Okt; `@ts-morph/common` terbaru 0.29.0 tetap meminta `^10.0.1`). Pola deepmerge: moderate di rantai `shadcn` → `ts-morph` → `@ts-morph/common` ikut wajib berentri selama shadcn high oleh zod bersarang (pelajaran (yyy)); tidak diimpor `src/`, `e2e/`, `scripts/`, tidak dibundel. Entri tanpa `soakUntil`, `expires` 2026-11-08 → gate 5 excused / 0 blocking. Kartu C-04 diperbarui (hapus **6** entri). Simulasi C-04 dengan perintah kartu di atas `a5d0b9a`: 14 entri lockfile yang sama; setelah lockfile C-04 keenam entri "not referenced", dan dengan `[]` → 0 excused / 0 blocking. Penerapan: `git switch -c` gagal (branch sisa percobaan pertama) sehingga `git am` mendarat di `main` lokal dan `gh pr create` menawarkan PR dari `main` — dibatalkan, `git diff main chore/audit-minimatch` kosong, lalu `git branch -f main origin/main` (pelajaran (rrrr)). `gh` sempat terhalang `GITHUB_TOKEN` di env shell (menimpa akun `gh auth`) — `unset GITHUB_TOKEN`.
  - ✅ PR Dependabot #94–#98 (dibuka 1 Nov, semua lolos cooldown, tidak ada yang menutup advisory): typescript 6.0.3 (major), vitest 5.0.5, next 16.4.2, radix-ui 1.8.1, react-dom 19.3.1. Kelimanya diberi `@dependabot ignore this major version` — tepat untuk #94, tetapi untuk #95–#98 perintah itu mengabaikan **major yang sedang dipakai** (vitest 5.x, next 16.x, radix-ui 1.x, react-dom 19.x). #96 dibuka kembali lalu ditutup biasa (ignore next 16.x batal). #95, #97, #98 tidak bisa dibuka kembali (branch-nya dihapus Dependabot) → item kartu penyederhanaan di "Pekerjaan kecil" (pelajaran (ssss)).
  - ✅ Revisi kartu C-07 (PR #100, `5b087df`): ditinjau terhadap `0f99496` dan disimulasikan di Claude chat (10 berkas `src`, +18/−14, tanpa baris di luar warna; `tsc`, `eslint .`, `lint:hex`, Vitest 474). Koreksi: axe hanya w360/w1280; kriteria `bg-primary` mengecualikan berkas tes; tes paritas `cn()` tidak menjaga token warna (pelajaran (tttt)); `text-subtle` juga teks disabled di ±12 komponen dan dipatok baris "Disabled" `TOKENS.md` — **keputusan pemilik 2 Nov: ikut menggelap** (4,44 di `surface-disabled`; axe-core 4.13.0 melewati `disabled`/`aria-disabled`, dicek di sumbernya); `forbidden.tsx` hanya kelas warna (`buttonVariants` mengubah ukuran); 6 berkas target belum rapi Prettier → formatter dilarang; prasyarat `e2e:db`, gate, baseline 474; mutasi M3 paritas email.
  - ✅ C-07 token kontras (PR #101, di-merge 2 Nov, `40726fb`): `--primary-deeper` `#a8261a` baru, `--text-subtle` `#706a61`, varian `primary` `bg-primary-deep … hover:bg-primary-deeper` (+ `forbidden.tsx` warna saja), 8 tautan auth `text-primary-deep`, tombol email `primary-deep`, `KNOWN_CONTRAST_FINDINGS = {}`, aturan "teks tidak pernah memakai `primary`" di `CLAUDE.md` & `TOKENS.md`. Diff `src` identik baris per baris dengan simulasi (selisih hanya teks komentar `tokens.css`). Rencana agent ditinjau di Claude chat: hitungan 13 berkas, commit lokal sebelum mutasi (pelajaran (uuuu)), ekspektasi tes gagal per mutasi, screenshot hanya dari run final. M1 (`bg-primary`) merah tepat di [w1280] "halaman tamu (6)" + [w360] menu ponsel; M2 (`#8a8378`) tepat 4 tes; M3 tepat 1 tes; Vitest 474, e2e 2× 112/10, CI `ci` 2m18s / `e2e` 5m18s, gate 5/0. Verifikasi pemilik: 63 screenshot dianalisis per piksel di Claude chat (set A-19b tidak tersedia): `#c42d1e` di pil header (w1280), tombol menu ponsel, tombol 403, tautan auth; `#f04030` tersisa hanya di garis aktif menu (2 px) dan titik panel `/daftar`; `#8a8378` hanya tepi anti-alias (pelajaran (xxxx)); tombol "Masuk" disabled `/masuk` w360 jelas tidak aktif; tombol 403 174×44; hover Preview ✓. Pesan commit tanpa atribusi AI.
  - ✅ Tinjauan C-08 (2 Nov, Claude chat, terhadap `40726fb`): kartu **dipecah** — **C-08** (tombol menunggu Turnstile, fokus ke isian salah, tombol Google; komponen yang dipakai S1; merge ≤ Kam 5 Nov) dan **C-08b** baru (area sentuh, label tablet, `/daftar/verifikasi`, chip kata sandi, baris sesi; setelah C-04; bukan prasyarat S1). Temuan: handler keempat form ber-Turnstile mengirim `captchaToken ?? ""` tanpa penjaga — aman hanya karena `disabled` memblokir Enter di isian; 9 penantian `toBeEnabled()` di 4 spec e2e akan selalu lolos (kartu sempat menulis 10 — dikoreksi agent saat rencana: `email-flows.spec.ts:148` adalah tombol simpan `/reset-password`) setelah `aria-disabled` (pelajaran (vvvv)); tes keyboard "sebelum token" dibuat deterministik dengan memblokir skrip Turnstile; `/reset-password` tanpa Turnstile; `Checkbox` sudah meneruskan `ref`; error klien `signIn.social` tak ditangani + tombol macet saat back-forward cache; area sentuh "Lupa password?" simetris menutupi 4 px isian sandi (jarak hanya 8 px); chip error 3c = `primary-tint`/`primary-deep`, bukan tint bahaya; panel "Akun aktif" ada di `src/app/(auth)/daftar/verifikasi/page.tsx`, di luar berkas yang diizinkan kartu lama (pelajaran (yyyy)).
  - ✅ C-08 UI auth (PR #103, di-merge 2 Nov, `3a3725b`; 3 commit di atas `ae7a937`): (a) prop `softDisabled` di `Button` — `aria-disabled="true"` tanpa atribut `disabled`, gaya `aria-disabled:` identik dengan disabled termasuk hover (`aria-disabled:hover:bg-surface-disabled`, `brightness-100` untuk danger), tanpa `pointer-events-none`; JSDoc: tidak memblokir aktivasi, penjaga tanggung jawab pemanggil. Penjaga token di kelima handler (4 `onSubmit` + kirim ulang `/masuk`), setelah validasi RHF dan sebelum request; pesan "Tunggu sebentar — verifikasi keamanan belum selesai." (`CAPTCHA_WAIT_COPY` di `constants.ts`) di wadah `role="status"` yang terpasang kosong sejak awal, hilang saat token masuk. E2E: helper `waitForCaptchaArmed` (`e2e/fixtures.ts`) menggantikan 9 penantian; tes keyboard "sebelum token" deterministik (skrip Turnstile diblokir, tanpa request sign-in, warna hover). (e) `PasswordField` meneruskan `ref` (spread, karena tipe props `Input` belum punya `ref`); `Checkbox` tidak diubah. (f) `GoogleButton`: "Mengalihkan…", `onError` → `googleFailedNotice()` di banner form / teks di `LoginModal`, fokus kembali ke tombol saat gagal, pulih saat `pageshow` `persisted`. Tinjauan rencana di Claude chat menambah: wadah `role="status"`, kontrak & tes `softDisabled`, tes lama `.disabled` diganti dua asersi (`aria-disabled="true"` + `.disabled === false`), pemulihan fokus Google, ekspektasi mutasi. Agent mengoreksi dua kesalahan Claude chat: hitungan e2e (9, bukan 10) dan tes lama yang memeriksa properti `.disabled`. Hasil: Vitest 495 (474 + 21), e2e 2× 114 lolos / 10 skip, gate 5/0, M1–M5 merah sesuai ekspektasi. Review PR di Claude chat: `tsc`/`eslint`/`lint:hex`/Vitest 495 di sandbox, lockfile 0 diff, M1/M4/M5 dijalankan ulang + dua mutasi tambahan (tanpa pemulihan fokus Google, tanpa `role="status"` wadah "Masuk") → merah. Verifikasi pemilik: 65 screenshot vs set C-07 — 57/63 identik piksel demi piksel, 6 derau (email uji acak, kursor berkedip, anti-alias logo, ✕ drawer tersorot penunjuk); tombol "sebelum token" identik ukuran dengan tombol disabled C-07 (5 piksel anti-alias) dan bercincin fokus; Preview keyboard ✓; Safari lokal: jalur error Google (banner + tombol normal) dan Kembali dari halaman Google → tombol normal ✓. Sempat 500 di lokal karena container `binzi-local-db` mati — instruksi Claude chat lupa `npm run dev:db` (pelajaran (aaaaa)).
  - ⏭️ *(Digantikan jadwal "Pembaruan 3 Nov" di atas.)* Berikutnya: **C-04** (mulai Jum 6 Nov, merge ≤ Min 8 Nov; hapus 6 entri → `[]`; terlewat → gate merah Sen 9 Nov 07.00 WIB; jalankan gate terhadap `main` dulu, tempel lima butir tinjauan C-02 saat menyetujui rencana; kartu ditinjau ulang di Claude chat terhadap `main` sebelum sesi) → kartu **penyederhanaan audit & Dependabot** → **C-08b** (tinjau ulang terhadap `main` dulu — C-08 mengubah `register-form.tsx` dan `password-field.tsx`) → **S1-01** → **S1-02**. Sel–Kam 3–5 Nov tanpa kartu: H-11 sisa langkah lokal (pakai `npm run dev:db`) atau jalur konten K-01…K-06. H-04 R2 paralel.
- ✅ Chore: Next 16.3.7 (PR #17). Dependabot: #6 & #7 (actions major) di-merge; #8–#10 (eslint 10, typescript 7, @types/node 26) di-ignore.

## Cara kerja yang sudah berjalan

- Satu kartu = satu sesi Claude Code baru. Prompt pembuka ada di `docs/tasks/README.md` — cukup ganti ID kartu.
- Agent membuat branch, commit, push, dan PR sendiri. Kamu meninjau ("Verifikasi oleh kamu" di kartu + tab "Files changed"), lalu **Squash and merge**.
- PR yang CI-nya merah tidak bisa di-merge: aturan branch `main` mewajibkan PR dengan check `ci` + `e2e` hijau, tanpa bypass admin (sejak 20 Okt — sebelumnya kalimat ini tidak benar, `main` tanpa aturan sama sekali).
- Pertanyaan pilihan dari agent (mis. soal file di luar lingkup): bila ragu, bawa ke Claude chat dulu sebelum menjawab.
- Status pekerjaan dilacak di `STATUS.md` ini. ClickUp tidak dipakai.
- `STATUS.md` masuk ke `main` hanya **di antara PR** (setelah satu PR di-merge, sebelum sesi agent berikutnya). Commit ke `main` saat branch kartu terbuka memicu rebase lokal dan divergensi (kasus PR #53: `ahead 9, behind 8`). Sejak 20 Okt semua docs (STATUS, kartu, PRD) lewat branch `docs/…` + PR — push langsung ke `main` ditolak — dan menunggu `ci` + `e2e` hijau (±5 menit) sebelum Squash and merge. Jangan menambah `paths-ignore` untuk docs di `ci.yml`: check wajib yang tidak pernah berjalan menahan PR selamanya ("Expected — Waiting").
- Perbandingan visual dilakukan di Claude chat: unggah folder screenshot agent (`~/binzi-<kartu>-screenshots/`). Agent tidak bisa melihat screenshot-nya sendiri di lingkungan ini.
- Checklist saat A-07: baca file SQL migrasi sebelum merge (tipe kolom, NOT NULL, foreign key, index) dan cocokkan dengan PRD §11.2–§11.4; tidak ada tabel `certificates`, `consultation_requests`, `course_categories`; satu definisi tabel user (hasil CLI Better Auth + kolom §11.2); seed hanya data sistem dengan nomor WhatsApp dummy, tanpa isi gizi; `db:seed` idempoten.
- Halaman `/dev/ui` hanya hidup di development (404 di preview & production) → verifikasi komponen UI selalu di lokal.
- URL Preview Vercel dilindungi Deployment Protection (SSO): agent tidak bisa membukanya (curl → 302 ke login). Pembukaan Preview selalu oleh kamu, sambil login Vercel.
- Setelah mengubah env di Vercel: redeploy **tanpa build cache**, lalu buka `/masuk` di Production. Status "Ready" tidak membuktikan env benar.
- **PR Dependabot** (cooldown 14 hari sejak C-01, hanya untuk version updates): sebelum merge, bandingkan lockfile per entri (versi + integrity) terhadap basis PR dan cek umur setiap versi baru — cooldown hanya menahan versi paket yang diusulkan, bukan dependensi transitif yang ikut ter-resolve, dan PR security update tidak kena cooldown. PR berbasis `main` lama di-rebase dulu (komentar `@dependabot rebase`) agar CI berjalan di basis terkini. PR yang bertentangan dengan kartu (mis. versi yang dipin kartu chore) ditutup dengan komentar alasan — Dependabot tidak mengusulkan versi itu lagi. Batas bawaan 5 PR terbuka: bila penuh, tab Dependabot (Insights → Dependency graph → tab "Dependabot" di atas isi halaman, bukan di sidebar) bertanda ⚠ "cannot open any more pull requests" — baca pesan job sebelum menyimpulkan konfigurasi rusak. Batas 5 itu hanya untuk version update; security update punya batas terpisah (10) dan tidak tertahan olehnya (dokumentasi GitHub; koreksi 9 Nov).
- **DB lokal (sejak C-05, 28 Okt):** development & uji manual memakai Postgres lokal (`npm run dev:db`), bukan binzi-dev. Setiap PR yang membawa migrasi diikuti `npm run db:migrate:binzi-dev` oleh pemilik (env dari `.env.binzi-dev`) sebelum fiturnya dibuka di Production; pengubahan role di binzi-dev lewat `npm run user:role:binzi-dev`. Setiap perintah DB dibaca dari **baris target**-nya (`[drizzle] target:`, `[binzi-dev] … target:`, `[db:seed:demo] target:`) sebelum melanjutkan — cara membacanya di `docs/development-lokal.md`.

## Pekerjaan kecil yang masih terbuka

- [ ] **Tebing audit `cross-spawn` — upgrade ke 7.1.2** *(ditambahkan 1 Des; pengecualian GHSA-ghv9-86vm-4v8m `soakUntil` 2026-12-13, `expires` 2026-12-20)* — chore kecil antara Min 13 – Sab 19 Des: kunci ulang lockfile dengan `--before` agar `cross-spawn` 7.1.2 (rilis 29 Nov 03.57 UTC) masuk lewat rentang `eslint`/`execa` yang ada, tanpa paket lain ikut naik; hapus entri dari `.github/audit-exceptions.json` (kembali `[]`); gate 0 excused / 0 blocking. Terlewat → gate merah **Sen 21 Des 07.00 WIB** dan semua PR terblokir.
- [ ] **Verifikasi manual S5-01 oleh pemilik** *(11 Nov: PR #131 di-merge tanpa langkah "Verifikasi oleh kamu")* — langkah dan tenggatnya di bagian "⚠️ Verifikasi manual S5-01", Pembaruan 11 Nov. Hasil skeleton Slow 4G dicatat di sini.
- [ ] **Header member bertumpuk di 640–±650 px** *(ditemukan 11 Nov dari screenshot S5-01; setelah demo)* — lima tautan nav menimpa tombol cari; tes layout menambah lebar 640.
- [x] **Jadwal upgrade audit — tebing gate** *(selesai 6 Nov: C-04 PR #111, `audit-exceptions.json` = `[]`)* (kartu di `docs/tasks/chore/`, semua hasil disimulasikan 24 Okt). `expires` inklusif dan dibandingkan dalam tanggal UTC runner, jadi gate merah pukul 07.00 WIB sehari setelah `expires` — dan semua PR, termasuk docs, ikut terblokir.
  - ✅ **C-01** selesai 26 Okt (PR #77): zod langsung 4.6.6, ESLint mengabaikan `.claude/**`, override vite dilepas, cooldown Dependabot 14 hari. Entri zod sengaja tetap sampai C-04.
  - ✅ **C-02** selesai 29 Okt (PR #87): `next` + `eslint-config-next` tepat 16.4.1, 3 entri next dihapus.
  - ✅ **Chore 29 Okt** (PR #86): 2 entri systeminformation (`soakUntil` 2026-11-02, `expires` 2026-11-08), dihapus di C-04.
  - ✅ **C-03** selesai 30 Okt (PR #89): undici 7.30.1, kedelapan entri undici dihapus. Tebing Sen 2 Nov hilang.
  - ✅ **Chore 2 Nov** (PR #99): entri minimatch GHSA-g3hv-75wg-m249 (moderate, tanpa tambalan dalam rentang), `expires` 2026-11-08, dihapus di C-04.
  - ✅ **C-04** selesai 6 Nov (PR #111): shadcn 4.22.1 + body-parser 2.4.0 (systeminformation ikut naik ke 5.33.16), hapus entri zod, body-parser, deepmerge (ditambahkan 28 Okt), 2× systeminformation (ditambahkan 29 Okt) & minimatch (ditambahkan 2 Nov) → `audit-exceptions.json` = `[]`. Terlewat → gate merah Sen 9 Nov 07.00 WIB. Kartu belum memuat lima butir tinjauan rencana C-02 (`e2e:db`, `npm ls` setelah `npm ci`, tanggal rilis di PR, angka gate + berhenti bila ada temuan blocking baru, staging per nama berkas) — tempelkan saat menyetujui rencana (pelajaran (kkkk)).
  - Gate **tidak** gagal untuk entri yang tak lagi terpakai (hanya catatan "consider removing"), jadi setiap kartu menghapus entrinya sendiri dan PR-nya menunjukkan output gate tanpa catatan itu.
- [ ] **Gate audit: advisory di bawah high pada rantai `via` ikut memblokir** (ditemukan 28 Okt). `evaluate()` di `scripts/check-audit.mjs` menuntut setiap `via` terekskusi tanpa melihat severity-nya, sedangkan komentar kepala berkas menyebut hanya advisory high lain pada rantai yang menggagalkan gate. Akibatnya deepmerge (low) memblokir shadcn (high karena zod yang sudah dikecualikan). Perilaku sekarang lebih ketat (fail-closed) dan sudah ditangani lewat entri; putuskan setelah C-04 apakah dibiarkan (luruskan komentarnya) atau rantai low/moderate diabaikan (kartu tersendiri, jangan di tengah tebing). Terulang 2 Nov (minimatch, moderate) → masuk kartu penyederhanaan di bawah.
- [ ] **Kartu "penyederhanaan audit & Dependabot" — setelah C-04** *(→ kartu [C-09](tasks/chore/C-09-penyederhanaan-audit-dan-dependabot.md), masuk repo 6 Nov; isinya mengikuti keputusan 3 Nov, bukan daftar di bawah ini — mis. rantai low/moderate tetap fail-closed dan hook atribusi diluruskan, tidak dibuat)* (keputusan 2 Nov: waktu habis di advisory rantai CLI shadcn yang tidak pernah dikirim ke pengguna; dari ±8 PR/kartu audit sejak 23 Okt hanya bagian next #70, C-01, dan C-02 menyentuh kode yang berjalan untuk pengguna). Isi: (1) `shadcn` → `devDependencies` (buktikan impor `shadcn/tailwind.css` tetap jalan di build Vercel) dan gate hanya memblokir dependensi produksi — simulasi 2 Nov dengan `npm audit --omit=dev`: 0 high/critical, 7 moderate; alat dev diperbarui lewat PR bulanan; (2) Dependabot bulanan + `groups` (satu PR gabungan; PR keamanan tetap terpisah); (3) `@dependabot unignore vitest`, `@dependabot unignore radix-ui`, `@dependabot unignore react-dom` di PR gabungan pertama, cek dengan `@dependabot show react-dom ignore conditions`; (4) rantai low/moderate tidak lagi memblokir (item di atas; luruskan komentar `check-audit.mjs`); (5) `.claude/settings.json` `permissions.deny` menambah `.env.binzi-dev` dan pola `.env.local.*` (sekarang hanya `.env`, `.env.local`, `.env.*.local`); (6) `.githooks/commit-msg` tidak pernah di-commit — tambahkan, atau luruskan klaim "tiga lapis" di `docs/tasks/README.md`. Soak 14 hari tetap.
- [ ] Tindak lanjut C-08 (2 Nov): (1) tautan inline "Google" di `/lupa-password` (`GoogleInlineStart`, `forgot-password-form.tsx`) masih `void startGoogleSignIn(...)` tanpa loading maupun umpan balik error — perilaku sama dengan sebelum C-08, di luar lingkup kartu; rapikan bersama copy `/lupa-password` "Masuk dengan Google sebelumnya?…". (2) ✅ sebagian di S1-01 (PR #106): tipe props `Input` kini `ComponentProps<"input">`; sisa: `PasswordField` masih memakai spread dan komentarnya basi (Pembaruan 4 Nov). Catatan asli: tipe props `Input` (`src/components/ui/input.tsx`) belum mendeklarasikan `ref` (React 19 ref-as-prop), sehingga `PasswordField` memakai spread `{...(ref ? { ref } : {})}`; ganti tipe props ke `ComponentProps<"input">` sebelum S1 banyak memakai `Input` dengan `ref`.
- [ ] **PRD v1.6 — sebelum S1-08 versi lengkap** *(3 Nov: ditunda sampai setelah demo; S1-08 demo tanpa `NEEDS_REVISION`)* (rename + `split-prd.py`): (1) Q36/§9.2 Next.js 16.3.x → 16.4.x — ketiga advisory next (rentang `>=16.0.0 <=16.4.0`) tidak punya backport 16.3.x, jadi C-02 (PR #87, 29 Okt) menyimpang dari Q36 atas keputusan pemilik 24 Okt; (2) "Perlu revisi": nilai `content_status` baru `NEEDS_REVISION` + kolom catatan revisi di `courses` & `articles` — penggarap mengedit saat `DRAFT`/`NEEDS_REVISION`, terkunci saat `IN_REVIEW`; kirim ulang → `IN_REVIEW` dan catatan dikosongkan; riwayat tiap putaran di `audit_logs` (keputusan 24 Okt; "kembali ke DRAFT + catatan" ditolak karena status jadi ambigu, tabel riwayat ditolak karena tumpang tindih dengan audit log); (3) §3.2: EDITOR melihat **dan** mengubah semua konten, siapa pun pembuatnya (keputusan 24 Okt; catatan desain 19a "ahli gizi hanya melihat konten miliknya" tidak berlaku); (4) keputusan "mengubah kursus yang sudah terbit" (item di bawah).
- [ ] **Rencana S1** (24 Okt; layar dari tabel fase `docs/design/handoff/README.md`). *Sejak 3–4 Nov urutan dan lingkupnya mengikuti jadwal demo (Pembaruan 3 & 4 Nov): S1-02 dipotong, S1-02b baru, S1-04 tanpa auto-save + deskripsi kursus, S1-08 versi sederhana.* Prasyarat: **C-05** DB lokal + seed demo ✅, **C-06** alias `@/` + batas impor DB ✅, **C-07** token kontras ✅ (PR #101), **C-08** UI auth ✅ (PR #103) (C-08b tampilan bukan prasyarat), PRD v1.6 (sebelum S1-08). Kartu: **S1-01** daftar kursus + dialog kursus baru + builder kosong (21e, 21f, 21g); **S1-02** builder: pengaturan, outline, tambah/urutkan/hapus materi, syarat terbit (21a, 21d, 21h); **S1-03** dokumen konten: editor TipTap, validasi struktur di server (tolak video/iframe, V-08), renderer HTML berdaftar-putih §12.3 (20a, 20b); **S1-04** editor materi bagian teks + deskripsi kursus, auto-save 20 detik dengan state menyimpan/tersimpan/gagal/konflik (21b, 21i, 20c, 20e); **S1-05** unggah video lewat presigned PUT + CSP `connect-src` R2 (21c) — butuh A-17 dan aturan CORS bucket; **S1-06** media library (24a, 24c, 24t) — butuh A-17 + keputusan penyajian gambar; **S1-07** pemilih gambar di editor, sampul kursus, "dipakai di", tolak hapus aset terpakai (24b, 24d); **S1-08** kirim untuk persetujuan, antrean `/cms/konten`, keputusan terbit (pratinjau, checklist, Setujui & terbitkan / Minta revisi; "jadwalkan" disembunyikan, CMS-15), migrasi `NEEDS_REVISION`, audit, tinjau ulang CSP opsi (d) (19c, 19d, 19e, 20d). Tanpa A-17: 01 → 02 → 03 → 04 → 08, lalu 05–07. **Kursus baru benar-benar bisa terbit setelah S3** (CRS-06/07 mewajibkan quiz); di S1 alur terbit dites dengan quiz dari seed demo — K-03 (kerangka 3 kursus) menentukan kapan CMS mulai diisi kursus sungguhan.
- [ ] **Keputusan sebelum S1-06 — penyajian gambar dari R2.** PRD §10.3 hanya mengatur video (presigned GET 2 jam); gambar di halaman ISR akan memegang URL yang kedaluwarsa. Opsi: rute `/media/{id}` yang mengalihkan ke presigned URL baru (cocok dengan `next/image` & CDN Vercel), atau bucket publik khusus gambar (domain kustom R2 butuh zona DNS di Cloudflare, padahal DNS di Vercel; `r2.dev` bukan untuk produksi).
- [ ] **Keputusan sebelum S1-08 — mengubah kursus yang sudah terbit.** Desain 21h menjanjikan "kursus yang sudah terbit tidak ikut berubah sampai materi baru lengkap & disetujui", tetapi versioning (CMS-14) di luar MVP dan PRD belum mengatur cara mengubah kursus terbit yang punya peserta. S1-02 mengunci builder di luar `DRAFT` sampai ini diputuskan.
- [x] *Diputuskan 3 Nov: syarat sampul dimatikan sampai S1-07 (diterapkan di kartu S1-02, 4 Nov) — kursus demo `IN_REVIEW` C-05 kini bisa lolos.* **Sebelum S1-08 — kasus lolos checklist terbit.** Syarat no. 5 S1-02 (sampul + teks alternatif) baru bisa terpenuhi setelah S1-07, padahal urutan tanpa A-17 menaruh S1-08 sebelum S1-05…S1-07. Akibatnya di S1-08 tidak ada kursus yang lolos checklist — termasuk kursus demo `IN_REVIEW` (C-05), yang memenuhi semua syarat kecuali sampul. Putuskan saat menulis kartu S1-08: tunda S1-08 setelah S1-07, uji "Setujui & terbitkan" lewat tes dengan sampul tiruan, atau cara lain.
- [ ] **`db:seed:binzi-dev` belum ada.** Pembungkus `scripts/binzi-dev.ts` hanya punya `migrate` dan `set-role`, sementara pesan galat `src/db/seed.ts` menyebut pemilik bisa mengarahkan seed ke binzi-dev. Bila kartu berikutnya menambah baris `system_settings` (seed non-destruktif), tambahkan subperintah `seed` di pembungkus yang sama di kartu itu.
- [x] **Segera:** hapus `.env.local.sebelum-c05` — ✅ sudah dijalankan 4 Nov (lihat "Pembaruan 4 Nov malam"). Catatan sebelumnya: berkas ini tidak tercakup larangan baca `.claude/settings.json` maupun aturan `CLAUDE.md` (dicek 2 Nov). Catatan asli: hapus `.env.local.sebelum-c05` (salinan secret Production sebelum C-05, ter-ignore) bila DB lokal terbukti stabil — C-02 sudah selesai 29 Okt: `rm .env.local.sebelum-c05`.
- [ ] **Prettier belum ditegakkan** (ditemukan 30 Okt saat tinjauan C-06): `prettier --list-different src` dengan Prettier 3.9.10 → 80 berkas, dan CI tidak menjalankan `prettier --check` (`npm run check` = typecheck + lint + test + lint:hex). Kartu yang menyentuh banyak berkas melarang `npm run format` supaya diff tetap sebatas lingkup. Putuskan setelah S1-02 atau di sela kartu tanpa branch terbuka: satu PR format massal (tanpa perubahan lain) + `prettier --check` di CI, atau dibiarkan. Format massal bentrok dengan branch kartu yang terbuka.
- [ ] Komentar `next.config.ts` baris 93–94 masih menyebut `authInterrupts` "still experimental in Next 16.3.7" (C-02 tidak boleh menyentuh berkas itu). Ganti ke 16.4.1 di kartu berikutnya yang menyentuh `next.config.ts` (mis. domain R2 di CSP). *(14 Nov: masuk kartu S2-02 bagian 7.)*
- [ ] **Push agent & auto-memory** *(14 Nov)*: agent S2-01 mengambil token akun `adiynsyah` dari keyring per perintah, karena kredensial bawaan (`adiynsyahpaperid`, juga `GITHUB_TOKEN` di shell) tidak bisa push. Caranya dicatat di auto-memory, tanpa nilai token. Dibiarkan sampai C-09 (keputusan 14 Nov no. 5); C-09 membereskan kredensial di laptop lalu menghapus catatan itu. *(16 Nov: akibat sampingan — branch yang di-push dengan cara itu tidak punya upstream, jadi `git pull` pemilik gagal; pemulihannya di pelajaran 16 Nov no. 4.)*
- [x] → **C-07** (PR #101, 2 Nov). **Chore token kontras — sebelum S1.** Diputuskan 24 Okt (pratinjau di Claude chat): **opsi A** — tombol merah bertuliskan putih memakai `primary-deep` `#c42d1e` (5,61), hover token baru `primary-deeper` `#a8261a` (7,10); tautan & teks merah kecil `text-primary` → `primary-deep`; nilai `text-subtle` `#8a8378` → `#706a61` (≥ 4,5 di semua latar terang, termasuk `primary-tint` 4,63 — `#726c63` di pratinjau hanya 4,495 di sana); `primary` `#f04030` tetap untuk elemen non-teks; tombol email ikut `primary-deep`. Aturan anti-regresi masuk `CLAUDE.md` & `TOKENS.md` (tabel warna layar memetakan `#f04030` → `primary`). Opsi B (token tombol baru `#d83525`, 4,71) ditolak pemilik. Temuan asal: kontras teks kecil di bawah 4,5 — `primary` vs putih 3,83, di atas `#f7f5f2` 3,52, `text-subtle` vs putih 3,75; `KNOWN_CONTRAST_FINDINGS` dikosongkan di C-07.
- [ ] → **C-08** (a, e, f) ✅ PR #103, 2 Nov + **C-08b** (b, c, d, g, h) — dipecah 2 Nov. **Chore UI auth kecil** — dijadwalkan sebagai kartu C-08 (setelah C-07, sebelum S1-01; S1 memakai `PasswordField`/`Field`/`Checkbox`/`Button` yang sama). Isi: (a) tombol kirim form ber-Turnstile `disabled` → pola `aria-disabled` di komponen `Button`, tetap terjangkau Tab, pesan tunggu saat diaktifkan sebelum token; (b) area sentuh "Lupa password?" diperbesar ke ≥ 44 px tanpa mengubah tampilan (sebelumnya "dilaporkan saja"); (c) label mono "MASUK"/"DAFTAR" `md:` → `sm:` (`auth-panels.tsx:154`, hilang di 640–767); (d) `/daftar/verifikasi` ≥ 1024: `AuthShell` tanpa panel tetap memasang grid dua kolom → isi terdesak ke kiri tanpa logo; (e) fokus tidak pindah ke isian kata sandi/persetujuan yang salah (`Controller` tanpa `field.ref`) — di `/reset-password` pengguna pembaca layar tidak mendapat kabar apa pun; (f) tombol Google tanpa state loading; (g) chip aturan kata sandi hanya dibedakan warna titik (desain 3c memakai ✓/○); (h) baris sesi panel "Akun aktif" di 360: ikon tertinggal di kiri, teks rata tengah. Sumber: verifikasi pemilik A-19b (w700) dan H-11 langkah 5 (24 Okt). Di luar C-08: ukuran 14 px pesan utama panel sukses (keputusan desain pemilik).
- [ ] Saat S5/S6: perketat tes skip link — redaksi ketat ("elemen pertama di dalam `#konten-utama`") menunggu konten nyata.
- [ ] **H-11 berjalan** (mulai 24 Okt). ✅ Langkah 1 bagian Production (login di iPhone → `/belajar`). ✅ Langkah 2 di **iPhone 13 Safari** — tanpa scroll horizontal; ✕ menu `/masuk`/`/daftar` menutup; halaman terkunci di belakang menu tamu; form tetap terlihat saat keyboard muncul; tombol 👁 berfungsi; bottom nav `/belajar` aman dari garis home; isi drawer akun bisa digulir dengan ✕ tetap di atas; target sentuh nyaman; gerakan kembali wajar; Turnstile kunci asli selesai. Bagian DevTools 360/768/1280 dicakup screenshot A-19b (kode sama — sejak PR #69 hanya docs yang masuk). ✅ Langkah 5: layar auth vs checklist 17d — default, hover, focus terlihat, form kosong/terisi, error server, terkirim, teks dasar 16 px (input 16 px juga mencegah zoom iOS), alur keyboard lolos; celah → C-07 (kontras) dan C-08 (disabled tanpa fokus, loading Google, fokus ke error, chip hanya warna). ✅ V-09: 90 commit `main` + 75 ref PR (termasuk branch yang sudah dihapus) dipindai dengan pola secret spesifik (Resend, `GOCSPX-`, API key Google, secret Turnstile asli, JWT Supabase, token Sentry/GitHub, kunci privat, hex 64, URL Postgres bersandi) — nihil; satu-satunya `.env*` yang pernah di-commit `.env.example`; `.env`, `.env.local`, `.env.binzi-dev` ter-ignore. Perintah grep di kartu H-11 menghasilkan ribuan baris (kata "password" di kode auth), jadi dipakai pola spesifik. ✅ V-04 di Production (24 Okt, akun MEMBER): `/cms` → halaman "Akses ditolak", `/api/cms/ping` → JSON 403 `{"error":{"code":"FORBIDDEN"}}` (kode `FORBIDDEN` hanya dibuat `ForbiddenError` berstatus 403, `src/lib/errors.ts:61`). Sisa: langkah 1 bagian localhost, langkah 3 (login Google tertaut di localhost), dan V-10 (lokal, kunci uji Turnstile) — **bisa dikerjakan** sejak C-05 (28 Okt), di DB lokal; V-07 setelah A-17.
- [ ] **Kandidat tes flaky:** [w360] `e2e/layout/menus-drawers.spec.ts:120` "MEMBER: bentuk & perilaku menu akun" gagal 1× dalam run penuh lokal 24 Okt (CI belum pernah). Pesan errornya hilang: run berikutnya menimpa `test-results/` dan laporan HTML. Tidak bisa direproduksi (5/5 terisolasi, 80/80 urutan berkas). Bila gagal lagi — lokal atau CI — salin blok `Error:` + Expected/Received **sebelum** menjalankan ulang, lalu bawa ke Claude chat. CI `retries: 0`, jadi tes flaky bisa memerahkan PR mana pun.
- [ ] **Kandidat tes flaky — siteverify Turnstile** (C-01, 26 Okt; **terulang 21 Nov** di [w1280] tes yang sama pada run lokal S5-03, CI hijau — Pembaruan 21 Nov): run penuh lokal pertama gagal 1× di [w360] `e2e/layout/axe.spec.ts:229` "EDITOR: /cms dan (w360) drawer CMS terbuka" — `signInViaApi` (`e2e/fixtures.ts:161`) menerima 500 `{"message":"Something went wrong","code":"UNKNOWN_ERROR"}`; terisolasi lolos, run penuh kedua dan CI hijau. Penyebab (ditelusuri di Claude chat): pesan itu bukan dari kode BINZI, melainkan `catch` plugin captcha Better Auth (`plugins/captcha/index.mjs`) yang mengubah pengecualian apa pun menjadi 500; satu-satunya pemicu yang masuk akal adalah panggilan `siteverify` Cloudflare (batas 10 detik; respons kosong/error → "CAPTCHA service unavailable"). Harness e2e sengaja menjalankan siteverify sungguhan (`e2e/env.ts:58`), jadi setiap tes yang login atau daftar lewat API bergantung jaringan ke Cloudflare. Bila terulang: salin blok error, cari baris `[WebServer]` berisi "CAPTCHA service unavailable" di output run itu (konfirmasi penyebab), lalu re-run. Akibatnya job `e2e` (`retries: 0`) bisa memerahkan PR mana pun saat Cloudflare tersendat; bila sering, opsinya stub siteverify lokal lewat `siteVerifyURLOverride` di harness — konsekuensinya siteverify tidak lagi diuji sungguhan. Di Production jalur yang sama memberi pengguna 500 `UNKNOWN_ERROR`: cek tampilan form untuk kode ini saat kartu UI auth berikutnya ditulis (tidak mendesak).
- [ ] Cek pasca C-01 (bila belum dilakukan di Preview PR #77): `/daftar` dengan email tak valid dan sandi pendek → pesan validasi tampil (validasi klien memakai zod 4.6.6).
- [x] Scrim menu ponsel tamu — dicek di iPhone 13 Safari (24 Okt): saat menu terbuka halaman di belakangnya terkunci (tidak tergulir), jadi yang terlihat selalu tertutup scrim. Potongan di screenshot full-page `tamu-menu-terbuka-w360` adalah artefak tangkapan (halaman direkam lebih panjang dari viewport).
- [x] **Cek run terjadwal pertama workflow Cron** — selesai 20 Okt: Cron #2 (pemicu `schedule`) dibuat 22.53 UTC 19 Okt, ±3,5 jam setelah jadwal 19.17 UTC (insiden GitHub Actions 19 Okt sejak 15.49 UTC), hijau (workflow hanya hijau bila status persis 200). Run terjadwal berikutnya 22 Okt 19.17 UTC (23 Okt 02.17 WIB). Bila run hilang atau telat, cek riwayat insiden GitHub dulu sebelum menyimpulkan workflow bermasalah; run merah → tabel kegagalan di catatan "Cron & health". **Cron #3** (terjadwal 22 Okt 19.17 UTC): dibuat 22.17 UTC — telat 3 jam tanpa insiden — hijau. GitHub tidak menjamin waktu run terjadwal; keep-alive tetap aman selama run tidak hilang. `*/3` berlaku pada tanggal: run berikutnya 25, 28, 31 Okt lalu 1 Nov (31 dan 1 berurutan).
- [ ] Frekuensi keep-alive mengikuti PRD §10.5 (tiap 3 hari). Dokumentasi Supabase menyebut beberapa request per hari biasanya cukup; bila project pernah ter-pause atau run terjadwal sering dibuang GitHub, ubah ke harian lewat revisi PRD (catatan keputusan kartu A-18).
- [x] Region fungsi Vercel: request Production diterima di sin1 tapi fungsinya berjalan di **iad1** (Washington, D.C., region bawaan) — terlihat di `x-vercel-id` dan Vercel Logs, 18 Okt. **binzi-dev ternyata di Singapura** (`aws-0-ap-southeast-1.pooler.supabase.com`, terbaca dari baris target `*:binzi-dev`, 28 Okt) — jadi sekarang pun setiap query Production menyeberang Pasifik (iad1 → Singapura), bukan hanya nanti saat binzi-prod. Samakan region fungsi Vercel ke Singapura (Settings → Functions; cek ketersediaannya di paket Hobby) — bisa dikerjakan kapan saja, tidak perlu menunggu binzi-prod. **9 Nov:** paket Hobby boleh memilih satu region (dokumentasi Vercel); kini **wajib sebelum gladi resik**, karena navigasi ke `/belajar` terasa macet (bagian "/belajar lambat", Pembaruan 9 Nov). **10 Nov: selesai** — fungsi kini di sin1; `belajar?_rsc` 1,64 s → ±0,12 s, `get-session` 1,2 s → ±0,08 s (Pembaruan 10 Nov).
- [x] **Sebelum sesi A-19:** Docker Desktop & versi Postgres — selesai 19 Okt: Docker Desktop 20.10.11 (tua, tetapi cukup untuk `e2e:db`; perbarui bila container bermasalah), Postgres binzi-dev **17.6**, dicek lewat SQL `show server_version;` di SQL Editor — bukan menu Settings → Infrastructure seperti arahan semula (pelajaran (aaa)).
- [x] **Setelah PR A-19 di-merge:** daftarkan check `e2e` sebagai required status check — selesai 20 Okt bersama aturan branch `main` (lihat posisi).
- [x] **Untuk sesi A-19b:** DOM `/cms` memuat dua `<nav aria-label="Menu CMS">` sekaligus — sidebar (`cms-sidebar.tsx`, tampil ≥ 1024) dan rel (`cms-rail.tsx`, 640–1023); yang tidak sesuai lebar `display: none`. Nav ketiga (drawer ponsel, `cms-mobile-bar.tsx`) hanya ada saat drawer terbuka. `page.locator('nav[aria-label="Menu CMS"]')` cocok dua elemen (strict mode gagal), `getByRole` hanya menghitung yang terlihat — locator & asersi per lebar menyasar nav yang terlihat. Branch uji mutasi A-19b dibuat dari branch PR, bukan `main` (pelajaran (bbb)). Terpakai di PR #69 (`visibleCmsAccountTrigger`).
- [ ] Runner CI: label `ubuntu-latest` mulai bermigrasi ke Ubuntu 26 sejak 19 Okt (anotasi di setiap run). Belum berdampak per 20 Okt; bila CI tiba-tiba merah di langkah instal, Playwright, atau service Postgres tanpa perubahan kode, cek ini dulu (opsi: pin `ubuntu-24.04`).
- [ ] Chore: `TURNSTILE_TEST_SITEKEY` di `src/components/shared/auth/auth-config.ts` berisi `1x0000000000000000000000000000000AA` — itu **secret** uji (35 karakter). Sitekey uji yang benar `1x00000000000000000000AA` (dokumentasi Cloudflare "Testing", dicek 19 Okt). Fallback ini hanya dipakai di development tanpa `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, jadi tidak pernah terlihat (`.env.local` selalu terisi). Ganti konstanta dan tambahkan tes yang membedakan sitekey dari secret.
- [ ] Halaman 403 (`src/app/forbidden.tsx`): kelas `min-svh` bukan utility Tailwind (yang benar `min-h-svh`), jadi isi tidak berada di tengah vertikal. Copy & tata letak halaman itu memang sementara — perbaiki bersama chore kecil berikutnya atau saat state error didesain.
- [x] **Verifikasi A-16b di Production** — selesai 17 Okt: login email + Turnstile kunci asli lolos (MEMBER → `/belajar`, EDITOR → `/cms`), widget lolos di `/masuk`, `/daftar`, `/lupa-password`, tanpa rollback. Login Google tidak dapat diuji (item di bawah). Kriteria konsol yang benar ada di catatan "Header keamanan".
- [x] **Hapus akun uji `a16b.editor@example.com`** — selesai 17 Okt (sisa `%@example.com` = 0).
- [ ] **Login Google di Production belum bisa dipakai:** client OAuth "BINZI Web (dev)" hanya punya redirect URI `http://localhost:3000/api/auth/callback/google`, dan Production memakai client yang sama → tombol "Masuk dengan Google" di `https://binzi.vercel.app` berakhir di `Error 400: redirect_uri_mismatch`. Tidak mendesak (belum ada pengguna nyata). Selesaikan di H-03 (redirect URI domain), lalu uji login Google di Production dengan konsol terbuka — sisa verifikasi A-16b. Opsi lebih awal: tambah `https://binzi.vercel.app/api/auth/callback/google` (consent screen Testing → hanya test user). Menjelang rilis: client OAuth terpisah untuk prod.
- [ ] Chore kecil: zod `jitless` (`globalConfig.jitless`, mis. `z.config({ jitless: true })`) agar probe `allowsEval` tidak lagi memicu pelanggaran CSP di halaman form (dokumen BINZI tanpa pelanggaran CSP; derau iframe Turnstile tetap ada karena di luar kendali BINZI); sekalian tambah asersi jumlah header (5) di `src/config/security-headers.test.ts` — `Object.fromEntries` menyamarkan header berkunci ganda.
- [ ] Bila foto profil Google (`users.image`) ditampilkan (mis. `/profil`, S5): tambahkan domain gambar Google ke `img-src` CSP (§12.5). Sekarang tidak ada gambar dari host luar.
- [x] Cek HSTS setelah PR #58 — 17 Okt: satu baris `max-age=63072000; includeSubDomains; preload` (header bawaan Vercel tidak ganda). Dicek ulang setelah PR #59: tetap satu.
- [x] Hapus akun uji `a16.editor@example.com` — selesai 17 Okt. (Akun `a16b.editor` dari A-16b: item tersendiri di atas.)
- [ ] Saat kartu S1/S2 pertama kali memuat media dari R2 di peramban: tambahkan domain R2 ke `img-src`/`media-src` CSP (§12.5 v1.5) di kartu itu — sekarang `media-src 'self'` dan `img-src 'self' data:`.
- [ ] Saat S1 membangun pratinjau CMS (19d, `/cms/konten/{id}`): tinjau ulang opsi (d) CSP — nonce di area login (Q45). Kartu itu wajib memverifikasi perilaku header ganda proxy + `next.config` atau mengecualikan area login dari `source` (koreksi di `csp.md`).
- [x] **Hapus akun uji `@example.com` di binzi-dev** — selesai 17 Okt: akun a15.*, q44.*, a14b.*, dan chore-* dihapus (sisa 0). Sandi yang sempat tertulis di PR #56 dan #55 tidak lagi berlaku. Untuk PR berikutnya yang membuat akun uji: ulangi pembersihan setelah merge (cara di catatan "Akun uji").
- [x] **Chore `POST_LOGIN_DEFAULT_PATH`** → `/belajar`, termasuk tombol "Daftar dengan Google". Selesai 16 Okt (PR #54).
- [ ] Cek Production setelah merge PR #53: login di `https://binzi.vercel.app` → header member muncul di `/`. Sejak PR #54 login mendarat di `/belajar` — buka `/` secara manual.
- [x] **Chore lebar isi desktop** — satu pembungkus `PageContainer` (isi maks 1200, padding 16/28/40 di luarnya) untuk header, footer, dan halaman. Selesai 16 Okt (PR #55).
- [x] Revisi kartu A-15 (+ PRD v1.4). Selesai 16 Okt.
- [x] **Sesi agent A-15** — selesai 17 Okt (PR #56).
- [x] Revisi kartu A-15 sebelum sesi (tinjauan 15 Okt) — selesai 16 Okt: rute menu dijawab PRD v1.4 Q42, Audit log Q43, sidebar berkelompok per peran, topbar (breadcrumb saja), blok user + label peran, Keluar lewat menu blok user, ambang 640/1024, drawer pola A-14a, `/cms` hanya judul per peran, angka target tepi isi, pelajaran (a)–(r). Kartu boleh menambah baris `/cms/quiz` di `rbac.ts`.
- [x] **Verifikasi & merge PR #53 (A-14b).** Selesai 15 Okt: Preview Ready (pesan "has not been deployed" di PR sudah usang); selisih commit = rebase lokal tanpa push; visual cocok dengan 13a/13d/8e/8t kecuali lebar isi desktop (item tersendiri); HP nyata, 768, cabut sesi → `/masuk?next=%2Fbelajar` lolos; temuan dropdown 640–1023 → `8a10b61`.
- [x] **Sisa verifikasi A-13 (setelah PR #40).** Selesai 10 Okt: reset dengan tautan asli mencabut sesi lain dan token sekali pakai; banner akun belum terverifikasi + kirim ulang; lupa password 4× → "satu jam"; `?next=` eksternal → `/`; `?error=` tak dikenal → satu pesan Google tetap; pengalihan saat sudah masuk; curl tanpa captcha → 400 `MISSING_RESPONSE`; kunci 5× (5× 401 lalu 429, email baru); alur keyboard saja; visual 360/768/1280/1440. Temuan: banner error hilang sendiri → PR #43.
- [x] **Env Vercel (temuan PR #39):** selesai 9 Okt (Production terverifikasi; penyebab error setelah perbaikan pertama: `MAIL_TRANSPORT` diisi `LOG` huruf besar). Catatan aslinya: log build Preview menunjukkan `NEXT_PUBLIC_APP_URL` kosong di Preview. Di Vercel → Settings → Environment Variables, pastikan semua env yang dibutuhkan dicentang untuk **Preview dan Production** tanpa batasan branch (`NEXT_PUBLIC_APP_URL`, `MAIL_TRANSPORT=log`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY` (kunci uji di Preview), `BETTER_AUTH_SECRET`, `DATABASE_URL`, dst.). Lalu **redeploy** (nilai `NEXT_PUBLIC_*` ditanam saat build) dan buka `/masuk` & `/daftar` di URL Preview dan di `https://binzi.vercel.app`.
- [ ] Tes env A-02 dibuat tidak bergantung pada env mesin (temuan A-03): beri objek env eksplisit atau bersihkan variabel relevan sebelum tiap tes.
- [x] Bila `.env.local` sudah berisi password DB Supabase saat A-02: reset password DB di Supabase.
- [ ] (Dicek 2 Nov: `git ls-files .githooks` **kosong** dan tidak pernah ada di riwayat — perlindungan atribusi kini hanya `attribution` kosong di `.claude/settings.json` + aturan `CLAUDE.md`; pesan commit PR #101 bersih. Masuk kartu penyederhanaan.) Pastikan `git ls-files .githooks` menampilkan `.githooks/commit-msg` dengan mode `100755` (hook pembersih atribusi AI).
- [x] Setelah 30 Sep 2026: naikkan `next` ke **16.3.7** (rilis keamanan) — kemungkinan datang lewat PR Dependabot; merge bila CI hijau.
- [x] Saat H-08/H-10: set **`MAIL_TRANSPORT=log`** dan **`NEXT_PUBLIC_APP_URL=https://<project>.vercel.app`** di Vercel (Preview & Production) — keduanya wajib di luar development, tanpa itu deploy gagal start. ⚠️ PR #39 menunjukkan `NEXT_PUBLIC_APP_URL` belum ada di Preview — lihat item env Vercel di atas.
- [x] Uji Production setelah env (selesai 10 Okt): masuk dengan akunmu di `https://binzi.vercel.app/masuk` (membuktikan pasangan site key & `TURNSTILE_SECRET_KEY` asli), lalu lupa password → tautan di Vercel Logs harus mengarah ke `https://binzi.vercel.app`. Buka juga URL Preview: Turnstile berlabel "For testing only", tombol Google tersembunyi.
- [ ] Copy /lupa-password "Masuk dengan Google sebelumnya? Akun itu tidak punya password — lanjutkan dengan Google" tidak akurat: verifikasi 10 Okt membuktikan reset bisa membuatkan password untuk akun yang hanya memakai Google. Putuskan copy baru (atau biarkan) — tidak mendesak, bisa digabung dengan perubahan copy lain.
- [ ] H-04 R2 (bucket dev & prod, token dev) sebelum mulai A-17; lalu isi `R2_*` di `.env.local` dan Vercel. **Tertahan per 24 Okt:** belum ada metode pembayaran untuk Cloudflare. *(3 Nov: batas keputusan Kam 12 Nov untuk video demo — jalur cadangan `public/` bila R2 belum aktif.)* Tidak mendesak — S1-01…S1-04 dan S1-08 tidak butuh R2. **Titik cek setelah S1-04:** bila masih tertahan, bahas alternatif penyimpanan (keputusan level PRD §9.2/§10.3).
- [ ] Kunci versi Node: `.nvmrc` + `engines.node` di package.json, sama dengan CI & Vercel. Node lokal sudah dinaikkan ke 24 (sebelumnya v20.19, sudah EOL → peringatan EBADENGINE dari vitest). `npm run user:role` butuh Node ≥ 22.9 (`--env-file-if-exists`) — alasan tambahan mengisi `engines.node`.
- [ ] Kartu "pembaruan toolchain" setelah Fase 0: TypeScript 7, ESLint 10, `@types/node` (major yang di-ignore Dependabot) + penguncian versi Node.
- [ ] Kartu "pembaruan token": tambah `success-tint-line` (garis banner sukses sementara `border-success`, usulan A-06) + warna garis di atas `ink-surface` (pil "Ditinjau ahli gizi ber-STR aktif" dan pemisah footer tidak terlihat karena garis & latar sama-sama dipetakan ke `ink-surface`; ditemukan di A-14a, PR #46) + temuan desain lain.
- [x] Gambar desain yang gagal dibaca agent (7a, 28e): dicek 16 Okt — di repo keduanya PNG valid (1283×826 dan 1541×502), `file` tidak menemukan masalah. Penyebab gagal baca bukan format berkas; bila terulang, catat konteks sesinya (mis. setelah compaction).
- [ ] `public/brand/foto-pundra-face.jpg` (juga salinannya di `docs/design/source/`) sebenarnya **PNG** 640×640 RGBA, 710 KB, berekstensi `.jpg`. Ganti nama ke `.png` atau konversi ke JPEG asli sebelum dipakai (S4 blok peninjau, S6 Tanya Ahli Gizi).
- [x] Saat A-13: `src/components/ui/password-rules.ts` mengimpor `passwordSchema`/`PASSWORD_MIN_LENGTH` dari `src/modules/auth/schema.ts` (sumber tunggal sejak A-09). (PR #39)
- [ ] Chore: `src/components/ui/pagination.tsx` mengimpor `PAGE_SIZE` dari `src/lib/pagination.ts` (sumber tunggal sejak A-08).
- [x] → **C-06** (PR #92). Chore: alias `@/` di `vitest.config.ts`, lalu ganti impor relatif (`../../db/schema`, `../../lib/...`) di `src/modules/**` menjadi `@/`. Sejak A-13 juga berlaku untuk `src/components/shared/auth/**` dan `src/components/ui/password-rules.ts` (impor relatif karena alias belum ada di Vitest). Tanpa alias, `page.tsx` (impor `@/`) tidak bisa dites di Vitest (PR #54).
- [x] → **C-06** (PR #92). Setelah A-09: aturan ESLint yang melarang impor `@/db` dari luar `src/modules/**` dan `src/db/**` (pengecualian: adapter Better Auth di `src/lib/auth.ts`). Sejak A-18 (PR #60): `src/app/api/health/route.ts` dan `src/app/api/cron/keep-alive/route.ts` mengimpor `@/db` sebagai titik komposisi → masuk daftar pengecualian. Sejak C-05: `drizzle.config.ts` dan `scripts/` mengimpor `src/db/local-guard.ts` / `src/db/binzi-dev-target.ts` (modul murni tanpa koneksi) secara relatif — aturan C-06 tidak boleh memerahkannya. Kartu direvisi 30 Okt: batas hanya `src/**`, impor dinamis ikut dibatasi (`no-restricted-syntax`).
- [ ] Sisa C-06 (30 Okt): 12 impor side-effect `import "../ui/test-env";` / `import "../../ui/test-env";` di berkas tes komponen masih relatif — pola kartu C-06 hanya mencakup `from "…"` dan `import("…")`. Tujuh di `src/components/shared/auth/**`, lima di `src/components/shared/*.test.tsx`. Tidak berbahaya, tetapi README modul kini menyatakan konvensi `@/` juga berlaku di `src/components/**`. Tidak diikutkan ke C-08/C-08b (tinjauan 2 Nov, demi lingkup) — jadikan satu chore kecil. Catatan asli: bisa ikut kartu C-08 (menyentuh `src/components/shared/auth/**`) saat kartunya ditinjau, atau satu chore kecil. Sekalian: komentar blok batas DB di `eslint.config.mjs` dan README modul menyebut `scripts/**` **dan** `e2e/**` membuat koneksi "lewat `createDb`" — hanya benar untuk `scripts/set-role.ts`; `e2e/db-setup.ts` memakai `postgres` + `drizzle()` langsung.
- [ ] Integrasi pelaporan error asli ke Sentry di route/server action sebelum `toErrorResponse()` (aturan di `src/modules/README.md`) — sebelum route API fitur pertama. **24 Okt:** S1-01 menjadi route API fitur pertama dengan aturan sementara `console.error` sebelum `toErrorResponse()` (SDK Sentry belum terpasang — `.env.example`: "required once the Sentry integration lands"). Integrasi Sentry (SDK, CSP `connect-src`/tunnel, source map dengan `SENTRY_AUTH_TOKEN`) jadi chore tersendiri sebelum pengguna nyata.
  Saat integrasi: hanya error tak terduga (5xx) yang dilaporkan ke Sentry; error domain 4xx (401/403/404/409/422) tidak dilaporkan dan di log cukup satu baris tanpa stack trace.
- [x] Konflik peer npm better-auth ↔ @babel/core@7 diselesaikan dengan overrides (PR #25) — lihat catatan keputusan.
- [ ] Chore: `src/db/index.ts` dibuat lazy (`getDb()`) agar route tidak perlu impor dinamis seperti `src/lib/auth.ts` (A-09). Sejak A-14b, build CI butuh `DATABASE_URL` dummy karena `/belajar` mengimpor `src/db` (cek keberadaan env dijalankan saat modul dievaluasi waktu build); setelah `getDb()` lazy, dummy itu bisa dihapus dari `ci.yml`.
- [x] ✅ **A8 S5-06** (#158, 30 Nov): ubah peran dan nonaktifkan mencabut semua sesi dalam transaksi yang sama. Catatan asal — kartu manajemen user (ubah role): WAJIB mencabut semua sesi user tersebut — masa sesi (30 hari/8 jam) ditetapkan saat sesi dibuat. CLI `user:role` (A-12) sudah melakukannya dalam satu transaksi — pakai ulang logikanya.
- [x] Enumerasi lewat sign-up ditutup di A-10 (`requireEmailVerification` + `customSyntheticUser`, respons identik).
- [x] baseURL Preview mengikuti `VERCEL_BRANCH_URL` (A-10). Callback Google OAuth untuk Preview diputuskan di A-11.
- [ ] Chore: format Prettier — drift jauh lebih luas dari `schema.test.ts`: 76 berkas di `src/` tidak lolos `prettier --check` di `main` per 17 Okt (CI tidak memeriksanya, `npm run check` juga tidak). Satu PR chore `npm run format` lalu tambah `prettier --check` ke CI — atau putuskan Prettier tidak dipakai dan hapus skrip `format`. Kerjakan di antara kartu (menyentuh banyak berkas → konflik dengan branch kartu yang terbuka).
- [x] Saat A-13: halaman tujuan tautan verifikasi & reset (`callbackURL`/`redirectTo`), tampilan kode error `TOKEN_EXPIRED`/`INVALID_TOKEN`, dan form mengirim token Turnstile lewat header `x-captcha-response`. (PR #39)
- [ ] Sebelum pengguna nyata: H-07 Resend + `MAIL_TRANSPORT=resend` di Vercel Production. Dengan transport `log`, tautan bertoken tercetak di log Vercel.
- [x] ✅ **A8 S5-06** (#158, 30 Nov): `users.last_login_at` diisi di `session.create.after`. Catatan asal — `users.last_login_at` belum diisi saat login (opsional, catatan PR #25).
- [ ] Sebelum rilis (§14.9 "uptime monitor"): pasang uptime monitor gratis ke `/api/health` (A-18) di domain final setelah H-03.
- [ ] Pembersihan tabel `rate_limits`: §11 menandai index `expires_at` "dibersihkan lewat cron", tetapi job-nya tidak ada di tabel §10.5. Bucket per IP+email hanya dihapus saat login sukses, jadi baris dari percobaan gagal menumpuk. Putuskan saat menambah job terjadwal berikutnya (mis. `purge-accounts`) — di luar lingkup A-18.
- [x] Advisory braces GHSA-vfj7-8cjw-p6xm — entri dihapus di PR #70 (24 Okt): `npm audit` tidak lagi melaporkannya.
- [ ] `id_token` Google masih tersimpan plaintext (`encryptOAuthTokens` hanya mencakup access/refresh token). BINZI tidak memakainya setelah login → kosongkan lewat `databaseHooks.account` create/update.before.
- [x] Saat A-13: copy untuk kode `account_not_verified` (usulan di PR #29) dan `email_not_verified`; tombol Google disembunyikan di Preview (provider nonaktif di sana). (PR #39)
- [x] Cek aturan branch `main`: tombol Squash and merge aktif walau CI merah (PR #36). Selesai 20 Okt — penyebabnya `main` tanpa aturan sama sekali; aturan klasik dibuat (lihat posisi).
- [ ] Chore kosmetik: hapus `--env-file-if-exists=.env` dari script `user:role` (repo tidak punya `.env`; pesan "not found" muncul dua kali).
- [x] Guard layout `(learn)` kini bisa diuji (`/belajar/page.tsx` ada sejak PR #53): cabut sesi lewat `user:role`, refresh `/belajar` → harus ke `/masuk?next=%2Fbelajar`. Termasuk dalam verifikasi PR #53.
- [x] **Chore (temuan A-13): callbackURL hook A-11** untuk email verifikasi yang dikirim server saat `account_not_verified` masih `"/"` → ganti ke `/daftar/verifikasi` (konstanta di `src/components/shared/auth/constants.ts`). Sekarang pengguna yang membuka tautan itu mendarat di beranda tanpa pesan. Catatan: `sendOnSignIn` tidak aktif — kirim ulang saat login lewat tombol di banner `/masuk`. (PR #41)
- [x] Chore: `extendTailwindMerge` dengan token tema BINZI (`rounded-control`, warna & ukuran kustom). Tanpa itu, override kelas lewat `cn()` pada utility kustom bisa kalah diam-diam oleh urutan stylesheet (ditemukan di PR #40: `rounded-[8px]` kalah dari `rounded-control`). Selesai di PR #44 (lewat `createCn` dari paket `cn`, tanpa dependensi baru).
- [ ] Opsional: hapus override `[--radius-control:8px]` di `expired-link-panel.tsx` (PR #40). TOKENS menetapkan radius tombol 8–10, jadi `rounded-control` (10px) sudah sah; pengecualian lokal demi selisih 2px dari mock tidak sepadan. Sejak PR #44, bila tetap ingin 8px, cukup `rounded-[8px]` biasa.
- [x] A-19 (E2E) — diserap kartu A-19 revisi 19 Okt (bagian 4c & 4e). Catatan aslinya: wajib mencakup `/reset-password` tanpa token, `?token=palsu` + submit, dan alur reset penuh dengan tautan asli — rute dinamis ini tidak dirender saat build, jadi CI tidak menangkap crash-nya (kasus PR #39). Juga: pengguna yang sudah login membuka `/masuk` dan `/daftar` → `/belajar` (pengalihan di `page.tsx`; sejak PR #54 hanya dibuktikan manual, karena Vitest tanpa alias `@/` tidak bisa merender halaman). Juga pendaratan per peran (Q44, PR #57): login tanpa `?next=` → MEMBER `/belajar`, EDITOR+ `/cms`; dengan `?next=` sah → `next` menang.
- [ ] Chore: satukan sumber `googleEnabled` — ekspor dari `src/lib/auth.ts`, lalu `src/components/shared/auth/auth-config.ts` mengimpornya (sekarang aturannya digandakan dengan komentar penunjuk).
- [ ] Ditunda dari A-13: state "akun Google ditautkan" (3c) — callback OAuth tidak membawa sinyal linked/baru; butuh perubahan di luar layar auth.
- [ ] Sebelum rilis, bersama halaman S&K & Kebijakan Privasi: persetujuan saat daftar hanya dicek di klien dan **tidak tercatat di server** (PRD §11 tidak punya kolomnya). Putuskan apakah bukti persetujuan disimpan (mis. versi S&K + waktu) — PRD R-11 meminta persetujuan eksplisit (UU PDP). Jalur daftar lewat Google hanya memakai kalimat pasif "Dengan masuk, Anda menyetujui…". Tautan S&K/Kebijakan Privasi di layar auth masih `<span>`.
- [x] Revisi PRD (§7.1): D-08 dan D-09 diserap di PRD v1.4 (Q41).
- [ ] Sebelum S2: putuskan D-07 — tujuan final bottom nav area belajar dan tab tablet 8t (A-14b memasang tujuan sementara).
- [ ] Sebelum S2: `/daftar` membaca `?next=` (sekarang hanya `?error=`; dicatat di PR #54). Tanpa itu, pengguna yang mendaftar dari tengah alur (gerbang 7c, LoginModal 2c) mendarat di `/belajar`, padahal 3c dan §7.4 A menuntut kembali ke halaman asal. Jalur email juga kehilangan tujuan: tautan verifikasi → `/daftar/verifikasi` → "Mulai belajar" → `/belajar`.
- [ ] Footer: ikon media sosial belum dipasang (akun & URL belum ada); tautan kategori artikel ditambahkan di S4 setelah K-04.
- [x] **Chore pendaratan staf (Q44)** — selesai 17 Okt (PR #57): `/masuk/lanjut` + `landingPathForRole`. A-19 menguji pendaratan per peran.
- [x] ~~Sebelum S1: model data "Perlu revisi"~~ — diputuskan 24 Okt: `NEEDS_REVISION` + kolom catatan (item PRD v1.6); diterapkan di S1-08 versi lengkap setelah demo. Versi demo S1-08 (9 Nov) tanpa `NEEDS_REVISION`.
- [ ] Chore: varian gelap di komponen Avatar (`src/components/ui/avatar.tsx`) — **jatuh tempo** (A-15 selesai). Gaya `bg-text text-surface` diberi lewat `className` di 4 tempat A-14b (header member, menu akun) dan 4 tempat A-15 (blok user sidebar, avatar rel, avatar bar ponsel, kartu user drawer). Sekalian luruskan komentar di `src/components/cms/cms-mobile-bar.tsx` yang menyebut scrim tetap bisa dijangkau — panel setinggi layar menutupinya bila isi lebih tinggi dari layar (sama seperti drawer akun A-14b); agent membaca komentar sebagai kebenaran.
- [ ] Cek jumlah PR terbuka: per 8 Okt ada 6 PR terbuka; per 9 Okt (sebelum merge #40) 5; per 12 Okt 6 (termasuk #53). Bila 5 di antaranya Dependabot, batas version update penuh (lihat catatan "Batas 5 PR Dependabot"; PR keamanan tidak tertahan — koreksi 9 Nov). Per 9 Nov: 4 PR Dependabot terbuka (#121, #122, #123, #125).
- [ ] Koreksi kartu A-14b (commit docs kecil, tidak mendesak): "teks lebih tebal" untuk item aktif keliru (Lato tanpa 600 → diam & aktif sama-sama 700), dan "nama, email, dan inisial" menjadi "nama dan email" (prop `initial` sengaja tidak dibuat). Keduanya sudah tercatat di PR #53.
- [x] *(Dicek 21 Nov: sudah ada sejak S1-01 — `course/schema.ts:56–57` menolak `kursus-saya` dan `nilai`, `lesson/queries.ts:183` mencadangkan `final-quiz`.)* → **S1-01** (kursus) & **S1-02** (materi). Saat kartu CMS kursus (S1): validasi slug menolak kata yang bentrok dengan rute statis — slug kursus `kursus-saya` dan `nilai` (bentrok dengan `/belajar/kursus-saya`, `/belajar/nilai`), slug materi `final-quiz` (bentrok dengan `/belajar/{slug}/final-quiz`). Segmen statis selalu menang, jadi kursus/materi dengan slug itu tidak akan pernah bisa dibuka.
- [ ] Saat S2/S5: tinjau `getActiveAccountItem` (`src/components/shared/nav-items.ts`) — Dashboard menyala untuk `/belajar` dan semua `/belajar/**` selain Kursus Saya & Nilai Saya, termasuk ringkasan kursus `/belajar/{slug}`. Keputusan implisit agent, tidak tercatat di "Keputusan & asumsi" PR #53.
- [ ] Dokumen masih menyebut ClickUp sebagai pelacak (`docs/tasks/README.md` "Status dilacak di ClickUp", baris "Tag/Judul ClickUp" di setiap kartu, `clickup-import-fase-0.csv`, `URUTAN-KERJA.md`). Rapikan saat revisi dokumen berikutnya — tidak mendesak.
- [ ] Repo GitHub `adiynsyah/binzi` berstatus **publik** (terlihat 12 Okt) — PRD, desain, `CLAUDE.md`, dan isi PR terbaca siapa pun. Pastikan memang disengaja.

## Keputusan & catatan dari diskusi yang belum ada di PRD

- **Styling:** CSS + Tailwind v4, **tanpa SCSS** (Tailwind v4 tidak dirancang untuk preprocessor). CSS khusus pakai CSS Modules.
- **Mode gelap:** BINZI hanya mode terang. Blok warna `.dark` & `--chart-*` dihapus, tapi `@custom-variant dark (&:is(.dark *))` wajib dipertahankan agar kelas `dark:` shadcn tidak aktif di perangkat bermode gelap.
- **Cincin fokus:** section gelap (`ink-surface`: Tanya Ahli Gizi, footer) harus meng-override `--focus-ring` ke `var(--surface)`.
- **Cara kerja agent:** per fitur (vertical slice): kontrak (Zod/DTO) → server → UI.
- **CI:** env dummy (`NEXT_PUBLIC_APP_URL`, `MAIL_TRANSPORT=log`, dan sejak A-14b `DATABASE_URL=postgresql://ci:ci@localhost:6543/ci`) hanya di step build; `next typegen` sebelum typecheck; `next-env.d.ts` tidak di-commit. `DATABASE_URL` dibutuhkan karena `/belajar` adalah rute pertama yang mengimpor `src/db`; `/belajar` tetap ƒ dan tidak ada koneksi DB saat build (dibuktikan dengan build lokal ber-env persis CI).
- **Blok `nextjs-agent-rules`** (ditulis otomatis Next 16) dipertahankan di `CLAUDE.md`.
- **Backup database (Fase 1.5):** PRD §10.5 menjalankan `pg_dump` lewat API route — tidak jalan di Vercel serverless. Jalankan `pg_dump` di runner GitHub Actions lalu unggah ke R2. Wajib berjalan + uji restore sebelum pengguna pertama mendaftar (data disimpan jangka panjang, Q39).
- **CSP (Q45, PRD v1.5 §12.5, `docs/decisions/csp.md`):** diputuskan 17 Okt — opsi **(b+)**: satu `Content-Security-Policy` ditegakkan di semua rute lewat `next.config.ts` (`'unsafe-inline'` untuk skrip & gaya, `script-src-attr 'none'`, tanpa `'unsafe-eval'` di production; `'unsafe-eval'` hanya development, sumber toolbar Vercel hanya bila `VERCEL_ENV=preview`). Halaman publik tetap ISR. Pertahanan XSS konten kaya tetap §12.3 — untuk konten terbit, (b+) dan (d) sama-sama bergantung padanya. Proxy **tidak** dipakai untuk nonce: proxy adalah guard login yang mengalihkan setiap request tanpa cookie ke `/masuk`, jadi contoh resmi Next 16 (matcher semua rute) akan mengunci semua tamu. Penerapan: A-16b (PR #59, ditegakkan di Production 17 Okt).
- **Header keamanan (A-16 PR #58, A-16b PR #59):** semua header di `headers()` `next.config.ts` dengan `source: "/(.*)"` (halaman, API, aset statis). Next hanya mengirim satu header bila kuncinya sama. Nilainya dikunci `src/config/security-headers.test.ts` untuk 4 lingkungan — Vercel Production (`VERCEL_ENV=production`), build lokal/CI (`VERCEL_ENV` kosong), development, preview — lewat `vi.stubEnv` + `vi.resetModules` (env dibaca di level modul, saat build). Turnstile cukup `script-src` + `frame-src` `https://challenges.cloudflare.com` (dokumentasi Cloudflare); audit A-16b: nol pelanggaran dari Turnstile. **Koreksi atribusi A-16:** satu-satunya pelanggaran `enforce` (1× per halaman form, `script-src` eval) adalah probe `allowsEval` zod v4 — `new Function("")` dalam try/catch, tertelan, zod jatuh ke mode non-JIT; tanpa kerusakan fungsional. Kartu A-16b masih menyebutnya "`eval` dari Turnstile" — yang benar zod. Di development tidak muncul karena `'unsafe-eval'`. **Derau iframe Turnstile (verifikasi Production 17 Okt):** widget kunci asli merender iframe `challenges.cloudflare.com/…/flexible?lang=auto` yang membawa CSP **milik Cloudflare**; di dalamnya Cloudflare memblokir `connect-src` ke `data:,` (+ "Fetch API cannot load data:,") dan `eval`, dan Chrome menambah issue "Deprecated: `StorageType.persistent`" dan "Quirks Mode" (dokumen iframe tanpa doctype). Semuanya **bukan** CSP BINZI — CSP induk tidak berlaku di dokumen iframe lintas origin — tetapi tampil di konsol & panel Issues halaman BINZI karena Chrome mencampur pesan semua frame. Audit headless A-16b tidak melihatnya (kunci uji tanpa iframe, event dokumen induk saja). **Konsol normal di Production:** satu-satunya pelanggaran yang mengutip kebijakan §12.5 adalah `eval` dari chunk `/_next/static` (probe zod, sekali per realm; panel Issues menggabungkannya per lokasi sumber). Pesan bersumber `flexible?lang=auto`, atau yang mengutip `connect-src` berisi host `*.challenges.cloudflare.com`/`dnstest.dev`, diabaikan. Bedakan lewat kebijakan yang dikutip + lokasi sumber, bukan nama host di pesan; filter cepat: Console → "Selected context only" dengan konteks `top`. Prefetch `?_rsc=` 404 untuk tautan header ke halaman yang belum ada (`/kursus`, `/artikel`, `/tentang`, `/cari`) juga normal sampai sprint-nya.
- **`STATUS.md`:** isinya ditentukan pemilik repo; agent hanya boleh menerapkan teks yang sudah ditentukan apa adanya (lewat PR), tidak menulis isinya sendiri.
- **Turnstile per lingkungan:** `.env.local`, CI, dan Vercel Preview memakai kunci uji; kunci asli hanya di Vercel Production (URL preview tidak cocok dengan hostname widget).
- **URL di Preview:** baseURL Better Auth = `https://VERCEL_BRANCH_URL` (fallback `VERCEL_URL`) bila `VERCEL_ENV=preview` (A-10); `trustedOrigins` mencakup semua origin deploy. Production/lokal memakai `BETTER_AUTH_URL` ?? `NEXT_PUBLIC_APP_URL`.
- **Vercel Production memakai nilai dev** (DB binzi-dev) sampai menjelang rilis. Preview juga binzi-dev: `DATABASE_URL` Preview disamakan dengan Production 29 Okt (sebelumnya sandi usang, ditemukan saat verifikasi C-02). Saat binzi-prod dibuat (H-02), **hanya Production** yang dipindah; Preview tetap binzi-dev.
- **GitHub Secrets:** saat ini hanya `CRON_SECRET`; secret lain ditambahkan saat kartu membutuhkannya.
- **`MIGRATION_DATABASE_URL`** hanya di `.env.local` (dipakai drizzle-kit lokal), tidak di Vercel.
- **`BETTER_AUTH_SECRET`** berbeda antara lokal dan Vercel.
- **Dependabot major:** GitHub Actions major dengan CI hijau boleh di-merge (CI di PR itu sendiri membuktikan versinya jalan); paket npm major → komentar `@dependabot ignore this major version`, lalu ditangani sebagai kartu tersendiri.
- **Batas 5 PR Dependabot:** jangan biarkan 5 PR version update menumpuk — selama penuh, Dependabot tidak membuka PR version update baru. *Koreksi 9 Nov:* PR security update **tidak** ikut tertahan; batasnya terpisah (10) menurut dokumentasi GitHub.
- **Keyframes khusus komponen** ditulis di CSS Module di samping komponennya (contoh: shimmer skeleton A-06), bukan di `globals.css`.
- **Badge "Selesai"** memakai token netral terdekat; slate di 16c tidak ada di TOKENS.md.
- **EmptyState:** aksi utama & alternatif berupa objek `{ label, href?, onClick? }` yang dirender sebagai Button — dijaga TypeScript.
- **Password DB binzi-dev di-reset 2 Okt 2026** (sebelum A-07), hanya huruf & angka agar aman di connection string.
- **Tabel auth:** nama jamak + kolom snake_case (`users`, `sessions`, `accounts`, `verifications`). Di A-09, `drizzleAdapter` perlu pemetaan `schema` atau `usePlural: true`.
- **Seed non-destruktif** (`onConflictDoNothing`): nilai bawaan yang sudah ada diubah lewat CMS atau migrasi data, bukan dengan mengedit seed.
- **Tafsiran skema A-07:** kolom §11.2 tanpa label = nullable; `content_status` memakai `IN_REVIEW` (CMS-05); `audit_logs.actor_id` NOT NULL (hanya aksi manusia yang diaudit). Cara mengisi `articles.search_vector` diputuskan di sprint artikel.
- **Gerbang audit CI** (PR #21, diubah PR #70): `scripts/check-audit.mjs` menggantikan `npm audit --audit-level=high`. Pengecualian per ID GHSA di `.github/audit-exceptions.json` dengan `reason` + `expires` (inklusif, dibandingkan dalam tanggal UTC runner → gate merah 07.00 WIB sehari sesudahnya; entri kedaluwarsa menggagalkan gate). `soakUntil` (opsional) = tanggal tambalan genap 14 hari: dengan itu fix non-breaking hanya dicatat, dibatasi `soakUntil ≤ expires ≤ soakUntil + 7` dan `soakUntil ≤ hari ini + 14`; tanpa itu fix non-breaking menggagalkan gate (aturan PR #21 — dipakai untuk advisory yang belum punya tambalan). Gate mewajibkan **semua** advisory pada satu paket terekskusi, termasuk yang moderate (dua entri moderate undici). Entri yang tak terpakai hanya dicatat, tidak menggagalkan. Jangan menambah pengecualian tanpa alasan dan tanggal.
- **Soak 14 hari untuk semua versi (24 Okt):** berlaku untuk setiap versi yang masuk lockfile, termasuk dependensi transitif — npm memilih versi terbaru dalam rentang, jadi tanpa `--before` sebuah pin bisa menyeret rilis berumur hari. Lockfile diubah dengan `npm install … --before=<hari ini − 14>`; versi saran `npm audit` mengabaikan soak. Aturan resminya di `CLAUDE.md`. Override `vite: 8.3.4` dari PR #70 dilepas di C-01 (versi lockfile tidak berubah).
- **Next 16.4 vs PRD Q36 (24 Okt):** Q36 mengunci 16.3.x, tetapi ketiga advisory next (rentang `>=16.0.0 <=16.4.0`) tidak punya backport 16.3.x dan pengecualiannya tidak bisa diperpanjang melewati `soakUntil + 7`. Diputuskan naik ke tepat 16.4.1 (C-02, diterapkan PR #87 29 Okt); revisi PRD menyusul (item "Pekerjaan kecil").
- **Pola modul (A-08, lihat `src/modules/README.md`):** 5 file (`schema`, `policy`, `queries`, `serializer`, `service`). Dari luar modul: `service.ts` dan `schema.ts` (boleh dipakai form klien); tipe DTO via `import type` dari `service.ts`; `queries.ts` tidak pernah (ESLint). Satu DTO per audiens, DTO JSON-safe (tanggal = string ISO). 404 untuk kepemilikan, 403 untuk role; endpoint ber-role cek role sebelum parse input.
- **Auth (A-09):** sesi jendela tetap dari login — member 30 hari, staf (EDITOR/ADMIN/SUPER_ADMIN) 8 jam, `disableSessionRefresh`. Rate limit = reservasi atomik per IP+email di `rate_limits` sebelum password dicek; login sukses menghapus bucket; IPv6 dipotong ke /64. Turnstile lewat plugin captcha resmi, token di header `x-captcha-response`. Cookie `__Secure-better-auth.session_token` di https. `role`/`status` `input: false`.
- **Tes integrasi auth:** PGlite + migrator Drizzle (`src/db/migrations`), tanpa database di CI, tanpa jaringan.
- **Overrides `@babel/plugin-transform-runtime: ^7.29.0`** (PR #25): menyelesaikan konflik peer opsional better-auth → @tanstack/react-start → @babel/core@8-rc. Hapus bila better-auth melepas peer itu atau shadcn pindah ke @babel/core@8.
- **Email (A-10):** template = fungsi TS → HTML string (tanpa React Email), Resend via `fetch` REST dengan timeout 10 detik. Pengiriman tidak pernah melempar error ke alur HTTP; kegagalan dicatat di log dengan alamat disamarkan. Semua nilai di-escape, URL hanya http/https. Warna dari `src/emails/tokens.ts` — satu-satunya pengecualian `lint:hex`, dijaga tes paritas dengan `tokens.css`.
- **Verifikasi & reset (A-10):** `requireEmailVerification` aktif; tautan verifikasi 24 jam = magic link (otomatis masuk) + email selamat datang. Token reset 1 jam, sekali pakai, mencabut semua sesi. Rate limit 3/jam/email untuk lupa password dan kirim ulang verifikasi; respons identik untuk email terdaftar/tidak.
- **Google OAuth (A-11):** provider nonaktif di Preview; production tanpa `GOOGLE_CLIENT_ID`/`SECRET` = fail-fast (seluruh auth mati, jadi env wajib ada); development tanpa env = nonaktif + peringatan. Profil Google wajib `email_verified=true`. Token OAuth disimpan terenkripsi (`encryptOAuthTokens`). Akun baru dari Google menerima email selamat datang.
- **Penautan akun (A-11):** `requireLocalEmailVerified` bawaan better-auth DIMATIKAN; aturannya dipindah ke hook `validateUserInfo` yang fail-closed dan berlaku untuk SEMUA provider OAuth. Login Google yang bertemu akun lokal belum terverifikasi → ditolak `account_not_verified`, password akun itu dihapus, sesinya dicabut, dan tautan verifikasi baru dikirim (3/jam/email). Jangan aktifkan kembali `trustedProviders`.
- **Redirect (A-11):** semua parameter redirect auth (`callbackURL`, `errorCallbackURL`, `newUserCallbackURL`, `redirectTo`) hanya menerima path internal (`safeInternalRedirectPath` di `src/modules/auth/schema.ts`). Pakai fungsi yang sama untuk `?next=`.
- **RBAC (A-12):** matriks rute di `src/lib/rbac.ts` sebagai sumber tunggal — MEMBER+: /belajar/**, /profil · EDITOR+: /cms, /cms/konten, /cms/artikel, /cms/kursus/**, /cms/media · ADMIN+: /cms/kategori, /cms/pengguna, /cms/reset-attempt · SUPER_ADMIN: /cms/pengaturan, /cms/audit-log. Sub-path /cms/* yang tidak terdaftar = SUPER_ADMIN (fail-closed). API CMS di /api/cms/* (tanpa v1; PRD V-04 dirapikan di v1.4). Halaman belum login → redirect /masuk?next= (lewat safeInternalRedirectPath); API belum login → 401 JSON tanpa redirect; role kurang → 403 (`forbidden()`, butuh `experimental.authInterrupts`). Role & status dibaca dari DB per request; status non-ACTIVE = belum login. Proxy hanya cek cookie (`getSessionCookie`), tanpa DB. Perubahan role selalu mencabut semua sesi user. Guard berlapis: layout + setiap page, route handler, dan server action.
- **Advisory baru di tengah PR:** CI bisa merah tanpa perubahan kode karena advisory baru. Perbaiki lewat PR chore dari `main` (tambalan ≥ 14 hari: kunci ulang lockfile dengan `--before`, tanpa pengecualian; tambalan < 14 hari: pengecualian ber-`soakUntil` + kartu upgrade terjadwal — pola PR #70), lalu perbarui branch kartu lewat terminal (`git merge origin/main`). Tombol "Update branch" tidak tampil di repo ini.
- **Layar auth (A-13):** komponen di `src/components/shared/auth/` — `AuthShell` dengan prop `tone` (`ink` = panel gelap `/masuk` 2a, `cream` = `/daftar` 3a; prop ini juga membawa rasio kolom 0.86fr/0.82fr : 1fr), `LoginModal` (2c, siap dipakai S2, copy generik + prop konteks opsional), `auth-errors.ts` (pemetaan error + copy), `auth-config.ts`, `constants.ts`. Form: React Hook Form + skema Zod dari `src/modules/auth/schema.ts`; `PasswordField` terkontrol → pakai `Controller`, bukan `register()`.
- **Konfigurasi auth UI dibaca per request** (env dimuat lazy di dalam fungsi, pola `src/lib/auth.ts`). Akibatnya build tetap hijau walau env kurang — **build/Vercel hijau ≠ env lengkap**; selalu buka halaman di Preview setelah deploy. Sitekey uji Turnstile hanya fallback di development; production tanpa key gagal jelas saat request.
- **Error auth di UI (A-13):** `?error=` di-whitelist, teks parameter mentah tidak pernah dirender; kode tak dikenal → pesan generik. 429 dipetakan per endpoint: login & daftar "15 menit" (5/15 mnt per IP+email), kirim email (verifikasi & lupa password) "satu jam" (3/jam/email). `EMAIL_NOT_VERIFIED` hanya muncul setelah password benar (diverifikasi di better-auth), jadi banner-nya aman. Daftar ulang email terdaftar = 200 sintetis **tanpa email** → copy pasca-daftar "Jika alamat ini belum terdaftar, kami mengirim tautan…".
- **Redirect auth (A-13, PR #54):** `?next=` lewat `safeInternalRedirectPath`, default `POST_LOGIN_DEFAULT_PATH = "/masuk/lanjut"` (PR #57; sebelumnya `"/belajar"` sejak PR #54, `"/"` sebelum itu). `safeInternalRedirectPath` mengembalikan `null` untuk nilai tak sah; fallback selalu diputuskan pemanggil (`nextPath ?? POST_LOGIN_DEFAULT_PATH`) — jangan menanam fallback di modul. Akun baru lewat Google mengikuti `callbackURL` yang sama (klien tidak mengirim `newUserCallbackURL`). Pengguna yang sudah masuk membuka `/masuk`/`/daftar` langsung diarahkan; halaman verifikasi & reset tidak. `/reset-password` memakai metadata `referrer: "no-referrer"` (token di URL) dan pil statis "Tautan valid" (tanpa hitung mundur — sisa umur token tidak tersedia).
- **Copy auth (A-13):** satu judul per halaman di semua lebar ("Masuk", "Daftar gratis"); consent memakai versi 3a ("…termasuk penyimpanan progres belajar saya."); pil "huruf besar" dihapus (bertentangan dengan AUTH-01); validasi nama mengikuti kontrak A-09 (min 1, "Nama wajib diisi"), bukan min 2 di desain; teks yang bergantung enrollment memakai versi generik sampai S2.
- **Logo:** lockup dua gambar `logo-binzi-mark.png` (alt="") + `logo-binzi-wordmark.png` (alt="BINZI"), tinggi 26/15px (≥1024) dan 22/13px; ukuran tampil diatur lewat tinggi saja. `logo-binzi.png` (logo bertumpuk) tidak dipakai di layar auth.
- **Tipografi:** bobot mengikuti `TOKENS.md` (desain 800 → 900, 500 → 400), **ukuran mengikuti tabel Tipografi `TOKENS.md`, bukan skala bawaan Tailwind** — pakai nilai arbitrer (mis. `text-[32px]`). Pengecualian sadar: badan/sub 16px (minimum persona 45+) dan tombol 16px.
- **Panel gelap memakai token `ink-surface`** walaupun mock 2a ber-hex `#1a1614` (dipetakan otomatis ke `text` di 2a.md).
- **Dependensi baru (A-13):** `react-hook-form@7.89.0`, `@hookform/resolvers@5.9.1` (pin eksak).
- **Pengecualian aturan advisory:** bump next 16.3.8 ikut PR #39 (tercatat di pesan squash). Aturannya tetap: advisory di tengah PR → PR chore terpisah dari `main`.
- **Tes komponen (Vitest + jsdom):** checkbox Radix di dalam `<form>` butuh stub `ResizeObserver` di file tes.
- **`buttonVariants` (PR #40):** didefinisikan di `src/components/ui/button-variants.ts` (modul murni tanpa `"use client"`, default `size: "md"`). Server Component yang butuh tautan bergaya tombol mengimpor dari sana — memanggil fungsi dari modul `"use client"` di server membuat halaman crash. **Jangan re-export** dari `button.tsx`.
- **Turnstile (PR #40):** wajib di semua form publik yang memicu email atau sesi — `/sign-in/email`, `/sign-up/email`, `/request-password-reset`, `/send-verification-email` (`TURNSTILE_PROTECTED_ENDPOINTS` di `src/lib/turnstile.ts`). Daftar ini menimpa default plugin captcha better-auth: periksa default di `node_modules` sebelum mengubahnya (pernah menjatuhkan `/request-password-reset`). Token sekali pakai: widget di-remount setelah setiap kirim; tombol kirim ulang di banner /masuk menunggu token baru. Hook A-11 mengirim email langsung tanpa HTTP, jadi tidak terdampak. Melengkapi AUTH-10 (PRD menyebut form registrasi & login saja).
- **Alur reset (PR #40):** /lupa-password & /reset-password memakai `AuthShell` tone `ink` (pola 2a, catatan desain 3b) dengan `ResetFlowMarketing` — copy panel baru, bukan dari desain ("Password baru dalam dua langkah." + 3 butir). "Kembali ke Masuk": footer kartu < 1024, baris bawah panel ≥ 1024. `/reset-password` tanpa token → panel kedaluwarsa (render server); `?token=` apa pun → form; `INVALID_TOKEN` saat submit → `router.replace("?error=INVALID_TOKEN")` agar server merender panel dan token hilang dari URL. Di state kedaluwarsa hanya ada satu h1 (judul kartu, skala Judul kartu 19/1.3/900).
- **Banner terkunci 5× (PR #40):** badge angka "15" diganti ikon jam (lucide) — penyimpangan sadar dari 2b (angka statis mengulang teks dan terbaca seperti hitung mundur).
- **Pesan 429 (PR #40):** login `LOGIN_BLOCKED_MESSAGE` "Terlalu banyak percobaan. Coba lagi dalam 15 menit."; daftar "…percobaan pendaftaran…" (`SIGNUP_RATE_LIMITED`); kirim email "…dalam satu jam." UI selalu memakai copy sendiri per status/kode — `message` server tidak pernah dirender (dijaga tes regresi).
- **Copy tautan "lanjutkan dengan Google."** di /lupa-password (titik & cakupan tautan beda dari 3b) — sengaja dibiarkan.
- **`VERIFICATION_CALLBACK_PATH` (PR #41):** sumber tunggal di `src/modules/auth/schema.ts` (tetangga `safeInternalRedirectPath`); `src/components/shared/auth/constants.ts` me-re-export secara relatif (Vitest belum punya alias `@/`). Dipakai semua pengirim email verifikasi: daftar, kirim ulang di banner /masuk, kirim ulang di /daftar/verifikasi, dan hook A-11. Arah dependensi selalu UI → modul, tidak pernah modul → `src/components`. Token gagal di-redirect Better Auth ke callbackURL yang sama + `?error=<CODE>`, jadi alur verifikasi tidak memakai `errorCallbackURL`. Alur change-email bawaan Better Auth masih default `"/"` — tidak dipakai BINZI.
- **Anotasi desain (PR #42):** ID dalam kurung di `docs/design/screens/*.md` — `(AUTH-07)`, `(A-15)`, `§x.y` — adalah anotasi desainer, bukan copy, **termasuk bila muncul di baris copy** (contoh: 3b.md:64, 3c.md:94). Aturan + pola grep ada di `CLAUDE.md`. Komentar kode, judul tes, dan log developer boleh memuat ID.
- **Aturan agent hanya resmi bila ada di `CLAUDE.md`.** Auto-memory Claude Code (`MEMORY.md` di `~/.claude/projects/…`) di luar repo: tidak ter-versi, tidak bisa ditinjau lewat PR, tidak ikut ke mesin lain.
- **Banner (PR #43):** hanya tone `success` yang boleh hilang sendiri (timer 4 detik, berhenti saat hover/fokus). Info dan error tidak pernah memasang timer dari jalur mana pun — hilang hanya saat pemanggil meng-unmount. Pola form auth: `setNotice(null)` di awal setiap submit supaya banner baru di-mount dan `role="alert"` diumumkan ulang. Tes remount memakai promise yang diselesaikan manual (mock yang langsung selesai membuat React menggabungkan dua render).
- **Visual auth (verifikasi A-13, 10 Okt):** diterima apa adanya — label "MASUK" di atas judul "Masuk" pada 768, "Minimal 8 karakter" sebagai placeholder sekaligus teks bantuan, dan tanpa subjudul di bawah judul (beda dari 2d/2t).
- **Perilaku auth yang diterima (verifikasi A-13, 10 Okt):** `/lupa-password` tetap bisa dibuka saat sudah masuk (hanya /masuk & /daftar yang mengalihkan; jalur rapi nanti ubah password di /profil, AUTH-09). `/reset-password?token=` tidak mengecek token saat render — pil "Tautan valid" statis, token diperiksa saat submit. `?error=` tak dikenal di /masuk & /daftar → satu pesan "Tidak bisa melanjutkan dengan Google…" (di sana `?error=` hanya datang dari callback OAuth).
- **Reset password untuk akun Google-only:** berhasil membuatkan password (terbukti di Production 10 Okt). Hook A-11 juga menghapus password akun lokal yang belum terverifikasi saat login Google bertemu email yang sama — akun itu lalu masuk lewat Google atau lupa password.
- **Lokal & Production berbagi DB binzi-dev**, termasuk bucket rate limit. Saat menguji batas lokal, pakai email karangan (`MAIL_TRANSPORT=log` tidak mengirim email); simpan email asli untuk tes Production.
- **`cn()` & token (PR #44):** `src/lib/utils.ts` memakai `createCn` dari `cn/config` dengan daftar token BINZI (radius, warna, `content`, shadow). Token baru di `tokens.css` wajib didaftarkan di sana (koreksi 2 Nov: untuk token **warna** tes paritas tidak merah bila lupa — `cn()` menggabung nama warna tak terdaftar dengan benar; pendaftaran warna dijaga review diff, pelajaran (tttt)) — tes paritas di `src/lib/utils.test.ts` gagal bila lupa.
- **Layout publik & ISR (tinjauan A-14):** layout `(public)` dan komponen header/footer tidak pernah memanggil `cookies()`, `headers()`, atau mengambil sesi di server, karena itu membuat semua halaman publik dinamis. Header member di halaman publik memakai sesi sisi klien (`useSession`); di `(learn)` memakai data dari guard server. Bukti: `/` bertanda ○ di output build.
- **Kerangka publik (A-14a, PR #46):** konstanta tautan, fungsi state aktif, dan tinggi header per breakpoint ada di satu file di `src/components/shared/` — sumber tunggal untuk A-14b dan S6 (`scroll-margin-top`). Menu ponsel memakai dialog A-06 dengan baris atas sendiri (✕ di posisi ☰), karena ☰ tidak bisa diketuk saat dialog modal terbuka. Layout: `min-h-dvh` + `<main>` `flex-1` berlatar `surface`. Tablet 640–1023 sengaja tanpa Daftar Gratis (1t, D-08) — ditinjau ulang 11 Okt, tetap.
- **Tautan ke halaman yang belum ada** (header, footer, menu akun) memakai URL final dan boleh 404 sampai sprint-nya; tidak ada halaman sementara di area publik/member.
- **Lebar isi (PR #55):** `PageContainer` (`src/components/shared/page-container.tsx`) adalah sumber tunggal kolom isi — elemen luar membawa padding halaman 16/28/40, elemen dalam `mx-auto max-w-content` + `className` pemanggil. Semua halaman `(public)`, `(learn)`, dan S1+ membungkus isinya dengan ini; garis header dan latar footer tetap selebar layar. Dua elemen, bukan `box-content` (yang mengubah arti `h-*`/`w-*` diam-diam). Tanpa direktif dan tanpa impor server-only — dipakai juga oleh `MemberHeader` (klien). Placeholder Beranda (`BINZI` di x=0) belum dibungkus; Beranda S6 memakai `PageContainer`. Area isi CMS (di samping sidebar) diputuskan di revisi kartu A-15.
- **PRD & pemecahan (v1.4 16 Okt, v1.5 17 Okt):** PRD utuh di `docs/prd/PRD-v1.5.md` (berkas di-*rename* setiap naik versi, riwayat git tetap; rujukan di `CLAUDE.md`, `docs/README.md`, `docs/prd/INDEX.md`, handoff README, `scripts/split-prd.py`, dan §17.4 PRD ikut diperbarui). `docs/prd/sections/` adalah turunan — ubah PRD utuh, naikkan versi, lalu jalankan `python3 scripts/split-prd.py docs/prd/PRD-v1.5.md docs/prd/sections 1.5 PRD-v1.5.md`. Bagian atau subbagian baru butuh entri nama berkas di skrip (gagal keras bila lupa).
- **CMS (A-15, PR #56):** ambang < 640 bar + drawer · 640–1023 rel ikon 72 · ≥ 1024 sidebar 248 (garis 1px di luar lebar itu); isi CMS rata kiri `max-w-content` dengan padding 16 / 22 / 28 (atas 16 / 22 / 26), bukan `PageContainer`. Label peran: EDITOR "Ahli gizi", ADMIN "Admin", SUPER_ADMIN "Super admin" (PRD §3.2 v1.4). Grup PENGIRIMAN hanya ahli gizi; PENERBITAN untuk admin+.
- **Menu CMS & batas server/klien (A-15):** `src/components/cms/cms-nav.ts` murni (konfigurasi, `getActiveCmsItem`, `roleLabel`; `UserRole` hanya lewat `import type`) — boleh diimpor komponen klien. `src/lib/rbac.ts` mengimpor `next/headers` & `db/schema` di level modul, jadi **tidak pernah** masuk graf klien. Penyaringan per peran ada di `cms-menu.server.ts` (`getVisibleCmsMenu`), sengaja tanpa `import "server-only"` agar Vitest bisa mengimpornya; layout memanggilnya dan tes memanggil fungsi yang sama. Ikon dikirim sebagai id string, dipetakan ke Lucide di `cms-icons.tsx`. Item menyimpan `href` (boleh ber-`?status=`) dan `path` (pathname saja, untuk RBAC & state aktif) — baris `/cms/konten` bersifat exact, jadi query string akan jatuh ke catch-all SUPER_ADMIN.
- **State aktif CMS (A-15):** `getActiveCmsItem(pathname, status, role)` mengembalikan item yang tampil untuk peran itu atau null (dites invarian). `/cms/konten`: `perlu-revisi` → "Perlu revisi" hanya untuk EDITOR; ADMIN+ dengan nilai apa pun → "Persetujuan". Judul halaman `/cms/konten` dan breadcrumb memakai fungsi yang sama. `useSearchParams` di komponen klien aman tanpa Suspense karena semua `/cms/*` dinamis (ƒ) — tinjau ulang bila `cacheComponents` kelak diaktifkan.
- **Prefiks breakpoint Tailwind:** `sm:` = 640 (drawer ↔ menu teks/rel), `md:` = 768 **hanya** untuk bottom nav area belajar, `lg:` = 1024. A-15 sempat memakai `md:` untuk ambang 640 di empat tempat; lolos tes, Playwright, dan screenshot karena tidak ada lebar uji di 640–767 (`cfca622`). Aturan ini juga di `CLAUDE.md`.
- **Drawer yang lebih tinggi dari layar** (drawer akun A-14b, drawer CMS A-15): baris sampul ✕ `flex-none`, hanya isi yang digulir (`overscroll-contain`, `max-height: calc(100dvh - <tinggi baris>)`). Scrim tertutup panel bila isi melebihi layar — tutup lewat ✕ atau Esc. Menu ponsel tamu A-14a menggulir seluruh panel (aman karena pendek).
- **Menu akun CMS (A-15):** Lihat situs + Keluar (tambahan sadar — desain CMS tidak menggambar Keluar); sidebar dan rel masing-masing satu instance `DropdownMenu` dengan satu pemicu; `side="top"` + `collisionPadding={8}`. Topbar tidak sticky (tinjau ulang di S1 bila halaman panjang). Tooltip rel 300 ms (`src/components/ui/tooltip.tsx`, dari paket `radix-ui`).
- **Akun uji:** domain `@example.com`; email & peran boleh ditulis di PR, **sandi tidak pernah** (repo publik, DB binzi-dev dipakai Production). Akun uji berperan staf dihapus setelah verifikasi. Aturannya di `CLAUDE.md`. **Pembersihan** dijalankan pemilik (bukan agent) setelah PR yang membuat akun uji di-merge, tiga langkah: lihat (`select email, role from users where email like '%@example.com'`) → hapus (`delete from users where email like '%@example.com' returning email, role`) → cek sisa 0. Lewat Supabase → binzi-dev → SQL Editor, atau dari terminal di root repo dengan `node --env-file=.env.local -e` + paket `postgres` (`MIGRATION_DATABASE_URL`, opsi `{ prepare: false, max: 1 }`). `sessions` & `accounts` ikut terhapus lewat cascade; error foreign key berarti tidak ada yang terhapus.
- **Pendaratan setelah login (Q44, PR #57):** `POST_LOGIN_DEFAULT_PATH = "/masuk/lanjut"` — page server (bukan `route.ts`: form email bernavigasi lewat `router.replace`, tombol Google lewat redirect penuh Better Auth; `redirect()` di page aman untuk keduanya). Isinya hanya `requireUser()` lalu `redirect(landingPathForRole(user.role))`. `landingPathForRole` di `src/lib/rbac.ts` diturunkan dari matriks (peran yang lolos `minRoleForPath("/cms")` → `/cms`, selain itu `/belajar`; fail-closed bila `/cms` tanpa baris), dijaga tes invarian "tidak pernah mendarat di 403". `/masuk/lanjut` di luar matcher proxy, jadi belum masuk → `/masuk` tanpa `next`. **Jangan** memanggil `redirectIfSignedIn` di sana (loop). Ketujuh pemakai konstanta (form masuk, tombol Google di `/masuk` & `/daftar`, LoginModal, `redirectIfSignedIn` di `/masuk` & `/daftar`, "Mulai belajar" di `/daftar/verifikasi`) tetap lewat konstanta.
- **Docs dari Claude chat** (PRD, kartu, STATUS sekaligus) diterapkan sebagai patch git (`git am`), bukan dengan mengekstrak zip — patch gagal dengan jelas bila `main` sudah berubah, jadi tidak ada berkas versi lama yang menimpa versi repo. Sejak 20 Okt patch diterapkan di branch `docs/…` baru dari `main` terbaru, lalu push + PR (`main` diproteksi).
- **Nilai env case-sensitive:** `MAIL_TRANSPORT` harus `log`/`resend` huruf kecil. Nilai salah tidak menggagalkan build (env dibaca per request) — halaman baru crash saat dibuka.
- **Header member (A-14b, PR #53):** `MemberHeader` dipakai di `(public)` dan `(learn)` dengan prop `{name, email}` saja. `(public)`: `SessionHeader` (klien, `useSession`) merender header tamu A-14a selama sesi dimuat dan untuk tamu, lalu header member bila sesi ada — tanpa placeholder; pergantian sekilas untuk member diterima. `(learn)`: `requireRole("MEMBER")` lalu `getUserProfile` (service user) di layout **dan** page. `displayNameOf` (nama → email bila kosong) dan `firstNameOf` ada di `src/components/shared/member-user.ts`. Sapaan `/belajar`: "Selamat datang, {nama depan}", tanpa koma & nama bila kosong; `break-words` untuk nama panjang tanpa spasi.
- **Avatar satu huruf (A-14b):** huruf pertama nama, huruf besar (`?` bila kosong) — semua desain (13a, 8a, 8e, 28a, 19a) memakai satu huruf, jadi aturan dua huruf A-05 diganti. Mode dekoratif: `aria-hidden` menghapus `role`/`aria-label` (dipakai bila avatar di samping teks nama atau di dalam tombol "Menu akun"). Gaya gelap di header & menu (`bg-text text-surface`) diberi lewat `className` di 4 tempat — jadikan varian Avatar bila layar lain (mis. CMS) memakainya juga.
- **Menu akun (A-14b):** dropdown ≥ 640 (satu pemicu responsif: avatar saja 640–1023, pil nama ≥ 1024) dan drawer < 640 (panel lebar penuh di atas dialog Radix; baris atas logo + ✕ "Tutup menu akun"; isi digulir di dalam panel; tertutup saat lebar ≥ 640). Item aktif: `fill-soft` + `aria-current`, bobot 700 untuk diam & aktif (Lato tanpa 600). Drawer: diam `text-muted`, aktif `text` — pola menu ponsel A-14a, penyimpangan sadar dari 13d. Chevron pil berputar saat terbuka. Header tablet tetap "Tentang" walau 8t menghilangkannya (PRD menang).
- **Satu menu Radix = satu pemicu (PR #53, `8a10b61`):** Radix hanya menyimpan satu anchor dan satu target fokus per menu; pemicu kedua menimpanya. Pemicu yang berbeda bentuk per breakpoint dibuat sebagai SATU tombol dengan isi responsif, bukan dua pemicu yang disembunyikan bergantian (pemicu `display: none` → panel menempel di (0,0) dan fokus hilang). Dijaga tes "tepat satu tombol Menu akun".
- **Bottom nav (A-14b):** < 768 di `(learn)` saja; ikon Lucide garis 20px BookOpen · CircleHelp · ChartColumn; tujuan sementara di `LEARN_NAV_ITEMS` (`nav-items.ts`), cocok persis — tujuan final diputuskan sebelum S2 (D-07).
- **Cron & health (A-18, PR #60):** `GET /api/health` publik (`select 1`, batas 5 detik; 200 `{ data: { status: "ok" } }` / 503 `SERVICE_UNAVAILABLE` tanpa detail internal) dan `POST /api/cron/keep-alive` (`x-cron-secret`; 401 seragam, termasuk saat `CRON_SECRET` server kosong — yang hanya ditandai satu baris `console.warn` di log). Semua respons `Cache-Control: no-store`. Logika di `src/lib/cron-auth.ts` (SHA-256 + `timingSafeEqual` atas digest) dan `src/lib/health.ts`, berimpor relatif dengan dependensi disuntikkan dan mengembalikan `Response` standar; route hanya merangkai env + `db` + `pingDatabase` (`src/db/ping.ts`). `CRON_SECRET` sengaja tetap opsional di `env.server.ts` (validasi startup di `instrumentation.ts` akan mematikan build CI dan seluruh situs). **Secret:** GitHub Secrets `APP_URL` (`https://binzi.vercel.app`, tanpa `/` di akhir) + `CRON_SECRET`; Vercel `CRON_SECRET` hanya di Production (hex dari `openssl rand -hex 32`, diganti 18 Okt), Preview sengaja kosong (endpoint di sana menolak semua permintaan); `.env.local` punya nilai sendiri. **Rotasi:** satu nilai baru → GitHub + Vercel Production → redeploy tanpa build cache → Actions → Cron → Run workflow (`HTTP 200` = cocok). **Workflow:** tanpa `curl -f` (3xx tidak menggagalkan `-f`) — strip satu `/` di akhir `APP_URL`, cek status persis 200; `--retry` tetap mengulang 5xx tanpa `-f`. Job terjadwal §10.5 berikutnya ditambahkan sebagai job baru di `cron.yml` dengan pola cek status yang sama. **Kegagalan run:** `Required GitHub Secrets are missing` → secret tidak ada atau bukan repository secret; `HTTP 401` → nilai GitHub ≠ Vercel Production atau belum redeploy; `HTTP 308` → `APP_URL` `http://` atau berpath; `HTTP 503` → fungsi tidak menjangkau DB (Vercel Logs). Bila run terjadwal gagal, GitHub mengirim email ke pemilik.
- **E2E (A-19, PR #66):** `npm run e2e:db` (container `binzi-e2e-db`, `postgres:17.6`, port host 54329, DB `binzi_e2e`; idempoten) lalu `npm run e2e` — setiap run hapus skema → migrasi → seed → `next build` → `next start` :3100. Build E2E menimpa `.next`: jalankan `npm run build` lagi sebelum `npm run start` biasa. Penjaga `e2e/db-guard.ts` hanya menerima host lokal + DB `binzi_e2e`, sebelum koneksi pertama. Satu Chromium 1280×800, `workers: 1`, `retries: 0`, tanpa `bypassCSP`; setiap pelanggaran CSP di dokumen utama menggagalkan tes kecuali probe eval zod (`e2e/fixtures.ts`). Kunci uji Turnstile always-pass — widget tetap dimuat dari `challenges.cloudflare.com`, jadi tes form menunggu tombol aktif. CI: job `e2e` dengan service Postgres, tanpa secret; laporan + trace diunggah sebagai artifact `playwright-artifacts` (7 hari) hanya bila gagal. **Membaca kegagalan:** `gh run view --job <id> --log-failed | grep -E "✘|[0-9]+ (failed|passed)"`, atau `gh run download <run> -n playwright-artifacts -D <dir>` lalu `npx playwright show-report <dir>/playwright-report`. Detail di `e2e/README.md`.
- **DB lokal (C-05, PR #84):** dua container — `binzi-e2e-db` (54329, `binzi_e2e`, dihapus-dibuat ulang tiap run E2E) dan `binzi-local-db` (54330, `binzi_local`, bertahan; `docker rm -f` menghapus **semua** data lokal termasuk akun). Kredensial lokal `postgres`/`postgres`, port hanya di `127.0.0.1`. Himpunan host lokal satu sumber di `src/db/local-guard.ts` (dipakai penjaga seed demo dan pembungkus binzi-dev); `e2e/db-guard.ts` tetap punya salinannya sendiri (duplikasi disadari). Output drizzle-kit: blok `severity: 'NOTICE'` "already exists, skipping" normal saat tidak ada migrasi baru; koneksi gagal = berhenti di "applying migrations..." tanpa pesan dan exit 1 (cek `echo $?`). Baris `injected env (N) from .env.local` ikut jadi petunjuk: kunci yang sudah ada di env proses tidak disuntikkan.
- **E2E tata letak (A-19b, PR #69):** spesifikasi di `e2e/layout/` hanya berjalan di project lebar (`widths.ts` = sumber tunggal lebar & ekspektasi), spesifikasi A-19 hanya di `chromium`; project lebar memakai `reducedMotion: "reduce"`. axe: `serious`/`critical` memblokir kecuali yang tercatat di `KNOWN_CONTRAST_FINDINGS` (penjaga entri basi gagal bila temuannya sudah hilang); `moderate`/`minor` nihil per 24 Okt. Perhentian fokus di dalam iframe Turnstile (lintas origin) dikecualikan dari cek indikator fokus. DOM CMS sah memuat dua pemicu menu akun (sidebar & rel, masing-masing `DropdownMenu` sendiri, satu tersembunyi per lebar) — locator memakai yang terlihat. `browser.newContext()` di tes mewarisi opsi `use` project. Screenshot: `E2E_SCREENSHOT_DIR=~/binzi-<kartu>-screenshots`.

## Rencana setelah Fase 0

1. Setelah A-13 (irisan uji coba login): evaluasi apakah ukuran kartu per sesi sudah pas.
   Catatan dari A-13 (draf, putuskan saat menulis kartu S1): satu sesi + 4 putaran perbaikan (build Vercel gagal, visual, tipografi ×2). Penyebab utama: kartu ditulis sebelum keputusan A-09–A-12 (catatan tambahan harus ditempel di prompt), dan tampilan baru dibandingkan dengan `.png` setelah PR dibuat. Usulan untuk kartu UI S1: (a) perbarui kartu dengan keputusan terbaru sebelum sesi dimulai; (b) agent membandingkan screenshot (Playwright, 360/768/1280) dengan `.png` dan mencocokkan ukuran huruf dengan tabel TOKENS **sebelum** membuka PR; (c) agent mengecek status deploy Preview, bukan hanya `npm run build` lokal; (d) layar sebanyak A-13 (5 rute + modal) dipecah jadi dua kartu.
   Tambahan dari verifikasi A-13 (9 Okt): (e) sebelum membuka PR, agent wajib `npm run build && npm run start` lalu curl/buka **setiap rute**, termasuk varian query (tanpa token, token palsu, `?error=`) — Vitest dan build tidak menangkap pelanggaran batas Server/Client Component pada rute dinamis; (f) kartu tidak boleh di-merge sebelum "Verifikasi oleh kamu" dijalankan — PR #39 meloloskan 1 blocker dan 1 celah captcha.
   Tambahan dari A-14a (11 Okt): (g) bila agent tidak bisa melihat screenshot sendiri (mis. setelah compaction), ia wajib memberi tahu sebelum membuka PR — audit angka/computed-style tidak menggantikan perbandingan visual. Temuan A-14a (footer melayang, latar krem, item aktif menu ponsel) hanya terlihat dari screenshot.
   Tambahan dari A-14b (12 Okt): (h) tinjauan singkat kartu sebelum sesi — mencocokkan kalimat kartu dengan `.png` — menangkap salah tafsir desain yang akan lolos ke kode (drawer "panel kiri" 13d); (i) agent menemukan dua bug sendiri lewat cek tambahan: nama 40 karakter tanpa spasi (overflow 217px di 360) dan smoke Playwright per breakpoint (dua tombol akun bertumpuk < 640) — jadikan "uji nama panjang tanpa spasi" butir tetap di kartu UI; (j) keputusan yang diambil agent tanpa bertanya (mis. aturan item aktif Dashboard) tidak selalu masuk "Keputusan & asumsi" — saat meninjau PR, baca fungsi state aktif & aturan sejenis langsung di kode.
   Tambahan dari verifikasi A-14b (15 Okt): (k) setiap state interaktif dicek di semua lebar tempat ia muncul — dropdown hanya difoto di 1280, sehingga bug 640–1023 baru tertangkap saat verifikasi manual; (l) agent tidak bisa melihat screenshot-nya sendiri di lingkungan ini (A-14a, A-14b dua kali) — kartu UI menetapkan bahwa perbandingan visual dilakukan di Claude chat dari screenshot yang diunggah; (m) branch yang sudah punya PR tidak di-rebase lokal (A-14b: rebase ke `main` tanpa push → ahead 9 / behind 8) — perbarui dengan `git merge origin/main`.
   Tambahan dari chore PR #54 (16 Okt): (n) untuk perubahan sumber tunggal, minta agent menulis **inventaris berkas:baris** di rencana sebelum kode — PR #54 tuntas tanpa putaran perbaikan; (o) jalur yang tidak tercakup tes otomatis wajib dilampiri bukti di PR (mis. header `Location` dari curl); (p) review PR bisa dilakukan di Claude chat dengan clone repo publik: jalankan `npm run check` dan uji mutasi tes regresi (kembalikan perubahan → tes harus merah).
   Tambahan dari chore PR #55 (16 Okt): (q) untuk tugas tata letak, angka target per lebar di prompt + tabel ukur `getBoundingClientRect` di PR membuat review objektif; Claude chat bisa mengukur ulang dari piksel screenshot dan dari Chromium di sandbox. Batas sandbox: `npm run build` gagal (Google Fonts diblokir) sehingga dipakai `next dev`, dan rute yang butuh sesi/DB (`/belajar`, header member) hanya bisa dicek lewat screenshot agent; (r) agent kali ini bisa melihat screenshot-nya sendiri dan menyebut berkas yang dibuka — tetap minta daftar itu di setiap PR UI.
   Tambahan dari A-15 (17 Okt): (s) tinjau **rencana** agent di Claude chat sebelum disetujui — menangkap tiga hal sebelum kode ditulis: filter menu inline di layout (Vitest tidak bisa mengimpornya, jadi tes hanya menguji salinan logika), kasus admin + `perlu-revisi` yang tidak didefinisikan kartu, dan prefix tanpa batas segmen; (t) tabel ukur di kartu UI wajib memuat satu lebar **di dalam** setiap rentang breakpoint, bukan hanya titik desain — 360/768/1024/1280/1440 melewatkan 640–767 sehingga ambang `md:` lolos; (u) laporan analisis gambar agent bisa keliru (dua laporan bertentangan dengan probe DOM; kodenya mendukung hasil DOM) — angka dari probe DOM, perbandingan visual tetap di Claude chat. Screenshot pasca-perbaikan A-15 tidak sempat diunggah, jadi 640 dan drawer diverifikasi lewat kode + angka DOM; (v) kalimat kartu "daftarkan semua akun di PR" membuat agent menulis sandi akun Super admin di PR publik — kartu berikutnya: email & peran saja (aturan di `CLAUDE.md`).
   Tambahan dari chore Q44 & tinjauan A-16 (17 Okt): (w) tinjauan rencana kembali memangkas lingkup — `requireUser()` yang sudah ada menggantikan ekstraksi fungsi baca sesi, dan fallback `?? "MEMBER"` yang arahnya terbalik tertangkap sebelum kode; (x) prompt chore tanpa kartu kehilangan butir standar kartu (`gh pr checks` tidak dilaporkan) — sertakan bagian "Sebelum membuka PR" di setiap prompt chore; (y) tinjauan kartu sebelum sesi wajib membaca **kode** yang akan disentuh, bukan hanya PRD: izin `src/proxy.ts` di kartu A-16 lama + contoh resmi Next 16 akan mengunci semua tamu.
   Tambahan dari A-16 (17 Okt): (z) pelanggaran report-only bukan bukti kerusakan — klaim "widget Turnstile akan rusak tanpa `'unsafe-eval'`" runtuh begitu diuji dengan kebijakan ditegakkan; cek dokumentasi resmi pihak ketiga sebelum sebuah temuan menjadi butir keputusan; (aa) instruksi dari review di Claude chat juga bisa keliru — dua kalimat `csp.md` yang berasal dari instruksi review (nonce Turnstile di opsi (d), header ganda proxy + `next.config`) diluruskan saat keputusan dicatat; (bb) uji mutasi agent hanya memutasi satu nilai (`max-age`) — mutasi yang bermakna adalah yang menjaga keputusan keamanan (`'unsafe-eval'` bocor ke production, `frame-ancestors` hilang), jadi kartu keamanan menyebut mutasi wajibnya (A-16b).
   Tambahan dari A-16b (17 Okt): (cc) atribusi pelanggaran CSP dibaca dari `sourceFile`/`blockedURI` event, bukan dari halaman atau widget tempat ia muncul — di A-16 pelanggaran probe zod salah dikira milik Turnstile karena hanya muncul di halaman ber-widget; (dd) tes yang bergantung env platform harus memakai nilai yang benar-benar dipasang platform (Vercel Production = `VERCEL_ENV=production`, bukan kosong) — tinjauan rencana menangkap mutasi "toolbar bila `VERCEL_ENV` terisi" yang akan lolos dan membocorkan `vercel.live` ke Production; (ee) verifikasi pasca-merge yang tertunda dicatat di STATUS sebagai item teratas, lengkap dengan kriteria normal/bermasalah dan jalur rollback.
   Tambahan dari verifikasi A-16b di Production (17 Okt): (ff) kriteria "bermasalah" pada verifikasi CSP ditulis berdasarkan **kebijakan yang dikutip dan lokasi sumber**, bukan nama host — kriteria awal "error yang menyebut `challenges.cloudflare.com`" akan memicu rollback palsu, karena iframe Turnstile kunci asli punya CSP sendiri yang pelanggarannya tampil di konsol halaman; (gg) langkah verifikasi yang bergantung konfigurasi pihak ketiga dicek prasyaratnya saat kartu ditulis — kartu A-16b meminta login Google di Production, padahal redirect URI hanya localhost sejak H-06.
   Tambahan dari tinjauan A-18 (18 Okt): (hh) prasyarat platform juga berlaku untuk langkah verifikasi itu sendiri — kartu lama meminta workflow dijalankan manual sebelum merge, padahal `workflow_dispatch` hanya tersedia untuk workflow di branch default; (ii) bukti yang butuh secret ditulis di kartu dengan secret **sekali pakai** lewat env proses, karena agent tidak membaca `.env.local` (Next tidak menimpa env proses dengan isi `.env.local`); (jj) angka di PRD yang bergantung kebijakan pihak ketiga dicek ke dokumentasi resminya — §10.5 "tiap 3 hari" vs dokumentasi Supabase yang menyebut beberapa request per hari.
   Tambahan dari A-18 (18 Okt): (kk) kartu dari Claude chat sendiri bisa membawa bug — baris `curl -fsS` di kartu revisi akan meloloskan 3xx sebagai sukses; tertangkap saat tinjauan rencana. Pemeriksaan status HTTP di skrip selalu eksplisit (kode persis), bukan `-f`; (ll) review PR menambah mutasi di luar daftar kartu: perbandingan secret wajib punya kasus "salah tapi panjangnya sama" — mutasi "bandingkan panjang saja" lolos 18 tes; (mm) klaim uji mutasi agent dijalankan ulang saat review (pelajaran (u)) — "hapus guard tidak memerahkan" ternyata memerahkan 2 tes (TypeError); (nn) setiap berkas tes PGlite memasang `vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 })` — boot PGlite 4–5 s mepet batas bawaan 5 s dan gagal di bawah beban paralel; (oo) uji Production yang butuh secret dijalankan lewat workflow, bukan `curl` dengan secret asli di terminal (riwayat shell).
   Tambahan dari tinjauan A-19 (19 Okt): (pp) konstanta uji pihak ketiga **di kode** juga dicek ke dokumentasi resminya, bukan hanya angka di PRD (pelajaran jj) — sitekey uji Turnstile di `auth-config.ts` ternyata nilai secret uji, tidak terdeteksi karena `.env.local` selalu terisi; (qq) guard berlapis (layout + page) membuat mutasi di satu lapis tidak memerahkan tes untuk halaman EDITOR — itu perilaku yang benar, jadi mutasi "matikan pengecekan role" memutasi fungsi bersama (`requireRole`) dan mutasi per peran memakai halaman yang lapis di atas EDITOR-nya hanya satu (Audit log). Baris catch-all SUPER_ADMIN di `ROUTE_RULES` hanya dipakai menu & pendaratan, bukan guard halaman; (rr) harness yang menghapus data wajib punya penjaga fail-closed di depan koneksi pertama — `drizzle.config.ts`, `seed.ts`, dan `next start` semuanya jatuh ke `.env.local` (binzi-dev, dipakai Production) bila satu variabel lupa di-set; (ss) kartu yang memadukan infrastruktur baru dengan banyak tes dipecah (A-19/A-19b, pola A-14a/b), dan langkah verifikasi "rusak sesuatu di branch uji" butuh PR draft karena CI hanya berjalan di `pull_request` dan push ke `main` (pelajaran hh).
   Tambahan dari A-19 & uji mutasi M7 (19–20 Okt): (tt) Playwright memuat berkas tes lewat worker CJS (paket tanpa `"type": "module"`), jadi modul dengan `import.meta` di level atas tidak bisa diimpor dari tes — `set-role.ts` dijalankan sebagai proses anak (`spawnSync` + `tsx`); (uu) `webServer.env` Playwright **digabung** ke `process.env`, bukan menggantikannya, dan `next build`/`next start` tetap memuat `.env.local` untuk kunci yang tidak di-set — isolasi dari binzi-dev berarti setiap variabel yang bisa membuka koneksi DB/auth/email di-set eksplisit (dotenv & Next tidak menimpa variabel yang sudah ada), ditopang tes CSP smoke yang merah bila `VERCEL_ENV` bocor; (vv) URL `/cms/*` yang tidak cocok dengan halaman mana pun tidak merender layout grup, sehingga hasilnya 404 untuk semua peran (tamu tetap dialihkan proxy ke `/masuk`) — catch-all SUPER_ADMIN tidak terlibat (lanjutan (qq)); tes `/cms/tidak-ada` mengunci "tidak pernah 200, tidak pernah isi CMS"; (ww) membuka (GET) tautan reset tidak mengonsumsi token — token baru habis saat password baru disimpan, jadi tes "sekali pakai" menyelesaikan reset dulu lalu membuka ulang tautannya; (xx) item menu `/cms/pengaturan` berlabel "Sistem", sedangkan "PENGATURAN" adalah judul grup yang juga terlihat ADMIN (Kategori, Pengguna & peran) — asersi Q43 memakai label item ("Audit log", "Sistem"), bukan nama rute; (yy) mutasi di satu lapis bisa tertutup lapis lain (lanjutan (qq)): M4 asli tidak memerahkan tes karena cek origin `schema.ts:70` menolak duluan, jadi mutasi yang bermakna mematikan fungsi utuh (M4b). Bila mutasi tidak merah, cari dulu lapis penutupnya sebelum menyimpulkan tes lemah; (zz) build gagal ≠ tes merah — langkah CI "Run E2E tests" juga menjalankan db-setup + `next build` (`webServer.command`), jadi langkah merah belum membuktikan tes gagal. Uji mutasi dinilai dari daftar tes gagal di reporter, bukan warna job; mutasi yang mematahkan build tidak menguji tes apa pun; (aaa) koreksi arahan Claude chat: versi Postgres dicek lewat SQL `show server_version;`, bukan menu Settings → Infrastructure; (bbb) koreksi arahan: branch uji mutasi dibuat dari **branch PR** (yang berisi tes yang mau dibuktikan), bukan dari `main` — berlaku juga untuk A-19b; (ccc) konfigurasi platform dicek lewat API, bukan dari kalimat dokumen — "Cara kerja" menyebut required check `ci` sejak PR #36, padahal `main` tidak pernah punya aturan (`gh api …/branches/main/protection` → 404, `…/rules/branches/main` → `[]`); (ddd) log job dan artifact GitHub Actions hanya terbuka saat login, juga di repo publik — Claude chat bisa membaca status run dan anotasi, tetapi daftar tes gagal ditempel pemilik (perintah di catatan "E2E"); (eee) blok perintah dari Claude chat tidak memuat komentar `#` di baris perintah: zsh interaktif di macOS meneruskan `# …` sebagai argumen (`playwright test # harus: 45 passed` → "No tests found").
   Tambahan dari A-19b & chore audit (23–24 Okt): (fff) `toBeVisible` ≠ terlihat di layar — elemen yang ditranslasikan keluar layar (skip link) tetap "visible". Pakai `toBeInViewport`, dan `{ ratio: 1 }` bila harus terlihat penuh: rasio bawaan lolos pada 1 px, dan review ronde 2 menemukan asersi baris ✕ drawer melemah karena ini; (ggg) tombol `disabled` dilewati Tab — tes urutan fokus menunggu `toBeEnabled` sebelum Tab ke tombol kirim, dan perilaku ini sekaligus temuan aksesibilitas; (hhh) premis diasersi sebelum klaim: "✕ tetap terlihat setelah gulir" baru bermakna bila area gulir terbukti meluap (`scrollHeight > clientHeight`) **dan** benar-benar tergulir (`scrollTop > 0`); (iii) soak 14 hari berlaku untuk dependensi transitif — pin vite 8.3.4 menyeret rolldown 1.2.15 berumur 3 hari beserta 15 binding native, karena npm mengambil versi terbaru dalam rentang. `npm install --before` mengunci resolusi ke rilis yang cukup tua; (jjj) temuan audit dibaca per salinan (`nodes`) dan `fixAvailable`, bukan per nama paket: zod punya salinan 3.25.76 bersarang di shadcn yang tidak ikut naik bersama zod langsung, padahal output gate sudah menyebut "update shadcn to 4.22.1". Rencana upgrade disimulasikan dulu (`npm install --package-lock-only` + `npm audit` + gate) sebelum tanggalnya ditulis; (kkk) dua tanggal untuk satu pengecualian (deferral terpisah dari `expires`) membuat tebing lebih awal dari `expires` — cukup satu `expires` dengan batas `soakUntil`; (lll) koreksi arahan Claude chat (pelajaran (aa)): instruksi bersyarat ditulis eksplisit sebagai dua cabang ("bila ada X … bila tidak ada X …") — "entri boleh menunda fix asalkan mencantumkan `soakUntil`" dibaca agent sebagai "`soakUntil` wajib", sehingga advisory tanpa tambalan tidak bisa lagi dikecualikan; (mmm) sesi paralel di worktree yang sama saling menimpa — lockfile sesi audit tercampur dengan 5 edit e2e sesi A-19b, dan port 3100 bentrok. Setiap sesi memakai worktree sendiri, e2e tidak dijalankan paralel, worktree dibuang setelah PR-nya merge (ESLint flat config ikut melint `.claude/worktrees/`). Status lintas sesi (PR mana sudah merge) dikonfirmasi pemilik — agent A-19b masih mengira PR #70 belum ada; (nnn) lockfile antar mesin dibandingkan per entri (versi + integrity), bukan per byte: npm 10 di sandbox Claude chat dan npm 11 (Node 24) menulis flag `dev`/`devOptional` berbeda.; (ooo) koreksi arahan Claude chat (lanjutan (eee)): blok perintah tidak memuat placeholder bertanda `< >` — zsh membaca `<run-id>` sebagai pengalihan input ("no such file or directory: run-id"). Isi nilai nyata, atau tulis placeholder sebagai teks di luar blok; (ppp) lebar uji di dalam rentang (w700) langsung menemukan dua celah visual yang lolos verifikasi A-13 dan seluruh suite e2e — tes tata letak hanya menangkap apa yang diukurnya, jadi peninjauan screenshot tetap wajib untuk setiap lebar baru (pelajaran (t), (k)); (qqq) bukti kegagalan Playwright bersifat sekali pakai: setiap run menimpa `test-results/` dan `playwright-report/`, jadi pesan error disalin sebelum menjalankan ulang — termasuk run terisolasi untuk memeriksa flaky; (rrr) Turnstile kunci asli menolak mode emulasi perangkat DevTools ("Verification failed") — user agent iPhone palsu di atas Chrome desktop terbaca sebagai sinyal bot. Verifikasi Turnstile dan login hanya di browser biasa atau HP sungguhan; emulasi cukup untuk tata letak. Login Google di Production masih `redirect_uri_mismatch` sampai redirect URI `https://binzi.vercel.app/api/auth/callback/google` ditambahkan (item "Login Google di Production").
   Tambahan dari C-01 (26 Okt): (sss) bukti perbaikan konfigurasi selalu dua arah — "lint hijau dengan worktree ada" baru bermakna setelah ditunjukkan merah tanpa perbaikan (3 error, semuanya di salinan worktree); tanpa itu buktinya hijau apa pun keadaannya (lanjutan (u), (yy)); (ttt) `npm ls` membaca `node_modules`, bukan lockfile — setelah `npm install --package-lock-only` hasilnya mencerminkan instalasi lama, jadi dijalankan setelah `npm ci`; (uuu) pesan error pihak ketiga ditelusuri ke sumbernya di `node_modules` sebelum dicap flaky — 500 `UNKNOWN_ERROR` ternyata `catch` plugin captcha Better Auth di sekitar panggilan siteverify Cloudflare, jadi penyebabnya jaringan, bukan perubahan PR; (vvv) cooldown Dependabot tidak berlaku surut — PR yang sudah terbuka (#61–#65, 18 Okt) tetap mengusulkan versi lamanya sampai digantikan atau ditutup, dan ⚠ di tab Dependabot bisa berarti batas PR penuh, bukan konfigurasi rusak: baca pesan job sebelum menyimpulkan; (www) jalur menu GitHub dari Claude chat ditulis dengan bentuk UI-nya — "Dependabot" adalah tab di atas isi halaman Dependency graph, bukan item sidebar, dan tab "Insights" bisa masuk menu ⋯ di jendela sempit (lanjutan (aaa)).
   Tambahan dari tinjauan C-05 (28 Okt): (xxx) langkah verifikasi dinilai dari apakah hasilnya berbeda di keadaan salah — "No migrations to apply" dari `db:migrate:binzi-dev` muncul juga bila `drizzle.config.ts` jatuh ke `.env.local`. Jalur env menuju DB Production tidak pernah punya cadangan, dan target dibuktikan dari baris yang dicetak proses yang benar-benar tersambung, bukan dari pembungkusnya (lanjutan (rr), (sss)).
   Tambahan dari chore audit 28 Okt: (yyy) advisory berseverity rendah pada rantai transitif bisa memblokir temuan high yang penyebab high-nya sudah dikecualikan — baca `via` setiap temuan blocking sampai ujungnya, bukan hanya baris "has no active exception"; (zzz) saran perbaikan npm untuk advisory tanpa tambalan bisa keliru ("update shadcn to 4.23.0" padahal 4.23.0 tetap meminta deepmerge `^4.3.1`) — cek dependensi versi yang disarankan dengan `npm view`, dan buktikan rencana penghapusan entri lewat simulasi berurutan semua kartu upgrade.
   Tambahan dari C-05 (28 Okt): (aaaa) sebelum menaruh tes di folder baru, cek `include` di `vitest.config.ts` — konfigurasi hanya `src/**` dengan `passWithNoTests`, jadi tes di `scripts/` akan dilewati diam-diam dan uji mutasi tampak "tidak memerahkan"; tertangkap saat tinjauan rencana, inti dipindah ke `src/db/` (pola A-18); (bbbb) bukti yang menuntut berkas `.env*` (dilarang untuk agent) dikerjakan di sandbox Claude chat dengan berkas tiruan — termasuk Postgres sungguhan lewat `apt` untuk menjalankan migrasi + seed dan memeriksa data dengan SQL; (cccc) drizzle-kit `migrate` gagal diam-diam saat koneksi ditolak (berhenti di "applying migrations...", exit 1, tanpa pesan), sedangkan blok `NOTICE` saat dijalankan ulang bukan error — verifikasi dinilai dari baris ✓ atau `echo $?`, bukan dari ada/tidaknya teks berwarna; (dddd) data dari sesi agent tetap ada di container lokal pemilik, jadi run pertama pemilik bisa langsung "baru 0" — tulis ekspektasi verifikasi dengan memperhitungkan apa yang sudah dijalankan agent.
   Tambahan dari chore audit & C-02 (29 Okt): (eeee) jalankan `node scripts/check-audit.mjs` terhadap `main` terkini sebelum memulai kartu — advisory lama yang metadatanya diperbarui (systeminformation: terbit 19/21 Okt, diperbarui 28 Okt) memerahkan gate tanpa ada commit, dan baru ketahuan di PR berikutnya; Claude chat bisa menjalankannya dari clone repo publik; (ffff) 500 **tanpa isi** dari `/api/auth/*` = error tak terduga yang ditangkap router `better-call` (`console.error("# SERVER_ERROR: ", …)` lalu `new Response(null, { status: 500 })`) — pesannya hanya ada di Vercel Logs. Beda dengan 500 ber-JSON `UNKNOWN_ERROR` dari plugin captcha (kandidat flaky siteverify); (gggg) verifikasi Preview yang tidak menyentuh DB (Turnstile uji, tombol Google tersembunyi, validasi klien) tidak membuktikan env DB Preview — `DATABASE_URL` Preview yang usang baru ketahuan saat login Preview pertama kali di C-02. Langkah "login di Preview" di kartu benar-benar dijalankan; (hhhh) Redeploy dari daftar Deployments Vercel mengikuti environment baris yang dipilih — redeploy baris Production membuat deployment Production baru dengan URL hash sendiri. Di URL itu Turnstile kunci asli gagal ("Unable to connect to website", hostname bukan `binzi.vercel.app`) dan tombol Google tampil (`getGoogleEnabled` hanya menyembunyikannya bila `VERCEL_ENV=preview`): dua tanda itu = sedang di deployment Production. Uji Preview selalu lewat URL branch (`binzi-git-…`) dari komentar bot Vercel; "Promote to Production" ada di menu yang sama dengan Redeploy; (iiii) bukti `curl` pasca-merge hanya bermakna setelah deployment Production dari commit baru berstatus Current — header yang tidak berubah terlihat sama persis di deployment lama (lanjutan (xxx)); (jjjj) agent boleh bekerja di checkout utama, bukan worktree, bila tidak ada sesi lain — selama sesi pemilik tidak menjalankan `npm run dev` di checkout itu (`.next` dan `node_modules` dipakai agent), dan setelah merge kembali ke `main` + `npm ci`.
   Tambahan dari C-03 (30 Okt): (kkkk) butir yang ditambahkan tinjauan rencana sebuah kartu dibawa ke kartu sejenis yang ditulis lebih dulu — kartu C-03 (24 Okt) belum memuat lima butir hasil tinjauan C-02; ditempel saat menyetujui rencana, C-03 tuntas tanpa putaran perbaikan. Kartu C-04 juga belum memuatnya; (llll) API GitHub dari sandbox Claude chat bisa ditolak batas rate (IP bersama, tanpa autentikasi), sedangkan `git clone`/`git fetch` (termasuk `pull/N/head`) tetap berjalan — isi PR ditinjau dari git, status check dikonfirmasi pemilik atau dari halaman PR.
   Tambahan dari tinjauan C-06 (30 Okt): (mmmm) `no-restricted-imports` hanya memeriksa deklarasi `import`/`export … from`, bukan `import()` dinamis — batas impor yang hanya memakai aturan itu bisa ditembus pola lazy-load, dan mutasi daftar izin pada berkas yang hanya berimpor dinamis tidak pernah merah. Batas yang mencakup impor dinamis memakai `no-restricted-syntax` dengan selector `ImportExpression`; (nnnn) kriteria `git grep` di kartu dijalankan dulu terhadap kode sebelum kartu disahkan — pola teks ikut cocok dengan potongan kode di dalam string tes dan dengan path yang tidak bisa dijangkau alias, sehingga "kosong" mustahil dan agent akan mengubah input tes demi memenuhi kriteria; (oooo) sebelum menulis kartu yang menyentuh puluhan berkas, cek apakah formatter repo bersih (`prettier --list-different`) — bila tidak, kartu melarang formatter agar diff bisa diperiksa sebagai "hanya baris X", dan perintah cek diff ditulis di kartu (lanjutan (sss)).
   Tambahan dari C-06 (30 Okt): (pppp) simulasi dan kriteria kartu yang memakai pola grep yang sama mewarisi titik buta yang sama — C-06 melewatkan impor side-effect `import "../…"` di kriteria **dan** di simulasi. Untuk inventaris impor, cari dulu semua literal path (`["']\.\./`), lalu klasifikasikan per bentuk (`from`, `import()`, side-effect, `vi.mock`, `new URL`) sebelum menulis kriteria; (qqqq) simulasi yang dijalankan Claude chat sebelum sesi menjadi pembanding review: diff PR dicocokkan baris per baris dengan diff simulasi (C-06: 139/139, selisih nol), lebih kuat daripada membaca "Files changed" sekilas.
   Tambahan dari chore #99, C-07, dan tinjauan C-08 (2 Nov): (rrrr) blok perintah untuk pemilik dirangkai dengan `&&` — di blok tempel, baris yang gagal tidak menghentikan baris berikutnya: `git switch -c` gagal (branch sudah ada), `git am` mendarat di `main` lokal, `gh pr create` menawarkan PR dari `main`. Pemulihan: `git diff main <branch>` kosong → `git branch -f main origin/main` (lanjutan (eee), (ooo)); (ssss) `@dependabot ignore this major version` mengabaikan major versi yang **diusulkan** — pada usulan patch/minor itu major yang sedang dipakai, jadi semua pembaruannya berhenti. Menolak satu versi = tutup PR biasa. PR yang ditutup lewat perintah ignore kehilangan branch-nya dan tidak bisa dibuka kembali; pembatalan lewat `@dependabot unignore <paket>` di PR gabungan; (tttt) klaim "tes X merah bila Y lupa" diuji dengan mutasi sebelum masuk kartu — menghapus `primary-deeper` dari `COLORS` tetap 17/17 hijau, karena `cn()` menggabung nama warna tak terdaftar pun dengan benar (lanjutan (sss)); (uuuu) mutasi atas perubahan yang belum di-commit: `git checkout <berkas>` untuk mengembalikan mutasi ikut menghapus perubahan aslinya (terjadi di simulasi C-07 Claude chat) — commit lokal dulu, `git restore` per mutasi, `git status` bersih; (vvvv) `disabled` → `aria-disabled` bukan sekadar tampilan: `disabled` juga memblokir implicit submission (Enter di isian) dan membuat `toBeEnabled()` bermakna. Setelah diganti, penjaga pindah ke handler dan penantian e2e ke atribut — inventaris semua `toBeEnabled` dulu (C-08: 9 penantian di 4 spec, kartu lama menyebut 1); state "sebelum token" diuji deterministik dengan memblokir skrip Turnstile; (wwww) sebelum mengubah nilai token, inventaris semua pemakaiannya — `text-subtle` "hanya label mono" ternyata juga teks disabled di ±12 komponen dan dipatok `TOKENS.md`; dampaknya dibawa ke pemilik sebagai keputusan, bukan efek samping; (xxxx) tanpa set screenshot pembanding, verifikasi warna per piksel: hitung warna lama/baru per berkas, lalu bedakan inti huruf dari tepi anti-alias lewat kerumunan dan warna tetangga (`#8a8378` = campuran `#a89f95` di `#2a2320`); "tanpa pergeseran" dibuktikan dari diff yang hanya warna + ukuran terukur; (yyyy) tinjauan kartu UI mencari **di mana** elemen dirender (panel "Akun aktif" ada di `page.tsx`, di luar berkas yang diizinkan) dan membuka desain langsung, bukan ringkasan kartu (chip error 3c memakai `primary-tint`, bukan tint bahaya); (zzzz) kartu bertenggat dengan banyak butir dipecah menurut kebutuhan hilir: butir komponen yang dipakai sprint berikutnya dipisah dari butir tampilan lokal (lanjutan (ss)).
   Tambahan dari C-08 (2 Nov): (aaaaa) setiap instruksi uji lokal dari Claude chat menyertakan `npm run dev:db` (Docker menyala) — sejak C-05 `npm run dev` memakai Postgres lokal, dan tanpa container setiap endpoint auth yang menyentuh DB (termasuk mulai login Google: state OAuth di `verifications`) berakhir 500; terjadi di verifikasi Safari lokal C-08; (bbbbb) inventaris di kartu diklasifikasikan per elemen (nama tombol + halaman), bukan nama variabel — `submit` di `email-flows.spec.ts:148` ternyata tombol simpan `/reset-password` tanpa Turnstile; agent yang mencocokkan kartu dengan kode menangkapnya (lanjutan (nnnn), (pppp)); (ccccc) mutasi saat review menyasar elemen yang benar-benar dirender tes — `role="status"` pertama di `login-form.tsx` milik banner sukses yang tidak dirender, sehingga mutasinya tidak berarti; target dipilih lewat `id`; (ddddd) uji back-forward cache di perangkat nyata tidak butuh login yang berhasil: di Production, halaman error Google (`redirect_uri_mismatch`) cukup sebagai tujuan sebelum menekan Kembali; (eeeee) Safari bawaan tidak memindahkan fokus ke tombol/tautan dengan Tab — uji keyboard di Safari butuh Settings → Advanced → "Press Tab to highlight each item", atau pakai Chrome.
2. Tulis kartu Sprint S1 (CMS kursus & materi) dengan `docs/tasks/_TEMPLATE-agent.md`; sumber: tabel fase di `docs/design/handoff/README.md` + `docs/prd/INDEX.md`.
3. Tahap 8 kapan saja sebelum pengguna nyata: beli domain → Vercel DNS (H-03), Resend (H-07). Saat itu juga: tambah redirect URI domain di Google OAuth, unggah logo & publish consent screen (sekarang Testing, redirect localhost saja), dan tambah hostname domain di widget Turnstile. Setelahnya uji login Google di Production dengan konsol terbuka (sisa verifikasi A-16b; kriteria di catatan "Header keamanan").
4. Jalur konten paralel: K-01 s/d K-06 (K-07 selesai).
5. Sebelum rilis publik: putuskan OQ-12 (Vercel Pro atau Cloudflare Workers).

## Prompt untuk melanjutkan di chat baru

```text
Saya sedang membangun BINZI (platform belajar gizi) dengan Next.js 16 +
AI coding agent (Claude Code). Terlampir docs/STATUS.md dan
docs/tasks/URUTAN-KERJA.md dari repo saya — baca keduanya sebagai konteks.
Baca bagian "Pembaruan 26 Des" di STATUS.md lebih dulu, lalu
"Pembaruan 25 Des", "Pembaruan 24 Des", "Pembaruan 5 Des", "Pembaruan 2 Des", "Pembaruan 1 Des", "Pembaruan 30 Nov", "Pembaruan 28 Nov", "Pembaruan 22 Nov (sore)", "Pembaruan 22 Nov",
"Pembaruan 21 Nov", "Pembaruan 20 Nov", "Pembaruan 19 Nov",
"Pembaruan 16 Nov", "Pembaruan 14 Nov", "Pembaruan 11 Nov",
"Pembaruan 10 Nov", "Pembaruan 9 Nov", "Pembaruan 8 Nov", "Pembaruan 7 Nov",
"Pembaruan 6 Nov", "Pembaruan 4 Nov malam", "Pembaruan 4 Nov", dan
"Pembaruan 3 Nov 2026 — target demo 20 Nov".
Demo 20 Nov batal; jadwal yang berlaku adalah "Rencana UAT internal 11 Des"
di Pembaruan 19 Nov, dan itu mengalahkan rencana sprint lama.
Spesifikasi lengkap ada di docs/prd/ dan aturan agent di CLAUDE.md;
repo publik di github.com/adiynsyah/binzi. Repo di mesin saya ada di
~/Project/React/binzi-new dan tertaut ke project Claude "Binzi" (Link local
folder): baca kode, kartu, desain, dan branch PR dari sana (minta akses
folder bila belum terbaca). Sandbox chat tidak bisa memasang paket npm,
jadi tes tidak bisa diulang di sandbox; verifikasi tampilan dan alur bisa
lewat browser bawaan aplikasi desktop terhadap npm run dev di mesin saya.
Posisi terakhir (26 Des): A1–A8, B1, A9a, gladi A9b, A9c-1 … A9c-4,
C-12 (#178), C-15 (#182), B3/S5-07 ulangi kursus (#185) dan S5-06b (#187)
di-merge; situs Production di https://binzi.id; email keluar lewat
mail.binzi.id, email masuk halo@binzi.id (ImprovMX). main = 16bc435;
migrasi terakhir 0004; Next 16.4.1. UAT internal belum dijadwalkan ulang.
Berikutnya:
- C-13 Next 16.5.2 dan C-14 better-auth + parse5 mulai Sel 29 Des;
  C-14 sebelum Rab 6 Jan (tebing gate, STATUS 25 Des).
- S6-05 Tentang + legal + persetujuan penelitian: kartu siap 26 Des,
  teks final di docs/content/legal/, migrasi 0005; lalu Modul Artikel S4
  (kartu S4-01 siap, migrasi 0006).
- Jadwal ulang UAT: gladi ulang singkat + akun P1–P4 (tugas no. 28).
- Tugas pemilik: lihat "Tugas pemilik" di 26 Des, 25 Des, 24 Des, 5 Des, 2 Des.
- Setelah UAT: putaran 2 (daftar di kartu A9c), lalu S2-02b → S1-05 →
  C-10 (video ke R2) sebelum peserta penelitian.
Claude chat tidak menjalankan git yang mengubah keadaan di repo saya;
baca dengan GIT_OPTIONAL_LOCKS=0, tinjau PR dari klon sendiri.
Gate audit main: 2 excused / 0 blocking (audit lokal di awal sesi setelah jeda panjang). Uji lokal selalu dengan npm run dev:db.
Branch main diproteksi (wajib PR, check ci + e2e) — docs juga lewat PR.
Setiap kartu ditinjau terhadap main sebelum sesinya; rencana agent ditinjau
di chat; PR ditinjau dari branch-nya. Screenshot e2e diambil dengan
E2E_SCREENSHOT_DIR=~/binzi-<kartu>-screenshots.
```
