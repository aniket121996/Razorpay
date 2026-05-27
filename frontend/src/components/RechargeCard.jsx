export default function RechargeCard({ plan, selected, onSelect }) {
  return (
    <button
      className={[
        "rcard",
        selected    ? "rcard--on"   : "",
        plan.popular   ? "rcard--pop"  : "",
        plan.bestValue ? "rcard--best" : "",
      ].join(" ")}
      onClick={() => onSelect(plan)}
      aria-pressed={selected}
    >
      {plan.popular   && <span className="rcard-badge">Popular</span>}
      {plan.bestValue && <span className="rcard-badge rcard-badge--best">Best Value</span>}

      <div className="rcard-amt">₹{plan.amount}</div>
      <div className="rcard-sep" />
      <div className="rcard-min">{plan.label}</div>
      <div className="rcard-rate">{plan.rateLabel}</div>
    </button>
  );
}
