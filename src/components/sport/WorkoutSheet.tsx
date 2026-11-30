'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw } from 'lucide-react';
import Sheet from '@/components/Sheet';
import type { Workout } from '@/data/workouts';

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function WorkoutSheet({
  w, done, onToggle, onClose,
}: { w: Workout; done: boolean; onToggle: () => void; onClose: () => void }) {
  const total = w.minutes * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    timer.current = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [running]);
  useEffect(() => { if (left === 0) setRunning(false); }, [left]);

  const frac = total ? 1 - left / total : 0;
  return (
    <Sheet title={w.title} subtitle={`${w.tag} · ${w.minutes} мин · ${w.kcal} ккал`} onClose={onClose}>
      <div className="flex flex-col items-center">
        <div className="relative h-44 w-44">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
            <circle cx="50" cy="50" r="44" fill="none" stroke="#E5EDF5" strokeWidth="8" />
            <circle cx="50" cy="50" r="44" fill="none" stroke="#10B981" strokeWidth="8" strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 44 * frac} ${2 * Math.PI * 44}`} />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center font-display text-4xl">{mmss(left)}</div>
        </div>
        <div className="mt-3 flex gap-3">
          <button onClick={() => setRunning(!running)} disabled={left === 0}
            className="flex items-center gap-2 rounded-full bg-brand px-6 py-3 font-semibold text-white disabled:opacity-40">
            {running ? <><Pause size={18} /> Пауза</> : <><Play size={18} /> {left === total ? 'Старт' : 'Продолжить'}</>}
          </button>
          <button onClick={() => { setRunning(false); setLeft(total); }} aria-label="Сначала" className="rounded-full bg-white p-3"><RotateCcw size={18} /></button>
        </div>
      </div>

      {/* Видео и описание техники: данных пока нет — не подставляем чужие ролики и не выдумываем текст */}
      {w.videoId ? (
        <div className="mt-4 aspect-video overflow-hidden rounded-2xl">
          <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${w.videoId}`} title={w.title} allowFullScreen />
        </div>
      ) : (
        <div className="mt-4 rounded-2xl bg-white p-4 text-sm text-gray-500">
          Видео и описание техники для этого упражнения пока не добавлены.
        </div>
      )}
      {w.description && <p className="mt-3 text-gray-600">{w.description}</p>}

      <button onClick={onToggle}
        className={`mt-5 flex w-full items-center justify-center gap-2 rounded-full py-4 text-lg font-semibold ${done ? 'border-2 border-emerald-500 bg-white text-emerald-600' : 'bg-emerald-500 text-white'}`}>
        <Check size={20} /> {done ? 'Выполнено — отменить' : 'Выполнено'}
      </button>
    </Sheet>
  );
}
