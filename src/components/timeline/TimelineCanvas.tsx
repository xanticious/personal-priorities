/**
 * TimelineCanvas — PixiJS-backed 6-row timeline visualization.
 *
 * Layout (top to bottom):
 *   Actual Energy Graph
 *   Actual Events
 *   Deadlines
 *   Planned Events
 *   Planned Energy Graph
 *   Timeline Axis
 */

import { useEffect, useRef, useCallback } from "react";
import { Application, Container, Graphics } from "pixi.js";
import type { SimulationResult } from "../../types";
import { PLANNED_EVENTS } from "../../data/plannedEvents";
import { DEADLINES } from "../../data/deadlines";
import { EVENT_TYPE_MAP } from "../../data/eventTypes";
import { ROWS, TOTAL_HEIGHT, TOTAL_WIDTH, PIXELS_PER_DAY } from "./TimelineRow";
import { drawActualEvents, drawPlannedEvents } from "./EventBars";
import { drawActualEnergyGraph, drawPlannedEnergyGraph } from "./EnergyGraph";
import { drawDeadlineMarkers, resolveDeadlineInstances } from "./DeadlineMarkers";
import { drawTimelineAxis } from "./TimelineAxis";
import styles from "./TimelineCanvas.module.css";

interface TimelineCanvasProps {
  result: SimulationResult;
  /** 0-based day index to scroll to on mount */
  initialDay?: number;
}

export function TimelineCanvas({ result, initialDay = 0 }: TimelineCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appRef = useRef<Application | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Build the PixiJS scene once the result is available
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    let app: Application;
    let destroyed = false;

    async function init() {
      app = new Application();
      await app.init({
        canvas: canvas ?? undefined,
        width: TOTAL_WIDTH,
        height: TOTAL_HEIGHT,
        backgroundColor: 0x0f0f13,
        antialias: true,
        autoDensity: true,
        resolution: window.devicePixelRatio || 1,
      });

      if (destroyed) {
        app.destroy(false);
        return;
      }

      appRef.current = app;

      // ─── Row background bands ────────────────────────────────────────────
      const bg = new Graphics();
      bg.rect(0, ROWS.energyActual.y, TOTAL_WIDTH, ROWS.energyActual.h).fill({ color: 0x0d0d1a });
      bg.rect(0, ROWS.eventsActual.y, TOTAL_WIDTH, ROWS.eventsActual.h).fill({ color: 0x11111e });
      bg.rect(0, ROWS.deadlines.y, TOTAL_WIDTH, ROWS.deadlines.h).fill({ color: 0x0e0e1b });
      bg.rect(0, ROWS.eventsPlanned.y, TOTAL_WIDTH, ROWS.eventsPlanned.h).fill({ color: 0x11111e });
      bg.rect(0, ROWS.energyPlanned.y, TOTAL_WIDTH, ROWS.energyPlanned.h).fill({ color: 0x0d0d1a });
      bg.rect(0, ROWS.axis.y, TOTAL_WIDTH, ROWS.axis.h).fill({ color: 0x0a0a15 });
      app.stage.addChild(bg);

      // ─── Row separator lines ─────────────────────────────────────────────
      const seps = new Graphics();
      for (const row of Object.values(ROWS)) {
        seps.moveTo(0, row.y).lineTo(TOTAL_WIDTH, row.y).stroke({ color: 0x1e1e36, width: 1 });
      }
      app.stage.addChild(seps);

      // ─── Planned events ──────────────────────────────────────────────────
      const plannedEvtContainer = new Container();
      drawPlannedEvents(
        plannedEvtContainer,
        PLANNED_EVENTS,
        EVENT_TYPE_MAP as Map<string, import("../../types").EventType>,
      );
      app.stage.addChild(plannedEvtContainer);

      // ─── Actual events ───────────────────────────────────────────────────
      const actualEvtContainer = new Container();
      drawActualEvents(
        actualEvtContainer,
        result.actualEvents,
        EVENT_TYPE_MAP as Map<string, import("../../types").EventType>,
      );
      app.stage.addChild(actualEvtContainer);

      // ─── Deadline markers ────────────────────────────────────────────────
      const deadlineInstances = resolveDeadlineInstances(DEADLINES, result.missedDeadlines);
      const deadlineContainer = new Container();
      drawDeadlineMarkers(deadlineContainer, deadlineInstances);
      app.stage.addChild(deadlineContainer);

      // ─── Planned energy graph ────────────────────────────────────────────
      const plannedEnergyContainer = new Container();
      drawPlannedEnergyGraph(plannedEnergyContainer, result.plannedEnergyTrace);
      app.stage.addChild(plannedEnergyContainer);

      // ─── Actual energy graph ─────────────────────────────────────────────
      const actualEnergyContainer = new Container();
      drawActualEnergyGraph(actualEnergyContainer, result.energyTrace);
      app.stage.addChild(actualEnergyContainer);

      // ─── Axis ─────────────────────────────────────────────────────────────
      const axisContainer = new Container();
      drawTimelineAxis(axisContainer);
      app.stage.addChild(axisContainer);
    }

    init().catch(console.error);

    return () => {
      destroyed = true;
      appRef.current?.destroy(false);
      appRef.current = null;
    };
  }, [result]);

  // Scroll to initial day on mount
  useEffect(() => {
    const sc = scrollContainerRef.current;
    if (sc) {
      sc.scrollLeft = initialDay * PIXELS_PER_DAY;
    }
  }, [initialDay]);

  const scrollByDays = useCallback((days: number) => {
    const sc = scrollContainerRef.current;
    if (sc) sc.scrollBy({ left: days * PIXELS_PER_DAY, behavior: "smooth" });
  }, []);

  const scrollByWeeks = useCallback(
    (weeks: number) => {
      scrollByDays(weeks * 7);
    },
    [scrollByDays],
  );

  return (
    <div className={styles.root}>
      {/* Row labels on the left */}
      <div className={styles.labels}>
        <div className={styles.labelCell} style={{ height: ROWS.energyActual.h }}>
          Actual Energy
        </div>
        <div className={styles.labelCell} style={{ height: ROWS.eventsActual.h }}>
          Actual Events
        </div>
        <div className={styles.labelCell} style={{ height: ROWS.deadlines.h }}>
          Deadlines
        </div>
        <div className={styles.labelCell} style={{ height: ROWS.eventsPlanned.h }}>
          Planned Events
        </div>
        <div className={styles.labelCell} style={{ height: ROWS.energyPlanned.h }}>
          Planned Energy
        </div>
        <div className={styles.labelCell} style={{ height: ROWS.axis.h }}>
          {/* axis label */}
        </div>
      </div>

      {/* Scrollable canvas area */}
      <div className={styles.scrollArea} ref={scrollContainerRef}>
        <div ref={wrapperRef} style={{ width: TOTAL_WIDTH, height: TOTAL_HEIGHT }}>
          <canvas ref={canvasRef} />
        </div>
      </div>

      {/* Navigation controls */}
      <div className={styles.nav}>
        <button className={styles.navBtn} onClick={() => scrollByWeeks(-1)}>
          ◀◀ Prev Week
        </button>
        <button className={styles.navBtn} onClick={() => scrollByDays(-1)}>
          ◀ Prev Day
        </button>
        <button className={styles.navBtn} onClick={() => scrollByDays(1)}>
          Next Day ▶
        </button>
        <button className={styles.navBtn} onClick={() => scrollByWeeks(1)}>
          Next Week ▶▶
        </button>
      </div>
    </div>
  );
}
