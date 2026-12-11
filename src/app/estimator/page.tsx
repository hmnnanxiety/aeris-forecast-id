import type { Metadata } from "next";
import Estimator from "./estimator";

export const metadata: Metadata = { title: "Cek Udara" };

export default function EstimatorPage() {
  return (
    <div className="py-9 sm:py-14">
      <header className="mb-9 max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight text-primary sm:text-6xl">Cek Udara</h1>
        <p className="mt-3 text-base text-text-secondary sm:text-lg">
          Atur kondisi cuaca dan riwayat debu sekitar, biar model kami hitung perkiraan PM2.5-nya.
        </p>
      </header>
      <Estimator />
    </div>
  );
}
