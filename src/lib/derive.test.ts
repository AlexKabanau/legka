import { describe, it, expect } from 'vitest';
import { derive, latestBodyFat } from './derive';
import type { Profile } from './types';

const base: Profile = {
  slug: 't', name: 'Т', nameLocked: false, gender: 'male',
  birthDate: '1996-01-01', heightCm: 180,
  startWeightKg: 82, weightKg: 80, targetWeightKg: 72, startDate: '2026-09-21',
  palBase: 1.2, mealsPerDay: 3, targetKcalOverride: null,
  piggyPoints: 0, waterGoalMl: 1500, stepsGoal: 9091, stage: 2, completed: true,
};
const DAY = '2026-11-30';

describe('derive', () => {
  it('Mifflin без % жира: цель = TDEE − 400, округление до 50', () => {
    const d = derive(base, [], DAY);
    expect(d.ageYears).toBe(30);
    expect(d.method).toBe('mifflin');
    expect(d.bmr).toBeCloseTo(1780);
    expect(d.base).toBeCloseTo(2136);
    expect(d.expectedTdee).toBeCloseTo(2136 + 9091 * 80 * 0.0005, 1);
    expect(d.autoTarget).toBe(2100);
    expect(d.targetKcal).toBe(2100);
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
