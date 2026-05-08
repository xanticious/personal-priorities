import type { Category, Priority, Profile } from "../types";

function generateId(): string {
  return crypto.randomUUID();
}

export function deriveEnergyLabel(delta: number): Priority["energyLabel"] {
  if (delta <= -40) return "very-draining";
  if (delta < 0) return "draining";
  if (delta === 0) return "neutral";
  if (delta <= 40) return "restoring";
  return "very-restoring";
}

export const ENERGY_COLORS: Record<Priority["energyLabel"], string> = {
  "very-draining": "#F43F5E",
  draining: "#FB923C",
  neutral: "#94A3B8",
  restoring: "#60A5FA",
  "very-restoring": "#34D399",
};

export const ENERGY_LABEL_TEXT: Record<Priority["energyLabel"], string> = {
  "very-draining": "Very Draining",
  draining: "Draining",
  neutral: "Neutral",
  restoring: "Restoring",
  "very-restoring": "Very Restoring",
};

const DEFAULT_CATEGORIES_WITH_PRIORITIES: Array<{
  category: string;
  priorities: Array<{ name: string; energyDelta: number }>;
}> = [
  {
    category: "Sleep & Rest",
    priorities: [
      { name: "Sleep", energyDelta: 60 },
      { name: "Nap", energyDelta: 35 },
    ],
  },
  {
    category: "Meals",
    priorities: [
      { name: "Breakfast", energyDelta: 5 },
      { name: "Lunch", energyDelta: 5 },
      { name: "Dinner", energyDelta: 5 },
    ],
  },
  {
    category: "Household",
    priorities: [
      { name: "Dishes", energyDelta: -15 },
      { name: "Laundry", energyDelta: -15 },
      { name: "House Cleaning", energyDelta: -20 },
      { name: "Home Maintenance", energyDelta: -25 },
      { name: "Yard Maintenance", energyDelta: -20 },
    ],
  },
  {
    category: "Work",
    priorities: [{ name: "Job", energyDelta: -35 }],
  },
  {
    category: "Health",
    priorities: [
      { name: "Exercise", energyDelta: 25 },
      { name: "Self-Care", energyDelta: 20 },
      { name: "Meditation", energyDelta: 30 },
    ],
  },
  {
    category: "Personal Growth",
    priorities: [
      { name: "Religion", energyDelta: 15 },
      { name: "Hobby #1", energyDelta: 20 },
      { name: "Hobby #2", energyDelta: 20 },
    ],
  },
];

export function createDefaultProfile(name: string): Profile {
  const categories: Category[] = [];
  const priorities: Priority[] = [];
  let priorityOrder = 0;

  DEFAULT_CATEGORIES_WITH_PRIORITIES.forEach((group, catOrder) => {
    const categoryId = generateId();
    categories.push({
      id: categoryId,
      name: group.category,
      order: catOrder,
    });

    group.priorities.forEach((p) => {
      priorities.push({
        id: generateId(),
        name: p.name,
        categoryId,
        energyDelta: p.energyDelta,
        energyLabel: deriveEnergyLabel(p.energyDelta),
        order: priorityOrder++,
        isPreloaded: true,
        schedule: { type: "single", days: [], startMinute: 480, durationMinutes: 60 },
      });
    });
  });

  return {
    id: generateId(),
    name,
    categories,
    priorities,
    scenarios: [],
    createdAt: new Date().toISOString(),
  };
}
