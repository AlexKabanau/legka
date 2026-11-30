'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, BookOpen, ChefHat, HeartPulse, Search, Utensils, ListChecks } from 'lucide-react';
import { ARTICLES, SECTION_TITLES } from '@/data/articles';
import { FOOD_REF } from '@/data/food-reference';
import { searchArticles } from '@/lib/articles';
import { useStore } from '@/lib/store';

const count = (n: number, one: string, few: string, many: string) => {
  const a = n % 100, b = n % 10;
  return `${n} ${a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many}`;
};

function Tile({ href, icon, title, sub, tone }: { href: string; icon: React.ReactNode; title: string; sub: string; tone: string }) {
  return (
    <Link href={href} className={`block rounded-3xl border p-4 ${tone}`}>
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80">{icon}</div>
      <div className="mt-3 font-display text-xl">{title}</div>
      <div className="text-sm text-gray-500">{sub}</div>
    </Link>
  );
}

export default function BasePage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [q, setQ] = useState('');
  const { activeSlug, bookmarks } = useStore();
  if (!mounted) return null;

  const saved = bookmarks[activeSlug] ?? [];
  const found = q.trim() ? searchArticles(q) : [];
  const nutrition = ARTICLES.filter((a) => a.section === 'nutrition').length;
  const health = ARTICLES.filter((a) => a.section === 'health').length;

  return (
    <div>
      <header className="flex items-start justify-between">
        <div>
          <div className="text-[11px] tracking-widest text-gray-400">БИБЛИОТЕКА ЗНАНИЙ</div>
          <h1 className="font-display text-3xl">База</h1>
        </div>
        {saved.length > 0 && (
          <Link href="/base/section?s=saved" className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-brand">
            <Bookmark size={16} /> {saved.length}
          </Link>
        )}
      </header>

      <div className="mt-3 flex items-center gap-2 rounded-full bg-white px-4">
        <Search size={18} className="text-gray-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по статьям" className="w-full bg-transparent py-3 outline-none" />
      </div>

      {q.trim() ? (
        <div className="mt-4 space-y-3">
          <div className="text-sm text-gray-500">Найдено {found.length}</div>
          {found.map((a) => (
            <Link key={a.id} href={`/base/article?id=${a.id}`} className="card block p-4">
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-600">{SECTION_TITLES[a.section]}</span>
              <div className="mt-1 font-display text-lg leading-tight">{a.title}</div>
              <div className="text-sm text-gray-400">{a.minutes} мин</div>
            </Link>
          ))}
          {found.length === 0 && <div className="card p-6 text-center text-gray-400">Ничего не найдено</div>}
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Tile href="/base/section?s=nutrition" icon={<Utensils className="text-red-500" />} title="Питание" sub={count(nutrition, 'материал', 'материала', 'материалов')} tone="border-red-100 bg-red-50" />
            <Tile href="/recipes" icon={<ChefHat className="text-orange-500" />} title="Рецепты" sub="Планы и сборники" tone="border-orange-100 bg-orange-50" />
            <Tile href="/base/section?s=health" icon={<HeartPulse className="text-teal-600" />} title="Здоровье" sub={count(health, 'материал', 'материала', 'материалов')} tone="border-teal-100 bg-teal-50" />
            <Tile href="/base/foods" icon={<ListChecks className="text-sky-600" />} title="Список продуктов" sub={count(FOOD_REF.length, 'группа', 'группы', 'групп')} tone="border-sky-100 bg-sky-50" />
          </div>

          <h2 className="mt-6 font-display text-lg">Рекомендуем сегодня</h2>
          <div className="mt-2 space-y-3">
            {[ARTICLES.find((a) => a.id === 'how-it-works')!, ARTICLES.find((a) => a.id === 'water')!].map((a) => (
              <Link key={a.id} href={`/base/article?id=${a.id}`} className="card block p-4">
                <div className="flex items-center gap-2 text-gray-400"><BookOpen size={16} /><span className="text-sm">{a.minutes} мин</span></div>
                <div className="mt-1 font-display text-lg leading-tight">{a.title}</div>
                <div className="text-sm text-gray-500">{a.summary}</div>
              </Link>
            ))}
          </div>

          <p className="mt-6 rounded-2xl bg-white p-4 text-sm text-gray-500">
            Статей пока немного. Квизы и интерактив из исходного приложения не перенесены: их содержания у меня нет.
          </p>
        </>
      )}
    </div>
  );
}
