'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UtensilsCrossed, BookOpen, LineChart, Dumbbell, Library } from 'lucide-react';

const TABS = [
  { href: '/plan', label: 'План', Icon: UtensilsCrossed },
  { href: '/recipes', label: 'Рецепты', Icon: BookOpen },
  { href: '/report', label: 'Отчёт', Icon: LineChart },
  { href: '/sport', label: 'Спорт', Icon: Dumbbell },
  { href: '/base', label: 'База', Icon: Library },
];

export default function TabBar() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white pb-safe">
      <ul className="mx-auto flex max-w-md justify-around">
        {TABS.map(({ href, label, Icon }) => {
          const active = path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={`flex flex-col items-center gap-1 px-3 py-2 text-xs ${active ? 'text-brand' : 'text-gray-500'}`}>
                <Icon size={24} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
