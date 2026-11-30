export default function Ring({
  value,
  min,
  max,
  label,
  color = '#2B8CBE',
}: {
  value: number;
  min: number;
  max: number;
  label: string;
  color?: string;
}) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const frac = Math.min(1, value / (min || 1));
  const done = value >= min && value <= max;
  const stroke = done ? '#10B981' : color;
  return (
    <div className="flex flex-col items-center">
      <svg width="88" height="88" viewBox="0 0 88 88">
        <circle cx="44" cy="44" r={r} fill="none" stroke="#E5EDF5" strokeWidth="6" />
        <circle
          cx="44" cy="44" r={r} fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${c * frac} ${c}`} transform="rotate(-90 44 44)"
        />
        <text x="44" y="51" textAnchor="middle" fontSize="22" fill={done ? '#10B981' : '#6B7280'}>
          {Math.round(value)}
        </text>
      </svg>
      <div className={`mt-1 text-sm font-semibold ${done ? 'text-emerald-500' : 'text-gray-600'}`}>
        {label}{done ? ' ✓' : ''}
      </div>
      <div className="text-xs text-gray-400">{Math.round(min)}–{Math.round(max)} г</div>
    </div>
  );
}
