"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  concentrationUnit, directions, emptyInputs, example, features, formatEstimate, groups,
  isPrediction, isRecord, targetTime, validate,
  type FieldErrors, type FieldName, type Inputs, type Run,
} from "./estimate-data";
import { updateEstimateHistory, useEstimateHistory } from "./estimate-history";
import styles from "./estimator.module.css";

const presets: [string, Inputs, string][] = [
  ["Cerah & Berangin", { ...example, TEMP: "22", DEWP: "4", Is: "0", Iws: "85", "PM_2.5_Lag_1": "18", "PM_2.5_Lag_3": "22", "PM_2.5_Lag_24": "24" }, "M2 8h13a3 3 0 1 0-3-3M3 13h16M5 18h9a2 2 0 1 1-2 2"],
  ["Mendung Santai", { ...example, TEMP: "12", DEWP: "10", Is: "0", Iws: "8", "PM_2.5_Lag_1": "82", "PM_2.5_Lag_3": "75", "PM_2.5_Lag_24": "80" }, "M6 18a5 5 0 1 1 0-10 6 6 0 0 1 11 1 4.5 4.5 0 1 1 1 9Z"],
  ["Kabut Pekat — Beijing 2010", example, "M3 7h18M5 12h14M2 17h18"],
];

export default function Estimator() {
  const [inputs, setInputs] = useState<Inputs>(emptyInputs);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<{ run: Run; revision: number }>();
  const [baseline, setBaseline] = useState<Run>();
  const [requestError, setRequestError] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [revision, setRevision] = useState(0);
  const pending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const history = useEstimateHistory();
  const outdated = result !== undefined && result.revision !== revision;

  function edit(name: FieldName, value: string) {
    setRevision((current) => current + 1);
    const next = { ...inputs, [name]: value };
    setInputs(next);
    setErrors((previous) => previous[name] ? { ...previous, [name]: validate(next)[name] } : previous);
    setNotice("");
  }

  function replaceInputs(next: Inputs, message: string, focus = false) {
    if (Object.entries(next).some(([name, value]) => inputs[name as FieldName] !== value)) {
      setRevision((current) => current + 1);
    }
    setInputs(next);
    setErrors({});
    setRequestError("");
    setNotice(message);
    if (focus) form.current?.querySelector<HTMLInputElement>("#estimate-date")?.focus();
  }

  function reset() {
    replaceInputs(emptyInputs, "Input dikosongkan.");
    setResult(undefined);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const invalid = validate(inputs);
    const firstInvalid = Object.keys(invalid)[0];
    setErrors(invalid);
    setNotice("");
    if (firstInvalid) {
      setNotice("Periksa kolom yang ditandai sebelum menghitung.");
      const field = event.currentTarget.elements.namedItem(firstInvalid);
      if (field instanceof HTMLElement) field.focus();
      return;
    }

    pending.current = true;
    setLoading(true);
    setRequestError("");
    const submittedRevision = revision;
    const body = Object.fromEntries(Object.entries(inputs).map(([key, value]) => [
      key, key === "date" || key === "cbwd" ? value : Number(value),
    ]));

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
      const payload: unknown = await response.json().catch(() => undefined);
      if (!response.ok) {
        setRequestError(isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : "Layanan estimasi belum tersedia. Coba lagi.");
        return;
      }
      if (!isPrediction(payload)) {
        setRequestError("Hasil belum lengkap. Coba hitung lagi.");
        return;
      }
      const run = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), inputs, result: payload };
      setResult({ run, revision: submittedRevision });
      setStorageAvailable(updateEstimateHistory((runs) => [run, ...runs]));
    } catch (error) {
      setRequestError(error instanceof DOMException && error.name === "TimeoutError"
        ? "Perhitungan terlalu lama. Coba lagi."
        : "Layanan estimasi belum terhubung. Coba lagi.");
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      <div className={styles.workspace}>
        <form ref={form} className={styles.form} onSubmit={submit} noValidate>
          <div className="mb-6 flex flex-wrap gap-2">{presets.map(([label, values, path]) => <button type="button" key={label} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-secondary" onClick={() => replaceInputs(values, "Skenario terpasang. Tinggal klik Hitung Estimasi.")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d={path} /></svg>{label}</button>)}</div>
          {notice && <p role="status" className="mb-4 rounded-2xl bg-surface-secondary p-3">{notice}</p>}
          {groups.map(({ label, description, fields }) => (
            <fieldset key={label} className={styles.group}>
              <legend>{label}</legend>
              {description && <p className={styles.groupNote}>{description}</p>}
              <div className={styles.fields}>
                {fields.map(({ name, label, tip, unit, min, max, integer }) => {
                  const id = `estimate-${name}`;
                  const error = errors[name];
                  const control = {
                    id, name, value: inputs[name], required: true,
                    "aria-invalid": error ? true : undefined,
                    "aria-describedby": [`${id}-tip`, unit && `${id}-unit`, error && `${id}-error`].filter(Boolean).join(" "),
                    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => edit(name, event.target.value),
                  };
                  return (
                    <div className={styles.field} key={name}>
                      <label htmlFor={id}>{label}</label>
                      <details className={styles.tip} name="estimator-field-help">
                        <summary aria-label={`Petunjuk untuk ${label}`}>?</summary>
                        <p id={`${id}-tip`}>{tip}</p>
                      </details>
                      <div className={styles.control}>
                        {name === "cbwd" ? (
                          <select {...control}>
                            <option value="">Pilih arah</option>
                            {directions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                          </select>
                        ) : (
                          <input {...control} type={name === "date" ? "date" : "number"} min={min} max={max}
                            step={name === "date" || integer ? undefined : "any"} />
                        )}
                        {unit && <span className="metric" id={`${id}-unit`}>{unit}</span>}
                      </div>
                      {error && <p id={`${id}-error`} className={styles.fieldError}>{error}</p>}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className={styles.actions}>
            <button className={styles.primary} type="submit" disabled={loading}>
              {loading ? "Menghitung…" : "Hitung Estimasi"}
            </button>
            <button className={styles.textButton} type="button" disabled={loading} onClick={reset}>Kosongkan</button>
          </div>
          <p className={styles.formNote}>Skenario kabut memakai catatan historis Beijing. Dua skenario lainnya adalah simulasi.</p>
          
        </form>

        <section className={styles.result} aria-labelledby="estimate-result">
          <div className={styles.resultHeading}>
            <h2 id="estimate-result">Estimasi PM2.5</h2>
            {outdated && <span className={styles.outdated}>Input berubah — hitung ulang</span>}
          </div>
          {requestError && <p className={styles.requestError} role="alert">{requestError}</p>}
          <div role="status" aria-atomic="true">
            {loading ? (
              <p className={styles.resultMessage}>Sebentar, model sedang menghitung…</p>
            ) : result ? (
              <>
                <p className={`metric ${styles.prediction}`}>
                  {formatEstimate(result.run.result.prediction)} <span>{concentrationUnit}</span>
                </p>
                {outdated && <p className={styles.resultNote}>Hasil ini memakai kondisi sebelumnya.</p>}
                <Gauge value={result.run.result.prediction} />
                <dl className={styles.resultDetails}>
                  <div><dt>Waktu pengamatan</dt><dd className="metric">{targetTime(result.run.inputs)} (UTC+8)</dd></div>
                  <div><dt>Model</dt><dd>{result.run.result.model_meta.name}</dd></div>
                  <div><dt>Rata-rata selisih data uji</dt><dd className="metric">11.86 {concentrationUnit}</dd></div>
                </dl>
                <p className={styles.resultNote}>Angka ini merangkum selisih absolut rata-rata pada data uji Beijing. Rentang ketidakpastian tiap estimasi belum dikalibrasi.</p>
                {result.run.result.warnings.length > 0 && (
                  <ul className={styles.warnings} aria-label="Model warnings">
                    {result.run.result.warnings.map((warning) => <li key={warning}>{({ "Dew point exceeds air temperature.": "Titik embun melebihi suhu udara.", "The model returned a negative PM2.5 estimate.": "Model menghasilkan estimasi negatif.", "Date is outside the model\u0027s 2010–2014 data period.": "Tanggal di luar periode data 2010–2014." } as Record<string, string>)[warning] ?? warning}</li>)}
                  </ul>
                )}
              </>
            ) : !requestError && (
              <p className={styles.resultMessage}>Pilih skenario atau isi kondisi cuaca, lalu klik Hitung Estimasi.</p>
            )}
          </div>
        </section>
      </div>

      <details className={styles.inspector}>
        <summary>Intip 17 Fitur Model</summary>
        {result ? (
          <div className={styles.tableFrame} tabIndex={0} role="region" aria-label="Engineered features table">
            <table>
              <thead><tr><th scope="col">Fitur</th><th scope="col">Nilai persis</th><th scope="col">Kelompok</th><th scope="col">Pengolahan</th></tr></thead>
              <tbody>
                {features.map(([name, source, encoding]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th><td>{String(result.run.result.engineered_features[name])}</td>
                    <td>{source}</td><td>{encoding}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={styles.groupNote}>Hitung estimasi untuk melihat 17 fitur yang dibaca model.</p>}
      </details>

      <details className={styles.extension}><summary>Adu Dua Skenario</summary>
        
        <p className={styles.groupNote}>Simpan hasil awal, ubah kondisi cuaca, lalu lihat selisih estimasinya.</p>
        <div className={styles.actions}>
          <button className={styles.secondary} type="button" disabled={!result || loading || outdated || baseline?.id === result?.run.id}
            onClick={() => {
              if (result) {
                setBaseline(result.run);
                setNotice("Pembanding tersimpan.");
              }
            }}>
            {baseline ? "Ganti pembanding" : "Simpan pembanding"}
          </button>
          {baseline && (
            <button className={styles.secondary} type="button"
              onClick={() => replaceInputs(baseline.inputs, "Input pembanding tersalin. Ubah nilainya, lalu hitung lagi.", true)}>
              Salin input pembanding
            </button>
          )}
        </div>
        {baseline && <Comparison baseline={baseline} scenario={result?.run} outdated={outdated} />}
      </details>

      <details className={styles.extension}><summary>Riwayat Cek</summary>
        <div className={styles.historyHeading}>
          
          {history.length > 0 && (
            <button className={styles.textButton} type="button" onClick={() => setStorageAvailable(updateEstimateHistory(() => []))}>
              Hapus semua
            </button>
          )}
        </div>
        <p className={styles.groupNote}>Browser ini menyimpan hingga 20 estimasi terakhir.</p>
        {!storageAvailable && <p role="status">Penyimpanan browser belum tersedia. Riwayat sementara ada di halaman ini.</p>}
        {history.length === 0 ? <p className={styles.emptyHistory}>Belum ada estimasi tersimpan.</p> : (
          <ul className={styles.historyList}>
            {history.map((run) => (
              <li key={run.id}>
                <div className={styles.historyRun}>
                  <strong className="metric">{formatEstimate(run.result.prediction)} {concentrationUnit}</strong>
                  <span className="metric">{targetTime(run.inputs)} (UTC+8)</span>
                  <span>Suhu {run.inputs.TEMP} °C · Tekanan {run.inputs.PRES} hPa · Angin {run.inputs.cbwd}</span>
                  <time dateTime={run.createdAt}>Dihitung pada {run.createdAt.slice(0, 16).replace("T", " ")} UTC</time>
                </div>
                <div className={styles.actions}>
                  <button className={styles.secondary} type="button"
                    onClick={() => replaceInputs(run.inputs, "Input dari riwayat sudah terpasang.", true)}>Pakai input</button>
                  <button className={styles.textButton} type="button" aria-label={`Hapus estimasi untuk ${targetTime(run.inputs)}. Disimpan pada ${run.createdAt}.`}
                    onClick={() => setStorageAvailable(updateEstimateHistory((runs) => runs.filter(({ id }) => id !== run.id)))}>Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </details>
    </>
  );
}

function Comparison({ baseline, scenario, outdated }: { baseline: Run; scenario?: Run; outdated: boolean }) {
  const comparison = scenario && scenario.id !== baseline.id ? scenario : undefined;
  const previous = baseline.result.prediction;
  const change = comparison ? comparison.result.prediction - previous : undefined;
  const percent = change !== undefined && previous !== 0 ? change / previous * 100 : undefined;

  return (
    <>
      <dl className={styles.comparison}>
        <div>
          <dt>Pembanding</dt>
          <dd className="metric">{formatEstimate(previous)} {concentrationUnit}</dd>
          <dd className={styles.groupNote}>{targetTime(baseline.inputs)} (UTC+8)</dd>
        </div>
        <div>
          <dt>Skenario{comparison && outdated ? " (input berubah)" : ""}</dt>
          <dd className={comparison ? "metric" : styles.groupNote}>
            {comparison ? `${formatEstimate(comparison.result.prediction)} ${concentrationUnit}` : "Hitung estimasi baru untuk membandingkan."}
          </dd>
          {comparison && <dd className={styles.groupNote}>{targetTime(comparison.inputs)} (UTC+8)</dd>}
        </div>
      </dl>
      {change !== undefined && (
        <p className={styles.change}>
          Selisih dari pembanding <strong className="metric">{change > 0 ? "+" : ""}{formatEstimate(change)} {concentrationUnit}</strong>
          {percent !== undefined && <span className="metric"> ({percent > 0 ? "+" : ""}{formatEstimate(percent)}%)</span>}
        </p>
      )}
    </>
  );
}

function Gauge({ value }: { value: number }) {
  const [threshold, setThreshold] = useState(150);
  return <div className="my-4 rounded-2xl bg-white/10 p-4">
    <p>{value < 0 ? "Perhitungan linear berada di bawah nol untuk kombinasi ini." : value > 150 ? "Estimasi ini masuk rentang di atas 150 µg/m³ pada analisis Beijing." : "Estimasi ini masuk rentang hingga 150 µg/m³ pada analisis Beijing."}</p>
    <div className="relative my-3 h-2 rounded-full bg-white/30"><span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" style={{left: Math.min(100, Math.max(0, value / 3)) + "%"}} /></div>
    <div className="metric flex justify-between text-xs"><span>0</span><span>300+ µg/m³</span></div>
    <label className="mt-3 block text-sm">Geser patokan pembanding ({threshold} µg/m³)<input className="block w-full" type="range" min="0" max="300" value={threshold} onChange={event => setThreshold(Number(event.target.value))} /></label>
    <p className="text-xs">Estimasi {value === threshold ? "sama dengan" : value > threshold ? "di atas" : "di bawah"} patokan.</p>
  </div>;
}
