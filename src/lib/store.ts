'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DayLog, Entry, Measurement, Profile } from './types';
import { dayKey as dk, todayStr as ts } from './dates';
import { INITIAL_STEP_GOAL, reviewStepGoal, stepHistory } from './steps';
import { ageYears } from './medical-engine';
import { toggleInList } from './articles';
import { setCustomFoods, type FoodGroup } from '@/data/food-groups';

export type { Profile, Measurement } from './types';

export type { Entry, DayLog } from './types';

export const EMPTY_LOG: DayLog = {
  waterMl: 0, bed: '23:00', wake: '07:10', sleepSet: false, steps: 0, workoutKcal: 0,
  workoutsDone: [], customWorkouts: [],
  motivation: null, energy: null, weightKg: null, note: '',
  cheat: false, closed: false, score: null, pointsEarned: 0, pointsSpent: 0, balanceBefore: null,
};

import { WORKOUT_DAILY_CAP_KCAL, findWorkout } from '@/data/workouts';

/** Сумма ккал выполненных упражнений и своих тренировок, не выше суточного потолка. */
export function workoutKcalOf(done: string[], custom: { kcal: number }[]): number {
  const sum = done.reduce((s, id) => s + (findWorkout(id)?.kcal ?? 0), 0) + custom.reduce((s, c) => s + c.kcal, 0);
  return Math.min(WORKOUT_DAILY_CAP_KCAL, Math.round(sum));
}

/** v3: чистый старт. Данные сборок v2 (в них была дата старта и вес из скринов оригинала) не переносятся. */
const STORE_KEY = 'legka-store-v3';
if (typeof window !== 'undefined') {
  try { window.localStorage.removeItem('legka-store-v2'); } catch { /* приватный режим */ }
}

export const todayStr = ts;
export const dayKey = dk;

const newProfile = (over: Partial<Profile> & Pick<Profile, 'slug' | 'name' | 'gender'>): Profile => ({
  nameLocked: false,
  birthDate: null,
  heightCm: null,
  startWeightKg: 0,
  weightKg: 0,
  targetWeightKg: 0,
  startDate: null,
  palBase: 1.2,
  mealsPerDay: 3,
  targetKcalOverride: null,
  piggyPoints: 0,
  waterGoalMl: 1500,
  stepGoal: INITIAL_STEP_GOAL,
  stepGoalManual: null,
  health: { pregnant: false, cvd: false, jointPain: false },
  stage: 2,
  completed: false,
  ...over,
});

/**
 * Две предустановленные анкеты — пустые заготовки: ни веса, ни даты старта.
 * Путь начинается в день первого сохранения анкеты (см. startPath).
 */
