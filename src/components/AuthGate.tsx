'use client';
import { useEffect, useRef, useState } from 'react';
import { AUTH_KEY, GATE_HASH, checkKey, isRemembered, lockoutSeconds } from '@/lib/auth';

type State = 'checking' | 'locked' | 'open';

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>('checking');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [fails, setFails] = useState(0);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let ok = false;
    try { ok = isRemembered(localStorage.getItem(AUTH_KEY)); } catch { /* приватный режим: просто спросим пароль */ }
    setState(ok ? 'open' : 'locked');
    // блокировка из профиля: другие вкладки тоже закрываем
    const onStorage = (e: StorageEvent) => { if (e.key === AUTH_KEY && !isRemembered(e.newValue)) setState('locked'); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => { if (state === 'locked') input.current?.focus(); }, [state]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || wait > 0) return;
    setBusy(true);
    setError('');
    const ok = await checkKey(value.trim());
    setBusy(false);
    if (ok) {
      try { localStorage.setItem(AUTH_KEY, GATE_HASH); } catch { /* вход останется до закрытия вкладки */ }
      setValue('');
      setFails(0);
      setState('open');
    } else {
      const n = fails + 1;
      setFails(n);
      setWait(lockoutSeconds(n));
      setError('Неверный ключ');
      setValue('');
      input.current?.focus();
    }
  };

  if (state === 'open') return <>{children}</>;
  if (state === 'checking') return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-b from-[#F0F4F8] to-[#E6EEF6] p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm">
        <h1 className="font-display text-3xl">Лёгка</h1>
        <p className="mt-1 text-sm text-gray-500">Семейное приложение. Введите ключ.</p>
        <input
          ref={input} type="password" inputMode="numeric" autoComplete="current-password"
          value={value} onChange={(e) => setValue(e.target.value)} placeholder="Ключ" aria-label="Ключ"
          className="mt-5 w-full rounded-2xl border border-gray-200 px-4 py-3 text-lg outline-none focus:border-brand"
        />
        <div className="mt-2 min-h-[20px] text-sm text-red-500" role="alert">
          {wait > 0 ? `Слишком много попыток. Подождите ${wait} с.` : error}
        </div>
        <button type="submit" disabled={busy || wait > 0 || !value.trim()}
          className="mt-2 w-full rounded-full bg-brand py-3 text-lg font-semibold text-white disabled:opacity-40">
          {busy ? 'Проверяю…' : 'Войти'}
        </button>
      </form>
    </div>
  );
}
