import { useSelector } from "@xstate/react";
import { useAppContext } from "../contexts/AppContext";
import { Button } from "../components/shared/Button";
import styles from "./HomePage.module.css";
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

export function HomePage() {
  const { appActorRef, simulationActorRef } = useAppContext();
  const result = useSelector(simulationActorRef, (s) => s.context.result);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logo}>Personal Priorities</div>
        <p className={styles.tagline}>A personal simulation of a realistic year of daily life.</p>
      </header>

      <main className={styles.main}>
        <div className={styles.hero}>
          <p className={styles.desc}>
            Model your planned schedule through probability distributions and coping rules to see
            how a year holds up under real-world unpredictability. Identify burnout, missed
            deadlines, and where your energy runs dry.
          </p>
          <div className={styles.actions}>
            <Button size="lg" onClick={() => appActorRef.send({ type: "GO_SIMULATION" })}>
              {result ? "Open Simulation" : "Simulate My Year"}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => appActorRef.send({ type: "GO_EVENT_TYPES" })}
            >
              View Event Types
            </Button>
          </div>
        </div>

        {result && (
          <section className={styles.lastRun}>
            <h2 className={styles.sectionTitle}>Last Simulation</h2>
            <p className={styles.seedLine}>Seed: {result.config.seed}</p>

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
                <div className={styles.statLabel}>Burnout / Week</div>
              </div>
            </div>

            {result.summary.criticalLows.length > 0 && (
              <div className={styles.lows}>
                <h3 className={styles.subsectionTitle}>Dimension Lows</h3>
                <ul className={styles.lowList}>
                  {result.summary.criticalLows.map((cl) => (
                    <li key={cl.dimension} className={styles.lowItem}>
                      <span
                        className={styles.dimDot}
                        style={{ background: DIM_COLORS[cl.dimension] }}
                      />
                      <span className={styles.dimName} style={{ color: DIM_COLORS[cl.dimension] }}>
                        {DIM_LABELS[cl.dimension]}
                      </span>
                      <span className={styles.lowVal}>{cl.minValue.toFixed(1)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
