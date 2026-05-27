const MAX_SECONDS = 35 * 60; // ₹499 plan = 2100 s

function fmt(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export default function WalletBalance({ seconds, balance }) {
  const urgent = seconds > 0 && seconds < 60;
  const fillPct = Math.min((seconds / MAX_SECONDS) * 100, 100);

  return (
    <div className={`wallet-card ${urgent ? "wallet-card--urgent" : ""}`}>
      <div className="wallet-top">
        <span className="wallet-label">Wallet Balance</span>
        <span className={`wallet-time ${urgent ? "wallet-time--urgent" : ""}`}>
          {seconds > 0 ? fmt(seconds) : "00:00"}
        </span>
      </div>

      <div className="wallet-balance">₹{Number(balance).toFixed(0)}</div>

      <div className="wallet-sub">
        {seconds > 0
          ? `${Math.floor(seconds / 60)} min ${seconds % 60} sec consultation remaining`
          : "Recharge to start consulting with your guru"}
      </div>

      <div className="wallet-bar">
        <div className="wallet-bar-fill" style={{ width: `${fillPct}%` }} />
      </div>
    </div>
  );
}
