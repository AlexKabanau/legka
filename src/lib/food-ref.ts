import { FOOD_REF, type FoodRefGroup } from '@/data/food-reference';

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

/** Группы, у которых в названии, составе или примечаниях есть запрос. */
export function searchFoodRef(q: string, list: FoodRefGroup[] = FOOD_REF): FoodRefGroup[] {
  const needle = norm(q.trim());
  if (!needle) return list;
  return list.filter((g) => norm([g.name, ...g.items, ...g.notes].join(' ')).includes(needle));
}
