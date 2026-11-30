'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import { FOOD_REF_TITLES, type FoodRefCategory } from '@/data/food-reference';
import { searchFoodRef } from '@/lib/food-ref';

const ORDER: FoodRefCategory[] = ['protein', 'fat', 'carb', 'veggie', 'other'];

export default function FoodsPage() {
  const [q, setQ] = useState('');
  const list = searchFoodRef(q);
  return (
    <div>
      <div className="flex items-center gap-2">
        <Link href="/base" aria-label="Назад" className="rounded-full bg-white p-3"><ArrowLeft size={18} /></Link>
        <div className="flex flex-1 items-center gap-2 rounded-full bg-white px-4">
          <Search size={18} className="text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск продукта: треска, тофу, кефир…" className="w-full bg-transparent py-3 outline-none" />
        </div>
      </div>
      <h1 className="mt-4 font-display text-2xl">Список продуктов</h1>
      <p className="mt-1 text-sm text-gray-500">Что входит в каждую группу и какие есть ограничения. Из справочника «Лёгки».</p>

      {ORDER.map((cat) => {
        const groups = list.filter((g) => g.category === cat);
        if (!groups.length) return null;
        return (
          <section key={cat} className="mt-5">
            <h2 className="font-display text-lg">{FOOD_REF_TITLES[cat]}</h2>
            <div className="mt-2 space-y-3">
              {groups.map((g) => (
                <div key={g.id} className="card p-4">
                  <div className="font-display text-lg leading-tight">{g.name}</div>
                  {g.items.length > 0 && <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-gray-600">{g.items.map((x, i) => <li key={i}>{x}</li>)}</ul>}
                  {g.notes.length > 0 && (
                    <div className="mt-2 space-y-1">{g.notes.map((n, i) => <p key={i} className="rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-800">{n}</p>)}</div>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {list.length === 0 && <div className="card mt-4 p-6 text-center text-gray-400">Ничего не найдено</div>}
    </div>
  );
}
