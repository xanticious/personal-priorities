/**
 * Deadline marker drawing for the PixiJS timeline.
 * Draws vertical dashed lines with labels in the deadlines row.
 */

import { Graphics, Text, Container } from "pixi.js";
import { ROWS, PIXELS_PER_MIN, PIXELS_PER_DAY, TOTAL_HEIGHT } from "./TimelineRow";
import type { Deadline } from "../../types";

interface DeadlineInstance {
  deadline: Deadline;
  dayIndex: number;
  met: boolean;
}

/**
 * Draw deadline markers into a container.
 * @param instances — resolved deadline instances with met/missed status
 */
export function drawDeadlineMarkers(container: Container, instances: DeadlineInstance[]): void {
  const row = ROWS.deadlines;

  for (const { deadline, dayIndex, met } of instances) {
    const x = dayIndex * PIXELS_PER_DAY + deadline.timeMins * PIXELS_PER_MIN;
    const color = met ? 0x10b981 : 0xf43f5e;

    // Vertical dashed line spanning full timeline height
    const line = new Graphics();
    const dashLen = 4;
    const gapLen = 3;
    let drawY = 0;
    let drawing = true;
    while (drawY < TOTAL_HEIGHT) {
      const segEnd = Math.min(drawY + (drawing ? dashLen : gapLen), TOTAL_HEIGHT);
      if (drawing) {
        line.moveTo(x, drawY).lineTo(x, segEnd).stroke({ color, width: 1, alpha: 0.6 });
      }
      drawY = segEnd;
      drawing = !drawing;
    }
    container.addChild(line);

    // Label above the deadline row
    const labelText = formatDeadlineLabel(deadline);
    const label = new Text({
      text: labelText,
      style: {
        fontSize: 8,
        fill: met ? "#10b981" : "#f43f5e",
        fontFamily: "Inter, sans-serif",
        fontWeight: "bold",
      },
    });
    label.x = x + 3;
    label.y = row.y + 2;
    label.eventMode = "none";
    container.addChild(label);
  }
}

/**
 * Resolve which days a deadline applies to, and whether it was met.
 * Returns an array of DeadlineInstance.
 */
export function resolveDeadlineInstances(
  deadlines: Deadline[],
  missedDeadlines: { deadlineId: string; dayIndex: number }[],
): DeadlineInstance[] {
  const instances: DeadlineInstance[] = [];

  // For each missed deadline, emit an instance; we show up to first N per deadline
  // to avoid crowding. Show all missed + sampled met ones.
  const missedByDeadline = new Map<string, number[]>();
  for (const m of missedDeadlines) {
    if (!missedByDeadline.has(m.deadlineId)) missedByDeadline.set(m.deadlineId, []);
    missedByDeadline.get(m.deadlineId)!.push(m.dayIndex);
  }

  for (const [deadlineId, days] of missedByDeadline) {
    const dl = deadlines.find((d) => d.id === deadlineId);
    if (!dl) continue;
    for (const dayIndex of days) {
      instances.push({ deadline: dl, dayIndex, met: false });
    }
  }

  return instances;
}

function formatDeadlineLabel(deadline: Deadline): string {
  const h = Math.floor(deadline.timeMins / 60);
  const m = deadline.timeMins % 60;
  const ampm = h < 12 ? "am" : "pm";
  const hour = h % 12 || 12;
  const timeStr = m === 0 ? `${hour}${ampm}` : `${hour}:${String(m).padStart(2, "0")}${ampm}`;
  return `${timeStr} ${deadline.name}`;
}
