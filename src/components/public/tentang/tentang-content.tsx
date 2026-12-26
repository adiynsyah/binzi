// /tentang (card S6-05; screens 4a desktop, 4b mobile, 4t tablet). Server
// component; the copy is VERBATIM from docs/content/legal/tentang.md, in
// its section order — change the text there and here in the same PR.
// Not taken from the design (see the .md note): the stats block, the AI
// card, the STR number, and the contact form (email only, ABT-05 by owner
// decision). The nutritionist photo is the beranda one (AHLI_GIZI); the
// engineer card has no photo. Tanya Ahli Gizi reuses the existing
// /api/konsultasi/whatsapp redirect (number from system_settings, KSL-08).
import { Check, MessageCircle } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import { AHLI_GIZI } from "@/components/public/beranda/beranda-content";
import { B, MailLink, P, TextLink } from "@/components/public/legal/legal-text";
import { PageContainer } from "@/components/shared/page-container";
import { buttonVariants } from "@/components/ui/button-variants";
import { CONTACT_EMAIL } from "@/config/legal";

const H2_CLASS =
  "text-[26px] font-black leading-[1.2] tracking-[-0.022em] text-text sm:text-[30px]";

const MISI_POINTS = [
  "Gratis, tanpa kursus berbayar tersembunyi.",
  "Setiap materi ditinjau ahli gizi sebelum tayang.",
  "Ringan di kuota: video pendek, bisa dilanjutkan kapan saja dari HP.",
] as const;

const LANGKAH = [
  {
    title: "Riset dan naskah.",
    body: "Penulis konten menyusun kerangka dan naskah dari rujukan primer, bukan dari rangkuman internet. Setiap angka dicatat asalnya.",
  },
  {
    title: "Tinjauan ahli gizi.",
    body: "Ahli gizi memeriksa akurasi isi. Nama peninjau dan tanggal tinjauan wajib terisi; tanpa itu konten tidak bisa ditayangkan.",
  },
  {
    title: "Publikasi.",
    body: "Materi berpindah dari Draf ke Menunggu tinjauan, lalu Tayang. Admin yang menayangkan materi, setelah tinjauan ahli gizi selesai.",
  },
  {
    title: "Pembaruan berkala.",
    body: "Bila rujukan berubah, materi direvisi dan ditinjau ulang oleh ahli gizi.",
  },
] as const;

const SUMBER = [
  "Angka Kecukupan Gizi dan pedoman Kementerian Kesehatan RI.",
  "Panduan WHO dan lembaga gizi internasional.",
  "Jurnal gizi dan kesehatan dengan tinjauan sejawat.",
  "Label pangan resmi produsen, untuk materi membaca label.",
] as const;

function Band({
  id,
  children,
  tinted = false,
}: {
  id: string;
  children: ReactNode;
  tinted?: boolean;
}) {
  return (
    <section
      aria-labelledby={id}
      className={
        tinted
          ? "border-t border-border-soft bg-fill-soft"
          : "border-t border-border-soft"
      }
    >
      <PageContainer className="py-12 sm:py-14">{children}</PageContainer>
    </section>
  );
}

function TeamCard({
  name,
  role,
  credential,
  description,
  photo,
}: {
  name: string;
  role: string;
  credential?: string;
  description: string;
  photo?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-border bg-surface p-5 sm:p-6">
      {photo}
      <h3
        className={`${photo ? "mt-4 " : ""}text-[17px] font-black leading-[1.3] tracking-[-0.012em] text-text`}
      >
        {name}
      </h3>
      <p className="mt-1 text-[13px] font-bold text-text-muted">{role}</p>
      {credential ? (
        <p className="mt-2.5 inline-flex rounded-pill bg-fill px-2.5 py-[5px] font-mono text-xs font-medium text-text-muted">
          {credential}
        </p>
      ) : null}
      <p className="mt-3 text-sm leading-[1.65] text-text-body text-pretty">
        {description}
      </p>
    </div>
  );
}

