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

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

export interface PrioritySchedule {
  type: "single" | "recurring";
  /** Days of the week this recurs on. Only meaningful when type is "recurring". */
  days: DayOfWeek[];
  /** Minutes from midnight (0–1439). Used as the starting time when auto-inserting. */
  startMinute: number;
  /** Duration in minutes for auto-inserted time blocks. */
  durationMinutes: number;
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
  schedule: PrioritySchedule;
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
