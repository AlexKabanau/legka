import { describe, it, expect } from 'vitest';
import { series, deltaFromStart, progressToGoal, lastChange } from './dynamics';
import type { Measurement } from './types';

const ms: Measurement[] = [
  { date: '2026-11-13', weightKg: 80.1, waistCm: 86, hipsCm: 96 },
  { date: '2026-11-06', weightKg: 80.6, waistCm: 85, hipsCm: 97 },
  { date: '2026-11-17', weightKg: 79.3 },
];

describe('динамика', () => {
  it('ряд отсортирован по дате и без пустых значений', () => {
    expect(series(ms, 'weight').map((p) => p.value)).toEqual([80.6, 80.1, 79.3]);
    expect(series(ms, 'waist')).toEqual([
      { date: '2026-11-06', value: 85 },
      { date: '2026-11-13', value: 86 },
    ]);
    expect(series(ms, 'fat')).toEqual([]);
  });

  it('скрин: старт 81,2 → 79,3, цель 67 → −1,9 кг и 13%', () => {
    expect(deltaFromStart(81.2, 79.3)).toBe(-1.9);
    expect(progressToGoal(81.2, 79.3, 67)).toBe(13);
  });

  it('прогресс не выходит за 0–100', () => {
    expect(progressToGoal(81.2, 82, 67)).toBe(0);
    expect(progressToGoal(81.2, 60, 67)).toBe(100);
  });

  it('изменение за последние два замера', () => {
    expect(lastChange(series(ms, 'weight'))).toBe(-0.8);
    expect(lastChange([{ date: 'x', value: 1 }])).toBeNull();
  });
});
