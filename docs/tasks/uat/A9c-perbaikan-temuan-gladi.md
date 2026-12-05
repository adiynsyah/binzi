# A9c · Perbaikan temuan gladi UAT 2 Des

| | |
|---|---|
| **Pemilik** | **A9c-1 … A9c-4** agent — satu butir = satu branch = satu PR kecil · **E-1** pemilik (domain + email) · verifikasi di Production: pemilik + Claude chat |
| **Bergantung pada** | `main` `e4c2614` (#168 skenario UAT). Gladi A9b selesai 2 Des |
| **Target** | Semua butir di `main` **sebelum Sen 7 Des** (pembekuan fitur). Paling lambat Rab 9 Des sebagai perbaikan, bukan fitur (A9 keputusan 1). UAT putaran 1 **Jum 11 Des** |
| **Branch** | `uat/a9c-1-timer-server`, `uat/a9c-2-status-quiz-berjalan`, `uat/a9c-3-turnstile-gagal`, `uat/a9c-4-copy-beranda` |
| **Status 5 Des** | ✅ A9c-1 #170 (3 Des) · A9c-2 #172 · A9c-3 #173 (4 Des) · A9c-4 #174 (5 Des) · E-1 ✅ 2 Des. Diverifikasi di Production; sisa: jalur gagal Turnstile (STATUS 5 Des, tugas no. 18 dan 24) |

> **Ditulis 2 Des 2026** di Claude chat terhadap `main` `e4c2614`, dari gladi A9b di Production (`binzi.vercel.app`) hari yang sama: AG, Admin, Super admin di Chrome laptop; peserta di iPhone pemilik (Safari, 5G). Tabel temuan lengkap ada di STATUS "Pembaruan 2 Des".
>
> **Keputusan kartu** (usulan Claude chat; me-merge PR docs = menyetujuinya; nomor 2 dan 3 sudah diputuskan pemilik 2 Des):
>
> 1. **Gladi tidak menemukan blocker.** Ada enam temuan mayor; keenamnya dikerjakan sebelum UAT. Temuan minor → daftar putaran 2 di akhir kartu, tidak dikerjakan di A9c.
> 2. **Email sungguhan sebelum UAT (pemilik memilih opsi a).** Domain `binzi.id` dibeli 2 Des di DomaiNesia dan dipakai **hanya sebagai domain pengirim** (`mail.binzi.id`, Resend). Situs tetap di `binzi.vercel.app` sampai setelah UAT; pindah domain situs (login Google, Turnstile, `BETTER_AUTH_URL`) = H-03 sisa, putaran 2. **Cadangan:** bila domain belum aktif Sen 7 Des, akun peserta UAT dibuat dan diverifikasi lebih dulu oleh pemilik lewat log Vercel.
> 3. **Pratinjau materi 1 tanpa akun tidak dibangun (opsi b).** Copy beranda yang menjanjikannya diubah.
> 4. **Server satu-satunya penentu "waktu habis".** Klien tidak pernah mengumpulkan attempt berdasarkan jam perangkat; klien hanya meminta server memeriksa.
> 5. **Tanpa migrasi, tanpa dependensi baru, tanpa token warna baru, tanpa layar baru.** `src/db/**`, `package.json`, lockfile, `.github/**`, `audit-exceptions.json` tidak diubah. Butuh salah satunya → berhenti dan tanyakan.

## Tujuan
Peserta UAT tidak bisa kehilangan kesempatan quiz karena jam HP; status quiz yang sedang berjalan tidak menyesatkan; kegagalan Turnstile bisa dipulihkan sendiri; beranda tidak menjanjikan fitur atau kredensial yang tidak ada; email verifikasi sampai ke inbox peserta.

## Baca dulu (agent, hanya ini)
- `CLAUDE.md`; kartu ini sampai habis; kartu `A9-stabilisasi-dan-gladi-uat.md` keputusan 1–2 dan "Kriteria temuan"
- `docs/uat/skenario-uat-putaran-1.md` hanya baris yang dirujuk butir (C5, C6, D V-02)
- Kode yang disebut butir; desain hanya bila butir menyebutnya

---

## A9c-1 · Timer quiz mengikuti server (V-02 gagal sebagian)

**Bukti.** P3, quiz materi 1 [DEMO], 2 Des ±15.44: timer 09:55 → jam iPhone dimajukan 1 jam (Atur Otomatis mati) saat quiz berjalan → kembali ke Safari → layar langsung "Waktu habis" dan attempt **terkumpul otomatis**: nilai 0, 10 tidak dijawab. Waktu tercatat server **3m 00d** → sisi server benar (tidak bisa diakali); yang salah sisi klien. Attempt satu kesempatan hilang permanen.

**Penyebab.** `src/components/learn/quiz/quiz-runner.tsx` ±L222–234: `offsetRef = serverNow − Date.now()` dihitung **sekali** saat mount; tick memakai `Date.now() + offset`, sehingga lompatan jam perangkat di tengah attempt langsung memotong sisa waktu. `handleTimeUp` (±L214) lalu `POST …/submit` tanpa menanyai server, dan server menerimanya sebagai pengumpulan biasa.

**Perubahan.**
1. Saat sisa klien ≤ 0: flush antrean jawaban (≤ 5 s, seperti sekarang) lalu **`router.refresh()` — bukan POST submit**. GET halaman quiz yang memutuskan:
   - `kedaluwarsa` → `QuizExpiredSubmit` mengumpulkan (jalur yang sudah ada dan teruji);
   - masih `berjalan` → DTO baru membawa `serverNow` segar → offset dihitung ulang, timer lanjut. Pastikan `expiredRef`/`expired` di-reset bila DTO baru masih berjalan (runner di-*key* `attemptId`, jadi tidak remount — periksa jalurnya di rencana).
2. **Resinkron** lewat `router.refresh()` saat `visibilitychange` → `visible`, dan saat selisih `Date.now()` antar-tick > 5 s (lompatan jam/tidur perangkat). Dibatasi paling sering sekali per 10 s.
3. Selama menunggu server pada langkah 1: timer menampilkan 00:00 dengan teks *live polite* **"Memeriksa sisa waktu ke server…"** (usulan copy); "Waktu habis" hanya tampil setelah server menyatakan `kedaluwarsa`.
4. Final Quiz memakai runner yang sama → ikut benar; buktikan dengan tes.
5. Pengumpulan manual ("Kumpulkan sekarang") tidak berubah.

**Tes.**
- Vitest `quiz-runner.test.tsx` (timer palsu): (a) `Date.now()` melompat +1 jam di tengah attempt → **tidak ada** `fetch` ke `/submit`, `router.refresh` dipanggil; (b) sisa habis secara wajar → `refresh`, bukan `submit`; (c) `visibilitychange` → `refresh` (dengan batas 10 s).
- e2e (`page.clock`, Playwright 1.63): mulai quiz materi → majukan jam peramban 1 jam → halaman **tidak** pindah ke hasil; setelah muat ulang sisa waktu ≈ sebelumnya; menjawab dan mengumpulkan tetap jalan. Tes kedaluwarsa wajar yang sudah ada (attempt lewat batas server → hasil) tetap hijau lewat jalur `kedaluwarsa`.

**Uji mutasi.** (1) Kembalikan `POST submit` di `handleTimeUp` → tes (a) dan e2e merah. (2) Hapus resinkron `visibilitychange` → tes (c) merah. (3) Hapus reset `expiredRef` → timer tidak lanjut setelah refresh `berjalan` (tulis tesnya).

**Berkas.** `src/components/learn/quiz/quiz-runner.tsx` (+ test), e2e spec quiz yang sudah ada atau `e2e/quiz-jam-perangkat.spec.ts`.

---

## A9c-2 · Status "quiz sedang berjalan" di halaman progres kursus

**Bukti.** P4, 2 Des: quiz materi 2 dimulai 15.15 (timer 09:52), dikumpulkan ±15.22 (waktu 6m 55d). Pukul 15.21 halaman progres kursus menulis **"VIDEO SELESAI · QUIZ BELUM DIKERJAKAN"** dengan tombol **"Kerjakan quiz"**. Peserta bisa mengira quiz belum dimulai dan menunda, padahal timer server berjalan → terkumpul otomatis kosong.

**Penyebab.** `courseLessonStatus` (`src/modules/progress/policy.ts` ±L151) tidak punya cabang attempt `IN_PROGRESS`; `course-progress.tsx` hanya memetakan status. Tab/halaman materi sudah benar: `toOpenQuizDTO` (`progress/serializer.ts` ±L320) punya state `berjalan`, dan `lesson-page.tsx` ±L154 menampilkan "Lanjutkan quiz".

**Perubahan.**
1. Status baru `quiz-berjalan` untuk materi dan `berjalan` untuk Final di DTO halaman progres, diturunkan dari attempt `IN_PROGRESS` (kolom sudah ada; **tanpa migrasi**).
2. Presentasi (usulan copy): baris status **"Quiz sedang berjalan · waktu terus dihitung"**, tombol **"Lanjutkan quiz"** (varian dan ikon sama dengan `lesson-page.tsx`), latar seperti `quiz-belum`. Final: "Final Quiz sedang berjalan" + "Lanjutkan Final Quiz".
3. Attempt `IN_PROGRESS` yang batas servernya sudah lewat: tetap tautkan ke halaman quiz (GET → `kedaluwarsa` → terkumpul) dengan teks **"Waktu habis · buka untuk melihat hasil"**. Usulkan di rencana bila lebih sederhana.
4. **Telusuri semua permukaan lain** yang menurunkan status dari `quizAttempted`/status attempt dan sebutkan di rencana: `/belajar` (dasbor), Kursus Saya, Nilai Saya (Final "belum" saat berjalan), tab Quiz. Perbaiki yang sama-sama menyesatkan; yang lain dicatat.

**Tes.** Vitest tabel `courseLessonStatus` (+ status Final) untuk `IN_PROGRESS` belum lewat batas / lewat batas; e2e: mulai quiz → buka halaman progres → teks "Quiz sedang berjalan" + tautan ke halaman quiz → klik → runner dengan sisa waktu yang sama.

**Uji mutasi.** Hapus cabang `IN_PROGRESS` → tes tabel dan e2e merah.

**Berkas.** `src/modules/progress/{policy,serializer,queries}.ts` (+ tes), `src/components/learn/course-progress.tsx`, permukaan lain hasil telusur §4, e2e progres yang sudah ada.

---

## A9c-3 · Turnstile gagal tanpa pesan dan tanpa "Coba lagi"

**Bukti.** iPhone pemilik (Safari, 5G), 2 Des: "Verifying" lama dan beberapa kali berakhir ikon seru merah; tombol Masuk tetap nonaktif tanpa penjelasan, peserta terjebak. Chrome desktop lolos sendiri dalam beberapa detik. Sebagian kegagalan bertepatan dengan jam HP yang sengaja dimajukan (uji V-02), jadi penyebab di sisi Cloudflare belum pasti; masalah UX-nya pasti.

**Penyebab.** `src/components/shared/auth/turnstile-widget.tsx` ±L92–97: `error-callback` dan kegagalan memuat script hanya memanggil `onExpire` (token dikosongkan). Tidak ada pesan, tidak ada `turnstile.reset()`. Satu widget dipakai empat form (masuk, daftar, lupa password, kirim ulang verifikasi).

> **Dikoreksi 5 Des** (setelah dicek ke dokumentasi Turnstile, sebelum agent mulai): butir 1–3 asli menulis `timeout-callback` → Banner, `expired-callback` → reset otomatis, dan script gagal → "Muat ulang halaman". Yang dibangun di #173: `expired` dan `timeout` hanya mengosongkan token (Turnstile me-refresh sendiri, `refresh-expired`/`refresh-timeout` = `auto`); script gagal → "Coba lagi" yang memuat ulang script tanpa memuat ulang halaman. Teks asli di bawah dibiarkan sebagai catatan.

**Perubahan.**
1. `error-callback(code)` dan `timeout-callback`: tampilkan Banner `role="alert"` di bawah widget, usulan copy **"Verifikasi keamanan gagal. Pastikan jam HP diatur otomatis dan koneksi stabil, lalu coba lagi."** + tombol **"Coba lagi"** → `turnstile.reset(widgetId)` + kode kecil "Kode: {code}" untuk dukungan.
2. Script gagal dimuat → pesan yang sama + tombol **"Muat ulang halaman"**.
3. `expired-callback` → reset otomatis tanpa Banner (token kedaluwarsa bukan kesalahan peserta).
4. Fokus tidak dipindah otomatis; tombol "Coba lagi" ≥ 44 px.

**Tes.** Vitest widget dengan `window.turnstile` tiruan: panggil `error-callback("300030")` → Banner + kode; klik "Coba lagi" → `reset(widgetId)`; `expired-callback` → reset tanpa Banner; script gagal → "Muat ulang halaman". e2e opsional: kunci uji Cloudflare yang selalu gagal (`2x00000000000000000000AB`) untuk satu spec bila `e2e/env.ts` bisa diganti per spec tanpa mengubah `.github/**`; jika tidak, cukup Vitest.

**Uji mutasi.** Hapus pemanggilan `reset` di tombol → tes klik merah; kembalikan `error-callback` ke `onExpire` saja → tes Banner merah.

**Berkas.** `turnstile-widget.tsx` (+ test); keempat form hanya bila prop baru diperlukan.

**Pemilik (paralel).** (1) Cloudflare → Turnstile → widget BINZI → Analytics: *solve rate* dan hasil tantangan 2 Des. (2) Uji ulang di HP dengan **jam otomatis**, 3× di 5G dan 3× di Wi-Fi; catat kode error bila gagal. Bila tetap gagal dengan jam otomatis → laporkan, label naik ke blocker, Claude chat menilai ulang (mode widget, *pre-clearance*, dsb.).

---

## A9c-4 · Copy beranda dan kredensial

1. **Janji pratinjau tanpa akun** (keputusan 3): `src/components/public/beranda/cara-kerjanya.tsx:13` ("Materi pertama bisa ditonton dulu tanpa akun…") dan `cta-penutup.tsx:24` ("Tidak perlu akun untuk materi pertama"). Usulan copy: langkah 01 **"Pilih kursus. Lihat isi kursus, lalu daftar gratis untuk mulai belajar."**; CTA penutup **"Empat menit menonton, satu quiz singkat. Daftar gratis untuk mulai."** `src/app/(dev)/dev/ui/demos.tsx:246` ikut diselaraskan.
2. **Angka kursus tetap.** `beranda-content.ts:32` "3 kursus terkurasi" dan `cara-kerjanya.tsx:13` "Tiga kursus tersedia", padahal Production 1 kursus (`/kursus`: "1 kursus tersedia"). Pakai jumlah kursus terbit dari query yang sama dengan katalog (`course-catalog.tsx:111`), atau hapus angkanya bila beranda harus statis; usulkan di rencana.
3. **Istilah "editor" di layar publik/API → "ahli gizi".** `src/components/shared/auth/auth-panels.tsx:260` ("Akun admin & editor otomatis keluar setelah 8 jam" → "Akun admin & ahli gizi…"); pesan `ForbiddenError` "Aksi ini memerlukan peran editor" di `src/modules/{course,quiz,lesson}/policy.ts` → "Aksi ini memerlukan peran Ahli gizi". Sesuaikan tes yang mengasersi pesan lama. *(#174: lewat helper `roleRequiredMessage()` dengan huruf kecil — "peran ahli gizi" — supaya pesan peran lain tidak berubah; ikut `media/policy.ts`, `rbac.ts`, `user/policy.ts`.)*
4. **STR contoh** `beranda-content.ts:17` "1234 5678 9012 3456" (DUMMY, PRD §14.9), tampil di `hero.tsx:62` dan `tanya-ahli-gizi.tsx:70`, sementara `auth-panels.tsx` dan `site-footer.tsx` mengklaim "ditinjau ahli gizi ber-STR aktif".
   - **Pemilik:** kirim STR asli ahli gizi peninjau (dengan izin beliau) dan konfirmasi STR-nya aktif, **sebelum Sab 5 Des**.
   - **Keputusan pemilik 4 Des: semua klaim STR dihapus** sampai nomor asli dikonfirmasi (#174: `str = null`, klaim → "Materi ditinjau ahli gizi").
   - **Agent:** jadikan `str` nullable; baris "STR …" hanya dirender bila ada nilai. Bila pemilik belum mengirim, PR menyetel `null` (baris STR hilang; nama + kredensial tetap). Klaim "ber-STR aktif" di panel login/footer tetap hanya setelah pemilik mengonfirmasi; tanpa konfirmasi diganti "Materi ditinjau ahli gizi".

5. **Email selamat datang** (`src/emails/welcome.ts`, terlihat di Gmail 2 Des setelah E-1 aktif):
   - baris 79 menjanjikan "Tidak ingin menerima pengingat belajar? Atur di Profil & pengaturan", padahal `/profil` tidak punya pengaturan notifikasi (hanya data akun, password, sesi) → hapus kalimat itu (pengingat belajar belum dibangun);
   - baris 76 "Materi ditinjau nutrisionis **ber-STR**" ikut aturan butir 4 (klaim tetap hanya setelah pemilik mengonfirmasi).

**Tes.** e2e/Vitest beranda: tidak ada teks "tanpa akun"/"Tidak perlu akun"; angka kursus = jumlah kursus terbit (atau tidak ada angka); baris STR tidak ada saat `str = null`; pesan 403 baru.

**Uji mutasi.** (1) Kembalikan `str` ke string dummy → tes "beranda tidak memuat `1234 5678`" merah. (2) Kembalikan teks "tanpa akun" di `cara-kerjanya.tsx` → tes copy merah.

**Berkas.** `src/components/public/beranda/**`, `src/emails/welcome.ts` (+ tes snapshot email bila ada), `src/components/shared/auth/auth-panels.tsx`, `src/components/shared/site-footer.tsx` (hanya bila klaim diganti), `src/modules/{course,quiz,lesson}/policy.ts`, `src/app/(dev)/dev/ui/demos.tsx`, tesnya.

---

## E-1 · Email sungguhan lewat `mail.binzi.id` (pemilik, dipandu Claude chat) — ✅ selesai 2 Des malam

Kode sudah siap: `src/lib/mail.ts` punya transport Resend; `src/config/env.server.ts` mewajibkan `RESEND_API_KEY` + `MAIL_FROM` saat `MAIL_TRANSPORT=resend`. **Tanpa perubahan kode.**

1. DomaiNesia: klik tautan verifikasi email pemilik domain (**≤ 3×24 jam** setelah aktif, atau domain ditangguhkan). Pembelian 2 Des tidak meminta unggah KTP; bila kelak diminta, ikuti dashboard.
2. Setelah Aktif: Vercel → Domains → **Add Domain** `binzi.id` ke **tim** (jangan dipasang ke project). Nameserver DomaiNesia → nameserver Vercel.
3. Resend → Add domain `mail.binzi.id`, region Tokyo. Record SPF/DKIM persis dari Resend ke Vercel DNS, ditambah DMARC `_dmarc.mail` TXT `v=DMARC1; p=none;`. Verify.
4. API key **Sending access** untuk domain itu saja.
5. Vercel **Production saja**: `MAIL_TRANSPORT=resend`, `RESEND_API_KEY`, `MAIL_FROM=BINZI <no-reply@mail.binzi.id>`. Preview tetap `log`. Redeploy.
6. Uji bersama Claude chat: daftar `…+uat-p5@gmail.com` → email sampai (cek Spam), tautan ke `binzi.vercel.app`, akun terverifikasi; Lupa password; Kirim ulang verifikasi. Catat di STATUS.

**Hasil 2 Des (20.18–20.23 WIB):** `mail.binzi.id` Verified di Resend (Tokyo); env Production diisi + redeploy; daftar `+uat-p5` → email verifikasi masuk **Inbox Utama** Gmail ≤ 1 detik, SPF/DKIM (`mail.binzi.id`)/DMARC **PASS**; tautan → `/daftar/verifikasi` "Akun aktif"; email selamat datang dan email atur ulang password juga sampai. Catatan teknis: domain pertama kali ditambahkan ke Vercel sebelum nameserver dipindah sehingga zona DNS tidak dibuat (*Intended Nameservers* kosong, `vercel dns add` → "not a DNS zone"); diperbaiki dengan `vercel domains rm` + `add` setelah nameserver mengarah ke Vercel.

**Cadangan Sen 7 Des (tidak dipakai):** domain belum aktif → akun peserta UAT dibuat dan diverifikasi pemilik lewat log Vercel (`+uat2-p1…p3`), E-1 pindah ke putaran 2.

---

## Aturan bersama (setiap PR agent)
- Rencana dulu (berkas, perubahan, tes, tabel mutasi dengan prediksi) → ditinjau Claude chat → baru kerja.
- Hash basis, gate audit (harapan 1 excused `cross-spawn` / 0 blocking), `npm run check`, `npm run build`, e2e lokal penuh; CI `ci` + `e2e` hijau.
- Uji mutasi: commit lokal dulu, `git status` bersih, kembalikan dengan `git restore`, jalankan dengan `-t`/`--grep`.
- Staging per nama berkas; tanpa atribusi AI; "Keputusan & asumsi" di deskripsi PR; screenshot 360 + 1280 untuk perubahan tampilan.
- Pekerjaan di luar butir → berhenti dan tanyakan.

## Selesai jika
- [x] A9c-1 … A9c-4 di-merge; CI hijau; uji mutasi tercatat di PR. ✓ #170, #172, #173, #174.
- [ ] Verifikasi Production oleh pemilik + Claude chat *(5 Des: V-02 di iPhone ✓, progres kursus ✓, beranda + panel auth ✓, Turnstile jalur normal ✓; **tersisa** jalur gagal Turnstile — DevTools + HP)*: V-02 diulang (jam HP dimajukan di tengah quiz → tidak terkumpul, sisa waktu benar setelah kembali); progres kursus saat quiz berjalan; Turnstile gagal → Banner + "Coba lagi"; beranda tanpa janji pratinjau, tanpa STR dummy.
- [x] E-1 selesai (email sampai ke Gmail) **atau** cadangan Sen 7 dijalankan dan dicatat. ✓ 2 Des: verifikasi, selamat datang, atur ulang password + masuk dengan password baru (`+uat-p5`).

## Jadwal
| Hari | Agent | Pemilik + Claude chat |
|---|---|---|
| Kam 3 Des | A9c-1, A9c-2: rencana → tinjau → PR | verifikasi email domain; uji Turnstile HP; cek Analytics |
| Jum 4 Des | A9c-3, A9c-4 | tinjau PR; Resend bila domain aktif |
| Sab 5 – Min 6 Des | perbaikan tinjauan | STR asli (≤ Sab 5); verifikasi Production; E-1 uji |
| Sen 7 Des | **pembekuan fitur** | cadangan email bila domain belum aktif |
| Sel 8 – Kam 10 Des | hanya perbaikan | gladi ulang singkat C5–C6 + V-02; akun peserta UAT baru |

**Bila terlambat, dipotong dulu:** A9c-4.2 (angka kursus → cukup hapus angka); e2e opsional A9c-3. **Tidak dipotong:** A9c-1, A9c-2, A9c-4.1 dan .4.

## Putaran 2 (minor dari gladi, tidak dikerjakan di A9c)
1. Dialog Ubah peran: peran saat ini terpilih dan tombol "Jadikan {peran sama}" aktif; peringatan memakai kata pertama nama ("UAT keluar dari semua perangkat").
2. Bilah navigasi bawah `(learn)` menutupi "Sebelumnya/Berikutnya" (quiz) dan "Ulas materi dulu" (pembuka Final) di HP; pertimbangkan menyembunyikannya selama attempt.
3. Warna nilai tidak konsisten: 40 hijau di daftar materi (merah di Nilai Saya); bilah Nilai Akhir hijau untuk status tidak lulus.
4. Ikon materi selesai tertimpa status "kini" di daftar materi.
5. Fokus jatuh ke `body` setelah "Simpan perubahan" di `/profil`; "Keluar dari semua perangkat" tanpa konfirmasi (catatan).
6. Rate limit masuk: kunci IP+email terpisah antara IPv4 dan IPv6 → satu perangkat *dual-stack* mendapat 2× jatah (V-10, terbukti `rate_limits` 2 Des). Tambah bucket per email saja (mis. 15 / 15 menit) di samping bucket IP+email.
7. Logo BINZI tidak tampil di `/kursus` di iPhone (sekali; tidak tereproduksi di Chrome 500 px) — cek ulang.
8. Footer semua email (`src/emails/layout.ts:108`): "Kebijakan Privasi · Syarat & Ketentuan" berupa teks biasa, bukan tautan ke `/kebijakan-privasi` dan halaman syarat.
9. Halaman `/daftar/verifikasi` tanpa header/logo dan menempel kiri di 1280 — cocokkan dengan desain.
10. H-03 sisa: situs ke `binzi.id`, redirect URI Google, hostname Turnstile, `BETTER_AUTH_URL`.

*Tambahan dari tinjauan A9c (5 Des):*

11. **Klaim copy harus benar sebelum rilis publik:** "Video singkat 3–5 menit" (hero, cara kerjanya) dan "Empat menit menonton" (CTA) — kursus [DEMO] berisi materi 01:10 dan 03:01; "setiap materi diverifikasi ahli gizi sebelum tayang" (hero) dan "Materi ditinjau ahli gizi" (footer, panel auth) — kursus [DEMO] belum ditinjau. Wajar untuk UAT internal karena label [DEMO].
12. STR asli (bila dikonfirmasi): isi `AHLI_GIZI.str`, kembalikan klaim, sesuaikan tes yang mengasersi `str === null`; uji kedua cabang render (ada / tidak ada STR), bukan nilai konfigurasinya.
13. Footer mengulang klaim dua kali ("…ditinjau ahli gizi sebelum tayang" + "Materi ditinjau ahli gizi") — rapikan.
14. A9c-1: navigasi soal masih bisa diklik saat "Memeriksa sisa waktu…"; pertimbangkan penanda *pending resync* agar resinkron yang tertahan offline dijalankan sekali saat `online`.
15. A9c-3: script Turnstile yang menggantung atau "termuat" tanpa `window.turnstile` (mis. portal Wi-Fi publik) tidak memunculkan Banner — beri batas waktu dan anggap gagal.
16. A9c-3: tanda memuat saat "Coba lagi" setelah script gagal (bila gagal lagi, tampilan tidak berubah); hitung request ulang di e2e (a); celah kosong ±44 px di atas Banner saat script gagal.
17. Kandidat tes flaky: `e2e/beranda.spec.ts:360` (axe saat animasi), `e2e/cms-media.spec.ts:80`, `src/components/cms/content-doc-form.test.tsx`.
18. Screenshot e2e elemen di 360: gulir elemen ke bawah header lengket dan lepas fokus (skip-link) sebelum memotret.
19. C-12 `cross-spawn` 7.1.2 (Min 13 – Sab 19 Des; tebing gate Sen 21 Des 07.00 WIB).
20. C-13 Next 16.5.x setelah rilis keamanan Sel 15 Des (8 high); bukan lewat `next upgrade`.
