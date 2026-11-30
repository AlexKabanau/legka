'use client';
import { useEffect, useMemo, useState } from 'react';
import { X, Plus } from 'lucide-react';
import { useStore, dayKey, todayStr } from '@/lib/store';
import * as eng from '@/lib/medical-engine';
import { FOOD_GROUPS, CATEGORY_TITLES, groupById, type FoodGroup, type MacroCategory } from '@/data/food-groups';
import Ring from '@/components/Ring';
import AddSheet from '@/components/AddSheet';
import { deriveFor } from '@/lib/derive';
import { stepKcal } from '@/lib/steps';
import Link from 'next/link';
import { PiggyBank, Search, Settings } from 'lucide-react';
import FoodSearchSheet from '@/components/food/FoodSearchSheet';
import CustomFoodForm from '@/components/food/CustomFoodForm';
import { summarize } from '@/lib/day';
import PiggySheet from '@/components/PiggySheet';

const SLOT_TITLES: Record<string, string> = {
  breakfast: '🍳 Завтрак', lunch: '🍲 Обед', dinner: '🥗 Ужин', snack1: '🍎 Перекус', snack2: '🍎 Перекус 2',
};
const CATS: MacroCategory[] = ['protein', 'fat', 'carb'];
const shiftDate = (d: string, n: number) => {
  const x = new Date(d + 'T12:00:00');
  x.setDate(x.getDate() + n);
  return todayStr(x);
};

