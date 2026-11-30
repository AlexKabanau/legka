import { describe, it, expect } from 'vitest';
import { amountText, nearestVariant, parseKey, scaleFactor, searchText, type Recipe } from './recipes';
import { gramsOf, isComposite, mapVariant, matchGroup } from './match';

describe('выбор варианта и масштаб', () => {
  const keys = ['cutting:1200', 'cutting:1400', 'cutting:1600', 'cutting:1800', 'keto:1400'];
  it('ближайший калораж', () => {
    expect(nearestVariant(keys, 1900)).toBe('cutting:1800');
    expect(nearestVariant(keys, 1500, 'cutting')).toBe('cutting:1400');
    expect(nearestVariant(keys, 1500)).toBe('cutting:1400');
    expect(nearestVariant(keys, 1300, 'keto')).toBe('keto:1400');
  });
  it('при равном расстоянии — меньший', () => {
    expect(nearestVariant(['a:1400', 'a:1600'], 1500)).toBe('a:1400');
  });
  it('для сборника остаётся base', () => expect(nearestVariant(['base'], 1900)).toBe('base'));
  it('разбор ключа', () => {
    expect(parseKey('keto:1800')).toEqual({ type: 'keto', kcal: 1800 });
    expect(parseKey('base')).toBeNull();
  });
  it('множитель: ±3% = 1', () => {
    expect(scaleFactor(1900, 1900)).toBe(1);
    expect(scaleFactor(1850, 1800)).toBe(1);
    expect(scaleFactor(1900, 1500)).toBeCloseTo(1.2667, 3);
  });
});

describe('текст количества', () => {
  it('граммы масштабируются', () => expect(amountText({ n: 'x', g: 100 }, 1.5)).toBe('150 г'));
  it('штуки округляются до 0,5', () => {
    expect(amountText({ n: 'яйцо', a: 2, u: 'шт' }, 1.3)).toBe('2,5 шт');
    expect(amountText({ n: 'яйцо', a: 1, u: 'шт' }, 0.5)).toBe('0,5 шт');
  });
  it('диапазон', () => expect(amountText({ n: 'x', a: 1, m: 2, u: 'шт' }, 1)).toBe('1–2 шт'));
  it('без количества — примечание', () => {
    expect(amountText({ n: 'соль', t: 'по вкусу' }, 1)).toBe('по вкусу');
    expect(amountText({ n: 'соль' }, 1)).toBe('');
  });
});

