'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DayLog, Entry, Measurement, Profile } from './types';
import { dayKey as dk, todayStr as ts } from './dates';

export type { Profile, Measurement } from './types';

export type { Entry, DayLog } from './types';

export const EMPTY_LOG: DayLog = {
  waterMl: 0, bed: '23:00', wake: '07:10', sleepSet: false, steps: 0, workoutKcal: 0,
  motivation: null, energy: null, weightKg: null, note: '',
  cheat: false, closed: false, score: null, pointsEarned: 0, pointsSpent: 0, balanceBefore: null,
};

export const todayStr = ts;
export const dayKey = dk;

const newProfile = (over: Partial<Profile> & Pick<Profile, 'slug' | 'name' | 'gender'>): Profile => ({
  nameLocked: false,
  birthDate: null,
  heightCm: null,
  startWeightKg: 70,
  weightKg: 70,
  targetWeightKg: 65,
  startDate: todayStr(),
  palBase: 1.2,
  mealsPerDay: 3,
  targetKcalOverride: null,
  piggyPoints: 0,
  waterGoalMl: 1500,
  stepsGoal: 9091,
  stage: 2,
  completed: false,
  ...over,
});

/**
 * Две предустановленные анкеты — пустые заготовки. Личные данные вносятся через
 * экран «Профиль». Исключение: дата старта и целевой вес Саши взяты со скринов
 * оригинала, чтобы счётчик «День N» сразу был верным.
 */
const DEFAULTS: Profile[] = [
  newProfile({ slug: 'sasha', name: 'Саша', nameLocked: true, gender: 'male', startDate: '2026-09-21', targetWeightKg: 67, weightKg: 79.3, startWeightKg: 81.2 }),
  newProfile({ slug: 'nastya', name: 'Настя', nameLocked: true, gender: 'female' }),
];

interface State {
  profiles: Profile[];
  activeSlug: string;
  entries: Record<string, Entry[]>;
  logs: Record<string, DayLog>;
  /** slug → замеры (весы Xiaomi, обхваты) */
  measurements: Record<string, Measurement[]>;

  setActive: (slug: string) => void;
  patchProfile: (slug: string, patch: Partial<Profile>) => void;
  addProfile: (name: string, gender: Profile['gender']) => string;
  saveMeasurement: (slug: string, m: Measurement) => void;
  saveWeight: (slug: string, date: string, kg: number) => void;
  patchLog: (slug: string, date: string, patch: Partial<DayLog>) => void;
  closeDay: (slug: string, date: string, r: { score: number; earned: number; spent: number; newBalance: number }) => void;
  reopenDay: (slug: string, date: string) => void;
  addEntry: (slug: string, date: string, e: Omit<Entry, 'id'>) => void;
  removeEntry: (slug: string, date: string, id: string) => void;
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      profiles: DEFAULTS,
      activeSlug: 'sasha',
      entries: {},
      logs: {},
      measurements: {},

      setActive: (slug) => set({ activeSlug: slug }),

      patchProfile: (slug, patch) =>
        set((s) => ({ profiles: s.profiles.map((p) => (p.slug === slug ? { ...p, ...patch } : p)) })),

      addProfile: (name, gender) => {
        const slug = `u${Date.now().toString(36)}`;
        set((s) => ({ profiles: [...s.profiles, newProfile({ slug, name, gender })], activeSlug: slug }));
        return slug;
      },

      saveMeasurement: (slug, m) =>
        set((s) => {
          const rest = (s.measurements[slug] ?? []).filter((x) => x.date !== m.date);
          const list = [...rest, m].sort((a, b) => a.date.localeCompare(b.date));
          // актуальный вес профиля — по самому свежему замеру
          const latest = list[list.length - 1];
          return {
            measurements: { ...s.measurements, [slug]: list },
            profiles: s.profiles.map((p) => (p.slug === slug ? { ...p, weightKg: latest.weightKg } : p)),
          };
        }),

      // Вес за день: пишем и в дневной лог, и в замеры (для графиков), не затирая
      // остальные поля замера этого дня. Текущий вес профиля — по самой свежей дате.
      saveWeight: (slug, date, kg) =>
        set((s) => {
          const k = dayKey(slug, date);
          const list = s.measurements[slug] ?? [];
          const prev = list.find((x) => x.date === date);
          const merged = { ...(prev ?? { date }), date, weightKg: kg };
          const next = [...list.filter((x) => x.date !== date), merged].sort((a, b) => a.date.localeCompare(b.date));
          const latest = next[next.length - 1];
          return {
            logs: { ...s.logs, [k]: { ...EMPTY_LOG, ...s.logs[k], weightKg: kg } },
            measurements: { ...s.measurements, [slug]: next },
            profiles: s.profiles.map((p) => (p.slug === slug ? { ...p, weightKg: latest.weightKg } : p)),
          };
        }),

      patchLog: (slug, date, patch) =>
        set((s) => {
          const k = dayKey(slug, date);
          return { logs: { ...s.logs, [k]: { ...EMPTY_LOG, ...s.logs[k], ...patch } } };
        }),

      // Закрытие дня: запоминаем баланс «до», чтобы день можно было открыть заново
      // без двойного начисления. Открывать заново безопасно только для последнего закрытого дня.
      closeDay: (slug, date, r) =>
        set((s) => {
          const k = dayKey(slug, date);
          const prof = s.profiles.find((p) => p.slug === slug);
          if (!prof || s.logs[k]?.closed) return {};
          return {
            logs: {
              ...s.logs,
              [k]: { ...EMPTY_LOG, ...s.logs[k], closed: true, score: r.score, pointsEarned: r.earned, pointsSpent: r.spent, balanceBefore: prof.piggyPoints },
            },
            profiles: s.profiles.map((p) => (p.slug === slug ? { ...p, piggyPoints: r.newBalance } : p)),
          };
        }),

      reopenDay: (slug, date) =>
        set((s) => {
          const k = dayKey(slug, date);
          const log = s.logs[k];
          if (!log?.closed || log.balanceBefore == null) return {};
          const before = log.balanceBefore;
          return {
            logs: { ...s.logs, [k]: { ...log, closed: false, score: null, pointsEarned: 0, pointsSpent: 0, balanceBefore: null } },
            profiles: s.profiles.map((p) => (p.slug === slug ? { ...p, piggyPoints: before } : p)),
          };
        }),

      addEntry: (slug, date, e) =>
        set((s) => {
          const k = dayKey(slug, date);
          const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          return { entries: { ...s.entries, [k]: [...(s.entries[k] ?? []), { ...e, id }] } };
        }),

      removeEntry: (slug, date, id) =>
        set((s) => {
          const k = dayKey(slug, date);
          return { entries: { ...s.entries, [k]: (s.entries[k] ?? []).filter((x) => x.id !== id) } };
        }),
    }),
    { name: 'legka-store-v2' },
  ),
);
