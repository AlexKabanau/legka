/**
 * Медицинское ядро «Лёгка». Чистые функции, без побочных эффектов.
 *
 * Источники:
 *  - Katch & McArdle (1996) — BMR по безжировой массе.
 *  - Mifflin et al. (1990), Am J Clin Nutr 51:241 — BMR по росту/весу/возрасту.
 *  - Ainsworth et al., Compendium of Physical Activities — MET ходьбы 3.5.
 *  - Wishnofsky (1958) — 7700 ккал ≈ 1 кг жировой ткани.
 *  - ISSN position stand (Jäger 2017) — белок 1.4–2.0 г/кг при дефиците.
 *  - WHO/FAO — PAL 1.2–1.4 для неспортивного быта; клетчатка 20–30 г.
 */

export type Gender = 'male' | 'female';

/* ---------- 3.1 BMR ---------- */

export function leanBodyMassKg(weightKg: number, bodyFatPct: number): number {
  return weightKg * (1 - bodyFatPct / 100);
}

/** Katch-McArdle: BMR = 370 + 21.6 × LBM */
export function bmrKatchMcArdle(weightKg: number, bodyFatPct: number): number {
  return 370 + 21.6 * leanBodyMassKg(weightKg, bodyFatPct);
}

/** Mifflin-St Jeor */
export function bmrMifflin(p: {
  gender: Gender;
  weightKg: number;
  heightCm: number;
  ageYears: number;
}): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.ageYears;
  return base + (p.gender === 'male' ? 5 : -161);
}

/** Двухуровневый выбор: есть % жира — Katch-McArdle, иначе Mifflin. */
export function bmr(p: {
  gender: Gender;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  bodyFatPct?: number | null;
}): number {
  if (p.bodyFatPct != null && p.bodyFatPct > 0 && p.bodyFatPct < 70) {
    return bmrKatchMcArdle(p.weightKg, p.bodyFatPct);
  }
  return bmrMifflin(p);
}

/* ---------- 3.2 TDEE ---------- */

export const PAL_SEDENTARY = 1.2;
export const PAL_ON_FEET = 1.3;
export const PAL_PHYSICAL = 1.4;

/** Ккал от шагов (упрощённая формула ТЗ): шаги × вес × 0.0005. */
export function stepsKcal(steps: number, weightKg: number): number {
  return steps * weightKg * 0.0005;
}

/** Ккал тренировки по MET: MET × вес × часы. */
export function workoutKcal(met: number, weightKg: number, minutes: number): number {
  return met * weightKg * (minutes / 60);
}

/**
 * Нетто-расход тренировки: (MET − 1) × вес × часы. Покой в эти минуты уже учтён в BMR × PAL,
 * поэтому брутто-формула из ТЗ (MET × вес × часы) считала бы его дважды — так же, как и для шагов.
 */
export function workoutKcalNet(met: number, weightKg: number, minutes: number): number {
  return Math.max(0, met - 1) * weightKg * (minutes / 60);
}

export function tdee(p: {
  bmr: number;
  palBase: number;
  steps: number;
  weightKg: number;
  workoutsKcal: number;
}): number {
  return p.bmr * p.palBase + stepsKcal(p.steps, p.weightKg) + p.workoutsKcal;
}

/* ---------- 3.3 Бюджет и дефицит ---------- */

export const KCAL_PER_KG_FAT = 7700;
export const DEFAULT_DEFICIT_KCAL = 400;
export const MIN_SAFE_KCAL: Record<Gender, number> = { female: 1200, male: 1500 };

export function roundTo50(n: number): number {
  return Math.round(n / 50) * 50;
}

export function targetKcal(expectedTdee: number, deficit = DEFAULT_DEFICIT_KCAL): number {
  return roundTo50(expectedTdee - deficit);
}

/** Предупреждение NIH/ВОЗ о слишком низкой цели. */
export function isBelowSafeMinimum(gender: Gender, target: number): boolean {
  return target < MIN_SAFE_KCAL[gender];
}

export const realDeficit = (tdeeActual: number, eatenKcal: number): number =>
  tdeeActual - eatenKcal;

