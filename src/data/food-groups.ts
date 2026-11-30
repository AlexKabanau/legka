import type { TrafficLight } from '@/lib/medical-engine';

export type MacroCategory = 'protein' | 'fat' | 'carb' | 'veggie' | 'combo';

export interface FoodGroup {
  id: string;
  name: string;
  category: MacroCategory;
  light: TrafficLight;
  /** на 100 г. Значения из ТЗ (раздел 6.1), мясо/рыба/творог подтверждены скринами. */
  kcal: number;
  p: number;
  f: number;
  c: number;
  fiber: number;
  /** штучный продукт: масса одной штуки, г */
  pieceG?: number;
  pieceUnit?: string;
  emoji: string;
}

/** Только позиции, у которых КБЖУ есть в ТЗ. Остальное добавим после разбора справочника. */
export const FOOD_GROUPS: FoodGroup[] = [
  { id: 'meat', name: 'Мясо, птица', category: 'protein', light: 'green', kcal: 121, p: 20, f: 4.5, c: 0, fiber: 0, emoji: '🥩' },
  { id: 'white-fish', name: 'Рыба белая (не жирная)', category: 'protein', light: 'green', kcal: 111, p: 16.7, f: 5, c: 0, fiber: 0, emoji: '🐟' },
  { id: 'offal', name: 'Субпродукты', category: 'protein', light: 'green', kcal: 161, p: 18, f: 9, c: 1, fiber: 0, emoji: '🫀' },
  { id: 'fatty-fish', name: 'Жирная рыба', category: 'protein', light: 'yellow', kcal: 203, p: 20, f: 13.5, c: 0, fiber: 0, emoji: '🍣' },
  { id: 'eggs', name: 'Яйца', category: 'protein', light: 'green', kcal: 157, p: 12.7, f: 11.5, c: 0.7, fiber: 0, pieceG: 55, pieceUnit: 'шт', emoji: '🥚' },
  { id: 'cottage-2', name: 'Творог 2%', category: 'protein', light: 'green', kcal: 94, p: 17, f: 2, c: 2, fiber: 0, emoji: '🥣' },
  { id: 'exponenta', name: 'Exponenta HIGH PRO (питьевой стакан)', category: 'protein', light: 'green', kcal: 64, p: 12, f: 0, c: 2.5, fiber: 0, pieceG: 250, pieceUnit: 'шт', emoji: '🥤' },
  { id: 'fatty-meat', name: 'Жирное мясо, птица', category: 'protein', light: 'yellow', kcal: 215, p: 17, f: 16, c: 0, fiber: 0, emoji: '🍗' },
  { id: 'baby-canned', name: 'Детские мясные консервы', category: 'protein', light: 'green', kcal: 117, p: 14, f: 6.5, c: 0, fiber: 0, emoji: '🥫' },
  { id: 'tofu', name: 'Сыр Тофу', category: 'protein', light: 'green', kcal: 91, p: 10, f: 4.5, c: 2, fiber: 0, emoji: '🧈' },
  { id: 'seafood', name: 'Морепродукты', category: 'protein', light: 'green', kcal: 112, p: 20, f: 2, c: 3, fiber: 0, emoji: '🦐' },
  { id: 'greek-yogurt', name: 'Греческий йогурт 2%', category: 'protein', light: 'green', kcal: 90, p: 8, f: 2, c: 4, fiber: 0, emoji: '🥛' },

  { id: 'veg-oil', name: 'Растительное масло', category: 'fat', light: 'green', kcal: 899, p: 0, f: 99.9, c: 0, fiber: 0, emoji: '🫒' },
  { id: 'butter', name: 'Сливочное масло (82.5% жирности)', category: 'fat', light: 'green', kcal: 748, p: 0.6, f: 82.5, c: 0.8, fiber: 0, emoji: '🧈' },
  { id: 'nuts', name: 'Орехи', category: 'fat', light: 'green', kcal: 600, p: 18, f: 52, c: 13, fiber: 8, emoji: '🥜' },
  { id: 'cheese', name: 'Сыр', category: 'fat', light: 'green', kcal: 330, p: 24, f: 26, c: 0, fiber: 0, emoji: '🧀' },
  { id: 'avocado', name: 'Авокадо', category: 'fat', light: 'green', kcal: 160, p: 2, f: 14.7, c: 1.8, fiber: 6.7, emoji: '🥑' },
  { id: 'sour-cream', name: 'Сметана', category: 'fat', light: 'green', kcal: 158, p: 2.6, f: 15, c: 3, fiber: 0, emoji: '🥄' },
  { id: 'cream', name: 'Сливки', category: 'fat', light: 'green', kcal: 205, p: 2.5, f: 20, c: 3.7, fiber: 0, emoji: '🥛' },

  { id: 'grains', name: 'Крупы', category: 'carb', light: 'green', kcal: 340, p: 11, f: 2.5, c: 68, fiber: 6, emoji: '🌾' },
  { id: 'pasta', name: 'Макароны (тв. сорт, сухие)', category: 'carb', light: 'green', kcal: 344, p: 12, f: 1.5, c: 70, fiber: 3.5, emoji: '🍝' },
  { id: 'fruit', name: 'Фрукты, ягоды', category: 'carb', light: 'green', kcal: 47, p: 0.5, f: 0.2, c: 10.5, fiber: 2.4, emoji: '🍓' },
  { id: 'banana', name: 'Банан', category: 'carb', light: 'green', kcal: 96, p: 1.5, f: 0.2, c: 21, fiber: 2.6, pieceG: 150, pieceUnit: 'шт', emoji: '🍌' },
  { id: 'dried-fruit', name: 'Сухофрукты', category: 'carb', light: 'green', kcal: 260, p: 3, f: 0.5, c: 60, fiber: 8, emoji: '🍇' },
  { id: 'corn-peas', name: 'Кукуруза и горошек', category: 'carb', light: 'green', kcal: 95, p: 6, f: 1, c: 15, fiber: 4.5, emoji: '🌽' },
  { id: 'crispbread', name: 'Хлебцы', category: 'carb', light: 'green', kcal: 310, p: 10, f: 2, c: 62, fiber: 10, emoji: '🍘' },
  { id: 'potato', name: 'Картофель', category: 'carb', light: 'green', kcal: 77, p: 2, f: 0.4, c: 16.3, fiber: 2.2, emoji: '🥔' },
];

export const CATEGORY_TITLES: Record<MacroCategory, { title: string; emoji: string }> = {
  protein: { title: 'Белки', emoji: '🥩' },
  fat: { title: 'Жиры', emoji: '🥑' },
  carb: { title: 'Углеводы', emoji: '🍚' },
  combo: { title: 'Комбо-продукты', emoji: '🌭' },
  veggie: { title: 'Овощи и клетчатка', emoji: '🥦' },
};

export const groupById = (id: string): FoodGroup | undefined =>
  FOOD_GROUPS.find((g) => g.id === id);
