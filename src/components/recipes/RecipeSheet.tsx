'use client';
import { useMemo, useState } from 'react';
import Sheet from '@/components/Sheet';
import { amountText, nearestVariant, parseKey, scaleFactor, PLAN_TITLES, type Ing, type Recipe } from '@/lib/recipes';
import { mapVariant } from '@/lib/match';

const GROUPS: [keyof Recipe['variants'][string]['i'], string][] = [
  ['p', 'БЕЛКИ'], ['f', 'ЖИРЫ'], ['c', 'УГЛЕВОДЫ'], ['o', 'ДРУГОЕ'],
];

export interface Target {
  slug: string;
  name: string;
  kcal: number;
}

const SLOTS: [string, string][] = [['breakfast', 'Завтрак'], ['lunch', 'Обед'], ['dinner', 'Ужин'], ['snack1', 'Перекус']];

export default function RecipeSheet({
  r, me, others, onAdd, onClose,
}: {
  r: Recipe;
  me: Target;
  /** другие профили для кнопки «Приготовили на двоих» */
  others: Target[];
  onAdd: (targets: { slug: string; items: { groupId: string; grams: number }[] }[], slot: string) => void;
  onClose: () => void;
}) {
  const keys = Object.keys(r.variants);
  const isPlan = r.src === 'plan';
  const [who, setWho] = useState<string>(me.slug);
  const [slot, setSlot] = useState(r.cat === 'breakfast' ? 'breakfast' : r.cat === 'dinner' ? 'dinner' : r.cat === 'snack' ? 'snack1' : 'lunch');
  const [done, setDone] = useState(false);

  const person = [me, ...others].find((x) => x.slug === who)!;

  // для плановых рецептов берём ближайший калораж; для сборников — масштаб от калоража сборника
  const key = isPlan ? nearestVariant(keys, person.kcal) : 'base';
  const parsed = parseKey(key);
  const baseKcal = isPlan ? parsed!.kcal : r.baseKcal ?? null;
  const k = baseKcal ? scaleFactor(person.kcal, baseKcal) : 1;
  const v = r.variants[key];
  const steps = r.steps ?? v.s ?? [];
  const mapped = useMemo(() => mapVariant(v, k), [v, k]);

  const row = (x: Ing, i: number) => (
    <li key={i} className="flex justify-between gap-3 py-0.5 text-sm">
      <span>{x.n}</span>
      <span className="shrink-0 text-gray-500">{amountText(x, k)}</span>
    </li>
  );

  const addFor = (slugs: string[]) => {
    const t = slugs.map((s) => {
      const pp = [me, ...others].find((x) => x.slug === s)!;
      const pk = isPlan ? nearestVariant(keys, pp.kcal) : 'base';
      const bk = isPlan ? parseKey(pk)!.kcal : r.baseKcal ?? null;
      return { slug: s, items: mapVariant(r.variants[pk], bk ? scaleFactor(pp.kcal, bk) : 1).items };
    });
    onAdd(t, slot);
    setDone(true);
  };

  return (
    <Sheet title={r.title} onClose={onClose}
      subtitle={[r.min ? `${r.min} мин` : null, isPlan && parsed ? `${PLAN_TITLES[parsed.type]} · ${parsed.kcal} ккал` : null, r.kcal ? `${r.kcal} ккал` : null].filter(Boolean).join(' · ') || undefined}>
      {others.length > 0 && (
        <div className="mb-3 flex gap-2">
          {[me, ...others].map((x) => (
            <button key={x.slug} onClick={() => setWho(x.slug)}
              className={`flex-1 rounded-full py-2 text-sm ${who === x.slug ? 'bg-brand text-white' : 'bg-white'}`}>{x.name} · {x.kcal}</button>
          ))}
        </div>
      )}

      {isPlan && parsed && Math.abs(parsed.kcal - person.kcal) > 50 && (
        <p className="mb-3 rounded-xl bg-sky-50 p-3 text-xs text-sky-700">
          В PDF есть рецепт на {parsed.kcal} ккал — граммовки пересчитаны под {person.kcal} ккал (×{k.toFixed(2).replace('.', ',')}).
        </p>
      )}
      {!isPlan && baseKcal && k !== 1 && (
        <p className="mb-3 rounded-xl bg-sky-50 p-3 text-xs text-sky-700">
          Граммовки в PDF рассчитаны на {baseKcal} ккал в день — пересчитаны под {person.kcal} ккал (×{k.toFixed(2).replace('.', ',')}).
        </p>
      )}

      {r.kcal != null && (
        <div className="mb-3 grid grid-cols-4 gap-2 text-center text-sm">
          {[['ккал', r.kcal], ['Б', r.p], ['Ж', r.f], ['У', r.c]].map(([l, x]) => (
            <div key={l as string} className="rounded-xl bg-white p-2"><div className="font-display text-lg">{x ?? '—'}</div><div className="text-xs text-gray-400">{l}</div></div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {GROUPS.map(([g, label]) => v.i[g].length > 0 && (
          <div key={g} className="rounded-2xl bg-white p-3">
            <div className="mb-1 text-xs font-semibold tracking-widest text-brand">{label}</div>
            <ul>{v.i[g].map(row)}</ul>
          </div>
        ))}
      </div>

      {steps.length > 0 && (
        <>
          <h3 className="mt-5 font-display text-lg">Приготовление</h3>
          <ol className="mt-2 space-y-2">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs text-sky-700">{i + 1}</span><span>{s}</span></li>
            ))}
          </ol>
        </>
      )}
      {r.tip && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">{r.tip}</p>}

      <div className="mt-6 rounded-2xl bg-white p-3">
        <div className="mb-2 flex gap-2 overflow-x-auto">
          {SLOTS.map(([s, l]) => (
            <button key={s} onClick={() => setSlot(s)} className={`shrink-0 rounded-full px-3 py-2 text-sm ${slot === s ? 'bg-brand text-white' : 'bg-gray-100'}`}>{l}</button>
          ))}
        </div>
        <div className="text-xs text-gray-500">
          В дневник попадёт то, что опознано в справочнике: ≈ {mapped.kcal} ккал
          {mapped.skipped.length > 0 && <> · не учтено: {mapped.skipped.slice(0, 4).join(', ')}{mapped.skipped.length > 4 ? '…' : ''}</>}.
          Овощи, специи и соусы без граммовки не добавляются.
        </div>
      </div>

      {done ? (
        <div className="mt-4 rounded-full bg-emerald-50 py-4 text-center font-semibold text-emerald-600">✓ Добавлено в дневник</div>
      ) : (
        <div className="mt-4 space-y-2">
          <button disabled={mapped.items.length === 0} onClick={() => addFor([who])}
            className="w-full rounded-full bg-brand py-4 text-lg font-semibold text-white disabled:opacity-40">
            + Добавить в дневник ({person.name})
          </button>
          {others.length > 0 && (
            <button onClick={() => addFor([me.slug, ...others.map((o) => o.slug)])}
              className="w-full rounded-full bg-white py-4 font-semibold text-brand">
              👥 Приготовили на двоих — каждому его порция
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
