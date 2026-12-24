# Skenario UAT internal putaran 1 — BINZI

| | |
|---|---|
| **Dipakai untuk** | Gladi (A9b) **Kam 3 Des 2026** dan UAT internal putaran 1 **Jum 11 Des 2026** |
| **Lingkungan** | Production `https://binzi.id` (sejak 24 Des; `binzi.vercel.app` dialihkan; DB binzi-dev, penyimpanan R2 `binzi-media-dev`) |
| **Dasar** | Kartu A9 (`docs/tasks/uat/A9-stabilisasi-dan-gladi-uat.md`), rencana UAT di STATUS 19 Nov, kemampuan `main` setelah A9a (#167) |
| **Pengisi hasil** | Penguji menandai ✓/✗ per langkah; temuan ditulis di tabel paling bawah |
| **Diperbarui** | 7 Des 2026 setelah A9c (#170, #172, #173, #174) dan email sungguhan (E-1): §0.1, C5a, C6a, V-02, V-11, daftar "Sudah diketahui" |

> **Aturan untuk semua penguji**
> - Pakai akun penguji yang dibagikan pemilik. **Jangan** memakai data kesehatan pribadi sungguhan di isian mana pun.
> - Kata sandi tidak ditulis di dokumen ini, chat, atau tangkapan layar.
> - Masuk dengan **email + kata sandi**. Tombol Google belum aktif di Production (diketahui, bukan temuan).
> - Konten kursus "[DEMO]" adalah teks pengganti untuk penonton internal, belum ditinjau ahli gizi. Komentar isi gizi tidak dicatat sebagai temuan aplikasi.
> - Bila muncul **"Verifikasi keamanan gagal"** di halaman masuk/daftar: tekan **Coba lagi**; bila tetap gagal, catat sebagai temuan beserta **"Kode: …"** yang tampil di bawah pesan, dan jenis koneksi (Wi-Fi/seluler).
> - Bila sesuatu tidak sesuai "Hasil yang diharapkan": berhenti di langkah itu, ambil tangkapan layar, catat di tabel temuan, lalu lanjut bila bisa.

## 0. Persiapan (pemilik, sebelum gladi)

### 0.1 Akun penguji

| Kode | Peran | Dipakai untuk |
|---|---|---|
| **SA** | Super admin | akun pemilik (sudah ada) |
| **AD** | Admin | §B |
| **AG** | Ahli gizi (EDITOR) | §A |
| **P1** | Member | alur belajar lengkap sampai lulus (§C1–C6) |
| **P2** | Member | laporan gangguan + kerjakan ulang (§C7) |
| **P3** | Member | dinonaktifkan sementara + batas masuk (§B4, §D) |

Cara membuat: `/daftar` → buka email verifikasi dari **BINZI `<no-reply@mail.binzi.id>`** (cek juga folder Promosi/Spam) → klik tautannya. Cadangan bila email tidak datang dalam 5 menit: **Vercel → binzi → Logs**, cari pengiriman ke alamat itu. Lalu masuk sebagai **SA** → `/cms/pengguna` → cari email → ubah peran AD dan AG. P1–P3 tetap Member.

- [ ] Enam akun ada dan email terverifikasi
- [ ] AD = Admin, AG = Ahli gizi di `/cms/pengguna`
- [ ] Untuk UAT 11 Des: **P1–P3 akun baru** (bukan akun gladi), mis. alias `+uat11-p1`. Email selamat datang P1 dicek sekali: poin 03 "Materi ditinjau ahli gizi; …", tanpa kalimat pengingat belajar

### 0.2 Kursus "[DEMO]" (diketik AG, disetujui AD)
- [ ] Judul diawali "[DEMO]", ringkasan, deskripsi lengkap
- [ ] **Sampul + teks alternatif** (gambar netral/berlisensi dari `/cms/media`)
- [ ] 2 materi teks; masing-masing quiz materi 10 soal + pembahasan
- [ ] Final Quiz 10 soal, 20 menit, batas lulus 70
- [ ] Video *unlisted* tiap materi: `npm run video:youtube:binzi-dev -- --kursus <slug> --materi <slug> --video <id|url> --durasi <detik asli>`
- [ ] Dikirim AG → disetujui & diterbitkan AD → tampil di `/kursus`

> Untuk gladi, AG boleh membuat kursus "[DEMO]" sekaligus menjalankan §A (§A **adalah** langkah membuatnya). Untuk UAT 11 Des, kursus "[DEMO]" sudah terbit sebelum penguji mulai, dan §A dijalankan dengan kursus kedua "[UJI] …" yang **tidak** diterbitkan.

### 0.3 Pengaturan
- [ ] Tabel `system_settings` binzi-dev (lewat Supabase; halaman `/cms/pengaturan` masih "Segera hadir"): bobot 60/40 dan ambang yang dipakai sesuai STATUS 19 Nov

---

## A. Ahli gizi (AG) — membuat kursus

Lebar: laptop 1280 (sekali di tablet 768 untuk A1–A3).

| # | Langkah | Hasil yang diharapkan | ✓/✗ |
|---|---|---|---|
| A1 | Masuk sebagai AG → buka `/cms` | Halaman Ringkasan CMS; menu memuat Kursus, Quiz, Media, Menunggu persetujuan, Perlu revisi; **tidak** ada "Pengguna & peran" | |
| A2 | Kursus → **+ Kursus baru** → isi judul, level, ringkasan → **Buat & lanjut isi materi** | Masuk builder kursus berstatus **Draf**; syarat sebelum dikirim menampilkan **n / 7** | |
| A3 | Builder → **+ Tulis deskripsi lengkap** → tulis 2 paragraf + daftar berpoin → Simpan → kembali | Syarat "Deskripsi lengkap" tercentang | |
| A4 | **+ Tambah materi** → judul → tulis isi teks (judul H2, tebal, daftar, satu tabel kecil) → Simpan | Materi tampil di daftar materi builder | |
| A5 | Di editor materi coba **tempel** konten dengan video/iframe (salin dari halaman YouTube) | Bagian video/iframe **ditolak** dengan penjelasan; teks biasa tetap tertempel | |
| A6 | **Isi quiz →** → **+ Tambah soal** ×10 (pilihan ganda, kunci, pembahasan) | Daftar soal 10; status quiz lengkap | |
| A7 | Builder → **Sunting Final Quiz** → 10 soal | Syarat "Final Quiz ≥ 10 soal" tercentang | |
| A8 | `/cms/media` → **Unggah** → pilih 1 JPG/PNG ≤ 4 MB → isi teks alternatif → Unggah | Status "SELESAI"; kartu gambar tampil di library dengan "TIDAK DIPAKAI" | |
| A9 | Unggah 1 file **> 4 MB** atau PDF | Ditolak per file dengan penjelasan; tidak muncul di library | |
| A10 | Builder → SAMPUL → **+ Pilih dari media** → pilih gambar A8 → ubah alt bila perlu → **Pasang sampul** | Sampul + alt tampil; syarat "Sampul + teks alternatif" tercentang; fokus pindah ke tombol "Ganti" | |
| A11 | Pastikan **7 / 7** → **Kirim untuk persetujuan** → konfirmasi | Status berubah "Menunggu persetujuan"; isian tidak bisa disunting lagi | |
| A12 | Buka `/cms/pengguna` lewat alamat langsung | **Akses ditolak** (bukan halaman kosong) | |

## B. Admin (AD) — menerbitkan dan mengelola

Lebar: laptop 1280 (B1 dan B4 sekali di 768).

| # | Langkah | Hasil yang diharapkan | ✓/✗ |
|---|---|---|---|
| B1 | Masuk sebagai AD → **Persetujuan** | Kursus dari A11 ada di antrean | |
| B2 | Buka kursus → **Setujui & terbitkan** → konfirmasi | Status "Terbit"; kursus tampil di `/kursus` (buka di jendela penyamaran) **dengan sampul** | |
| B3 | `/cms/media` → pilih gambar sampul → **Hapus…** | Ditolak: "masih dipakai di 1 tempat" + nama kursusnya; gambar tetap ada | |
| B4 | `/cms/pengguna` → cari P3 → buka → **Nonaktifkan** (isi alasan) | Status P3 "Nonaktif"; riwayat admin mencatat tindakan + alasan | |
| B5 | (Penguji P3, perangkat lain) masuk sebagai P3 | Ditolak dengan pesan **akun dinonaktifkan** (bukan "kata sandi salah") | |
| B6 | AD → P3 → **Aktifkan kembali**; P3 masuk lagi | P3 berhasil masuk | |
| B7 | AD → buka detail AG → coba ubah peran | Tidak bisa: label "Hanya Super admin" | |
| B8 | (SA) ubah peran P3 → Ahli gizi → kembalikan ke Member | Keduanya berhasil; sesi P3 berakhir (P3 harus masuk lagi) | |
| B9 | Setelah P2 mengirim laporan (§C7.3): **Reset attempt** → tab Menunggu → buka laporan P2 | Laporan tampil dengan catatan sistem attempt (waktu mulai, jawaban tersimpan, nilai) | |
| B10 | Pilih **Setujui reset** → tulis alasan untuk user → **Setujui & reset attempt** | Status "Disetujui"; fokus ke judul halaman; tercatat di riwayat admin P2 | |

## C. Peserta — belajar

Lebar: **P1 di HP sungguhan** (iPhone/Android), P2 di laptop, sekali ulang C1–C3 di 768.

| # | Langkah | Hasil yang diharapkan | ✓/✗ |
|---|---|---|---|
| C1 | (Belum masuk) buka `/kursus` → kartu "[DEMO]" → **Lihat kursus** | Detail kursus: sampul (≥ 1024), isi kursus (daftar materi), deskripsi, tombol daftar | |
| C2 | **Sudah punya akun? Masuk** → masuk sebagai P1 → kembali ke detail "[DEMO]" → **Mulai belajar** | Kursus terdaftar (muncul di Kursus Saya); materi 1 terbuka | |
| C3 | Buka materi 1 → putar video ±30 detik → tutup tab → buka lagi | Video melanjutkan dari posisi terakhir (± beberapa detik); teks materi tampil rapi | |
| C4 | Coba buka **materi 2** sebelum quiz materi 1 dikerjakan (lewat daftar materi atau alamat langsung) | Materi 2 **terkunci**; isinya tidak tampil | |
| C5 | Materi 1 → **Kerjakan quiz** → baca aturan → **Mulai quiz** → jawab 10 soal (pakai navigator soal) → kumpulkan | Hasil: nilai, benar/salah, **pembahasan lengkap**; materi 2 terbuka | |
| C5a | (P1, saat quiz materi 1 C5 masih berjalan, sebelum kumpul) buka halaman kursus "[DEMO]" di tab lain | Materi 1: **"Quiz sedang berjalan · waktu terus dihitung"** + tombol **Lanjutkan quiz** → kembali ke quiz yang sama, sisa waktu tetap berjalan | |
| C5b | Coba kerjakan quiz materi 1 lagi | Tidak bisa (satu kesempatan); hanya hasil & pembahasan | |
| C6 | Materi 2 + quiz materi 2 → **Final Quiz** → **Saya siap, mulai Final Quiz** → jawab → kumpulkan | Hasil Final + **Nilai Akhir** (60% rata-rata quiz materi + 40% Final); status kursus Lulus bila Final ≥ 70 | |
| C6a | (P1, saat Final Quiz C6 masih berjalan) buka **Nilai Saya** di tab lain | Final Quiz berstatus **"berjalan"** ("Final Quiz sedang berjalan."); kembali ke Final dan lanjutkan | |
| C6b | Buka **Nilai Saya** (`/belajar/nilai`) dan **Kursus Saya** | Angka sama dengan hasil C5/C6; status kursus sesuai | |
| C6c | **Profil** → ubah nama → Simpan; **Ubah password** (lalu kembalikan); **Keluar dari semua perangkat** | Nama baru tampil di header; password baru berlaku; perangkat lain ikut keluar | |
| C7.1 | (P2) masuk → daftar kursus "[DEMO]" → materi 1 → mulai quiz materi 1 → jawab 3 soal → **kumpulkan** | Hasil quiz dengan nilai rendah | |
| C7.2 | Di hasil quiz → "Ada kendala teknis?" → **Laporkan gangguan** | Form laporan: data attempt terkirim otomatis, pilihan "Apa yang terjadi?" | |
| C7.3 | Pilih alasan → tulis ≥ 20 karakter → **Kirim laporan** | Status "Menunggu ditinjau", "Biasanya selesai dalam 24 jam."; fokus ke judul halaman | |
| C7.4 | (Setelah B10) buka lagi halaman quiz materi 1 / laporan | "Kesempatan Anda dikembalikan" + **Kerjakan ulang quiz materi 1** (hijau) | |
| C7.5 | Kerjakan ulang sampai kumpul | Nilai baru menggantikan nilai lama di Nilai Saya | |

## D. Keamanan manual (pemilik + Claude chat)

| # | Cek | Cara | Harapan | ✓/✗ |
|---|---|---|---|---|
| V-02 | Timer di server | **Paling akhir**, dengan akun peserta terpisah (bukan P1): mulai quiz materi → majukan jam HP 1 jam → kembali ke quiz. Selesai: jam HP kembali ke **Atur Otomatis** | Quiz **tidak** terkumpul otomatis; bisa sempat tampil "Memeriksa sisa waktu ke server…" lalu sisa waktu tetap mengikuti server | |
| V-04 | RBAC | P3 (Member) buka `/cms` dan `/api/cms/media` | Halaman "Akses ditolak"; API JSON 403 | |
| V-07 | Bucket privat | ✓ 1 Des (Preview + `storage:check`) | — | ✓ |
| V-09 | Rahasia di commit | Pindai commit sejak 24 Okt dengan pola spesifik STATUS H-11 | Nihil | |
| V-11 | Turnstile gagal | Chrome laptop: `/masuk` → DevTools → Network → Request blocking `challenges.cloudflare.com` → muat ulang → ketik email → matikan blocking → **Coba lagi** | Pesan "Verifikasi keamanan gagal…" + **Coba lagi**; setelah Coba lagi widget muncul dan email yang diketik tetap ada | |
| V-10 | Batas masuk | P3: 5× kata sandi salah → percobaan ke-6 dengan kata sandi benar | Diblokir ±15 menit dengan pesan batas; setelahnya bisa masuk | |

Tes otomatis V-01, V-03, V-04 (semua API CMS), V-05, V-06, V-08 sudah ada di CI (A9a, PR #167).

## E. Perangkat & lebar (ringkas)

| Alur | HP sungguhan | 360 DevTools | 768 | 1280 |
|---|---|---|---|---|
| Peserta C1–C7 | P1 penuh | C1–C3 | C1–C3 | P2 penuh |
| CMS A, B | — | — (staf memakai laptop) | A1–A3, B1, B4 | penuh |

---

## Tabel temuan

**Label:** **blocker** = alur tidak bisa diselesaikan, data salah/hilang, atau celah keamanan · **mayor** = alur selesai tetapi membingungkan/berisiko salah klik, atau gagal di salah satu lebar · **minor** = kosmetik/copy.

| ID | Langkah | Akun | Perangkat/lebar | Yang terjadi | Yang diharapkan | Label | Bukti (nama file) |
|---|---|---|---|---|---|---|---|
| T-01 | | | | | | | |
| T-02 | | | | | | | |
| T-03 | | | | | | | |

**Sudah diketahui, tidak perlu dicatat:** login Google; header member di lebar 640–660 px; tabel `/cms/kursus` di 360 bergulir di dalam kotak; target sentuh kecil di breadcrumb CMS, toolbar editor, "Lihat pembahasan" (1280), strip filter media (360); waktu "0m 00d" bila quiz dikumpulkan sangat cepat; tidak ada fitur hapus kursus; tidak ada pratinjau materi tanpa akun (sengaja, keputusan 2 Des); durasi video "[DEMO]" tidak sama dengan "3–5 menit" di beranda (konten DEMO); batas masuk (V-10) bisa memberi ±10 percobaan bila perangkat berganti IPv4/IPv6 (dual-stack, diketahui 2 Des).

## Setelah gladi
- Blocker → kartu A9c (Claude chat), merge paling lambat **Min 6 Des**.
- Untuk UAT 11 Des pakai **akun peserta baru** (P1–P3 hasil gladi sudah punya attempt dan laporan). Kursus "[DEMO]" tetap.
- Kursus "[UJI B1] Sampul kursus" (draf) boleh dibiarkan; tidak tampil ke publik.