/** Сожжённый жир, г: дефицит / 7.7 */
export const fatBurnedGrams = (deficitKcal: number): number => deficitKcal / 7.7;

export type DeficitZone =
  | 'surplus'
  | 'maintain'
  | 'ideal'
  | 'good'
  | 'low_food'
  | 'add_food';

/** Границы из экрана «Что значит твой дефицит». */
export function deficitZone(deficit: number): DeficitZone {
  if (deficit < 0) return 'surplus';
  if (deficit < 200) return 'maintain';
  if (deficit < 500) return 'ideal';
  if (deficit < 700) return 'good';
  if (deficit <= 900) return 'low_food';
  return 'add_food';
}

/**
 * ДОПУЩЕНИЕ: в оригинале статус «ДЕНЬ ИДЁТ» показывается, пока съедена
 * «малая часть бюджета». Точный порог неизвестен — 0.8 подобран мной,
 * уточнить на реальных скринах.
 */
export const DAY_IN_PROGRESS_RATIO = 0.8;
export function isDayInProgress(eaten: number, target: number, closed: boolean): boolean {
  return !closed && eaten < target * DAY_IN_PROGRESS_RATIO;
}

/* ---------- 3.4 БЖУ ---------- */

export const KCAL_PER_G = { protein: 4, fat: 9, carb: 4 } as const;

export const macroKcal = (p: number, f: number, c: number): number =>
  p * KCAL_PER_G.protein + f * KCAL_PER_G.fat + c * KCAL_PER_G.carb;

export interface MacroTargets {
  protein: { target: number; min: number; max: number };
  fat: { target: number; min: number; max: number };
  carb: { target: number; min: number; max: number };
  fiber: { min: number; max: number };
}

/**
 * Формулы из ТЗ. ВНИМАНИЕ: в оригинале диапазоны (напр. Б 54–250 г при
 * 1900 ккал) считаются иначе — от самых лёгких/сытных продуктов. Эти значения
 * не воспроизводятся формулами ТЗ; см. docs/reference/NOTES.md.
 */
export function macroTargets(targetWeightKg: number, kcal: number): MacroTargets {
  return {
    protein: {
      target: 1.8 * targetWeightKg,
      min: 0.8 * targetWeightKg,
      max: 2.5 * targetWeightKg,
    },
    fat: {
      target: 1.0 * targetWeightKg,
      min: 0.5 * targetWeightKg,
      max: 1.3 * targetWeightKg,
    },
    carb: {
      target: (kcal * 0.42) / 4,
      min: (kcal * 0.25) / 4,
      max: (kcal * 0.5) / 4,
    },
    fiber: { min: 20, max: 30 },
  };
}

/* ---------- 3.5 Приёмы пищи ---------- */

export type MealsPerDay = 2 | 3 | 4 | 5;

export const MEAL_SPLIT: Record<MealsPerDay, { slot: string; share: number }[]> = {
  2: [
    { slot: 'breakfast', share: 0.55 },
    { slot: 'dinner', share: 0.45 },
  ],
  3: [
    { slot: 'breakfast', share: 0.38 },
    { slot: 'lunch', share: 0.38 },
    { slot: 'dinner', share: 0.24 },
  ],
  4: [
    { slot: 'breakfast', share: 0.3 },
    { slot: 'lunch', share: 0.35 },
    { slot: 'snack1', share: 0.1 },
    { slot: 'dinner', share: 0.25 },
  ],
  5: [
    { slot: 'breakfast', share: 0.25 },
    { slot: 'snack1', share: 0.1 },
    { slot: 'lunch', share: 0.35 },
    { slot: 'snack2', share: 0.1 },
    { slot: 'dinner', share: 0.2 },
  ],
};

export function mealBudgets(target: number, meals: MealsPerDay): Record<string, number> {
  const out: Record<string, number> = {};
  for (const { slot, share } of MEAL_SPLIT[meals]) out[slot] = Math.round(target * share);
  return out;
}

/* ---------- 3.6 Вода ---------- */

/** Общая потребность в жидкости, мл (30–35 мл/кг). */
export const totalFluidNeedMl = (weightKg: number): { min: number; max: number } => ({
  min: 30 * weightKg,
  max: 35 * weightKg,
});

