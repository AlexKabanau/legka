'use client';
import Sheet from '@/components/Sheet';
import type { DaySummary } from '@/lib/day';
import { points } from '@/lib/format';
import { PIGGY_DAILY_CAP, SWEETS_WEEKLY_LIMIT, SWEETS_WEEKLY_RED_LIMIT } from '@/lib/medical-engine';

export default function PiggySheet({
  balance, s, onCheat, onClose,
}: { balance: number; s: DaySummary; onCheat: (on: boolean) => void; onClose: () => void }) {
  const rows: [string, string][] = [
    ['Сегодня набежало', `${s.points.earned} из ${PIGGY_DAILY_CAP} баллов`],
    ['Лимит вкусняшек на день', `${s.dailyLimitKcal - s.dailyLeftKcal} из ${s.dailyLimitKcal} ккал`],
    [`Вкусняшек · неделя ${s.week}`, `${s.weekPortions} из ${SWEETS_WEEKLY_LIMIT}`],
    ['Из них красных', `${s.weekRed} из ${SWEETS_WEEKLY_RED_LIMIT}`],
  ];
  const overWeek = s.weekPortions > SWEETS_WEEKLY_LIMIT || s.weekRed > SWEETS_WEEKLY_RED_LIMIT;

  return (
    <Sheet title="Копилка вкусняшек" subtitle="Баллы за движение. Ими платишь за жёлтое и красное." onClose={onClose}>
      <div className="rounded-2xl bg-sky-100 p-4">
        <div className="text-sm text-gray-500">Доступно сейчас</div>
        <div className="font-display text-4xl text-brand">{points(balance)}</div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-2xl bg-orange-50 p-4">
        <div>
          <div className="font-display text-lg">🍔 Читмил</div>
          <div className="text-sm text-gray-500">{s.cheatOn ? 'Включён на сегодня' : `Осталось ${s.cheatLeft}`}</div>
        </div>
        {s.cheatOn ? (
          <button onClick={() => onCheat(false)} className="rounded-full bg-white px-5 py-3 font-semibold text-orange-500">Выключить</button>
        ) : (
          <button disabled={s.cheatLeft < 1} onClick={() => onCheat(true)}
            className="rounded-full bg-orange-500 px-5 py-3 font-semibold text-white disabled:opacity-40">Включить</button>
        )}
      </div>

      <dl className="mt-4 space-y-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-3">
            <dt className="text-gray-500">{k}</dt><dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      {overWeek && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">Недельный лимит вкусняшек превышен.</p>}
      {s.stage === 2 && <p className="mt-3 text-sm text-emerald-600">↘ Второй этап: вкусняшки стоят вдвое дешевле</p>}

      <h3 className="mt-5 font-display text-lg">Как это работает</h3>
      <p className="mt-1 text-gray-500">
        Половина калорий, сожжённых движением, превращается в баллы. Перебор по калориям вычитается из баллов.
        Зелёное бесплатно всегда; жёлтое и красное стоят столько баллов, сколько в порции калорий.
        Не хватило баллов на вкусняшку — оценка дня потеряет 5.
      </p>
    </Sheet>
  );
}
