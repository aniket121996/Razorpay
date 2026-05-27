export default function TimerBanner({ seconds, onRecharge }) {
  if (seconds === 0 || seconds > 30) return null;

  const critical = seconds <= 10;

  return (
    <div className={`timer-banner ${critical ? "timer-banner--critical" : ""}`}>
      <span className="timer-banner-icon">{critical ? "🔴" : "⚠️"}</span>
      <span className="timer-banner-text">
        {seconds > 0
          ? `Only ${seconds}s of consultation left — recharge now`
          : "Balance exhausted. Recharge to continue."}
      </span>
      <button className="timer-banner-btn" onClick={onRecharge}>
        Recharge
      </button>
    </div>
  );
}
