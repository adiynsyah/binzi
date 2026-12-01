# S1-06 · Media library `/cms/media` + sampul kursus (B1)

| | |
|---|---|
| **Pemilik** | Agent — satu sesi, satu branch, satu PR |
| **Bergantung pada** | **A-17** (#162: `src/lib/storage.ts` + `storage-core.ts`, `storage:check` ✓ di `binzi-media-dev`), **H-04** (bucket privat), **S1-02** (builder, `checklist.ts` `COVER_REQUIREMENT_ENABLED`), **S1-08** (kirim/terbitkan, `updateCourseIfDraft`), **S5-06** (pola daftar CMS: URL sebagai kontrak, `pageWindow`, escape `ILIKE`), **A-15** (shell CMS, item menu "Media") |
| **Target** | **B1** rencana UAT internal 11 Des (keputusan pemilik 1 Des). Mulai Rab 2 Des, merge paling lambat **Sab 5 Des**; Min 6 Des cadangan; pembekuan fitur Sen 7 Des |
| **Branch** | `s1/s1-06-media-sampul` |

> **Ditulis 1 Des 2026** di Claude chat terhadap `main` setelah #162 (A-17). B1 dipecah dua: **kartu ini** (S1-06 media library + bagian sampul S1-07) dan **S1-07b** (gambar di isi materi/deskripsi lewat editor, 24d mode "Sisipkan gambar") yang dikerjakan **hanya bila kartu ini sudah merge dan masih ada waktu sebelum Sen 7 Des**; selain itu putaran 2.
>
> **Keputusan teknis kartu** (usulan Claude chat; me-merge PR docs = menyetujuinya):
>
> 1. **Penyajian gambar lewat `GET /media/{id}`** (disetujui pemilik 1 Des). Route publik, tanpa sesi: UUID tidak bisa ditebak dan hanya aset `IMAGE` yang dilayani (video/dokumen → 404). Jawaban **302** ke presigned GET baru (`presignGet`, masa berlaku **1 jam**, `responseContentType` = `mime_type` dari DB), `Cache-Control: public, max-age=300`. Bucket tetap privat (V-07). ID bukan UUID / tidak ada / bukan IMAGE → 404 `no-store`. Penyimpanan belum dikonfigurasi → 503 `no-store`.
> 2. **Unggah gambar lewat server, satu file per request, maks. 4 MB.** `POST /api/cms/media` (multipart: `file`, `altText`) → validasi → `putObject` → baris `media_assets`, dalam urutan yang tidak meninggalkan baris tanpa objek. **Menyimpang sadar dari PRD §12 (5 MB) dan copy 24c ("maks. 5 MB"):** batas body Vercel Functions 4,5 MB. Copy menjadi "maks. 4 MB". Jalur 5 MB (presigned PUT + CORS bucket) datang bersama video di S1-05 dan bisa dipakai ulang untuk gambar nanti. Alasannya: tanpa CORS, tanpa objek yatim, dan validasi terjadi sebelum file menyentuh R2.
> 3. **Validasi isi, bukan nama** (PRD §12): tipe ditentukan dari **magic bytes** (JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, WEBP `RIFF….WEBP`), bukan ekstensi atau `Content-Type` kiriman browser. Lebar × tinggi dibaca dari header file oleh parser murni sendiri (PNG IHDR, JPEG SOFn, WEBP VP8/VP8L/VP8X), **tanpa dependensi baru**. Ditolak: SVG/GIF/apa pun selain tiga tipe itu, file > 4 MB, file yang header-nya tidak bisa dibaca, dimensi > 8000 px di salah satu sisi. Nama file asli hanya disimpan sebagai label (dipotong 120 karakter, tanpa path); kunci objek dari `buildObjectKey("images", ext)` A-17.
> 4. **Tanpa kompresi/WEBP otomatis di kartu ini** (copy 24c menyebutnya). Butuh `sharp` sebagai dependensi langsung; ditunda ke putaran 2. Kalimat "Gambar otomatis dikompres & dibuatkan versi WEBP" **tidak** dirender; sisa catatan kaki 24c tetap.
> 5. **Sampul kursus = migrasi `0003`:** `courses.cover_media_id uuid NULL REFERENCES media_assets(id) ON DELETE RESTRICT` + indeks, dan `courses.cover_alt text NULL`. Teks alt **per pemakaian** (catatan 24a/24d): saat memilih, isian alt terisi dari `media_assets.alt_text` dan boleh diubah tanpa mengubah aset. `ON DELETE RESTRICT` adalah jaring pengaman DB di bawah pengecekan pemakaian di service. `courses.thumbnail_url` dan `media_assets.url` **tidak dipakai dan tidak dihapus** di kartu ini (dibersihkan di putaran 2); jangan ditulis.
> 6. **Sampul hanya bisa diubah saat kursus DRAFT**, sama seperti pengaturan lain (`updateCourseIfDraft`, S1-02/S1-08). Kursus yang sudah terbit tanpa sampul tetap tampil dengan placeholder lama (`CoverBlock`), tidak rusak.
> 7. **Syarat sampul dinyalakan:** `COVER_REQUIREMENT_ENABLED = true` (`checklist.ts`), total syarat 7 (21g). Terpenuhi bila `cover_media_id` ada **dan** `cover_alt` tidak kosong setelah trim. Kursus DRAFT/IN_REVIEW lama tanpa sampul jadi tidak bisa dikirim/diterbitkan sampai sampulnya dipasang — memang itu tujuannya.
> 8. **Siapa melihat apa** (menyimpang sadar dari catatan 24a "ahli gizi hanya melihat aset miliknya", mengikuti keputusan pemilik 24 Okt untuk kursus: EDITOR menyunting **semua** kursus, jadi ia harus bisa melihat dan memakai aset sampul siapa pun):
>
>    | Aksi | EDITOR | ADMIN / SUPER_ADMIN |
>    |---|---|---|
>    | Lihat daftar, detail, pemakaian; pilih sebagai sampul | semua aset | semua aset |
>    | Unggah | ✓ | ✓ |
>    | Ubah teks alt bawaan aset | aset miliknya | semua |
>    | Hapus aset yang tidak dipakai | aset miliknya | semua |
>    | Hapus aset yang masih dipakai | ✗ (409, 24b "Tidak bisa dihapus") | ✗ |
>
>    Penolakan 403 untuk aset milik orang lain; tombolnya tidak dirender (flag dari server, pola `courseActionsFor`).
> 9. **Pemakaian dihitung dari sumber, bukan kolom penghitung:** satu fungsi query `selectMediaUsages(assetIds)` yang untuk saat ini membaca `courses.cover_media_id` (judul kursus, status, tautan ke builder). S1-07b/artikel menambah sumber di fungsi yang sama. "N× PAKAI" dan filter "Tidak dipakai" memakai fungsi/subkueri yang sama — satu definisi.
> 10. **Hapus = satu transaksi + objek sesudahnya:** kunci baris aset (`FOR UPDATE`), hitung ulang pemakaian **di dalam transaksi** (sampul yang baru dipasang di transaksi lain menunggu kunci FK, lalu RESTRICT menolak), hapus baris + `audit_logs` `media.delete`, commit, **lalu** `deleteObject`. Gagal hapus objek setelah commit → dicatat di log server (satu baris, tanpa rahasia), respons tetap sukses; objek yatim dibersihkan di putaran 2. Hapus banyak sekaligus (24b keadaan kedua) **tidak** di kartu ini: dialog konfirmasi hanya untuk satu aset.
> 11. **Audit log:** `media.upload`, `media.update_alt`, `media.delete`, `course.cover_set`, `course.cover_clear` (before/after berisi id, nama file, alt; tanpa kunci objek dan tanpa URL).
> 12. **CSP:** `img-src` menambah `https://*.r2.cloudflarestorage.com` (tujuan redirect `/media/{id}`). Wildcard dipilih karena CSP dibentuk saat build dan tidak boleh bergantung pada ada-tidaknya `R2_ACCOUNT_ID` di env build Vercel; hanya untuk gambar. `connect-src` **tidak** berubah (tidak ada request browser langsung ke R2 di kartu ini). Tes `security-headers.test.ts` diperbarui.
> 13. **Gambar dirender dengan `next/image` `unoptimized`** + `width`/`height` dari DB (cegah CLS), `src="/media/{id}"`. Optimizer Next tidak dipakai: ia akan mengikuti redirect ke URL bertanda tangan yang berubah-ubah.
> 14. **e2e tanpa R2 sungguhan:** penyimpanan palsu di memori, dipilih dengan `STORAGE_DRIVER=memory` (bawaan `r2`). Env schema **menolak** `memory` bila `VERCEL` terisi (build dan runtime Vercel), jadi tidak mungkin aktif di Preview/Production. Dengan `memory`, `getStorage()` mengembalikan implementasi `Storage` yang sama bentuknya, dan `/media/{id}` menyajikan byte langsung (200, `Content-Type` dari DB, `X-Content-Type-Options: nosniff`) alih-alih redirect. `STORAGE_DRIVER=memory` hanya diset di `E2E_SERVER_ENV`. Rincian implementasi diusulkan agent di rencana.
> 15. **Tanpa dependensi baru, tanpa token warna baru.** Video (tab "Video" menghitung 0 sampai S1-05), "Ganti file", hapus banyak, kompresi WEBP, dan gambar di isi editor **bukan** lingkup kartu ini.

## Tujuan
Staf bisa mengunggah gambar ke R2, menelusuri dan merapikan media library (24a–24c, 24t), lalu memasang sampul kursus dengan teks alternatif dari builder (21g blok SAMPUL, pemilih bergaya 24d). Sampul tampil di katalog, detail kursus, dasbor, dan Kursus Saya. Syarat terbit "Sampul + teks alternatif" aktif.

## Baca dulu (hanya ini)
- `CLAUDE.md`; `src/modules/README.md` (urutan penjaga, aturan modul)
- Desain: `docs/design/screens/24a.md` · `24b.md` · `24c.md` · `24d.md` · `24t.md` (+ `.png` & `.html`); `21a.md`, `21g.md` (blok SAMPUL, syarat 7); `docs/design/handoff/TOKENS.md`
- PRD: `06-7-cms.md` (CMS-08), `11-model-data.md` (`courses`, `media_assets`, `audit_logs`), `12-keamanan.md` (unggah: magic bytes, ukuran, nama file, SVG dilarang)
- Kartu: `docs/tasks/fase-0/A-17-lapisan-storage-r2.md` (catatan untuk B1), `docs/tasks/sprint-1/S1-02-builder-kursus.md` (syarat sampul), `docs/tasks/sprint-5/S5-06-pengguna-cms.md` (pola daftar CMS, keputusan 7–8)
- Kode: `src/lib/storage.ts`, `src/lib/storage-core.ts`; `src/config/env.server.ts` (+ tes); `next.config.ts` + `src/config/security-headers.test.ts`; `src/lib/rbac.ts` (`/cms/media`), `src/components/cms/cms-nav.ts`; `src/app/(cms)/cms/media/page.tsx` (placeholder); `src/modules/course/{policy,service,queries,checklist,serializer}.ts`; `src/components/cms/{course-builder,course-settings-panel}.tsx`; `src/app/(cms)/cms/pengguna/page.tsx` + `src/components/cms/user-list.tsx` (pola daftar); `src/lib/pagination.ts`; `src/components/learn/learn-dashboard.tsx` (`CoverBlock`), `my-courses.tsx`, `src/components/public/{course-catalog,course-enroll-cta}.tsx`; `src/db/schema/{media,course}.ts`; `e2e/env.ts`, `e2e/fixtures.ts`, `e2e/layout/helpers.ts`

## Kerjakan

### 1. Skema & migrasi `0003`
- `cover_media_id` + `cover_alt` di `src/db/schema/course.ts` (+ relasi), `npm run db:generate` **sekali**. SQL ditempel di rencana.
- Tes integrasi (PGlite, lewat berkas migrasi): hapus baris `media_assets` yang dipakai sampul → galat FK; set sampul ke id yang tidak ada → galat FK.

### 2. Modul `src/modules/media/` (baru; pola modul lain)
- `image-sniff.ts` (murni): `sniffImage(bytes) → { mime: "image/jpeg"|"image/png"|"image/webp"; ext: "jpg"|"png"|"webp"; width; height } | null`. Tes dengan fixture byte kecil buatan tangan per format (termasuk JPEG dengan segmen APP sebelum SOF, WEBP VP8/VP8L/VP8X), file terpotong, SVG, GIF, teks.
- `schema.ts` (Zod): alt 1–125 karakter setelah trim (alt wajib saat unggah gambar), query daftar (`?q=`, `?saring=semua|gambar|video|tidak-dipakai`, `?urut=terbaru|terlama|nama`, `?tampil=`), nilai tak dikenal → bawaan (tidak pernah 400/500).
- `policy.ts`: tabel keputusan 8 + `mediaActionsFor(actor, asset)`.
- `queries.ts`: daftar (24 per muat, "Muat 24 lagi" menaikkan `?tampil=` sampai maks. 240; `N dari total`), hitungan tab (tidak ikut pencarian), ringkasan "x gambar · y video · ukuran dari 10 GB", `selectMediaUsages`, insert/update alt/delete dalam transaksi + `audit_logs`. Pencarian `ILIKE` atas nama file **atau** alt, escape `%`/`_`/`\`, trim, maks. 100 karakter.
- `service.ts`: `uploadImage(actor, { bytes, filename, altText })`, `updateAlt`, `deleteAsset`, `listMedia`, `getMediaDetail`, `getImageForServing(id)` (untuk `/media/{id}`). Urutan unggah: peran → ukuran → sniff → alt → `putObject` → insert baris + audit dalam transaksi; insert gagal → `deleteObject` (best effort). Storage belum dikonfigurasi → `StorageNotConfiguredError` sebelum membaca body.
- Galat storage dari A-17 tidak pernah sampai ke klien apa adanya (500 generik `toErrorResponse`).

### 3. Sampul di modul `course`
- `setCourseCover(actor, courseId, { mediaId, altText })` / `clearCourseCover` lewat jalur `…IfDraft` yang sudah ada (kunci baris kursus, DRAFT saja, 409 bila bukan DRAFT). `mediaId` harus aset `IMAGE` yang ada → selain itu 400/404. Audit `course.cover_set`/`course.cover_clear`.
- Serializer/DTO builder, katalog publik, detail publik, dasbor, Kursus Saya membawa `cover: { id, alt, width, height } | null`. Tidak ada kunci objek atau URL R2 di DTO mana pun.
- `checklist.ts`: konstanta → `true`, `hasCover` dari keputusan 7; tes checklist diperbarui (total 7; `coverRequired` override tetap untuk tes).

### 4. Route
- `GET /media/[id]` (route handler, di luar `/cms`, publik) — keputusan 1 dan 14. Pastikan proxy/RBAC tidak memblokir path ini.
- `GET /api/cms/media` tidak perlu bila halaman dirender server; daftar untuk pemilih sampul boleh lewat route `GET /api/cms/media?jenis=gambar&q=…` (EDITOR+).
- `POST /api/cms/media` (unggah), `PATCH /api/cms/media/[id]` (alt), `DELETE /api/cms/media/[id]`; `PUT`/`DELETE /api/cms/courses/[id]/cover`. Pola route S1-01/S5-06: `requireApiRole("EDITOR")` dulu, ID bukan UUID → 404. Unggah: cek `Content-Length` > 4 MB + kelonggaran multipart **sebelum** `formData()` → 413.

### 5. Layar
- **24a** `/cms/media` menggantikan placeholder: topbar "KONTEN / MEDIA", cari, Unggah, judul + ringkasan, Urut, tab Semua/Gambar/Video/Tidak dipakai dengan hitungan, grid kartu (thumbnail lewat `/media/{id}`, badge jenis, nama, dimensi · ukuran, "N× PAKAI" / "TIDAK DIPAKAI"), "N dari total · Muat 24 lagi", panel DETAIL ASET kanan (≥ 1280): nama, meta (dimensi · ukuran · tanggal WIB · pengunggah), Teks alternatif + penghitung `n / 125` + Simpan, "Dipakai di N tempat" (judul kursus, "SAMPUL · {status}", tautan ke builder), Salin tautan, Hapus…. Tanpa "Ganti file" dan tanpa kalimat "WEBP OTOMATIS".
- **24t** 768: grid 3 kolom, ketuk kartu → lembar bawah ringkas + "Detail" membuka isi panel penuh. **360**: grid 2 kolom, detail sebagai dialog layar penuh; topbar mengikuti pola mobile CMS yang ada.
- **24b** keadaan pertama (masih dipakai → 409, daftar tempat, "Tutup") dan konfirmasi satu aset ("Hapus permanen dari penyimpanan?", "Batal" / "Hapus"). Tombol "Ganti file…" di keadaan pertama **tidak** dirender.
- **24c** dialog unggah: seret banyak file atau pilih; diunggah **berurutan**, progres per file (XHR `upload.onprogress`), galat per file dengan penjelasan (copy 24c, "5 MB" → "4 MB"), alt wajib per gambar **sebelum** file itu dikirim. Gambar saja: input `accept="image/jpeg,image/png,image/webp"`; video ditolak dengan pesan bahwa video diunggah dari editor materi (S1-05).
- **Builder (21g)**: blok SAMPUL di panel pengaturan: kosong → "+ Pilih dari media"; terisi → thumbnail + alt + "Ganti" / "Lepas". Hanya saat DRAFT (selain itu tampil baca saja). Pemilih = dialog bergaya **24d** berjudul "Pilih sampul": cari, grid gambar saja, satu pilihan, isian Teks alternatif (terisi dari alt aset, 1–125, wajib), tombol "Pasang sampul". "Unggah baru" di pemilih membuka dialog 24c dan memilih hasilnya.
- **Tampilan peserta**: `CoverBlock` mendapat varian bergambar (komponen satu sumber, bukan salinan) di katalog, detail (`course-enroll-cta`), dasbor, Kursus Saya. `cover = null` → placeholder lama persis seperti sekarang. Gambar `object-cover`. Alt: gambar sampul di detail kursus memakai `cover_alt`; thumbnail di daftar yang bersebelahan dengan judul bertaut memakai `alt=""` (dekoratif, judul sudah terbaca).

### 6. Env & e2e
- `STORAGE_DRIVER` (`r2` | `memory`, bawaan `r2`) di env schema + tes (ditolak bila `VERCEL` terisi; pesan tanpa nilai). `.env.example` komentar satu baris.
- `E2E_SERVER_ENV`: `STORAGE_DRIVER=memory`.
- Spec baru `e2e/cms-media.spec.ts`: unggah 2 gambar (fixture PNG/JPEG kecil di `e2e/fixtures/`) + 1 file ditolak (SVG atau > 4 MB dibuat di tes) → grid; ubah alt; pasang sampul di builder → syarat 7/7 terpenuhi bagian sampul → kirim/terbitkan alur yang ada tetap jalan; sampul tampil di `/kursus` dan `/kursus/{slug}`; hapus aset terpakai → 24b ditolak; lepas sampul → hapus berhasil; EDITOR tidak melihat tombol hapus aset milik ADMIN; `/media/{id}` id acak → 404. Lebar 360/768/1280 + area sentuh ≥ 44 lewat helper yang ada. Spec lama yang memeriksa syarat "n / 6" diperbarui ke 7 (sebut di PR).

## Bukan lingkup tugas ini
- Gambar di isi materi/deskripsi (S1-07b), tombol "Gambar" toolbar editor, node gambar di `content-doc`.
- Video (unggah, tab Video selain hitungan 0), CORS bucket, presigned PUT dari browser (S1-05).
- "Ganti file", hapus banyak, kompresi/WEBP, pembersihan objek yatim, penghapusan kolom `thumbnail_url`/`media_assets.url`, aturan ESLint batas impor `storage-core` (putaran 2).
- Menyunting sampul kursus yang sudah terbit.
- **Tidak diubah:** `src/lib/storage-core.ts` (kecuali disetujui di rencana dengan alasan), `.github/**`, `audit-exceptions.json`. **Jangan menjalankan `next upgrade`**; tolak tawaran upgrade Next (putaran 2).

Pekerjaan di luar lingkup → **berhenti dan tanyakan.**

## Berkas yang boleh dibuat/diubah
- `src/db/schema/course.ts` (+ `index.ts` relasi), `src/db/migrations/0003_*.sql` + `meta`
- `src/modules/media/**` (baru), `src/modules/course/**` (sampul, checklist, DTO)
- `src/config/env.server.ts` + tes, `.env.example` (satu baris), `next.config.ts` + `src/config/security-headers.test.ts` (`img-src` saja)
- `src/lib/storage.ts` (pemilihan driver + implementasi memori, atau berkas baru `src/lib/storage-memory.ts`) + tes
- `src/app/media/[id]/route.ts`, `src/app/api/cms/media/**`, `src/app/api/cms/courses/[id]/cover/**`, `src/app/(cms)/cms/media/**`
- `src/components/cms/**` (media library, dialog, pemilih, blok SAMPUL), `src/components/learn/{learn-dashboard,my-courses}.tsx`, `src/components/public/{course-catalog,course-enroll-cta}.tsx`, halaman publik/peserta yang meneruskan `cover` + tesnya
- `src/lib/rbac.ts` (hanya bila `/media` perlu dikecualikan; `/cms/media` sudah EDITOR+)
- `e2e/cms-media.spec.ts`, `e2e/fixtures/**` (gambar kecil), `e2e/env.ts`, spec lama yang memeriksa jumlah syarat
- `docs/development-lokal.md` (subbagian singkat media + `STORAGE_DRIVER`)

## Rencana agent (ditinjau di Claude chat sebelum disetujui)
Rencana memuat:
- hash basis, baseline Vitest dan jumlah tes e2e **yang diukur sendiri**, gate audit (harapan 1 excused / 0 blocking sampai 20 Des);
- SQL `0003` hasil `db:generate`;
- tanda tangan ekspor `media/service.ts`, `image-sniff.ts`, perubahan `course/service.ts`, bentuk DTO `cover`;
- implementasi `STORAGE_DRIVER=memory` dan penjaganya;
- urutan langkah unggah dan hapus (keputusan 2 & 10), termasuk apa yang terjadi bila tiap langkah gagal;
- daftar tes lama yang berubah (harapan: checklist, beberapa tes komponen sampul, `security-headers`, e2e "n / 6");
- urutan commit;
- **tabel mutasi dengan prediksi per baris.**

## Selesai jika
- [ ] Migrasi `0003` lokal dan e2e sukses; `git diff --stat main -- src/db/migrations` hanya `0003` + `meta`.
- [ ] Unggah: JPEG/PNG/WEBP ≤ 4 MB dengan alt → aset tampil; SVG, GIF, teks berekstensi `.png`, > 4 MB, alt kosong → ditolak dengan pesan per file; objek R2 tidak dibuat untuk file yang ditolak.
- [ ] `/media/{id}`: 302 + `Cache-Control` sesuai (r2), 200 byte langsung (memory), 404 untuk id acak/non-UUID/aset video.
- [ ] Hapus: aset terpakai → 409 dengan daftar tempat; tidak terpakai → baris + objek hilang, audit tercatat; EDITOR → 403 untuk aset orang lain.
- [ ] Sampul: pasang/ganti/lepas saat DRAFT; bukan DRAFT → 409; syarat 7 dengan sampul; tampil di 4 tempat peserta; `null` → placeholder lama.
- [ ] CSP `img-src` memuat `https://*.r2.cloudflarestorage.com`; tidak ada perubahan direktif lain.
- [ ] `STORAGE_DRIVER=memory` dengan `VERCEL=1` → env gagal saat startup.
- [ ] **Uji mutasi** (commit lokal dulu, `git status` bersih, kembalikan dengan `git restore`; jalankan dengan `-t`). Laporkan nama tes merah + pesannya:
  1. `sniffImage` menerima file berawalan `<svg`.
  2. Batas 4 MB dihapus di service.
  3. Pengecekan pemakaian di `deleteAsset` dihapus (andalkan FK saja) → tes service yang mengharapkan 409 merah (FK memberi galat lain).
  4. Pengecekan pemilik di policy hapus dihapus (EDITOR menghapus aset ADMIN).
  5. `setCourseCover` menerima kursus bukan DRAFT.
  6. `hasCover` mengabaikan `cover_alt` kosong.
  7. `/media/{id}` melayani aset `VIDEO`.
  8. Penjaga `STORAGE_DRIVER=memory` + `VERCEL` dihapus.
  9. Escape `ILIKE` dihapus (pencarian `%` mencocokkan semua).
  10. Audit `media.delete` tidak ditulis.

## Sebelum membuka PR
- Gate audit di awal sesi dan sebelum PR. `npm run check` (5 baris terakhir), `npm run build` (tanpa `R2_*`), `npm run e2e` lokal penuh.
- **Migrasi binzi-dev SEBELUM merge** dilakukan pemilik (lihat "Verifikasi oleh kamu"). Migrasi aditif: kode `main` yang berjalan tidak membaca kolom baru.
- Screenshot (13+): 24a 1280 (berisi + kosong), panel detail dengan "Dipakai di", 24t 768 + lembar bawah, 360 grid + detail, 24b dua keadaan, 24c dengan satu file selesai + satu ditolak, blok SAMPUL kosong/terisi, pemilih sampul, katalog + detail dengan sampul, dasbor dengan sampul.
- Staging per nama berkas. Tidak ada rahasia, URL bertanda tangan, atau kunci objek di screenshot/log yang ditempel.
- "Keputusan & asumsi" di PR memuat keputusan 1–15 dan yang diambil tanpa bertanya.

## Verifikasi oleh kamu (sebelum merge)
- [ ] CI `ci` + `e2e` hijau.
- [ ] **Lokal dengan R2 sungguhan** (`STORAGE_DRIVER` tidak diset → `r2`, `.env.local` berisi `R2_*` dev): `git switch s1/s1-06-media-sampul && git pull --ff-only && npm ci && npm run dev:db && npm run db:migrate && npm run dev` → masuk sebagai EDITOR/ADMIN → unggah 2 gambar → pasang sampul di kursus draf → buka `/kursus` di jendela penyamaran (sampul tampil) → di DevTools Network, `/media/{id}` = 302 ke `…r2.cloudflarestorage.com` → buka URL R2 **tanpa** query di jendela lain → ditolak (V-07).
- [ ] **binzi-dev — migrasi `0003` SEBELUM merge** (Preview dan Production memakai binzi-dev): dari branch PR yang sudah final, `npm run db:migrate:binzi-dev`. Jangan mengubah berkas migrasi setelah langkah ini.
- [ ] **Vercel env** (sebelum fitur dipakai di Production): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (Sensitive), `R2_BUCKET=binzi-media-dev` untuk Production + Preview; **jangan** set `STORAGE_DRIVER`. Redeploy.

## Catatan jadwal
- ±3 hari (Rab 2 – Jum 4 Des), review + perbaikan Sab 5 Des. Urutan commit: (1) skema + migrasi + tes FK; (2) `image-sniff` + tes; (3) modul media + storage memory + env; (4) route + `/media/{id}` + CSP; (5) sampul di course + checklist; (6) layar 24a/24b/24c/24t/360; (7) blok SAMPUL + pemilih; (8) tampilan peserta; (9) e2e. Commit + push di antara bagian.
- **Bila terlambat**, yang dipotong lebih dulu (urut): "Salin tautan"; "Unggah baru" di dalam pemilih sampul; urutan selain "Terbaru"; "Muat 24 lagi" (tampil 48 pertama + pencarian); lembar bawah 24t (pakai dialog yang sama dengan 360); ringkasan ukuran "dari 10 GB". **Tidak dipotong:** migrasi + FK, validasi unggah (magic bytes, 4 MB, alt), `/media/{id}`, hapus terlindungi + audit, pemilih sampul + syarat 7, sampul di katalog/detail, penjaga `STORAGE_DRIVER`, e2e utama.
- Bagian yang belum merge Sab 5 Des → putaran 2 (aturan jadwal UAT).

## Catatan untuk kartu berikutnya
- **S1-07b (gambar di isi):** node gambar di `content-doc` (validator server: hanya `src` `/media/{uuid}` aset IMAGE yang ada, alt wajib, caption opsional; CRS-05 tetap menolak video/iframe), ekstensi TipTap (cek soak bila butuh `@tiptap/extension-image`), pemilih 24d mode "Sisipkan gambar" (pakai ulang komponen pemilih kartu ini), `selectMediaUsages` menambah sumber `lessons.content` + `courses.description`, aturan "dokumen kosong" untuk gambar (S1-03a).
- **S1-05 (video):** CORS bucket + presigned PUT; saat itu batas gambar bisa naik ke 5 MB lewat jalur yang sama.
- **Putaran 2:** `sharp` + WEBP, "Ganti file", hapus banyak, pembersih objek yatim, hapus kolom `thumbnail_url` & `media_assets.url`, ESLint batas impor `storage-core`, validasi `responseContentDisposition` (review A-17).
