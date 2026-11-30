import { describe, it, expect } from 'vitest';
import * as s from './steps';
import { addDays } from './dates';
import { bmrMifflin, targetKcal } from './medical-engine';

const T = '2026-12-14';
/** шаги за последние n дней, самый свежий день — вчера */
const hist = (...steps: number[]): s.DaySteps[] => steps.map((v, i) => ({ date: addDays(T, -(i + 1)), steps: v }));
const ctx = (o: Partial<s.StepContext> = {}): s.StepContext => ({ age: 36, pregnant: false, cvd: false, jointPain: false, ...o });

describe('нетто-расход шагов (пример из исследования)', () => {
  it('длина шага', () => {
    expect(s.strideM(175, 'male')).toBeCloseTo(0.726, 3);
    expect(s.strideM(165, 'female')).toBeCloseTo(0.681, 3);
  });
  it('на 1 000 шагов: мужчина 175/79 → 28,7; женщина 165/68 → 23,2', () => {
    expect(s.stepKcal(1000, 79, 175, 'male')).toBeCloseTo(28.7, 1);
    expect(s.stepKcal(1000, 68, 165, 'female')).toBeCloseTo(23.2, 1);
  });
});

describe('цель по калориям при 5 000 фактических шагах (таблица из исследования)', () => {
  const calc = (bmr: number, pal: number, steps: number, kcalSteps: number) => targetKcal(bmr * pal + kcalSteps + 0 * steps);
  const m = bmrMifflin({ gender: 'male', weightKg: 79, heightCm: 175, ageYears: 36 });
  const f = bmrMifflin({ gender: 'female', weightKg: 68, heightCm: 165, ageYears: 34 });
  const ms = s.stepKcal(5000, 79, 175, 'male');
  const fs = s.stepKcal(5000, 68, 165, 'female');
  it.each([[1.2, 1800], [1.3, 1950], [1.4, 2150]])('мужчина PAL %s → %i', (pal, want) => expect(calc(m, pal, 5000, ms)).toBe(want));
  it.each([[1.2, 1350], [1.3, 1500], [1.4, 1650]])('женщина PAL %s → %i', (pal, want) => expect(calc(f, pal, 5000, fs)).toBe(want));
});

describe('база пользователя', () => {
  it('медиана и валидные дни', () => {
    expect(s.median([1, 5, 3])).toBe(3);
    expect(s.median([1, 3, 5, 7])).toBe(4);
    expect(s.median([])).toBeNull();
  });
  it('нужно ≥ 4 валидных дней; дни < 1000 не считаются', () => {
    expect(s.baseline7(hist(5000, 6000, 700, 0, 7000), T)).toBeNull();
    expect(s.baseline7(hist(5000, 6000, 7000, 8000), T)).toBe(6500);
  });
  it('сегодняшний день не входит в базу', () => {
    const h = [{ date: T, steps: 20000 }, ...hist(5000, 5000, 5000, 5000)];
    expect(s.baseline7(h, T)).toBe(5000);
  });
  it('шаги для калорий: нет истории → 5 000; есть 7 дней → медиана; 14+ дней → среднее за 28', () => {
    expect(s.stepsForCalories([], T)).toBe(5000);
    expect(s.stepsForCalories(hist(6000, 6000, 6000, 6000), T)).toBe(6000);
    expect(s.stepsForCalories(hist(...Array(14).fill(8000)), T)).toBe(8000);
  });
  it('долгосрочный ориентир', () => {
    expect(s.longTermTarget(36, null)).toBe(8000);
    expect(s.longTermTarget(65, null)).toBe(7000);
    expect(s.longTermTarget(36, 9000)).toBe(10000);
    expect(s.longTermTarget(36, 8200)).toBe(9200);
  });
});

