# Sprint 4 · Modul Artikel — rencana kartu

> **Dibuat 25 Des 2026** di Claude chat terhadap `main` `80ac553` (#185). Urutan pemilik 24 Des: B3 ulangi kursus ✓ → S6-05 Tentang + legal → **Modul Artikel**. PRD §6.5 (ART-01…11), CMS-07, desain t5 (5a–5j, 5t), t19 (19c, 19e), t20 (20a–20e), t23 (23a–23d, 23t). Perkiraan total **±7 hari agent**.

Seperti Sprint 1, kartu ditulis **satu per satu menjelang sesinya**, terhadap `main` terbaru. Baru S4-01 yang ditulis lengkap. Daftar di bawah adalah lingkup yang disepakati, bukan kartu.

| Kartu | Isi | Perkiraan | Migrasi |
|---|---|---|---|
| [S4-01](S4-01-fondasi-artikel-kategori-tag.md) | Migrasi `0005` untuk seluruh modul; CMS kategori & tag (23a–23d, 23t): buat, sunting, ganti slug + redirect, urutkan, hapus/tolak, pindah massal, gabung & hapus tag | ±1,5 hari | `0005` |
| S4-02 | CMS artikel: daftar `/cms/artikel` (19c, 19e), editor `/cms/artikel/{id}` (20a, 20c, 20e) di atas editor TipTap S1-03b, panel penerbitan (kategori, slug + redirect, sampul lewat pemilih media S1-06, rujukan, tag, meta SEO), waktu baca otomatis, pratinjau (CMS-11), kirim untuk persetujuan (20d) → antrean `/cms/konten` → terbitkan ADMIN+ (pola S1-08), arsipkan; penggunaan media sampul artikel di media library | ±2,5 hari | — |
| S4-03 | Halaman publik tanpa login: `/artikel` (5a, 5c), `/artikel/{kategori}` dengan tiga ambang isi (5e–5j), detail `/artikel/{kategori}/{slug}` (5b, 5d), tablet 5t; daftar isi dari H2, rujukan sebelum blok peninjau, badge "Ditinjau oleh …" (ART-08), kursus terkait kategori, tag, berbagi WhatsApp/X/Facebook/salin tautan tanpa SDK (ART-09), terbaru/populer + paginasi 9 (ART-05), pengalihan 301 slug lama dan kategori salah, 404 14a, memuat/gagal 28d, filter kosong 28e | ±2 hari | — |
| S4-04 | SEO teknis: meta title/description, canonical, Open Graph, JSON-LD `Article` (ART-07); `sitemap.xml` + `robots.txt` (artikel, kategori, kursus, halaman statis); bagian "Artikel Terbaru" di beranda (1a) | ±1 hari | — |

## Keputusan yang sudah diambil di kartu (bisa ditinjau ulang pemilik)
1. **Satu migrasi untuk seluruh modul** (S4-01). Kartu berikutnya tanpa migrasi.
2. **ART-06 mengikuti desain**: bukan "Artikel Terkait" per artikel, melainkan "Kembali ke kategori" + **kursus terkait per kategori** (23a, 5b). Alasan desainer: dengan sedikit artikel per kategori, daftar "terkait" tidak punya isi yang jujur. Kolom `articles.related_course_id` dibiarkan tak terpakai.
3. **Peninjau = ahli gizi yang mengirim**, pola kursus S1-08 (`reviewer_id` = pengirim, `reviewed_at` = waktu kirim). PRD §11.4: `reviewer_id` wajib saat terbit.
4. **Pengalihan 301 tanpa satu baris per artikel**: slug artikel unik global, jadi kategori yang salah di URL dialihkan dari data artikel itu sendiri. Tabel redirect hanya untuk slug lama artikel dan slug lama kategori.
5. **Tag bebas dibuat penulis di editor**; admin hanya menggabung dan menghapus (23d).
6. Tanpa dependensi baru di keempat kartu, kecuali bila pemilik menyetujui di rencana.

## Keputusan pemilik yang dibutuhkan sebelum S4-02 / S4-03
1. **Gambar di isi artikel.** Tombol "Gambar" di editor (20a, pemilih 24d) adalah kartu S1-07b yang belum dibangun. Usul: S4-02 **tanpa** gambar di isi (sampul saja); S1-07b menyusul dan langsung berlaku untuk artikel dan materi.
2. **Penanda rujukan di dalam teks** (angka kecil "…18 mg per hari¹" di 20a). Usul: **ditunda**. Rujukan tampil sebagai daftar di akhir artikel (5b), cukup untuk syarat "minimal satu rujukan".
3. **Hitungan "populer"** (ART-05). Usul: `view_count` bertambah satu setiap halaman detail dibuka (bot dikecualikan lewat user-agent), tanpa penyaringan pengunjung berulang. Ini cukup untuk urutan kasar di MVP. Alternatif: tunda tombol "Populer" sampai ada data kunjungan.
4. **Isi artikel untuk UAT.** Konten asli menunggu ahli gizi (K-04). Usul: 1–2 artikel "[DEMO]" di satu kategori "[DEMO]", seperti kursus [DEMO], diketik lewat CMS setelah S4-02.
5. **Daftar kategori final** (K-04). Desain memakai enam contoh (Gizi Ibu & Anak, Label & Kemasan, Menu & Resep, Gizi Kerja & Kantor, Mitos Gizi, Penyakit & Pola Makan). Kategori dibuat lewat CMS setelah S4-01; nama dan slug sebaiknya final sebelum artikel asli terbit, supaya tidak menumpuk redirect.

## Hubungan dengan kartu lain
- **S6-05 (Tentang + legal)** boleh dikerjakan sebelum, di sela, atau sesudah S4. Tidak ada berkas yang sama.
- **S6-06 pencarian** memakai `articles.search_vector`. Pengisian kolom itu ditulis di kartu S6-06, bukan S4.
- **C-13 / C-14** (Sel 29 Des) dikerjakan di antara kartu S4, bukan di tengah sesi.
