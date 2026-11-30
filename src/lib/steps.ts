/**
 * Шаги: нетто-расход, персональная цель, шаги для калорийной цели.
 *
 * Источники. Существование, названия и DOI сверены через Crossref; числа внутри работ
 * отдельно не перепроверялись.
 *  - Paluch 2022, Lancet Public Health, 10.1016/S2468-2667(21)00302-9: плато пользы ≈ 8–10 тыс. шагов
 *    до 60 лет и ≈ 6–8 тыс. после 60.
 *  - Stens 2023, JACC, 10.1016/j.jacc.2023.07.029; Ding 2025, Lancet Public Health,
 *    10.1016/S2468-2667(25)00164-1: нелинейная связь, перегиб около 5–7 тыс. шагов.
 *  - Adams 2013, PLoS One, 10.1371/journal.pone.0082901: адаптивная цель от личной базы (N = 20).
 *  - Tudor-Locke 2013, Appl Physiol Nutr Metab, 10.1139/apnm-2012-0235: < 5 000 шагов — «сидячий».
 *  - Tudor-Locke 2011, IJBNPA, 10.1186/1479-5868-8-79: 30 мин × 100 шагов/мин ≈ 3 000 шагов.
 *  - Compendium of Physical Activities 2024 (pacompendium.com/walking): нетто ходьбы ≈ 0,5–0,65 ккал/кг/км.
 *
 * Пометки: [Д] — допущение, [Э] — экспертная оценка (доказательной базы нет).
 */
import { addDays } from './dates';
import { dayNumber, type Gender } from './medical-engine';

export interface DaySteps {
  date: string;
  steps: number;
}

/** [Д] день считается «валидным», если шагов ≥ 1000 (отсекает дни, когда телефон не носили). */
export const MIN_VALID_STEPS = 1000;
/** [Э] верхний предел рекомендуемой цели (порог «высокоактивный» по Tudor-Locke 2004). Не предел пользы. */
export const STEP_CAP_GOAL = 12500;
export const STEP_MIN_GOAL = 3000;
/** [Д] цель калибровочной недели: выше «сидячего» порога 5 000, внутри «обычной бытовой» 5 000–7 499. */
export const STEP_CALIBRATION_GOAL = 6000;
/** [Д] шаги по умолчанию для расчёта калорий, пока нет истории (консервативно). */
export const STEP_DEFAULT_FOR_KCAL = 5000;
/** «Макс» = база + 3 000 (≈ 30 мин ходьбы со 100 шагов/мин, Tudor-Locke 2011). */
export const STEP_BONUS = 3000;
/** [Д] нетто-расход ходьбы, ккал на кг на км: нижняя часть диапазона 0,5–0,65 (недооценить безопаснее). */
export const NET_KCAL_PER_KG_KM = 0.5;

/* ---------- энергия ---------- */

/** Длина шага, м. [Н] эвристика роста × 0,415 / 0,413: рецензируемого первоисточника не найдено. */
export const strideM = (heightCm: number, gender: Gender): number =>
  (heightCm * (gender === 'male' ? 0.415 : 0.413)) / 100;

/** Нетто-расход шагов (без покоя: покой уже в BMR × PAL). */
export function stepKcal(steps: number, weightKg: number, heightCm: number, gender: Gender): number {
  return ((steps * strideM(heightCm, gender)) / 1000) * weightKg * NET_KCAL_PER_KG_KM;
}

/* ---------- база пользователя ---------- */

const round100 = (n: number) => Math.round(n / 100) * 100;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Шаги валидных дней за `days` суток, предшествующих `today` (сегодня не входит: день не закончен). */
export function recentValid(history: DaySteps[], today: string, days: number): number[] {
  const from = addDays(today, -days);
  return history.filter((h) => h.date >= from && h.date < today && h.steps >= MIN_VALID_STEPS).map((h) => h.steps);
}

/** Медиана за 7 дней, нужно ≥ 4 валидных дней. */
export function baseline7(history: DaySteps[], today: string): number | null {
  const v = recentValid(history, today, 7);
  return v.length >= 4 ? median(v) : null;
}

