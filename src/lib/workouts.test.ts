import { describe, it, expect } from 'vitest';
import { workoutKcalOf } from './store';
import { DAILY_TASKS, WORKOUT_DAILY_CAP_KCAL } from '@/data/workouts';

describe('ккал тренировок за день', () => {
  it('сумма упражнений со скринов: 30 + 20 + 25 + 10 = 85', () => {
    expect(workoutKcalOf(DAILY_TASKS.map((x) => x.id), [])).toBe(85);
  });
  it('своя тренировка добавляется', () => {
    expect(workoutKcalOf(['task-1'], [{ kcal: 200 }])).toBe(230);
  });
  it('потолок за день', () => {
    expect(workoutKcalOf([], [{ kcal: 900 }])).toBe(WORKOUT_DAILY_CAP_KCAL);
  });
  it('неизвестный id не ломает расчёт', () => {
    expect(workoutKcalOf(['нет-такого'], [])).toBe(0);
  });
});
