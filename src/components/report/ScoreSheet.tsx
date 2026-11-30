'use client';
import { useState } from 'react';
import Sheet from '@/components/Sheet';

const TEXTS = {
  motivation: {
    title: 'Мотивация', sub: 'Насколько хочется действовать сегодня',
    label: (v: number) => (v <= 3 ? 'Мотивация низкая' : v <= 6 ? 'Мотивация средняя' : 'Мотивация высокая'),
    hint: (v: number) => (v <= 3 ? 'Не жди вдохновения — начни, оно придёт в движении.' : v <= 6 ? 'Ровный фон. Выбери одно простое действие и сделай его.' : 'Отличный настрой, используй его для самого важного.'),
  },
  energy: {
    title: 'Энергия', sub: 'Сколько в тебе сил прямо сейчас',
    label: (v: number) => (v <= 3 ? 'Усталость' : v <= 6 ? 'Спокойно' : 'Бодрость'),
    hint: (v: number) => (v <= 3 ? 'Лёгкая зарядка или прогулка, без нагрузки.' : v <= 6 ? 'Подойдёт умеренная активность.' : 'Хороший день для силовой или кардио.'),
  },
} as const;

export default function ScoreSheet({
  kind, value, onSave, onClose,
}: { kind: 'motivation' | 'energy'; value: number | null; onSave: (v: number | null) => void; onClose: () => void }) {
  const t = TEXTS[kind];
  const [v, setV] = useState(value ?? 5);
  const color = v <= 3 ? 'text-orange-500' : 'text-emerald-500';
  return (
    <Sheet title={t.title} subtitle={t.sub} onClose={onClose}>
      <div className="text-center">
        <span className="font-display text-6xl">{v}</span><span className="text-xl text-gray-400">/10</span>
        <div className={`mt-1 font-display text-xl ${color}`}>{t.label(v)}</div>
        <p className="mt-2 text-gray-500">{t.hint(v)}</p>
      </div>
      <input type="range" min={1} max={10} value={v} onChange={(e) => setV(+e.target.value)} className="mt-6 w-full accent-[#2B8CBE]" />
      <div className="mt-6 flex gap-3">
        <button onClick={() => { onSave(null); onClose(); }} className="flex-1 rounded-full border border-gray-200 bg-white py-3">Очистить</button>
        <button onClick={() => { onSave(v); onClose(); }} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">Готово</button>
      </div>
    </Sheet>
  );
}
