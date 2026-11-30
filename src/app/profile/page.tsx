'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, UserPlus, AlertTriangle } from 'lucide-react';
import { useStore, todayStr } from '@/lib/store';
import type { Measurement, Profile } from '@/lib/types';
import { derive } from '@/lib/derive';
import { stepHistory, SEDENTARY_THRESHOLD } from '@/lib/steps';
import { MIN_SAFE_KCAL } from '@/lib/medical-engine';
import { AUTH_KEY } from '@/lib/auth';
import { Lock } from 'lucide-react';
import { NumField, SectionTitle } from '@/components/profile/Field';
import BodyScaleForm from '@/components/profile/BodyScaleForm';

const PAL = [
  { v: 1.2, t: 'Сидячий быт / удалёнка' },
  { v: 1.3, t: 'Умеренно подвижный (на ногах)' },
  { v: 1.4, t: 'Физический труд' },
];
const PRESETS = [1200, 1400, 1500, 1600, 1800, 1900];

export default function ProfilePage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { profiles, activeSlug, measurements, logs, setActive, patchProfile, addProfile, saveMeasurement, startPath, resetProfile } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const p = profiles.find((x) => x.slug === activeSlug) ?? profiles[0];
  const today = todayStr();

  const [open, setOpen] = useState(false);
  const [guest, setGuest] = useState<{ name: string; gender: Profile['gender'] } | null>(null);
  const [scale, setScale] = useState<Measurement>({ date: today, weightKg: p.weightKg || 0 });

  // при смене профиля подтягиваем сегодняшний замер, если он есть
  useEffect(() => {
    const existing = (measurements[p.slug] ?? []).find((m) => m.date === today);
    setScale(existing ?? { date: today, weightKg: p.weightKg || 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.slug]);

  const patch = (x: Partial<Profile>) => patchProfile(p.slug, x);
  const ms = useMemo(() => {
    const list = measurements[p.slug] ?? [];
    return scale.bodyFatPct ? [...list.filter((m) => m.date !== today), scale] : list;
  }, [measurements, p.slug, scale, today]);
  const d = useMemo(() => derive(p, ms, today, stepHistory(logs, p.slug)), [p, ms, today, logs]);

  const missing: string[] = [];
  if (!p.birthDate) missing.push('дата рождения');
  if (!p.heightCm) missing.push('рост');
  if (!(p.weightKg > 0)) missing.push('вес');
  if (!(p.targetWeightKg > 0)) missing.push('целевой вес');
  const valid = missing.length === 0;

  const save = () => {
    if (!valid) return;
    const hasScale = Object.entries(scale).some(([k, v]) => !['date', 'weightKg', 'custom'].includes(k) && v != null && v !== '')
      || (scale.custom ?? []).some((c) => c.name && c.value);
    if (hasScale || scale.weightKg !== p.weightKg) {
      saveMeasurement(p.slug, { ...scale, weightKg: p.weightKg, custom: (scale.custom ?? []).filter((c) => c.name && c.value) });
    }
    startPath(p.slug, today);
    patch({ completed: true });
    router.push('/plan');
  };

  if (!mounted) return null;

  return (
    <div>
      <h1 className="font-display text-2xl">Профиль</h1>
      <p className="mt-1 text-sm text-gray-500">Данные нужны, чтобы посчитать обмен веществ и дневную цель.</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {profiles.map((x) => (
          <button key={x.slug} onClick={() => setActive(x.slug)}
            className={`card p-4 text-center ${x.slug === p.slug ? 'ring-2 ring-brand' : ''}`}>
            <div className="text-3xl">{x.gender === 'male' ? '👨' : '👩'}</div>
            <div className="mt-1 font-display text-lg">{x.name}</div>
            <div className="text-xs text-gray-400">{x.completed ? 'анкета заполнена' : 'нужна анкета'}</div>
          </button>
        ))}
        <button onClick={() => setGuest({ name: '', gender: 'female' })} className="card flex flex-col items-center justify-center p-4 text-brand">
          <UserPlus /> <span className="mt-1 text-sm">Добавить гостя</span>
        </button>
      </div>

      {guest && (
        <div className="card mt-3 space-y-3 p-4">
          <input value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} placeholder="Имя"
            className="w-full rounded-2xl bg-gray-50 px-3 py-3 outline-none" />
          <div className="flex gap-2">
            {(['male', 'female'] as const).map((g) => (
              <button key={g} onClick={() => setGuest({ ...guest, gender: g })}
                className={`flex-1 rounded-full py-2 ${guest.gender === g ? 'bg-brand text-white' : 'bg-gray-100'}`}>
                {g === 'male' ? 'Мужской' : 'Женский'}
              </button>
            ))}
          </div>
          <button disabled={!guest.name.trim()} onClick={() => { addProfile(guest.name.trim(), guest.gender); setGuest(null); }}
            className="w-full rounded-full bg-brand py-3 font-semibold text-white disabled:opacity-40">Создать</button>
        </div>
      )}

      <SectionTitle>Обязательные данные</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        {!p.nameLocked && (
          <label className="col-span-2 block">
            <span className="text-xs text-gray-500">Имя</span>
            <input value={p.name} onChange={(e) => patch({ name: e.target.value })} className="mt-1 w-full rounded-2xl bg-white px-3 py-3 outline-none" />
          </label>
        )}
        <label className="block">
          <span className="text-xs text-gray-500">Дата рождения <span className="text-red-400">*</span></span>
          <input type="date" value={p.birthDate ?? ''} max={today} onChange={(e) => patch({ birthDate: e.target.value || null })}
            className="mt-1 w-full rounded-2xl bg-white px-3 py-3 outline-none" />
        </label>
        <NumField label="Рост" unit="см" required value={p.heightCm} onChange={(v) => patch({ heightCm: v })} />
        <NumField label="Текущий вес" unit="кг" required value={p.weightKg || null}
          onChange={(v) => { patch({ weightKg: v ?? 0 }); setScale((s) => ({ ...s, weightKg: v ?? 0 })); }} />
        <NumField label="Целевой вес" unit="кг" required value={p.targetWeightKg || null}
          onChange={(v) => patch({ targetWeightKg: v ?? 0 })} />
        <NumField label="Стартовый вес" unit="кг" placeholder="= текущий" value={p.startWeightKg || null} onChange={(v) => patch({ startWeightKg: v ?? 0 })} />
        <div className="block">
          <span className="text-xs text-gray-500">Старт пути</span>
          <div className="mt-1 rounded-2xl bg-white px-3 py-3 text-gray-500">{p.startDate ?? 'в день первого сохранения'}</div>
        </div>
      </div>

      <SectionTitle>Бытовая активность</SectionTitle>
      <div className="space-y-2">
        {PAL.map((o) => (
          <button key={o.v} onClick={() => patch({ palBase: o.v })}
            className={`flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-left ${p.palBase === o.v ? 'ring-2 ring-brand' : ''}`}>
            <span>{o.t}</span><span className="text-sm text-gray-400">×{o.v}</span>
          </button>
        ))}
        <p className="text-xs text-gray-400">Шаги и тренировки считаются отдельно, поэтому здесь выбирается быт без ходьбы.</p>
      </div>

      <SectionTitle>Приёмов пищи в день</SectionTitle>
      <div className="grid grid-cols-4 gap-2">
        {([2, 3, 4, 5] as const).map((n) => (
          <button key={n} onClick={() => patch({ mealsPerDay: n })}
            className={`rounded-2xl py-3 text-lg ${p.mealsPerDay === n ? 'bg-brand text-white' : 'bg-white'}`}>{n}</button>
        ))}
      </div>

      <SectionTitle>Шаги</SectionTitle>
      <div className="card space-y-3 p-4">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-xs text-gray-500">Цель на день</div>
            <div className="font-display text-3xl">{d.goal.base.toLocaleString('ru')}<span className="text-base text-gray-400"> шагов</span></div>
          </div>
          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-500">
            {d.goal.mode === 'manual' ? 'своя' : d.goal.mode === 'adaptive' ? 'авто · растёт постепенно' : 'авто · калибровка'}
          </span>
        </div>
        <p className="text-xs text-gray-500">
          {d.goal.mode === 'calibration'
            ? 'Пока истории шагов нет, цель мягкая: 6 000. Через неделю ввода шагов она подстроится под ваш реальный уровень и будет расти не быстрее +500 в неделю.'
            : d.goal.mode === 'adaptive'
              ? 'Цель считается от ваших фактических шагов и растёт на 500, если вы выполняли её 5 дней из 7. Потолок — около 8 000 (до 60 лет) или 7 000 (после).'
              : 'Расчётная цель отключена, используется ваше значение.'}
        </p>
        {d.goal.base < SEDENTARY_THRESHOLD && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-700">Ниже 5 000 шагов в день принято считать малоподвижным образом жизни. Для здоровья лучше постепенно подниматься выше.</p>
        )}
        <div className="grid grid-cols-2 items-end gap-3">
          <NumField label="Своя цель (необязательно)" unit="шагов" placeholder="авто" value={p.stepGoalManual}
            onChange={(v) => patch({ stepGoalManual: v && v >= 1000 ? Math.min(30000, Math.round(v)) : null })} />
          <button onClick={() => patch({ stepGoalManual: null })} disabled={p.stepGoalManual == null}
            className="rounded-2xl bg-gray-100 py-3 text-sm disabled:opacity-40">Вернуть расчётную</button>
        </div>
        <div className="rounded-xl bg-sky-50 p-3 text-xs text-sky-800">
          Калорийная цель считается от <b>фактических</b> шагов (сейчас {Math.round(d.stepsForKcal).toLocaleString('ru')} в день, ≈ {Math.round(d.stepKcalPerDay)} ккал), а не от цели:
          так невыполненный план не съедает дефицит.
        </div>
      </div>

      <SectionTitle>Здоровье</SectionTitle>
      <div className="card space-y-2 p-4">
        {([
          ['pregnant', 'Беременность или кормление', 'Дефицит калорий не закладывается, цель по шагам не растёт. Планировать питание — с врачом.'],
          ['cvd', 'Заболевания сердца, обмена веществ или почек, либо симптомы при нагрузке', 'Цель по шагам не растёт, пока врач не разрешил.'],
          ['jointPain', 'Боль в суставах', 'Цель по шагам не растёт, пока болит.'],
        ] as const).map(([k, label, hint]) => (
          <label key={k} className="flex items-start gap-3 rounded-xl p-2">
            <input type="checkbox" checked={p.health[k]} onChange={(e) => patch({ health: { ...p.health, [k]: e.target.checked } })} className="mt-1 h-5 w-5 accent-[#2B8CBE]" />
            <span><span className="block">{label}</span><span className="block text-xs text-gray-500">{hint}</span></span>
          </label>
        ))}
        <p className="text-xs text-gray-400">Боль в груди, одышка не по нагрузке, обмороки, перебои в сердце — остановитесь и обратитесь к врачу.</p>
      </div>

      <SectionTitle>Дневная цель</SectionTitle>
      <div className="card p-4">
        <div className="flex items-baseline justify-between">
          <div className="font-display text-4xl">{d.targetKcal.toLocaleString('ru')}<span className="text-base text-gray-400"> ккал</span></div>
          <span className="text-xs text-gray-400">{d.targetSource === 'auto' ? 'авто' : 'вручную'}</span>
        </div>
        <div className="mt-2 text-xs text-gray-500">
          Обмен {Math.round(d.bmr)} ккал ({d.method === 'katch' ? 'Кетч-Макардл, по % жира с весов' : 'Миффлин — Сан Жеор'}) ·
          расход ≈ {Math.round(d.expectedTdee)} ккал · дефицит {d.pregnant ? 0 : 400} ккал
        </div>
        {d.estimated && (
          <div className="mt-2 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">
            <AlertTriangle size={16} className="shrink-0" /> Рост или дата рождения не заданы: расчёт приблизительный.
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => patch({ targetKcalOverride: null })}
            className={`rounded-full px-3 py-2 text-sm ${p.targetKcalOverride == null ? 'bg-brand text-white' : 'bg-gray-100'}`}>Авто</button>
          {PRESETS.map((k) => (
            <button key={k} onClick={() => patch({ targetKcalOverride: k })}
              className={`rounded-full px-3 py-2 text-sm ${p.targetKcalOverride === k ? 'bg-brand text-white' : 'bg-gray-100'}`}>{k}</button>
          ))}
        </div>
        {d.belowSafe && (
          <div className="mt-3 flex gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-600">
            <AlertTriangle size={16} className="shrink-0" />
            Цель ниже {MIN_SAFE_KCAL[p.gender]} ккал — это ниже общепринятого минимума для {p.gender === 'male' ? 'мужчин' : 'женщин'}. Без врача так не стоит.
          </div>
        )}
      </div>

      <div className="card mt-6 overflow-hidden">
        <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between p-4 text-left">
          <span>⚖️ Данные с весов Xiaomi Scale 2 и замеры лентой <span className="text-gray-400">(необязательно)</span></span>
          <ChevronDown className={`shrink-0 transition ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <div className="border-t border-gray-100 p-4">
            <p className="mb-3 text-xs text-gray-500">
              Если указан процент жира, обмен считается точнее (формула Кетч-Макардла по безжировой массе).
              Замер сохранится на сегодняшнюю дату и попадёт на графики.
            </p>
            <BodyScaleForm m={scale} onChange={setScale} />
          </div>
        )}
      </div>

      {!valid && <p className="mt-4 text-sm text-red-500">Заполните: {missing.join(', ')}.</p>}
      <button onClick={save} disabled={!valid} className="mt-4 w-full rounded-full bg-brand py-4 text-lg font-semibold text-white disabled:opacity-40">
        Сохранить
      </button>
      <button onClick={() => { try { localStorage.removeItem(AUTH_KEY); } catch { /* */ } location.reload(); }}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-gray-600">
        <Lock size={16} /> Заблокировать приложение
      </button>
      <div className="mt-8 rounded-2xl border border-red-100 p-4">
        <div className="font-semibold text-red-500">Начать заново</div>
        <p className="mt-1 text-xs text-gray-500">Удалит анкету, дневники питания, замеры и баллы профиля «{p.name}» на этом устройстве. Счётчик дней начнётся с нуля.</p>
        {confirmReset ? (
          <div className="mt-3 flex gap-2">
            <button onClick={() => setConfirmReset(false)} className="flex-1 rounded-full bg-gray-100 py-3">Отмена</button>
            <button onClick={() => { resetProfile(p.slug); setConfirmReset(false); }} className="flex-1 rounded-full bg-red-500 py-3 font-semibold text-white">Да, удалить</button>
          </div>
        ) : (
          <button onClick={() => setConfirmReset(true)} className="mt-3 w-full rounded-full border border-red-200 py-3 text-red-500">Сбросить данные</button>
        )}
      </div>
      <p className="mt-6 text-xs text-gray-400">
        «Лёгка» — не медицинская услуга и не заменяет консультацию врача. Планы и показатели носят справочный характер.
      </p>
    </div>
  );
}
