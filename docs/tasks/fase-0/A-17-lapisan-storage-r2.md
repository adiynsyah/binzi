# A-17 · Lapisan storage R2: presigned GET/PUT, unggah dari server, `storage:check`

| | |
|---|---|
| **Pemilik** | Agent — satu sesi, satu branch, satu PR |
| **Bergantung pada** | [A-02](A-02-konfigurasi-environment-tervalidasi-zod.md) (env tervalidasi Zod), [H-04](H-04-cloudflare-r2-bucket-dan-token.md) (✅ 1 Des: bucket `binzi-media-dev`/`binzi-media-prod` privat + Standard, token Object Read & Write khusus bucket dev, `R2_*` terisi di `.env.local` pemilik) |
| **Target** | Prasyarat **B1** (S1-06 media library + S1-07 pemilih sampul, keputusan pemilik 1 Des) dan jalur video R2 (S1-05, C-10). Perkiraan ±1 hari |
| **Branch** | `f0/a-17-storage-r2` |

> **Ditulis ulang 1 Des 2026** di Claude chat terhadap `main` `9b52bfb`. Versi Fase 0 (Okt) tidak bisa dijalankan apa adanya: tidak mengizinkan `package.json`, tidak menyebut aturan soak, dan skripnya akan mengimpor modul `server-only`.
>
> **Keputusan teknis kartu** (usulan Claude chat; me-merge PR docs = menyetujuinya):
>
> 1. **Satu dependensi baru: `aws4fetch`** (penandatangan AWS SigV4 ±6 kB, tanpa dependensi transitif, dipakai di contoh resmi Cloudflare R2). Dipin eksak, versi terbaru yang dirilis ≤ 17 Nov 2026, dipasang dengan `npm install aws4fetch@<versi> --save-exact --before=2026-11-17` (CLAUDE.md "Versi baru dan lockfile"). **Bukan** `@aws-sdk/client-s3` (ratusan paket transitif, berat untuk fungsi Vercel). Menandatangani SigV4 dengan tangan juga tidak: kesalahan kecil di kanonikalisasi menghasilkan galat 403 yang sulit dilacak, dan pola "tanpa SDK" A-10 (Resend) hanya cocok untuk API berbasis token biasa. Bila versi itu ternyata punya dependensi transitif, advisory, atau tidak lolos gate audit → **berhenti dan laporkan**.
> 2. **Dua lapis berkas.** `src/lib/storage-core.ts` murni (tanpa `server-only`, tanpa impor env, konfigurasi + `fetch` + jam disuntikkan) supaya bisa dipakai tes **dan** skrip `tsx` (pola `src/db/binzi-dev-target.ts`). `src/lib/storage.ts` (`server-only`) mengikat inti itu ke `serverEnv`. Kode aplikasi hanya mengimpor `storage.ts`.
> 3. **`R2_*` tetap opsional di skema, tapi semua-atau-tidak-sama-sekali.** Satu terisi tanpa yang lain → galat saat startup yang menyebut nama variabel, tanpa nilainya (pola `RESEND_*`). Semua kosong → aplikasi jalan normal; pemanggil storage mendapat `StorageNotConfiguredError` (5xx) dengan pesan tanpa rahasia. Alasannya: CI, build, dan e2e berjalan tanpa R2 dan tidak boleh berubah di kartu ini. Komentar "Required from A-17" di `.env.example`/`env.server.ts` diperbarui sesuai keputusan ini.
> 4. **Kunci objek, bukan URL** (PRD §11.1). DB hanya menyimpan kunci; URL bertanda tangan dibuat saat dibutuhkan. Format kunci tunggal dari satu fungsi: `{jenis}/{yyyy}/{mm}/{uuid}.{ext}`, `jenis` ∈ `images` | `videos` | `documents` | `storage-check`, `ext` huruf kecil 1–5 karakter dari daftar putih pemanggil. Setiap fungsi yang menerima kunci menolak kunci yang tidak cocok pola itu (tidak ada `..`, `/` di depan, spasi, atau huruf besar) sebelum menyentuh jaringan.
> 5. **Presigned PUT mengikat `Content-Type` dan `Content-Length`** ke tanda tangan (masuk `X-Amz-SignedHeaders`), jadi browser wajib mengirim tipe dan ukuran yang persis sama. R2 tidak mendukung presigned POST policy (`content-length-range`), jadi inilah cara membatasi ukuran. Batas ukuran dan daftar tipe diputuskan pemanggil (B1/S1-05); inti hanya menolak ukuran ≤ 0 atau di atas `maxBytes` yang diberikan.
> 6. **Masa berlaku dibatasi di inti:** presigned GET 60 detik – 2 jam (bawaan 2 jam, PRD §10.3 video), presigned PUT 60 detik – 15 menit (bawaan 10 menit). Di luar rentang → galat pemrograman, bukan dijepit diam-diam.
> 7. **Unggah dari server juga disediakan** (`putObject`), untuk gambar kecil di B1 yang lewat route API (body ≤ 4,5 MB batas Vercel) tanpa perlu CORS bucket. Presigned PUT tetap tersedia untuk video (S1-05) yang wajib langsung ke R2 (§10.3).
> 8. **Tanpa CORS bucket, tanpa route, tanpa UI, tanpa perubahan CSP, tanpa migrasi.** Semuanya milik B1/S1-05. Kolom `media_assets.url` yang sudah ada tidak dipakai di sini (catatan untuk B1).
> 9. **`storage:check` hanya mau berjalan terhadap bucket berakhiran `-dev`** (fail-closed sebelum request pertama). Bucket prod tidak pernah disentuh skrip ini.

