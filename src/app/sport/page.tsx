'use client';
import { useEffect, useState } from 'react';
import { Check, Dumbbell } from 'lucide-react';
import { useStore, dayKey, todayStr, EMPTY_LOG } from '@/lib/store';
import { DAILY_TASKS, WARMUPS, PROGRAMS, WORKOUT_DAILY_CAP_KCAL, type Workout } from '@/data/workouts';
import WorkoutSheet from '@/components/sport/WorkoutSheet';

type Tab = 'tasks' | 'warm' | 'programs';
const TABS: [Tab, string][] = [['tasks', 'Задания дня'], ['warm', 'Разминки и зарядки'], ['programs', 'Программы']];

export default function SportPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [tab, setTab] = useState<Tab>('tasks');
  const [open, setOpen] = useState<Workout | null>(null);
  const { profiles, activeSlug, logs, programs, toggleWorkout, toggleProgramDay } = useStore();
  if (!mounted) return null;

  const p = profiles.find((x) => x.slug === activeSlug)!;
  const date = todayStr();
  const log = logs[dayKey(p.slug, date)] ?? EMPTY_LOG;
  const isDone = (id: string) => log.workoutsDone.includes(id);
  const next = DAILY_TASKS.find((x) => !isDone(x.id));

  const Card = ({ w }: { w: Workout }) => (
    <button onClick={() => setOpen(w)} className="card flex w-full items-center gap-4 p-4 text-left">
      <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-white ${w.tag === 'Растяжка' ? 'bg-emerald-500' : w.tag === 'Зарядка' ? 'bg-orange-400' : 'bg-brand'}`}>
        <Dumbbell />
      </div>
      <div className="flex-1">
        <div className="flex gap-2">
          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-600">{w.tag}</span>
          {w.mandatory && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-600">Обязательная</span>}
        </div>
        <div className="mt-1 font-display text-lg leading-tight">{w.title}</div>
        <div className="text-sm text-gray-400">{w.minutes} мин · {w.kcal} ккал</div>
      </div>
      {isDone(w.id) && <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-white"><Check size={20} /></span>}
    </button>
  );

  return (
    <div>
      <header className="flex items-start justify-between">
        <div>
          <div className="text-[11px] tracking-widest text-gray-400">ЗАДАНИЯ ДНЯ · ЗАРЯДКИ</div>
          <h1 className="font-display text-2xl">Тренировки</h1>
        </div>
        <div className="rounded-2xl bg-white px-3 py-2 text-right text-xs text-gray-500">
          сегодня<br /><b className="text-base text-gray-800">{log.workoutKcal}</b> / {WORKOUT_DAILY_CAP_KCAL} ккал
        </div>
      </header>

      <div className="mt-3 flex gap-2 overflow-x-auto">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`shrink-0 rounded-full px-4 py-3 font-display ${tab === id ? 'bg-brand text-white' : 'bg-white'}`}>{label}</button>
        ))}
      </div>

      {tab === 'tasks' && (
        <div className="mt-4 space-y-3">
          {next && (
            <div className="rounded-3xl border-2 border-emerald-200 bg-emerald-50 p-3">
              <div className="mb-2 px-1 font-display text-emerald-600">Следующее</div>
              <Card w={next} />
            </div>
          )}
          {!next && <div className="card p-4 text-center text-emerald-600">Все задания дня выполнены 🎉</div>}
          {DAILY_TASKS.map((w) => <Card key={w.id} w={w} />)}
        </div>
      )}

      {tab === 'warm' && <div className="mt-4 space-y-3">{WARMUPS.map((w) => <Card key={w.id} w={w} />)}</div>}

      {tab === 'programs' && (
        <div className="mt-4 space-y-3">
          {PROGRAMS.map((pr) => {
            const doneDays = programs[`${p.slug}|${pr.id}`] ?? [];
            return (
              <div key={pr.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <div className="font-display text-lg">{pr.title}</div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-600">{doneDays.length} из {pr.days}</span>
                </div>
                <div className="mt-3 grid grid-cols-7 gap-1.5">
                  {Array.from({ length: pr.days }, (_, i) => i + 1).map((d) => (
                    <button key={d} onClick={() => toggleProgramDay(p.slug, pr.id, d)}
                      className={`aspect-square rounded-xl text-sm ${doneDays.includes(d) ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-500'}`}>{d}</button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-gray-400">Отметьте день, когда выполнили занятие. Содержание занятий пока не добавлено.</p>
              </div>
            );
          })}
        </div>
      )}

      {open && (
        <WorkoutSheet w={open} done={isDone(open.id)} onToggle={() => toggleWorkout(p.slug, date, open.id)} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
