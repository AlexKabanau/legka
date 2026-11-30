export interface Workout {
  id: string;
  title: string;
  tag: string;
  minutes: number;
  kcal: number;
  mandatory?: boolean;
  /** ID ролика YouTube. Пока не заполнен: реальные ролики пользователь не присылал. */
  videoId: string | null;
  /** описание техники — пока не заполнено по той же причине */
  description: string | null;
}

const w = (id: string, title: string, tag: string, minutes: number, kcal: number, mandatory = false): Workout => ({
  id, title, tag, minutes, kcal, mandatory, videoId: null, description: null,
});

/** Значения — со скринов оригинала (вкладка «Спорт»). */
export const DAILY_TASKS: Workout[] = [
  w('task-1', 'Упражнение дня #1', 'Силовая', 6, 30, true),
  w('task-2', 'Упражнение дня #2', 'Силовая', 4, 20),
  w('task-3', 'Упражнение дня #3', 'Силовая', 5, 25),
  w('task-4', 'Упражнение дня #4', 'Растяжка', 3, 10),
];

export const WARMUPS: Workout[] = [
  w('warm-universal', '5-минутная универсальная разминка', 'Зарядка', 5, 20),
  w('warm-joints', 'Суставная разминка у воды', 'Зарядка', 8, 25),
  w('warm-metabolic', 'Метаболическая зарядка фулбади', 'Зарядка', 12, 100),
  w('warm-morning', 'Утренняя гимнастика', 'Зарядка', 16, 50),
  w('warm-5', 'Зарядка №5', 'Зарядка', 5, 50),
];

export interface Program {
  id: string;
  title: string;
  days: number;
}

/**
 * В оригинале Re:ФОРМА 2.0 и 3.0 заблокированы, а число их дней не видно — взято 21
 * по аналогии с 1.0 (ДОПУЩЕНИЕ). По ТЗ замков нет.
 */
export const PROGRAMS: Program[] = [
  { id: 'reforma-1', title: 'Re:ФОРМА 1.0', days: 21 },
  { id: 'reforma-2', title: 'Re:ФОРМА 2.0', days: 21 },
  { id: 'reforma-3', title: 'Re:ФОРМА 3.0', days: 21 },
  { id: 'cubes', title: 'Кубики: укрепление пресса и кора', days: 20 },
  { id: 'bakery', title: 'Пожар в булочной', days: 20 },
];

/** Верхний предел ккал от тренировок за день (шторка «Тренировка»: «0 из 600 ккал»). */
export const WORKOUT_DAILY_CAP_KCAL = 600;

/** Свои тренировки: MET по Compendium of Physical Activities (округлённые средние). */
export const ACTIVITIES: { id: string; name: string; met: number }[] = [
  { id: 'walk', name: 'Ходьба (средний темп)', met: 3.5 },
  { id: 'run', name: 'Бег (трусцой)', met: 8.0 },
  { id: 'bike', name: 'Велосипед (умеренно)', met: 7.5 },
  { id: 'swim', name: 'Плавание', met: 6.0 },
  { id: 'strength', name: 'Силовая тренировка', met: 5.0 },
  { id: 'yoga', name: 'Йога / растяжка', met: 2.5 },
  { id: 'dance', name: 'Танцы', met: 5.0 },
];

export const findWorkout = (id: string): Workout | undefined =>
  [...DAILY_TASKS, ...WARMUPS].find((x) => x.id === id);