export default function PlanPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { profiles, activeSlug, entries, setActive, addEntry, removeEntry, patchLog, addCustomFood, removeCustomFood } = useStore();
  const allCustom = useStore((s) => s.customFoods);
  const [piggy, setPiggy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [creating, setCreating] = useState(false);
  const p0 = profiles.find((x) => x.slug === activeSlug)!;
  const today = todayStr();
  const measurements = useStore((s) => s.measurements[p0.slug]) ?? [];
  const logs = useStore((s) => s.logs);
  const dv = deriveFor(p0, { measurements: { [p0.slug]: measurements }, logs }, today);
  // targetKcal для остальной страницы — из анкеты (авто или ручная)
  const p = { ...p0, targetKcal: dv.targetKcal };
  const [date, setDate] = useState(today);
  const [slot, setSlot] = useState('breakfast');
  const [adding, setAdding] = useState<FoodGroup | null>(null);

  const myFoods = allCustom.filter((f) => f.owner === p.slug);
  const usedIds = new Set(Object.entries(entries).filter(([k]) => k.startsWith(`${p.slug}|`)).flatMap(([, l]) => l.map((e) => e.groupId)));
  const dayEntries = entries[dayKey(p.slug, date)] ?? [];
  const budgets = useMemo(() => eng.mealBudgets(p.targetKcal, p.mealsPerDay), [p.targetKcal, p.mealsPerDay]);
  const slots = Object.keys(budgets);
  const activeSlot = slots.includes(slot) ? slot : slots[0];

  const calc = (list: typeof dayEntries) =>
    list.reduce(
      (a, e) => {
        const g = groupById(e.groupId);
        if (!g) return a;
        const k = e.grams / 100;
        return { kcal: a.kcal + g.kcal * k, p: a.p + g.p * k, f: a.f + g.f * k, c: a.c + g.c * k, fiber: a.fiber + g.fiber * k };
      },
      { kcal: 0, p: 0, f: 0, c: 0, fiber: 0 },
    );
  const total = calc(dayEntries);
  const slotEntries = dayEntries.filter((e) => e.slot === activeSlot);
  const quota = eng.mealQuota(budgets[activeSlot]);
  const targets = eng.macroTargets(p.targetWeightKg, p.targetKcal);

  const eatenInCat = (cat: MacroCategory) =>
    slotEntries.reduce((s, e) => {
      const g = groupById(e.groupId);
      return g && g.category === cat ? s + (g.kcal * e.grams) / 100 : s;
    }, 0);

  const hint = (g: FoodGroup): { text: string; grams: number | null } => {
    if (g.category === 'veggie' || g.category === 'combo') return { text: `${g.kcal} ккал/100 г`, grams: null };
    const rem = quota[g.category as 'protein' | 'fat' | 'carb'] - eatenInCat(g.category);
    const gr = eng.gramsToCloseQuota(rem, g.kcal);
    if (gr == null) return { text: 'норма закрыта', grams: null };
    if (g.pieceG) {
      const n = Math.max(1, Math.round(gr / g.pieceG));
      return { text: `нужно ${g.id === 'exponenta' ? 'выпить' : 'съесть'} ${n} ${g.pieceUnit}`, grams: n * g.pieceG };
    }
    return { text: `нужно съесть ${gr} г`, grams: gr };
  };

  if (!mounted) return null;
  const pct = Math.round((total.kcal / p.targetKcal) * 100);

  return (
    <div>
      <header className="flex items-start justify-between">
        <div>
          <div className="text-[11px] tracking-widest text-gray-400">КАЛЬКУЛЯТОР КАЛОРИЙ</div>
          <h1 className="font-display text-2xl">План питания</h1>
        </div>
        <div className="flex items-center gap-1">
          {profiles.map((x) => (
            <button key={x.slug} onClick={() => setActive(x.slug)}
              className={`rounded-full px-3 py-2 text-sm ${x.slug === p.slug ? 'bg-brand text-white' : 'bg-white'}`}>
              {x.name}
            </button>
          ))}
          <button onClick={() => setPiggy(true)} aria-label="Копилка" className="flex items-center gap-1 rounded-full bg-white px-3 py-2 text-sm text-brand">
            <PiggyBank size={16} /> <b>{p0.piggyPoints}</b>
          </button>
          <Link href="/profile" aria-label="Профиль" className="rounded-full bg-white p-2.5"><Settings size={18} /></Link>
        </div>
      </header>

      {!p.completed && (
        <Link href="/profile" className="mt-2 block rounded-2xl bg-amber-50 p-3 text-sm text-amber-700">
          Анкета «{p.name}» не заполнена: цель {dv.targetKcal} ккал приблизительная. Заполнить →
        </Link>
      )}

      <div className="mt-3 flex gap-2">
        {[['Вчера', -1], ['Сегодня', 0], ['Завтра', 1]].map(([l, n]) => {
          const d = shiftDate(today, n as number);
          return (
            <button key={l as string} onClick={() => setDate(d)}
              className={`flex-1 rounded-full py-2 font-display ${date === d ? 'bg-brand text-white' : 'bg-white'}`}>
              {l}
            </button>
          );
        })}
      </div>

      <section className="card mt-4 p-5">
        <div className="flex items-baseline justify-between">
          <div className="font-display text-5xl">{Math.round(total.kcal)}<span className="text-base text-gray-400"> / {p.targetKcal.toLocaleString('ru')} ккал</span></div>
          <div className="text-xl text-brand">{pct}%</div>
        </div>
        <div className="mt-4 grid grid-cols-4">
          <Ring value={total.p} min={targets.protein.min} max={targets.protein.max} label="Б" />
          <Ring value={total.f} min={targets.fat.min} max={targets.fat.max} label="Ж" />
          <Ring value={total.c} min={targets.carb.min} max={targets.carb.max} label="У" />
          <Ring value={total.fiber} min={targets.fiber.min} max={targets.fiber.max} label="К" />
        </div>
      </section>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {slots.map((s) => {
          const eaten = Math.round(calc(dayEntries.filter((e) => e.slot === s)).kcal);
          return (
            <button key={s} onClick={() => setSlot(s)}
              className={`min-w-[140px] rounded-2xl border-2 bg-white px-4 py-2 text-left ${s === activeSlot ? 'border-brand' : 'border-transparent'}`}>
              <div className={s === activeSlot ? 'text-brand' : ''}>{SLOT_TITLES[s]}</div>
              <div className="text-sm"><b>{eaten}</b> <span className="text-gray-400">/ {budgets[s]} ккал</span></div>
            </button>
          );
        })}
      </div>

      {CATS.map((cat) => {
        const list = [...FOOD_GROUPS, ...myFoods].filter((g) => g.category === cat);
        const sumG = slotEntries.filter((e) => groupById(e.groupId)?.category === cat).reduce((s, e) => s + e.grams, 0);
        return (
          <section key={cat} className="card mt-4 overflow-hidden">
            <div className="flex items-center justify-between p-4">
              <div className="font-display text-xl">{CATEGORY_TITLES[cat].emoji} {CATEGORY_TITLES[cat].title}</div>
              <div className="text-sm text-gray-400">{Math.round(sumG)} г</div>
            </div>
            {list.map((g) => {
              const added = slotEntries.filter((e) => e.groupId === g.id);
              const h = hint(g);
              return (
                <div key={g.id}>
                  {added.map((e) => (
                    <div key={e.id} className="flex items-center gap-3 bg-sky-50 px-4 py-2">
                      <span className="text-3xl">{g.emoji}</span>
                      <div className="flex-1"><div>{g.name}</div><div className="text-sm text-gray-400">{e.grams} г</div></div>
                      <button onClick={() => removeEntry(p.slug, date, e.id)}><X size={20} className="text-gray-400" /></button>
                    </div>
                  ))}
                  <button onClick={() => setAdding(g)} className="flex w-full items-center gap-3 px-4 py-2 text-left">
                    <span className="relative text-3xl">{g.emoji}
                      <span className={`absolute -left-1 -top-1 h-2.5 w-2.5 rounded-sm ${g.light === 'green' ? 'bg-emerald-500' : g.light === 'yellow' ? 'bg-amber-500' : 'bg-red-500'}`} />
                    </span>
                    <div className="flex-1"><div>{g.name}</div><div className="text-sm text-gray-400">{h.text}</div></div>
                    <Plus size={20} className="text-gray-400" />
                  </button>
                </div>
              );
            })}
          </section>
        );
      })}

      <section className="mt-4 overflow-hidden rounded-3xl bg-white shadow-sm">
        <div className="flex items-center justify-between p-4">
          <div className="font-display text-xl">{CATEGORY_TITLES.combo.emoji} {CATEGORY_TITLES.combo.title}</div>
          <div className="text-sm text-gray-400">{Math.round(slotEntries.filter((e) => groupById(e.groupId)?.category === 'combo').reduce((s, e) => s + e.grams, 0))} г</div>
        </div>
        {slotEntries.filter((e) => groupById(e.groupId)?.category === 'combo').map((e) => {
          const g = groupById(e.groupId)!;
          return (
            <div key={e.id} className="flex items-center gap-3 bg-sky-50 px-4 py-2">
              <span className="text-3xl">{g.emoji}</span>
              <div className="flex-1"><div>{g.name}</div><div className="text-sm text-gray-400">{e.grams} г · {Math.round((g.kcal * e.grams) / 100)} ккал</div></div>
              <button onClick={() => removeEntry(p.slug, date, e.id)} aria-label="Убрать"><X size={20} className="text-gray-400" /></button>
            </div>
          );
        })}
        {myFoods.filter((g) => g.category === 'combo').map((g) => (
          <button key={g.id} onClick={() => setAdding(g)} className="flex w-full items-center gap-3 px-4 py-2 text-left">
            <span className="text-3xl">{g.emoji}</span>
            <div className="flex-1"><div>{g.name}</div><div className="text-sm text-gray-400">{g.kcal} ккал/100 г</div></div>
            <Plus size={20} className="text-gray-400" />
          </button>
        ))}
        <p className="p-3 text-xs text-gray-500">Готовые блюда и сложные продукты (пирог, пицца, суши). Их состава у нас нет — заведите продукт по этикетке через «Найти / свой продукт» и отметьте «Комбо».</p>
      </section>

      <section className="mt-4 overflow-hidden rounded-3xl bg-white shadow-sm">
        <div className="flex items-center justify-between p-4">
          <div className="font-display text-xl">{CATEGORY_TITLES.veggie.emoji} {CATEGORY_TITLES.veggie.title}</div>
          <div className="text-sm text-gray-400">{Math.round(slotEntries.filter((e) => groupById(e.groupId)?.category === 'veggie').reduce((s, e) => s + e.grams, 0))} г</div>
        </div>
        <div className="bg-[#ECFDF5]">
          {[...FOOD_GROUPS, ...myFoods].filter((g) => g.category === 'veggie').map((g) => (
            <div key={g.id}>
              {slotEntries.filter((e) => e.groupId === g.id).map((e) => (
                <div key={e.id} className="flex items-center gap-3 bg-sky-100 px-4 py-2">
                  <span className="text-3xl">{g.emoji}</span>
                  <div className="flex-1"><div>{g.name}</div><div className="text-sm text-gray-500">{e.grams} г</div></div>
                  <button onClick={() => removeEntry(p.slug, date, e.id)} aria-label="Убрать"><X size={20} className="text-gray-400" /></button>
                </div>
              ))}
              <button onClick={() => setAdding(g)} className="flex w-full items-center gap-3 px-4 py-2 text-left">
                <span className="relative text-3xl">{g.emoji}<span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-sm bg-emerald-500" /></span>
                <div className="flex-1"><div>{g.name}</div></div>
                <Plus size={20} className="text-gray-400" />
              </button>
            </div>
          ))}
        </div>
        <p className="p-3 text-xs text-gray-500">Рекомендуем не меньше 400 г овощей в сутки. Значения на 100 г — из USDA FoodData Central (сырые).</p>
      </section>

      <button onClick={() => setSearching(true)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white py-4 text-brand shadow-sm">
        <Search size={18} /> Найти / свой продукт
      </button>

      <p className="mt-6 text-xs text-gray-400">
        «Лёгка» — не медицинская услуга и не заменяет консультацию врача. Планы и показатели носят справочный характер.
      </p>

      {piggy && (() => {
        const L = logs[dayKey(p.slug, date)];
        const sum = summarize({ p: { ...p, startDate: p.startDate ?? date }, entries, logs, date, moveKcal: stepKcal(L?.steps ?? 0, dv.weightKg, dv.heightCm, p.gender) + (L?.workoutKcal ?? 0) });
        return <PiggySheet balance={sum.points.available} s={sum} onCheat={(on) => patchLog(p.slug, date, { cheat: on })} onClose={() => setPiggy(false)} />;
      })()}

      {searching && (
        <FoodSearchSheet custom={myFoods} usedIds={usedIds}
          onPick={(g) => { setSearching(false); setAdding(g); }}
          onCreate={() => { setSearching(false); setCreating(true); }}
          onRemove={removeCustomFood} onClose={() => setSearching(false)} />
      )}
      {creating && <CustomFoodForm onSave={(f) => { addCustomFood(f, p.slug); }} onClose={() => { setCreating(false); setSearching(true); }} />}

      {adding && (
        <AddSheet
          group={adding}
          normGrams={hint(adding).grams}
          onClose={() => setAdding(null)}
          onSave={(grams) => { addEntry(p.slug, date, { groupId: adding.id, slot: activeSlot, grams }); setAdding(null); }}
        />
      )}
    </div>
  );
}
