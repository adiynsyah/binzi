# Database development lokal — BINZI

> Kartu C-05. Development & uji manual memakai Postgres lokal di Docker;
> binzi-dev (Supabase) sesudahnya praktis hanya dipakai Production. DB E2E
> (`binzi_e2e`, port 54329) terpisah dan dihapus-dibuat ulang tiap run —
> lihat `e2e/README.md`.

## Setup dari nol

1. `npm run dev:db` — menyalakan container `binzi-local-db` (image
   `postgres:17.6`, binding `127.0.0.1:54330`, database `binzi_local`,
   kredensial lokal `postgres`/`postgres` sebagai konstanta skrip). Idempoten:
   `docker start` bila container sudah ada; Docker tidak ada → berhenti dengan
   pesan, tidak memasang apa pun.
2. Isi `.env.local` (langkah **pemilik produk** — agent tidak pernah
   mengubahnya):

   ```
   DATABASE_URL=postgresql://postgres:postgres@localhost:54330/binzi_local
   MIGRATION_DATABASE_URL=postgresql://postgres:postgres@localhost:54330/binzi_local
   ```

3. `npm run db:migrate` — **baca baris target** di output:

   ```
   [drizzle] target: localhost:54330/binzi_local
   ```

   Baris ini dicetak `drizzle.config.ts` dari dalam proses yang
   benar-benar tersambung (setelah env dimuat), jadi itu bukti target —
   bukan catatan skrip. Bila barisnya menunjuk hal lain (mis. host pooler
   Supabase), **berhenti** dan perbaiki env; jangan lanjut ke seed.
4. `npm run db:seed` — data sistem (system_settings + kategori artikel
   dummy). Idempoten; nilai yang sudah ada tidak pernah ditimpa.
5. `npm run db:seed:demo` — data demo netral (judul, ringkasan, deskripsi,
   teks materi, dan instruksi quiz berprefiks `[DEMO]`; soal, pembahasan,
   dan opsi memakai teks dummy "Pertanyaan demo n?", "Pembahasan demo n.",
   "Opsi A"–"Opsi D" — tanpa istilah gizi/kesehatan): 1 penulis demo
   `demo.penulis@example.com` (EDITOR, tanpa baris `accounts` — tidak bisa
   login), 3 kursus (2 `DRAFT`, 1 `IN_REVIEW` berisi summary + description
   sehingga satu-satunya syarat terbit yang belum terpenuhi adalah sampul),
   tiap kursus 3 materi berurutan (pertama free preview) + quiz per materi
   dan quiz akhir; quiz kursus `IN_REVIEW` berisi 4 × 10 soal pilihan ganda
   lengkap (4 opsi, tepat 1 benar, pembahasan terisi — Q40). Idempoten —
   run kedua mencetak `baru 0` dengan total yang sama. Penjaga fail-closed
   menolak host non-lokal dan nama DB selain `binzi_local`/`binzi_e2e`
   **sebelum** koneksi pertama.

## Perintah ke binzi-dev (Production)

Setelah `.env.local` menunjuk DB lokal, `db:migrate` / `user:role` biasa
tidak lagi mengenai binzi-dev. Production tetap butuh migrasi dan pengelolaan
role di sana — pemilik produk membuat berkas `.env.binzi-dev` di root repo
(ter-ignore otomatis oleh pola `.env*`; **agent tidak membukanya**) berisi
persis dua baris:

```
DATABASE_URL=<transaction pooler binzi-dev, port 6543>
MIGRATION_DATABASE_URL=<session pooler binzi-dev, port 5432>
```

Lalu:

- `npm run db:migrate:binzi-dev` — migrasi. **Dua baris target** harus
  muncul dan sama-sama menunjuk host pooler Supabase (bukan `localhost`):

  - `[binzi-dev] MIGRATION_DATABASE_URL → target: …` — dari pembungkus;
  - `[drizzle] target: …` — dari `drizzle.config.ts`, dicetak ulang di
    output drizzle-kit dari dalam proses yang tersambung.

  Bila salah satu menunjuk `localhost`, **berhenti** — berarti env tidak
  diambil dari `.env.binzi-dev`.
- `npm run user:role:binzi-dev -- <email> <ROLE>` — set-role; argumen
  diteruskan apa adanya. Baris target pembungkus dicetak sebelum set-role
  berjalan; set-role sendiri dimuat **tanpa** `--env-file` sehingga
  `.env.local` tidak pernah ikut.

