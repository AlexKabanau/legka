import { withBase } from './base-path';

export interface Ing {
  n: string;
  /** граммы, если указаны */
  g?: number;
  /** количество в исходных единицах (шт, ч.л., ...) */
  a?: number;
  u?: string;
  /** верхняя граница диапазона */
  m?: number;
  t?: string;
}

export interface Variant {
  i: { p: Ing[]; f: Ing[]; c: Ing[]; o: Ing[] };
  s?: string[];
}

export interface Recipe {
  id: string;
  title: string;
  cat: string;
  src: 'plan' | 'collection';
  coll?: string;
  baseKcal?: number | null;
  min?: number;
  kcal?: number;
  p?: number;
  f?: number;
  c?: number;
  fiber?: number;
  plan?: string;
  extended?: boolean;
  tip?: string;
  steps?: string[];
  variants: Record<string, Variant>;
}

export interface PlanDay { d: number; b: string; l: string; n: string }

export interface RecipeDb {
  plans: Record<string, Record<string, PlanDay[]>>;
  collections: Record<string, string>;
  recipes: Recipe[];
}

export const PLAN_TITLES: Record<string, string> = {
  classic: 'Классический',
  cutting: 'Для сушки',
  low_carb: 'Безуглеводный',
  keto: 'Кето',
  lactose_free: 'Безлактозный',
  vegetarian: 'Вегетарианский',
  business: 'Бизнес',
};

export const CAT_TITLES: Record<string, string> = {
  breakfast: 'Завтрак', lunch: 'Обед', dinner: 'Ужин', snack: 'Перекус',
  bowl: 'Боул', oat_pancake: 'Овсяноблин', smoothie: 'Смузи', dessert: 'Десерт', picnic: 'Пикник', easter: 'Пасха',
};

let cache: Promise<RecipeDb> | null = null;
export function loadRecipes(): Promise<RecipeDb> {
  if (!cache) {
    cache = fetch(withBase('/data/recipes.json')).then((r) => {
      if (!r.ok) throw new Error(`recipes.json: ${r.status}`);
      return r.json() as Promise<RecipeDb>;
    });
    cache.catch(() => { cache = null; });
  }
  return cache;
}

/** 'cutting:1600' → { type: 'cutting', kcal: 1600 }; 'base' → null */
export function parseKey(key: string): { type: string; kcal: number } | null {
  const [type, kcal] = key.split(':');
  return kcal ? { type, kcal: Number(kcal) } : null;
}

/** Вариант с калоражем, ближайшим к цели. Среди равноудалённых — меньший. */
export function nearestVariant(keys: string[], target: number, preferType?: string): string {
  const parsed = keys.map((k) => ({ k, p: parseKey(k) })).filter((x) => x.p);
  if (!parsed.length) return keys[0];
  const pool = preferType && parsed.some((x) => x.p!.type === preferType) ? parsed.filter((x) => x.p!.type === preferType) : parsed;
  return pool.sort((a, b) => Math.abs(a.p!.kcal - target) - Math.abs(b.p!.kcal - target) || a.p!.kcal - b.p!.kcal)[0].k;
}

/** Множитель граммовок. Близкий к 1 (±3%) считаем единицей, чтобы не плодить «98 г». */
export function scaleFactor(target: number, base: number): number {
  const k = target / base;
  return Math.abs(k - 1) <= 0.03 ? 1 : k;
}

const round = (n: number, step: number) => Math.round(n / step) * step;
const fmt = (n: number) => String(n).replace('.', ',');

export function amountText(x: Ing, k: number): string {
  if (x.g != null) return `${Math.round(x.g * k)} г`;
  if (x.a != null) {
    const unit = x.u ?? '';
    const piece = unit === 'шт' || unit.startsWith('зубч') || unit.startsWith('веточ');
    const f = (v: number) => fmt(piece ? Math.max(0.5, round(v * k, 0.5)) : Math.round(v * k * 10) / 10);
    return x.m != null ? `${f(x.a)}–${f(x.m)} ${unit}`.trim() : `${f(x.a)} ${unit}`.trim();
  }
  return x.t ?? '';
}

export function searchText(r: Recipe): string {
  const names = Object.values(r.variants).flatMap((v) => [...v.i.p, ...v.i.f, ...v.i.c, ...v.i.o].map((x) => x.n));
  return (r.title + ' ' + [...new Set(names)].join(' ')).toLowerCase();
}
