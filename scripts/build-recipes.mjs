#!/usr/bin/env node
/**
 * Собирает public/data/recipes.json из docs/reference/extracted/*.json.
 * Запуск: node scripts/build-recipes.mjs
 *
 * Ничего не досчитывает: КБЖУ остаётся null, если его нет в PDF.
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve('docs/reference/extracted');
const OUT = path.resolve('public/data/recipes.json');

/** Для какого калоража рассчитаны граммовки сборников (из сносок на страницах PDF). */
const COLLECTIONS = {
  breakfasts: { title: 'Завтраки', baseKcal: 1500 },
  dinners: { title: 'Ужины', baseKcal: 1500 },
  snacks: { title: 'Перекусы', baseKcal: 1500 },
  bowls: { title: 'Боулы', baseKcal: 1600 },
  'oat-pancakes': { title: 'Овсяноблины', baseKcal: 1600 },
  smoothies: { title: 'Смузи', baseKcal: 1600 },
  picnic: { title: 'Пикник', baseKcal: null },
  desserts: { title: 'ПП-десерты', baseKcal: null },
  easter: { title: 'Пасха', baseKcal: null },
};

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)));

const ing = (x) =>
  clean({ n: x.name, g: x.amount_g, a: x.amount, u: x.unit, m: x.amount_max, t: x.note });

const ingGroups = (i) => ({
  p: (i.protein ?? []).map(ing),
  f: (i.fat ?? []).map(ing),
  c: (i.carb ?? []).map(ing),
  o: (i.other ?? []).map(ing),
});

const read = (f) => JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
const files = fs.readdirSync(SRC);

/** @type {Record<string, any>} */
const recipes = {};
/** plans[type][kcal] = [{day, breakfast, lunch, dinner}] */
const plans = {};

for (const f of files.filter((x) => x.startsWith('plan-')).sort()) {
  const d = read(f);
  const kcal = d.base_plan_kcal;
  const key = `${d.plan_type}:${kcal}`;
  (plans[d.plan_type] ??= {})[kcal] = d.days.map((x) => ({ d: x.day, b: x.breakfast, l: x.lunch, n: x.dinner }));
  for (const r of d.recipes) {
    const rec = (recipes[r.id] ??= { id: r.id, title: r.title, cat: r.category, src: 'plan', variants: {} });
    if (r.prep_time_min && !rec.min) rec.min = r.prep_time_min;
    rec.variants[key] = { i: ingGroups(r.ingredients), s: r.steps };
  }
}

// шаги, одинаковые у всех вариантов, храним один раз
for (const rec of Object.values(recipes)) {
  const vs = Object.values(rec.variants);
  const first = JSON.stringify(vs[0].s);
  if (vs.every((v) => JSON.stringify(v.s) === first)) {
    rec.steps = vs[0].s;
    for (const v of vs) delete v.s;
  }
}

for (const [slug, meta] of Object.entries(COLLECTIONS)) {
  const d = read(`collection-${slug}.json`);
  for (const r of d.recipes) {
    const id = `${slug}/${r.id}`;
    recipes[id] = clean({
      id,
      title: r.title,
      cat: r.category,
      src: 'collection',
      coll: slug,
      baseKcal: meta.baseKcal,
      min: r.prep_time_min,
      kcal: r.kcal,
      p: r.protein,
      f: r.fat,
      c: r.carb,
      fiber: r.fiber,
      plan: r.plan,
      extended: r.extended_plan_only,
      tip: r.tip,
      steps: r.steps,
      variants: { base: { i: ingGroups(r.ingredients) } },
    });
  }
}

const out = {
  plans,
  collections: Object.fromEntries(Object.entries(COLLECTIONS).map(([k, v]) => [k, v.title])),
  recipes: Object.values(recipes),
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
const kb = Math.round(fs.statSync(OUT).size / 1024);
console.log(`recipes: ${out.recipes.length}, plans: ${Object.keys(plans).length} типов, ${kb} КБ`);
