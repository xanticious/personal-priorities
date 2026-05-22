/**
 * EventTypesPage — read-only list of all event types with energy effects.
 */

import { useAppContext } from "../contexts/AppContext";
import { EVENT_TYPES } from "../data/eventTypes";
import { Badge } from "../components/shared/Badge";
import { Button } from "../components/shared/Button";
import styles from "./EventTypesPage.module.css";
import type { EnergyEffect, EventType } from "../types";

const DIM_COLORS: Record<string, string> = {
  physical: "#F59E0B",
  mental: "#6C3BEB",
  spiritual: "#A855F7",
  social: "#10B981",
};

const DIM_LABELS: Record<string, string> = {
  physical: "Physical",
  mental: "Mental",
  spiritual: "Spiritual",
  social: "Social",
};

function formatDuration(et: EventType): string {
  const spec = et.defaultDuration.distribution;
  let mean: number;
  switch (spec.type) {
    case "gaussian":
    case "skewedNormal":
      mean = spec.mean;
      break;
    case "uniform":
      mean = (spec.min + spec.max) / 2;
      break;
    case "fixed":
      mean = spec.value;
      break;
  }
  const low = et.defaultDuration.minMins;
  const high = et.defaultDuration.maxMins;

  function mins(m: number) {
    if (m >= 60) {
      const h = Math.floor(m / 60);
      const rem = m % 60;
      return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
    }
    return `${m}m`;
  }

  return `usually ${mins(mean)} (${mins(low)}–${mins(high)})`;
}

function formatRate(effect: EnergyEffect): string {
  const spec = effect.rateDistribution;
  let mean: number;
  switch (spec.type) {
    case "gaussian":
    case "skewedNormal":
      mean = spec.mean;
      break;
    case "uniform":
      mean = (spec.min + spec.max) / 2;
      break;
    case "fixed":
      mean = spec.value;
      break;
  }
  if (mean === 0) return "0";
  const sign = mean > 0 ? "+" : "";
  return `${sign}${mean.toFixed(1)}/hr`;
}

const NON_SYSTEM = EVENT_TYPES.filter((et) => et.priority !== "system");
const SYSTEM_TYPES = EVENT_TYPES.filter((et) => et.priority === "system");

export function EventTypesPage() {
  const { appActorRef } = useAppContext();

  // Group by category
  const byCategory = new Map<string, EventType[]>();
  for (const et of NON_SYSTEM) {
    if (!byCategory.has(et.category)) byCategory.set(et.category, []);
    byCategory.get(et.category)!.push(et);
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
            onClick={() => appActorRef.send({ type: "GO_SIMULATION" })}
          >
            Simulation →
          </Button>
        </div>
        <h1 className={styles.title}>Event Types</h1>
        <p className={styles.subtitle}>
          All {NON_SYSTEM.length} event types hardcoded for this simulation. Read-only — edit the
          source data to change them.
        </p>
      </header>

      <main className={styles.main}>
        {Array.from(byCategory.entries()).map(([category, types]) => (
          <section key={category} className={styles.section}>
            <h2 className={styles.categoryTitle}>{category}</h2>
            <div className={styles.cards}>
              {types.map((et) => (
                <div key={et.id} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <span className={styles.colorDot} style={{ background: et.color }} />
                    <span className={styles.name}>{et.name}</span>
                    <Badge variant={et.priority}>{et.priority}</Badge>
                  </div>
                  <div className={styles.duration}>{formatDuration(et)}</div>
                  {et.effects.length > 0 && (
                    <div className={styles.effects}>
                      {et.effects.map((eff, i) => (
                        <div key={i} className={styles.effect}>
                          <span
                            className={styles.dimLabel}
                            style={{ color: DIM_COLORS[eff.dimension] }}
                          >
                            {DIM_LABELS[eff.dimension]}
                          </span>
                          <span className={styles.curve}>{eff.curve}</span>
                          <span
                            className={styles.rate}
                            style={{
                              color: formatRate(eff).startsWith("+")
                                ? "#10b981"
                                : formatRate(eff) === "0"
                                  ? "#666688"
                                  : "#f43f5e",
                            }}
                          >
                            {formatRate(eff)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}

        {SYSTEM_TYPES.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.categoryTitle}>System Events</h2>
            <div className={styles.cards}>
              {SYSTEM_TYPES.map((et) => (
                <div key={et.id} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <span className={styles.colorDot} style={{ background: et.color }} />
                    <span className={styles.name}>{et.name}</span>
                    <Badge variant="system">system</Badge>
                  </div>
                  <div className={styles.duration}>{formatDuration(et)}</div>
                  {et.effects.length > 0 && (
                    <div className={styles.effects}>
                      {et.effects.map((eff, i) => (
                        <div key={i} className={styles.effect}>
                          <span
                            className={styles.dimLabel}
                            style={{ color: DIM_COLORS[eff.dimension] }}
                          >
                            {DIM_LABELS[eff.dimension]}
                          </span>
                          <span className={styles.curve}>{eff.curve}</span>
                          <span
                            className={styles.rate}
                            style={{
                              color: formatRate(eff).startsWith("+")
                                ? "#10b981"
                                : formatRate(eff) === "0"
                                  ? "#666688"
                                  : "#f43f5e",
                            }}
                          >
                            {formatRate(eff)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
