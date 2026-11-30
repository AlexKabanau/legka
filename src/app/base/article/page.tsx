'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { articleById, SECTION_TITLES, type Block } from '@/data/articles';
import { useStore } from '@/lib/store';

function render(b: Block, i: number) {
  switch (b.t) {
    case 'h': return <h2 key={i} className="mt-6 font-display text-xl leading-snug">{b.text}</h2>;
    case 'p': return <p key={i} className="mt-3 leading-relaxed text-gray-600">{b.text}</p>;
    case 'ul': return <ul key={i} className="mt-3 list-disc space-y-1 pl-5 text-gray-600">{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul>;
    case 'note': return <p key={i} className="mt-4 rounded-2xl bg-sky-50 p-4 font-semibold text-gray-700">{b.text}</p>;
  }
}

function Inner() {
  const id = useSearchParams().get('id') ?? '';
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { activeSlug, bookmarks, toggleBookmark } = useStore();
  if (!mounted) return null;

  const a = articleById(id);
  if (!a) {
    return (
      <div>
        <Link href="/base" className="inline-flex items-center gap-1 text-brand"><ArrowLeft size={18} /> База</Link>
        <div className="card mt-4 p-6 text-center text-gray-400">Статья не найдена</div>
      </div>
    );
  }
  const saved = (bookmarks[activeSlug] ?? []).includes(a.id);

  return (
    <div>
      <div className="flex items-center justify-between">
        <Link href="/base" aria-label="Назад" className="rounded-full bg-white p-3"><ArrowLeft size={18} /></Link>
        <button onClick={() => toggleBookmark(activeSlug, a.id)} aria-label="В закладки" aria-pressed={saved}
          className={`rounded-full p-3 ${saved ? 'bg-brand text-white' : 'bg-white'}`}><Bookmark size={18} /></button>
      </div>
      <span className="mt-4 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-600">{SECTION_TITLES[a.section]}</span>
      <h1 className="mt-2 font-display text-3xl leading-tight">{a.title}</h1>
      <div className="mt-1 text-sm text-gray-400">{a.minutes} мин</div>
      <article>{a.blocks.map(render)}</article>
      <p className="mt-8 text-xs text-gray-400">
        «Лёгка» — не медицинская услуга и не заменяет консультацию врача. Планы и показатели носят справочный характер.
      </p>
    </div>
  );
}

export default function ArticlePage() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
