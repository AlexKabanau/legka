import * as eng from './medical-engine';
import { resolveGoal, stepHistory, stepKcal, stepsForCalories, type DaySteps, type ResolvedGoal } from './steps';
import type { DayLog, Measurement, Profile } from './types';

/** Подстановки, пока анкета не заполнена (расчёт тогда помечается как приблизительный). */
export const FALLBACK = { heightCm: 175, ageYears: 35, weightKg: 70 } as const;

export interface Derived {
  ageYears: number;
  heightCm: number;
  weightKg: number;
  /** true — рост, возраст или вес не заданы, цифры приблизительные */
  estimated: boolean;
  bodyFatPct: number | null;
  method: 'katch' | 'mifflin';
  bmr: number;
  /** BMR × PAL быта, без шагов и тренировок */
  base: number;
  /** шаги, на которых строится калорийная цель (фактические, не плановые) */
  stepsForKcal: number;
  /** нетто-ккал от этих шагов */
  stepKcalPerDay: number;
  /** ожидаемый TDEE: быт + фактические шаги */
  expectedTdee: number;
  autoTarget: number;
  targetKcal: number;
  targetSource: 'override' | 'auto';
  belowSafe: boolean;
  /** при беременности дефицит не закладывается */
  pregnant: boolean;
  goal: ResolvedGoal;
}

export function latestBodyFat(ms: Measurement[]): number | null {
  const sorted = [...ms].sort((a, b) => b.date.localeCompare(a.date));
  for (const m of sorted) if (m.bodyFatPct != null && m.bodyFatPct > 0) return m.bodyFatPct;
  return null;
}

export function derive(p: Profile, ms: Measurement[], onDate: string, history: DaySteps[] = []): Derived {
  const hasAge = !!p.birthDate;
  const hasHeight = !!p.heightCm;
  const hasWeight = p.weightKg > 0;
  const age = hasAge ? eng.ageYears(p.birthDate as string, onDate) : FALLBACK.ageYears;
  const heightCm = hasHeight ? (p.heightCm as number) : FALLBACK.heightCm;
  const weightKg = hasWeight ? p.weightKg : FALLBACK.weightKg;
  const bodyFatPct = latestBodyFat(ms);

  const bmr = eng.bmr({ gender: p.gender, weightKg, heightCm, ageYears: age, bodyFatPct });
  const base = bmr * p.palBase;
  const stepsForKcal = stepsForCalories(history, onDate);
  const stepKcalPerDay = stepKcal(stepsForKcal, weightKg, heightCm, p.gender);
  const expectedTdee = base + stepKcalPerDay;
  const deficit = p.health.pregnant ? 0 : eng.DEFAULT_DEFICIT_KCAL;
  const autoTarget = eng.targetKcal(expectedTdee, deficit);
  const targetKcal = p.targetKcalOverride ?? autoTarget;

  return {
    ageYears: age,
    heightCm,
    weightKg,
    estimated: !(hasAge && hasHeight && hasWeight),
    bodyFatPct,
    method: bodyFatPct != null ? 'katch' : 'mifflin',
    bmr,
    base,
    stepsForKcal,
    stepKcalPerDay,
    expectedTdee,
    autoTarget,
    targetKcal,
    targetSource: p.targetKcalOverride != null ? 'override' : 'auto',
    belowSafe: eng.isBelowSafeMinimum(p.gender, targetKcal),
    pregnant: p.health.pregnant,
    goal: resolveGoal(p.stepGoal, p.stepGoalManual),
  };
}

/** derive с историей шагов из логов: единая точка входа для всех экранов, чтобы цель везде совпадала. */
export function deriveFor(
  p: Profile,
  state: { measurements: Record<string, Measurement[]>; logs: Record<string, DayLog> },
  onDate: string,
): Derived {
  return derive(p, state.measurements[p.slug] ?? [], onDate, stepHistory(state.logs, p.slug));
}
