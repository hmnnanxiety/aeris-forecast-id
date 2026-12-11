export const example = {
  date: "2010-01-03",
  hour: "0",
  TEMP: "-6",
  DEWP: "-7",
  PRES: "1027",
  Iws: "58.56",
  Is: "4",
  Ir: "0",
  cbwd: "SE",
  "PM_2.5_Lag_1": "126",
  "PM_2.5_Lag_3": "164",
  "PM_2.5_Lag_24": "129",
};

export type FieldName = keyof typeof example;
export type Inputs = Record<FieldName, string>;
export type FieldErrors = Partial<Record<FieldName, string>>;

export const emptyInputs = Object.fromEntries(
  Object.keys(example).map((name) => [name, ""]),
) as Inputs;

export const directions = [
  ["NE", "Timur Laut (NE)"],
  ["NW", "Barat Laut (NW)"],
  ["SE", "Tenggara (SE)"],
  ["cv", "Tenang / Berubah-ubah (cv)"],
] as const;

export const concentrationUnit = "µg/m³";

type Field = {
  name: FieldName;
  label: string;
  tip: string;
  unit?: string;
  min?: number;
  max?: number;
  integer?: boolean;
};

export const groups: { label: string; description?: string; fields: Field[] }[] = [
  {
    label: "01 — Waktu Pengamatan (UTC+8)",
    fields: [
      { name: "date", label: "Tanggal", tip: "Gunakan tanggal setempat Beijing (UTC+8)." },
      { name: "hour", label: "Jam berapa? (0–23)", unit: "h", min: 0, max: 23, integer: true, tip: "Pakai format 24 jam. Tengah malam ditulis 0." },
    ],
  },
  {
    label: "02 — Kondisi Cuaca Saat Itu",
    fields: [
      { name: "TEMP", label: "Suhu udara", unit: "°C", tip: "Suhu lingkungan pada jam target." },
      { name: "DEWP", label: "Titik embun", unit: "°C", tip: "Makin dekat ke suhu udara, makin lembap." },
      { name: "PRES", label: "Tekanan udara", unit: "hPa", min: 0, tip: "Normalnya di kisaran 1000–1030 hPa." },
      { name: "Iws", label: "Akumulasi kecepatan angin", unit: "m/s", min: 0, tip: "Total dorongan angin selama periode pengamatan." },
      { name: "Is", label: "Durasi salju", unit: "h", min: 0, integer: true, tip: "Total jam bersalju, dalam bilangan bulat." },
      { name: "Ir", label: "Durasi hujan", unit: "h", min: 0, integer: true, tip: "Total jam hujan, dalam bilangan bulat." },
      { name: "cbwd", label: "Arah angin dominan", tip: "Pilih cv jika angin tenang atau berubah arah." },
    ],
  },
  {
    label: "03 — Riwayat Debu PM2.5",
    description: "Patokan cepat: di bawah 35 µg/m³ tergolong rendah, 35–150 menengah, di atas 150 sudah pekat.",
    fields: [
      { name: "PM_2.5_Lag_1", label: "Kadar 1 jam lalu", unit: concentrationUnit, min: 0, tip: "Pengukuran tepat satu jam sebelumnya." },
      { name: "PM_2.5_Lag_3", label: "Kadar 3 jam lalu", unit: concentrationUnit, min: 0, tip: "Pengukuran tepat tiga jam sebelumnya." },
      { name: "PM_2.5_Lag_24", label: "Kadar kemarin (24 jam lalu)", unit: concentrationUnit, min: 0, tip: "Pengukuran pada jam yang sama sehari sebelumnya." },
    ],
  },
];

export const features: [string, string, string][] = [
  ["DEWP", "Cuaca", "Titik embun dalam °C, dipakai langsung."],
  ["TEMP", "Cuaca", "Suhu udara dalam °C, dipakai langsung."],
  ["PRES", "Cuaca", "Tekanan udara dalam hPa, dipakai langsung."],
  ["Iws", "Cuaca", "Akumulasi kecepatan angin, dipakai langsung."],
  ["Is", "Cuaca", "Durasi salju, dipakai langsung."],
  ["Ir", "Cuaca", "Durasi hujan, dipakai langsung."],
  ["PM_2.5_Lag_1", "Riwayat debu", "Kadar 1 jam lalu, dipakai langsung."],
  ["PM_2.5_Lag_3", "Riwayat debu", "Kadar 3 jam lalu, dipakai langsung."],
  ["PM_2.5_Lag_24", "Riwayat debu", "Kadar kemarin (24 jam lalu), dipakai langsung."],
  ["hour_sin", "Waktu", "sin(2π × jam / 24)"],
  ["hour_cos", "Waktu", "cos(2π × jam / 24)"],
  ["month_sin", "Waktu", "sin(2π × bulan / 12)"],
  ["month_cos", "Waktu", "cos(2π × bulan / 12)"],
  ...directions.map(([value, label]): [string, string, string] => [
    `cbwd_${value}`, "Cuaca", `1 untuk ${label.toLowerCase()}, 0 untuk arah lain.`,
  ]),
];

export type Prediction = {
  prediction: number;
  engineered_features: Record<string, number>;
  warnings: string[];
  model_meta: { name: string; sklearn_version: string; timezone: string };
};

export type Run = {
  id: string;
  createdAt: string;
  inputs: Inputs;
  result: Prediction;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isPrediction(value: unknown): value is Prediction {
  return isRecord(value)
    && Number.isFinite(value.prediction)
    && isRecord(value.engineered_features)
    && features.every(([key]) => Number.isFinite((value.engineered_features as Record<string, unknown>)[key]))
    && Array.isArray(value.warnings)
    && value.warnings.every((warning: unknown) => typeof warning === "string")
    && isRecord(value.model_meta)
    && typeof value.model_meta.name === "string"
    && typeof value.model_meta.sklearn_version === "string"
    && typeof value.model_meta.timezone === "string";
}

export function validate(inputs: Inputs): FieldErrors {
  const errors: FieldErrors = {};
  for (const { fields } of groups) {
    for (const { name, min, max, integer } of fields) {
      const value = inputs[name];
      if (!value) {
        errors[name] = "Kolom ini wajib diisi.";
      } else if (name === "date") {
        const date = new Date(`${value}T00:00:00Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")
          || !Number.isFinite(date.getTime()) || !date.toISOString().startsWith(value)) {
          errors[name] = "Masukkan tanggal dengan tahun empat digit.";
        }
      } else if (name === "cbwd") {
        if (!directions.some(([direction]) => direction === value)) {
          errors[name] = "Pilih arah angin.";
        }
      } else {
        const number = Number(value);
        if (!Number.isFinite(number)) errors[name] = "Masukkan angka yang valid.";
        else if (integer && !Number.isInteger(number)) errors[name] = "Isi dengan bilangan bulat.";
        else if (name === "PRES" && number <= 0) errors[name] = "Tekanan harus lebih dari 0.";
        else if (min !== undefined && number < min
          || max !== undefined && number > max) {
          errors[name] = max === undefined ? `Nilai minimum ${min}.` : `Masukkan nilai dari ${min} sampai ${max}.`;
        }
      }
    }
  }
  return errors;
}

export function targetTime({ date, hour }: Inputs) {
  return `${date} ${String(Number(hour)).padStart(2, "0")}:00`;
}

export function formatEstimate(value: number) {
  return value.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}