## Tujuan
Menyediakan akses R2 yang aman dan teruji sekarang, supaya B1 (gambar) dan S1-05 (video) tinggal memakainya. Membuktikan dengan skrip bahwa bucket dev privat (V-07), presigned GET/PUT bekerja, dan tanda tangan PUT benar-benar mengikat tipe dan ukuran.

## Baca dulu (hanya ini)
- `CLAUDE.md` (terutama "Versi baru dan lockfile (soak 14 hari)" dan aturan dependensi baru)
- PRD: `docs/prd/sections/10-arsitektur-system-design.md` §10.3 (alur video); `11-model-data.md` (`media_assets`, `lessons.video_key`); `12-keamanan.md` (V-07, §12.5 rahasia)
- `src/config/env.server.ts` + `env.server.test.ts` (pola `superRefine` `RESEND_*`, `formatIssues`)
- `.env.example` (blok R2)
- `src/lib/mail.ts` (pola modul server: `fetch` disuntikkan, log satu baris tanpa rahasia) + tesnya
- `src/db/binzi-dev-target.ts` + `scripts/binzi-dev.ts` (pola inti murni + skrip fail-closed)
- `src/lib/errors.ts` (kelas galat)
- `package.json` (`scripts`, pin eksak), `scripts/check-audit.mjs` (komentar kepala)
- `src/db/schema/media.ts` (hanya untuk tahu kolom `storage_key`; tidak diubah)

## Kerjakan

### 1. Dependensi
- `npm view aws4fetch time --json` dan `npm view aws4fetch@<versi> dependencies`: pilih versi terbaru yang dirilis ≤ 17 Nov 2026; pastikan tanpa `dependencies`.
- `npm install aws4fetch@<versi> --save-exact --before=2026-11-17`. `git diff package-lock.json` hanya menambah entri `aws4fetch`. `node scripts/check-audit.mjs` tetap 0 blocking.

### 2. `src/config/env.server.ts` (+ tes, + `.env.example`)
- `superRefine`: bila salah satu dari `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` terisi, ketiganya yang lain wajib → issue per variabel yang kosong, pesan `required when any R2_* is set`.
- `R2_ACCOUNT_ID` 32 karakter heksadesimal kecil; `R2_BUCKET` pola nama bucket R2 (`^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$`). Pesan galat tidak pernah memuat nilai.
- Komentar di `env.server.ts` dan `.env.example`: "Optional; all four or none (A-17). Required by features that store files (B1, S1-05)."
- Tes: satu variabel terisi → galat menyebut tiga lainnya; semua terisi → lolos; semua kosong/string kosong → lolos; `R2_ACCOUNT_ID` salah bentuk → galat tanpa nilai.

