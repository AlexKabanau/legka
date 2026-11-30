import { describe, it, expect } from 'vitest';
import { guessCategory, kcalFromMacros, toFood, validateDraft, type CustomDraft } from './custom-food';

const ok: CustomDraft = { name: 'Йогурт', p: 5, f: 2, c: 8, fiber: 0, kcalManual: null, unit: 'g', piece: false, pieceG: null, category: 'protein' };

describe('свой продукт', () => {
  it('калории: Б×4 + Ж×9 + У×4', () => expect(kcalFromMacros(5, 2, 8)).toBe(70));
  it('корректная форма', () => expect(validateDraft(ok)).toEqual([]));
  it('название обязательно', () => expect(validateDraft({ ...ok, name: '  ' })).toContain('name'));
  it('отрицательные значения', () => expect(validateDraft({ ...ok, p: -1 })).toContain('negative'));
  it('Б+Ж+У > 100 г на 100 г — ошибка', () => expect(validateDraft({ ...ok, p: 50, f: 40, c: 20 })).toContain('tooMuch'));
  it('ровно 100 допустимо', () => expect(validateDraft({ ...ok, p: 0, f: 100, c: 0 })).toEqual([]));
  it('пустой продукт нельзя', () => expect(validateDraft({ ...ok, p: 0, f: 0, c: 0 })).toContain('empty'));
  it('вода с калориями вручную допустима', () => expect(validateDraft({ ...ok, p: 0, f: 0, c: 0, kcalManual: 0 })).toContain('empty'));
  it('штучный без веса штуки — ошибка', () => expect(validateDraft({ ...ok, piece: true })).toContain('piece'));
  it('штучный с весом', () => expect(validateDraft({ ...ok, piece: true, pieceG: 55 })).toEqual([]));
  it('более 900 ккал на 100 г — ошибка', () => expect(validateDraft({ ...ok, kcalManual: 1200 })).toContain('kcal'));
  it('категория по преобладающему макронутриенту', () => {
    expect(guessCategory(20, 5, 0)).toBe('protein');
    expect(guessCategory(2, 30, 5)).toBe('fat');
    expect(guessCategory(1, 0.5, 60)).toBe('carb');
  });
  it('ручные калории перекрывают расчётные', () => expect(toFood({ ...ok, kcalManual: 90 }).kcal).toBe(90));
  it('по умолчанию калории считаются', () => expect(toFood(ok).kcal).toBe(70));
  it('свой продукт жёлтый, не бесплатный', () => expect(toFood(ok).light).toBe('yellow'));
  it('штучный получает pieceG', () => expect(toFood({ ...ok, piece: true, pieceG: 55 })).toMatchObject({ pieceG: 55, pieceUnit: 'шт' }));
});
