'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Gender, MealsPerDay } from './medical-engine';

export interface Entry {
  id: string;
  groupId: string;
  slot: string;
  grams: number;
}

export interface Profile {
  slug: string;
  name: string;
  gender: Gender;
  targetKcal: number;
  weightKg: number;
  targetWeightKg: number;
  mealsPerDay: MealsPerDay;
  piggyPoints: number;
  waterGoalMl: number;
  stepsGoal: number;
  /** true — данные-заглушки, надо заполнить анкету */
  placeholder: boolean;
}

/**
 * Заглушки. У Саши цифры 1900 ккал / 79.3 кг / цель 67 взяты со скринов оригинала.
 * У Насти данных нет — значения ориентировочные, анкету нужно заполнить.
 */
const DEFAULTS: Profile[] = [
  { slug: 'sasha', name: 'Саша', gender: 'male', targetKcal: 1900, weightKg: 79.3, targetWeightKg: 67, mealsPerDay: 3, piggyPoints: 444, waterGoalMl: 1500, stepsGoal: 9091, placeholder: false },
  { slug: 'nastya', name: 'Настя', gender: 'female', targetKcal: 1500, weightKg: 65, targetWeightKg: 58, mealsPerDay: 3, piggyPoints: 0, waterGoalMl: 1500, stepsGoal: 9091, placeholder: true },
];

export interface DayLog {
  waterMl: number;
  bed: string;
  wake: string;
  sleepSet: boolean;
  steps: number;
  motivation: number | null;
  energy: number | null;
  weightKg: number | null;
  note: string;
  closed: boolean;
}

export const EMPTY_LOG: DayLog = {
  waterMl: 0, bed: '23:00', wake: '07:10', sleepSet: false, steps: 0,
  motivation: null, energy: null, weightKg: null, note: '', closed: false,
};

interface State {
  profiles: Profile[];
  activeSlug: string;
  /** ключ: slug|YYYY-MM-DD */
  entries: Record<string, Entry[]>;
  logs: Record<string, DayLog>;
  /** дата старта программы по профилю */
  startDates: Record<string, string>;
  patchLog: (slug: string, date: string, patch: Partial<DayLog>) => void;
  setActive: (slug: string) => void;
  addEntry: (slug: string, date: string, e: Omit<Entry, 'id'>) => void;
  removeEntry: (slug: string, date: string, id: string) => void;
}

export const dayKey = (slug: string, date: string) => `${slug}|${date}`;
export const todayStr = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const useStore = create<State>()(
  persist(
    (set) => ({
      profiles: DEFAULTS,
      activeSlug: 'sasha',
      entries: {},
      logs: {},
      // Саша: старт 21 сентября (скрин «Твоя история»); у Насти пока сегодня.
      startDates: { sasha: '2026-09-21', nastya: todayStr() },
      patchLog: (slug, date, patch) =>
        set((s) => {
          const k = dayKey(slug, date);
          return { logs: { ...s.logs, [k]: { ...EMPTY_LOG, ...s.logs[k], ...patch } } };
        }),
      setActive: (slug) => set({ activeSlug: slug }),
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
    { name: 'legka-store-v1' },
  ),
);
