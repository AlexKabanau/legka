'use client';
import { useState } from 'react';
import Sheet from '@/components/Sheet';

const MAX_STEPS = 60000;

export default function StepsSheet({
  steps, base, max, kcalPer1000, onSave, onClose,
}: {
  steps: number;
  /** цель «база» и «макс» (расчётная или своя) */
  base: number;
  max: number;
  /** нетто-ккал на 1 000 шагов для этого человека */
  kcalPer1000: number;
  onSave: (n: number) => void;
  onClose: () => void;
}) {
  const [n, setN] = useState(steps);
  const [text, setText] = useState(steps ? String(steps) : '');
  const apply = (v: number) => { const x = Math.max(0, Math.min(MAX_STEPS, Math.round(v))); setN(x); setText(x ? String(x) : ''); };

  return (
    <Sheet title="Шаги сегодня" subtitle="Введите число или двигайте ползунок. Автоматический импорт в веб-версии недоступен." onClose={onClose}>
      <div className="flex items-end justify-center gap-3">
        <input
          inputMode="numeric" autoFocus aria-label="Шагов за день"
          value={text} placeholder="0"
          onChange={(e) => {
            const t = e.target.value.replace(/\D/g, '').slice(0, 5);
            setText(t);
            setN(t ? Math.min(MAX_STEPS, +t) : 0);
          }}
          className="w-44 rounded-2xl bg-white px-3 py-2 text-center font-display text-5xl outline-none ring-2 ring-transparent focus:ring-brand"
        />
        <span className="pb-3 text-lg text-emerald-500">+{Math.round((n / 1000) * kcalPer1000)} ккал</span>
      </div>

      <input type="range" min={0} max={Math.max(max + 4000, 16000)} step={100} value={Math.min(n, Math.max(max + 4000, 16000))}
        onChange={(e) => apply(+e.target.value)} className="mt-5 w-full accent-[#10B981]" />

      <div className="mt-3 flex justify-center gap-2">
        {[-1000, -500, 500, 1000].map((d) => (
          <button key={d} onClick={() => apply(n + d)} className="rounded-full bg-white px-4 py-2 text-sm text-gray-600">{d > 0 ? '+' : '−'}{Math.abs(d)}</button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {([['ЦЕЛЬ', base], ['МАКС', max]] as const).map(([l, v]) => (
          <button key={l} onClick={() => apply(v)} className={`rounded-2xl bg-white p-4 text-left ${n === v ? 'ring-2 ring-emerald-400' : ''}`}>
            <div className="text-xs tracking-widest text-gray-400">{l}</div>
            <div className="font-display text-2xl">{v.toLocaleString('ru')}</div>
            <div className="text-sm text-gray-400">{n >= v ? 'выполнено' : `ещё ${(v - n).toLocaleString('ru')}`}</div>
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-gray-400">Ккал — нетто (без покоя): шаги × длина шага × вес × 0,5 ккал/кг/км. Длина шага считается по росту.</p>

      <div className="mt-5 flex gap-3">
        <button onClick={() => { onSave(0); onClose(); }} className="rounded-full border border-gray-200 bg-white px-5 py-3">Сбросить</button>
        <button onClick={() => { onSave(n); onClose(); }} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">Сохранить</button>
      </div>
    </Sheet>
  );
}
