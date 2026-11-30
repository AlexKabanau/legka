'use client';
import { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import Sheet from '@/components/Sheet';
import { FOOD_GROUPS, type FoodGroup } from '@/data/food-groups';

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');
const CAT: Record<string, string> = { protein: 'Белки', fat: 'Жиры', carb: 'Углеводы', veggie: 'Овощи', combo: 'Комбо' };

export default function FoodSearchSheet({
  custom, usedIds, onPick, onCreate, onRemove, onClose,
}: {
  custom: FoodGroup[];
  /** id продуктов, которые уже есть в дневнике: такие удалить нельзя */
  usedIds: Set<string>;
  onPick: (g: FoodGroup) => void;
  onCreate: () => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const list = useMemo(() => {
    const n = norm(q.trim());
    const all = [...custom, ...FOOD_GROUPS];
    return n ? all.filter((g) => norm(g.name).includes(n)) : [];
  }, [q, custom]);

  return (
    <Sheet title="Найти продукт" onClose={onClose}>
      <div className="flex items-center gap-2 rounded-full bg-white px-4">
        <Search size={18} className="text-gray-400" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти продукт…" className="w-full bg-transparent py-3 outline-none" />
      </div>

      <div className="mt-3 space-y-1">
        {!q.trim() && custom.length === 0 && <p className="py-8 text-center text-gray-400">Начни вводить название</p>}
        {list.map((g) => (
          <button key={g.id} onClick={() => onPick(g)} className="flex w-full items-center gap-3 rounded-xl bg-white px-3 py-2 text-left">
            <span className="text-2xl">{g.emoji}</span>
            <span className="flex-1"><span className="block">{g.name}</span><span className="block text-xs text-gray-400">{CAT[g.category]} · {g.kcal} ккал/100 г{g.owner ? ' · своё' : ''}</span></span>
            <Plus size={18} className="text-gray-400" />
          </button>
        ))}
        {q.trim() && list.length === 0 && <p className="py-6 text-center text-gray-400">Ничего не найдено — можно создать свой</p>}
      </div>

      {custom.length > 0 && !q.trim() && (
        <>
          <div className="mt-4 text-xs tracking-widest text-gray-400">МОИ ПРОДУКТЫ</div>
          <div className="mt-2 space-y-1">
            {custom.map((g) => (
              <div key={g.id} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
                <button onClick={() => onPick(g)} className="flex flex-1 items-center gap-3 text-left">
                  <span className="text-2xl">{g.emoji}</span>
                  <span><span className="block">{g.name}</span><span className="block text-xs text-gray-400">{g.kcal} ккал/100 г · Б {g.p} Ж {g.f} У {g.c}</span></span>
                </button>
                <button aria-label="Удалить" onClick={() => (usedIds.has(g.id) ? setMsg(`«${g.name}» уже есть в дневнике — удалить нельзя, иначе пропадут калории за те дни.`) : onRemove(g.id))}>
                  <Trash2 size={18} className="text-gray-400" />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      {msg && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">{msg}</p>}

      <button onClick={onCreate} className="mt-4 w-full rounded-full bg-sky-50 py-4 text-brand">+ Создать свой продукт</button>
    </Sheet>
  );
}
