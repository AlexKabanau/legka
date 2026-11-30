'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Search } from 'lucide-react';
import { ARTICLES, SECTION_TITLES, type ArticleSection } from '@/data/articles';
import { searchArticles } from '@/lib/articles';
import { useStore } from '@/lib/store';

function Inner() {
  const params = useSearchParams();
  const s = params.get('s') ?? 'nutrition';
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [q, setQ] = useState('');
  const { activeSlug, bookmarks } = useStore();
  if (!mounted) return null;

  const saved = bookmarks[activeSlug] ?? [];
  const title = s === 'saved' ? 'Закладки' : SECTION_TITLES[s as ArticleSection] ?? 'Раздел';
  const base = s === 'saved' ? ARTICLES.filter((a) => saved.includes(a.id)) : ARTICLES.filter((a) => a.section === s);
  const list = searchArticles(q, base);

  return (
    <div>
      <div className="flex items-center gap-2">
        <Link href="/base" aria-label="Назад" className="rounded-full bg-white p-3"><ArrowLeft size={18} /></Link>
        <div className="flex flex-1 items-center gap-2 rounded-full bg-white px-4">
          <Search size={18} className="text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Поиск в разделе «${title}»`} className="w-full bg-transparent py-3 outline-none" />
        </div>
      </div>
      <div className="mt-4 text-sm font-semibold text-gray-500">Найдено {list.length}</div>
      <div className="mt-2 space-y-3">
        {list.map((a) => (
          <Link key={a.id} href={`/base/article?id=${a.id}`} className="card block p-4">
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-600">{SECTION_TITLES[a.section]}</span>
            <div className="mt-1 font-display text-lg leading-tight">{a.title}</div>
            <div className="text-sm text-gray-500">{a.summary}</div>
            <div className="mt-1 text-xs text-gray-400">{a.minutes} мин</div>
          </Link>
        ))}
        {list.length === 0 && <div className="card p-6 text-center text-gray-400">{s === 'saved' ? 'Закладок пока нет' : 'Ничего не найдено'}</div>}
      </div>
    </div>
  );
}

export default function SectionPage() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
