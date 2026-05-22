/**
 * Timeline axis drawing: day labels and hour tick marks.
 */

import { Graphics, Text, Container } from "pixi.js";
import { ROWS, PIXELS_PER_DAY, PIXELS_PER_HOUR, TOTAL_DAYS } from "./TimelineRow";

// Jan 1, 2026 = Thursday
const JAN_1_DOW = 4;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
interface DayLabel {
  dayIndex: number;
  dayName: string;
  dayOfMonth: number;
  monthName: string;
  isFirstOfMonth: boolean;
}

function buildDayLabels(): DayLabel[] {
  const labels: DayLabel[] = [];
  let month = 0;
  let dayOfMonth = 1;
  const monthStarts = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

  for (let i = 0; i < TOTAL_DAYS; i++) {
    // Advance month
    while (month < 11 && i >= monthStarts[month + 1]) month++;
    dayOfMonth = i - monthStarts[month] + 1;

    labels.push({
      dayIndex: i,
      dayName: DAY_NAMES[(JAN_1_DOW + i) % 7],
      dayOfMonth,
      monthName: MONTH_NAMES[month],
      isFirstOfMonth: dayOfMonth === 1,
    });
  }
  return labels;
}

const DAY_LABELS = buildDayLabels();

/**
 * Draw the axis row into a container.
 * Draws hour tick lines + day labels.
 * Call once and add the container to the stage.
 */
export function drawTimelineAxis(container: Container): void {
  const row = ROWS.axis;
  const y = row.y;
  const h = row.h;

  // Background separator line at top of axis
  const sep = new Graphics();
  sep
    .moveTo(0, y)
    .lineTo(TOTAL_DAYS * PIXELS_PER_DAY, y)
    .stroke({ color: 0x2e2e4a, width: 1 });
  container.addChild(sep);

  // Hour tick lines (every hour)
  for (let dayIndex = 0; dayIndex < TOTAL_DAYS; dayIndex++) {
    const dayX = dayIndex * PIXELS_PER_DAY;

    for (let hour = 0; hour < 24; hour++) {
      const x = dayX + hour * PIXELS_PER_HOUR;
      const isMidnight = hour === 0;
      const isNoon = hour === 12;
      const tickH = isMidnight ? h * 0.7 : isNoon ? h * 0.5 : h * 0.3;
      const color = isMidnight ? 0x4a4a6a : 0x2e2e4a;

      const tick = new Graphics();
      tick
        .moveTo(x, y)
        .lineTo(x, y + tickH)
        .stroke({ color, width: isMidnight ? 1 : 0.5 });
      container.addChild(tick);

      // Hour label at 6am and every 6 hours (avoid clutter)
      if (hour % 6 === 0 && hour !== 0) {
        const label = new Text({
          text: `${hour % 12 || 12}${hour < 12 ? "a" : "p"}`,
          style: { fontSize: 8, fill: "#6666aa", fontFamily: "Inter, sans-serif" },
        });
        label.x = x + 2;
        label.y = y + 2;
        label.eventMode = "none";
        container.addChild(label);
      }
    }

    // Day label centered under the day span
    const info = DAY_LABELS[dayIndex];
    const labelText = info.isFirstOfMonth
      ? `${info.dayName} ${info.monthName} ${info.dayOfMonth}`
      : `${info.dayName} ${info.dayOfMonth}`;

    const dayLabel = new Text({
      text: labelText,
      style: {
        fontSize: info.isFirstOfMonth ? 10 : 9,
        fill: info.isFirstOfMonth ? "#aaaacc" : "#666688",
        fontWeight: info.isFirstOfMonth ? "bold" : "normal",
        fontFamily: "Inter, sans-serif",
      },
    });
    dayLabel.x = dayX + PIXELS_PER_DAY / 2 - dayLabel.width / 2;
    dayLabel.y = y + h * 0.35;
    dayLabel.eventMode = "none";
    container.addChild(dayLabel);
  }
}