describe('сопоставление с справочником', () => {
  it.each([
    ['Куриное филе', 'meat'],
    ['Филе трески', 'white-fish'],
    ['Горбуша', 'white-fish'],
    ['Лосось', 'fatty-fish'],
    ['Яйцо', 'eggs'],
    ['Творог', 'cottage-2'],
    ['Сыр тофу', 'tofu'],
    ['Сыр', 'cheese'],
    ['Сливочное масло', 'butter'],
    ['Растительное масло', 'veg-oil'],
    ['Масло', 'veg-oil'],
    ['Гречка', 'grains'],
    ['Овсянка', 'grains'],
    ['Макароны', 'pasta'],
    ['Банан', 'banana'],
    ['Яблоко', 'fruit'],
    ['Хлебцы', 'crispbread'],
    ['Картофель', 'potato'],
    ['Экспонента', 'exponenta'],
  ])('%s → %s', (name, id) => expect(matchGroup(name)).toBe(id));

  it('не путает похожее', () => {
    expect(matchGroup('Томатная паста')).toBeNull();
    expect(matchGroup('Печень трески')).toBeNull();
    expect(matchGroup('Соль, перец')).toBeNull();
    expect(matchGroup('Лимонный сок')).toBeNull();
    expect(matchGroup('Чеснок')).toBeNull();
  });

  it('штуки яиц → граммы (1 шт = 55 г)', () => {
    expect(gramsOf({ n: 'Яйцо', a: 2, u: 'шт' }, 'eggs')).toBe(110);
    expect(gramsOf({ n: 'Соль', a: 2, u: 'шт' }, 'veg-oil')).toBeNull();
  });

  it('вариант: склеивает одинаковые группы и считает ккал по справочнику', () => {
    const r = mapVariant(
      {
        i: {
          p: [{ n: 'Творог', g: 265 }, { n: 'Яйцо', a: 1, u: 'шт' }],
          f: [{ n: 'Масло', g: 20 }],
          c: [{ n: 'Овсянка', g: 30 }, { n: 'Ягоды', g: 40 }, { n: 'Яблоко', g: 60 }],
          o: [{ n: 'Сахарозаменитель' }, { n: 'Соль' }],
        },
      },
      1,
    );
    const by = Object.fromEntries(r.items.map((x) => [x.groupId, x.grams]));
    expect(by).toEqual({ 'cottage-2': 265, eggs: 55, 'veg-oil': 20, grains: 30, fruit: 100 });
    expect(r.skipped).toEqual([]);
    // 265·0.94 + 55·1.57 + 20·8.99 + 30·3.40 + 100·0.47
    expect(r.kcal).toBe(Math.round(265 * 0.94 + 55 * 1.57 + 20 * 8.99 + 30 * 3.4 + 100 * 0.47));
  });

  it('масштаб применяется к граммам', () => {
    const r = mapVariant({ i: { p: [{ n: 'Курица', g: 200 }], f: [], c: [], o: [] } }, 1.5);
    expect(r.items).toEqual([{ groupId: 'meat', grams: 300 }]);
  });

  it('значимое без группы попадает в skipped, мелочь молча', () => {
    const r = mapVariant({ i: { p: [], f: [], c: [{ n: 'Гранатовый сок', g: 200 }], o: [{ n: 'Соль' }] } }, 1);
    expect(r.items).toEqual([]);
    expect(r.skipped).toEqual(['Гранатовый сок']);
  });
});

describe('поиск', () => {
  const r = {
    id: 'a', title: 'Омлет', cat: 'breakfast', src: 'plan',
    variants: { 'cutting:1600': { i: { p: [{ n: 'Тофу' }], f: [], c: [], o: [{ n: 'Шпинат' }] } } },
  } as unknown as Recipe;
  it('ищет по названию и ингредиенту', () => {
    expect(searchText(r)).toContain('омлет');
    expect(searchText(r)).toContain('тофу');
    expect(searchText(r)).toContain('шпинат');
  });
});

describe('овощи в справочнике', () => {
  it.each([
    ['Шампиньоны', 'veg-mushrooms'],
    ['Огурец', 'veg-cucumber'],
    ['Помидоры черри', 'veg-tomato'],
    ['Помидор', 'veg-tomato'],
    ['Болгарский перец', 'veg-pepper'],
    ['Фасоль стручковая', 'veg-greenbeans'],
    ['Кабачок', 'veg-zucchini'],
    ['Шпинат', 'veg-spinach'],
    ['Брокколи', 'veg-broccoli'],
    ['Капуста белокочанная', 'veg-cabbage'],
    ['Листья салата', 'veg-greens'],
  ])('%s → %s', (name, id) => expect(matchGroup(name)).toBe(id));
  it('цветная и брюссельская капуста не подменяются белокочанной', () => {
    expect(matchGroup('Цветная капуста')).toBeNull();
    expect(matchGroup('Брюссельская капуста')).toBeNull();
    expect(matchGroup('Зелёный лук')).toBe('veg-onion');
  });
  it('«лён» и «чиа» ловятся как слова, но не внутри «зелёный»', () => {
    expect(matchGroup('Семена льна')).toBe('nuts');
    expect(matchGroup('Лён')).toBe('nuts');
    expect(matchGroup('Семена чиа')).toBe('nuts');
    expect(matchGroup('Зелёная фасоль')).not.toBe('nuts');
  });
  it('томатная паста по-прежнему не помидор', () => expect(matchGroup('Томатная паста')).toBeNull());
  it('с граммовкой овощи теперь попадают в дневник', () => {
    const r = mapVariant({ i: { p: [], f: [], c: [], o: [{ n: 'Огурец', g: 150 }, { n: 'Помидор', g: 100 }] } }, 1);
    expect(r.items.map((x) => x.groupId).sort()).toEqual(['veg-cucumber', 'veg-tomato']);
    expect(r.skipped).toEqual([]);
  });
});

