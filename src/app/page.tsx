'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** В статическом экспорте серверный redirect недоступен — переходим на клиенте. */
export default function Home() {
  const router = useRouter();
  useEffect(() => { router.replace('/plan'); }, [router]);
  return <p className="py-16 text-center text-gray-400">Загрузка…</p>;
}