### 3. `src/lib/storage-core.ts` (murni)
Ekspor, dengan konfigurasi `{ accountId, accessKeyId, secretAccessKey, bucket }`, `fetch`, dan `now()` disuntikkan:
- `buildObjectKey(kind, ext, { now, uuid })` dan `assertObjectKey(key)` (keputusan 4).
- `objectUrl(config, key)` → `https://{accountId}.r2.cloudflarestorage.com/{bucket}/{key}` (path-style, region `auto`, service `s3`).
- `presignGet(config, key, { expiresInSeconds, responseContentType?, responseContentDisposition? })` → `string`.
- `presignPut(config, key, { contentType, contentLength, maxBytes, expiresInSeconds })` → `{ url, method: "PUT", headers: { "content-type", "content-length" } }`.
- `putObject(config, key, body: Uint8Array, contentType)`, `headObject(config, key)` → `{ sizeBytes, contentType } | null` (404 → `null`), `deleteObject(config, key)` (404 dianggap sukses).
- Semua panggilan jaringan memakai `AbortSignal.timeout(10_000)`. Respons ≥ 400 (selain 404 yang ditangani) → `StorageRequestError` berisi operasi, kunci, dan status HTTP; **tidak pernah** URL bertanda tangan, header `Authorization`, access key, atau secret.

### 4. `src/lib/storage.ts` (`server-only`)
- `isStorageConfigured()`, `getStorage()` → objek berfungsi sama dengan inti yang sudah terikat `serverEnv` dan `fetch` global. Tanpa konfigurasi → `StorageNotConfiguredError` (status 500, pesan "Penyimpanan file belum dikonfigurasi.").
- Tidak ada kode aplikasi lain yang mengimpor `storage-core.ts` (tambahkan aturan ke tes batas impor bila polanya sudah ada; bila tidak, cukup komentar kepala).

### 5. `scripts/storage-check.ts` + skrip `npm run storage:check`
`"storage:check": "tsx --env-file-if-exists=.env --env-file-if-exists=.env.local scripts/storage-check.ts"`. Membaca `process.env` lewat inti (bukan `serverEnv`). Langkah, masing-masing mencetak satu baris `✓`/`✗` tanpa rahasia dan tanpa URL bertanda tangan:
1. Konfigurasi lengkap dan `R2_BUCKET` berakhiran `-dev`, selain itu keluar kode 1 **sebelum** request pertama. Cetak target `{accountId 4 karakter pertama}…/{bucket}`.
2. `putObject` `storage-check/…/{uuid}.txt` berisi teks acak.
3. **V-07:** `GET` ke URL objek **tanpa** tanda tangan → harus 400/401/403.
4. `presignGet` → `GET` 200, isi sama persis.
5. `presignGet` 60 detik dengan jam yang dimundurkan lewat `now()` sehingga sudah kedaluwarsa → harus 403.
6. `presignPut` (`text/plain`, panjang n) → `PUT` dengan header persis → 200; `headObject` → ukuran n, tipe `text/plain`.
7. `PUT` ke URL yang sama dengan `Content-Length` berbeda → harus 403; dengan `Content-Type` berbeda → harus 403.
8. `finally`: hapus semua objek uji, lalu `headObject` → `null`. Kegagalan hapus dicetak dan membuat exit code 1.
- Opsi `--keep`: lewati penghapusan objek langkah 2 dan cetak **URL tanpa tanda tangan** objek itu (tidak rahasia, karena justru harus ditolak) untuk verifikasi manual V-07 pemilik. `--cleanup`: hapus semua objek di bawah `storage-check/` yang dibuat skrip ini (daftar kunci disimpan di `.storage-check-keys.json` lokal yang di-`.gitignore`, **bukan** list bucket).

### 6. Tes Vitest (`src/lib/storage-core.test.ts`, `src/lib/storage.test.ts`)
Dengan `fetch` palsu dan jam tetap:
- URL presigned GET: host, path `/{bucket}/{key}`, `X-Amz-Algorithm=AWS4-HMAC-SHA256`, `X-Amz-Expires` sesuai, `X-Amz-Credential` diawali access key ID dan memuat `/auto/s3/aws4_request`, tanpa secret di mana pun dalam URL.
- Presigned PUT: `X-Amz-SignedHeaders` memuat `content-length`, `content-type`, `host`; header yang dikembalikan persis.
- Tanda tangan deterministik: jam dan input sama → URL sama; `Content-Length` beda → `X-Amz-Signature` beda.
- Batas masa berlaku dan ukuran (tepat di batas lolos, satu di luar galat).
- `assertObjectKey` menolak `../x`, `/images/…`, `images/2026/12/ABC.png`, spasi, ekstensi 6 huruf, `jenis` tak dikenal; `buildObjectKey` lolos `assertObjectKey`.
- `putObject`/`headObject`/`deleteObject`: metode, URL, header `content-type`; 404 → `null`/sukses; 500 → `StorageRequestError` yang `message`/`String(error)`-nya tidak memuat secret, access key, atau `X-Amz-Signature`.
- `storage.ts`: tanpa konfigurasi → `StorageNotConfiguredError`.