export function TentangContent() {
  return (
    <>
      {/* Apa itu BINZI + Misi kami (4a hero). */}
      <PageContainer className="pt-10 pb-12 sm:pt-12 sm:pb-14 lg:pt-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-14">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-text-meta">
              Tentang Kami
            </p>
            <h1 className="mt-3 text-[36px] font-black leading-[1.08] tracking-[-0.03em] text-text sm:text-[44px]">
              Apa itu BINZI
            </h1>
            <p className="mt-5 max-w-[60ch] text-[17px] leading-[1.65] text-text text-pretty sm:text-lg">
              BINZI adalah tempat belajar gizi berbahasa Indonesia: kursus video
              pendek dan quiz berpembahasan. Semuanya gratis, dan tidak ada materi
              kesehatan yang tayang sebelum ditinjau ahli gizi.
            </p>
            <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.75] text-text-muted text-pretty">
              Kami membuatnya karena informasi gizi di internet melimpah tetapi
              sulit dipercaya: potongan video tanpa sumber, klaim kemasan yang
              menyesatkan, dan saran yang berganti tiap pekan. BINZI memilih
              jalan yang lebih lambat: setiap kursus disusun dari rujukan resmi
              dan ditinjau ahli gizi sebelum tayang.
            </p>
          </div>

          <section
            aria-labelledby="misi-kami"
            className="rounded-card bg-ink-surface p-5 sm:p-6"
          >
            <h2 id="misi-kami" className="text-sm font-bold text-surface">
              Misi kami
            </h2>
            <p className="mt-3 text-[17px] leading-[1.6] text-surface text-pretty">
              Membuat pengetahuan gizi yang benar jadi mudah dipahami, gratis
              diakses, dan bisa diperiksa asalnya.
            </p>
            <ul className="mt-5 grid gap-3 border-t border-surface/10 pt-5">
              {MISI_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm leading-[1.55] text-surface"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 grid size-[18px] flex-none place-items-center rounded-pill bg-success"
                  >
                    <Check className="size-3 text-surface" strokeWidth={3} />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </PageContainer>

      <Band id="untuk-siapa">
        <h2 id="untuk-siapa" className={H2_CLASS}>
          Untuk siapa
        </h2>
        <P className="text-[16.5px] text-text-muted">
          BINZI terbuka untuk siapa pun yang ingin membaca dan belajar dari
          halaman edukasi gizi kami. Materi disusun untuk orang awam, tanpa
          istilah medis yang tidak dijelaskan.
        </P>
      </Band>

      {/* Bagaimana materi kami dibuat + Sumber rujukan kami (4a). */}
      <Band id="cara-materi-dibuat">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14">
          <div>
            <h2 id="cara-materi-dibuat" className={H2_CLASS}>
              Bagaimana materi kami dibuat
            </h2>
            <P className="text-[16.5px] text-text-muted">
              Empat langkah, tanpa jalan pintas. Sebuah materi tidak bisa
              berpindah ke tahap berikutnya sebelum tahap sebelumnya selesai.
            </P>
            <ol className="mt-6 grid gap-5">
              {LANGKAH.map((step, index) => (
                <li key={step.title} className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="grid size-7 flex-none place-items-center rounded-pill bg-text font-mono text-[11px] font-medium text-surface"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="max-w-[60ch] text-[15px] leading-[1.65] text-text-body text-pretty">
                    <B>{step.title}</B> {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <section
            aria-labelledby="sumber-rujukan"
            className="self-start rounded-card border border-border bg-surface-2 p-5 sm:p-6"
          >
            <h2 id="sumber-rujukan" className="text-[15px] font-bold text-text">
              Sumber rujukan kami
            </h2>
            <ul className="mt-3 grid gap-2.5">
              {SUMBER.map((source) => (
                <li
                  key={source}
                  className="text-sm leading-[1.6] text-text-muted text-pretty"
                >
                  {source}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Band>

      <Band id="tim-peninjau" tinted>
        <h2 id="tim-peninjau" className={H2_CLASS}>
          Tim dan peninjau
        </h2>
        <P className="max-w-[62ch] text-[16.5px] text-text-muted">
          Tim kecil: satu ahli gizi yang memverifikasi seluruh konten, dan satu
          engineer yang membangun platformnya. Nama dan kredensial kami
          tercantum supaya Anda tahu siapa yang bertanggung jawab atas apa yang
          Anda baca.
        </P>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5">
          <TeamCard
            photo={
              <Image
                src={AHLI_GIZI.foto.src}
                alt=""
                width={AHLI_GIZI.foto.width}
                height={AHLI_GIZI.foto.height}
                className="size-14 rounded-full object-cover object-[50%_30%]"
              />
            }
            name="Pundra Dara Avindharin, S.Tr.Gz, M.K.M"
            role="Ahli gizi · Peninjau dan konsultan"
            credential="Nutrisionis"
            description="Memverifikasi seluruh materi dan soal quiz, serta menjawab pertanyaan pembaca lewat WhatsApp. 8 tahun mendampingi ibu hamil dan keluarga menyusun menu harian."
          />
          <TeamCard
            name="Adiyansyah Dwi Putra"
            role="Engineer · Pengembang platform"
            description="Membangun dan merawat platform BINZI: pemutar materi, mesin quiz, dan CMS tempat konten ditinjau sebelum tayang. Menjaga halaman tetap ringan di kuota dan data pengguna tersimpan aman."
          />
        </div>
      </Band>

      <Band id="penting-dibaca">
        <div className="rounded-card border-2 border-text bg-surface px-5 py-5 sm:px-6">
          <h2 id="penting-dibaca" className="text-[19px] font-black text-text">
            Penting dibaca
          </h2>
          <P className="mt-2">
            BINZI adalah edukasi gizi umum, bukan layanan medis. Baca{" "}
            <TextLink href="/disclaimer">Disclaimer medis</TextLink> sebelum
            menerapkan anjuran apa pun. Untuk keadaan darurat, hubungi{" "}
            <B>119</B> atau fasilitas kesehatan terdekat.
          </P>
        </div>
      </Band>

      <Band id="hubungi-kami">
        <div className="max-w-[640px]">
          <h2 id="hubungi-kami" className={H2_CLASS}>
            Hubungi kami
          </h2>
          <P className="text-[16.5px]">
            Pertanyaan umum, laporan kekeliruan materi, atau permintaan terkait
            data pribadi:{" "}
            <B>
              <MailLink />
            </B>
            . Kami membalas dalam 3 hari kerja. Jangan kirim data kesehatan
            pribadi lewat email.
          </P>
          <P className="text-[16.5px]">
            Untuk pertanyaan gizi pribadi, pakai <B>Tanya Ahli Gizi</B>{" "}
            (WhatsApp).
          </P>

          <div className="mt-6 grid gap-3">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="flex min-h-12 items-center gap-3 rounded-control border border-border bg-surface px-4 text-[15px] font-bold text-text transition-colors duration-200 ease-out hover:bg-fill-soft"
            >
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-text-meta">
                Email
              </span>
              {CONTACT_EMAIL}
            </a>
            <a
              href="/api/konsultasi/whatsapp"
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonVariants({ variant: "dark", size: "lg" })} w-full sm:w-auto sm:justify-self-start`}
            >
              <MessageCircle aria-hidden="true" className="size-5" />
              Tanya Ahli Gizi{" "}
              <span className="sr-only">(membuka tab baru)</span>
            </a>
          </div>
        </div>
      </Band>
    </>
  );
}
