/**
 * Event bar drawing functions for the PixiJS timeline.
 */

import { Graphics, Text, Container } from "pixi.js";
import type { ActualEvent, PlannedEvent, EventType } from "../../types";
import { ROWS, PIXELS_PER_MIN, PIXELS_PER_DAY, toX } from "./TimelineRow";

const BAR_PADDING_Y = 6;
const MIN_LABEL_WIDTH = 50;

/** Draw actual event bars into a container. */
export function drawActualEvents(
  container: Container,
  actualEvents: ActualEvent[],
  eventTypeMap: Map<string, EventType>,
): void {
  const row = ROWS.eventsActual;
  const barH = row.h - BAR_PADDING_Y * 2;
  const barY = row.y + BAR_PADDING_Y;

  for (const evt of actualEvents) {
    if (evt.wasSkipped) continue;
    const et = eventTypeMap.get(evt.eventTypeId);
    if (!et) continue;

    const x = toX(evt.dayIndex, evt.startMins);
    const w = Math.max(2, evt.durationMins * PIXELS_PER_MIN);
    const colorHex = parseInt(et.color.replace("#", ""), 16);

    const bar = new Graphics();

    if (evt.eventTypeId === "stress-event") {
      // Striped red pattern for stress events
      bar.rect(x, barY, w, barH).fill({ color: 0xf43f5e, alpha: 0.9 });
    } else {
      const alpha = evt.wasShortened ? 0.7 : 0.9;
      bar.rect(x, barY, w, barH).fill({ color: colorHex, alpha });
    }

    container.addChild(bar);

    // Label if wide enough
    if (w >= MIN_LABEL_WIDTH) {
      const label = new Text({
        text: et.name,
        style: {
          fontSize: 10,
          fill: "#ffffff",
          fontFamily: "Inter, sans-serif",
        },
      });
      label.x = x + 4;
      label.y = barY + (barH - 10) / 2;
      label.eventMode = "none";
      container.addChild(label);
    }
  }
}

/** Draw planned event bars into a container. */
export function drawPlannedEvents(
  container: Container,
  plannedEvents: PlannedEvent[],
  eventTypeMap: Map<string, EventType>,
): void {
  const row = ROWS.eventsPlanned;
  const barH = row.h - BAR_PADDING_Y * 2;
  const barY = row.y + BAR_PADDING_Y;

  // We need to expand planned events into actual day instances
  // For simplicity, we draw them based on their expected values
  for (let dayIndex = 0; dayIndex < 365; dayIndex++) {
    const dayOfWeek = (4 + dayIndex) % 7; // Jan 1, 2026 = Thursday = 4

    for (const pe of plannedEvents) {
      const et = eventTypeMap.get(pe.eventTypeId);
      if (!et || et.priority === "system") continue;

      // Only show weekdays patterns for rendering (skip complex patterns)
      if (pe.dayPattern.type !== "weekdays") continue;
      if (!(pe.dayPattern.days as number[]).includes(dayOfWeek)) continue;

      const startMins = pe.plannedStart.baseMins;
      const durationMins = getDurationExpected(pe);

      const x = dayIndex * PIXELS_PER_DAY + startMins * PIXELS_PER_MIN;
      const w = Math.max(2, durationMins * PIXELS_PER_MIN);
      const colorHex = parseInt(et.color.replace("#", ""), 16);

      const bar = new Graphics();
      bar.rect(x, barY, w, barH).fill({ color: colorHex, alpha: 0.4 });
      container.addChild(bar);

      if (w >= MIN_LABEL_WIDTH) {
        const label = new Text({
          text: et.name,
          style: {
            fontSize: 10,
            fill: "rgba(255,255,255,0.6)",
            fontFamily: "Inter, sans-serif",
          },
        });
        label.x = x + 4;
        label.y = barY + (barH - 10) / 2;
        label.eventMode = "none";
        container.addChild(label);
      }
    }
  }
}

function getDurationExpected(pe: PlannedEvent): number {
  const spec = pe.plannedDuration.distribution;
  let val: number;
  switch (spec.type) {
    case "gaussian":
    case "skewedNormal":
      val = spec.mean;
      break;
    case "uniform":
      val = (spec.min + spec.max) / 2;
      break;
    case "fixed":
      val = spec.value;
      break;
  }
  return Math.max(pe.plannedDuration.minMins, Math.min(pe.plannedDuration.maxMins, val));
}
