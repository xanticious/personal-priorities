export interface AppData {
  version: number; // schema version for future migrations
  profiles: Profile[];
}

export interface Profile {
  id: string;
  name: string;
  categories: Category[];
  priorities: Priority[];
  scenarios: Scenario[];
  createdAt: string; // ISO 8601
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export interface Priority {
  id: string;
  name: string;
  categoryId: string | null;
  energyDelta: number; // -100 to +100 per hour of activity
  // negative = draining, positive = restoring
  energyLabel: "very-draining" | "draining" | "neutral" | "restoring" | "very-restoring";
  order: number;
  isPreloaded: boolean; // preloaded defaults can be renamed/deleted but flagged
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  type: "actual" | "desired";
  startingEnergy: number; // 0–100, default 80
  timeBlocks: TimeBlock[];
  createdAt: string; // ISO 8601
}

export interface TimeBlock {
  id: string;
  priorityId: string;
  day: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday
  startMinute: number; // minutes from midnight, multiple of 15
  durationMinutes: number; // multiple of 15
}
