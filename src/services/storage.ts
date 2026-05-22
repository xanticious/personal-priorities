import type { SimulationResult } from "../types";

const STORAGE_KEY = "personal-priorities-sim-result";

export function loadSimulationResult(): SimulationResult | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    return JSON.parse(raw) as SimulationResult;
  } catch {
    return null;
  }
}

export function saveSimulationResult(result: SimulationResult): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
}

export function clearSimulationResult(): void {
  localStorage.removeItem(STORAGE_KEY);
}
