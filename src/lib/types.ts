import type { Gender, MealsPerDay } from './medical-engine';

export interface CustomMetric {
  name: string;
  value: string;
  unit: string;
}

/** Замер: вес + данные Xiaomi Mi Body Composition Scale 2 + обхваты лентой. */
export interface Measurement {
  date: string; // YYYY-MM-DD
  weightKg: number;
  bmi?: number | null;
  bodyFatPct?: number | null;
  waterPct?: number | null;
  proteinPct?: number | null;
  bmrScaleKcal?: number | null;
  visceralFat?: number | null;
  muscleMassKg?: number | null;
  boneMassKg?: number | null;
  metabolicAge?: number | null;
  idealWeightKg?: number | null;
  bodyType?: string | null;
  bodyScore?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
  neckCm?: number | null;
  chestCm?: number | null;
  custom?: CustomMetric[];
}

export interface Entry {
  id: string;
  groupId: string;
  slot: string;
  grams: number;
}

export interface DayLog {
  waterMl: number;
  bed: string;
  wake: string;
  sleepSet: boolean;
  steps: number;
  /** ккал от тренировок за день (считается из workoutsDone и customWorkouts, не выше потолка) */
  workoutKcal: number;
  workoutsDone: string[];
  customWorkouts: { id: string; name: string; minutes: number; kcal: number }[];
  motivation: number | null;
  energy: number | null;
  weightKg: number | null;
  note: string;
  /** читмил: за этот день баллы не списываются */
  cheat: boolean;
  closed: boolean;
  /** итоги закрытого дня */
  score: number | null;
  pointsEarned: number;
  pointsSpent: number;
  /** баланс копилки до закрытия — нужен, чтобы открыть день заново */
  balanceBefore: number | null;
}

export interface Profile {
  slug: string;
  name: string;
  nameLocked: boolean;
  gender: Gender;
  birthDate: string | null;
  heightCm: number | null;
  startWeightKg: number;
  weightKg: number;
  targetWeightKg: number;
  startDate: string;
  /** PAL бытовой активности без шагов: 1.2 / 1.3 / 1.4 */
  palBase: number;
  mealsPerDay: MealsPerDay;
  /** null — считать автоматически (TDEE − 400, округление до 50) */
  targetKcalOverride: number | null;
  piggyPoints: number;
  waterGoalMl: number;
  stepsGoal: number;
  /** 1 или 2; на 2-м этапе вкусняшки вдвое дешевле */
  stage: 1 | 2;
  /** анкета заполнена */
  completed: boolean;
}
