# Teks halaman Tentang & legal

Teks final empat halaman publik. Kode di `src/app/(public)/{tentang,syarat-ketentuan,kebijakan-privasi,disclaimer}` **menyalin teks ini apa adanya**. Kalau teks perlu diubah, ubah di sini dan di halaman dalam PR yang sama.

| Berkas | Halaman | Desain |
|---|---|---|
| [`tentang.md`](tentang.md) | `/tentang` | 4a, 4b (360), 4t (768) |
| [`syarat-ketentuan.md`](syarat-ketentuan.md) | `/syarat-ketentuan` | 12d, 12f (360), 12t (768) |
| [`kebijakan-privasi.md`](kebijakan-privasi.md) | `/kebijakan-privasi` | 12c, 12f (360), 12t (768) |
| [`disclaimer.md`](disclaimer.md) | `/disclaimer` | 12e, 12f (360), 12t (768) |

- **Asal:** draf Claude chat di Claude Docs "Draf konten halaman Tentang & legal BINZI" (24–26 Des 2026), setelah keputusan pemilik 25–26 Des (STATUS 26 Des). Setelah berkas ini masuk `main`, **berkas inilah sumbernya**, bukan dokumen draf itu.
- **Tanggal berlaku** ketiga halaman legal berasal dari satu konstanta di kode (`src/config/legal.ts`). Nilai sementaranya 4 Januari 2027. Pada hari halaman tayang, nilai itu diganti dengan tanggal tayang yang sebenarnya.
- `<!-- … -->` adalah catatan untuk pengelola dan **tidak ditampilkan** di halaman.
- **Belum dilakukan:** tinjauan ahli gizi atas daftar kondisi di Disclaimer bagian 3, dan pembacaan oleh orang yang paham hukum. Keduanya boleh menyusul setelah PR S6-05 dibuat. Bila ada perubahan teks, cukup ubah berkas di sini dan halamannya.
