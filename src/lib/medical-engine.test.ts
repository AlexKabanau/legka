import { describe, it, expect } from 'vitest';
import * as m from './medical-engine';

describe('BMR', () => {
  it('Mifflin, мужчина', () => {
    expect(m.bmrMifflin({ gender: 'male', weightKg: 80, heightCm: 180, ageYears: 30 })).toBe(
      10 * 80 + 6.25 * 180 - 150 + 5,
    );
  });
  it('Mifflin, женщина', () => {
    expect(m.bmrMifflin({ gender: 'female', weightKg: 60, heightCm: 165, ageYears: 30 })).toBeCloseTo(
      600 + 1031.25 - 150 - 161,
    );
  });
  it('Katch-McArdle', () => {
    expect(m.bmrKatchMcArdle(80, 25)).toBeCloseTo(370 + 21.6 * 60);
  });
  it('выбор формулы по наличию % жира', () => {
    const base = { gender: 'male' as const, weightKg: 80, heightCm: 180, ageYears: 30 };
    expect(m.bmr({ ...base, bodyFatPct: 25 })).toBeCloseTo(m.bmrKatchMcArdle(80, 25));
    expect(m.bmr({ ...base, bodyFatPct: null })).toBeCloseTo(m.bmrMifflin(base));
  });
});

describe('шаги и тренировки', () => {
  it('10 000 шагов при 79.3 кг ≈ 396 ккал (пример ТЗ)', () => {
    expect(m.stepsKcal(10000, 79.3)).toBeCloseTo(396.5, 1);
  });
  it('MET', () => {
    expect(m.workoutKcal(6, 80, 30)).toBe(240);
  });
});

describe('тренировки: нетто', () => {
  it('(MET − 1) × вес × часы', () => {
    expect(m.workoutKcalNet(7.3, 79, 60)).toBeCloseTo(6.3 * 79, 5);
    expect(m.workoutKcalNet(6, 80, 30)).toBe(200);
  });
  it('MET ≤ 1 не даёт отрицательных ккал', () => expect(m.workoutKcalNet(0.9, 80, 60)).toBe(0));
  it('нетто всегда меньше брутто', () => expect(m.workoutKcalNet(7.3, 79, 60)).toBeLessThan(m.workoutKcal(7.3, 79, 60)));
});

describe('бюджет и дефицит', () => {
  it('округление до 50', () => {
    expect(m.targetKcal(2347)).toBe(1950);
    expect(m.roundTo50(1924)).toBe(1900);
  });
  it('предохранитель', () => {
    expect(m.isBelowSafeMinimum('female', 1150)).toBe(true);
    expect(m.isBelowSafeMinimum('male', 1450)).toBe(true);
    expect(m.isBelowSafeMinimum('male', 1500)).toBe(false);
  });
  it('7700 ккал = 1 кг', () => {
    expect(m.fatBurnedGrams(500)).toBeCloseTo(64.9, 1);
  });
  it.each([
    [-1, 'surplus'],
    [0, 'maintain'],
    [199, 'maintain'],
    [200, 'ideal'],
    [499, 'ideal'],
    [500, 'good'],
    [699, 'good'],
    [700, 'low_food'],
    [900, 'low_food'],
    [901, 'add_food'],
  ])('зона %i → %s', (d, z) => expect(m.deficitZone(d)).toBe(z));
});

describe('приёмы пищи', () => {
  it('3 приёма при 1900 → 722 / 722 / 456 (скрин)', () => {
    expect(m.mealBudgets(1900, 3)).toEqual({ breakfast: 722, lunch: 722, dinner: 456 });
  });
  it('доли дают 100%', () => {
    for (const k of [2, 3, 4, 5] as const) {
      expect(m.MEAL_SPLIT[k].reduce((s, x) => s + x.share, 0)).toBeCloseTo(1);
    }
  });
});

describe('квоты конструктора (калибровка по скринам)', () => {
  it('завтрак 722 → белок 266 ккал', () => {
    const q = m.mealQuota(722);
    expect(q.protein).toBe(266);
    expect(q.fat).toBeGreaterThanOrEqual(180);
    expect(q.fat).toBeLessThanOrEqual(181);
    expect(q.protein + q.fat + q.carb).toBe(722);
  });
  it('мясо 220 г ≈ 266 ккал при 121 ккал/100 г', () => {
    expect(m.gramsToCloseQuota(266, 121)).toBe(220);
  });
  it('рыба 240 г, творог 283 г при квоте 266', () => {
    expect(m.gramsToCloseQuota(266, 111)).toBe(240);
    expect(m.gramsToCloseQuota(266, 94)).toBe(283);
  });
  it('норма закрыта при остатке ≤ 5', () => {
    expect(m.gramsToCloseQuota(5, 121)).toBeNull();
    expect(m.gramsToCloseQuota(6, 121)).not.toBeNull();
  });
});

describe('копилка', () => {
  it('половина ккал движения, потолок 500', () => {
    expect(m.pointsEarned(300, 1500, 1900)).toBe(150);
    expect(m.pointsEarned(2000, 1500, 1900)).toBe(500);
  });
  it('перебор вычитается', () => {
    expect(m.pointsEarned(200, 2100, 1900)).toBe(100 - 200);
  });
  it('стоимость по светофору и этапу', () => {
    expect(m.piggyCost('green', 300, 2, false)).toBe(0);
    expect(m.piggyCost('yellow', 300, 1, false)).toBe(300);
    expect(m.piggyCost('red', 300, 2, false)).toBe(150);
    expect(m.piggyCost('red', 300, 2, true)).toBe(0);
  });
  it('дневной лимит вкусняшек 25%: 1900 → 475', () => {
    expect(m.dailySweetsLimitKcal(1900)).toBe(475);
  });
});

describe('сон и дни', () => {
  it('23:00 → 07:10 = 8 ч 10 м (скрин)', () => {
    expect(m.sleepMinutes('23:00', '07:10')).toBe(490);
    expect(m.formatDuration(490)).toBe('8 ч 10 м');
  });
  it('границы статусов', () => {
    expect(m.sleepStatus(419)).toBe('short');
    expect(m.sleepStatus(420)).toBe('norm');
    expect(m.sleepStatus(540)).toBe('norm');
    expect(m.sleepStatus(541)).toBe('long');
  });
  it('день 58 на 17 ноября при старте 21 сентября (скрин)', () => {
    expect(m.dayNumber('2026-09-21', '2026-11-17')).toBe(58);
  });
  it('возраст', () => {
    expect(m.ageYears('1989-12-01', '2026-11-30')).toBe(36);
    expect(m.ageYears('1989-11-30', '2026-11-30')).toBe(37);
  });
  it('проценты', () => {
    expect(m.percent(250, 1500)).toBe(17);
    expect(m.percent(756, 1900)).toBe(40);
  });
});

describe('вода', () => {
  it('30–35 мл/кг', () => {
    expect(m.totalFluidNeedMl(70)).toEqual({ min: 2100, max: 2450 });
  });
});
