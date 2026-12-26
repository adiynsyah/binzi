// /kebijakan-privasi copy — VERBATIM from
// docs/content/legal/kebijakan-privasi.md (card S6-05). Change the text
// there and here in the same PR; `<!-- -->` notes in the .md are not
// rendered. The §7 provider table renders as a table from 640 and as
// stacked cards below (no horizontal scroll at 360).
import type { LegalSection } from "./legal-page";
import { B, List, MailLink, P } from "./legal-text";

export const KEBIJAKAN_PRIVASI_LEAD =
  "Kami hanya mengumpulkan data yang diperlukan agar Anda bisa belajar dan progress Anda tersimpan. Tidak ada data kesehatan yang disimpan di BINZI, dan tidak ada data yang dijual kepada siapa pun.";

type Processor = {
  provider: string;
  purpose: string;
  data: string;
  location: string;
};

/** §7 table rows, in the .md order. */
export const PROCESSORS: readonly Processor[] = [
  {
    provider: "Vercel",
    purpose: "Menjalankan situs dan aplikasi",
    data: "Seluruh permintaan ke situs, termasuk alamat IP",
    location: "Singapura",
  },
  {
    provider: "Supabase",
    purpose: "Database",
    data: "Data akun, belajar, dan teknis di atas",
    location: "Singapura",
  },
  {
    provider: "Cloudflare (Turnstile)",
    purpose: "Cek anti-bot di halaman masuk dan daftar",
    data: "Alamat IP dan sinyal peramban",
    location: "Jaringan global Cloudflare",
  },
  {
    provider: "Cloudflare (R2)",
    purpose: "Penyimpanan berkas, mis. gambar sampul kursus",
    data: "Berkas unggahan staf, bukan data peserta",
    location: "Jaringan Cloudflare",
  },
  {
    provider: "Resend",
    purpose: "Mengirim email layanan",
    data: "Nama, alamat email, isi email",
    location: "Jepang (Tokyo)",
  },
  {
    provider: "Google",
    purpose:
      "Masuk dengan Google (bila Anda memilihnya) dan pemutaran video YouTube",
    data: "Nama, email, foto profil; alamat IP saat video diputar",
    location: "Jaringan global Google",
  },
  {
    provider: "WhatsApp (Meta)",
    purpose: "Tanya Ahli Gizi, hanya bila Anda membukanya",
    data: "Nomor dan isi percakapan Anda",
    location: "Di luar sistem BINZI",
  },
];

const PROCESSOR_HEADERS = {
  provider: "Penyedia",
  purpose: "Untuk apa",
  data: "Data yang diterima",
  location: "Lokasi server",
} as const;

