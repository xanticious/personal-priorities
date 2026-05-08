import { useSelector } from "@xstate/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faListCheck, faCalendarWeek } from "@fortawesome/free-solid-svg-icons";
import { useAppContext } from "../contexts/AppContext";
import styles from "./ProfileOverviewPage.module.css";

export function ProfileOverviewPage() {
  const { appActorRef, profileActorRef } = useAppContext();

  const { profiles, activeProfileId } = useSelector(profileActorRef, (s) => s.context);

  const profile = profiles.find((p) => p.id === activeProfileId);

  if (!profile) {
    appActorRef.send({ type: "BACK_TO_HOME" });
    return null;
  }

  const totalMinutes = profile.scenarios.reduce(
    (sum, scenario) => sum + scenario.timeBlocks.reduce((s, tb) => s + tb.durationMinutes, 0),
    0,
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button
          className={styles.backBtn}
          onClick={() => appActorRef.send({ type: "BACK_TO_HOME" })}
        >
          <FontAwesomeIcon icon={faChevronLeft} />
          All Profiles
        </button>
        <div className={styles.headerContent}>
          <h1 className={styles.profileName}>{profile.name}</h1>
          <p className={styles.profileMeta}>
            Created{" "}
            {new Date(profile.createdAt).toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{profile.priorities.length}</span>
            <span className={styles.statLabel}>Priorities</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{profile.categories.length}</span>
            <span className={styles.statLabel}>Categories</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{profile.scenarios.length}</span>
            <span className={styles.statLabel}>Scenarios</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statValue}>{Math.round(totalMinutes / 60)}h</span>
            <span className={styles.statLabel}>Total Planned</span>
          </div>
        </div>

        <div className={styles.actionGrid}>
          <button
            className={styles.actionCard}
            onClick={() => appActorRef.send({ type: "GO_TO_PRIORITIES" })}
          >
            <FontAwesomeIcon icon={faListCheck} className={styles.actionIcon} />
            <div>
              <h3 className={styles.actionTitle}>Priorities & Categories</h3>
              <p className={styles.actionDesc}>
                Manage your activities, assign energy deltas, and organize into categories.
              </p>
            </div>
          </button>

          <button
            className={styles.actionCard}
            onClick={() => appActorRef.send({ type: "GO_TO_SCENARIOS" })}
          >
            <FontAwesomeIcon icon={faCalendarWeek} className={styles.actionIcon} />
            <div>
              <h3 className={styles.actionTitle}>Weekly Scenarios</h3>
              <p className={styles.actionDesc}>
                Build and simulate weekly time blocks with an energy curve.
              </p>
            </div>
          </button>
        </div>

        {profile.scenarios.length > 0 && (
          <section className={styles.scenariosSection}>
            <h2 className={styles.sectionTitle}>Scenarios</h2>
            <ul className={styles.scenarioList}>
              {profile.scenarios.map((scenario) => (
                <li key={scenario.id} className={styles.scenarioCard}>
                  <div>
                    <h4 className={styles.scenarioName}>{scenario.name}</h4>
                    {scenario.description && (
                      <p className={styles.scenarioDesc}>{scenario.description}</p>
                    )}
                  </div>
                  <span className={styles.scenarioBadge}>{scenario.type}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
