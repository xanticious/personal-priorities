import type { AppData } from "../types";

const STORAGE_KEY = "personal-priorities-data";
const CURRENT_VERSION = 2;

export const DEFAULT_APP_DATA: AppData = {
  version: CURRENT_VERSION,
  profiles: [],
};

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { ...DEFAULT_APP_DATA };

    const parsed: unknown = JSON.parse(raw);
    if (!isAppData(parsed)) return { ...DEFAULT_APP_DATA };

    return migrate(parsed);
  } catch {
    return { ...DEFAULT_APP_DATA };
  }
}

export function saveAppData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function clearAppData(): void {
  localStorage.removeItem(STORAGE_KEY);
}

// Type guard for stored data
function isAppData(value: unknown): value is AppData {
  return (
    typeof value === "object" &&
    value !== null &&
    "version" in value &&
    typeof (value as Record<string, unknown>).version === "number" &&
    "profiles" in value &&
    Array.isArray((value as Record<string, unknown>).profiles)
  );
}

// Migrate older schema versions to the current version
function migrate(data: AppData): AppData {
  let current = data;

  // v1 → v2: add schedule field to all priorities
  if (current.version < 2) {
    current = {
      ...current,
      version: 2,
      profiles: current.profiles.map((profile) => ({
        ...profile,
        priorities: profile.priorities.map((priority) => ({
          ...priority,
          schedule: (priority as Record<string, unknown>)["schedule"] ?? {
            type: "single" as const,
            days: [],
            startMinute: 480,
            durationMinutes: 60,
          },
        })),
      })),
    };
  }

  return { ...current, version: CURRENT_VERSION };
}