export const defaultWaterGoalMl = (): number => 1500;

/* ---------- 5.1 Квоты конструктора ---------- */

/**
 * Квоты на приём пищи. Откалибровано по скрину: бюджет 722 ккал →
 * белок 266 ккал (=7/19 бюджета), жир ≈180, углеводы ≈276 (остаток).
 */
export const QUOTA_PROTEIN = 7 / 19;
export const QUOTA_FAT = 0.25;

export interface MealQuota {
  protein: number;
  fat: number;
  carb: number;
}

export function mealQuota(mealBudgetKcal: number): MealQuota {
  const protein = Math.round(mealBudgetKcal * QUOTA_PROTEIN);
  const fat = Math.round(mealBudgetKcal * QUOTA_FAT);
  return { protein, fat, carb: mealBudgetKcal - protein - fat };
}

/** Остаток квоты ≤ 5 ккал — «норма закрыта». */
export const QUOTA_CLOSED_EPS_KCAL = 5;
export const isQuotaClosed = (remainingKcal: number): boolean =>
  remainingKcal <= QUOTA_CLOSED_EPS_KCAL;

/** «Нужно съесть X г» для остатка квоты и ккал/100 г продукта. */
export function gramsToCloseQuota(remainingKcal: number, kcalPer100g: number): number | null {
  if (isQuotaClosed(remainingKcal) || kcalPer100g <= 0) return null;
  return Math.round((remainingKcal / kcalPer100g) * 100);
}

/* ---------- 5.2 Копилка ---------- */

export const PIGGY_DAILY_CAP = 500;
export const SWEETS_DAILY_LIMIT_SHARE = 0.25;
export const SWEETS_WEEKLY_LIMIT = 14;
export const SWEETS_WEEKLY_RED_LIMIT = 4;
export const NOT_ENOUGH_POINTS_PENALTY = 5;

export type TrafficLight = 'green' | 'yellow' | 'red';

/** Баллы за день: половина ккал движения (до 500) минус перебор калорий. */
export function pointsEarned(moveKcal: number, eaten: number, target: number): number {
  const earned = Math.min(PIGGY_DAILY_CAP, Math.round(moveKcal * 0.5));
  const overrun = Math.max(0, eaten - target);
  return earned - overrun;
}

/** Стоимость порции в баллах. stage 2 — вдвое дешевле. */
export function piggyCost(light: TrafficLight, kcal: number, stage: 1 | 2, cheatDay: boolean): number {
  if (cheatDay || light === 'green') return 0;
  return Math.round(kcal * (stage === 2 ? 0.5 : 1));
}

export const dailySweetsLimitKcal = (target: number): number =>
  Math.round(target * SWEETS_DAILY_LIMIT_SHARE);

/* ---------- Копилка за день ---------- */

export interface DayPointsInput {
  /** ккал от шагов и тренировок */
  moveKcal: number;
  eaten: number;
  target: number;
  /** жёлтые и красные порции за день */
  sweets: { light: TrafficLight; kcal: number }[];
  stage: 1 | 2;
  cheat: boolean;
  /** баланс копилки на начало дня */
  balance: number;
}

export interface DayPoints {
  earned: number;
  overrun: number;
  spent: number;
  /** баланс после учёта дня (может быть отрицательным — тогда не хватило баллов) */
  available: number;
  /** баланс, который сохранится при закрытии дня (не ниже 0) */
  newBalance: number;
  short: boolean;
}

/**
 * Баллы за день. ДОПУЩЕНИЕ: в читмил-день не списывается и перебор калорий —
 * иначе читмил терял бы смысл (в ТЗ сказано только «отключает списание баллов»).
 */
export function dayPoints(i: DayPointsInput): DayPoints {
  const earned = Math.min(PIGGY_DAILY_CAP, Math.round(i.moveKcal * 0.5));
  const overrun = i.cheat ? 0 : Math.max(0, Math.round(i.eaten - i.target));
  const spent = i.sweets.reduce((s, x) => s + piggyCost(x.light, x.kcal, i.stage, i.cheat), 0);
  const available = i.balance + earned - overrun - spent;
  return { earned, overrun, spent, available, newBalance: Math.max(0, available), short: spent > 0 && available < 0 };
}

