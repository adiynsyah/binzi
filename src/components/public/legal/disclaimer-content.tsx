// /disclaimer copy — VERBATIM from docs/content/legal/disclaimer.md (card
// S6-05). Change the text there and here in the same PR; `<!-- -->` notes
// in the .md are not rendered. The emergency box sits under the lead (12e).
import type { LegalSection } from "./legal-page";
import { B, List, MailLink, P } from "./legal-text";

export const DISCLAIMER_LEAD =
  "BINZI memberi edukasi gizi umum. Halaman ini menjelaskan apa yang bisa dan tidak bisa Anda harapkan dari materi maupun layanan Tanya Ahli Gizi.";

/** 12e: the boxed emergency notice — 2px text border, danger-tint-text copy. */
export function DisclaimerEmergencyNotice() {
  return (
    <div
      role="note"
      aria-labelledby="keadaan-darurat-judul"
      className="mt-6 rounded-card border-2 border-text bg-surface px-5 py-5"
    >
      <p id="keadaan-darurat-judul" className="text-[17px] font-black text-text">
        Keadaan darurat jangan lewat sini.
      </p>
      <p className="mt-2 text-[15.5px] leading-[1.65] text-danger-tint-text">
        Hubungi <strong className="text-[19px] font-black">119</strong> atau
        fasilitas kesehatan terdekat. Pesan WhatsApp hanya dijawab pada jam
        kerja.
      </p>
    </div>
  );
}

export const DISCLAIMER_SECTIONS: readonly LegalSection[] = [
  {
    id: "sifat-layanan",
    title: "Sifat layanan ini",
    body: (
      <P>
        Seluruh materi dan jawaban ahli gizi di BINZI bersifat edukasi gizi
        umum. Isinya disusun untuk menambah pemahaman, bukan untuk mendiagnosis,
        mengobati, atau meresepkan apa pun.
      </P>
    ),
  },
  {
    id: "bukan-pengganti",
    title: "Bukan pengganti tenaga kesehatan",
    body: (
      <P>
        Materi di sini tidak menggantikan pemeriksaan dokter, ahli gizi klinis,
        bidan, atau tenaga kesehatan lain yang menangani Anda secara langsung.
        Jika anjuran di sini berbeda dengan arahan tenaga kesehatan Anda, ikuti
        arahan tenaga kesehatan Anda.
      </P>
    ),
  },
  {
    id: "pendampingan-langsung",
    title: "Kondisi yang butuh pendampingan langsung",
    body: (
      <>
        <List>
          <li>Kehamilan dengan komplikasi, riwayat keguguran, atau anemia berat.</li>
          <li>
            Diabetes, penyakit ginjal, penyakit jantung, dan kondisi kronis lain
            yang sedang dalam pengobatan.
          </li>
          <li>Alergi makanan berat, gangguan makan, atau anak dengan gagal tumbuh.</li>
        </List>
        <P>
          Jika Anda berada dalam salah satu kondisi ini, konsultasikan pola makan
          Anda dengan tenaga kesehatan yang menangani Anda sebelum menerapkan
          anjuran dari BINZI.
        </P>
      </>
    ),
  },
  {
    id: "tanya-ahli-gizi",
    title: "Tentang layanan Tanya Ahli Gizi",
    body: (
      <P>
        Percakapan WhatsApp dengan ahli gizi kami bersifat tanya jawab edukatif:
        tidak ada diagnosis, tidak ada resep, dan tidak ada penilaian kondisi
        medis jarak jauh. Layanan ini bukan kanal darurat dan hanya dijawab pada
        jam kerja, <B>Senin–Jumat, 09.00–17.00 WIB</B>.
      </P>
    ),
  },
  {
    id: "keadaan-darurat",
    title: "Keadaan darurat",
    body: (
      <P>
        Untuk kondisi darurat — perdarahan, sesak napas, penurunan kesadaran,
        atau dehidrasi berat pada anak — hubungi <B>119</B> atau fasilitas
        kesehatan terdekat. Jangan menunggu jawaban WhatsApp.
      </P>
    ),
  },
  {
    id: "sumber",
    title: "Sumber dan pembaruan",
    body: (
      <P>
        Angka dan anjuran mengacu pada rujukan resmi dan ditinjau ahli gizi kami
        sebelum tayang. Pedoman gizi dapat berubah; materi lama diperbarui atau
        ditarik bila sudah tidak sesuai.
      </P>
    ),
  },
  {
    id: "kekeliruan",
    title: "Menemukan kekeliruan?",
    body: (
      <P>
        Jika Anda menemukan informasi yang keliru atau sudah usang, kirim email
        ke{" "}
        <B>
          <MailLink />
        </B>{" "}
        dengan menyebut judul kursus atau materinya. Koreksi yang terbukti akan
        diperbaiki dan ditinjau ulang oleh ahli gizi kami.
      </P>
    ),
  },
];
