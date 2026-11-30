'use client';
import { useEffect, useState } from 'react';
import WorkoutLogSheet from '@/components/report/WorkoutLogSheet';
import { Dumbbell, ChevronRight, Droplet, Footprints, Leaf, Moon, PiggyBank, Scale, Utensils, Info } from 'lucide-react';
import { summarize } from '@/lib/day';
import PiggySheet from '@/components/PiggySheet';
import CloseDaySheet from '@/components/report/CloseDaySheet';
import Link from 'next/link';
import { useStore, dayKey, todayStr, EMPTY_LOG } from '@/lib/store';
import { groupById } from '@/data/food-groups';
import * as eng from '@/lib/medical-engine';
import { deriveFor } from '@/lib/derive';
import { stepKcal } from '@/lib/steps';
import DeficitSheet from '@/components/report/DeficitSheet';
import WaterSheet from '@/components/report/WaterSheet';
import SleepSheet from '@/components/report/SleepSheet';
import ScoreSheet from '@/components/report/ScoreSheet';
import StepsSheet from '@/components/report/StepsSheet';
import WeightSheet from '@/components/report/WeightSheet';
import DynamicsSheet from '@/components/report/DynamicsSheet';
import NoteSheet from '@/components/report/NoteSheet';

type SheetId = null | 'deficit' | 'water' | 'sleep' | 'motivation' | 'energy' | 'steps' | 'weight' | 'note' | 'dynamics' | 'piggy' | 'close' | 'workout';

const MONTHS = ['ЯНВАРЬ', 'ФЕВРАЛЬ', 'МАРТ', 'АПРЕЛЬ', 'МАЙ', 'ИЮНЬ', 'ИЮЛЬ', 'АВГУСТ', 'СЕНТЯБРЬ', 'ОКТЯБРЬ', 'НОЯБРЬ', 'ДЕКАБРЬ'];
const WEEKDAYS = ['ВОСКРЕСЕНЬЕ', 'ПОНЕДЕЛЬНИК', 'ВТОРНИК', 'СРЕДА', 'ЧЕТВЕРГ', 'ПЯТНИЦА', 'СУББОТА'];