describe('цель «база»', () => {
  it('без истории остаёмся на калибровочных 6 000', () => {
    const r = s.reviewStepGoal(s.INITIAL_STEP_GOAL, [], T, ctx());
    expect(r.base).toBe(6000);
    expect(r.calibrated).toBe(false);
  });
  it('история 5 000 → база 5 500, макс 8 500 (пример из исследования)', () => {
    const r = s.reviewStepGoal(s.INITIAL_STEP_GOAL, hist(5000, 5000, 5000, 5000, 5000, 5000, 5000), T, ctx());
    expect(r.base).toBe(5500);
    expect(r.calibrated).toBe(true);
    expect(s.resolveGoal(r, null).max).toBe(8500);
  });
  it('пересмотр не чаще раза в 7 дней', () => {
    const st = { ...s.INITIAL_STEP_GOAL, calibrated: true, base: 5500, reviewedOn: addDays(T, -3) };
    expect(s.reviewStepGoal(st, hist(9000, 9000, 9000, 9000, 9000), T, ctx())).toBe(st);
  });
  it('≥ 5 дней из 7 выполнено → +500', () => {
    const st = { ...s.INITIAL_STEP_GOAL, calibrated: true, base: 5500, reviewedOn: addDays(T, -7) };
    expect(s.reviewStepGoal(st, hist(6000, 6000, 6000, 6000, 6000, 4000, 4000), T, ctx()).base).toBe(6000);
  });
  it('цель не выше долгосрочного ориентира (8 000 до 60 лет)', () => {
    const st = { ...s.INITIAL_STEP_GOAL, calibrated: true, base: 8000, reviewedOn: addDays(T, -7) };
    expect(s.reviewStepGoal(st, hist(8500, 8500, 8500, 8500, 8500, 8500, 8500), T, ctx()).base).toBe(8000);
  });
  it('60+: прибавка раз в две недели и потолок 7 000', () => {
    let st: s.StepGoalState = { ...s.INITIAL_STEP_GOAL, calibrated: true, base: 6000, reviewedOn: addDays(T, -7) };
    const week = hist(6500, 6500, 6500, 6500, 6500, 6500, 6500);
    st = s.reviewStepGoal(st, week, T, ctx({ age: 65 }));
    expect(st.base).toBe(6000);
    expect(st.sinceRaise).toBe(1);
    st = s.reviewStepGoal({ ...st, reviewedOn: addDays(T, -7) }, week, T, ctx({ age: 65 }));
    expect(st.base).toBe(6500);
  });
  it('медиана < 80% цели две недели подряд → откат, не наказание', () => {
    let st: s.StepGoalState = { ...s.INITIAL_STEP_GOAL, calibrated: true, base: 8000, reviewedOn: addDays(T, -7) };
    const low = hist(4000, 4000, 4000, 4000, 4000, 4000, 4000);
    st = s.reviewStepGoal(st, low, T, ctx());
    expect(st.base).toBe(8000);
    expect(st.lowStreak).toBe(1);
    st = s.reviewStepGoal({ ...st, reviewedOn: addDays(T, -7) }, low, T, ctx());
    expect(st.base).toBe(4500);
    expect(st.lowStreak).toBe(0);
  });
  it.each([['pregnant'], ['cvd'], ['jointPain']] as const)('флаг %s: цель не растёт', (flag) => {
    const st = { ...s.INITIAL_STEP_GOAL, calibrated: true, base: 6000, reviewedOn: addDays(T, -7) };
    const r = s.reviewStepGoal(st, hist(9000, 9000, 9000, 9000, 9000, 9000, 9000), T, ctx({ [flag]: true }));
    expect(r.base).toBe(6000);
    expect(r.reviewedOn).toBe(T);
  });
  it('нижняя граница 3 000', () => {
    const r = s.reviewStepGoal(s.INITIAL_STEP_GOAL, hist(1500, 1500, 1500, 1500), T, ctx());
    expect(r.base).toBe(3000);
  });
});

describe('итоговая цель', () => {
  it('ручная цель перекрывает расчётную', () => {
    const g = s.resolveGoal(s.INITIAL_STEP_GOAL, 7000);
    expect(g).toEqual({ base: 7000, max: 10000, mode: 'manual' });
  });
  it('режимы', () => {
    expect(s.resolveGoal(s.INITIAL_STEP_GOAL, null).mode).toBe('calibration');
    expect(s.resolveGoal({ ...s.INITIAL_STEP_GOAL, calibrated: true }, null).mode).toBe('adaptive');
  });
  it('«макс» не выше 12 500, если база ниже', () => {
    expect(s.resolveGoal({ ...s.INITIAL_STEP_GOAL, base: 10000 }, null).max).toBe(12500);
  });
});
