'use client';
import Sheet from '@/components/Sheet';
import type { ScoreParts } from '@/lib/medical-engine';
import { points } from '@/lib/format';

const PARTS: [keyof Omit<ScoreParts, 'penalty'>, string, number][] = [
  ['calories', 'Калораж и дефицит', 2.5],
  ['protein', 'Белок', 2.5],
  ['water', 'Вода', 2.5],
  ['steps', 'Шаги', 1.25],
  ['sleep', 'Сон', 1.25],
];

const headline = (s: number) =>
  s >= 9 ? 'Отличный день! 🔥' : s >= 7 ? 'Хороший день' : s >= 4 ? 'Обычный день — завтра лучше' : 'Трудный день. Завтра новый старт';

export default function CloseDaySheet({
  score, parts, earned, spent, overrun, newBalance, closed, onConfirm, onReopen, onClose,
}: {
  score: number; parts: ScoreParts; earned: number; spent: number; overrun: number; newBalance: number;
  closed: boolean; onConfirm: () => void; onReopen: () => void; onClose: () => void;
}) {
  return (
    <Sheet title={closed ? 'День закрыт' : 'Закрыть день?'} onClose={onClose}>
      <div className="text-center">
        <div className="font-display text-7xl text-brand">{score}<span className="text-2xl text-gray-400">/10</span></div>
        <div className="mt-1 font-display text-xl">{headline(score)}</div>
      </div>

      <div className="mt-4 space-y-2 rounded-2xl bg-white p-4 text-sm">
        {PARTS.map(([k, label, max]) => (
          <div key={k} className="flex justify-between">
            <span className="text-gray-500">{label}</span>
            <span className={parts[k] >= max ? 'font-semibold text-emerald-500' : 'text-gray-400'}>{parts[k]} / {max}</span>
          </div>
        ))}
        {parts.penalty > 0 && (
          <div className="flex justify-between text-red-500"><span>Не хватило баллов на вкусняшку</span><span>−{parts.penalty}</span></div>
        )}
      </div>

      <div className="mt-3 space-y-1 text-sm text-gray-600">
        <div className="flex justify-between"><span>Заработано за движение</span><span className="text-emerald-600">+{earned}</span></div>
        {overrun > 0 && <div className="flex justify-between"><span>Перебор калорий</span><span className="text-red-500">−{overrun}</span></div>}
        {spent > 0 && <div className="flex justify-between"><span>Потрачено на вкусняшки</span><span className="text-red-500">−{spent}</span></div>}
        <div className="flex justify-between border-t border-gray-200 pt-2 font-semibold"><span>В копилке</span><span>{points(newBalance)}</span></div>
      </div>

      {closed ? (
        <div className="mt-5 flex gap-3">
          <button onClick={onReopen} className="flex-1 rounded-full border border-gray-200 bg-white py-3">Открыть заново</button>
          <button onClick={onClose} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">Готово</button>
        </div>
      ) : (
        <div className="mt-5 flex gap-3">
          <button onClick={onClose} className="flex-1 rounded-full border border-gray-200 bg-white py-3">Ещё нет</button>
          <button onClick={() => { onConfirm(); }} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">🔥 Закрыть день</button>
        </div>
      )}
    </Sheet>
  );
}
