import { describe, it, expect } from 'vitest';
import { derive, latestBodyFat } from './derive';
import type { Profile } from './types';
import { INITIAL_STEP_GOAL } from './steps';

const base: Profile = {
  slug: 't', name: 'Т', nameLocked: false, gender: 'male',
  birthDate: '1996-01-01', heightCm: 180,
  startWeightKg: 82, weightKg: 80, targetWeightKg: 72, startDate: '2026-09-21',
  palBase: 1.2, mealsPerDay: 3, targetKcalOverride: null,
  piggyPoints: 0, waterGoalMl: 1500, stepGoal: INITIAL_STEP_GOAL, stepGoalManual: null,
  health: { pregnant: false, cvd: false, jointPain: false }, stage: 2, completed: true,
};
const DAY = '2026-11-30';

describe('derive', () => {
  it('Mifflin без % жира: цель = TDEE − 400, округление до 50', () => {
    const d = derive(base, [], DAY);
    expect(d.ageYears).toBe(30);
    expect(d.method).toBe('mifflin');
    expect(d.bmr).toBeCloseTo(1780);
    expect(d.base).toBeCloseTo(2136);
    expect(d.expectedTdee).toBeCloseTo(2136 + (5000 * 0.747 / 1000) * 80 * 0.5, 1);
    expect(d.autoTarget).toBe(1900);
    expect(d.targetKcal).toBe(1900);
    expect(d.estimated).toBe(false);
  });

  it('с % жира переключается на Кетч-Макардла', () => {
    const d = derive(base, [{ date: '2026-11-01', weightKg: 80, bodyFatPct: 25 }], DAY);
    expect(d.method).toBe('katch');
    expect(d.bmr).toBeCloseTo(370 + 21.6 * 60);
  });

  it('берёт самый свежий замер с % жира', () => {
    expect(
      latestBodyFat([
        { date: '2026-10-01', weightKg: 80, bodyFatPct: 28 },
        { date: '2026-11-01', weightKg: 79, bodyFatPct: 26 },
        { date: '2026-11-10', weightKg: 79 },
      ]),
    ).toBe(26);
  });

  it('ручная цель перекрывает авто', () => {
    const d = derive({ ...base, targetKcalOverride: 1900 }, [], DAY);
    expect(d.targetKcal).toBe(1900);
    expect(d.targetSource).toBe('override');
  });

  it('предупреждение о слишком низкой цели', () => {
    expect(derive({ ...base, targetKcalOverride: 1400 }, [], DAY).belowSafe).toBe(true);
    expect(derive({ ...base, gender: 'female', targetKcalOverride: 1400 }, [], DAY).belowSafe).toBe(false);
  });

  it('без роста и даты рождения — приблизительно', () => {
    const d = derive({ ...base, birthDate: null, heightCm: null }, [], DAY);
    expect(d.estimated).toBe(true);
    expect(d.ageYears).toBe(35);
    expect(d.heightCm).toBe(175);
  });
});

describe('derive: цель по шагам и калории от фактических шагов', () => {
  const hist = (n: number, v: number) => Array.from({ length: n }, (_, i) => ({ date: `2026-11-${String(29 - i).padStart(2, '0')}`, steps: v }));

  it('без истории калории считаются на 5 000 шагов, а не на целевых 9 091', () => {
    const d = derive(base, [], DAY, []);
    expect(d.stepsForKcal).toBe(5000);
    expect(d.goal).toEqual({ base: 6000, max: 9000, mode: 'calibration' });
  });
  it('с историей 14+ дней калории строятся на среднем за 28', () => {
    expect(derive(base, [], DAY, hist(14, 8000)).stepsForKcal).toBe(8000);
  });
  it('невыполненный план не завышает калории: чем меньше ходит, тем ниже цель', () => {
    const low = derive(base, [], DAY, hist(14, 3000)).targetKcal;
    const high = derive(base, [], DAY, hist(14, 10000)).targetKcal;
    expect(low).toBeLessThan(high);
  });
  it('беременность: дефицит не закладывается', () => {
    const a = derive(base, [], DAY, []);
    const b = derive({ ...base, health: { ...base.health, pregnant: true } }, [], DAY, []);
    expect(b.autoTarget - a.autoTarget).toBeGreaterThanOrEqual(350);
    expect(b.pregnant).toBe(true);
  });
  it('своя цель по шагам перекрывает расчётную', () => {
    expect(derive({ ...base, stepGoalManual: 7000 }, [], DAY).goal.mode).toBe('manual');
  });
  it('пустая анкета (вес 0) не ломает расчёт и помечается приблизительной', () => {
    const d = derive({ ...base, weightKg: 0, birthDate: null, heightCm: null }, [], DAY);
    expect(d.estimated).toBe(true);
    expect(Number.isFinite(d.targetKcal)).toBe(true);
  });
});
