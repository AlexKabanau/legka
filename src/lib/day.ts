import { groupById } from '@/data/food-groups';
import * as eng from './medical-engine';
import { dayKey, weekDates, weekNumber } from './dates';
import type { DayLog, Entry, Profile } from './types';

export interface Totals {
  kcal: number;
  p: number;
  f: number;
  c: number;
  fiber: number;
}

export function totals(list: Entry[]): Totals {
  return list.reduce<Totals>(
    (a, e) => {
      const g = groupById(e.groupId);
      if (!g) return a;
      const k = e.grams / 100;
      return { kcal: a.kcal + g.kcal * k, p: a.p + g.p * k, f: a.f + g.f * k, c: a.c + g.c * k, fiber: a.fiber + g.fiber * k };
    },
    { kcal: 0, p: 0, f: 0, c: 0, fiber: 0 },
  );
}

/** Жёлтые и красные порции: за них платят баллами. */
export function sweetsOf(list: Entry[]): { light: eng.TrafficLight; kcal: number }[] {
  return list.flatMap((e) => {
    const g = groupById(e.groupId);
    return g && g.light !== 'green' ? [{ light: g.light, kcal: (g.kcal * e.grams) / 100 }] : [];
  });
}

export interface DaySummary {
  totals: Totals;
  points: eng.DayPoints;
  week: number;
  weekPortions: number;
  weekRed: number;
  dailyLimitKcal: number;
  dailyLeftKcal: number;
  cheatOn: boolean;
  /** сколько читмилов осталось на неделю (0 или 1) */
  cheatLeft: number;
  stage: 1 | 2;
}

export function summarize(args: {
  p: Pick<Profile, 'slug' | 'piggyPoints' | 'stage'> & { startDate: string; targetKcal: number };
  entries: Record<string, Entry[]>;
  logs: Record<string, DayLog>;
  date: string;
  moveKcal: number;
}): DaySummary {
  const { p, entries, logs, date, moveKcal } = args;
  const list = entries[dayKey(p.slug, date)] ?? [];
  const log = logs[dayKey(p.slug, date)];
  const t = totals(list);
  const sweets = sweetsOf(list);
  const cheatOn = !!log?.cheat;

  // после закрытия дня баланс уже учитывает итоги — берём баланс «до»
  const balance = log?.closed && log.balanceBefore != null ? log.balanceBefore : p.piggyPoints;
  const points = eng.dayPoints({ moveKcal, eaten: t.kcal, target: p.targetKcal, sweets, stage: p.stage, cheat: cheatOn, balance });

  const dates = weekDates(p.startDate, date);
  let weekPortions = 0;
  let weekRed = 0;
  let cheatsElsewhere = 0;
  for (const d of dates) {
    for (const s of sweetsOf(entries[dayKey(p.slug, d)] ?? [])) {
      weekPortions += 1;
      if (s.light === 'red') weekRed += 1;
    }
    if (d !== date && logs[dayKey(p.slug, d)]?.cheat) cheatsElsewhere += 1;
  }

  const dailyLimitKcal = eng.dailySweetsLimitKcal(p.targetKcal);
  const sweetsKcal = sweets.reduce((s, x) => s + x.kcal, 0);
  return {
    totals: t,
    points,
    week: weekNumber(p.startDate, date),
    weekPortions,
    weekRed,
    dailyLimitKcal,
    dailyLeftKcal: Math.max(0, Math.round(dailyLimitKcal - sweetsKcal)),
    cheatOn,
    cheatLeft: Math.max(0, 1 - cheatsElsewhere - (cheatOn ? 1 : 0)),
    stage: p.stage,
  };
}
