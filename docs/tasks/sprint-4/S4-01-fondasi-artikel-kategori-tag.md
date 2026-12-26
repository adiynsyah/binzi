# S4-01 · Fondasi modul artikel: migrasi `0006`, CMS kategori & tag (23a–23d, 23t)

| | |
|---|---|
| **Pemilik** | Agent — satu sesi, satu branch, satu PR |
| **Bergantung pada** | A-07 (skema artikel), S1-06 (media library), A-15 (kerangka CMS). Semua sudah di `main` |
| **Target** | Kartu pertama Modul Artikel (rencana di [`README.md`](README.md)). Perkiraan **±1,5 hari** |
| **Branch** | `s4/s4-01-kategori-tag` |

> **Dibuat 25 Des 2026** di Claude chat terhadap `main` `80ac553` (#185). Fakta kode yang dirujuk ada di "Catatan tinjauan 25 Des" di akhir kartu.
>
> **Keputusan teknis kartu** (usulan Claude chat; agent boleh mengusulkan alternatif di rencana dengan alasan, tapi jangan menyimpang tanpa persetujuan):
>
> 1. **Satu migrasi aditif `0006` untuk seluruh modul artikel**, supaya S4-02 – S4-04 tidak perlu migrasi lagi. Dijalankan pemilik di binzi-dev **sebelum** merge (pola `0002`–`0004`), dan kode `main` lama harus tetap lolos di atas skema baru:
>    - `articles.cover_media_id uuid null` FK `media_assets` `on delete restrict` + indeks, dan `articles.cover_alt text null`. Polanya sama dengan sampul kursus (S1-06 keputusan 5). `articles.cover_url` dibiarkan dan tidak dipakai (sama seperti `courses.thumbnail_url`);
>    - `articles.sources jsonb not null default '[]'::jsonb`: daftar rujukan (5b, 20a "RUJUKAN"). Isinya divalidasi Zod di service S4-02, tidak di database;
>    - `article_categories.related_course_id uuid null` FK `courses` `on delete set null` (23a "Kursus terkait");
>    - tabel `article_redirects (from_slug text primary key, article_id uuid not null` FK `articles` `on delete cascade, created_at timestamptz not null default now())`: slug lama artikel → artikel. Ditulis oleh S4-02 saat slug artikel berubah;
>    - tabel `article_category_redirects (from_slug text primary key, category_id uuid not null` FK `article_categories` `on delete cascade, created_at …)`: slug lama kategori → kategori. Ditulis di kartu ini.
> 2. **Pengalihan 301 tanpa satu baris per artikel.** `articles.slug` sudah UNIQUE global, jadi halaman detail S4-03 cukup mencari artikel dari slug-nya. Bila kategori di URL bukan kategorinya sekarang, halaman itu mengalihkan ke alamat kanonis. Karena itu **pindah massal dan ganti slug kategori tidak menulis baris redirect artikel**. Hanya halaman kategori `/artikel/{slug-lama}` yang butuh `article_category_redirects`.
> 3. **Slug yang masih hidup menang.** Saat membuat kategori atau mengganti slug ke nilai yang ada di `article_category_redirects`, baris redirect itu dihapus dalam transaksi yang sama.
> 4. **Hanya ADMIN+** untuk semua aksi di kartu ini (matriks `rbac.ts` sudah `/cms/kategori` → ADMIN). API baru di bawah `/api/cms/article-categories/**` dan `/api/cms/tags/**` memakai `requireApiRole("ADMIN")`, dan service memakai `assertAdminRole` (pola modul lain).
> 5. **Audit log untuk setiap perubahan**: `article_category.create`, `article_category.update` (before/after, termasuk slug), `article_category.reorder`, `article_category.delete`, `article.move_category` (satu baris per artikel, before/after kategori), `tag.merge`, dan `tag.delete`.
> 6. **Urutan kategori pakai tombol ↑/↓ yang bisa dipakai keyboard, bukan seret.** Desain 23a menulis "Seret baris". Tanpa dependensi baru, seret ditunda; bar "Urutan berubah · Simpan urutan / Batalkan" dari 23a tetap dibuat. Server menerima seluruh urutan id sekaligus dan menolak bila himpunannya tidak sama persis dengan kategori yang ada (409, ada yang mengubah di tab lain).
> 7. **Tag: hanya gabung & hapus** (23d). Tag dibuat penulis di editor artikel (S4-02). Pengalihan `/artikel?tag=lama` setelah gabung **tidak** dibuat (parameter query, nilai SEO kecil). Ini menyimpang dari copy 23d. Copy keterangan 23d disesuaikan dan dicatat di PR.
> 8. **Tanpa dependensi baru, tanpa token warna baru, CSP tidak berubah.** Halaman publik artikel tidak disentuh (S4-03).

## Tujuan
Admin bisa mengelola kategori artikel dan tag sebelum ada satu artikel pun: membuat, menyunting (termasuk ganti slug yang dialihkan otomatis), mengurutkan, menghapus kategori yang kosong, memindahkan artikel antar-kategori secara massal, serta menggabung dan menghapus tag. Skema database untuk seluruh modul artikel siap dalam satu migrasi.

## Baca dulu (hanya ini)
- `CLAUDE.md`
- `docs/prd/sections/06-5-artikel-kategori.md`, `06-7-cms.md` (CMS-07), `11-model-data.md` (bagian ARTIKEL dan §11.4 no. 1–2)
- `docs/design/screens/23a.md + 23a.png`, `23b`, `23c`, `23d`, `23t` (tablet)
- `src/db/schema/article.ts`, `src/db/schema/course.ts` (pola `cover_media_id`)
- Pola modul: `src/modules/media/**` atau `src/modules/user/**` (service → policy → queries → serializer, audit log)

## Kerjakan
1. **Migrasi `0006` + skema Drizzle** sesuai keputusan no. 1. Tes integrasi: baris lama tetap utuh (`sources = []`); FK sampul menolak hapus media yang dipakai; hapus artikel ikut menghapus `article_redirects`-nya; hapus kategori ikut menghapus `article_category_redirects`-nya.
2. **Modul `article` (bagian kategori & tag)** di `src/modules/article/**`:
   - `listCategories`: per kategori jumlah artikel **terbit** dan **dalam proses** (DRAFT + IN_REVIEW), urut `order_index`. Kolom "Artikel" hanya menghitung yang terbit (catatan 23a);
   - `createCategory` / `updateCategory`: nama 1–40, slug dari `slugify` bersama (`src/lib/slug.ts`) dan boleh diubah, deskripsi ≤ 160, kursus terkait opsional (id kursus yang ada). Slug bentrok dengan kategori lain → 409. Ganti slug → insert `article_category_redirects(slug lama)` (keputusan 2–3). `order_index` baru = maks + 1;
   - `reorderCategories` (keputusan 6);
   - `deleteCategory`: ada artikel apa pun (terbit, draf, menunggu, arsip) → 409 dengan daftar judul + status untuk dialog 23b. Kosong → hapus + audit;
   - `moveArticles` (23c): kategori asal, daftar id artikel (harus milik kategori asal), kategori tujuan ≠ asal; satu transaksi; audit per artikel;
   - `listTags` (jumlah pemakaian, termasuk 0), `mergeTags` (pertahankan satu, `article_tags` dipindah dengan `on conflict do nothing`, tag lain dihapus), `deleteTag` (hanya bila pemakaian 0, selain itu 409).
   - Pasangan tag mirip di 23d: aturan sederhana. Slug satu tag adalah awalan slug tag lain sampai batas `-` (`gula` ≈ `gula-darah`). Tulis aturannya di rencana.
3. **Route API** (pola `src/app/api/cms/courses/**`: peran dulu, param UUID → 404, `readJsonBody` dengan batas kecil, Zod di service, 4xx domain tidak di-log).
4. **Halaman `/cms/kategori`** (menggantikan placeholder): dua tab "Kategori artikel · Tag" dengan jumlah, cari kategori, "+ Kategori baru", tabel 23a (nama + alamat `/artikel/{slug}`, terbit, dalam proses, aksi), panel sunting kanan 23a (desktop) / dialog atau sheet (tablet 23t, < 1024px), peringatan slug 23a, dialog 23b (kedua versinya: ditolak dengan daftar + "Pindahkan N artikel →", dan konfirmasi hapus untuk kategori kosong), dialog 23c (pilih semua, N dari M dipilih, tujuan, alamat lama → baru per artikel), tab tag 23d. **Desain 23a menampilkan tab "kursus"; jangan dibuat** (kategori hanya untuk artikel, K-14). Cukup dua tab.
5. **Tes**:
   - unit/integrasi service: semua 404/409 di atas, slug redirect ditulis dan dihapus sesuai keputusan 3, reorder menolak himpunan beda, pindah massal menolak artikel dari kategori lain, gabung tag tidak menggandakan baris `article_tags`, audit tercatat;
   - RBAC: EDITOR dan MEMBER → 403 di halaman dan semua API baru (tambahkan ke matriks `e2e/rbac.spec.ts` bila route baru wajib masuk oracle-nya);
   - e2e: admin membuat 2 kategori → ganti slug kategori pertama (peringatan tampil) → ubah urutan → hapus kategori kosong. Artikel uji di-seed lewat helper DB (belum ada editor): hapus kategori berisi → 23b → pindah massal → hapus berhasil. Tag: gabung dan hapus tag tak terpakai. Screenshot 360/768/1280; axe tanpa pelanggaran baru.

## Bukan lingkup tugas ini
- Editor artikel, daftar `/cms/artikel`, kirim & terbitkan → **S4-02**.
- Halaman publik `/artikel/**`, resolver redirect 301 → **S4-03**.
- SEO, sitemap, beranda "Artikel Terbaru" → **S4-04**.
- Ikon dan warna kategori (kolom ada di skema, tidak ada di desain 23a). Biarkan null.
- Seret untuk mengurutkan (keputusan 6). Angka di sidebar CMS ("Kategori 6").

Jika pekerjaan menuntut menyentuh hal di luar lingkup, **berhenti dan tanyakan**.

## Berkas yang boleh dibuat/diubah
- `src/db/schema/article.ts`, `src/db/migrations/0006_*` (+ `meta/`)
- `src/modules/article/**` (baru, beserta tesnya)
- `src/app/api/cms/article-categories/**`, `src/app/api/cms/tags/**` (baru)
- `src/app/(cms)/cms/kategori/**`, `src/components/cms/**` (komponen kategori & tag baru)
- `e2e/**` (spec + helper seed artikel uji)

## Selesai jika
- [ ] Migrasi `0006` aditif; kode `main` lama tetap lolos di atas skema baru (sebut cara membuktikannya, pola S5-07).
- [ ] Kategori: buat, sunting, ganti slug + redirect, urutkan, hapus (kosong) / tolak (berisi) bekerja dan tercatat di audit log.
- [ ] Pindah massal memindahkan semua artikel terpilih dalam satu transaksi; tidak ada artikel tanpa kategori di titik mana pun.
- [ ] Tag: gabung dan hapus bekerja; tag terpakai tidak bisa dihapus.
- [ ] Semua state 23a–23d ada di 360/768/1280 (23t untuk 768).
- [ ] Definisi selesai di `CLAUDE.md` terpenuhi.

## Verifikasi otomatis (agent menjalankan, hasilnya dilampirkan di PR)
- `npm run check` · `npm run build` · `npm run e2e` penuh · `node scripts/check-audit.mjs`
- Tabel mutasi (minimal): cek "ada artikel" di `deleteCategory` dihapus → tes 409 merah; redirect slug tidak ditulis → tes redirect merah; pengecekan himpunan reorder dihapus → tes 409 merah; `on conflict do nothing` di gabung tag dihapus → tes gabung merah; `requireApiRole("ADMIN")` diganti `EDITOR` → tes RBAC merah.

## Verifikasi oleh kamu (sebelum merge)
- [ ] Jalankan migrasi `0006` di binzi-dev (`npm run db:migrate:binzi-dev`) **sebelum** merge, lalu cek `select count(*) from article_redirects` = 0 dan `select count(*) from articles where sources <> '[]'::jsonb` = 0.
- [ ] Setelah deploy, di `https://binzi.id/cms/kategori` sebagai Super admin: buat kategori "[DEMO] Gizi Seimbang", ganti slug-nya sekali, lalu hapus. Data ini untuk artikel [DEMO] di S4-02; buat ulang saat dibutuhkan.

---
Akhiri sesi dengan **ringkasan PR** sesuai format di `docs/tasks/README.md`.

## Catatan tinjauan 25 Des (fakta kode di `80ac553`)
- Semua tabel artikel sudah ada sejak A-07 (`src/db/schema/article.ts`): `article_categories`, `articles` (`category_id` NOT NULL `on delete restrict`, `slug` UNIQUE global, `cover_url`, `reviewer_id`, `reviewed_at`, `view_count`, `related_course_id`, `seo_*`, `search_vector`), `tags`, `article_tags` (cascade). Belum ada satu baris kode modul `article`: `src/modules/article/` kosong.
- `/cms/kategori` dan `/cms/artikel` masih placeholder "Segera hadir" (A-15). Matriks `src/lib/rbac.ts`: `/cms/kategori` → ADMIN, `/cms/artikel` → EDITOR.
- Rujukan (5b, 20a, 20d "Minimal satu rujukan") dan "Kursus terkait" per kategori (23a) **tidak ada** di skema. Itu sebabnya ada `sources` dan `related_course_id` di migrasi `0006`.
- Sampul kursus memakai `cover_media_id` + `cover_alt` (S1-06 keputusan 5, `src/db/schema/course.ts`). Sampul artikel di skema masih `cover_url` teks.
- Tidak ada pustaka seret (`package.json`): hanya TipTap.
- Audit log: tabel `audit_logs` (`src/db/schema/system.ts`). Setiap modul punya `insertAuditLog`/pola sendiri (contoh `src/modules/course/queries.ts` `course.publish`).
- Migrasi terakhir di repo: `0004_enrollment_cycles` (S5-07). **`0005` milik S6-05** (persetujuan penelitian, kartu 26 Des), jadi kartu ini memakai `0006`. Bila S4-01 ternyata dikerjakan lebih dulu, tukar nomornya di rencana.
