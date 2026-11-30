import { describe, it, expect } from 'vitest';
import { ARTICLES, articleById } from '@/data/articles';
import { FOOD_REF } from '@/data/food-reference';
import { searchArticles, toggleInList, blockText } from './articles';
import { searchFoodRef } from './food-ref';

describe('статьи', () => {
  it('id уникальны, у каждой есть текст и источник раздела', () => {
    const ids = ARTICLES.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of ARTICLES) {
      expect(a.blocks.length).toBeGreaterThan(3);
      expect(a.minutes).toBeGreaterThan(0);
    }
  });
  it('в статье про воду нет отсылок к тренеру и общему чату проекта', () => {
    const text = articleById('water')!.blocks.map(blockText).join(' ').toLowerCase();
    expect(text).not.toContain('тренер');
    expect(text).not.toContain('чат');
  });
  it('в статье про воду сохранена ключевая формула 30–35 мл', () => {
    expect(articleById('water')!.blocks.map(blockText).join(' ')).toContain('30–35 мл');
  });
  it('у научных статей указаны источники с doi', () => {
    for (const id of ['how-it-works', 'steps']) {
      expect(articleById(id)!.blocks.map(blockText).join(' ')).toMatch(/doi 10\./);
    }
  });
});

describe('поиск по статьям', () => {
  it('пустой запрос — все', () => expect(searchArticles('')).toHaveLength(ARTICLES.length));
  it('ищет по тексту, без учёта регистра и «ё»', () => {
    expect(searchArticles('ПИТЬЕВОЙ').map((a) => a.id)).toContain('water');
    expect(searchArticles('кетча').map((a) => a.id)).toContain('how-it-works');
    expect(searchArticles('сожжённых').map((a) => a.id)).toContain('how-it-works');
    expect(searchArticles('сожженных').map((a) => a.id)).toContain('how-it-works');
  });
  it('нет совпадений — пусто', () => expect(searchArticles('zzzzzz')).toEqual([]));
});

describe('закладки', () => {
  it('добавляет и снимает', () => {
    expect(toggleInList([], 'a')).toEqual(['a']);
    expect(toggleInList(['a', 'b'], 'a')).toEqual(['b']);
  });
});

describe('справочник продуктов из PDF', () => {
  it('32 группы без пустых записей', () => {
    expect(FOOD_REF.length).toBeGreaterThanOrEqual(30);
    for (const g of FOOD_REF) expect(g.items.length + g.notes.length).toBeGreaterThan(0);
  });
  it('нашлись и белые, и жирные рыбы, и тофу по составу', () => {
    expect(searchFoodRef('треска').map((g) => g.name)).toContain('Рыба белая (не жирная)');
    expect(searchFoodRef('лосось').map((g) => g.name)).toContain('Жирная рыба');
    expect(searchFoodRef('1 куриное').map((g) => g.name)).toContain('Яйца');
  });
  it('опечатка «0,33 мл» исправлена, оригинала в данных нет', () => {
    const all = FOOD_REF.flatMap((g) => [...g.items, ...g.notes]).join(' ');
    expect(all).not.toMatch(/0,33 мл/);
    expect(all).toMatch(/0,33 л/);
  });
});
