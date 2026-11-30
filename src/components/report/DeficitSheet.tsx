'use client';
import Sheet from '@/components/Sheet';
import { deficitZone, type DeficitZone } from '@/lib/medical-engine';

export const ZONES: { id: DeficitZone; label: string; range: string; text: string; badge: string; text_color: string }[] = [
  { id: 'surplus', label: 'В ПЛЮСЕ', range: 'меньше 0 ккал', text: 'Съедено больше, чем потрачено. Один день ничего не испортит — вернись в ритм завтра.', badge: 'bg-red-100', text_color: 'text-red-500' },
  { id: 'maintain', label: 'ВЕС СТОИТ', range: '0–200 ккал', text: 'Баланс почти в нуле, вес будет стоять. Самое время добавить шагов.', badge: 'bg-amber-100', text_color: 'text-amber-600' },
  { id: 'ideal', label: 'ИДЕАЛЬНО', range: '200–500 ккал', text: 'Дефицит в самой рабочей зоне: вес уходит ровно и без потери мышц. Ничего не меняй.', badge: 'bg-emerald-100', text_color: 'text-emerald-600' },
  { id: 'good', label: 'ХОРОШО', range: '500–700 ккал', text: 'Вес уходит быстрее обычного. Такой темп держать можно, если хватает сил и белка.', badge: 'bg-teal-100', text_color: 'text-teal-600' },
  { id: 'low_food', label: 'МАЛО ЕДЫ', range: '700–900 ккал', text: 'Дефицит больше, чем нужно для результата. Дольше двух дней подряд так держать не стоит.', badge: 'bg-orange-100', text_color: 'text-orange-500' },
  { id: 'add_food', label: 'ДОБАВЬ ЕДЫ', range: 'больше 900 ккал', text: 'Дефицит слишком большой: при нём вес уходит уже не только за счёт жира, но и за счёт мышц.', badge: 'bg-red-100', text_color: 'text-red-500' },
];

export default function DeficitSheet({
  deficit, eaten, target, dayInProgress, bmrPart, stepsPart, workoutPart, onClose,
}: {
  deficit: number;
  eaten: number;
  target: number;
  dayInProgress: boolean;
  bmrPart: number;
  stepsPart: number;
  workoutPart: number;
  onClose: () => void;
}) {
  const zone = deficitZone(deficit);
  return (
    <Sheet
      title="Что значит твой дефицит"
      subtitle="Дефицит — это разница между тем, сколько тело потратило за день, и тем, сколько ты съел. Чем он больше, тем быстрее уходит вес, но у этого есть предел: при слишком большом дефиците тело теряет не только жир, но и мышцы."
      onClose={onClose}
    >
      <div className="rounded-2xl border border-gray-300 p-4">
        <div className="text-xs tracking-widest text-gray-400">СЕЙЧАС</div>
        <div className="mt-1 flex items-center gap-3">
          <span className="font-display text-3xl text-emerald-500">{Math.round(deficit)} ккал</span>
          {dayInProgress && <span className="rounded-full bg-gray-400 px-3 py-1 text-xs text-white">ДЕНЬ ИДЁТ</span>}
        </div>
        <p className="mt-2 text-sm text-gray-500">
          {dayInProgress
            ? `Съедено ${Math.round(eaten)} из ${target.toLocaleString('ru')} ккал — день ещё не закончен. Статус появится, когда будет съедена большая часть бюджета: пока еда впереди, дефицит всегда выглядит огромным.`
            : 'Итог дня по текущим данным.'}
        </p>
        <div className="mt-3 rounded-xl bg-white p-3 text-sm">
          <div className="font-semibold">Как посчитано</div>
          <div className="text-gray-500">
            Расход {Math.round(bmrPart + stepsPart + workoutPart)} ккал (обмен {Math.round(bmrPart)} + шаги {Math.round(stepsPart)} + тренировки {Math.round(workoutPart)}) − съедено {Math.round(eaten)} ккал.
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {ZONES.map((z) => (
          <div key={z.id} className={z.id === zone && !dayInProgress ? 'rounded-2xl bg-white p-3' : 'p-3'}>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${z.badge} ${z.text_color}`}>{z.label}</span>
              <span className="text-sm text-gray-400">{z.range}</span>
            </div>
            <p className="mt-1 text-sm text-gray-600">{z.text}</p>
          </div>
        ))}
      </div>
    </Sheet>
  );
}
