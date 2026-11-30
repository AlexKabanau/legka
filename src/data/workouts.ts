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

export interface Activity {
  id: string;
  name: string;
  group: 'Игровые' | 'Кардио' | 'Силовые и гибкость' | 'Ходьба и бег' | 'Вода';
  met: number;
  /** код в Compendium of Physical Activities 2024 (pacompendium.com) */
  code: string;
}

/**
 * Значения MET — из Compendium of Physical Activities 2024 (pacompendium.com), сверены по самим
 * таблицам на сайте. Прежние округлённые значения «по памяти» заменены.
 * Для сквоша в Compendium две строки: 15652 «Squash, general» = 7,3 и 15650 «Squash (Taylor 530)» = 12,0.
 */
export const ACTIVITIES: Activity[] = [
  { id: 'squash', name: 'Сквош, обычная игра', group: 'Игровые', met: 7.3, code: '15652' },
  { id: 'squash-hard', name: 'Сквош, интенсивная игра', group: 'Игровые', met: 12.0, code: '15650' },
  { id: 'tennis', name: 'Теннис, общий', group: 'Игровые', met: 6.8, code: '15675' },
  { id: 'badminton', name: 'Бадминтон, для удовольствия', group: 'Игровые', met: 5.5, code: '15030' },
  { id: 'cardio-aerobic', name: 'Кардио: аэробика, общая', group: 'Кардио', met: 7.3, code: '02000' },
  { id: 'cardio-hiit', name: 'Кардио: интервалы (HIIT), умеренно', group: 'Кардио', met: 7.0, code: '02210' },
  { id: 'cardio-elliptical', name: 'Кардио: эллипс, умеренно', group: 'Кардио', met: 5.0, code: '02048' },
  { id: 'cardio-rowing', name: 'Кардио: гребной тренажёр, умеренно', group: 'Кардио', met: 5.0, code: '02071' },
  { id: 'cardio-bike', name: 'Кардио: велотренажёр, общий', group: 'Кардио', met: 6.8, code: '01200' },
  { id: 'run', name: 'Бег, свободный темп', group: 'Ходьба и бег', met: 7.5, code: '12020' },
  { id: 'walk-brisk', name: 'Быстрая ходьба для упражнения (5,6–6,3 км/ч)', group: 'Ходьба и бег', met: 4.8, code: '17200' },
  { id: 'bike', name: 'Велосипед, умеренный темп', group: 'Ходьба и бег', met: 7.0, code: '01016' },
  { id: 'swim', name: 'Плавание, кроль, медленно', group: 'Вода', met: 5.8, code: '18292' },
  { id: 'strength-light', name: 'Силовая, несколько упражнений 8–15 повторов', group: 'Силовые и гибкость', met: 3.5, code: '02054' },
  { id: 'strength-hard', name: 'Силовая, интенсивная', group: 'Силовые и гибкость', met: 6.0, code: '02050' },
  { id: 'circuit', name: 'Круговая тренировка, умеренно', group: 'Силовые и гибкость', met: 5.0, code: '02035' },
  { id: 'yoga', name: 'Йога, хатха', group: 'Силовые и гибкость', met: 2.3, code: '02150' },
];

export const findWorkout = (id: string): Workout | undefined =>
  [...DAILY_TASKS, ...WARMUPS].find((x) => x.id === id);
