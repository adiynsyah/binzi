# S5-06b · Hitungan "kursus selesai" di `/cms/pengguna` mengikuti nilai berlaku (setelah ulangi kursus)

| | |
|---|---|
| **Pemilik** | Agent — satu sesi, satu branch, satu PR |
| **Bergantung pada** | S5-06 (pengguna CMS), S5-07 (ulangi kursus, `enrollment_cycles`). Keduanya sudah di `main` |
| **Target** | Perapian kecil temuan PR #185. Perkiraan **±½ hari** |
| **Branch** | `s5/s5-06b-hitungan-selesai` |

> **Dibuat 25 Des 2026** di Claude chat terhadap `main` `80ac553` (#185).
>
> **Keputusan kartu** (usulan Claude chat, disetujui pemilik lewat merge kartu ini): angka "selesai" di daftar dan kepala detail pengguna mengikuti **aturan nilai berlaku** yang sama dengan Nilai Saya dan baris kursus di detail pengguna (S5-07 keputusan 5). Alasannya, satu layar tidak boleh menampilkan dua angka yang berbeda. Alternatif "pernah selesai di siklus mana pun" ditolak karena berselisih dengan baris detail begitu siklus baru punya nilai.

## Masalah
`completedCountSql` (`src/modules/user/queries.ts`) menghitung enrollment ber-status `COMPLETED`/`PASSED`. Setelah peserta menekan "Ulangi kursus", status enrollment kembali `IN_PROGRESS`, jadi daftar `/cms/pengguna` dan kepala detail tidak lagi menghitung kursus itu selesai. Padahal baris kursus di detail yang sama masih menampilkan "Selesai/Lulus" dari potret siklus sebelumnya (`effectiveCycleOf` di `src/modules/attempt/serializer.ts`), karena siklus baru belum punya nilai.

## Kerjakan
1. Ubah `completedCountSql`. Sebuah kursus dihitung selesai bila **status berlakunya** `COMPLETED`/`PASSED`:
   - siklus berjalan sudah punya hasil (minimal satu `lesson_progress` ber-`quiz_attempted` dengan nilai di enrollment itu, **atau** attempt Final `SUBMITTED`/`EXPIRED`, `reset_at is null`, `cycle = reset_count + 1`) → pakai `enrollments.status`;
   - belum ada hasil dan `reset_count > 0` → pakai `enrollment_cycles.status` dari baris `cycle = reset_count`;
   - `reset_count = 0` → `enrollments.status` (perilaku lama).
   Tulis padanan SQL ini di rencana dan sebut fungsi TypeScript yang menjadi acuannya (`runningCycleHasResult` + `effectiveCycleOf`).
2. **Tes kesetaraan**: satu tes integrasi membangun keadaan berikut, lalu memastikan hitungan SQL di daftar **sama** dengan jumlah baris `status !== "IN_PROGRESS"` dari `getLearnerRecordForStaff` untuk pengguna yang sama:
   - kursus belum pernah diulang (selesai dan belum);
   - baru diulang, belum ada nilai siklus 2;
   - siklus 2 sudah punya satu nilai materi;
   - siklus 2 selesai lagi.
3. Komentar `list = detail` di atas `courseCountSql` diperbarui.

## Bukan lingkup tugas ini
- Mengubah `courseCountSql` (jumlah kursus tidak berubah oleh ulangi).
- Tampilan apa pun. Angka di layar otomatis ikut.

## Berkas yang boleh dibuat/diubah
- `src/modules/user/queries.ts` dan tesnya (`user-admin.integration.test.ts`)
- Helper seed tes yang sudah ada untuk siklus (`src/modules/progress/course-reset.integration.test.ts` boleh dijadikan rujukan, tidak diubah)

## Selesai jika
- [ ] Empat keadaan di atas memberi angka yang sama di daftar, kepala detail, dan baris detail.
- [ ] `npm run check` hijau; `npm run e2e` spec `cms-pengguna*` lulus.
- [ ] Mutasi: hapus cabang potret (pakai `enrollments.status` saja) → tes kesetaraan merah.

## Verifikasi oleh kamu
- [ ] Setelah deploy, buka `https://binzi.id/cms/pengguna` dan cari "UAT Peserta Lima" (sudah mengulang [DEMO], siklus 2 sudah punya nilai materi 1). Kursus itu **tidak** dihitung selesai, sama dengan baris "Sedang berjalan" di detailnya.

---
Akhiri sesi dengan **ringkasan PR** sesuai format di `docs/tasks/README.md`.
