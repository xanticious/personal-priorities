import styles from "./ProgressBar.module.css";

interface ProgressBarProps {
  value: number; // 0–100
  label?: string;
}

export function ProgressBar({ value, label }: ProgressBarProps) {
  return (
    <div
      className={styles.wrapper}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={styles.track}>
        <div className={styles.fill} style={{ width: `${value}%` }} />
      </div>
      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
}