/* ---------- Оценка дня (1–10) ---------- */

export interface ScoreInput {
  /** реальный дефицит дня: расход − съедено */
  deficit: number;
  proteinG: number;
  proteinMin: number;
  proteinTarget: number;
  waterMl: number;
  waterGoal: number;
  steps: number;
  stepsGoal: number;
  sleepMin: number | null;
  /** не хватило баллов на вкусняшку */
  short: boolean;
}

export interface ScoreParts {
  calories: number;
  protein: number;
  water: number;
  steps: number;
  sleep: number;
  penalty: number;
}

/**
 * ДОПУЩЕНИЕ: точная формула оригинала неизвестна. В ТЗ названы четыре критерия
 * (калораж/дефицит, белок, вода, шаги/сон) и штраф −5 за нехватку баллов.
 * Веса подобраны так, чтобы идеальный день давал ровно 10:
 * калораж 2.5 + белок 2.5 + вода 2.5 + шаги 1.25 + сон 1.25.
 */
export function dayScore(i: ScoreInput): { score: number; parts: ScoreParts } {
  const z = deficitZone(i.deficit);
  const calories = z === 'ideal' || z === 'good' ? 2.5 : z === 'maintain' || z === 'low_food' ? 1.25 : 0;
  const protein = i.proteinG >= i.proteinTarget ? 2.5 : i.proteinG >= i.proteinMin ? 1.25 : 0;
  const water = i.waterMl >= i.waterGoal ? 2.5 : i.waterMl >= i.waterGoal * 0.7 ? 1.25 : 0;
  const steps = i.steps >= i.stepsGoal ? 1.25 : i.steps >= i.stepsGoal * 0.7 ? 0.625 : 0;
  const sleep = i.sleepMin != null && sleepStatus(i.sleepMin) === 'norm' ? 1.25 : 0;
  const penalty = i.short ? NOT_ENOUGH_POINTS_PENALTY : 0;
  const raw = calories + protein + water + steps + sleep - penalty;
  return {
    score: Math.max(1, Math.min(10, Math.round(raw))),
    parts: { calories, protein, water, steps, sleep, penalty },
  };
}

/* ---------- Отчёт: сон, день, возраст ---------- */

const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Длительность сна в минутах; подъём «на следующий день», если он раньше отбоя. */
export function sleepMinutes(bed: string, wake: string): number {
  const diff = toMin(wake) - toMin(bed);
  return diff > 0 ? diff : diff + 24 * 60;
}

export type SleepStatus = 'short' | 'norm' | 'long';
/** < 7 ч — мало, 7–9 ч — норма, > 9 ч — много (по ТЗ и экрану сна). */
export function sleepStatus(minutes: number): SleepStatus {
  if (minutes < 7 * 60) return 'short';
  if (minutes > 9 * 60) return 'long';
  return 'norm';
}

export function formatDuration(minutes: number): string {
  return `${Math.floor(minutes / 60)} ч ${String(minutes % 60).padStart(2, '0')} м`;
}

/** Номер дня от даты старта (день старта = день 1). Даты в формате YYYY-MM-DD. */
export function dayNumber(startDate: string, date: string): number {
  const a = Date.parse(startDate + 'T00:00:00Z');
  const b = Date.parse(date + 'T00:00:00Z');
  return Math.floor((b - a) / 86_400_000) + 1;
}

export function ageYears(birthDate: string, onDate: string): number {
  const b = new Date(birthDate + 'T00:00:00Z');
  const d = new Date(onDate + 'T00:00:00Z');
  let age = d.getUTCFullYear() - b.getUTCFullYear();
  const beforeBirthday =
    d.getUTCMonth() < b.getUTCMonth() ||
    (d.getUTCMonth() === b.getUTCMonth() && d.getUTCDate() < b.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

/** Прогресс по воде и по клетчатке для бейджей. */
export const fiberBadge = (g: number): 'low' | 'norm' => (g >= 20 ? 'norm' : 'low');
export const percent = (value: number, goal: number): number =>
  goal > 0 ? Math.round((value / goal) * 100) : 0;
