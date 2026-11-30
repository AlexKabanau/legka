'use client';
import { useState } from 'react';
import Sheet from '@/components/Sheet';
import { sleepMinutes, sleepStatus, formatDuration } from '@/lib/medical-engine';

const MSG = {
  short: ['Меньше 7 часов — мало сна', 'text-orange-500'],
  norm: ['Норма: 7–9 часов', 'text-emerald-500'],
  long: ['Больше 9 часов — много сна', 'text-gray-500'],
} as const;

const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fmt = (min: number) => {
  const x = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};
/** Циферблат: 0 ч вверху, по часовой. */
const point = (min: number, r: number) => {
  const a = (min / 1440) * 2 * Math.PI - Math.PI / 2;
  return { x: 110 + r * Math.cos(a), y: 110 + r * Math.sin(a) };
};

export default function SleepSheet({
  bed, wake, onSave, onClose,
}: { bed: string; wake: string; onSave: (bed: string, wake: string) => void; onClose: () => void }) {
  const [b, setB] = useState(bed);
  const [w, setW] = useState(wake);
  const dur = sleepMinutes(b, w);
  const st = sleepStatus(dur);

  const drag = (which: 'bed' | 'wake') => (e: React.PointerEvent<SVGGElement>) => {
    if (e.buttons === 0) return;
    const svg = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
    const dx = e.clientX - (svg.left + svg.width / 2);
    const dy = e.clientY - (svg.top + svg.height / 2);
    let ang = Math.atan2(dy, dx) + Math.PI / 2;
    if (ang < 0) ang += 2 * Math.PI;
    const min = Math.round(((ang / (2 * Math.PI)) * 1440) / 5) * 5;
    (which === 'bed' ? setB : setW)(fmt(min));
  };

  const pb = point(toMin(b), 90);
  const pw = point(toMin(w), 90);
  const large = dur > 720 ? 1 : 0;

  return (
    <Sheet title="Сон" subtitle="Перетащи луну и будильник по циферблату" onClose={onClose}>
      <div className="flex justify-around text-center">
        <div><div className="text-xs tracking-widest text-gray-400">В КРОВАТЬ</div><div className="font-display text-3xl">{b}</div></div>
        <div><div className="text-xs tracking-widest text-gray-400">ПОДЪЁМ</div><div className="font-display text-3xl">{w}</div></div>
      </div>
      <svg viewBox="0 0 220 220" className="mx-auto mt-2 w-64 touch-none select-none">
        <circle cx="110" cy="110" r="90" fill="none" stroke="#E5E7EB" strokeWidth="22" />
        <path d={`M ${pb.x} ${pb.y} A 90 90 0 ${large} 1 ${pw.x} ${pw.y}`} fill="none" stroke="#2B8CBE" strokeWidth="22" strokeLinecap="round" />
        {[0, 6, 12, 18].map((h) => {
          const p = point(h * 60, 62);
          return <text key={h} x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fill="#9CA3AF">{h}</text>;
        })}
        <text x="110" y="106" textAnchor="middle" fontSize="18">🌙</text>
        <text x="110" y="136" textAnchor="middle" fontSize="18">☀️</text>
        <g onPointerMove={drag('bed')} onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}>
          <circle cx={pb.x} cy={pb.y} r="15" fill="#2B8CBE" stroke="#fff" strokeWidth="3" />
          <text x={pb.x} y={pb.y + 5} textAnchor="middle" fontSize="14">🌙</text>
        </g>
        <g onPointerMove={drag('wake')} onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}>
          <circle cx={pw.x} cy={pw.y} r="15" fill="#2B8CBE" stroke="#fff" strokeWidth="3" />
          <text x={pw.x} y={pw.y + 5} textAnchor="middle" fontSize="14">⏰</text>
        </g>
      </svg>
      <div className="text-center font-display text-3xl">{formatDuration(dur)}</div>
      <div className={`mt-1 text-center ${MSG[st][1]}`}>{MSG[st][0]}</div>
      <div className="mt-4 flex gap-3">
        <button onClick={onClose} className="flex-1 rounded-full border border-gray-200 bg-white py-3">Отмена</button>
        <button onClick={() => { onSave(b, w); onClose(); }} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">Готово</button>
      </div>
    </Sheet>
  );
}
