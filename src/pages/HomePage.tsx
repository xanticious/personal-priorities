import { useSelector } from "@xstate/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt, faPlus, faTrash, faUser } from "@fortawesome/free-solid-svg-icons";
import { useAppContext } from "../contexts/AppContext";
import { Button } from "../components/shared/Button";
import styles from "./HomePage.module.css";

export function HomePage() {
  const { appActorRef, profileActorRef } = useAppContext();
  const profiles = useSelector(profileActorRef, (s) => s.context.profiles);

  function handleSelectProfile(id: string) {
    profileActorRef.send({ type: "SELECT_PROFILE", id });
    appActorRef.send({ type: "SELECT_PROFILE" });
  }

  function handleDeleteProfile(id: string, name: string) {
    if (window.confirm(`Delete profile "${name}"? This cannot be undone.`)) {
      profileActorRef.send({ type: "DELETE_PROFILE", id });
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.logo}>
          <FontAwesomeIcon icon={faBolt} className={styles.logoIcon} />
          <span>Personal Priorities</span>
        </div>
        <p className={styles.tagline}>Understand your energy. Design a sustainable week.</p>
      </header>

      <main className={styles.main}>
        <div className={styles.toolbar}>
          <h2 className={styles.sectionTitle}>
            {profiles.length === 0 ? "Get Started" : "Your Profiles"}
          </h2>
          <Button onClick={() => appActorRef.send({ type: "GO_CREATE_PROFILE" })}>
            <FontAwesomeIcon icon={faPlus} />
            New Profile
          </Button>
        </div>

        {profiles.length === 0 ? (
          <div className={styles.emptyState}>
            <FontAwesomeIcon icon={faUser} className={styles.emptyIcon} />
            <h3>No profiles yet</h3>
            <p>Create your first profile to start mapping your week and tracking your energy.</p>
            <Button size="lg" onClick={() => appActorRef.send({ type: "GO_CREATE_PROFILE" })}>
              <FontAwesomeIcon icon={faPlus} />
              Create Profile
            </Button>
          </div>
        ) : (
          <ul className={styles.profileList}>
            {profiles.map((profile) => (
              <li key={profile.id} className={styles.profileCard}>
                <div className={styles.cardContent}>
                  <h3 className={styles.profileName}>{profile.name}</h3>
                  <div className={styles.profileMeta}>
                    <span>{profile.priorities.length} priorities</span>
                    <span className={styles.dot}>·</span>
                    <span>{profile.categories.length} categories</span>
                    <span className={styles.dot}>·</span>
                    <span>{profile.scenarios.length} scenarios</span>
                  </div>
                  <p className={styles.profileDate}>
                    Created{" "}
                    {new Date(profile.createdAt).toLocaleDateString(undefined, {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className={styles.cardActions}>
                  <Button onClick={() => handleSelectProfile(profile.id)}>Open</Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleDeleteProfile(profile.id, profile.name)}
                  >
                    <FontAwesomeIcon icon={faTrash} />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
