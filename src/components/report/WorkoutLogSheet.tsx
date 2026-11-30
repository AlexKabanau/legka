'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import Sheet from '@/components/Sheet';
import { ACTIVITIES, DAILY_TASKS, WARMUPS, WORKOUT_DAILY_CAP_KCAL } from '@/data/workouts';
import { workoutKcal } from '@/lib/medical-engine';
import type { DayLog } from '@/lib/types';

export default function WorkoutLogSheet({
  log, weightKg, onAdd, onRemove, onClose,
}: {
  log: DayLog; weightKg: number;
  onAdd: (w: { name: string; minutes: number; kcal: number }) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}) {
  const [act, setAct] = useState(ACTIVITIES[0].id);
  const [minutes, setMinutes] = useState(30);
  const a = ACTIVITIES.find((x) => x.id === act)!;
  const kcal = Math.round(workoutKcal(a.met, weightKg, minutes));
  const done = [...DAILY_TASKS, ...WARMUPS].filter((w) => log.workoutsDone.includes(w.id));

  return (
    <Sheet title="Тренировка" subtitle={`${log.workoutKcal} из ${WORKOUT_DAILY_CAP_KCAL} ккал`} onClose={onClose}>
      <div className="rounded-2xl bg-white p-4">
        <div className="mb-2 text-sm font-semibold text-gray-600">Выполнено из «Спорта»</div>
        {done.length === 0 ? <div className="text-sm text-gray-400">Пока ничего. <Link href="/sport" className="text-brand">Открыть «Спорт»</Link></div> :
          done.map((w) => <div key={w.id} className="flex justify-between py-1 text-sm"><span>{w.title}</span><span className="text-gray-400">{w.kcal} ккал</span></div>)}
      </div>

      <div className="mt-3 rounded-2xl bg-white p-4">
        <div className="mb-2 text-sm font-semibold text-gray-600">Мои тренировки</div>
        {log.customWorkouts.map((c) => (
          <div key={c.id} className="flex items-center justify-between py-1 text-sm">
            <span>{c.name} · {c.minutes} мин</span>
            <span className="flex items-center gap-2 text-gray-400">{c.kcal} ккал
              <button onClick={() => onRemove(c.id)} aria-label="Удалить"><Trash2 size={16} /></button></span>
          </div>
        ))}
        <select value={act} onChange={(e) => setAct(e.target.value)} className="mt-2 w-full rounded-2xl bg-gray-50 px-3 py-3 outline-none">
          {ACTIVITIES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <div className="mt-2 flex items-center gap-3">
          <input type="range" min={5} max={180} step={5} value={minutes} onChange={(e) => setMinutes(+e.target.value)} className="flex-1 accent-[#2B8CBE]" />
          <span className="w-20 text-right text-sm">{minutes} мин</span>
        </div>
        <button onClick={() => onAdd({ name: a.name, minutes, kcal })}
          className="mt-2 w-full rounded-full bg-sky-50 py-3 text-brand">+ Добавить · {kcal} ккал</button>
        <p className="mt-1 text-xs text-gray-400">Расчёт по MET: MET × вес × часы (MET = {a.met}).</p>
      </div>
      <button onClick={onClose} className="mt-5 w-full rounded-full bg-brand py-4 text-lg font-semibold text-white">Закрыть</button>
    </Sheet>
  );
}
