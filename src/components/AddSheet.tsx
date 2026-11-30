'use client';
import { useState } from 'react';
import type { FoodGroup } from '@/data/food-groups';

const LIGHT = { green: 'bg-emerald-500', yellow: 'bg-amber-500', red: 'bg-red-500' } as const;

export default function AddSheet({
  group,
  normGrams,
  onSave,
  onClose,
}: {
  group: FoodGroup;
  /** граммовка «по норме»; null — квота закрыта */
  normGrams: number | null;
  onSave: (grams: number) => void;
  onClose: () => void;
}) {
  const [g, setG] = useState(normGrams ?? 100);
  const kcal = Math.round((g * group.kcal) / 100);
  const k = g / 100;
  const quick = [50, 100, 150, ...(normGrams ? [normGrams] : [])];
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/40" onClick={onClose}>
      <div className="mx-auto w-full max-w-md rounded-t-3xl bg-[#F0F4F8] p-5 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 h-1 w-10 self-center rounded-full bg-gray-300 mx-auto" />
        <div className="flex items-center justify-center gap-2 font-display text-xl">
          {group.name}
          <span className={`inline-block h-3 w-3 rounded ${LIGHT[group.light]}`} />
        </div>
        {normGrams && <div className="mt-1 text-center text-sm text-brand">по норме {normGrams} г ★</div>}
        <div className="mt-2 text-center text-xs text-gray-500">
          Б {(group.p * k).toFixed(0)} · Ж {(group.f * k).toFixed(0)} · У {(group.c * k).toFixed(0)} г
        </div>
        <div className="mx-auto mt-3 w-fit rounded-2xl bg-white px-6 py-3 text-4xl text-brand">
          {g}<span className="text-base text-gray-400"> г</span>
        </div>
        <div className="mt-1 text-center text-gray-400">{kcal} ккал</div>
        <input type="range" min={5} max={600} step={5} value={g} onChange={(e) => setG(+e.target.value)} className="mt-4 w-full accent-[#2B8CBE]" />
        <div className="mt-3 flex justify-between gap-2">
          {quick.map((q, i) => (
            <button key={i} onClick={() => setG(q)} className={`flex-1 rounded-full px-3 py-2 text-sm ${g === q ? 'bg-brand text-white' : 'bg-white'}`}>
              {q} г{q === normGrams ? ' ★' : ''}
            </button>
          ))}
        </div>
        <button onClick={() => onSave(g)} className="mt-5 w-full rounded-full bg-brand py-4 text-lg font-semibold text-white">
          Сохранить · {kcal} ккал
        </button>
      </div>
    </div>
  );
}
