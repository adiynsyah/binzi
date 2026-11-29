# S5-06 · Pengguna CMS `/cms/pengguna`: daftar, detail progres & nilai, ubah peran, nonaktifkan

| | |
|---|---|
| **Pemilik** | Agent — satu sesi, satu branch, satu PR |
| **Bergantung pada** | **S3-03 / A7** (#156: modul `recovery`, `/cms/reset-attempt/baru?email=`, `/cms/reset-attempt/[nomor]`, baris `attempt.reset` di `audit_logs`). Juga **A-09/A-11** (Better Auth, hook sesi), **A-12** (RBAC, `user:role` mencabut sesi), **A-15** (shell CMS, item menu "Pengguna & peran"), **S5-03** (`loadGradeCourses`, `selectFinalAttemptResults`), **S5-05** (`findAccountSecurity`) |
| **Target** | A8 rencana UAT internal 11 Des (STATUS 19 Nov). Perkiraan ±2 hari, lihat "Catatan jadwal" |
| **Branch** | `s5/s5-06-pengguna-cms` |

> **Dibuat 28 Nov 2026** di Claude chat terhadap `main` `6cbf217` (#155), lalu **ditinjau ulang malam harinya terhadap `cf00bff`** (#156, A7 di-merge). Fakta A7 yang dipakai kartu ini ada di "Catatan tinjauan 28 Nov".
>
> **Keputusan teknis kartu** (usulan Claude chat, disetujui bersama kartu):
>
> 1. **Tanpa migrasi, tanpa dependensi baru, tanpa token warna baru, CSP tidak berubah.** Semua kolom sudah ada sejak `0000`: `users.role`, `users.status` (`ACTIVE`/`SUSPENDED`/`DELETED`), `users.last_login_at`, `users.deleted_at`, `sessions`, `accounts`, `audit_logs`.
> 2. **Pembagian peran mengikuti §3.2 dan catatan desain 25a–25d.** Semua aksi pada akun **sendiri** ditolak (409): ubah peran, nonaktifkan, aktifkan kembali, keluarkan dari semua perangkat. Akun sendiri diurus lewat `/profil`.
>
>    | Aksi | ADMIN | SUPER_ADMIN |
>    |---|---|---|
>    | Lihat daftar & detail siapa pun | ✓ | ✓ |
>    | Keluarkan dari semua perangkat · Nonaktifkan · Aktifkan kembali | hanya target MEMBER/EDITOR; target ADMIN/SUPER_ADMIN → 403 | semua target kecuali diri sendiri |
>    | Ubah peran | ✗ (label terkunci "Hanya Super admin", 25b) → 403 | semua target kecuali diri sendiri |
> 3. **Tidak ada pengguna tanpa pengelola.** Setiap mutasi berjalan dalam satu transaksi yang **mengunci baris aktor dan target dulu** (`select … where id in (aktor, target) order by id for update`), lalu **membaca ulang** keduanya dengan statement terpisah (STATUS 10 Nov, pelajaran no. 3). Aktor yang di DB sudah bukan ACTIVE atau perannya sudah turun di bawah syarat aksi → 403, walau sesi dan argumen `actor` masih menyebut peran lama.
>
>    Karena aktor ≠ target dan aksi atas SUPER_ADMIN hanya boleh oleh SUPER_ADMIN yang ACTIVE, minimal satu SUPER_ADMIN aktif (aktor itu sendiri) selalu tersisa. Kunci berurutan `id` mencegah dua SUPER_ADMIN saling menurunkan atau menonaktifkan bersamaan: transaksi kedua menunggu, lalu membaca ulang aktornya yang sudah berubah → 403. Tidak ada kueri "hitung SUPER_ADMIN tersisa".
> 4. **Ubah peran dan nonaktifkan selalu mencabut semua sesi target** dalam transaksi yang sama (STATUS butir "Kartu manajemen user"; pola `scripts/set-role.ts`). Masa sesi baru (30 hari / 8 jam) mengikuti peran saat masuk berikutnya, lewat hook sesi A-09 yang sudah ada.
> 5. **Gerbang masuk untuk akun nonaktif** (25d, panel kanan). Dibangun di `databaseHooks.session.create.before` `src/modules/auth/better-auth.ts`, yang sudah membaca `role` untuk masa sesi staf. Kueri itu diperluas membaca `status`, lalu:
>    - `SUSPENDED` → `throw new APIError("FORBIDDEN", { code: "account_suspended", message: … })`;
>    - `DELETED` → `APIError.from("UNAUTHORIZED", BASE_ERROR_CODES.INVALID_EMAIL_OR_PASSWORD)`, respons yang sama persis dengan kata sandi salah (pola `sign-in.ts:546–568` better-auth). Perilaku akhirnya diputuskan B4.
>
>    `with-hooks.ts` better-auth 1.7.7 menjalankan `create.before` tanpa `try/catch`, jadi galat yang dilempar hook sampai ke endpoint apa adanya. Hook ini berjalan **setelah** kata sandi diperiksa. Kata sandi salah tetap 401 biasa, jadi status akun tidak bisa ditebak (25d). Jalur Google: `callback.ts` better-auth 1.7.7 meneruskan `APIError` ber-`code` dari `handleOAuthUserInfo` ke `errorCallbackURL` apa adanya (`?error=account_suspended`, baris 306–312). Tidak ada sesi yang dibuat di kedua jalur.
>
>    Tanpa gerbang ini, akun nonaktif yang memasukkan kata sandi benar mendapat sesi, lalu `toSessionUser` menganggapnya belum masuk. Pengguna kembali ke `/masuk` tanpa pesan apa pun, sementara endpoint Better Auth yang hanya butuh sesi (`/change-password`, `/list-sessions`) tetap terbuka untuknya.
> 6. **`users.last_login_at` mulai diisi** lewat `databaseHooks.session.create.after` (`set last_login_at = now()`, jam DB). "Terakhir aktif" = `greatest(users.last_login_at, max(enrollments.updated_at) milik user itu)`. Alasannya: sesi member berlaku 30 hari tanpa refresh, jadi waktu masuk saja tidak menggambarkan aktivitas belajar. `enrollments.updated_at` dicap ulang saat buka materi, simpan posisi video, dan kumpul Final (STATUS 22 Nov). Akun lama tanpa keduanya tampil "—".
> 7. **Daftar** (25a) dirender server dengan URL sebagai kontrak: `?q=`, `?saring=semua|member|staf|belum-verifikasi|nonaktif`, `?urut=aktif|daftar`, `?halaman=n`. Nilai tak dikenal jatuh ke bawaan, tidak pernah 400/500.
>    - 25 baris per halaman, konstanta baru `CMS_TABLE_PAGE_SIZE` di `src/lib/pagination.ts` (`PAGE_SIZE` 9 untuk kartu katalog tidak cocok untuk tabel admin). Klien tidak menentukan ukuran halaman.
>    - Hitungan tab **tidak** ikut pencarian (pola `course-list.tsx`). Jumlah hasil di kaki tabel ikut tab dan pencarian.
>    - Akun ber-`deleted_at` tidak tampil di mana pun (aturan modul README; alur "Dihapus · purge" milik B4).
> 8. **Pencarian** = `ILIKE` sebagian atas nama **atau** email, tidak peka huruf besar-kecil. `%`, `_`, dan `\` di-escape (`ESCAPE '\'`), input di-trim dan dipotong 100 karakter. Tanpa indeks baru: skala UAT ratusan akun.
> 9. **Progres & nilai di detail** (25b) dibaca lewat fungsi baru di **service `attempt`**: `getLearnerRecordForStaff(actor, { userId })` (ADMIN+). Fungsi itu memakai ulang `loadGradeCourses(db, userId)` dan `selectFinalAttemptResults(userId, …)`, sehingga angka di CMS = angka di Nilai Saya peserta (S5-03: satu angka, satu sumber). Fungsi yang sudah ada di `attempt` dan `progress` tidak diubah.
> 10. **Reset tidak dibangun ulang.** Kolom Aksi "Reset…" menaut ke `/cms/reset-attempt/baru?email={email}` (A7, keputusan 8), yang memegang semua penjaga reset. Quiz dengan laporan menunggu: "Dilaporkan {tanggal}" + tautan "Lihat laporan" ke `/cms/reset-attempt/{nomor}`. Data laporan dibaca lewat satu fungsi baca baru di **service `recovery`**.
> 11. **Riwayat admin** (25b) = baris `audit_logs` untuk user itu: `entity_type = 'user'` + `entity_id = userId`, ditambah baris A7 `action = 'attempt.reset'` + `entity_type = 'quiz_attempt'` yang `entity_id`-nya attempt milik user itu (dicocokkan lewat `quiz_attempts.user_id`, bukan `before.userId`). Maksimal 20, terbaru dulu, beserta alasannya. Alasan ada di `after.reason` untuk baris kartu ini dan di `after.resetReason` untuk baris A7 (`recovery/service.ts` `resetAttemptInTx`). `attempt_report.reject` (`entity_type = 'quiz_attempt_report'`) tidak ikut. Boleh untuk ADMIN (Q43). Tautan "Audit log →" **tidak** dirender: `/cms/audit-log` masih "Segera hadir".
> 12. **Tanpa email pemberitahuan** (H-07 belum, `MAIL_TRANSPORT=log`; pola A7 keputusan 6). Kaki 25c menjadi "Tercatat di audit log". Copy 25d `/masuk` yang menyebut `tanya@binzi.id` diganti "hubungi pengelola BINZI" *(usulan)*: domain belum dibeli (H-03), jadi alamat itu belum ada.
> 13. **Peran staf hanya untuk email terverifikasi.** Pilihan Ahli gizi/Admin/Super admin `disabled` untuk target `email_verified = false`, dengan alasan tertulis; server 409. Ini menggantikan "perubahan menunggu verifikasi" di 25c (tidak ada tempat menyimpan peran tertunda). Turun ke Member selalu boleh.
> 14. **Tidak dibangun:** Ekspor CSV, tombol "Tambah pengguna" (catatan 25a), "Email pengingat" di kotak Akun (belum ada preferensi notifikasi), nama perangkat di "Sesi aktif" (cukup jumlah; `user_agent` tidak pernah dibaca), foto profil Google (avatar inisial saja; `img-src` tetap `'self' data:`).
> 15. **RBAC: `/cms/pengguna` dari `exact` menjadi `prefix`** (ADMIN+), supaya `/cms/pengguna/[id]` tidak jatuh ke catch-all SUPER_ADMIN. **Tanpa `loading.tsx`** di folder rute baru (`notFound()` di bawahnya menjadi 200).

## Tujuan
Admin menemukan akun lewat nama atau email, melihat progres dan nilai peserta itu dari satu halaman, lalu menindak bila perlu: mengeluarkan dari semua perangkat, menonaktifkan (bisa dibatalkan), atau mengarahkan ke reset attempt. Super admin menaikkan atau menurunkan peran tanpa skrip `user:role`. Pemilik akun nonaktif mendapat pesan jelas saat mencoba masuk. Ini butir "kelola pengguna" skenario UAT admin (STATUS 19 Nov) dan CMS-09.

## Baca dulu (hanya ini)
- `CLAUDE.md`
- PRD: `docs/prd/sections/03-persona-role.md` (§3.2); `06-7-cms.md` (CMS-09, CMS-10); `06-1-autentikasi-akun.md` (AUTH-06, AUTH-07, AUTH-09); `02-decision-log.md` (Q43, Q44); `11-model-data.md` (`users`, `sessions`, `accounts`, `audit_logs`).
- `docs/STATUS.md`: "Pembaruan 28 Nov" (A7 di-merge, pelajaran); butir "Kartu manajemen user (ubah role)" dan "`users.last_login_at` belum diisi saat login" di "Pekerjaan kecil".
- Desain: `docs/design/screens/25a.md` + `.png` + `.html` (ukuran kolom), `25b.*`, `25c.*`, `25d.*`, `25t.*`. Catatan desain di setiap `.md` (kotak bergaris putus 25a, baris "alurnya di turn 26" 25b, kalimat di bawah 25c, keterangan 25d/25t) adalah **anotasi**, bukan copy, kecuali yang kartu ini sebut eksplisit.
- Kode:
  - `src/modules/README.md`; `src/modules/user/{schema,policy,queries,serializer,service}.ts` + `profile.integration.test.ts` (harness PGlite) + `schema.test.ts`;
  - `src/modules/auth/better-auth.ts` (header, `createAuthInstance`, `databaseHooks`) + `better-auth.integration.test.ts` + `google-oauth.integration.test.ts`;
  - `scripts/set-role.ts` (`setUserRole`: peran + cabut sesi satu transaksi);
  - `src/modules/attempt/{service,queries,serializer,policy}.ts` (`getGradesPage`, `selectFinalAttemptResults`, `toGradesPageDTO`); `src/modules/progress/service.ts` (`loadGradeCourses`, `GradeCourseContext`);
  - modul `src/modules/recovery/{service,queries,serializer}.ts` (A7: `resetAttemptInTx` untuk bentuk audit, `selectPendingReportsOfUser`, `selectReportReview`, `toReportReviewDTO`) + `serializer.test.ts`; `src/components/cms/reset-attempt-review.tsx` (kotak pelapor); `src/app/(cms)/cms/reset-attempt/baru/page.tsx` (`?email=` dibaca sebagai string, di-trim);
  - `src/lib/rbac.ts` + `rbac.test.ts`; `src/lib/errors.ts`; `src/lib/request-body.ts`; `src/lib/pagination.ts`; `src/lib/datetime.ts` + tes;
  - `src/app/api/user/profile/route.ts` (pola route); `src/app/(cms)/cms/pengguna/page.tsx` (placeholder); `src/app/(cms)/cms/kursus/[id]/page.tsx` (pola penjaga id → `notFound()`);
  - `src/components/cms/{cms-nav,cms-pages,course-list,content-doc-form}.tsx|ts` (`ContentDocBreadcrumb`), komponen CMS A7 (`reset-attempt*.tsx`);
  - `src/components/shared/auth/{auth-errors,login-form}.ts|tsx` + tes; `src/app/(auth)/masuk/page.tsx`;
  - `src/components/ui/{dialog,banner,avatar,button,field,textarea,badge-status,progress-bar}.tsx`.
- E2E: `e2e/fixtures.ts` (`createRoleAccount`, `signUpViaApi`, `markVerifiedInE2eDb`, `signInViaApi`, `withE2eDb`, `waitForCaptchaArmed`), `e2e/rbac.spec.ts` (tabel + oracle cakupan), `e2e/belajar-nilai.spec.ts` (`completeLessonViaApi`), `e2e/layout/helpers.ts` (`LONG_NAME`, `expectNoHorizontalScroll`, `expectTouchTarget`, `maybeScreenshot`, `createPublishedCourseViaApi`), `e2e/layout/axe.spec.ts`, `e2e/README.md`, `e2e/reset-attempt.spec.ts` (A7).

## Kerjakan

### 1. Gerbang masuk + `last_login_at` (modul `auth`, keputusan 5–6)
Di `createAuthInstance`:
- `session.create.before`: kueri yang sudah ada membaca `{ role, status }`. Urutan: status dulu (`SUSPENDED` → `APIError` 403 `account_suspended`; `DELETED` → 401 identik kata sandi salah, keputusan 5), lalu masa sesi staf seperti sekarang. User tak ditemukan → perilaku sekarang (tanpa override).
- `session.create.after` (baru): `update users set last_login_at = now() where id = session.userId`. Better-auth menjalankannya lewat `queueAfterTransactionHook`. Gagal tulis tidak boleh menggagalkan login: tangkap, `console.error` satu baris tanpa email, lanjut.
- Komentar kepala berkas diperbarui (butir baru "Card S5-06").

UI:
- `auth-errors.ts`: jenis `account_suspended`. `COPY` = "Akun ini sedang dinonaktifkan." (25d). `mapLoginError`: `status === 403 && code === "account_suspended"`. `mapCallbackError`: whitelist `account_suspended`.
- `login-form.tsx`: banner `account_suspended` bertitel copy di atas dengan deskripsi "Progress dan nilai Anda tetap aman. Bila menurut Anda ini keliru, hubungi pengelola BINZI." *(usulan, keputusan 12)*, pola cabang `email_not_verified`. Tanpa alasan admin.
- `/daftar` memakai `mapCallbackError` yang sama dan cukup menampilkan judulnya (form daftar tidak diubah).

Bila `APIError` dari hook **tidak** sampai ke klien sebagai 403 ber-`code` (email) atau ke `?error=account_suspended` (Google), berhenti dan laporkan hasil tes integrasinya. Jangan beralih ke `return false`: jalur itu menjawab `FAILED_TO_CREATE_SESSION` 401, yang tampil sebagai "Email atau password salah".

### 2. Modul `user` — kontrak & kebijakan
**Schema** (pure Zod, aman di klien, tanpa impor `@/db/schema`):
- `USER_ROLES = ["MEMBER", "EDITOR", "ADMIN", "SUPER_ADMIN"] as const` + tes kesetaraan dengan `userRoleEnum.enumValues` (di berkas tes, bukan di schema).
- `USER_ROLE_LABELS`: Member · Ahli gizi · Admin · Super admin. `USER_ROLE_DESCRIPTIONS` (copy 25c): Member "Belajar, mengerjakan quiz, melihat Nilai Saya." · Ahli gizi "Menulis artikel & kursus sebagai draf, mengirim untuk persetujuan. Tidak bisa menerbitkan." · Admin "Menyetujui & menerbitkan, kelola kategori, media, pengguna." · Super admin "Semua di atas + ubah peran, pengaturan sistem, audit log."
- `reasonField`: trim, `.min(1, "Isi alasan untuk melanjutkan.")` (25d) lalu `.min(10, "Alasan minimal 10 karakter.")` dan `.max(1000, "Maksimal 1000 karakter.")` (sama dengan A7).
- `changeRoleInput = z.strictObject({ role: z.enum(USER_ROLES), reason })`; `setStatusInput = z.strictObject({ status: z.enum(["SUSPENDED", "ACTIVE"]), reason })`. `revokeSessions` tanpa body.
- `listUsersQuery`: **bukan** `strictObject` (URL bisa membawa parameter lain). Tiap field dengan `.catch(…)`: `q` (string pertama bila array; trim; potong 100; kosong → tidak disaring), `saring` (enum, bawaan `semua`), `urut` (`aktif`|`daftar`, bawaan `aktif`), `halaman` (int ≥ 1, bawaan 1). `listUsersInput` lama (`{ page }`) diganti; tes lamanya disesuaikan dan disebut di PR.
- `USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/` (id Better Auth dan UUID seed). Dipakai halaman dan route sebelum service.

**Policy:** `adminCapabilities(actor, target)` murni → `{ changeRole, suspend, reactivate, revokeSessions, locked: "SELF" | "RANK" | null }`. Bentuknya tabel keputusan 2 ditambah status (nonaktifkan hanya ACTIVE, aktifkan hanya SUSPENDED). Dites lengkap: 4 peran aktor × 4 peran target × 2 status × diri/bukan diri. Fungsi yang **sama** dipakai DTO (tombol mana yang tampil) dan transaksi mutasi (setelah baca ulang). Halaman tidak pernah menjadi satu-satunya penjaga.

### 3. Modul `user` — baca
**`listUsersForCms(actor, rawQuery)`** (ADMIN+, role dulu lalu parse) → `{ counts, total, page, pageSize, totalPages, items }`.
- `counts`: satu kueri `count(*) filter (where …)` untuk `semua`, `member` (`role = 'MEMBER'`), `staf` (`role <> 'MEMBER'`), `belumVerifikasi` (`email_verified = false`), `nonaktif` (`status = 'SUSPENDED'`), `mingguIni` (`created_at >= now() - interval '7 days'`, jam DB). Semua dengan `deleted_at is null`.
- `items` per baris: `id`, `name`, `email`, `role`, `status`, `emailVerified`, `loginMethods` (`{ password, google }` dari `accounts`: `credential` + `password is not null`, dan `google`; dihitung di SQL, hash tidak pernah dipilih), `courseCount` + `completedCount`, `lastActiveAt`.
  - `courseCount`/`completedCount`: enrollments yang kursusnya `PUBLISHED`, sama dengan filter `loadGradeCourses`, supaya angka daftar = angka detail. Selesai = `COMPLETED`/`PASSED`.
  - `lastActiveAt` (keputusan 6).
  - Subquery agregat ditulis dengan **alias tabel tangan dan nama tabel luar tangan** (STATUS 10 Nov no. 1, 22 Nov sore: drizzle 0.45.3 membuang nama tabel di SELECT satu tabel). Bukti di rencana: `toSQL()` setiap subquery.
- Urutan: `aktif` → `lastActiveAt desc nulls last, created_at desc, id desc`; `daftar` → `created_at desc, id desc`.
- `halaman` > `totalPages` → halaman terakhir (bukan galat). `total` = jumlah setelah tab + pencarian.

**`getUserForCms(actor, { userId })`** (ADMIN+) → DTO detail: `id`, `name`, `email`, `emailVerified`, `role`, `status`, `createdAt`, `lastActiveAt`, `loginMethods`, `activeSessionCount` (`findAccountSecurity`), `courseCount`/`completedCount`, `isSelf`, `capabilities` (§2), `history` (keputusan 11). Tidak ditemukan atau `deleted_at` terisi → `NotFoundError`.
- **Allowlist** `Object.keys` dites. Tidak pernah membawa `phone`, `image`, `deletedAt`, `updatedAt`, token, `ip`, `user_agent`, hash, atau id aktor riwayat (riwayat membawa **nama** aktor saja).
- `history` per baris: `action` (allowlist: `user.role_change`, `user.suspend`, `user.reactivate`, `user.sessions_revoke`, `attempt.reset`), `actorName`, `createdAt`, `reason` (`after->>'reason'` untuk `user.*`, `after->>'resetReason'` untuk `attempt.reset`; `null` bila tidak ada), dan `fromRole`/`toRole` khusus `user.role_change`. Aksi di luar allowlist tidak dikirim. `after.internalNote` baris A7 **tidak** ikut DTO (riwayat cukup alasan untuk peserta).

### 4. Modul `user` — mutasi (keputusan 2–4)
Semua: role dulu (`changeUserRole` SUPER_ADMIN, dua lainnya ADMIN) → parse → `db.transaction`. **Semua baca dan tulis di dalam transaksi lewat `tx`** (STATUS 19 Nov no. 4). Langkah transaksi:
1. Kunci: `select id from users where id in (aktor, target) order by id for update`.
2. Baca ulang aktor dan target (statement terpisah, kolom eksplisit, `deleted_at is null`). Target tidak ada → 404. Aktor tidak ada, bukan ACTIVE, atau di bawah peran minimum aksi → 403.
3. `adminCapabilities(aktorDB, targetDB)`. Diri sendiri → 409 "Tindakan ini tidak bisa dilakukan pada akun Anda sendiri." *(usulan)*. Peran tidak cukup terhadap target → 403. Status atau peran sudah sama → 409 dengan pesan per kasus *(usulan)*.
4. Tulis + `audit_logs` (`entityType: "user"`, `entityId: target`, `ip: null`).

| Fungsi | Penjaga khusus | Tulis | Audit |
|---|---|---|---|
| `changeUserRole(actor, userId, input)` | peran sama → 409; peran staf + `email_verified = false` → 409 "Email pengguna ini belum terverifikasi." *(usulan)* | `role`; `delete from sessions where user_id = target` | `user.role_change`: before `{ role }`, after `{ role, reason, revokedSessions }` |
| `setUserStatus(actor, userId, input)` | SUSPENDED butuh ACTIVE, ACTIVE butuh SUSPENDED | `status`; saat SUSPENDED juga hapus semua sesi target | `user.suspend` / `user.reactivate`: before `{ status }`, after `{ status, reason, revokedSessions }` |
| `revokeUserSessions(actor, userId)` | — (0 sesi tetap 200, tetap tercatat) | hapus semua sesi target | `user.sessions_revoke`: before `{ activeSessions: n }`, after `{ activeSessions: 0 }` |

`revokedSessions` dan `activeSessions` = jumlah baris yang benar-benar dihapus (`returning`), bukan hitungan sebelumnya. `users.updated_at` boleh ikut tercap (`$onUpdate`). Hapus sesi selalu ber-`where user_id = target`.

### 5. Modul `attempt` — `getLearnerRecordForStaff` (keputusan 9)
`attempt/policy.ts`: `assertAdminRole(actor)` (403). Service: role dulu, parse `{ userId }`, lalu `loadGradeCourses(db, userId)` + `selectFinalAttemptResults(userId, finalQuizIds)` + `selectQuizGradeSettings` bila perlu. Serializer **baru** `toLearnerRecordForStaffDTO` (`toGradesPageDTO` tidak diubah):
- `courses[]`: `title`, `status` (`IN_PROGRESS` | `COMPLETED` | `PASSED`), `lessonCount`, `completedLessons` (materi dengan hasil quiz), `finalScore` (Nilai Akhir, **dibulatkan biasa**, `null` bila belum).
- `quizRows[]`, urutan transkrip (kursus → materi → Final):
  - `quizId`, `kind` (`LESSON`/`FINAL`), `label` ("{judul kursus} · Materi {n}" / "Final Quiz · {judul kursus}");
  - `score` (dibulatkan **ke bawah**, `null` bila belum);
  - `submittedAt` (ISO);
  - `state`: `done` | `not-started` | `locked`. `locked` dari `unlocked` konteks; Final terkunci = belum semua materi selesai;
  - `resettable` = attempt hidup selesai ada. Kelayakan sebenarnya diputuskan halaman A7.
- Allowlist dites: tanpa `quizHref`/`reviewHref` peserta, tanpa id attempt.
- Data peserta lain di tabel yang sama tidak pernah ikut (tes dua peserta; STATUS 19 Nov no. 2).

### 6. Modul `recovery` — `listPendingReportsForUser` (keputusan 10)
Satu fungsi baca baru di service A7: `assertAdminRole` (sudah ada di `recovery/policy.ts`) → parse `{ userId }` → `[{ number, quizId, createdAt }]` untuk laporan `PENDING` milik user itu, urut `created_at asc, id asc`. A7 belum mengekspor fungsi setara. Kueri `selectPendingReportsOfUser` yang ada hanya membawa `{ attemptId, number }` dan dipakai `findUserForManualReset`, jadi **jangan diubah**. Tambahkan kueri baru di `recovery/queries.ts` yang menggabungkan `quiz_attempts` untuk `quiz_id` (filter `quiz_attempt_reports.user_id`).

### 7. Route API (pola `src/app/api/user/profile/route.ts`)
Role dulu, `USER_ID_PATTERN` gagal → 404 sebelum service, `readJsonBody` 4096, galat domain tidak di-log.
- `POST /api/cms/users/[userId]/role` (SUPER_ADMIN) → 200 `{ data: { role } }`.
- `POST /api/cms/users/[userId]/status` (ADMIN) → 200 `{ data: { status } }`.
- `DELETE /api/cms/users/[userId]/sessions` (ADMIN) → 200 `{ data: { revoked } }`.

### 8. RBAC + format waktu
- `src/lib/rbac.ts`: `{ path: "/cms/pengguna", match: "prefix", minRole: "ADMIN" }` + tes matriks (EDITOR `/cms/pengguna/abc` → 403, ADMIN → lolos). Tes `cms-nav`: item "Pengguna & peran" aktif di `/cms/pengguna/abc`.
- `src/lib/datetime.ts`: `formatWibActivity(date, now = new Date())` → "Hari ini 08.12" (hari kalender WIB yang sama) · "Kemarin" · `formatWibDate` selain itu. Tes batas tengah malam WIB (16.59/17.00 UTC) dengan `now` disuntikkan. Dirender server saja.
- `src/lib/pagination.ts`: `CMS_TABLE_PAGE_SIZE = 25`.

### 9. `/cms/pengguna` — daftar (25a, 25t)
`page.tsx` (server, ganti placeholder): `requireRole("ADMIN")` → `listUsersForCms(actor, await searchParams)` → komponen `src/components/cms/user-list.tsx` (server, kecuali kontrol urut).
- Kepala: h1 "Pengguna" (`CMS_HEADING_CLASS`); subjudul "{semua} akun · {mingguIni} mendaftar minggu ini" (angka `id-ID`, "1.412"). Tanpa Ekspor CSV.
- Form `GET` (`role="search"`): input `name="q"`, label sr-only "Cari pengguna", placeholder "Cari nama atau email…", `defaultValue` dari URL, hidden `saring` + `urut`. Enter mengirim; halaman kembali ke 1.
- Saringan: `<nav aria-label="Saring pengguna">` berisi lima **tautan** berbentuk pil 25a: "Semua {n}" · "Member {n}" · "Staf {n}" · "Belum verifikasi {n}" · "Nonaktif {n}", aktif `aria-current="page"`. Angka mono. Tautan membawa `q` + `urut`, tanpa `halaman`. Strip boleh menggulir ke samping < 640 (pola `course-list.tsx`). Kelima saringan tampil di semua lebar *(usulan; 25t hanya tiga)*.
- Urut *(boleh dipotong, lihat jadwal)*: komponen klien kecil, `<select>` berlabel "Urut" berisi "Terakhir aktif" / "Terbaru mendaftar". Perubahan → `router.push` dengan parameter lain dipertahankan dan `halaman` dibuang.
- **≥ 1024: `<table>`** dengan `<caption class="sr-only">` dan kolom 25a (lebar dari `25a.html`: `minmax(0,1fr) 104 86 96 118 150`):
  - PENGGUNA: avatar inisial 36 `shrink-0` + nama sebagai **tautan** ke detail (`prefetch={false}`) + email `text-text-meta`;
  - PERAN: pil;
  - MASUK VIA: "Email" / "Google" / "Email · Google" *(usulan)*;
  - KURSUS (mono): "{n} · {m} selesai", "{n}" bila m = 0, "—" untuk staf tanpa kursus;
  - TERAKHIR AKTIF: `formatWibActivity` atau "—";
  - STATUS: pil "Aktif" / "Belum verifikasi" / "Nonaktif". Nonaktif menang atas Belum verifikasi.

  Nama dan email `wrap-anywhere`. Baris hover `bg-fill`.
- **< 1024: kartu** (25t), seluruh kartu satu tautan: avatar, nama + pil peran **hanya bila bukan Member**, "{email} · {terakhir aktif}", pil status **hanya bila bukan Aktif**, chevron `aria-hidden`. Nama aksesibel memuat nama, peran, dan status.
- Pil (lokal, `user-badges.tsx`, token saja):

  | Pil | Kelas |
  |---|---|
  | Member | `bg-fill text-text-nav` |
  | Ahli gizi | `bg-cycle-tint text-cycle-tint-text` |
  | Admin, Super admin | `bg-surface-2 text-text` + garis `border-border-strong` *(usulan; desain tidak menggambarnya)* |
  | Aktif | `bg-success-tint text-success-tint-text` |
  | Belum verifikasi | `bg-pending-tint text-pending-tint-text` |
  | Nonaktif | `bg-fill text-text-muted` |
- Kaki: "{a}–{b} dari {total}" *(usulan; 25a menulis "7 dari 1.412")* + tautan "← Sebelumnya" / "Berikutnya →". Di tepi daftar, kontrol itu `aria-disabled` tanpa `href`. Target ≥ 44.
- Kosong: "Tidak ada pengguna yang cocok." *(usulan)*, plus tautan "Hapus pencarian" bila `q` terisi.

### 10. `/cms/pengguna/[id]` — detail (25b)
`page.tsx` (server): `requireRole("ADMIN")` → `USER_ID_PATTERN` gagal → `notFound()` → `getUserForCms` (`NotFoundError` → `notFound()`). Lalu **paralel**: `getLearnerRecordForStaff` + `listPendingReportsForUser`. Komponen `src/components/cms/user-detail.tsx` (server) + `user-admin-dialogs.tsx` (klien).
- **Baris atas:** `ContentDocBreadcrumb` "Pengguna" (tautan `/cms/pengguna`) / "{nama}", dan di kanan aksi sesuai `capabilities`:
  - `secondary` "Keluarkan dari semua perangkat": hanya bila `revokeSessions` dan `activeSessionCount > 0`;
  - "Nonaktifkan" (gaya garis merah 25b: `border-danger-tint-line text-danger` di atas `surface`, `secondary` + kelas): bila `suspend`;
  - "Aktifkan kembali" *(usulan)* `secondary`: bila `reactivate`.

  < 640 tombol `w-full` bertumpuk di bawah breadcrumb.
- **Kepala:** avatar inisial `lg` gelap (`bg-text text-surface`, `shrink-0`), h1 nama (`CMS_HEADING_CLASS`, `wrap-anywhere`), pil status. Meta "{email} · terdaftar {tanggal} via {Google|Email}" *(via = metode pertama yang ada: Google bila tertaut, selain itu Email)*.
  - Kotak Peran di kanan (di bawah kepala < 1024): "Peran" + pil. ADMIN melihat ikon gembok + "Hanya Super admin". SUPER_ADMIN melihat tombol kecil "Ubah peran" *(usulan)* bila `changeRole`.
  - `isSelf`: sebagai ganti aksi, satu baris "Ini akun Anda. Ubah nama dan password lewat Profil." *(usulan)* dengan tautan `/profil`. `locked = "RANK"`: "Akun Admin dan Super admin hanya bisa ditindak Super admin." *(usulan)*.
- **Kolom kiri** (≥ 1024 ±610 px; < 1024 urutan progres → nilai → akun → riwayat, 25t):
  - **Progress kursus:** judul + mono "{n} DIIKUTI · {m} SELESAI". Per kursus: judul, `BadgeStatus` (`lulus` / `selesai` / `sedang-berjalan`; label badge yang sudah ada, menyimpang dari "Berjalan" 25b supaya sama dengan area belajar), `ProgressBar` `completedLessons/lessonCount`, mono "{c}/{t} · NILAI AKHIR {x}" atau "{c}/{t} MATERI". Kosong: "Belum mengikuti kursus." *(usulan)*.
  - **Nilai quiz:** `<table>` (kolom 25b `minmax(0,1fr) 72 110 92`) QUIZ · NILAI (mono) · DIKERJAKAN · AKSI.
    - DIKERJAKAN: tanggal (`formatWibDate`) · "Belum dikerjakan" · "Terkunci" *(usulan)* · "Dilaporkan {tanggal}" (`text-pending-tint-text`) bila ada laporan `PENDING` untuk quiz itu.
    - AKSI: "Lihat laporan" → `/cms/reset-attempt/{nomor}` bila ada laporan menunggu · "Reset…" → `/cms/reset-attempt/baru?email={encodeURIComponent(email)}` bila `resettable` · "—".
    - Kepala tabel: tautan "Laporan gangguan: {n} →" bila n > 0, ke laporan itu bila n = 1, ke `/cms/reset-attempt` bila n > 1.
    - Penggabungan baris nilai dengan laporan = fungsi murni di berkas komponen (dites).
    - Kosong: "Belum ada quiz yang bisa ditampilkan." *(usulan)*.
- **Kolom kanan** (±340 px):
  - **AKUN** (grid `128px 1fr`): Masuk via ("Google · email terverifikasi" / "Email · email terverifikasi" / "Email · belum terverifikasi" / "Email & Google · …" *(usulan)*); Sesi aktif ("{n} perangkat" / "Tidak ada"); Terakhir aktif.
  - **RIWAYAT ADMIN** (tanpa tautan Audit log): `<ol>` terbaru dulu. Label *(usulan)*: "Peran diubah: {dari} → {ke}" · "Dinonaktifkan" · "Diaktifkan kembali" · "Dikeluarkan dari semua perangkat" · "Attempt quiz direset". Mono "{nama aktor} · {formatWib}", alasan `whitespace-pre-line`. Kosong: "Belum ada tindakan admin" + "Ubah peran, nonaktif, dan reset attempt akan tercatat di sini beserta alasannya." (25b).
  - Kotak garis putus: "Yang **tidak** ditampilkan: kata sandi, isi chat WhatsApp, dan data kesehatan apa pun — sistem memang tidak menyimpannya." (25b tanpa "(§8.4)").

### 11. Dialog (25c, 25d) — `user-admin-dialogs.tsx`
Semua dialog dibuka lewat state, jadi `onCloseAutoFocus` diatur sendiri: selalu `preventDefault`, fokus ke pembuka bila masih terhubung, selain itu ke h1 (STATUS 8 Nov no. 7). Form react-hook-form + `standardSchemaResolver` dengan schema §2, `reset()` saat sukses **dan** saat ditutup (STATUS 22 Nov sore no. 4). Sukses → tutup, `router.refresh()`, `Banner` sukses di bawah kepala *(usulan: "Peran diubah." / "Akun dinonaktifkan." / "Akun diaktifkan kembali." / "{n} sesi diakhiri.")*. Galat:
- 409/403 → `Banner` galat di dalam dialog dengan pesan server, `toBeInViewport({ ratio: 1 })` di tes;
- 401 → copy sesi berakhir `StartCourseButton`;
- lainnya → "Terjadi kesalahan. Coba lagi.".

**Ubah peran (25c, lebar 600):** eyebrow mono "UBAH PERAN · {NAMA}", h2 "Pilih peran baru".
- `fieldset` + `legend` sr-only, empat kartu radio. Label + mono "SAAT INI" pada peran sekarang + deskripsi. Seluruh kartu adalah `<label>` ≥ 44. Indikator 18 px, terpilih bergaris tebal 25c.
- Bila target belum terverifikasi: tiga radio staf `disabled`, dan di atasnya satu baris "Email {nama depan} belum terverifikasi — peran staf bisa diberikan setelah ia memverifikasi email." *(usulan)*.
- Kotak `pending-tint`: "**Setelah disimpan:** {nama depan} keluar dari semua perangkat dan harus masuk lagi." + "Sesi staf berlaku 8 jam, bukan 30 hari." (peran baru staf) / "Sesi member berlaku 30 hari." *(usulan)* (Member). Tanpa "(AUTH-07)".
- Alasan: label "Alasan" + mono merah "WAJIB", `Textarea`.
- Kaki `surface-2`: "Tercatat di audit log" + "Batal" + tombol `dark` "Jadikan {label peran}". Tanpa pilihan berbeda dari peran sekarang, tombol tetap aktif, dan kirim menampilkan galat grup "Pilih peran yang berbeda dari peran saat ini." *(usulan)* tanpa `fetch`.

**Nonaktifkan (25d, lebar 600):** eyebrow merah "NONAKTIFKAN AKUN", h2 "Nonaktifkan {nama}?".
- Tiga baris (ikon `aria-hidden`):
  - ✕ "Tidak bisa masuk, dan langsung keluar dari {n} perangkat" (n = 0 → "Tidak bisa masuk sampai diaktifkan kembali" *(usulan)*);
  - ✓ "Progress, nilai, dan badge Lulus tetap tersimpan";
  - ✓ "Bisa diaktifkan kembali kapan saja — tidak ada yang hilang".
- Alasan WAJIB, placeholder "Mis. penyalahgunaan akun, permintaan pemilik akun…".
- Kaki: "Bukan penghapusan — hapus akun hanya bisa oleh pemiliknya" (tanpa "(AUTH-09)") + "Batal" + `danger` "Nonaktifkan".

**Aktifkan kembali** *(usulan seluruhnya)*: eyebrow "AKTIFKAN KEMBALI", h2 "Aktifkan kembali {nama}?", paragraf "{Nama depan} bisa masuk lagi dengan akun yang sama. Progress dan nilainya tidak berubah.", alasan WAJIB, `dark` "Aktifkan kembali".

**Keluarkan dari semua perangkat** *(usulan seluruhnya)*: h2 "Keluarkan {nama} dari semua perangkat?", paragraf "{n} sesi aktif akan berakhir. {Nama depan} tetap bisa masuk lagi kapan saja.", "Batal" + `dark` "Keluarkan". Tanpa alasan.

### 12. Tautan "Lihat profil" di 26b (A7) *(boleh dipotong)*
Di kotak pelapor halaman tinjau A7 (`reset-attempt-review.tsx`, baris "{email} · laporan ke-{k} dari akun ini"): tautan "Lihat profil" → `/cms/pengguna/{id pelapor}`, diletakkan di antara email dan "laporan ke-k" seperti 26b. DTO tinjau A7 (`ReportReviewDTO.reporter` = `{ name, email, ordinal }`) belum membawa id. Tambahkan `reporterId: users.id` ke `selectReportReview` dan `reporter.id` ke `toReportReviewDTO` + tipe `ReportReviewRow`/`ReportReviewDTO`, lalu perbarui tes allowlist/serializer yang menyebut kunci `reporter`. DTO peserta tidak disentuh.

## Bukan lingkup tugas ini
- Ekspor CSV, tambah pengguna, ubah nama/email orang lain, hapus akun (B4: status `DELETED`, purge, "Dihapus · purge n hari"), email pemberitahuan, notifikasi/"Email pengingat", nama perangkat sesi, foto profil, 2FA.
- Mencabut atau memindahkan konten milik ahli gizi yang diturunkan perannya. Kursus dan artikel tetap; `reviewer_id` lama tidak diubah.
- Gerbang untuk `verify-email` dengan `autoSignIn` pada akun nonaktif yang belum terverifikasi. Hook yang sama menolak sesinya; tampilan di `/daftar/verifikasi` tidak disesuaikan.
- `scripts/set-role.ts` (tetap tanpa audit, keputusan A-12) dan Ringkasan admin.
- **Tidak diubah:** `package.json`, `package-lock.json`, `src/db/**` (skema dan migrasi), `src/proxy.ts`, `next.config.ts`, `.github/**`, `src/app/(public)/**`, `src/app/(learn)/**`, `src/components/ui/**`, `src/components/public/**`, `src/components/learn/**`, `src/styles/tokens.css`, modul `course`, `lesson`, `quiz`, `progress`, `consultation`. Di modul `attempt` dan `recovery` hanya **penambahan** (fungsi, DTO, tes); fungsi yang ada tidak diubah. Bila ternyata perlu, berhenti dan tanyakan.
- **Jangan menjalankan `next upgrade`.**

Pekerjaan di luar lingkup → **berhenti dan tanyakan.**

## Berkas yang boleh dibuat/diubah
- `src/modules/auth/better-auth.ts` (hanya `databaseHooks.session` + komentar kepala) + `better-auth.integration.test.ts`, `google-oauth.integration.test.ts`
- `src/components/shared/auth/{auth-errors,login-form}.ts|tsx` + tesnya (hanya `account_suspended`)
- `src/modules/user/{schema,policy,queries,serializer,service}.ts` + `schema.test.ts`, `policy.test.ts`, `serializer.test.ts`, tes integrasi **baru** `src/modules/user/user-admin.integration.test.ts`
- `src/modules/attempt/{service,policy,serializer,queries}.ts` (penambahan §5) + tes integrasi **baru** `src/modules/attempt/learner-record.integration.test.ts` + `serializer.test.ts`
- `src/modules/recovery/{service,queries,serializer}.ts` (penambahan §6 dan `reporter.id` §12) + tesnya
- `src/lib/{rbac,datetime,pagination}.ts` + `rbac.test.ts`, `datetime.test.ts`; `src/components/cms/cms-nav.test.ts`
- `src/app/api/cms/users/[userId]/{role,status,sessions}/route.ts` (baru)
- `src/app/(cms)/cms/pengguna/page.tsx` (ganti), `src/app/(cms)/cms/pengguna/[id]/page.tsx` (baru)
- `src/components/cms/{user-list,user-detail,user-admin-dialogs,user-badges,user-sort-select}.tsx` + tes (baru); komponen tinjau A7 (`reset-attempt*.tsx`, hanya tautan §12) + tesnya
- `e2e/cms-pengguna.spec.ts` (baru), `e2e/rbac.spec.ts` (baris `/cms/pengguna/[id]` + substitusi id), `e2e/layout/axe.spec.ts` (satu tes baru di akhir `describe`)
- `e2e/layout/helpers.ts`: **hanya** `deleteCoursesInE2eDb` menghapus `quiz_attempt_reports` milik attempt kursus itu sebelum `quiz_attempts` (temuan A7, STATUS 28 Nov). Pembersihan laporan buatan sendiri di `reset-attempt.spec.ts` dan `axe.spec.ts` boleh tetap ada.

## Rencana agent (ditinjau di Claude chat sebelum disetujui)
Rencana memuat:
- hash basis (`cf00bff` + PR docs kartu ini) dan baseline Vitest **yang diukur sendiri**. Harapan **151 berkas / 1799 tes** (angka agent A7 di `1c64624`; pohon kode sama dengan `cf00bff`). Bila berbeda, berhenti dan laporkan. Gate audit di awal sesi;
- konfirmasi fakta A7 yang dipakai kartu (tabel "Catatan tinjauan 28 Nov"): bentuk audit `attempt.reset`, `selectPendingReportsOfUser`, `ReportReviewDTO.reporter`. Bila ada yang berbeda dari kode, berhenti dan laporkan;
- `toSQL()` kueri daftar (counts, items dengan subquery agregat, filter pencarian) dan kueri riwayat;
- urutan statement setiap transaksi mutasi (kunci → baca ulang → kebijakan → tulis → audit);
- isi `before`/`after` setiap aksi audit;
- hasil uji cepat gerbang masuk: respons `/sign-in/email` akun SUSPENDED (status + `code`) dan URL redirect callback Google, dari tes integrasi;
- tanda tangan service + DTO per audiens; pembagian komponen dan props klien;
- daftar tes lama yang berubah, satu per satu, dengan alasannya (hasil pencarianmu sendiri; minimal `listUsersInput` di `user/schema.test.ts` dan tes `mapLoginError`/`mapCallbackError`);
- urutan commit;
- **tabel mutasi dengan prediksi per baris**: nama tes yang diharapkan merah.

## Selesai jika
Data uji memenuhi semua syarat kecuali yang sedang diuji (STATUS 14 Nov no. 6). Setiap tes membuat aktornya sendiri (STATUS 22 Nov no. 1). Hitungan per induk diuji dengan **dua** induk berisi data dalam satu tes (STATUS 22 Nov no. 2).

- [ ] **Gerbang masuk** (`better-auth.integration.test.ts` / `google-oauth.integration.test.ts`):
  - SUSPENDED + kata sandi benar → 403 `account_suspended`, **0 baris** `sessions`, `last_login_at` tidak berubah; SUSPENDED + kata sandi salah → 401 sama persis dengan akun aktif (status, `code`);
  - DELETED + kata sandi benar → 401 dengan status dan `code` sama persis dengan kata sandi salah, 0 sesi;
  - ACTIVE → sesi dibuat dan `last_login_at` terisi (jam DB); login gagal tidak mengubahnya; staf tetap 8 jam (tes lama hijau);
  - Google untuk akun SUSPENDED → redirect ke `errorCallbackURL` dengan `error=account_suspended`, 0 sesi.
- [ ] **UI auth:** `mapLoginError` 403 + `account_suspended` → `account_suspended`; 403 tanpa kode itu → `unknown`. `mapCallbackError("account_suspended")` → `account_suspended`. Form masuk menampilkan judul + deskripsi; teks server tidak pernah dirender.
- [ ] **Daftar** (`user-admin.integration.test.ts`, lewat berkas migrasi):
  - tiap saringan dengan data yang hanya cocok untuk saringan itu, plus data yang tidak cocok; `counts` dengan dua baris per kategori; `mingguIni` dengan `created_at` 8 hari dan 6 hari lalu (diset eksplisit);
  - pencarian: nama, email, huruf besar-kecil, `%` dan `_` harfiah (pengguna "a_b" vs "axb"), hasil kosong; akun ber-`deleted_at` tidak pernah tampil, juga tidak di `counts`;
  - `courseCount`/`completedCount` untuk **dua** pengguna masing-masing dengan enrollments (kursus `PUBLISHED` + `ARCHIVED`); `loginMethods` untuk email saja, Google saja (`credential` tanpa password), keduanya;
  - urutan `aktif`: `lastActiveAt` dari `last_login_at` saja, enrollments saja, keduanya (yang lebih baru menang), keduanya kosong (paling akhir); pemecah seri diuji dengan `created_at` dan id yang urutannya berbeda dari urutan insert (STATUS 21 Nov no. 3, 22 Nov sore no. 2);
  - paginasi: 26 baris → halaman 2 berisi 1; `halaman=99` → halaman terakhir; parameter tak dikenal/rusak → bawaan tanpa galat.
- [ ] **Detail:** id tak ada / `deleted_at` → `NotFoundError`; allowlist `Object.keys` DTO; `capabilities` sesuai tabel keputusan 2 untuk aktor ADMIN dan SUPER_ADMIN terhadap tiap peran target; `history` hanya baris user itu, padahal pengguna lain juga punya baris `user.*` dan `attempt.reset`; urutan terbaru dulu; batas 20; aksi di luar allowlist (termasuk `attempt_report.reject`) tidak ikut. Baris `attempt.reset` dibuat lewat `decideAttemptReport`/`resetAttemptManually` sungguhan (bukan insert tangan), alasannya terbaca dari `resetReason`, dan `internalNote`-nya tidak ada di DTO.
- [ ] **Mutasi:**
  - `changeUserRole`: ADMIN → 403 **sebelum** parse; diri sendiri → 409; peran sama → 409; target belum terverifikasi + peran staf → 409, + Member → sukses; sukses → peran berubah, **semua sesi target hilang, sesi pengguna lain utuh**, satu audit dengan `before`/`after` persis;
  - aktor yang di DB sudah MEMBER atau SUSPENDED (argumen `actor` masih SUPER_ADMIN) → 403 dan tidak ada baris berubah;
  - `setUserStatus`: ADMIN atas MEMBER dan EDITOR → sukses + sesi hilang; ADMIN atas ADMIN/SUPER_ADMIN → 403; SUPER_ADMIN atas ADMIN → sukses; diri sendiri → 409; SUSPENDED → SUSPENDED dan ACTIVE → ACTIVE → 409; aktifkan kembali tidak membuat sesi; audit kedua arah;
  - `revokeUserSessions`: hanya sesi target; `revoked` = jumlah terhapus; 0 sesi → 200 + audit;
  - setelah dinonaktifkan, login lewat instance Better Auth tes → 403 `account_suspended` (alur utuh service → gerbang).
- [ ] **`getLearnerRecordForStaff`:** ADMIN+ saja (MEMBER/EDITOR → 403); dua peserta dengan data di kursus yang sama, DTO hanya milik target; nilai materi dan Final dibulatkan ke bawah, Nilai Akhir dibulatkan biasa (contoh 69,5 → 69 dan 69,5 → 70); Final dari attempt hidup (`reset_at` terisi diabaikan); `state` `locked` untuk materi terkunci dan Final sebelum semua materi selesai; `resettable` hanya untuk attempt selesai hidup.
- [ ] **`listPendingReportsForUser`:** hanya `PENDING`, hanya milik user itu (laporan user lain dan laporan `APPROVED` ada di data).
- [ ] **Murni:** `adminCapabilities` (seluruh tabel); `formatWibActivity` (Hari ini, Kemarin, lebih lama, batas tengah malam WIB); penggabungan nilai + laporan; schema (`reasonField`, `listUsersQuery` `.catch`, `USER_ID_PATTERN`, `USER_ROLES` = enum DB).
- [ ] **Komponen** (jsdom):
  - daftar: tautan saringan dan `aria-current`, angka; baris tabel; kartu (pil peran hanya non-Member, pil status hanya non-Aktif); kaki paginasi di tepi; keadaan kosong + "Hapus pencarian";
  - detail: tombol per `capabilities` (termasuk `isSelf` dan `RANK`); gembok untuk ADMIN; progres kursus; nilai quiz dengan "Dilaporkan", "Lihat laporan", "Reset…" (href persis), "Terkunci"; riwayat kosong dan terisi;
  - dialog: radio staf `disabled` untuk target belum terverifikasi; peran sama → galat tanpa `fetch`; alasan kosong → "Isi alasan untuk melanjutkan." tanpa `fetch`; sukses → `refresh` + form kosong saat dibuka lagi; **tutup manual → form kosong saat dibuka lagi** (tes terpisah); 409 → banner; fokus kembali ke pembuka, atau ke h1 bila pembuka hilang (Nonaktifkan → Aktifkan kembali).
- [ ] **Struktur + RBAC:** §8; `e2e/rbac.spec.ts` baris `/cms/pengguna/[id]` (MEMBER/EDITOR 403 dengan path literal; ADMIN/SUPER_ADMIN 200 dengan id akunnya sendiri dari `get-session`); tidak ada `loading.tsx` di `src/app/(cms)/cms/pengguna/**`.
- [ ] **E2E** `e2e/cms-pengguna.spec.ts` (proyek `chromium`, **paling banyak 3 tes**). Data e2e dipakai bersama semua spec, jadi baris selalu dicari lewat **email unik** di kotak cari. Jangan mengasersi angka saringan atau total (STATUS 9 Nov no. 9).
  1. **Cari → detail → nonaktifkan → masuk ditolak → aktifkan kembali.** MEMBER dengan nama `LONG_NAME`, satu kursus bertoken, quiz materi 1 dikerjakan lewat API (pola `completeLessonViaApi`), konteks MEMBER tetap masuk. ADMIN:
     - cari email → satu hasil → detail: progres kursus, baris nilai, "Reset…" dengan href persis, peran terkunci "Hanya Super admin", tanpa "Ubah peran";
     - "Nonaktifkan" + alasan → banner sukses, pil "Nonaktif", riwayat "Dinonaktifkan" + alasan persis.

     MEMBER: konteks lama `/belajar` → `/masuk`; masuk lewat UI dengan kata sandi benar → banner "Akun ini sedang dinonaktifkan."; kata sandi salah → "Email atau password salah…". ADMIN: "Aktifkan kembali" + alasan → MEMBER bisa masuk lagi.
  2. **Ubah peran oleh Super admin.** Target MEMBER terverifikasi dengan konteks masuk + target kedua belum terverifikasi (`signUpViaApi` tanpa `markVerifiedInE2eDb`). SUPER_ADMIN:
     - target kedua: radio staf `disabled` + kalimat alasannya;
     - target pertama: "Ubah peran" → "Ahli gizi" → kotak konsekuensi 8 jam → alasan → "Jadikan Ahli gizi" → pil "Ahli gizi", riwayat "Peran diubah: Member → Ahli gizi".

     Konteks lama target → 401/`/masuk`; target masuk lagi → mendarat di `/cms` (Q44). Halaman detail SUPER_ADMIN sendiri: tanpa tombol aksi, baris "Ini akun Anda.".
  3. **ADMIN terhadap ADMIN.** Detail akun ADMIN lain: tanpa tombol aksi + kalimat `RANK`. `POST …/status` lewat `context.request` → 403. `DELETE …/sessions` untuk akunnya sendiri → 409.

  Lebar: daftar 1280 + 768 + 360, detail 1280 + 360, dua dialog 1280 + 360, `/masuk` nonaktif 1280 + 360. Tanpa gulir samping (termasuk nama 40 karakter tanpa spasi). Di 360: tautan saringan, kartu daftar, tombol aksi detail, radio peran (diukur lewat `<label>`), dan tombol dialog ≥ 44 × 44. Teks dicocokkan di wadah yang tepat dengan `exact: true` (STATUS 20 Nov no. 4). Tabel ≥ 1024 dan kartu < 1024 ada bersamaan di DOM: locator menyasar yang terlihat.
- [ ] **axe** (`axe.spec.ts`, w360 + w1280): satu tes baru di akhir `describe`: `/cms/pengguna?q={email unik}`, detail (ADMIN), dialog Nonaktifkan terbuka, dialog Ubah peran terbuka (SUPER_ADMIN), `/masuk` dengan banner nonaktif.
- [ ] **E2E lain tetap hijau**, termasuk oracle cakupan `rbac.spec.ts`.
- [ ] **Screenshot**: `E2E_SCREENSHOT_DIR=~/binzi-s5-06-screenshots` (kosongkan dulu), jalankan **hanya** `cms-pengguna.spec.ts`, pola nama S6-02/S3-03 (`{nama}-{lebar}`). Harapan **13 berkas**: `pengguna-daftar` (1280, 768, 360), `pengguna-detail` (1280, 768, 360), `pengguna-ubah-peran` (1280, 360), `pengguna-nonaktifkan` (1280, 360), `masuk-nonaktif` (1280, 360), `pengguna-detail-diri` (1280). Diambil **setelah** semua ubahan data yang tampil di gambar (STATUS 21 Nov no. 9).
- [ ] **Uji mutasi**: commit lokal dulu, `git status` bersih, kembalikan dengan `git restore`. Setiap mutasi kueri/transaksi dijalankan juga dengan `-t` pada tes yang diprediksi merah saja (STATUS 22 Nov no. 1). Laporkan nama tes yang merah + pesannya:
  1. Hook sesi tanpa cek `SUSPENDED`.
  2. Cek status dipindah ke before-hook `/sign-in/email` (sebelum kata sandi): kata sandi salah untuk akun nonaktif membocorkan status.
  3. `session.create.after` tidak mengisi `last_login_at`.
  4. `mapCallbackError` tanpa `account_suspended`.
  5. Saringan `staf` memakai `role = 'MEMBER'`.
  6. Pencarian tanpa escape `%`/`_`.
  7. `counts` tanpa `deleted_at is null`.
  8. Subquery `courseCount` tanpa filter user (nama kolom tanpa tabel).
  9. `courseCount` tanpa filter `PUBLISHED`.
  10. `lastActiveAt` hanya `last_login_at` (tanpa enrollments).
  11. Urutan `aktif` `nulls first`.
  12. `changeUserRole` tanpa cek role di awal (ADMIN lolos).
  13. `changeUserRole` tanpa hapus sesi.
  14. Penjaga diri sendiri dihapus.
  15. Penjaga email belum terverifikasi dihapus.
  16. Aktor tidak dibaca ulang di transaksi (memakai `actor.role` dari argumen).
  17. `setUserStatus` SUSPENDED tanpa hapus sesi.
  18. Aturan peringkat dihapus (ADMIN menonaktifkan ADMIN).
  19. Hapus sesi tanpa `where user_id` (sesi pengguna lain ikut).
  20. `history` tanpa filter `entity_id` (riwayat pengguna lain ikut).
  21. DTO detail membawa `phone`.
  22. `getLearnerRecordForStaff` tanpa cek role (MEMBER lolos).
  23. Nilai Final dibaca dari attempt ber-`reset_at`.
  24. `formatWibActivity` membandingkan tanggal UTC, bukan WIB.
  25. RBAC `/cms/pengguna` kembali `exact` (detail → 403 untuk ADMIN).
  26. Form dialog tanpa `reset()` saat ditutup manual.

## Sebelum membuka PR
- **Prasyarat:** branch dibuat dari `main` yang memuat #156 dan PR docs kartu ini; Docker menyala; `npm run dev:db` dan `npm run e2e:db`.
- **Gate audit:** `node scripts/check-audit.mjs` di awal sesi dan sebelum PR. Temuan high/critical baru → berhenti dan tempel output lengkapnya.
- **Build:** `npm run build` — rute baru ƒ. `curl -sI` tanpa cookie: `/cms/pengguna/abc` → 307 `/masuk?next=…`. `curl -s -X POST` tanpa cookie ke `…/role` dan `…/status`, serta `-X DELETE` ke `…/sessions` → 401 JSON.
- **Prettier:** berkas yang sudah ada tetap apa adanya; berkas baru boleh dirapikan.
- **`lint:hex`** dan **anotasi desain** (grep `\([A-Z]{1,4}-[0-9]+\)` dan `§` di teks yang dirender — 25b, 25c, 25d memuatnya).
- **Ambang:** hanya `sm:` (640) dan `lg:` (1024); `md:` khusus bottom nav (CLAUDE.md). Padding halaman CMS mengikuti layout CMS yang ada, bukan pola `(learn)` (STATUS 22 Nov sore no. 1).
- **Sandi akun uji tidak pernah ditulis di PR.**
- **`npm run e2e` penuh** sebelum PR. Kegagalan di tes yang tidak berkaitan dengan diff: salin blok `Error:` + Expected/Received **sebelum** menjalankan ulang, telusuri penyebabnya, jangan diperbaiki di PR ini.
- **`npm run check` di commit akhir:** tempel 5 baris terakhir output di PR.
- **Staging per nama berkas.** `AGENTS.md` tetap untracked.
- **"Keputusan & asumsi" di PR** memuat keputusan 1–15, semua copy *(usulan)*, temuan A7 yang dipakai, dan keputusan yang diambil tanpa bertanya.
- **Setelah push:** buat PR begitu e2e lokal hijau, kerjakan mutasi selagi CI berjalan, perbarui PR dengan tabel mutasi, laporkan durasi job `e2e`.

## Verifikasi otomatis (agent menjalankan, hasilnya dilampirkan di PR)
- `npm run check` · `npm run build` · `npm run e2e`
- Baseline + jumlah tes baru; tes lama yang berubah disebut satu per satu.
- `git diff --stat main -- package-lock.json package.json src/db src/proxy.ts next.config.ts .github "src/app/(public)" "src/app/(learn)" src/components/ui src/components/public src/components/learn src/styles src/modules/course src/modules/lesson src/modules/quiz src/modules/progress src/modules/consultation` kosong.
- `git diff main -- src/modules/attempt src/modules/recovery` hanya berisi baris tambahan (tanpa baris `-` selain impor/ekspor yang diperluas). Sebutkan bila ada.

## Verifikasi oleh kamu (sebelum merge)
- [ ] CI `ci` + `e2e` hijau.
- [ ] Screenshot `~/binzi-s5-06-screenshots` (13 berkas) diunggah ke Claude chat untuk ditinjau terhadap 25a/25b/25c/25d/25t.
- [ ] **Tanpa migrasi** — binzi-dev tidak perlu disentuh sebelum merge.
- [ ] Lokal (Docker menyala):
  ```bash
  cd ~/Project/React/binzi-new && git fetch origin && git switch s5/s5-06-pengguna-cms && git pull --ff-only && npm run dev:db && npm run dev
  ```
  Siapkan empat akun di jendela berbeda: MEMBER A (sudah mengerjakan satu quiz), MEMBER B (belum verifikasi), ADMIN, SUPER_ADMIN (`npm run user:role -- <email> SUPER_ADMIN`).
  1. ADMIN `/cms/pengguna`: cari sebagian nama A → satu hasil; saringan "Belum verifikasi" memuat B; urut "Terbaru mendaftar" mengubah urutan.
  2. ADMIN detail A: progres dan nilai sama dengan Nilai Saya milik A; "Reset…" membuka halaman reset manual A7 dengan email A terisi; peran terkunci.
  3. ADMIN: Nonaktifkan A dengan alasan → jendela A dimuat ulang → keluar. A masuk dengan kata sandi benar → "Akun ini sedang dinonaktifkan."; kata sandi salah → pesan biasa. ADMIN: Aktifkan kembali → A bisa masuk.
  4. SUPER_ADMIN: Ubah peran A → Ahli gizi → A keluar; A masuk → `/cms`. Ubah peran B → radio staf tidak bisa dipilih. Detail SUPER_ADMIN sendiri → tanpa tombol aksi.
  5. ADMIN membuka detail SUPER_ADMIN → tanpa tombol aksi. EDITOR (A setelah langkah 4) membuka `/cms/pengguna` → 403, menu tanpa "Pengguna & peran".
  6. DevTools 360 dan 768: daftar menjadi kartu, detail bertumpuk (progres → nilai → akun → riwayat), dialog utuh, semua aksi bisa diketuk.
- [ ] Setelah merge, di Production (binzi-dev): pastikan minimal satu akun SUPER_ADMIN ada (`npm run user:role:binzi-dev`). Akun UAT per peran (tugas pemilik no. 3) kini bisa diatur dari `/cms/pengguna`.

## Catatan jadwal
- **Urutan commit yang disarankan:**
  1. gerbang masuk + `last_login_at` + UI auth + tes;
  2. `user` kontrak + policy + baca + tes;
  3. `user` mutasi + route API + RBAC + tes;
  4. `attempt` + `recovery` penambahan + tes;
  5. halaman daftar + komponen + tes;
  6. halaman detail + dialog + tautan 26b + tes;
  7. e2e + axe + rbac.spec + screenshot.

  Commit + push di antara bagian.
- **Bila terlambat**, yang dipotong lebih dulu:
  1. tautan "Lihat profil" di 26b (§12);
  2. kontrol "Urut" (tetap urutan `aktif`);
  3. baris `attempt.reset` di riwayat admin (riwayat cukup `user.*`);
  4. dialog "Keluarkan dari semua perangkat" (nonaktifkan dan ubah peran tetap mencabut sesi).

  **Tidak dipotong:** gerbang masuk akun nonaktif, daftar + cari + saringan + paginasi, detail progres & nilai, nonaktifkan/aktifkan kembali, ubah peran oleh Super admin, semua penjaga 403/409 + baca ulang aktor di transaksi, cabut sesi, audit, RBAC.

## Catatan untuk kartu berikutnya
- **A9 (stabilisasi + gladi UAT):** akun UAT per peran dibuat lewat `/cms/pengguna` (selain akun SUPER_ADMIN pertama lewat skrip). Skenario UAT admin memuat butir nonaktifkan + coba masuk.
- **B4 (hapus akun):** status `DELETED` di gerbang masuk sekarang menjawab seperti kata sandi salah; tinjau ulang bersama alur purge dan tampilan "Dihapus · purge n hari" 25a.
- **Putaran 2:** Ekspor CSV, email pemberitahuan ubah peran/nonaktif (setelah H-07, copy `tanya@…` 25d setelah H-03), nama perangkat sesi, tautan "Audit log →" setelah 27c, saringan 25t untuk tablet.

## Catatan tinjauan 28 Nov (fakta kode di `cf00bff`)
Ditulis terhadap `6cbf217`, ditinjau ulang terhadap `cf00bff` (#156) setelah A7 di-merge. Diperiksa dengan membaca kode dan sumber better-auth 1.7.7. Tes **tidak** dijalankan: sandbox chat hari ini tidak bisa memasang paket npm, jadi baseline Vitest diukur agent di rencana.

| Klaim | Cara dicek | Hasil |
|---|---|---|
| Basis | `git log -1 origin/main` | `cf00bff` (#156, A7); sejak `6cbf217` hanya diff A7 |
| Baseline | ringkasan PR #156 | **151 berkas / 1799 tes** di `1c64624` (diukur agent A7; pohon kode = `cf00bff`) |
| Kolom tersedia | `src/db/schema/auth.ts:20–50` | `role`, `status` (`ACTIVE`/`SUSPENDED`/`DELETED`), `last_login_at`, `deleted_at` ada; migrasi terakhir `0002` (A7), kartu ini tanpa migrasi |
| `last_login_at` tidak pernah ditulis | grep `lastLoginAt` di `src/` | Hanya dibaca `user/queries.ts`; STATUS "Pekerjaan kecil" mencatatnya |
| Akun nonaktif bisa masuk | `better-auth.ts:801–822` (hook sesi hanya membaca `role`); `rbac.ts` `toSessionUser` | Sesi dibuat; guard menganggap belum masuk → kembali ke `/masuk` tanpa pesan |
| Galat hook sampai ke URL callback | better-auth v1.7.7 `api/routes/callback.ts:286–312`, `oauth2/link-account.ts:632–645` | `APIError` ber-`body.code` → `redirectOnError(code)`; `createSession` null → `"unable to create session"` |
| Email: sesi gagal | `api/routes/sign-in.ts:572–616` | `EMAIL_NOT_VERIFIED` diperiksa sebelum `createSession`; `null` → 401 `FAILED_TO_CREATE_SESSION` (alasan keputusan 5 memakai `throw`, bukan `return false`); tanpa `try/catch` di sekitar `createSession` |
| Hook DB | `db/with-hooks.ts:30–100` | `create.before` dijalankan tanpa `try/catch` (`false` → `null`); `create.after` lewat `queueAfterTransactionHook` |
| Pemetaan galat masuk | `auth-errors.ts` `mapLoginError`, `mapCallbackError`; `masuk/page.tsx:64`, `daftar/page.tsx:51` | Kode tak dikenal → `unknown` / `google_failed`; teks server tidak dirender |
| Cabut sesi saat ubah peran | `scripts/set-role.ts` `setUserRole` | Peran + `delete sessions` dalam satu transaksi; tanpa audit (A-12) |
| `listUsers` lama | grep `listUsers` | Hanya `user/{service,queries,schema,schema.test}.ts` dan README; tidak ada pemakai halaman |
| RBAC | `src/lib/rbac.ts:82,86` | `/cms/pengguna` masih `exact` ADMIN; `/cms/reset-attempt` sudah `prefix` (A7); menu "Pengguna & peran" ADMIN+ (`cms-nav.ts`) |
| Oracle RBAC e2e | `e2e/rbac.spec.ts:90–115`, `:180`, `:232` | Setiap `page.tsx` CMS wajib punya baris. A7 menambah `/cms/reset-attempt/[nomor]` dengan nomor yang tidak ada (`missingReportPath`, ADMIN+ 404); `/cms/pengguna/[id]` kartu ini memakai id akun sendiri (200) |
| Audit reset A7 | `recovery/service.ts:347–362` | `action = 'attempt.reset'`, `entity_type = 'quiz_attempt'`, `entity_id` = id attempt; alasan di `after.resetReason`, catatan internal di `after.internalNote`, pemilik di `before.userId` |
| Laporan menunggu per user | `recovery/queries.ts:594` `selectPendingReportsOfUser` | Hanya `{ attemptId, number }`, dipakai `findUserForManualReset`; tanpa `quiz_id` → kueri baru (§6) |
| DTO tinjau | `recovery/serializer.ts:409`, `:496`; `reset-attempt-review.tsx:71` | `reporter` = `{ name, email, ordinal }`, tanpa id → §12 menambahkannya |
| Reset manual | `cms/reset-attempt/baru/page.tsx` | `?email=` dibaca sebagai string, di-trim, dicari persis (dinormalisasi) |
| Helper e2e | `e2e/layout/helpers.ts:467–492` `deleteCoursesInE2eDb` | Menghapus `quiz_attempts` tanpa menghapus `quiz_attempt_reports` dulu → FK gagal bila ada laporan |
| Nilai satu sumber | `progress/service.ts:681` `loadGradeCourses(executor, actorId)`; `attempt/queries.ts:514` `selectFinalAttemptResults` | Keduanya menerima id pengguna apa pun; filter `reset_at is null` + `SUBMITTED`/`EXPIRED` |
| Ukuran desain | `25a.html`, `25b.html`, `25c.html`, `25t.html` | Kolom daftar `minmax(0,1fr) 104 86 96 118 150`; nilai `minmax(0,1fr) 72 110 92`; akun `128px 1fr`; dialog 600; avatar daftar 36 |
| Token | `src/styles/tokens.css` | `cycle-tint`, `pending-tint`, `success-tint`, `danger-tint-line`, `fill` ada; tanpa token baru |
| Paginasi | `src/lib/pagination.ts` | `PAGE_SIZE = 9`; `CMS_TABLE_PAGE_SIZE` baru |

---
Akhiri sesi dengan **ringkasan PR** sesuai format di `docs/tasks/README.md`.
