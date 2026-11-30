import { dayNumber } from './medical-engine';

export const todayStr = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const dayKey = (slug: string, date: string): string => `${slug}|${date}`;

export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Номер недели программы: дни 1–7 → неделя 1 (на скрине день 58 → неделя 9). */
export function weekNumber(startDate: string, date: string): number {
  return Math.max(1, Math.ceil(dayNumber(startDate, date) / 7));
}

/** Семь дат недели программы, в которую попадает date. */
export function weekDates(startDate: string, date: string): string[] {
  const first = addDays(startDate, (weekNumber(startDate, date) - 1) * 7);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}
