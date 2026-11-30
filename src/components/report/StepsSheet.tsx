'use client';
import { useState } from 'react';
import Sheet from '@/components/Sheet';
import { stepsKcal } from '@/lib/medical-engine';

export default function StepsSheet({
  steps, base, max, weightKg, onSave, onClose,
}: { steps: number; base: number; max: number; weightKg: number; onSave: (n: number) => void; onClose: () => void }) {
  const [n, setN] = useState(steps);
  return (
    <Sheet title="Шаги сегодня" subtitle="Ручной ввод. Подключение к Health Connect в веб-версии недоступно." onClose={onClose}>
      <div className="text-center">
        <span className="font-display text-6xl">{n.toLocaleString('ru')}</span>
        <span className="ml-2 text-lg text-emerald-500">+{Math.round(stepsKcal(n, weightKg))} ккал</span>
      </div>
      <input type="range" min={0} max={max + 4000} step={100} value={n} onChange={(e) => setN(+e.target.value)} className="mt-5 w-full accent-[#10B981]" />
      <div className="mt-4 grid grid-cols-2 gap-3">
        {([['БАЗА', base], ['МАКС', max]] as const).map(([l, v]) => (
          <button key={l} onClick={() => setN(v)} className={`rounded-2xl bg-white p-4 text-left ${n === v ? 'ring-2 ring-emerald-400' : ''}`}>
            <div className="text-xs tracking-widest text-gray-400">{l}</div>
            <div className="font-display text-2xl">{v.toLocaleString('ru')}</div>
            <div className="text-sm text-gray-400">{n >= v ? 'выполнено' : `ещё ${(v - n).toLocaleString('ru')}`}</div>
          </button>
        ))}
      </div>
      <div className="mt-5 flex gap-3">
        <button onClick={() => { onSave(0); onClose(); }} className="rounded-full border border-gray-200 bg-white px-5 py-3">Сбросить</button>
        <button onClick={() => { onSave(n); onClose(); }} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">Сохранить</button>
      </div>
    </Sheet>
  );
}
