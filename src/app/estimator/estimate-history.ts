import { useMemo, useSyncExternalStore } from "react";
import { emptyInputs, isPrediction, isRecord, type Run } from "./estimate-data";

const storageKey = "aeris.estimation-history.v1";
const changed = "aeris-history-change";
const limit = 20;
let sessionHistory: string | undefined;

function read() {
  return sessionHistory ?? window.localStorage.getItem(storageKey) ?? "[]";
}

function snapshot() {
  try {
    return read();
  } catch {
    return "[]";
  }
}

function subscribe(update: () => void) {
  window.addEventListener(changed, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(changed, update);
    window.removeEventListener("storage", update);
  };
}

function decode(raw: string): Run[] {
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter((run: unknown): run is Run => {
      if (!isRecord(run) || typeof run.id !== "string" || typeof run.createdAt !== "string"
        || !Number.isFinite(Date.parse(run.createdAt)) || !isRecord(run.inputs)) return false;
      const inputs = run.inputs;
      return Object.keys(emptyInputs).every((key) => typeof inputs[key] === "string")
        && isPrediction(run.result);
    }).slice(0, limit);
  } catch {
    return [];
  }
}

export function useEstimateHistory() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => decode(raw), [raw]);
}

export function updateEstimateHistory(update: (runs: Run[]) => Run[]) {
  const next = JSON.stringify(update(decode(snapshot())).slice(0, limit));
  let saved = true;
  try {
    window.localStorage.setItem(storageKey, next);
    sessionHistory = undefined;
  } catch {
    sessionHistory = next;
    saved = false;
  }
  window.dispatchEvent(new Event(changed));
  return saved;
}
