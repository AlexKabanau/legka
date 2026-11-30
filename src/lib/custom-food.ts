import { KCAL_PER_G } from './medical-engine';
import type { FoodGroup, MacroCategory } from '@/data/food-groups';

export interface CustomDraft {
  name: string;
  /** на 100 г или 100 мл */
  p: number;
  f: number;
  c: number;
  fiber: number;
  /** null — считать по Б/Ж/У */
  kcalManual: number | null;
  unit: 'g' | 'ml';
  piece: boolean;
  pieceG: number | null;
  category: MacroCategory;
}

/** Б×4 + Ж×9 + У×4. */
export const kcalFromMacros = (p: number, f: number, c: number): number =>
  Math.round(p * KCAL_PER_G.protein + f * KCAL_PER_G.fat + c * KCAL_PER_G.carb);

export type DraftError = 'name' | 'negative' | 'tooMuch' | 'empty' | 'piece' | 'kcal';

/** Что не так с формой. Пустой массив — можно сохранять. */
export function validateDraft(d: CustomDraft): DraftError[] {
  const e: DraftError[] = [];
  if (!d.name.trim()) e.push('name');
  const vals = [d.p, d.f, d.c, d.fiber, d.kcalManual ?? 0];
  if (vals.some((v) => !Number.isFinite(v) || v < 0)) e.push('negative');
  // на 100 г не может быть больше 100 г белка, жира и углеводов вместе
  if (d.p + d.f + d.c > 100.5) e.push('tooMuch');
  if (d.kcalManual != null && d.kcalManual > 900) e.push('kcal');
  const kcal = d.kcalManual ?? kcalFromMacros(d.p, d.f, d.c);
  if (kcal <= 0 && d.p + d.f + d.c <= 0) e.push('empty');
  if (d.piece && !(d.pieceG && d.pieceG > 0)) e.push('piece');
  return e;
}

export const ERROR_TEXT: Record<DraftError, string> = {
  name: 'Введите название',
  negative: 'Значения не могут быть отрицательными',
  tooMuch: 'Белки, жиры и углеводы вместе не могут весить больше 100 г на 100 г продукта',
  empty: 'Укажите хотя бы белки, жиры, углеводы или калории',
  piece: 'Для штучного продукта укажите вес одной штуки',
  kcal: 'Больше 900 ккал на 100 г не бывает — проверьте значение',
};

/** Категория по преобладающему макронутриенту. Для расчёта «нужно съесть» важна именно она. */
export function guessCategory(p: number, f: number, c: number): MacroCategory {
  const kp = p * 4, kf = f * 9, kc = c * 4;
  if (kp >= kf && kp >= kc) return 'protein';
  return kf >= kc ? 'fat' : 'carb';
}

export function toFood(d: CustomDraft): Omit<FoodGroup, 'id' | 'owner' | 'source'> {
  const kcal = d.kcalManual ?? kcalFromMacros(d.p, d.f, d.c);
  return {
    name: d.name.trim(),
    category: d.category,
    light: 'yellow', // свои продукты не «зелёные»: бесплатными за баллы их делать нельзя без решения человека
    kcal, p: d.p, f: d.f, c: d.c, fiber: d.fiber,
    ...(d.piece && d.pieceG ? { pieceG: d.pieceG, pieceUnit: 'шт' } : {}),
    emoji: '🍽️',
  };
}
