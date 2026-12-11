import {ArrowRight} from "lucide-react";
export default function Methodology() {
  return (
    <article className="reading">
      <p className="eyebrow">Metodologi</p>
      <h1>Dari arah angin hingga udara besok.</h1>
      <p>
        Model Aeris belajar dari 842.112 observasi per jam di 48 kota Indonesia.
        PM2.5 berasal dari Copernicus CAMS dan cuaca historis dari ECMWF ERA5
        melalui Open-Meteo.
      </p>
      <section>
        <h2>Pisahkan tren dan pola harian</h2><div className="method-flow"><span>PM2.5</span><ArrowRight size={15} aria-hidden/><span>Tren</span><ArrowRight size={15} aria-hidden/><span>Residual</span></div>
        <p>
          Rata-rata bergerak 24 dan 72 jam menggambarkan tren. Selisih kadar
          saat ini terhadap tiap rata-rata menangkap perubahan jangka pendek.
          Pendekatan ini mengadaptasi dekomposisi DLinear dari Zeng et al.
          (AAAI, 2023).
        </p>
      </section>
      <section>
        <h2>Ikuti udara dari hulu angin</h2><div className="method-flow"><span>Kota hulu</span><ArrowRight size={15} aria-hidden/><span>Angin</span><ArrowRight size={15} aria-hidden/><span>Kota tujuan</span></div>
        <p>
          Dalam radius 400 km, kota yang lebih dekat dan searah dengan asal
          angin mendapat bobot lebih besar. Kecepatan angin dan selisih
          konsentrasi menentukan fluks adveksi. Pendekatan spasial ini
          terinspirasi Urban Air Forecaster dari Zheng et al. (ACM KDD, 2015).
        </p>
      </section>
      <section>
        <h2>Lima model untuk lima horizon</h2><div className="method-flow"><span>Fitur</span><ArrowRight size={15} aria-hidden/><span>5 model</span><ArrowRight size={15} aria-hidden/><span>µg/m³</span></div>
        <p>
          Setiap model memprediksi perubahan pada skala logaritmik untuk 1, 3,
          6, 12, atau 24 jam ke depan. Perubahan ditambahkan ke log konsentrasi
          saat ini lalu dikembalikan ke µg/m³. Data uji 30 hari membandingkan
          hasilnya dengan asumsi bahwa kadar PM2.5 tetap.
        </p>
      </section>
      <section>
        <h2>Uji pada data yang disisihkan</h2>
        <p>Perbandingan dengan tebakan bahwa kadar PM2.5 tetap membantu mengukur seberapa besar model mengurangi kesalahan prakiraan.</p>
      </section>
    </article>
  );
}
