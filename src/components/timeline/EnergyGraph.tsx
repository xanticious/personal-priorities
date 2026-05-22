/**
 * Energy line graph drawing for PixiJS timeline.
 * Draws 4 colored lines (Physical / Mental / Spiritual / Social) over the energy trace.
 */

import { Graphics, Container } from "pixi.js";
import {
  ROWS,
  PIXELS_PER_SLOT,
  DIM_COLORS,
  DIMENSIONS,
  energyToY,
  TOTAL_DAYS,
} from "./TimelineRow";
import { SLOTS_PER_DAY } from "../../services/energyCalc";

const TOTAL_SLOTS = TOTAL_DAYS * SLOTS_PER_DAY;

// Line dash lengths for color-blind accessibility: solid, dashed, dotted, dash-dot
const LINE_STYLES: Array<{ dash: number[]; width: number }> = [
  { dash: [], width: 1.5 }, // physical — solid
  { dash: [4, 3], width: 1.5 }, // mental — dashed
  { dash: [1, 2], width: 1.5 }, // spiritual — dotted
  { dash: [5, 3, 1, 3], width: 1.5 }, // social — dash-dot
];

/**
 * Draw the actual energy graph (bright, solid) into a container.
 * @param energyTrace — 35,040-slot × 4-dimension array
 */
export function drawActualEnergyGraph(container: Container, energyTrace: number[][]): void {
  drawEnergyGraph(container, energyTrace, ROWS.energyActual, 1.0, false);
}

/**
 * Draw the planned energy graph (faded, dashed overlay) into a container.
 */
export function drawPlannedEnergyGraph(container: Container, plannedTrace: number[][]): void {
  drawEnergyGraph(container, plannedTrace, ROWS.energyPlanned, 0.35, true);
}

function drawEnergyGraph(
  container: Container,
  trace: number[][],
  row: { y: number; h: number },
  alpha: number,
  faded: boolean,
): void {
  const { y: rowY, h: rowH } = row;

  // Draw 20% danger zone fill
  if (!faded) {
    for (let d = 0; d < 4; d++) {
      const dangerY = energyToY(rowY, rowH, 20);
      const danger = new Graphics();
      danger.rect(0, dangerY, TOTAL_SLOTS * PIXELS_PER_SLOT, rowY + rowH - dangerY).fill({
        color: 0xf43f5e,
        alpha: 0.06,
      });
      container.addChild(danger);
    }
  }

  // Draw each dimension line
  for (let d = 0; d < 4; d++) {
    const dim = DIMENSIONS[d];
    const color = DIM_COLORS[dim];
    const style = LINE_STYLES[d];

    const g = new Graphics();
    g.alpha = alpha;

    // Build polyline points
    let firstPoint = true;
    let pathStarted = false;

    for (let slot = 0; slot < TOTAL_SLOTS; slot++) {
      const val = trace[slot]?.[d] ?? 0;
      const x = slot * PIXELS_PER_SLOT;
      const y = energyToY(rowY, rowH, val);

      if (firstPoint) {
        g.moveTo(x, y);
        firstPoint = false;
        pathStarted = true;
      } else {
        g.lineTo(x, y);
      }
    }

    if (pathStarted) {
      g.stroke({
        color,
        width: style.width,
        // PixiJS v8 doesn't have native dash support in the stroke shorthand;
        // We approximate by drawing segments
      });
    }

    container.addChild(g);
  }
}

/**
 * For color-blind accessibility, draw dashed lines by segmenting manually.
 * Uses PIXELS_PER_SLOT granularity to avoid per-pixel iteration.
 */
export function drawEnergyGraphDashed(
  container: Container,
  trace: number[][],
  row: { y: number; h: number },
  alpha: number,
): void {
  const { y: rowY, h: rowH } = row;

  for (let d = 0; d < 4; d++) {
    const dim = DIMENSIONS[d];
    const color = DIM_COLORS[dim];
    const style = LINE_STYLES[d];

    if (style.dash.length === 0) {
      // Solid line — draw directly
      const g = new Graphics();
      g.alpha = alpha;
      for (let slot = 0; slot < TOTAL_SLOTS; slot++) {
        const val = trace[slot]?.[d] ?? 0;
        const x = slot * PIXELS_PER_SLOT;
        const y = energyToY(rowY, rowH, val);
        if (slot === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke({ color, width: style.width });
      container.addChild(g);
    } else {
      // Segmented dashes
      const dashOn = style.dash[0];
      const dashOff = style.dash[1];
      const period = dashOn + dashOff;
      const g = new Graphics();
      g.alpha = alpha;

      let inDash = true;
      let dashPos = 0;

      for (let slot = 1; slot < TOTAL_SLOTS; slot++) {
        const prev = trace[slot - 1]?.[d] ?? 0;
        const curr = trace[slot]?.[d] ?? 0;
        const x0 = (slot - 1) * PIXELS_PER_SLOT;
        const y0 = energyToY(rowY, rowH, prev);
        const x1 = slot * PIXELS_PER_SLOT;
        const y1 = energyToY(rowY, rowH, curr);

        if (inDash) {
          g.moveTo(x0, y0).lineTo(x1, y1);
        }

        dashPos = (dashPos + PIXELS_PER_SLOT) % period;
        inDash = dashPos < dashOn;
      }

      g.stroke({ color, width: style.width });
      container.addChild(g);
    }
  }
}
