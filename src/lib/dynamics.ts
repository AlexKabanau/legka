import type { Measurement } from './types';

export type MetricId = 'weight' | 'waist' | 'hips' | 'fat' | 'muscle' | 'visceral' | 'bodyAge';

export const METRICS: { id: MetricId; label: string; unit: string; get: (m: Measurement) => number | null | undefined; lowerIsBetter: boolean }[] = [
  { id: 'weight', label: 'Вес', unit: 'кг', get: (m) => m.weightKg, lowerIsBetter: true },
  { id: 'waist', label: 'Талия', unit: 'см', get: (m) => m.waistCm, lowerIsBetter: true },
  { id: 'hips', label: 'Бёдра', unit: 'см', get: (m) => m.hipsCm, lowerIsBetter: true },
  { id: 'fat', label: '% жира', unit: '%', get: (m) => m.bodyFatPct, lowerIsBetter: true },
  { id: 'muscle', label: 'Мышцы', unit: 'кг', get: (m) => m.muscleMassKg, lowerIsBetter: false },
  { id: 'visceral', label: 'Висцеральный жир', unit: '', get: (m) => m.visceralFat, lowerIsBetter: true },
  { id: 'bodyAge', label: 'Возраст тела', unit: 'лет', get: (m) => m.metabolicAge, lowerIsBetter: true },
];

export interface Point {
  date: string;
  value: number;
}

export function series(ms: Measurement[], id: MetricId): Point[] {
  const metric = METRICS.find((x) => x.id === id)!;
  return [...ms]
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap((m) => {
      const v = metric.get(m);
      return v != null && !Number.isNaN(v) && v > 0 ? [{ date: m.date, value: v }] : [];
    });
}

/** Изменение от старта: последняя точка минус стартовое значение. */
export function deltaFromStart(start: number, current: number): number {
  return Math.round((current - start) * 10) / 10;
}

/** Доля пройденного пути к цели, 0–100. Если цель не достижима по направлению — 0. */
export function progressToGoal(start: number, current: number, target: number): number {
  const total = start - target;
  if (total === 0) return 100;
  const done = (start - current) / total;
  return Math.max(0, Math.min(100, Math.round(done * 100)));
}

/** Разница между двумя последними точками ряда. */
export function lastChange(points: Point[]): number | null {
  if (points.length < 2) return null;
  return Math.round((points[points.length - 1].value - points[points.length - 2].value) * 10) / 10;
}
