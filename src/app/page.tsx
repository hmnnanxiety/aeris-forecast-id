import Link from "next/link";

const performance = [["Kecocokan Pola R²", "94.8%", ""], ["Rata-rata Selisih", "11.86", "µg/m³"], ["Sinyal Cuaca", "17", ""]];
const pipeline = [
  ["Isi Cuaca", "Isi cuaca pada jam pilihanmu dan kadar PM2.5 pada 1, 3, dan 24 jam sebelumnya."],
  ["Model Berhitung", "Model regresi linear membaca 17 fitur dari cuaca, waktu, dan riwayat debu."],
  ["Lihat Hasilnya", "Lihat perkiraan kadar debu dan selisih model saat diuji dengan data historis."],
];
const destinations = [
  ["/estimator", "Cek Udara", "Ubah cuacanya, lalu bandingkan dua estimasi."],
  ["/analytics", "Data 2014", "Cocokkan hasil model dengan pengamatan Beijing per jam."],
  ["/methodology", "Di Balik Layar", "Kenali data, fitur, dan alasan pemilihan model."],
] as const;

export default function Home() {
  return (
    <div>
      <section className="grid items-center gap-8 py-section lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="max-w-[12ch] text-5xl leading-[0.98] font-semibold tracking-[-0.065em] text-primary sm:text-7xl">Bikin yang tak kasat mata jadi terbaca.</h1>
          <p className="mt-6 max-w-lg text-lg text-text-secondary">Seberapa pekat debu halus di udara? Baca jejaknya lewat cuaca dan riwayat PM2.5 Beijing.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link className="estimation-link" href="/estimator">Cek Sekarang</Link>
            <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4" href="/methodology">Intip cara kerjanya</Link>
          </div>
        </div>
        <figure className="min-w-0">
          <svg strokeWidth={2} className="block w-full rounded-3xl bg-surface-secondary text-primary" viewBox="0 0 560 350" aria-hidden="true" focusable="false">
            <g fill="none" stroke="currentColor" opacity=".22">
              <path d="M36 48H524M36 110H524M36 172H524M36 234H524M36 296H524M96 28V321M188 28V321M280 28V321M372 28V321M464 28V321" />
              <circle cx="324" cy="172" r="87" /><circle cx="324" cy="172" r="112" />
            </g>
            <g fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M36 103C146 103 187 39 296 50S424 118 524 108" />
              <path d="M36 133C145 133 186 66 291 74S426 151 524 138" />
              <path d="M36 162C161 162 193 95 291 96S410 175 524 168" />
              <path d="M36 191C160 191 198 137 272 130S391 205 524 198" />
              <path d="M36 221C163 221 190 181 269 174S397 233 524 229" />
              <path d="M36 250C162 250 201 224 268 218S395 270 524 258" />
              <path d="M36 280C171 280 208 262 268 260S397 298 524 288" />
            </g>
            <g fill="currentColor"><circle cx="291" cy="96" r="4" /><circle cx="269" cy="174" r="4" /><circle cx="268" cy="260" r="4" /></g>
          </svg>
          <figcaption className="mt-2 text-xs text-text-secondary">Ilustrasi aliran angin · Dekoratif</figcaption>
        </figure>
      </section>

      <section className="border-y border-border-strong py-5" aria-labelledby="overview-performance">
        <h2 id="overview-performance" className="text-sm font-semibold text-primary">Hasil uji Beijing 2014</h2>
        <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {performance.map(([label, value, unit]) => <div key={label}>
            <dt className="text-sm text-text-secondary">{label}</dt>
            <dd className="metric mt-1 text-xl text-primary sm:text-2xl">{value} {unit && <small className="text-xs">{unit}</small>}</dd>
          </div>)}
        </dl>
      </section>

      <section className="py-12 sm:py-16">
        <h2 className="text-3xl font-semibold tracking-tight text-primary">Dari cuaca ke angka</h2>
        <p className="mt-3 max-w-2xl text-text-secondary">Tiga langkah untuk memperkirakan kadar partikel halus pada satu jam pengamatan.</p>
        <ol className="mt-7 grid gap-5 sm:grid-cols-3">
          {pipeline.map(([title, description], index) => <li key={title} className="rounded-2xl border border-border bg-surface p-5">
            <span className="metric text-sm text-text-secondary">0{index + 1}.</span>
            <h3 className="mt-2 font-semibold text-primary">{title}</h3>
            <p className="mt-1 text-sm text-text-secondary">{description}</p>
          </li>)}
        </ol>
      </section>

      <nav aria-label="Jelajahi Aeris" className="grid gap-3">
        {destinations.map(([href, title, description]) => <Link href={href} key={href} className="grid gap-1 rounded-2xl border border-border bg-surface px-5 py-5 hover:bg-surface-secondary sm:grid-cols-[1fr_2fr_auto] sm:items-center sm:gap-4">
          <span className="font-display text-xl font-semibold text-primary">{title}</span>
          <span className="text-sm text-text-secondary">{description}</span>
          <span aria-hidden="true" className="hidden text-primary sm:block">→</span>
        </Link>)}
      </nav>

      <section className="py-12 sm:py-16">
        <h2 className="text-3xl font-semibold tracking-tight text-primary">Beijing, 2010–2014</h2>
        <p className="mt-3 max-w-2xl text-text-secondary">Catatan PM2.5 dari Kedutaan Besar AS di Beijing dipasangkan dengan cuaca di Bandara Internasional Ibu Kota Beijing. Akurasi di tempat dan periode lain belum diuji.</p>
      </section>

      <section className="mb-10 flex flex-wrap items-center justify-between gap-4 border-t border-border-strong py-6">
        <h2 className="text-2xl font-semibold tracking-tight text-primary">Mau coba satu jam pengamatan?</h2>
        <Link className="estimation-link" href="/estimator">Cek Sekarang</Link>
      </section>
    </div>
  );
}