const DEFAULTS: Profile[] = [
  newProfile({ slug: 'sasha', name: 'Саша', nameLocked: true, gender: 'male' }),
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
  /** Первое сохранение анкеты: фиксирует дату старта и стартовый вес. Повторный вызов ничего не меняет. */
  startPath: (slug: string, date: string) => void;
  /** Еженедельный пересмотр цели по шагам. */
  reviewSteps: (slug: string, date: string) => void;
  /** Полный сброс данных профиля (путь начинается заново). */
  resetProfile: (slug: string) => void;
  addProfile: (name: string, gender: Profile['gender']) => string;
  saveMeasurement: (slug: string, m: Measurement) => void;
  saveWeight: (slug: string, date: string, kg: number) => void;
  patchLog: (slug: string, date: string, patch: Partial<DayLog>) => void;
  programs: Record<string, number[]>;
  /** slug → id статей в закладках */
  bookmarks: Record<string, string[]>;
  /** свои продукты (видны только создавшему профилю) */
  customFoods: FoodGroup[];
  addCustomFood: (f: Omit<FoodGroup, 'id' | 'owner' | 'source'>, owner: string) => string;
  removeCustomFood: (id: string) => void;
  toggleBookmark: (slug: string, articleId: string) => void;
  toggleWorkout: (slug: string, date: string, id: string) => void;
  addCustomWorkout: (slug: string, date: string, w: { name: string; minutes: number; kcal: number }) => void;
  removeCustomWorkout: (slug: string, date: string, id: string) => void;
  toggleProgramDay: (slug: string, programId: string, day: number) => void;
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
      programs: {},
      bookmarks: {},
      customFoods: [],

      addCustomFood: (f, owner) => {
        const id = `my-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
        set((s) => {
          const list = [...s.customFoods, { ...f, id, owner, source: 'своё' }];
          setCustomFoods(list);
          return { customFoods: list };
        });
        return id;
      },
      removeCustomFood: (id) =>
        set((s) => {
          const list = s.customFoods.filter((x) => x.id !== id);
          setCustomFoods(list);
          return { customFoods: list };
        }),

      toggleBookmark: (slug, articleId) =>
        set((s) => ({ bookmarks: { ...s.bookmarks, [slug]: toggleInList(s.bookmarks[slug] ?? [], articleId) } })),

      setActive: (slug) => set({ activeSlug: slug }),

      patchProfile: (slug, patch) =>
        set((s) => ({ profiles: s.profiles.map((p) => (p.slug === slug ? { ...p, ...patch } : p)) })),

      startPath: (slug, date) =>
        set((s) => ({
          profiles: s.profiles.map((p) =>
            p.slug !== slug || p.startDate
              ? p
              : { ...p, startDate: date, startWeightKg: p.startWeightKg > 0 ? p.startWeightKg : p.weightKg },
          ),
        })),

      reviewSteps: (slug, date) =>
        set((s) => {
          const p = s.profiles.find((x) => x.slug === slug);
          if (!p || !p.startDate) return {};
          const age = p.birthDate ? ageYears(p.birthDate, date) : 35;
          const next = reviewStepGoal(p.stepGoal, stepHistory(s.logs, slug), date, { age, ...p.health });
          return next === p.stepGoal ? {} : { profiles: s.profiles.map((x) => (x.slug === slug ? { ...x, stepGoal: next } : x)) };
        }),

      resetProfile: (slug) =>
        set((s) => {
          const fresh = DEFAULTS.find((d) => d.slug === slug) ?? newProfile({ slug, name: s.profiles.find((x) => x.slug === slug)?.name ?? slug, gender: 'female' });
          const drop = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith(`${slug}|`)));
          return {
            profiles: s.profiles.map((p) => (p.slug === slug ? { ...fresh, name: p.name, gender: p.gender, nameLocked: p.nameLocked } : p)),
            entries: drop(s.entries),
            logs: drop(s.logs),
            measurements: Object.fromEntries(Object.entries(s.measurements).filter(([k]) => k !== slug)),
            programs: drop(s.programs),
          };
        }),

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

      toggleWorkout: (slug, date, id) =>
        set((s) => {
          const k = dayKey(slug, date);
          const cur = { ...EMPTY_LOG, ...s.logs[k] };
          const done = cur.workoutsDone.includes(id) ? cur.workoutsDone.filter((x) => x !== id) : [...cur.workoutsDone, id];
          return { logs: { ...s.logs, [k]: { ...cur, workoutsDone: done, workoutKcal: workoutKcalOf(done, cur.customWorkouts) } } };
        }),

      addCustomWorkout: (slug, date, w) =>
        set((s) => {
          const k = dayKey(slug, date);
          const cur = { ...EMPTY_LOG, ...s.logs[k] };
          const custom = [...cur.customWorkouts, { ...w, id: `c${Date.now().toString(36)}` }];
          return { logs: { ...s.logs, [k]: { ...cur, customWorkouts: custom, workoutKcal: workoutKcalOf(cur.workoutsDone, custom) } } };
        }),

      removeCustomWorkout: (slug, date, id) =>
        set((s) => {
          const k = dayKey(slug, date);
          const cur = { ...EMPTY_LOG, ...s.logs[k] };
          const custom = cur.customWorkouts.filter((x) => x.id !== id);
          return { logs: { ...s.logs, [k]: { ...cur, customWorkouts: custom, workoutKcal: workoutKcalOf(cur.workoutsDone, custom) } } };
        }),

      toggleProgramDay: (slug, programId, day) =>
        set((s) => {
          const k = `${slug}|${programId}`;
          const cur = s.programs[k] ?? [];
          return { programs: { ...s.programs, [k]: cur.includes(day) ? cur.filter((x) => x !== day) : [...cur, day] } };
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
    { name: STORE_KEY, onRehydrateStorage: () => (st) => { if (st) setCustomFoods(st.customFoods ?? []); } },
  ),
);
