'use client';
import { useState } from 'react';
import Sheet from '@/components/Sheet';

export default function WeightSheet({
  value, onSave, onClose, onCharts,
}: { value: number; onSave: (kg: number) => void; onClose: () => void; onCharts: () => void }) {
  const [w, setW] = useState(value);
  const step = (d: number) => setW((x) => Math.round((x + d) * 10) / 10);
  return (
    <Sheet title="Вес сегодня" subtitle="Утром, натощак — самое точное" onClose={onClose}>
      <button onClick={onCharts} className="mb-3 w-full rounded-full border border-gray-200 bg-white py-2 text-brand">📈 Графики</button>
      <div className="flex items-center justify-center gap-4">
        <button onClick={() => step(-0.1)} className="h-12 w-12 rounded-full bg-white text-2xl">−</button>
        <div className="font-display text-6xl">{w.toFixed(1)}<span className="ml-1 text-lg text-gray-400">кг</span></div>
        <button onClick={() => step(0.1)} className="h-12 w-12 rounded-full bg-white text-2xl">+</button>
      </div>
      <input type="range" min={40} max={160} step={0.1} value={w} onChange={(e) => setW(+e.target.value)} className="mt-5 w-full accent-[#2B8CBE]" />
      <div className="mt-6 flex gap-3">
        <button onClick={onClose} className="flex-1 rounded-full border border-gray-200 bg-white py-3">Отмена</button>
        <button onClick={() => { onSave(w); onClose(); }} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">Сохранить</button>
      </div>
    </Sheet>
  );
}
