const pillStyles = {
  due: "bg-butter text-ink",
  overdue: "bg-coral text-ink",
  upcoming: "bg-butter/70 text-ink",
  completed: "bg-sage text-pine"
};

function StatusPill({ state, label }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${pillStyles[state]}`}
    >
      {label}
    </span>
  );
}

export default StatusPill;
