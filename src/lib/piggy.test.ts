import { describe, it, expect } from 'vitest';
import * as m from './medical-engine';
import { weekNumber, weekDates, addDays } from './dates';
import { plural, points } from './format';
import { summarize } from './day';
import type { Entry, DayLog } from './types';

describe('баллы за день', () => {
  const base = { moveKcal: 0, eaten: 1500, target: 1900, sweets: [], stage: 2 as const, cheat: false, balance: 444 };

  it('половина движения, потолок 500', () => {
    expect(m.dayPoints({ ...base, moveKcal: 600 }).earned).toBe(300);
    expect(m.dayPoints({ ...base, moveKcal: 5000 }).earned).toBe(500);
  });
  it('перебор вычитается: 1 ккал = −1 балл', () => {
    const r = m.dayPoints({ ...base, eaten: 2100, moveKcal: 200 });
    expect(r.overrun).toBe(200);
    expect(r.available).toBe(444 + 100 - 200);
  });
  it('2-й этап: вкусняшки вдвое дешевле', () => {
    const sweets = [{ light: 'yellow' as const, kcal: 300 }, { light: 'red' as const, kcal: 100 }];
    expect(m.dayPoints({ ...base, sweets, stage: 2 }).spent).toBe(200);
    expect(m.dayPoints({ ...base, sweets, stage: 1 }).spent).toBe(400);
  });
  it('зелёное бесплатно', () => {
    expect(m.dayPoints({ ...base, sweets: [{ light: 'green', kcal: 500 }] }).spent).toBe(0);
  });
  it('читмил: ничего не списывается', () => {
    const r = m.dayPoints({ ...base, eaten: 3000, cheat: true, sweets: [{ light: 'red', kcal: 800 }] });
    expect(r.spent).toBe(0);
    expect(r.overrun).toBe(0);
    expect(r.available).toBe(444);
  });
  it('не хватило баллов → short, баланс не уходит ниже 0', () => {
    const r = m.dayPoints({ ...base, balance: 50, sweets: [{ light: 'red', kcal: 400 }] });
    expect(r.available).toBe(-150);
    expect(r.short).toBe(true);
    expect(r.newBalance).toBe(0);
  });
});

describe('оценка дня', () => {
  const ideal = { deficit: 350, proteinG: 120, proteinMin: 60, proteinTarget: 120, waterMl: 1500, waterGoal: 1500, steps: 9091, stepsGoal: 9091, sleepMin: 490, short: false };
  it('идеальный день = 10', () => expect(m.dayScore(ideal).score).toBe(10));
  it('пустой день не падает ниже 1', () => {
    expect(m.dayScore({ ...ideal, deficit: -300, proteinG: 0, waterMl: 0, steps: 0, sleepMin: null }).score).toBe(1);
  });
  it('нехватка баллов отнимает 5', () => {
    expect(m.dayScore({ ...ideal, short: true }).score).toBe(5);
  });
  it('перебор калорий лишает баллов за калораж', () => {
    expect(m.dayScore({ ...ideal, deficit: -100 }).parts.calories).toBe(0);
  });
  it('мало сна — без баллов за сон', () => {
    expect(m.dayScore({ ...ideal, sleepMin: 300 }).parts.sleep).toBe(0);
  });
});

describe('недели программы', () => {
  it('день 58 → неделя 9 (скрин)', () => {
    expect(weekNumber('2026-09-21', '2026-11-17')).toBe(9);
  });
  it('границы недели', () => {
    expect(weekNumber('2026-09-21', '2026-09-21')).toBe(1);
    expect(weekNumber('2026-09-21', '2026-09-27')).toBe(1);
    expect(weekNumber('2026-09-21', '2026-09-28')).toBe(2);
  });
  it('семь дат недели', () => {
    const d = weekDates('2026-09-21', '2026-11-17');
    expect(d).toHaveLength(7);
    expect(d[0]).toBe('2026-11-16');
    expect(d[6]).toBe('2026-11-22');
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
  });
});

describe('склонение', () => {
  it.each([[1, 'балл'], [2, 'балла'], [5, 'баллов'], [11, 'баллов'], [21, 'балл'], [444, 'балла']])('%i', (n, w) =>
    expect(plural(n, ['балл', 'балла', 'баллов'])).toBe(w));
  it('444 балла (скрин)', () => expect(points(444)).toBe('444 балла'));
});

describe('сводка дня', () => {
  const p = { slug: 's', startDate: '2026-09-21', piggyPoints: 444, stage: 2 as const, targetKcal: 1900 };
  const e = (groupId: string, grams: number): Entry => ({ id: groupId + grams, groupId, slot: 'breakfast', grams });
  const date = '2026-11-17';

  it('считает порции недели и красные', () => {
    const entries = {
      's|2026-11-16': [e('fatty-fish', 100), e('fatty-meat', 120), e('butter', 20)],
      's|2026-11-17': [e('fatty-fish', 130), e('meat', 200)],
    };
    const r = summarize({ p, entries, logs: {}, date, moveKcal: 0 });
    // жёлтые: жирная рыба ×2 и жирное мясо; зелёные (сливочное масло, мясо) не считаются
    expect(r.weekPortions).toBe(3);
    expect(r.weekRed).toBe(0);
    expect(r.week).toBe(9);
    expect(r.dailyLimitKcal).toBe(475);
  });

  it('читмил за неделю: после включения — 0 осталось', () => {
    const logs = { 's|2026-11-17': { cheat: true } as DayLog };
    const r = summarize({ p, entries: {}, logs, date, moveKcal: 0 });
    expect(r.cheatOn).toBe(true);
    expect(r.cheatLeft).toBe(0);
  });

  it('читмил в другой день недели тоже расходует лимит', () => {
    const logs = { 's|2026-11-16': { cheat: true } as DayLog };
    expect(summarize({ p, entries: {}, logs, date, moveKcal: 0 }).cheatLeft).toBe(0);
    expect(summarize({ p, entries: {}, logs: {}, date, moveKcal: 0 }).cheatLeft).toBe(1);
  });

  it('у закрытого дня берёт баланс «до»', () => {
    const logs = { 's|2026-11-17': { closed: true, balanceBefore: 100 } as DayLog };
    const r = summarize({ p: { ...p, piggyPoints: 900 }, entries: {}, logs, date, moveKcal: 200 });
    expect(r.points.available).toBe(100 + 100);
  });
});