function ProcessorTable() {
  return (
    <>
      {/* ≥ 640: the table itself. */}
      <table className="mt-4 hidden w-full border-collapse text-left text-[14.5px] leading-[1.6] text-text-body sm:table">
        <thead>
          <tr className="border-b border-border">
            {Object.values(PROCESSOR_HEADERS).map((header) => (
              <th key={header} scope="col" className="py-2 pr-4 font-bold text-text">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PROCESSORS.map((row) => (
            <tr key={row.provider} className="border-b border-border-soft align-top">
              <th scope="row" className="py-2.5 pr-4 font-bold text-text">
                {row.provider}
              </th>
              <td className="py-2.5 pr-4">{row.purpose}</td>
              <td className="py-2.5 pr-4">{row.data}</td>
              <td className="py-2.5">{row.location}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* < 640: one card per provider, same labels. */}
      <ul className="mt-4 grid gap-3 sm:hidden">
        {PROCESSORS.map((row) => (
          <li
            key={row.provider}
            className="rounded-card border border-border-soft bg-surface-2 px-4 py-3 text-[14.5px] leading-[1.6] text-text-body"
          >
            <p className="font-bold text-text">{row.provider}</p>
            <dl className="mt-1 grid gap-1">
              <div>
                <dt className="inline font-bold">{PROCESSOR_HEADERS.purpose}: </dt>
                <dd className="inline">{row.purpose}</dd>
              </div>
              <div>
                <dt className="inline font-bold">{PROCESSOR_HEADERS.data}: </dt>
                <dd className="inline">{row.data}</dd>
              </div>
              <div>
                <dt className="inline font-bold">{PROCESSOR_HEADERS.location}: </dt>
                <dd className="inline">{row.location}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

export const KEBIJAKAN_PRIVASI_SECTIONS: readonly LegalSection[] = [
  {
    id: "siapa-kami",
    title: "Siapa kami",
    body: (
      <P>
        Pengendali data pribadi BINZI adalah <B>Pundra Dara Avindharin</B>,
        Jakarta Barat. Untuk semua urusan data pribadi, hubungi{" "}
        <B>
          <MailLink />
        </B>
        .
      </P>
    ),
  },
  {
    id: "data-dikumpulkan",
    title: "Data yang kami kumpulkan",
    body: (
      <List>
        <li>
          <B>Data akun:</B> nama, alamat email, kata sandi (disimpan dalam bentuk
          hash, tidak bisa dibaca siapa pun), peran, status akun, serta pilihan
          Anda soal pemakaian data untuk penelitian beserta waktunya. Jika Anda
          masuk dengan Google, kami menerima nama, email, foto profil, dan ID
          akun Google Anda.
        </li>
        <li>
          <B>Data belajar:</B> kursus yang Anda ikuti, materi yang dibuka dan
          diselesaikan, posisi terakhir dan persentase video yang ditonton,
          jawaban dan nilai quiz beserta waktunya, laporan gangguan quiz yang
          Anda kirim, serta riwayat nilai bila Anda mengulang kursus.
        </li>
        <li>
          <B>Data teknis:</B> alamat IP dan jenis peramban/perangkat untuk
          setiap sesi masuk, alamat IP saat Anda mengerjakan quiz, serta alamat
          IP dan email untuk membatasi percobaan masuk yang berulang.
        </li>
        <li>
          <B>Catatan tindakan staf:</B> bila staf BINZI mengubah akun atau nilai
          Anda (misalnya reset quiz), tindakan itu dicatat beserta alasannya.
        </li>
      </List>
    ),
  },
  {
    id: "tidak-dikumpulkan",
    title: "Yang tidak kami kumpulkan",
    body: (
      <P>
        Kami tidak menyimpan data kesehatan: tidak ada riwayat penyakit, hasil
        lab, berat badan, atau keluhan medis di dalam sistem. Tidak ada formulir
        konsultasi di situs ini, dan kami tidak memakai cookie iklan atau alat
        analitik pihak ketiga.
      </P>
    ),
  },
  {
    id: "tujuan-dasar",
    title: "Tujuan dan dasar pemrosesan",
    body: (
      <List>
        <li>
          <B>Menjalankan layanan yang Anda minta</B> (dasar: pelaksanaan
          perjanjian saat Anda mendaftar): mengautentikasi akun, menyimpan
          progress dan nilai, mengirim email verifikasi, reset kata sandi, dan
          email layanan lain.
        </li>
        <li>
          <B>Keamanan</B> (dasar: kepentingan yang sah): mencegah bot dan
          percobaan masuk berulang, serta menyelidiki penyalahgunaan.
        </li>
        <li>
          <B>Evaluasi dan penelitian materi</B> (dasar: persetujuan Anda): kami
          menanyakannya sekali: lewat centang terpisah saat mendaftar, atau di
          halaman Belajar bila Anda belum pernah ditanya. Persetujuan ini tidak
          wajib dan bisa diubah kapan saja di halaman Profil atau lewat{" "}
          <MailLink />. Bila Anda setuju, tim BINZI dapat menganalisis data
          belajar Anda untuk menilai seberapa efektif materi membantu peserta
          memahami gizi. Hasil yang dipublikasikan hanya dalam bentuk gabungan,
          tanpa nama, email, atau data lain yang bisa menunjuk ke Anda. Data
          peserta yang tidak memberi persetujuan tidak ikut dianalisis.
        </li>
      </List>
    ),
  },
  {
    id: "whatsapp",
    title: "Konsultasi lewat WhatsApp",
    body: (
      <P>
        Tombol <B>Tanya Ahli Gizi</B> membuka percakapan di WhatsApp. Percakapan
        itu berlangsung di luar BINZI, tunduk pada kebijakan privasi WhatsApp,
        dan isinya tidak disalin atau disimpan ke dalam sistem BINZI.
      </P>
    ),
  },
  {
    id: "cookie",
    title: "Cookie",
    body: (
      <List>
        <li>
          <B>Cookie sesi BINZI</B> agar Anda tetap masuk (HttpOnly, Secure,
          SameSite=Lax). Cookie ini wajib agar layanan berjalan.
        </li>
        <li>
          <B>Video materi saat ini diputar lewat YouTube.</B> Saat Anda memutar
          video, YouTube (Google) dapat menerima alamat IP Anda dan memasang
          cookie sesuai kebijakannya.
        </li>
        <li>Tidak ada cookie iklan dan tidak ada pelacakan lintas situs oleh BINZI.</li>
      </List>
    ),
  },
  {
    id: "pihak-ketiga",
    title: "Pihak ketiga yang memproses data",
    body: (
      <>
        <P>
          Kami memakai penyedia berikut untuk menjalankan BINZI. Mereka memproses
          data hanya untuk keperluan layanan ini.
        </P>
        <ProcessorTable />
        <P>
          Karena itu, sebagian data Anda disimpan atau diproses di luar
          Indonesia. Kami memilih penyedia yang menerapkan standar keamanan dan
          pelindungan data yang diakui, dan hanya mengirim data yang diperlukan
          untuk tiap layanan.
        </P>
        <P>Tidak ada data yang kami jual, sewakan, atau tukarkan kepada pihak mana pun.</P>
      </>
    ),
  },
  {
    id: "lama-penyimpanan",
    title: "Berapa lama data disimpan",
    body: (
      <P>
        Data akun, progress, dan nilai disimpan <B>selama akun Anda aktif</B>,
        tanpa batas waktu, dan tidak dihapus otomatis karena akun lama tidak
        dipakai. Setelah Anda meminta akun dihapus, data dihapus permanen paling
        lambat <B>30 hari</B>. Catatan tindakan staf yang wajib disimpan untuk
        keperluan keamanan tetap disimpan, tetapi tidak lagi menunjuk ke Anda.
      </P>
    ),
  },
  {
    id: "hak-anda",
    title: "Hak Anda",
    body: (
      <>
        <P>
          Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, Anda
          berhak:
        </P>
        <List>
          <li>mendapat informasi tentang pemrosesan data Anda (halaman ini);</li>
          <li>
            <B>mengakses dan mendapat salinan</B> data Anda;
          </li>
          <li>
            <B>memperbaiki</B> data yang keliru: nama bisa diubah langsung di
            halaman Profil, data lain lewat email;
          </li>
          <li>
            <B>meminta penghapusan</B> akun dan data Anda;
          </li>
          <li>
            <B>menarik persetujuan</B>, menunda, atau membatasi pemrosesan;
          </li>
          <li>mengajukan keberatan dan menuntut ganti rugi sesuai peraturan.</li>
        </List>
        <P>
          Kirim permintaan ke{" "}
          <B>
            <MailLink />
          </B>{" "}
          dari alamat email akun Anda, agar kami bisa memastikan permintaan
          memang dari Anda. Permintaan akses dan perbaikan kami tanggapi paling
          lambat 3×24 jam sejak diterima.
        </P>
      </>
    ),
  },
  {
    id: "usia",
    title: "Usia pengguna",
    body: (
      <P>
        BINZI terbuka untuk semua usia. Pengguna di bawah <B>18 tahun</B> harus
        mendaftar atas persetujuan orang tua atau wali. Orang tua atau wali dapat
        meminta akses, perbaikan, atau penghapusan data anaknya lewat{" "}
        <MailLink />.
      </P>
    ),
  },
  {
    id: "keamanan",
    title: "Keamanan",
    body: (
      <>
        <P>
          Kata sandi disimpan dalam bentuk hash, koneksi selalu terenkripsi
          (HTTPS), percobaan masuk dibatasi, dan formulir dilindungi cek
          anti-bot. Tidak ada sistem yang sepenuhnya kebal. Bila terjadi
          kegagalan pelindungan data yang menyangkut data Anda, kami memberi tahu
          Anda dan otoritas pelindungan data secara tertulis paling lambat{" "}
          <B>3×24 jam</B> sejak kejadian itu kami pastikan.
        </P>
        <P>
          Segera beri tahu kami di{" "}
          <B>
            <MailLink />
          </B>{" "}
          bila Anda menduga akun Anda disalahgunakan.
        </P>
      </>
    ),
  },
  {
    id: "perubahan",
    title: "Perubahan kebijakan",
    body: (
      <P>
        Jika kebijakan ini berubah secara material, kami memberi tahu lewat email
        dan mencantumkan tanggal berlaku yang baru di bagian atas halaman.
      </P>
    ),
  },
];
