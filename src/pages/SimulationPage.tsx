/**
 * SimulationPage — simulation controls, progress, timeline, and summary.
 */

import { useSelector } from "@xstate/react";
import { useAppContext } from "../contexts/AppContext";
import { Button } from "../components/shared/Button";
import { Slider } from "../components/shared/Slider";
import { ProgressBar } from "../components/shared/ProgressBar";
import { TimelineCanvas } from "../components/timeline/TimelineCanvas";
import styles from "./SimulationPage.module.css";
import type { EnergyDimension } from "../types";

const DIM_COLORS: Record<EnergyDimension, string> = {
  physical: "#F59E0B",
  mental: "#6C3BEB",
  spiritual: "#A855F7",
  social: "#10B981",
};

const DIM_LABELS: Record<EnergyDimension, string> = {
  physical: "Physical",
  mental: "Mental",
  spiritual: "Spiritual",
  social: "Social",
};

const DIMENSIONS: EnergyDimension[] = ["physical", "mental", "spiritual", "social"];

function formatDayIndex(idx: number): string {
  const months = [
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
  const monthStarts = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let month = 0;
  for (let m = monthStarts.length - 1; m >= 0; m--) {
    if (idx >= monthStarts[m]) {
      month = m;
      break;
    }
  }
  const day = idx - monthStarts[month] + 1;
  return `${months[month]} ${day}`;
}

export function SimulationPage() {
  const { appActorRef, simulationActorRef } = useAppContext();

  const state = useSelector(simulationActorRef, (s) => s);
  const { config, progress, result, errorMessage } = state.context;

  const isRunning = state.matches("running");

  function handleSeedChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = parseInt(e.target.value, 10);
    if (!isNaN(v)) simulationActorRef.send({ type: "UPDATE_SEED", seed: v });
  }

  function handleRandomSeed() {
    simulationActorRef.send({
      type: "UPDATE_SEED",
      seed: Math.floor(Math.random() * 0xffffffff),
    });
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <Button variant="ghost" size="sm" onClick={() => appActorRef.send({ type: "GO_HOME" })}>
            ← Home
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => appActorRef.send({ type: "GO_EVENT_TYPES" })}
          >
            Event Types →
          </Button>
        </div>
        <h1 className={styles.title}>Simulate My Year</h1>
      </header>

      <main className={styles.main}>
        {/* Controls */}
        <section className={styles.controls}>
          <div className={styles.seedRow}>
            <label className={styles.seedLabel}>Seed</label>
            <input
              className={styles.seedInput}
              type="number"
              value={config.seed}
              onChange={handleSeedChange}
              disabled={isRunning}
            />
            <Button variant="secondary" size="sm" onClick={handleRandomSeed} disabled={isRunning}>
              Randomize
            </Button>
          </div>

          <div className={styles.sliders}>
            {DIMENSIONS.map((dim) => (
              <Slider
                key={dim}
                label={`Starting ${DIM_LABELS[dim]}`}
                value={config.startingEnergy[dim]}
                min={1}
                max={100}
                color={DIM_COLORS[dim]}
                onChange={(v) =>
                  simulationActorRef.send({ type: "UPDATE_ENERGY", dimension: dim, value: v })
                }
              />
            ))}
          </div>

          <Button
            size="lg"
            onClick={() => simulationActorRef.send({ type: "RUN" })}
            disabled={isRunning}
            className={styles.runBtn}
          >
            {isRunning ? "Simulating…" : "Simulate My Year"}
          </Button>

          {isRunning && (
            <div className={styles.progressWrapper}>
              <ProgressBar value={progress} label={`${progress}%`} />
            </div>
          )}

          {errorMessage && (
            <div className={styles.error} role="alert">
              Error: {errorMessage}
            </div>
          )}
        </section>

        {/* Timeline */}
        {result && (
          <>
            <section className={styles.timelineSection}>
              <h2 className={styles.sectionTitle}>Timeline</h2>
              <TimelineCanvas result={result} />
            </section>

            {/* Summary */}
            <section className={styles.summary}>
              <h2 className={styles.sectionTitle}>Simulation Summary</h2>
              <p className={styles.seedDisplay}>Seed: {result.config.seed}</p>

              <div className={styles.statGrid}>
                <div className={styles.stat}>
                  <div className={styles.statValue}>{result.summary.burnoutDays.length}</div>
                  <div className={styles.statLabel}>Burnout Days</div>
                </div>
                <div className={styles.stat}>
                  <div className={styles.statValue}>{result.summary.totalStressEvents}</div>
                  <div className={styles.statLabel}>Stress Events</div>
                </div>
                <div className={styles.stat}>
                  <div className={styles.statValue}>{result.summary.totalMissedDeadlines}</div>
                  <div className={styles.statLabel}>Missed Deadlines</div>
                </div>
                <div className={styles.stat}>
                  <div className={styles.statValue}>
                    {result.summary.weeklyBurnoutFrequency.toFixed(2)}
                  </div>
                  <div className={styles.statLabel}>Burnout Days / Week</div>
                </div>
              </div>

              {result.summary.criticalLows.length > 0 && (
                <div className={styles.criticalLows}>
                  <h3 className={styles.subTitle}>Per-Dimension Lows</h3>
                  <ul className={styles.lowList}>
                    {result.summary.criticalLows.map((cl) => (
                      <li key={cl.dimension} className={styles.lowItem}>
                        <span
                          className={styles.dimDot}
                          style={{ background: DIM_COLORS[cl.dimension] }}
                        />
                        <span
                          className={styles.dimName}
                          style={{ color: DIM_COLORS[cl.dimension] }}
                        >
                          {DIM_LABELS[cl.dimension]}
                        </span>
                        <span className={styles.lowValue}>
                          {cl.minValue.toFixed(1)}% on {formatDayIndex(cl.dayIndex)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </>
        )}

        {!result && !isRunning && (
          <div className={styles.emptyTimeline}>
            <p>Run the simulation to see your year.</p>
          </div>
        )}
      </main>
    </div>
  );
}
