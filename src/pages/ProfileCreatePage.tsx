import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faBolt } from "@fortawesome/free-solid-svg-icons";
import { useAppContext } from "../contexts/AppContext";
import { Button } from "../components/shared/Button";
import styles from "./ProfileCreatePage.module.css";

export function ProfileCreatePage() {
  const { appActorRef, profileActorRef } = useAppContext();
  const [name, setName] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    profileActorRef.send({ type: "CREATE_PROFILE", name: trimmed });
    appActorRef.send({ type: "PROFILE_CREATED" });
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <button
          className={styles.backBtn}
          onClick={() => appActorRef.send({ type: "CANCEL_CREATE_PROFILE" })}
        >
          <FontAwesomeIcon icon={faChevronLeft} />
          All Profiles
        </button>

        <div className={styles.cardHeader}>
          <FontAwesomeIcon icon={faBolt} className={styles.icon} />
          <h1 className={styles.title}>Create Profile</h1>
          <p className={styles.subtitle}>
            A profile represents you — it holds your priorities, categories, and scenarios. You can
            have multiple profiles for different life situations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label htmlFor="profile-name" className={styles.label}>
              Profile Name
            </label>
            <input
              id="profile-name"
              type="text"
              className={styles.input}
              placeholder="e.g. Work-Life Balance, Q3 Sprint…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              maxLength={60}
            />
            <p className={styles.hint}>
              Your profile will be pre-loaded with 17 common priorities across 6 categories — you
              can rename, reorder, or delete them any time.
            </p>
          </div>

          <div className={styles.actions}>
            <Button
              variant="secondary"
              type="button"
              onClick={() => appActorRef.send({ type: "CANCEL_CREATE_PROFILE" })}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              Create Profile
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