function Badge({ children, tone = 'gray' }: { children: React.ReactNode; tone?: 'gray' | 'green' | 'blue' }) {
  const c = { gray: 'bg-gray-100 text-gray-500', green: 'bg-emerald-100 text-emerald-600', blue: 'bg-sky-100 text-sky-600' }[tone];
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${c}`}>{children}</span>;
}

function Row({
  icon, label, value, sub, badge, progress, color = '#10B981', onClick,
}: {
  icon: React.ReactNode; label: string; value: React.ReactNode; sub?: React.ReactNode;
  badge?: React.ReactNode; progress?: number; color?: string; onClick?: () => void;
}) {
  return (
    <button onClick={onClick} className="card block w-full p-4 text-left">
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-gray-500">{icon}</div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <span className="text-xs tracking-widest text-gray-400">{label}</span>
            {badge}
          </div>
          <div className="font-display text-3xl leading-tight">{value}{sub && <span className="ml-1 text-base text-gray-400">{sub}</span>}</div>
        </div>
        <ChevronRight className="text-gray-300" />
      </div>
      {progress !== undefined && (
        <div className="mt-3 h-2 rounded-full bg-gray-100">
          <div className="h-2 rounded-full" style={{ width: `${Math.min(100, progress)}%`, background: color }} />
        </div>
      )}
    </button>
  );
}

export default function ReportPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [sheet, setSheet] = useState<SheetId>(null);
  const store = useStore();
  const { profiles, activeSlug, entries, logs, measurements, patchLog, saveWeight, closeDay, reopenDay, addCustomWorkout, removeCustomWorkout, reviewSteps } = store;
  const reviewKey = `${activeSlug}|${todayStr()}`;
  useEffect(() => { reviewSteps(activeSlug, todayStr()); }, [reviewKey, reviewSteps, activeSlug]);
  if (!mounted) return null;

  const p0 = profiles.find((x) => x.slug === activeSlug)!;
  const date = todayStr();
  const dv = deriveFor(p0, { measurements, logs }, date);
  const p = { ...p0, targetKcal: dv.targetKcal, stepsGoal: dv.goal.base };
  const log = logs[dayKey(p.slug, date)] ?? EMPTY_LOG;
  const list = entries[dayKey(p.slug, date)] ?? [];
  const patch = (x: Partial<typeof EMPTY_LOG>) => patchLog(p.slug, date, x);

  const eaten = list.reduce((s, e) => s + ((groupById(e.groupId)?.kcal ?? 0) * e.grams) / 100, 0);
  const fiber = list.reduce((s, e) => s + ((groupById(e.groupId)?.fiber ?? 0) * e.grams) / 100, 0);
  const weight = log.weightKg ?? p.weightKg;

  // обмен и быт — из анкеты (Кетч-Макардл при наличии % жира с весов, иначе Миффлин)
  const base = dv.base;
  const stepsPart = stepKcal(log.steps, weight, dv.heightCm, p.gender);
  const workoutPart = log.workoutKcal;
  const tdee = base + stepsPart + workoutPart;
  const deficit = eng.realDeficit(tdee, eaten);

  // копилка и оценка дня
  const sum = summarize({ p: { ...p, startDate: p.startDate ?? date }, entries, logs, date, moveKcal: stepsPart + workoutPart });
  const macro = eng.macroTargets(p.targetWeightKg, p.targetKcal);
  const sleepForScore = log.sleepSet ? eng.sleepMinutes(log.bed, log.wake) : null;
  const scored = eng.dayScore({
    deficit, proteinG: sum.totals.p, proteinMin: macro.protein.min, proteinTarget: macro.protein.target,
    waterMl: log.waterMl, waterGoal: p.waterGoalMl, steps: log.steps, stepsGoal: p.stepsGoal,
    sleepMin: sleepForScore, short: sum.points.short,
  });
  const shownScore = log.closed && log.score != null ? log.score : scored.score;
  const inProgress = eng.isDayInProgress(eaten, p.targetKcal, log.closed);
  const left = Math.max(0, p.targetKcal - eaten);
  const ringFrac = Math.min(1, eaten / p.targetKcal);

  const sleepMin = log.sleepSet ? eng.sleepMinutes(log.bed, log.wake) : null;
  const sleepSt = sleepMin ? eng.sleepStatus(sleepMin) : null;
  const started = !!p.startDate;
  const dayNo = started ? eng.dayNumber(p.startDate as string, date) : 0;
  const d = new Date();
  const stepsLeft = Math.max(0, p.stepsGoal - log.steps);
  const deficitColor = deficit < 0 ? 'text-red-500' : 'text-emerald-500';

  const R = 120;
  const C = 2 * Math.PI * R;

  return (
    <div>
      <header className="flex items-start justify-between">
        <div>
          <div className="text-[11px] tracking-widest text-gray-400">{MONTHS[d.getMonth()]}, {WEEKDAYS[d.getDay()]}</div>
          <h1 className="font-display text-3xl">{started ? <>ДЕНЬ <span className="text-brand">{dayNo}</span></> : <span className="text-gray-400">Путь не начат</span>}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setSheet('piggy')} className="relative flex items-center gap-1 rounded-full bg-white px-4 py-2 text-brand">
            <PiggyBank size={20} /> <b>{p.piggyPoints}</b>
            {sum.cheatOn && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-orange-400" />}
          </button>
          <div className="rounded-full bg-white px-4 py-2 text-sm">{p.name}</div>
        </div>
      </header>

      {!p.completed && (
        <Link href="/profile" className="mt-3 block rounded-2xl bg-amber-50 p-3 text-sm text-amber-700">
          Анкета не заполнена: цифры приблизительные, а отсчёт пути ещё не начат. Заполнить →
        </Link>
      )}

      <div className="relative mx-auto mt-4 h-72 w-72">
        <svg viewBox="0 0 280 280" className="h-full w-full">
          <circle cx="140" cy="140" r={R} fill="none" stroke="#E5EDF5" strokeWidth="20" />
          <circle cx="140" cy="140" r={R} fill="none" stroke="#2B8CBE" strokeWidth="20" strokeLinecap="round"
            strokeDasharray={`${C * (1 - ringFrac)} ${C}`} transform="rotate(-90 140 140)" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-xs tracking-widest text-gray-400">ОСТАЛОСЬ</div>
          <div className="font-display text-6xl">{Math.round(left).toLocaleString('ru')}</div>
          <div className="text-gray-400">ккал из {p.targetKcal.toLocaleString('ru')}</div>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-4">
        <button onClick={() => setSheet('deficit')} className="text-left">
          <div className="flex items-center gap-1 text-xs tracking-widest text-gray-400">ДЕФИЦИТ <Info size={13} /></div>
          <div className={`font-display text-3xl ${deficitColor}`}>{Math.round(deficit).toLocaleString('ru')}<span className="text-sm text-gray-400"> ккал</span></div>
          {deficit > 0 && <div className="text-xs text-gray-400">≈ −{Math.round(eng.fatBurnedGrams(deficit))} г жира</div>}
          {inProgress
            ? <span className="mt-1 inline-block rounded-full bg-gray-400 px-3 py-1 text-xs font-semibold text-white">ДЕНЬ ИДЁТ</span>
            : <span className="mt-1 inline-block text-xs font-semibold text-gray-500">{eng.deficitZone(deficit)}</span>}
        </button>
        <div>
          <div className="text-xs tracking-widest text-gray-400">НУЖНО ШАГОВ</div>
          <div className="font-display text-3xl text-emerald-500">{stepsLeft.toLocaleString('ru')}</div>
          <div className="mt-2 h-2 rounded-full bg-gray-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${Math.min(100, eng.percent(log.steps, p.stepsGoal))}%` }} /></div>
        </div>
      </div>

      <h2 className="mt-6 font-display text-lg">Показатели</h2>
      <div className="mt-2 space-y-3">
        <Row icon={<Scale size={26} />} label="ВЕС СЕГОДНЯ" value={weight.toFixed(1).replace('.', ',')} sub="кг"
          badge={log.weightKg ? <Badge tone="green">внесён</Badge> : <Badge tone="blue">внести</Badge>}
          onClick={() => setSheet('weight')} />
        <Row icon={<Moon size={26} />} label="СОН"
          value={sleepMin ? eng.formatDuration(sleepMin) : 'Не внесён'}
          sub={sleepMin ? `${log.bed} → ${log.wake}` : undefined}
          badge={sleepSt === 'norm' ? <Badge tone="green">норма ✓</Badge> : sleepSt ? <Badge>{sleepSt === 'short' ? 'мало' : 'много'}</Badge> : <Badge tone="blue">внести</Badge>}
          progress={sleepMin ? (sleepMin / 540) * 100 : 0} color={sleepSt === 'short' ? '#F59E0B' : '#10B981'}
          onClick={() => setSheet('sleep')} />
        <div className="grid grid-cols-2 gap-3">
          {(['motivation', 'energy'] as const).map((k) => {
            const v = log[k];
            const good = v !== null && v > 3;
            return (
              <button key={k} onClick={() => setSheet(k)} className="card p-4 text-left">
                <div className="text-center text-xs tracking-widest text-gray-400">{k === 'motivation' ? 'МОТИВАЦИЯ' : 'ЭНЕРГИЯ'}</div>
                <div className="text-center font-display text-4xl">{v ?? '—'}<span className="text-base text-gray-400">/10</span></div>
                <div className="mt-2 flex justify-center gap-1">
                  {Array.from({ length: 10 }, (_, i) => (
                    <span key={i} className={`h-1.5 w-1.5 rounded-full ${v !== null && i < v ? (good ? 'bg-emerald-500' : 'bg-orange-400') : 'bg-gray-200'}`} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <h2 className="mt-6 font-display text-lg">Топливо дня</h2>
      <div className="mt-2 space-y-3">
        <Row icon={<Droplet size={26} className="text-sky-500" />} label="ВОДА"
          value={(log.waterMl / 1000).toFixed(2).replace('.', ',')} sub={`/ ${(p.waterGoalMl / 1000).toString().replace('.', ',')} л`}
          badge={<Badge>{eng.percent(log.waterMl, p.waterGoalMl)}%</Badge>}
          progress={eng.percent(log.waterMl, p.waterGoalMl)} color="#2B8CBE"
          onClick={() => setSheet('water')} />
        <Link href="/plan" className="block">
          <Row icon={<Utensils size={26} />} label="ПИТАНИЕ" value={Math.round(eaten)}
            sub={`/ ${p.targetKcal.toLocaleString('ru')} ккал · ${eng.percent(eaten, p.targetKcal)}%`}
            badge={list.length ? undefined : <Badge tone="blue">внести</Badge>} />
        </Link>
        <Row icon={<Leaf size={26} />} label="КЛЕТЧАТКА" value={Math.round(fiber)} sub={`/ 20 г · ${eng.percent(fiber, 20)}%`}
          badge={<Badge tone={eng.fiberBadge(fiber) === 'norm' ? 'green' : 'gray'}>{eng.fiberBadge(fiber) === 'norm' ? 'норма' : 'мало'}</Badge>}
          progress={eng.percent(fiber, 20)} />
      </div>

      <div className="mt-6 flex items-baseline justify-between">
        <h2 className="font-display text-lg">Активность</h2>
        <span className="text-xs tracking-widest text-gray-400">+{Math.round(stepsPart + workoutPart)} ККАЛ</span>
      </div>
      <div className="mt-2 space-y-3">
        <Row icon={<Footprints size={26} />} label="ШАГИ" value={log.steps.toLocaleString('ru')} sub={`/ ${p.stepsGoal.toLocaleString('ru')}`}
          badge={log.steps ? undefined : <Badge tone="blue">внести</Badge>}
          progress={eng.percent(log.steps, p.stepsGoal)} onClick={() => setSheet('steps')} />
        <Row icon={<Dumbbell size={26} />} label="ТРЕНИРОВКА"
          value={log.workoutKcal ? `${log.workoutKcal}` : 'Не внесена'} sub={log.workoutKcal ? 'ккал' : undefined}
          badge={log.workoutKcal ? undefined : <Badge tone="blue">внести</Badge>}
          progress={eng.percent(log.workoutKcal, 600)} onClick={() => setSheet('workout')} />
      </div>

      <h2 className="mt-6 font-display text-lg">Дневник</h2>
      <div className="mt-2">
        <Row icon={<span className="text-2xl">✍️</span>} label="ПОДЕЛИСЬ" value={<span className="text-base text-gray-500">{log.note || 'Пара строк для себя'}</span>}
          badge={log.note ? <Badge tone="green">внесено</Badge> : <Badge tone="blue">внести</Badge>}
          onClick={() => setSheet('note')} />
      </div>

      <button onClick={() => setSheet('close')} className="mt-4 w-full rounded-full bg-brand py-4 text-lg font-semibold text-white">
        {log.closed ? `✓ ДЕНЬ ЗАКРЫТ · ${log.score}/10` : '🔥 ЗАКРЫТЬ ДЕНЬ'}
      </button>

      <p className="mt-6 text-xs text-gray-400">
        «Лёгка» — не медицинская услуга и не заменяет консультацию врача. Планы и показатели носят справочный характер.
      </p>

      {sheet === 'deficit' && (
        <DeficitSheet deficit={deficit} eaten={eaten} target={p.targetKcal} dayInProgress={inProgress}
          bmrPart={base} stepsPart={stepsPart} workoutPart={workoutPart} onClose={() => setSheet(null)} />
      )}
      {sheet === 'workout' && (
        <WorkoutLogSheet log={log} weightKg={weight}
          onAdd={(w) => addCustomWorkout(p.slug, date, w)} onRemove={(id) => removeCustomWorkout(p.slug, date, id)}
          onClose={() => setSheet(null)} />
      )}
      {sheet === 'piggy' && (
        <PiggySheet balance={sum.points.available} s={sum} onCheat={(on) => patch({ cheat: on })} onClose={() => setSheet(null)} />
      )}
      {sheet === 'close' && (
        <CloseDaySheet
          score={shownScore} parts={scored.parts}
          earned={log.closed ? log.pointsEarned : sum.points.earned}
          spent={log.closed ? log.pointsSpent : sum.points.spent}
          overrun={sum.points.overrun}
          newBalance={log.closed ? p.piggyPoints : sum.points.newBalance}
          closed={log.closed}
          onConfirm={() => {
            closeDay(p.slug, date, { score: scored.score, earned: sum.points.earned, spent: sum.points.spent, newBalance: sum.points.newBalance });
          }}
          onReopen={() => reopenDay(p.slug, date)}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'water' && <WaterSheet ml={log.waterMl} goal={p.waterGoalMl} onChange={(v) => patch({ waterMl: v })} onClose={() => setSheet(null)} />}
      {sheet === 'sleep' && <SleepSheet bed={log.bed} wake={log.wake} onSave={(bed, wake) => patch({ bed, wake, sleepSet: true })} onClose={() => setSheet(null)} />}
      {(sheet === 'motivation' || sheet === 'energy') && (
        <ScoreSheet kind={sheet} value={log[sheet]} onSave={(v) => patch({ [sheet]: v })} onClose={() => setSheet(null)} />
      )}
      {sheet === 'steps' && <StepsSheet steps={log.steps} base={dv.goal.base} max={dv.goal.max} kcalPer1000={stepKcal(1000, weight, dv.heightCm, p.gender)} onSave={(n) => patch({ steps: n })} onClose={() => setSheet(null)} />}
      {sheet === 'weight' && <WeightSheet value={weight} onSave={(kg) => saveWeight(p.slug, date, kg)} onClose={() => setSheet(null)} onCharts={() => setSheet('dynamics')} />}
      {sheet === 'dynamics' && (
        <DynamicsSheet measurements={measurements[p.slug] ?? []} startWeightKg={p.startWeightKg} targetWeightKg={p.targetWeightKg} onClose={() => setSheet(null)} />
      )}
      {sheet === 'note' && <NoteSheet value={log.note} onSave={(t) => patch({ note: t })} onClose={() => setSheet(null)} />}
    </div>
  );
}