/** Среднее за 28 дней, нужно ≥ 14 валидных дней. */
export function baseline28(history: DaySteps[], today: string): number | null {
  const v = recentValid(history, today, 28);
  return v.length >= 14 ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Фактические шаги для расчёта калорий: среднее за 28 дней → медиана за 7 → 5 000. */
export function stepsForCalories(history: DaySteps[], today: string): number {
  return baseline28(history, today) ?? baseline7(history, today) ?? STEP_DEFAULT_FOR_KCAL;
}

/** Долгосрочный ориентир: 8 000 (до 60 лет) / 7 000 (60+); для уже активных — база + 1 000, не выше 10 000. */
export function longTermTarget(age: number, b28: number | null): number {
  let t = age >= 60 ? 7000 : 8000;
  if (b28 != null && b28 >= t) t = Math.min(b28 + 1000, 10000);
  return t;
}

/* ---------- цель по шагам ---------- */

export interface StepGoalState {
  base: number;
  /** false — калибровочная неделя, истории ещё нет */
  calibrated: boolean;
  reviewedOn: string | null;
  /** сколько недель подряд медиана < 80% цели */
  lowStreak: number;
  /** для 60+: недель с выполненной целью без прибавки */
  sinceRaise: number;
}

export const INITIAL_STEP_GOAL: StepGoalState = {
  base: STEP_CALIBRATION_GOAL,
  calibrated: false,
  reviewedOn: null,
  lowStreak: 0,
  sinceRaise: 0,
};

export interface StepContext {
  age: number;
  pregnant: boolean;
  /** сердечно-сосудистые, метаболические, почечные заболевания или симптомы при нагрузке */
  cvd: boolean;
  jointPain: boolean;
}

export const isBlocked = (c: StepContext): boolean => c.pregnant || c.cvd || c.jointPain;

/** Пора ли пересматривать цель: раз в 7 дней; в калибровочной неделе — сразу, как набралась история. */
export function reviewDue(state: StepGoalState, today: string): boolean {
  if (!state.reviewedOn) return true;
  return dayNumber(state.reviewedOn, today) - 1 >= 7;
}

/**
 * Еженедельный пересмотр цели («база»).
 *  - нет истории → остаёмся на калибровочных 6 000;
 *  - первая неделя с историей → медиана 7 дней + 500;
 *  - ≥ 5 дней из 7 выполнено → +500 [Э] (для 60+ раз в две недели);
 *  - медиана < 80% цели две недели подряд → откат к медиане + 500 [Э], без наказаний;
 *  - беременность, заболевания/симптомы, боль в суставах → цель не растёт.
 * Итог ограничен [3 000; min(долгосрочный ориентир, 12 500)].
 */
export function reviewStepGoal(
  state: StepGoalState,
  history: DaySteps[],
  today: string,
  ctx: StepContext,
): StepGoalState {
  if (!reviewDue(state, today)) return state;
  const b7 = baseline7(history, today);
  const b28 = baseline28(history, today);
  const ceiling = Math.min(longTermTarget(ctx.age, b28), STEP_CAP_GOAL);
  const fit = (n: number) => clamp(n, STEP_MIN_GOAL, ceiling);

  if (!state.calibrated) {
    if (b7 == null) return state;
    const base = isBlocked(ctx) ? STEP_CALIBRATION_GOAL : fit(round100(b7 + 500));
    return { ...state, base, calibrated: true, reviewedOn: today, lowStreak: 0, sinceRaise: 0 };
  }

  if (isBlocked(ctx)) return { ...state, reviewedOn: today, lowStreak: 0 };

  const week = recentValid(history, today, 7);
  const hit = week.filter((s) => s >= state.base).length;
  let { base, lowStreak, sinceRaise } = state;

  if (hit >= 5) {
    lowStreak = 0;
    if (ctx.age >= 60 && sinceRaise < 1) sinceRaise += 1;
    else {
      base += 500;
      sinceRaise = 0;
    }
  } else if (b7 != null && b7 < 0.8 * base) {
    lowStreak += 1;
    if (lowStreak >= 2) {
      base = round100(b7 + 500);
      lowStreak = 0;
    }
  } else {
    lowStreak = 0;
  }
  return { ...state, base: fit(base), reviewedOn: today, lowStreak, sinceRaise };
}

export type GoalMode = 'manual' | 'calibration' | 'adaptive';

export interface ResolvedGoal {
  base: number;
  max: number;
  mode: GoalMode;
}

/** Текущая цель: ручная, если задана, иначе из состояния. */
export function resolveGoal(state: StepGoalState, manual: number | null): ResolvedGoal {
  const base = manual != null ? manual : state.base;
  return {
    base,
    max: Math.min(base + STEP_BONUS, Math.max(STEP_CAP_GOAL, base)),
    mode: manual != null ? 'manual' : state.calibrated ? 'adaptive' : 'calibration',
  };
}

/** Цель ниже порога «сидячего образа жизни» (Tudor-Locke 2013) стоит показывать с пояснением. */
export const SEDENTARY_THRESHOLD = 5000;

/** История шагов профиля из дневных логов (ключ `slug|YYYY-MM-DD`). */
export function stepHistory(logs: Record<string, { steps: number }>, slug: string): DaySteps[] {
  const prefix = `${slug}|`;
  return Object.entries(logs)
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, v]) => ({ date: k.slice(prefix.length), steps: v.steps }));
}
