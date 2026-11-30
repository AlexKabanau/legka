import * as eng from './medical-engine';
import type { Measurement, Profile } from './types';

/** Подстановки, пока рост/дата рождения не заданы (расчёт тогда помечается как приблизительный). */
export const FALLBACK = { heightCm: 175, ageYears: 35 } as const;

export interface Derived {
  ageYears: number;
  heightCm: number;
  /** true — рост или возраст не заданы, цифры приблизительные */
  estimated: boolean;
  bodyFatPct: number | null;
  method: 'katch' | 'mifflin';
  bmr: number;
  /** BMR × PAL быта, без шагов и тренировок */
  base: number;
  /** ожидаемый TDEE: быт + шаги по цели */
  expectedTdee: number;
  autoTarget: number;
  targetKcal: number;
  targetSource: 'override' | 'auto';
  belowSafe: boolean;
}

export function latestBodyFat(ms: Measurement[]): number | null {
  const sorted = [...ms].sort((a, b) => b.date.localeCompare(a.date));
  for (const m of sorted) if (m.bodyFatPct != null && m.bodyFatPct > 0) return m.bodyFatPct;
  return null;
}

export function derive(p: Profile, ms: Measurement[], onDate: string): Derived {
  const hasAge = !!p.birthDate;
  const hasHeight = !!p.heightCm;
  const age = hasAge ? eng.ageYears(p.birthDate as string, onDate) : FALLBACK.ageYears;
  const heightCm = hasHeight ? (p.heightCm as number) : FALLBACK.heightCm;
  const bodyFatPct = latestBodyFat(ms);

  const bmr = eng.bmr({ gender: p.gender, weightKg: p.weightKg, heightCm, ageYears: age, bodyFatPct });
  const base = bmr * p.palBase;
  const expectedTdee = base + eng.stepsKcal(p.stepsGoal, p.weightKg);
  const autoTarget = eng.targetKcal(expectedTdee);
  const targetKcal = p.targetKcalOverride ?? autoTarget;

  return {
    ageYears: age,
    heightCm,
    estimated: !(hasAge && hasHeight),
    bodyFatPct,
    method: bodyFatPct != null ? 'katch' : 'mifflin',
    bmr,
    base,
    expectedTdee,
    autoTarget,
    targetKcal,
    targetSource: p.targetKcalOverride != null ? 'override' : 'auto',
    belowSafe: eng.isBelowSafeMinimum(p.gender, targetKcal),
  };
}
