'use client';
import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Sheet from '@/components/Sheet';
import type { Measurement } from '@/lib/types';
import { METRICS, series, deltaFromStart, progressToGoal, lastChange, type MetricId } from '@/lib/dynamics';

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const fmtDate = (d: string) => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]}`;
const num = (n: number) => String(n).replace('.', ',');

export default function DynamicsSheet({
  measurements, startWeightKg, targetWeightKg, onClose,
}: { measurements: Measurement[]; startWeightKg: number; targetWeightKg: number; onClose: () => void }) {
  // показываем только те показатели, по которым есть хотя бы одна точка
  const available = useMemo(() => METRICS.filter((m) => series(measurements, m.id).length > 0), [measurements]);
  const [id, setId] = useState<MetricId>(available[0]?.id ?? 'weight');
  const metric = METRICS.find((m) => m.id === id)!;
  const pts = series(measurements, id);
  const last = pts[pts.length - 1];
  const first = pts[0];
  // для веса точкой отсчёта служит стартовый вес профиля, для остального — первый замер
  const start = id === 'weight' ? startWeightKg : first?.value;
  const delta = last && start != null ? deltaFromStart(start, last.value) : null;
  const change = lastChange(pts);
  const goal = id === 'weight' ? targetWeightKg : null;

  return (
    <Sheet title="Динамика" subtitle="Как менялось за последнее время" onClose={onClose}>
      {available.length === 0 ? (
        <div className="rounded-2xl bg-white p-6 text-center text-gray-500">
          Пока нет замеров. Внесите вес или данные весов Xiaomi — график появится здесь.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {available.map((m) => (
              <button key={m.id} onClick={() => setId(m.id)}
                className={`rounded-full border-2 px-4 py-2 text-sm ${m.id === id ? 'border-brand bg-sky-50 text-brand' : 'border-gray-100 bg-white'}`}>
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-4 text-center">
            <div className="font-display text-5xl">{num(last.value)} <span className="text-2xl">{metric.unit}</span></div>
            {delta !== null && (
              <div className="mt-1 text-xs tracking-widest text-gray-400">
                {delta > 0 ? '+' : delta < 0 ? '−' : ''}{num(Math.abs(delta))} {metric.unit.toUpperCase()} ОТ СТАРТА
                {goal != null && <span className="ml-2 font-semibold text-amber-600">ПРОЙДЕНО {progressToGoal(startWeightKg, last.value, goal)}%</span>}
              </div>
            )}
          </div>

          <div className="mt-3 h-52">
            {pts.length < 2 ? (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">Нужно хотя бы два замера для графика</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={pts.map((p) => ({ ...p, label: fmtDate(p.date) }))} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} />
                  <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v: number) => [`${num(v)} ${metric.unit}`, metric.label]} />
                  {start != null && <ReferenceLine y={start} stroke="#9CA3AF" strokeDasharray="4 4" label={{ value: `старт ${num(start)}`, position: 'insideTopRight', fontSize: 11, fill: '#9CA3AF' }} />}
                  {goal != null && <ReferenceLine y={goal} stroke="#2B8CBE" strokeDasharray="4 4" ifOverflow="extendDomain" label={{ value: `цель ${num(goal)}`, position: 'insideBottomRight', fontSize: 11, fill: '#2B8CBE' }} />}
                  <Area type="monotone" dataKey="value" stroke="#10B981" strokeWidth={3} fill="url(#g)" dot={{ r: 4, fill: '#fff', stroke: '#10B981', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {change !== null && (
            <div className={`mt-2 text-center ${(change < 0) === metric.lowerIsBetter && change !== 0 ? 'text-emerald-500' : 'text-gray-500'}`}>
              {change === 0 ? 'Без изменений с прошлого замера' : `${change < 0 ? 'Минус' : 'Плюс'} ${num(Math.abs(change))} ${metric.unit} с прошлого замера`}
            </div>
          )}
        </>
      )}
      <button onClick={onClose} className="mt-5 w-full rounded-full bg-brand py-4 text-lg font-semibold text-white">Готово</button>
    </Sheet>
  );
}
