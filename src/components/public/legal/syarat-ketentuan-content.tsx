// /syarat-ketentuan copy — VERBATIM from docs/content/legal/syarat-ketentuan.md
// (card S6-05). Change the text there and here in the same PR; `<!-- -->`
// notes in the .md are not rendered.
import type { LegalSection } from "./legal-page";
import { B, List, MailLink, P, TextLink } from "./legal-text";

export const SYARAT_KETENTUAN_LEAD =
  "Aturan main memakai BINZI: satu akun per orang, materi untuk dipelajari dan tidak disebarkan ulang, dan nilai quiz yang dijaga kejujurannya.";

export const SYARAT_KETENTUAN_SECTIONS: readonly LegalSection[] = [
  {
    id: "menyetujui",
    title: "Menyetujui syarat ini",
    body: (
      <P>
        Dengan membuat akun atau menggunakan BINZI, Anda menyetujui syarat di
        halaman ini beserta{" "}
        <TextLink href="/kebijakan-privasi">Kebijakan Privasi</TextLink> dan{" "}
        <TextLink href="/disclaimer">Disclaimer medis</TextLink>. BINZI dikelola
        oleh <B>Pundra Dara Avindharin</B> (&quot;kami&quot;).
      </P>
    ),
  },
  {
    id: "akun",
    title: "Akun",
    body: (
      <List>
        <li>
          Satu orang satu akun, dengan data yang benar. Anda bertanggung jawab
          menjaga kerahasiaan kata sandi.
        </li>
        <li>
          <B>
            Pengguna di bawah 18 tahun harus mendaftar atas persetujuan dan
            sepengetahuan orang tua atau wali.
          </B>
        </li>
        <li>Akun tidak boleh dipinjamkan, dijual, atau dipakai bersama.</li>
      </List>
    ),
  },
  {
    id: "konten",
    title: "Konten dan hak cipta",
    body: (
      <P>
        Seluruh video, teks materi, gambar, dan soal quiz adalah milik BINZI dan
        penulisnya. Anda boleh mempelajarinya untuk keperluan pribadi. Anda tidak
        boleh mengunduh, mengunggah ulang, menjual, atau menyebarkannya tanpa
        izin tertulis dari kami.
      </P>
    ),
  },
  {
    id: "quiz",
    title: "Aturan quiz dan nilai",
    body: (
      <List>
        <li>Setiap quiz hanya punya satu kesempatan, dan nilainya tercatat sekali.</li>
        <li>
          Kursus yang sudah selesai boleh diulang dari awal. Mengulang membuka
          satu kesempatan baru untuk setiap quiz; nilai siklus sebelumnya tetap
          tercatat sebagai riwayat.
        </li>
        <li>
          Upaya memanipulasi nilai — memakai skrip otomatis, berbagi kunci
          jawaban, atau mengakali pengiriman jawaban — dapat berujung pada
          penghapusan nilai dan penonaktifan akun.
        </li>
        <li>
          Jika terjadi gangguan teknis saat mengerjakan quiz, laporkan lewat
          tautan &quot;Laporkan gangguan&quot; di layar hasil quiz. Setiap reset
          oleh admin dicatat beserta alasannya.
        </li>
      </List>
    ),
  },
  {
    id: "ketersediaan",
    title: "Ketersediaan layanan",
    body: (
      <P>
        Seluruh kursus gratis. Karena gratis, kami tidak menjanjikan layanan
        tersedia tanpa henti. Layanan dapat berhenti sementara untuk
        pemeliharaan, dan materi dapat diperbarui, dipindahkan, atau ditarik
        sewaktu-waktu.
      </P>
    ),
  },
  {
    id: "penangguhan",
    title: "Penangguhan dan penghapusan akun",
    body: (
      <P>
        Kami dapat menonaktifkan akun yang melanggar syarat ini. Anda dapat
        meminta akun Anda dihapus kapan saja dengan menulis ke{" "}
        <B>
          <MailLink />
        </B>{" "}
        dari alamat email akun Anda. Progress dan nilai ikut terhapus dan tidak
        dapat dipulihkan.
      </P>
    ),
  },
  {
    id: "batas-tanggung-jawab",
    title: "Batas tanggung jawab",
    body: (
      <P>
        BINZI menyediakan edukasi gizi umum. Kami tidak bertanggung jawab atas
        keputusan kesehatan yang diambil semata-mata berdasarkan materi di sini.
        Baca <TextLink href="/disclaimer">Disclaimer medis</TextLink> sebelum
        menerapkan anjuran apa pun.
      </P>
    ),
  },
  {
    id: "perubahan",
    title: "Perubahan syarat",
    body: (
      <P>
        Jika syarat ini berubah secara material, kami memberi tahu lewat email
        dan mencantumkan tanggal berlaku yang baru di bagian atas halaman.
      </P>
    ),
  },
  {
    id: "hukum",
    title: "Hukum yang berlaku",
    body: (
      <P>
        Syarat ini tunduk pada hukum Republik Indonesia. Sengketa diupayakan
        selesai secara musyawarah sebelum ditempuh jalur hukum.
      </P>
    ),
  },
  {
    id: "kontak",
    title: "Kontak",
    body: (
      <P>
        Pertanyaan tentang syarat ini:{" "}
        <B>
          <MailLink />
        </B>
        .
      </P>
    ),
  },
];
