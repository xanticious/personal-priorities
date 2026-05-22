/**
 * Deadline definitions — hard time constraints anchored to fixed clock times.
 */

import type { Deadline } from "../types";

export const DEADLINES: Deadline[] = [
  // Work must start by 9:30 am on weekdays
  {
    id: "dl-work-start",
    name: "Work Start by 9:30am",
    dayPattern: { type: "weekdays", days: [1, 2, 3, 4, 5] },
    timeMins: 9 * 60 + 30, // 9:30 am
    condition: { type: "beAt", eventTypeId: "work" },
    penaltyScale: 1.0,
  },
  // 6 hours of work must be complete by 4 pm on weekdays
  {
    id: "dl-work-hours",
    name: "6h Work Done by 4pm",
    dayPattern: { type: "weekdays", days: [1, 2, 3, 4, 5] },
    timeMins: 16 * 60, // 4:00 pm
    condition: { type: "accumulatedHours", eventTypeId: "work", hours: 6 },
    penaltyScale: 1.5,
  },
  // Church meetings start by 10:15 am on Sundays
  {
    id: "dl-church-start",
    name: "Church by 10:15am",
    dayPattern: { type: "weekdays", days: [0] },
    timeMins: 10 * 60 + 15,
    condition: { type: "beAt", eventTypeId: "church-meetings" },
    penaltyScale: 0.8,
  },
  // Sleep before 1 am to avoid burnout spiral
  {
    id: "dl-sleep-by-1am",
    name: "Asleep by 1am",
    dayPattern: { type: "weekdays", days: [0, 1, 2, 3, 4, 5, 6] },
    timeMins: 25 * 60, // 1:00 am next day (25 hours in)
    condition: { type: "beAt", eventTypeId: "sleep" },
    penaltyScale: 2.0,
  },
];