## Bukan lingkup tugas ini
- Route unggah, `/media/{id}`, halaman/komponen CMS, CORS bucket, CSP, migrasi, `media_assets` (B1/S1-05).
- Token/bucket prod, Vercel env (tugas pemilik setelah merge).
- **Tidak diubah:** `src/db/**`, `src/modules/**`, `src/app/**`, `src/components/**`, `src/proxy.ts`, `next.config.ts`, `.github/**`, `e2e/**`.
- **Jangan menjalankan `next upgrade`**; tolak tawaran upgrade keamanan Next dan ulangi perintahnya (keputusan 30 Nov: bump ditunda ke putaran 2).

Pekerjaan di luar lingkup → **berhenti dan tanyakan.**

## Berkas yang boleh dibuat/diubah
- `package.json` (dependensi `aws4fetch` + skrip `storage:check` saja), `package-lock.json` (entri `aws4fetch` saja)
- `src/config/env.server.ts` + `env.server.test.ts`, `.env.example` (blok R2 saja)
- `src/lib/storage-core.ts`, `src/lib/storage.ts` + tesnya (baru)
- `scripts/storage-check.ts` (baru), `.gitignore` (satu baris `.storage-check-keys.json`)
- `docs/development-lokal.md` (subbagian singkat "Storage R2": `storage:check`, `--keep`, `--cleanup`)

## Rencana agent (ditinjau di Claude chat sebelum disetujui)
Rencana memuat:
- hash basis dan baseline Vitest **yang diukur sendiri** (harapan **156 berkas / 1901 tes**, angka agent A8 di `18c0fff`; pohon kode `9b52bfb` sama). Bila berbeda, berhenti dan laporkan. Gate audit di awal sesi;
- versi `aws4fetch` yang dipilih, tanggal rilisnya, dan bukti tanpa dependensi (output `npm view`);
- tanda tangan ekspor `storage-core.ts` dan `storage.ts`;
- urutan langkah `storage:check` dan status HTTP yang diharapkan per langkah;
- daftar tes lama yang berubah (harapan: hanya `env.server.test.ts`, bertambah);
- urutan commit;
- **tabel mutasi dengan prediksi per baris** (nama tes yang diharapkan merah).

## Selesai jika
- [ ] `aws4fetch` terpasang eksak, dirilis ≤ 17 Nov 2026, tanpa dependensi transitif; lockfile hanya bertambah satu paket; gate audit 0 blocking.
- [ ] Env: aturan semua-atau-tidak + bentuk `R2_ACCOUNT_ID`/`R2_BUCKET` teruji; pesan tanpa nilai.
- [ ] Inti dan pembungkus memenuhi §3–§4; tes §6 hijau.
- [ ] `npm run storage:check` lulus terhadap bucket `binzi-media-dev` dengan `.env.local` pemilik (agent menjalankannya di mesin pemilik): delapan langkah ✓, exit 0, tidak ada objek uji tersisa. Output (tanpa rahasia) ditempel di PR.
- [ ] `storage:check` dengan `R2_BUCKET=binzi-media-prod` (diset di baris perintah) → keluar kode 1 sebelum request pertama.
- [ ] **Uji mutasi** (commit lokal dulu, `git status` bersih, kembalikan dengan `git restore`; jalankan dengan `-t` pada tes yang diprediksi merah). Laporkan nama tes yang merah + pesannya:
  1. `Content-Length` tidak ikut ditandatangani di presigned PUT.
  2. Batas atas masa berlaku GET dihapus.
  3. `assertObjectKey` menerima `..`.
  4. `StorageRequestError` menyertakan URL bertanda tangan di pesannya.
  5. Aturan semua-atau-tidak `R2_*` dihapus.
  6. `headObject` menganggap 404 sebagai galat.
  7. `deleteObject` menganggap 404 sebagai galat.
  8. Penjaga `-dev` di `storage:check` dihapus → bukti: menjalankan dengan `R2_BUCKET=binzi-media-uji-mutasi` (bucket yang tidak ada; **jangan** pakai nama bucket prod) **tidak lagi** berhenti sebelum request, langkah 2 gagal dengan status dari R2. Laporkan baris yang tercetak.
  9. Langkah 7 skrip memakai `Content-Length` yang sama → langkah itu gagal (PUT 200 padahal diharapkan 403).

