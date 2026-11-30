import { ARTICLES, type Article, type Block } from '@/data/articles';

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

export function blockText(b: Block): string {
  return b.t === 'ul' ? b.items.join(' ') : b.text;
}

/** Статьи, в названии, описании или тексте которых есть запрос. Пустой запрос — все. */
export function searchArticles(q: string, list: Article[] = ARTICLES): Article[] {
  const needle = norm(q.trim());
  if (!needle) return list;
  return list.filter((a) => norm([a.title, a.summary, ...a.blocks.map(blockText)].join(' ')).includes(needle));
}

export const toggleInList = (list: string[], id: string): string[] =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