Pembungkus fail-closed — berhenti kode ≠ 0 **tanpa** menjalankan perintah
aslinya bila: berkas `.env.binzi-dev` tidak ada; kunci yang dibutuhkan tidak
ada/kosong di berkas (env proses dan `.env.local` tidak pernah menjadi
cadangan); URL tidak bisa diurai; protokol bukan postgres/postgresql; atau
host-nya lokal. Nilai dari berkas **menimpa** nilai yang sudah ada di env
proses.

## Setelah PR yang membawa migrasi

Pemilik menjalankan `npm run db:migrate:binzi-dev` sebelum fitur yang
memakainya dibuka di Production (migrasi Fase 0/S1 bersifat aditif — aman
dijalankan sebelum atau sesaat setelah deploy).

## Memasang video YouTube (demo)

Sampai kartu CMS videonya ada, video YouTube dipasang lewat CLI ke **satu
materi** (kartu S2-02):

```
npm run video:youtube -- --kursus <slug-kursus> --materi <slug-materi> --video <id-11-karakter> --durasi <detik>
```

- `--video` menerima id 11 karakter atau URL `youtube.com`/`youtu.be`
  (diurai ke id sebelum disimpan).
- Baris `[video:youtube] target: host:port/nama-db` dicetak **sebelum**
  koneksi dibuat — pastikan menunjuk DB yang dimaksud (lokal:
  `localhost:54330/binzi_local`).
- Skrip mengunci `video_provider = 'YOUTUBE'`, `video_external_id`,
  `video_status = 'READY'`, durasi, dan mengosongkan `video_key` R2 yang
  mungkin tersisa. Menulis ulang ke materi yang sama menimpa video lama.
- Tanpa baris `audit_logs` — CLI tidak punya aktor (keputusan yang sama
  dengan `user:role`, A-12).

Untuk binzi-dev (Production), pemilik menjalankan
`npm run video:youtube:binzi-dev -- --kursus … --materi … --video … --durasi …`
— pembungkusnya sama dengan `user:role:binzi-dev` (target dicetak duluan,
`.env.local` tidak pernah ikut).

## Storage R2

`R2_*` di `.env.local` bersifat opsional, tetapi harus **keempatnya atau
tidak sama sekali**. Tanpa `R2_*` aplikasi tetap jalan; hanya fitur yang
menyimpan file yang gagal dengan "Penyimpanan file belum dikonfigurasi."
(kartu A-17).

```
npm run storage:check
```

- Menguji bucket `binzi-media-dev` dalam delapan langkah: unggah dari server,
  GET tanpa tanda tangan ditolak (V-07), presigned GET, presigned GET
  kedaluwarsa ditolak, presigned PUT, PUT dengan ukuran/tipe lain ditolak,
  lalu semua objek uji dihapus. Exit 0 bila semua ✓.
- Hanya mau berjalan terhadap bucket berakhiran `-dev`; selain itu berhenti
  sebelum request pertama. Output tidak memuat rahasia atau URL bertanda
  tangan.
- `npm run storage:check -- --keep`: objek langkah 2 dibiarkan, dan URL
  **tanpa** tanda tangannya dicetak untuk cek V-07 manual (buka di jendela
  penyamaran → harus galat XML, bukan isi file). Kuncinya dicatat di
  `.storage-check-keys.json` (lokal, di-ignore).
- `npm run storage:check -- --cleanup`: menghapus objek yang dicatat `--keep`.

### Media library dan sampul kursus (S1-06)

- `/cms/media` mengunggah gambar JPG/PNG/WEBP **maks. 4 MB** lewat server
  (`POST /api/cms/media`, 20 unggahan per jam per akun). Gambar disajikan
  lewat `GET /media/{id}`: 302 ke presigned GET R2 (1 jam). Bucket tetap
  privat.
- Tanpa `R2_*`, unggah gagal dengan "Penyimpanan file belum dikonfigurasi."
  dan `/media/{id}` menjawab 503.
- `STORAGE_DRIVER` **jangan diisi** di `.env.local` (bawaan `r2`). Nilai
  `memory` hanya dipakai e2e (`E2E_SERVER_ENV`): file disimpan di memori
  proses dan hilang saat server berhenti. Env schema menolak `memory` bila
  `VERCEL` terisi, jadi nilai ini tidak bisa aktif di Preview/Production.
- Sampul kursus adalah syarat terbit ke-7 (sampul + teks alternatif). Kursus
  draf lama tanpa sampul tidak bisa dikirim sampai sampulnya dipasang dari
  blok SAMPUL di builder.

## Reset data demo lokal

`docker rm -f binzi-local-db` lalu ulangi setup dari langkah 1. Perhatian:
ini menghapus **SEMUA** data lokal — termasuk akun yang sudah kamu
daftarkan sendiri saat uji manual, bukan hanya data demo seed.
