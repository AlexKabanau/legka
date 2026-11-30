'use client';
import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useStore, todayStr } from '@/lib/store';
import { deriveFor } from '@/lib/derive';
import { CAT_TITLES, PLAN_TITLES, loadRecipes, nearestVariant, searchText, parseKey, type PlanDay, type Recipe, type RecipeDb } from '@/lib/recipes';
import RecipeSheet, { type Target } from '@/components/recipes/RecipeSheet';

type Mode = { kind: 'all' } | { kind: 'plan'; type: string } | { kind: 'cat'; cat: string } | { kind: 'coll'; coll: string };

const CATS: [string, string][] = [
  ['breakfast', 'Завтраки'], ['lunch', 'Обеды'], ['dinner', 'Ужины'], ['snack', 'Перекусы'],
  ['oat_pancake', 'Овсяноблины'], ['bowl', 'Боулы'], ['smoothie', 'Смузи'], ['dessert', 'ПП-десерты'], ['picnic', 'Пикник'], ['easter', 'Пасха'],
];

export default function RecipesPage() {
  const [db, setDb] = useState<RecipeDb | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { loadRecipes().then(setDb).catch(() => setErr(true)); }, []);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [mode, setMode] = useState<Mode>({ kind: 'all' });
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Recipe | null>(null);
  const [applied, setApplied] = useState<string | null>(null);
  const { profiles, activeSlug, measurements, logs, addEntry } = useStore();

  const targets: Target[] = useMemo(
    () => profiles.map((p) => ({ slug: p.slug, name: p.name, kcal: deriveFor(p, { measurements, logs }, todayStr()).targetKcal })),
    [profiles, measurements, logs],
  );
  const byId = useMemo(() => new Map((db?.recipes ?? []).map((r) => [r.id, r])), [db]);
  const index = useMemo(() => new Map((db?.recipes ?? []).map((r) => [r.id, searchText(r)])), [db]);

  if (!mounted) return null;
  const me = targets.find((t) => t.slug === activeSlug) ?? targets[0];
  const others = targets.filter((t) => t.slug !== me.slug);

  const planTypes = db ? Object.keys(db.plans) : [];
  const needle = q.trim().toLowerCase();
  const list = (db?.recipes ?? []).filter((r) => {
    if (needle && !index.get(r.id)!.includes(needle)) return false;
    if (mode.kind === 'cat') return r.cat === mode.cat;
    if (mode.kind === 'coll') return r.coll === mode.coll;
    return true;
  });

  // 7-дневный план: калораж, ближайший к цели пользователя
  const planDays: { key: string; days: PlanDay[] } | null = (() => {
    if (!db || mode.kind !== 'plan') return null;
    const variants = db.plans[mode.type] ?? {};
    const key = nearestVariant(Object.keys(variants).map((k) => `${mode.type}:${k}`), me.kcal, mode.type);
    return { key, days: variants[parseKey(key)!.kcal] };
  })();

  const addAll = (targetsArr: { slug: string; items: { groupId: string; grams: number }[] }[], slot: string) => {
    for (const t of targetsArr) for (const it of t.items) addEntry(t.slug, todayStr(), { groupId: it.groupId, slot, grams: it.grams });
  };

  const Chip = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
    <button onClick={onClick} className={`shrink-0 rounded-full px-4 py-2 text-sm ${active ? 'bg-brand text-white' : 'bg-white'}`}>{children}</button>
  );

  return (
    <div>
      <h1 className="font-display text-2xl">Рецепты</h1>
      <div className="mt-3 flex items-center gap-2 rounded-full bg-white px-4">
        <Search size={18} className="text-gray-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Название или ингредиент: тофу, треска…" className="w-full bg-transparent py-3 outline-none" />
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        <Chip active={mode.kind === 'all'} onClick={() => setMode({ kind: 'all' })}>Все рецепты</Chip>
        {planTypes.map((t) => (
          <Chip key={t} active={mode.kind === 'plan' && mode.type === t} onClick={() => setMode({ kind: 'plan', type: t })}>📅 {PLAN_TITLES[t]}</Chip>
        ))}
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {CATS.map(([c, l]) => (
          <Chip key={c} active={mode.kind === 'cat' && mode.cat === c} onClick={() => setMode({ kind: 'cat', cat: c })}>{l}</Chip>
        ))}
      </div>

      {err && <div className="card mt-4 p-4 text-center text-red-500">Не удалось загрузить рецепты. Проверьте соединение.</div>}
      {!db && !err && <div className="card mt-4 p-6 text-center text-gray-400">Загрузка…</div>}

      {planDays && db && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-gray-500">
            План «{PLAN_TITLES[(mode as { type: string }).type]}» на {parseKey(planDays.key)!.kcal} ккал — ближайший к вашей цели ({me.kcal}).
          </p>
          {planDays.days.map((day) => (
            <div key={day.d} className="card p-4">
              <div className="flex items-center justify-between">
                <div className="font-display text-lg">ДЕНЬ {day.d}</div>
                <button onClick={() => {
                  for (const [slot, id] of [['breakfast', day.b], ['lunch', day.l], ['dinner', day.n]] as const) {
                    const r = byId.get(id); if (!r) continue;
                    const v = r.variants[planDays.key] ?? Object.values(r.variants)[0];
                    import('@/lib/match').then(({ mapVariant }) => {
                      const base = parseKey(planDays.key)!.kcal;
                      const k = Math.abs(me.kcal / base - 1) <= 0.03 ? 1 : me.kcal / base;
                      for (const it of mapVariant(v, k).items) addEntry(me.slug, todayStr(), { groupId: it.groupId, slot, grams: it.grams });
                    });
                  }
                  setApplied(`${mode.kind}-${day.d}`);
                  setTimeout(() => setApplied(null), 2500);
                }} className="rounded-full bg-sky-50 px-3 py-2 text-xs text-brand">
                  {applied === `plan-${day.d}` ? '✓ Добавлено' : 'Применить в План'}
                </button>
              </div>
              {([['Завтрак', day.b], ['Обед', day.l], ['Ужин', day.n]] as const).map(([l, id]) => {
                const r = byId.get(id);
                return r ? (
                  <button key={l} onClick={() => setOpen(r)} className="mt-2 flex w-full items-center gap-3 rounded-xl bg-gray-50 px-3 py-2 text-left">
                    <span className="w-16 shrink-0 text-xs text-gray-400">{l}</span><span>{r.title}</span>
                  </button>
                ) : null;
              })}
            </div>
          ))}
        </div>
      )}

      {db && !planDays && (
        <>
          <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
            <span>Найдено {list.length}</span>
            {mode.kind === 'all' && <span className="text-xs">выберите «📅 …», чтобы увидеть план на 7 дней</span>}
          </div>
          <div className="mt-2 space-y-3">
            {list.slice(0, 80).map((r) => (
              <button key={r.id} onClick={() => setOpen(r)} className="card block w-full p-4 text-left">
                <div className="flex gap-2 text-xs">
                  <span className="rounded-full bg-orange-50 px-2 py-0.5 text-orange-600">Рецепт</span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-600">{CAT_TITLES[r.cat] ?? r.cat}</span>
                  {r.extended && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-600">расширенный план</span>}
                </div>
                <div className="mt-1 font-display text-lg leading-tight">{r.title}</div>
                <div className="text-sm text-gray-400">
                  {[r.kcal ? `${r.kcal} ккал` : null, r.min ? `${r.min} мин` : null, r.src === 'plan' ? `${Object.keys(r.variants).length} вариант. по калоражу` : null].filter(Boolean).join(' · ')}
                </div>
              </button>
            ))}
            {list.length > 80 && <p className="py-2 text-center text-sm text-gray-400">Показаны первые 80 — уточните поиск или фильтр.</p>}
            {list.length === 0 && <div className="card p-6 text-center text-gray-400">Ничего не найдено</div>}
          </div>
        </>
      )}

      {open && (
        <RecipeSheet r={open} me={me} others={others} onAdd={addAll} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
