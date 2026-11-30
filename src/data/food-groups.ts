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
  /** откуда значения на 100 г: USDA (id записи) или «своё» */
  source?: string;
  /** профиль-владелец своего продукта */
  owner?: string;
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

  // Овощи: значения на 100 г из USDA FoodData Central (SR Legacy), «raw». fdcId — запись в базе USDA.
  { id: 'veg-mushrooms', name: 'Грибы (любые, свежие)', category: 'veggie', light: 'green', kcal: 22, p: 3.09, f: 0.34, c: 3.26, fiber: 1.0, emoji: '🍄', source: 'USDA 169251 Mushrooms, white, raw' },
  { id: 'veg-greenbeans', name: 'Фасоль стручковая', category: 'veggie', light: 'green', kcal: 31, p: 1.83, f: 0.22, c: 6.97, fiber: 2.7, emoji: '🫛', source: 'USDA 169961 Beans, snap, green, raw' },
  { id: 'veg-cucumber', name: 'Огурец', category: 'veggie', light: 'green', kcal: 15, p: 0.65, f: 0.11, c: 3.63, fiber: 0.5, emoji: '🥒', source: 'USDA 168409 Cucumber, with peel, raw' },
  { id: 'veg-tomato', name: 'Помидор', category: 'veggie', light: 'green', kcal: 18, p: 0.88, f: 0.2, c: 3.89, fiber: 1.2, emoji: '🍅', source: 'USDA 170457 Tomatoes, red, ripe, raw' },
  { id: 'veg-pepper', name: 'Перец болгарский', category: 'veggie', light: 'green', kcal: 26, p: 0.99, f: 0.3, c: 6.03, fiber: 2.1, emoji: '🫑', source: 'USDA 170108 Peppers, sweet, red, raw' },
  { id: 'veg-greens', name: 'Зелень (салат)', category: 'veggie', light: 'green', kcal: 17, p: 1.23, f: 0.3, c: 3.29, fiber: 2.1, emoji: '🥬', source: 'USDA 169247 Lettuce, cos or romaine, raw' },
  { id: 'veg-cabbage', name: 'Капуста белокочанная', category: 'veggie', light: 'green', kcal: 25, p: 1.28, f: 0.1, c: 5.8, fiber: 2.5, emoji: '🥬', source: 'USDA 169975 Cabbage, raw' },
  { id: 'veg-zucchini', name: 'Кабачок', category: 'veggie', light: 'green', kcal: 17, p: 1.21, f: 0.32, c: 3.11, fiber: 1.0, emoji: '🥒', source: 'USDA 169291 Squash, summer, zucchini, raw' },
  { id: 'veg-spinach', name: 'Шпинат', category: 'veggie', light: 'green', kcal: 23, p: 2.86, f: 0.39, c: 3.63, fiber: 2.2, emoji: '🌿', source: 'USDA 168462 Spinach, raw' },
  { id: 'veg-broccoli', name: 'Брокколи', category: 'veggie', light: 'green', kcal: 34, p: 2.82, f: 0.37, c: 6.64, fiber: 2.6, emoji: '🥦', source: 'USDA 170379 Broccoli, raw' },

  // --- Добавлено из локального архива USDA FoodData Central (SR Legacy, CSV 2026-10-29) ---
  // Светофор у шоколада и мёда в ТЗ не уточнён («жёлтые и красные»): стоит жёлтый — ДОПУЩЕНИЕ, поменять при необходимости.
  { id: 'veg-eggplant', name: "Баклажан", category: 'veggie', light: 'green', kcal: 25, p: 0.98, f: 0.18, c: 5.88, fiber: 3, emoji: '🍆', source: 'USDA 169228 Eggplant, raw' },
  { id: 'veg-carrot', name: "Морковь", category: 'veggie', light: 'green', kcal: 41, p: 0.93, f: 0.24, c: 9.58, fiber: 2.8, emoji: '🥕', source: 'USDA 170393 Carrots, raw' },
  { id: 'veg-beet', name: "Свёкла", category: 'veggie', light: 'green', kcal: 43, p: 1.61, f: 0.17, c: 9.56, fiber: 2.8, emoji: '🟣', source: 'USDA 169145 Beets, raw' },
  { id: 'veg-radish', name: "Редис", category: 'veggie', light: 'green', kcal: 16, p: 0.68, f: 0.1, c: 3.4, fiber: 1.6, emoji: '🌱', source: 'USDA 169276 Radishes, raw' },
  { id: 'veg-celery', name: "Сельдерей", category: 'veggie', light: 'green', kcal: 14, p: 0.69, f: 0.17, c: 2.97, fiber: 1.6, emoji: '🌿', source: 'USDA 169988 Celery, raw' },
  { id: 'veg-onion', name: "Лук репчатый", category: 'veggie', light: 'green', kcal: 40, p: 1.1, f: 0.1, c: 9.34, fiber: 1.7, emoji: '🧅', source: 'USDA 170000 Onions, raw' },
  { id: 'veg-pumpkin', name: "Тыква", category: 'veggie', light: 'green', kcal: 26, p: 1, f: 0.1, c: 6.5, fiber: 0.5, emoji: '🎃', source: 'USDA 168448 Pumpkin, raw' },
  { id: 'olives-green', name: "Оливки", category: 'fat', light: 'yellow', kcal: 145, p: 1.03, f: 15.32, c: 3.84, fiber: 3.3, emoji: '🫒', source: 'USDA 169096 Olives, pickled, canned or bottled, green' },
  { id: 'olives-black', name: "Маслины", category: 'fat', light: 'yellow', kcal: 116, p: 0.84, f: 10.9, c: 6.04, fiber: 1.6, emoji: '🫒', source: 'USDA 169094 Olives, ripe, canned (small-extra large)' },
  { id: 'mayo', name: "Майонез", category: 'fat', light: 'yellow', kcal: 680, p: 0.96, f: 74.85, c: 0.57, fiber: 0, emoji: '🥄', source: 'USDA 171009 Salad dressing, mayonnaise, regular' },
  { id: 'sour-cream-20', name: "Сметана 20%", category: 'fat', light: 'yellow', kcal: 198, p: 2.44, f: 19.35, c: 4.63, fiber: 0, emoji: '🥄', source: 'USDA 171257 Cream, sour, cultured' },
  { id: 'flour', name: "Мука", category: 'carb', light: 'yellow', kcal: 340, p: 13.21, f: 2.5, c: 71.97, fiber: 10.7, emoji: '🌾', source: 'USDA 168893 Wheat flour, whole-grain (Includes foods for USD' },
  { id: 'bread', name: "Хлеб", category: 'carb', light: 'yellow', kcal: 252, p: 12.45, f: 3.5, c: 42.71, fiber: 6, emoji: '🍞', source: 'USDA 172688 Bread, whole-wheat, commercially prepared' },
  { id: 'honey', name: "Мёд", category: 'carb', light: 'yellow', kcal: 304, p: 0.3, f: 0, c: 82.4, fiber: 0.2, emoji: '🍯', source: 'USDA 169640 Honey' },
  { id: 'dark-chocolate', name: "Горький шоколад", category: 'carb', light: 'yellow', kcal: 598, p: 7.79, f: 42.63, c: 45.9, fiber: 10.9, emoji: '🍫', source: 'USDA 170273 Chocolate, dark, 70-85% cacao solids' },
  { id: 'marshmallow', name: "Зефир", category: 'carb', light: 'yellow', kcal: 318, p: 1.8, f: 0.2, c: 81.3, fiber: 0.1, emoji: '🍡', source: 'USDA 167995 Candies, marshmallows' },
  { id: 'kefir', name: 'Кефир, ряженка до 3,2%', category: 'protein', light: 'green', kcal: 55, p: 3, f: 2.5, c: 4, fiber: 0, emoji: '🥛', source: 'ТЗ, раздел 6.1' },
  { id: 'veg-juice', name: 'Овощной сок', category: 'carb', light: 'yellow', kcal: 28, p: 1, f: 0, c: 6, fiber: 0.8, emoji: '🧃', source: 'ТЗ, раздел 6.1 («Местное Известное»); цвет — по скрину оригинала' },
];

export const CATEGORY_TITLES: Record<MacroCategory, { title: string; emoji: string }> = {
  protein: { title: 'Белки', emoji: '🥩' },
  fat: { title: 'Жиры', emoji: '🥑' },
  carb: { title: 'Углеводы', emoji: '🍚' },
  combo: { title: 'Комбо-продукты', emoji: '🌭' },
  veggie: { title: 'Овощи и клетчатка', emoji: '🥦' },
};

/** Свои продукты профилей. Заполняется из хранилища (см. store.ts), чтобы groupById оставался чистой функцией для расчётов. */
let CUSTOM: FoodGroup[] = [];
export const setCustomFoods = (list: FoodGroup[]): void => { CUSTOM = list; };
export const customFoods = (): FoodGroup[] => CUSTOM;

export const groupById = (id: string): FoodGroup | undefined =>
  FOOD_GROUPS.find((g) => g.id === id) ?? CUSTOM.find((g) => g.id === id);
