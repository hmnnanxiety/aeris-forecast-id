import type { Metadata } from "next";
import type { ReactNode } from "react";
import { features } from "../estimator/estimate-data";
import ImportanceChart from "./importance-chart";

export const metadata: Metadata = { title: "Di Balik Layar" };

const sections = [
  ["model", "Kenalan dengan model"], ["dataset", "Asal datanya"], ["split", "Pembagian berdasarkan waktu"],
  ["selection", "Memilih model"], ["features", "Dari input ke fitur"], ["test", "Hasil uji akhir (2014)"],
  ["importance", "Fitur yang paling berpengaruh"], ["deployment", "Cara aplikasi berjalan"],
  ["limitations", "Batas penggunaan"], ["references", "Sumber bacaan"],
] as const;

function Contents() {
  return <nav aria-label="Methodology contents"><ol className="space-y-2">
    {sections.map(([id, title]) => <li key={id}>
      <a className="inline-flex min-h-8 items-center py-1 text-sm text-primary underline-offset-4 hover:underline" href={`#${id}`}>{title}</a>
    </li>)}
  </ol></nav>;
}

function Section({ index, children }: { index: number; children: ReactNode }) {
  const [id, title] = sections[index];
  return <section id={id} className="scroll-mt-6 border-t border-border-strong pt-5" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`} className="mb-3 text-2xl font-semibold tracking-tight text-primary">{title}</h2>
    {children}
  </section>;
}

function ResearchTable({ label, headers, rows, wrap = false }: { label: string; headers: string[]; rows: string[][]; wrap?: boolean }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="mt-4 overflow-x-auto">
      <table className={`w-full text-left text-sm ${wrap ? "min-w-[27rem]" : "min-w-max"}`}>
        <thead className="bg-surface-secondary text-primary"><tr>
          {headers.map((head) => <th key={head} scope="col" className="px-3 py-2">{head}</th>)}
        </tr></thead>
        <tbody>{rows.map(([name, ...values]) => <tr key={name} className="border-b border-border">
          <th scope="row" className="px-3 py-2 font-medium text-foreground">{name}</th>
          {values.map((value, index) => <td key={index} className="px-3 py-2">{value}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  );
}

export default function Methodology() {
  return (
    <article className="mx-auto max-w-[1200px] py-9 sm:py-14">
      <header className="mb-8 sm:mb-11">
        <h1 className="text-4xl font-semibold tracking-tight text-primary sm:text-6xl">Di Balik Layar</h1>
        <p className="mt-3 max-w-2xl text-lg text-text-secondary">Dari catatan cuaca ke estimasi PM2.5. Yuk, lihat cara model belajar dan seberapa jauh hasilnya bisa dipakai.</p>
      </header>
      <details className="mb-8 border-y border-border-strong py-2 lg:hidden">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-primary">Isi halaman</summary>
        <Contents />
      </details>
      <div className="grid items-start gap-10 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="sticky top-6 hidden max-h-[calc(100dvh-3rem)] overflow-y-auto border-t border-border-strong pt-4 lg:block">
          <p className="mb-2 text-sm font-semibold text-primary">Isi halaman</p>
          <Contents />
        </div>
        <div className="min-w-0 space-y-9 leading-relaxed text-text-secondary">
          <Section index={0}>
            <p>Aeris memakai model regresi linear scikit-learn yang sudah dilatih dan disimpan dalam <code className="metric break-all">pm25_model.joblib</code>. Model memperkirakan PM2.5 dalam µg/m³ untuk satu jam di Beijing, memakai cuaca saat itu dan kadar debu sebelumnya.</p>
          </Section>
          <Section index={1}>
            <p>Data UCI Beijing PM2.5 mencakup 2010–2014. Pengukuran debu dari Kedutaan Besar AS dipasangkan dengan cuaca Bandara Internasional Ibu Kota Beijing. Dari <strong className="metric">43,824</strong> baris per jam, <strong className="metric">40,338</strong> baris tersisa setelah pembuatan fitur riwayat dan penyaringan data kosong.</p>
          </Section>
          <Section index={2}>
            <p>Urutan waktu dipertahankan tanpa pengacakan. Data 2014 disisihkan untuk ujian terakhir.</p>
            <ResearchTable label="Chronological data split" headers={["Bagian", "Tahun", "Baris valid"]} rows={[
              ["Latih", "2010–2012", "23,334"], ["Validasi", "2013", "8,518"], ["Uji", "2014", "8,486"],
            ]} />
          </Section>
          <Section index={3}>
            <p>Regresi linear menang karena RMSE validasinya paling kecil. MAE dan RMSE memakai satuan µg/m³.</p>
            <ResearchTable label="Validation model comparison" headers={["Model", "MAE", "RMSE", "R²"]} rows={[
              ["Linear Regression", "13.071", "23.833", "0.941"], ["Random Forest", "13.311", "26.241", "0.928"], ["KNN", "21.871", "35.083", "0.872"],
            ]} />
          </Section>
          <Section index={4}>
            <p>Jam Beijing (UTC+8) dan bulan (1–12) diubah menjadi pasangan sinus dan kosinus. Arah angin dipecah menjadi empat indikator. Model membaca fitur sesuai urutan tabel.</p>
            <ResearchTable label="Ordered 17-feature model contract" headers={["Fitur", "Kelompok input", "Pengolahan"]} rows={features} wrap />
          </Section>
          <Section index={5}>
            <p>Pada <strong className="metric">8,486</strong> pengamatan uji, MAE mencapai <strong className="metric">11.8579 µg/m³</strong>, RMSE sebesar <strong className="metric">21.1998 µg/m³</strong>, dan R² sebesar <strong className="metric">0.948338</strong>. R² menunjukkan proporsi variasi yang dijelaskan model regresi.</p>
            <ResearchTable label="Test error by measured concentration" headers={["PM2.5 aktual (µg/m³)", "n", "MAE (µg/m³)", "RMSE (µg/m³)"]} rows={[
              ["≤150", "6,787", "9.582", "16.184"], [">150 to ≤300", "1,261", "18.371", "29.856"], [">300", "438", "28.378", "45.637"],
            ]} />
            <p className="mt-3 text-sm">Rentang ini dipakai untuk membandingkan galat model pada data uji.</p>
          </Section>
          <Section index={6}>
            <p>Seberapa besar RMSE naik saat nilai satu fitur diacak? Lima angka ini mengukur kepekaan model. Hubungan sebab-akibat memerlukan pengujian tersendiri.</p>
            <ImportanceChart />
          </Section>
          <Section index={7}>
            <p>Next.js App Router menyajikan tampilan. Fungsi Python di Vercel memuat model untuk <code className="metric">POST /api/predict</code> dan menghitung estimasi pada periode uji pilihanmu lewat <code className="metric">GET /api/analytics</code>. Jam tanpa pengamatan ditampilkan sebagai celah.</p>
          </Section>
          <Section index={8}>
            <ul className="list-disc space-y-2 pl-5">
              <li>Evaluasi terbatas pada catatan historis Beijing.</li>
              <li>Model membutuhkan cuaca pada jam target serta kadar debu 1, 3, dan 24 jam sebelumnya.</li>
              <li>Setiap hasil berupa satu angka. Interval prediksi belum dikalibrasi.</li>
              <li>Regresi linear bisa menghasilkan angka negatif. Aeris menampilkan nilai aslinya.</li>
              <li>Rentang konsentrasi tertinggi juga memiliki MAE dan RMSE terbesar.</li>
            </ul>
          </Section>
          <Section index={9}>
            <ul className="space-y-2">
              <li>Liang et al. (2015). <a className="text-primary underline underline-offset-4" href="https://doi.org/10.1098/rspa.2015.0257">Assessing Beijing’s PM2.5 pollution</a>.</li>
              <li>UCI Machine Learning Repository. <a className="text-primary underline underline-offset-4" href="https://archive.ics.uci.edu/dataset/381/beijing%2Bpm2%2B5%2Bdata">Beijing PM2.5 dataset</a>.</li>
              <li>Dokumentasi scikit-learn. <a className="text-primary underline underline-offset-4" href="https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LinearRegression.html">Linear Regression</a> dan <a className="text-primary underline underline-offset-4" href="https://scikit-learn.org/stable/modules/permutation_importance.html">permutation feature importance</a>.</li>
            </ul>
          </Section>
        </div>
      </div>
    </article>
  );
}
