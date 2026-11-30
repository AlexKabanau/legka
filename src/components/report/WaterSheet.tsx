'use client';
import Sheet from '@/components/Sheet';

const status = (ml: number, goal: number) =>
  ml >= goal ? 'Норма выполнена' : ml / goal < 0.4 ? 'Маловато — пей воду' : 'В процессе';

export default function WaterSheet({
  ml, goal, onChange, onClose,
}: { ml: number; goal: number; onChange: (ml: number) => void; onClose: () => void }) {
  const frac = Math.min(1, ml / goal);
  const set = (v: number) => onChange(Math.max(0, Math.min(goal * 2, Math.round(v / 10) * 10)));
  return (
    <Sheet title="Вода" subtitle="Налей бутылку до нужного уровня" onClose={onClose}>
      <div className="text-center">
        <span className="font-display text-5xl">{ml}</span>
        <span className="text-xl text-gray-400"> / {goal.toLocaleString('ru')} мл</span>
        <div className="mt-1 text-gray-500">{status(ml, goal)}</div>
      </div>

      <div className="mt-4 flex justify-center">
        <div
          className="relative h-64 w-40 touch-none overflow-hidden rounded-[40px] border-2 border-sky-100 bg-white"
          onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => {
            if (e.buttons === 0) return;
            const r = e.currentTarget.getBoundingClientRect();
            set(((r.bottom - e.clientY) / r.height) * goal);
          }}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            set(((r.bottom - e.clientY) / r.height) * goal);
          }}
        >
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-sky-400 to-sky-600 transition-all" style={{ height: `${frac * 100}%` }} />
          <div className="absolute inset-0 flex items-center justify-center text-2xl font-semibold text-white mix-blend-difference">
            {Math.round(frac * 100)}%
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-gray-400">тяни вверх или вниз</p>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {[100, 250, 330, 500].map((v) => (
          <button key={v} onClick={() => set(ml + v)} className="rounded-full bg-white py-3 text-brand">+{v}</button>
        ))}
      </div>
      <div className="mt-4 flex gap-3">
        <button onClick={() => onChange(0)} className="flex-1 rounded-full border border-gray-200 bg-white py-3">Очистить</button>
        <button onClick={onClose} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">Готово</button>
      </div>
    </Sheet>
  );
}
