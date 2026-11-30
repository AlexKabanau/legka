import { groupById } from '@/data/food-groups';
import type { Ing, Variant } from './recipes';

/**
 * Сопоставление ингредиента рецепта с группой справочника «Лёгки».
 * Порядок правил важен: частные случаи раньше общих. Что не опознано, не считается.
 */
const RULES: [RegExp, string][] = [
  [/томатн[а-яё]* паст|паста чили|арахисов[а-яё]* паст/, ''],
  [/печень трески/, ''],
  [/exponenta|экспонент/, 'exponenta'],
  [/тофу/, 'tofu'],
  [/сливочн[а-яё]* масл|масло сливочное|масло ги/, 'butter'],
  [/масл/, 'veg-oil'],
  [/лосос|семг|форел|скумбри|макрел|красн[а-яё]* рыб|сельд|тунец/, 'fatty-fish'],
  [/трес|минта|хек|судак|щук|дорадо|сибас|горбуш|пангасиус|рыб|филе рыб/, 'white-fish'],
  [/кальмар|креветк|мидии|морепродукт|морск[а-яё]* коктейл/, 'seafood'],
  [/печен|сердц|желуд|субпродукт/, 'offal'],
  [/куриц|курин|индейк|утин|утка|говядин|свинин|телятин|мясо|фарш|ветчин|филе/, 'meat'],
  [/яйц/, 'eggs'],
  [/творог/, 'cottage-2'],
  [/йогурт/, 'greek-yogurt'],
  [/сметан/, 'sour-cream'],
  [/сливки/, 'cream'],
  [/авокадо/, 'avocado'],
  [/орех|миндал|арахис|кешью|семечк|семена|семян|кунжут|(?:^|[^а-яё])чиа|(?:^|[^а-яё])лён|льня/, 'nuts'],
  [/сыр|моцарелл|пармезан|сулугуни|брынз|фета|рикотт|халуми/, 'cheese'],
  [/макарон|спагетти|фетучини|тальятелле|лапша|паста/, 'pasta'],
  [/гречк|рис|овсянк|овсян|геркулес|хлопья|булгур|киноа|кускус|перловк|пшен|чечевиц|нут|полба|крупа/, 'grains'],
  [/банан/, 'banana'],
  [/яблок|груш|ягод|клубник|апельсин|мандарин|грейпфрут|киви|малин|черник|смородин|манго|ананас|фрукт/, 'fruit'],
  [/курага|чернослив|изюм|финик|сухофрукт|инжир/, 'dried-fruit'],
  [/кукуруз|горошек|консервированн[а-яё]* фасол/, 'corn-peas'],
  [/хлебц/, 'crispbread'],
  [/картоф|батат/, 'potato'],
  [/шампиньон|гриб/, 'veg-mushrooms'],
  [/стручков[а-яё]* фасол|фасол[а-яё]* стручков/, 'veg-greenbeans'],
  [/огурц|огурец/, 'veg-cucumber'],
  [/помидор|томат|черри/, 'veg-tomato'],
  [/болгарск[а-яё]* перец|перец болгарск|перец сладк/, 'veg-pepper'],
  [/листья салата|салат[а-яё]* лист|рукол|айсберг|романо/, 'veg-greens'],
  // цветная и брюссельская капуста — не белокочанная: значений для них нет, поэтому не подставляем
  [/цветн[а-яё]* капуст|брюссельск/, ''],
  [/капуст/, 'veg-cabbage'],
  [/кабачок|цукини/, 'veg-zucchini'],
  [/шпинат/, 'veg-spinach'],
  [/брокколи/, 'veg-broccoli'],
];

export function matchGroup(name: string): string | null {
  const s = name.toLowerCase();
  for (const [re, id] of RULES) if (re.test(s)) return id || null;
  return null;
}

/** Граммы ингредиента: явные или штуки × масса штуки группы. */
export function gramsOf(x: Ing, groupId: string): number | null {
  if (x.g != null) return x.g;
  const g = groupById(groupId);
  if (x.a != null && x.u === 'шт' && g?.pieceG) return x.a * g.pieceG;
  return null;
}

export interface Mapped {
  groupId: string;
  grams: number;
}

export interface MapResult {
  items: Mapped[];
  /** ингредиенты, которые не удалось учесть */
  skipped: string[];
  /** ккал по справочнику для учтённых позиций (приблизительно) */
  kcal: number;
}

/** Переводит вариант рецепта в записи дневника, склеивая одинаковые группы. */
export function mapVariant(v: Variant, k: number): MapResult {
  const all = [...v.i.p, ...v.i.f, ...v.i.c, ...v.i.o];
  const sums = new Map<string, number>();
  const skipped: string[] = [];
  for (const x of all) {
    const id = matchGroup(x.n);
    const g = id ? gramsOf(x, id) : null;
    if (!id || g == null) {
      // специи, соль, зелень без количества — не шум; пропуск показываем только для значимых групп
      if (x.g != null || (id && x.a != null)) skipped.push(x.n);
      continue;
    }
    sums.set(id, (sums.get(id) ?? 0) + g * k);
  }
  const items = [...sums].map(([groupId, grams]) => ({ groupId, grams: Math.max(5, Math.round(grams / 5) * 5) }));
  const kcal = items.reduce((s, it) => s + ((groupById(it.groupId)?.kcal ?? 0) * it.grams) / 100, 0);
  return { items, skipped, kcal: Math.round(kcal) };
}
