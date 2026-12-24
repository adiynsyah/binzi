# S5-07 · Ulangi kursus: reset progres, siklus baru membuka semua quiz, riwayat nilai siklus lama tetap terlihat

| | |
|---|---|
| **Pemilik** | Agent — satu sesi, satu branch, satu PR |
| **Bergantung pada** | S5-02 (Final Quiz, `enrollments.status`), S5-03 (Nilai Saya), S5-04 (progres kursus, Kursus Saya), S3-03 (laporan & reset attempt QZ-19). Semua sudah di `main` |
| **Target** | Kartu B3 (URUTAN-KERJA). Perkiraan **±3 hari** (bukan 2: butuh migrasi siklus) |
| **Branch** | `s5/s5-07-ulangi-kursus` |

> **Dibuat 24 Des 2026** di Claude chat terhadap `main` `2c108aa` (#182). Fakta kode yang dirujuk ada di "Catatan tinjauan 24 Des" di akhir kartu.
>
> **Keputusan teknis kartu** (usulan Claude chat; agent boleh mengusulkan alternatif di rencana dengan alasan, tapi jangan menyimpang tanpa persetujuan):
>
> 1. **Siklus berjalan = `enrollments.reset_count + 1`.** Siklus pertama = 1.
> 2. **Satu migrasi aditif `0004`** (dijalankan pemilik di binzi-dev **sebelum** merge, pola `0002`/`0003`; kode lama harus tetap jalan di atas skema baru):
>    - `quiz_attempts.cycle integer not null default 1` → semua attempt lama otomatis siklus 1;
>    - tabel `enrollment_cycles` — potret beku satu siklus yang ditutup saat reset: `id uuid pk`, `enrollment_id` FK `enrollments` (`on delete restrict`), `cycle int not null`, `lesson_average_percent numeric(5,2) null`, `final_quiz_score_percent numeric(5,2) null`, `final_score_percent numeric(5,2) null`, `status enrollment_status not null`, `completed_at timestamptz null`, `reset_at timestamptz not null default now()`, `unique(enrollment_id, cycle)`.
>    - Alasan potret: Nilai Akhir siklus lama harus **beku** dengan bobot saat itu (data penelitian); bila bobot `score.*_weight` di pengaturan berubah kelak, riwayat tidak boleh ikut berubah.
> 3. **Attempt "hidup" selalu dibatasi siklus berjalan.** Setiap pembacaan attempt untuk gerbang, halaman quiz, progres, Nilai Saya, dan rekam belajar staf menambah `cycle = <siklus berjalan>` di samping `reset_at is null` yang sudah ada. Insert attempt menulis `cycle = <siklus berjalan>`. `attempt_number` tetap naik lintas siklus (`selectNextAttemptNumber` sudah menghitung semua baris) — unique `(quiz_id, user_id, attempt_number)` tidak berubah.
> 4. **Reset adalah satu transaksi** di modul `progress` (`resetCourse`), route baru `POST /api/progress/courses/[courseId]/reset` (pola route `enroll`). Urutan:
>    1. kunci baris `enrollments` milik actor untuk kursus itu `FOR UPDATE`; tidak terdaftar / kursus tidak `PUBLISHED` → **404** (pesan sama dengan route `enroll`);
>    2. `status = IN_PROGRESS` → **409** "Kursus ini belum selesai." (termasuk klik ganda: permintaan kedua melihat status yang sudah `IN_PROGRESS`);
>    3. ada attempt `IN_PROGRESS` di kursus itu → **409**; ada laporan attempt `PENDING` (S3-03) di kursus itu → **409** — keduanya dengan pesan yang menjelaskan apa yang harus diselesaikan dulu;
>    4. insert `enrollment_cycles` untuk siklus berjalan: rata quiz materi & Nilai Akhir **dari nilai tersimpan** (`lesson_progress.quiz_score_percent`, `enrollments.final_score_percent`) — jangan dihitung ulang; skor Final dari attempt Final siklus itu;
>    5. hapus baris `lesson_progress` enrollment itu (PRD §11.4 no. 6: "mengosongkan `lesson_progress`") — `quiz_attempts` **tidak pernah** dihapus;
>    6. update `enrollments`: `reset_count + 1`, `status = IN_PROGRESS`, `progress_percent = 0`, `final_score_percent = null`, `completed_at = null`, `last_lesson_id = null`. `enrolled_at` dan `total_seconds_spent` tetap.
> 5. **"Nilai berlaku"** (16a catatan bawah, §6.3.3): siklus berjalan bila sudah punya minimal satu attempt `SUBMITTED`/`EXPIRED`; selain itu potret siklus sebelumnya. Nilai Akhir siklus yang belum selesai = belum ada ("—"), sama seperti kursus siklus 1 yang belum selesai.
> 6. **Hanya peserta (MEMBER)** yang boleh me-reset kursusnya sendiri (`assertMemberRole`, pola modul `progress`). Tanpa audit log (bukan tindakan staf); tanpa rate limit baru.
> 7. **Tanpa dependensi baru, tanpa token warna baru** (`cycle-tint` / `cycle-tint-text` sudah ada di `tokens.css`), CSP tidak berubah.

## Tujuan
Peserta yang sudah menyelesaikan kursus bisa mengulanginya dari awal (CRS-12): progres materi kembali nol, semua quiz materi dan Final Quiz terbuka lagi masing-masing **satu kesempatan**, dan nilai siklus sebelumnya tetap tersimpan serta terlihat di Nilai Saya sebagai riwayat (PRD §6.3.3, §14.5).

## Baca dulu (hanya ini)
- `CLAUDE.md`
- `docs/prd/sections/06-2-kursus-materi.md` (CRS-12), `06-3-quiz-sistem-penilaian.md` (§6.3.3), `11-model-data.md` (§11.4 no. 6 & 8), `14-acceptance-criteria.md` (§14.5)
- `docs/design/screens/16a.md + 16a.png` (konfirmasi desktop & sheet mobile, kartu setelah reset), `16b.md + 16b.png` (Nilai Saya dengan riwayat siklus), `7k.md + 7k.png` (kursus selesai — **lihat koreksi copy di bawah**), `16c.md` (badge status)
- `docs/design/handoff/README.md` baris "Catatan lama di 13b soal ulangi kursus" (koreksi turn 16)

## Kerjakan
1. **Migrasi `0004` + skema Drizzle** sesuai keputusan no. 2. Tes integrasi: baris lama ber-`cycle = 1`; unique `(enrollment_id, cycle)` menolak duplikat.
2. **Siklus di modul `attempt`** (keputusan no. 3): `insertAttemptInTx` menerima siklus; `selectAttemptByQuizAndUser`, `selectFinalAttemptResults`, `selectRunningFinalAttempts`, `selectRunningAttemptsForCourse`, dan query rekam staf difilter siklus berjalan. Konteks quiz (`loadLessonQuizContext`, `loadFinalQuizContext`) mengembalikan siklus berjalan. **Daftar semua query attempt yang disentuh beserta alasannya di rencana** — yang tidak difilter harus disebut kenapa aman.
3. **Reset** (keputusan no. 4): `resetCourse` + route `POST /api/progress/courses/[courseId]/reset`. Isi permintaan `{ "confirm": true }` divalidasi Zod. Respons sukses mengembalikan siklus baru.
4. **Halaman progres kursus `/belajar/[slug]`, keadaan selesai (7k):** tambah blok "Ulangi kursus ini" + tombol "Ulangi kursus". **Copy 7k soal ulangi sudah usang** ("Nilai tidak ikut direset… tidak bisa diperbaiki dengan mengulang") — ganti dengan isi yang sesuai 16a/§6.3.3: progres kembali nol, semua quiz terbuka lagi satu kesempatan, nilai siklus sebelumnya tetap tersimpan di Nilai Saya. Tulis copy pengganti di rencana untuk disetujui.
5. **Dialog konfirmasi (16a):** komponen `Dialog` yang ada (560 desktop, sheet < 640px). Desktop: tiga butir bernomor dengan **angka nyata** (jumlah materi, jumlah quiz materi, Final), baris peringatan "Nilai Akhir yang tampil akan diganti nilai siklus ke-N — termasuk bila nilainya lebih rendah dari {Nilai Akhir sekarang}.", centang "Saya mengerti…" **wajib** sebelum "Ya, ulangi kursus" aktif, "Batal". Sheet mobile: versi ringkas 16a. Tombol menampilkan status memuat; gagal → pesan error di dialog (bukan alert browser). Fokus & Esc mengikuti `Dialog`.
6. **Setelah reset:** arahkan ke Kursus Saya dengan banner sukses 16a ("Kursus direset. Anda sekarang di siklus ke-N — mulai lagi dari Materi 1."). Kartu kursus menampilkan chip **"Siklus ke-N"** (`cycle-tint`), "0/N materi", baris "Siklus {N−1} · Nilai Akhir {x} — tersimpan di Nilai Saya", tombol "Mulai Materi 1" dan "Lihat riwayat nilai" (→ `/belajar/nilai`). Chip siklus juga tampil di halaman progres kursus selama `reset_count > 0`.
7. **Nilai Saya (16b):**
   - kalimat pengantar 16b hanya bila ada kursus dengan `reset_count > 0`;
   - kepala kursus: chip "Siklus ke-N", meta "… · diulang N×";
   - nilai & tabel = **nilai berlaku** (keputusan no. 5);
   - bagian "Riwayat siklus sebelumnya" · "TIDAK DIHITUNG SEBAGAI NILAI BERLAKU": satu baris per potret ("Siklus 1 · rata quiz 88 · Final 92", Nilai Akhir, tanggal), "Lihat rincian" membuka daftar nilai per quiz siklus itu (dari `quiz_attempts` siklus itu). **Tanpa** tautan pembahasan untuk siklus lama (lihat "Bukan lingkup").
8. **Rekam belajar staf `/cms/pengguna/[id]`:** cukup label "Siklus ke-N" bila `reset_count > 0`; angka mengikuti siklus berjalan (fungsi yang sama dengan Nilai Saya).
9. **Tes:**
   - unit/integrasi `resetCourse`: 404, 409 (belum selesai, attempt berjalan, laporan PENDING, klik ganda), sukses (potret benar, `lesson_progress` kosong, enrollment ter-reset, attempt lama utuh);
   - gerbang: setelah reset, quiz materi & Final bisa dimulai **sekali** lagi; attempt kedua di siklus yang sama → 409; reset attempt admin (QZ-19) di siklus 2 tetap bekerja;
   - nilai berlaku: sebelum quiz siklus 2 → potret siklus 1; setelah satu quiz → siklus 2;
   - e2e: peserta menyelesaikan kursus (helper seed yang ada) → Ulangi (centang wajib) → Kursus Saya banner + chip → materi 1 terbuka, materi 2 terkunci → quiz materi 1 bisa dikerjakan → Nilai Saya menampilkan siklus 2 + riwayat siklus 1; screenshot 360/1280 dialog, sheet, Kursus Saya, Nilai Saya; axe tanpa pelanggaran baru.

## Bukan lingkup tugas ini
- Pembahasan (review jawaban) untuk attempt siklus lama — halaman quiz hanya membaca siklus berjalan. Putaran berikut.
- Transkrip PDF (PRG-08), ekspor data (S5-08 / B4), filter Kursus Saya.
- Mengisi `total_seconds_spent` (belum pernah ditulis kode mana pun).
- Riwayat siklus rinci di CMS (cukup label, Kerjakan no. 8).

Jika pekerjaan menuntut menyentuh hal di luar lingkup, **berhenti dan tanyakan**.

## Berkas yang boleh dibuat/diubah
- `src/db/schema/progress.ts`, `src/db/schema/quiz.ts`, `src/db/migrations/0004_*` (+ `meta/`)
- `src/modules/progress/**`, `src/modules/attempt/**` (beserta tesnya)
- `src/modules/recovery/**` **hanya** bila query laporan/reset attempt perlu filter siklus — sebut di rencana
- `src/app/api/progress/courses/[courseId]/reset/route.ts` (baru)
- `src/app/(learn)/belajar/**` halaman yang terdampak, `src/components/learn/**`
- `src/app/(cms)/cms/pengguna/[id]/**` dan komponen rekam belajar staf (label siklus saja)
- `e2e/**` (spec + helper)

## Selesai jika
- [ ] §14.5 terpenuhi: reset → progres nol, `reset_count + 1`, semua quiz bisa dikerjakan **sekali** lagi, riwayat siklus sebelumnya terlihat di Nilai Saya dengan label siklus.
- [ ] §11.4 no. 6 & 8: `quiz_attempts` tidak pernah dihapus; attempt kedua di siklus yang sama tetap 409.
- [ ] Nilai Akhir siklus lama beku (potret), tidak dihitung ulang.
- [ ] Semua state 16a, 16b, dan blok ulangi di 7k (dengan copy terkoreksi) ada di 360/768/1280.
- [ ] Migrasi `0004` aditif; kode `main` lama tetap lolos di atas skema baru (sebut cara membuktikannya).
- [ ] Definisi selesai di `CLAUDE.md` terpenuhi.

## Verifikasi otomatis (agent menjalankan, hasilnya dilampirkan di PR)
- `npm run check` · `npm run build` · `npm run e2e` penuh · `node scripts/check-audit.mjs`
- Tabel mutasi (minimal): filter siklus dihapus dari gerbang → tes 409 siklus sama merah; potret tidak ditulis → tes riwayat merah; `lesson_progress` tidak dihapus → tes progres nol merah; centang tidak wajib → tes dialog merah.

## Verifikasi oleh kamu (sebelum merge)
- [ ] Jalankan migrasi `0004` di binzi-dev (`npm run db:migrate:binzi-dev`) **sebelum** merge; cek `select count(*) from enrollment_cycles` = 0 dan `select distinct cycle from quiz_attempts` = 1.
- [ ] Setelah deploy, di `https://binzi.id` dengan akun peserta uji yang sudah menyelesaikan kursus [DEMO]: Ulangi → Kursus Saya siklus 2 → kerjakan quiz materi 1 → Nilai Saya menampilkan siklus 2 + riwayat siklus 1.

---
Akhiri sesi dengan **ringkasan PR** sesuai format di `docs/tasks/README.md`.

## Catatan tinjauan 24 Des (fakta kode di `2c108aa`)
- `enrollments.reset_count` sudah ada (`src/db/schema/progress.ts:65`, default 0) dan belum dipakai kode mana pun; tidak ada kode "ulangi" sama sekali.
- `quiz_attempts` tidak punya penanda siklus; attempt "hidup" dicari dengan `reset_at is null` + `attempt_number` tertinggi (`src/modules/attempt/queries.ts` `selectAttemptByQuizAndUser`). Tanpa kolom siklus, attempt siklus 1 akan memblokir quiz siklus 2 (409 "Quiz ini sudah dikerjakan.").
- Nilai materi dibaca dari `lesson_progress.quiz_score_percent`; nilai Final dari attempt Final tertinggi (`getGradesPage`) — setelah reset keduanya akan berselisih tanpa filter siklus.
- Migrasi terakhir di repo `0003_course_cover` (S1-06); STATUS masih menulis `0002` — dikoreksi di pembaruan docs berikutnya.
- Route pola: `src/app/api/progress/courses/[courseId]/enroll/route.ts`.
- Copy 7k soal ulangi masih versi lama (sebelum koreksi turn 16); 16a/16b dan `docs/design/handoff/README.md` memuat versi benar.
