import Link from "next/link";
import { ArrowUpRight, Wind, CloudRain, Network } from "lucide-react";

export default function Home() {
  return (
    <article className="home">
      <header className="hero">
        <p className="eyebrow">Prakiraan PM2.5 / Indonesia</p>
        <h1>
          Pantau dan simulasikan udara <em>48 kota</em> di Indonesia.
        </h1>
        <p className="hero-lead">Pantau prakiraan kualitas udara PM2.5 hingga 24 jam ke depan berbasis model atmosfer Copernicus CAMS. Coba simulasi cuaca interaktif untuk melihat bagaimana prakiraannya berubah.</p><div className="actions">
          <Link className="primary" href="/estimator">
            Buka Prakiraan Kota <ArrowUpRight />
          </Link>
          <Link href="/analytics">Eksplor Data Uji</Link>
        </div>
      </header>
      <div className="strip">
        {[
          ["0,9512", "Kecocokan pola","R² prakiraan +1 jam"],
          ["47,1%", "Pengurangan kesalahan","Terbesar pada prakiraan +12 jam"],
          ["48 kota", "Cakupan Indonesia","5 horizon prakiraan"],
        ].map(([n, l, hint]) => (
          <div key={l}>
            <strong>{n}</strong>
            <span>{l}<small>{hint}</small></span>
          </div>
        ))}
      </div>
      <section>
        {[
          [
            Wind,
            "Prakiraan langsung",
            "Ikuti jejak PM2.5 dari 12 jam terakhir sampai besok.",
            "/estimator",
          ],
          [
            CloudRain,
            "Simulasi perubahan cuaca",
            "Coba ubah hujan atau angin dan bandingkan hasilnya.",
            "/estimator#simulasi",
          ],
          [
            Network,
            "Cara kerja model",
            "Telusuri pengaruh pola harian dan udara dari kota sekitar.",
            "/methodology",
          ],
        ].map(([Icon, title, desc, href]) => {
          const Symbol = Icon as typeof Wind;
          return (
            <Link className="feature" href={String(href)} key={String(title)}>
              <Symbol />
              <div>
                <h2>{String(title)}</h2>
                <p>{String(desc)}</p>
              </div>
              <ArrowUpRight />
            </Link>
          );
        })}
      </section>
    </article>
  );
}