describe('продукты из USDA в сопоставлении', () => {
  it.each([
    ['Майонез', 'mayo'],
    ['Кефир', 'kefir'],
    ['Ряженка', 'kefir'],
    ['Оливки', 'olives-green'],
    ['Маслины', 'olives-black'],
    ['Горький шоколад', 'dark-chocolate'],
    ['Шоколад без добавок (лучше темный)', 'dark-chocolate'],
    ['Мед', 'honey'],
    ['Мёд', 'honey'],
    ['Мед жидкий', 'honey'],
    ['Овощной сок', 'veg-juice'],
    ['Мука', 'flour'],
    ['Хлеб', 'bread'],
    ['Тостовый хлеб', 'bread'],
    ['Лаваш тонкий', 'bread'],
    ['Баклажан', 'veg-eggplant'],
    ['Баклажаны', 'veg-eggplant'],
    ['Морковь', 'veg-carrot'],
    ['Свекла вареная', 'veg-beet'],
    ['Редис', 'veg-radish'],
    ['Тыква', 'veg-pumpkin'],
    ['Лук', 'veg-onion'],
    ['Лук репчатый', 'veg-onion'],
    ['Красный лук', 'veg-onion'],
    ['Сметана 20%', 'sour-cream-20'],
    ['Сметана', 'sour-cream'],
    ['Хлебцы', 'crispbread'],
  ])('%s → %s', (name, id) => expect(matchGroup(name)).toBe(id));

  it('не подменяет похожее другим продуктом', () => {
    expect(matchGroup('Соевая мука')).toBeNull();
    expect(matchGroup('Овсяная мука')).toBeNull();
    expect(matchGroup('Рисовая мука')).toBeNull();
    expect(matchGroup('Лук-порей')).toBeNull();
    expect(matchGroup('Печень трески')).toBeNull();
    expect(matchGroup('Шоколад')).toBeNull();
    expect(matchGroup('Соевое мясо')).toBeNull();
  });

  it('составная запись не приписывается одному продукту', () => {
    expect(isComposite('лук, морковь, специи')).toBe(true);
    expect(isComposite('лук репчатый и зеленый')).toBe(true);
    expect(isComposite('помидоры черри')).toBe(false);
    expect(matchGroup('кабачок, морковь')).toBeNull();
    expect(matchGroup('лук, морковь, специи, лавровый лист, зеленые овощи')).toBeNull();
    expect(matchGroup('чеснок, лук')).toBeNull();
  });

  it('значения совпадают с архивом USDA (локальная выгрузка SR Legacy)', async () => {
    const subset = (await import('@/data/usda-subset.json')).default as { id: number; kcal: number; p: number; f: number; c: number; fiber: number }[];
    const { FOOD_GROUPS } = await import('@/data/food-groups');
    let checked = 0;
    for (const g of FOOD_GROUPS) {
      const m = g.source?.match(/^USDA (\d+)/);
      if (!m) continue;
      const u = subset.find((x) => x.id === +m[1]);
      if (!u) continue; // овощи первой партии проверены отдельно, разово
      checked++;
      expect([g.id, g.kcal, g.p, g.f, g.c]).toEqual([g.id, u.kcal, u.p, u.f, u.c]);
    }
    expect(checked).toBeGreaterThanOrEqual(16);
  });
});