## Sebelum membuka PR
- Gate audit di awal sesi dan sebelum PR.
- `npm run check` di commit akhir: tempel 5 baris terakhir, termasuk ringkasan Vitest.
- `npm run build` hijau **tanpa** `R2_*` (sementara kosongkan di shell: `R2_ACCOUNT_ID= R2_ACCESS_KEY_ID= R2_SECRET_ACCESS_KEY= R2_BUCKET= npm run build`) dan dengan `R2_*` lengkap.
- Tidak ada rahasia di PR, commit, log tes, atau output yang ditempel: grep diff untuk 32/64 karakter heksadesimal berturut-turut sebelum push.
- Staging per nama berkas. `AGENTS.md` dan `.storage-check-keys.json` tetap tidak ter-commit.
- "Keputusan & asumsi" di PR memuat keputusan 1–9 dan keputusan yang diambil tanpa bertanya.

## Verifikasi otomatis (agent menjalankan, hasilnya dilampirkan di PR)
- `npm run check` · `npm run build` (dua varian di atas) · `npm run storage:check` · `npm run e2e` **tidak wajib** (tidak ada perubahan layar/route), tapi job `e2e` CI harus hijau.
- `git diff --stat main -- src/db src/modules src/app src/components src/proxy.ts next.config.ts .github e2e` kosong.

## Verifikasi oleh kamu (sebelum merge)
- [ ] CI `ci` + `e2e` hijau.
- [ ] Di laptop: `cd ~/Project/React/binzi-new && git fetch origin && git switch f0/a-17-storage-r2 && git pull --ff-only && npm ci && npm run storage:check` → delapan ✓, exit 0.
- [ ] **V-07 manual:** `npm run storage:check -- --keep` → buka URL tanpa tanda tangan yang dicetak di jendela penyamaran → harus muncul galat XML (`InvalidArgument`/`AccessDenied`), bukan isi file. Lalu `npm run storage:check -- --cleanup` → objek terhapus. Di dashboard Cloudflare, bucket `binzi-media-dev` → Objects kosong.
- [ ] `R2_*` **tidak** perlu di Vercel untuk merge ini (fitur belum memakainya). Diisi sebelum B1 dipakai di Production.

## Catatan jadwal
- Urutan commit: (1) dependensi; (2) env + tes; (3) inti + tes; (4) pembungkus + tes; (5) skrip + dokumen. Commit + push di antara bagian.
- **Bila terlambat**, yang dipotong lebih dulu: opsi `--keep`/`--cleanup` (V-07 manual cukup dari langkah 3 skrip); tes determinisme tanda tangan. **Tidak dipotong:** penanda tangan `Content-Length`/`Content-Type`, batas masa berlaku, validasi kunci, galat tanpa rahasia, penjaga `-dev`, langkah 3–7 skrip.

## Catatan untuk kartu berikutnya
- **B1 (S1-06 + S1-07):** gambar disajikan lewat `/media/{id}` yang mengalihkan (302, `Cache-Control` pendek) ke presigned GET baru (**disetujui pemilik 1 Des**; bucket tetap privat, tidak ada URL publik); butuh `img-src`/redirect dicek terhadap CSP dan `next/image`. Unggah gambar lewat route API + `putObject` (tanpa CORS); batas tipe/ukuran di B1. `media_assets.url` tetap `null` atau dihapus lewat migrasi B1 — putuskan di kartu B1.
- **S1-05 (video):** presigned PUT dari browser butuh CORS bucket (`PUT` dari origin aplikasi, header `content-type`) dan `connect-src`/`media-src` R2 di CSP.
- **Sebelum peserta nyata:** bucket + token **prod** terpisah, `R2_*` prod di Vercel Production.
