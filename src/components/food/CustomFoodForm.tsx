'use client';
import { useMemo, useState } from 'react';
import Sheet from '@/components/Sheet';
import { NumField } from '@/components/profile/Field';
import { ERROR_TEXT, guessCategory, kcalFromMacros, toFood, validateDraft, type CustomDraft } from '@/lib/custom-food';
import type { FoodGroup } from '@/data/food-groups';

const EMPTY: CustomDraft = { name: '', p: 0, f: 0, c: 0, fiber: 0, kcalManual: null, unit: 'g', piece: false, pieceG: null, category: 'carb' };

export default function CustomFoodForm({
  onSave, onClose,
}: { onSave: (f: Omit<FoodGroup, 'id' | 'owner' | 'source'>) => void; onClose: () => void }) {
  const [d, setD] = useState<CustomDraft>(EMPTY);
  const [manualCat, setManualCat] = useState(false);
  const [showErr, setShowErr] = useState(false);
  const [manualKcal, setManualKcal] = useState(false);

  const set = (patch: Partial<CustomDraft>) =>
    setD((x) => {
      const n = { ...x, ...patch };
      // категория подбирается по преобладающему макронутриенту, пока её не выбрали руками
      return !manualCat && ('p' in patch || 'f' in patch || 'c' in patch) ? { ...n, category: guessCategory(n.p, n.f, n.c) } : n;
    });

  const auto = kcalFromMacros(d.p, d.f, d.c);
  const errors = useMemo(() => validateDraft(d), [d]);
  const per = d.unit === 'g' ? '100 г' : '100 мл';
  const num = (v: number | null) => v ?? 0;

  return (
    <Sheet title="Новый продукт" subtitle="Заполни по этикетке — обычно это меньше минуты." onClose={onClose}>
      <label className="block">
        <span className="text-xs text-gray-500">Название как на упаковке</span>
        <input value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="Например, Авокадо (Спар)"
          className="mt-1 w-full rounded-2xl bg-white px-3 py-3 outline-none" />
      </label>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs tracking-widest text-gray-400">ПИЩЕВАЯ ЦЕННОСТЬ на {per}</span>
        <div className="flex rounded-full bg-gray-100 p-1 text-sm">
          {(['g', 'ml'] as const).map((u) => (
            <button key={u} type="button" onClick={() => set({ unit: u })} className={`rounded-full px-4 py-1 ${d.unit === u ? 'bg-brand text-white' : ''}`}>{u === 'g' ? 'г' : 'мл'}</button>
          ))}
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-3">
        <NumField label="Белок" unit="г" value={d.p || null} onChange={(v) => set({ p: num(v) })} />
        <NumField label="Жир" unit="г" value={d.f || null} onChange={(v) => set({ f: num(v) })} />
        <NumField label="Углеводы" unit="г" value={d.c || null} onChange={(v) => set({ c: num(v) })} />
        <NumField label="Клетчатка" unit="г" value={d.fiber || null} onChange={(v) => set({ fiber: num(v) })} />
      </div>

      <div className="mt-3 rounded-2xl bg-sky-50 p-3">
        <div className="flex items-baseline justify-between">
          <div><span className="font-display text-3xl text-brand">{manualKcal ? num(d.kcalManual) : auto}</span> <span className="text-sm text-gray-500">ккал · {manualKcal ? 'указано вручную' : 'посчитали за тебя'}</span></div>
          <button type="button" onClick={() => { setManualKcal(!manualKcal); set({ kcalManual: manualKcal ? null : auto }); }} className="text-sm text-brand">
            {manualKcal ? 'Считать самому' : 'Ввести вручную'}
          </button>
        </div>
        {manualKcal && (
          <div className="mt-2"><NumField label={`Калории на ${per}`} unit="ккал" value={d.kcalManual} onChange={(v) => set({ kcalManual: v })} /></div>
        )}
      </div>

      <div className="mt-4 text-xs tracking-widest text-gray-400">К КАКОЙ ГРУППЕ ОТНОСИТСЯ</div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {([['protein', 'Белки'], ['fat', 'Жиры'], ['carb', 'Углеводы'], ['veggie', 'Овощи'], ['combo', 'Комбо']] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => { setManualCat(true); setD((x) => ({ ...x, category: k })); }}
            className={`rounded-2xl py-3 ${d.category === k ? 'bg-brand text-white' : 'bg-white'}`}>{l}</button>
        ))}
      </div>
      <p className="mt-1 text-xs text-gray-400">От группы зависит, где продукт показан в плане. «Комбо» — готовые блюда, они не входят в квоты «нужно съесть».</p>

      <label className="card mt-4 flex items-center justify-between p-4">
        <span><span className="block">Штучный продукт</span><span className="block text-xs text-gray-400">яйцо, банан — вводить по штукам</span></span>
        <input type="checkbox" checked={d.piece} onChange={(e) => set({ piece: e.target.checked })} className="h-6 w-6 accent-[#2B8CBE]" />
      </label>
      {d.piece && <div className="mt-2"><NumField label="Вес одной штуки" unit="г" value={d.pieceG} onChange={(v) => set({ pieceG: v })} /></div>}

      <p className="mt-3 text-xs text-gray-400">🔒 Виден только тебе, никому не отправляется.</p>
      {showErr && errors.length > 0 && (
        <ul className="mt-3 space-y-1 rounded-xl bg-red-50 p-3 text-sm text-red-600">{errors.map((e) => <li key={e}>{ERROR_TEXT[e]}</li>)}</ul>
      )}
      <button type="button" onClick={() => { if (errors.length) return setShowErr(true); onSave(toFood(d)); onClose(); }}
        className="mt-4 w-full rounded-full bg-brand py-4 text-lg font-semibold text-white">Сохранить</button>
    </Sheet>
  );
}
