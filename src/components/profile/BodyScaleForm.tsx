'use client';
import { Plus, Trash2 } from 'lucide-react';
import type { Measurement } from '@/lib/types';
import { NumField } from './Field';

type K = keyof Measurement;

const SCALE: { key: K; label: string; unit?: string }[] = [
  { key: 'bmi', label: 'ИМТ' },
  { key: 'bodyFatPct', label: 'Процент жира', unit: '%' },
  { key: 'waterPct', label: 'Процент воды', unit: '%' },
  { key: 'proteinPct', label: 'Белок', unit: '%' },
  { key: 'bmrScaleKcal', label: 'Основной обмен (по весам)', unit: 'ккал' },
  { key: 'visceralFat', label: 'Висцеральный жир (1–30)' },
  { key: 'muscleMassKg', label: 'Мышечная масса', unit: 'кг' },
  { key: 'boneMassKg', label: 'Костная масса', unit: 'кг' },
  { key: 'metabolicAge', label: 'Возраст тела', unit: 'лет' },
  { key: 'idealWeightKg', label: 'Идеальный вес (Xiaomi)', unit: 'кг' },
  { key: 'bodyScore', label: 'Оценка тела (0–100)' },
];

const TAPE: { key: K; label: string }[] = [
  { key: 'waistCm', label: 'Талия' },
  { key: 'hipsCm', label: 'Бёдра' },
  { key: 'neckCm', label: 'Шея' },
  { key: 'chestCm', label: 'Грудь' },
];

export default function BodyScaleForm({
  m, onChange,
}: { m: Measurement; onChange: (m: Measurement) => void }) {
  const set = <T extends K>(k: T, v: Measurement[T]) => onChange({ ...m, [k]: v });
  const custom = m.custom ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {SCALE.map((f) => (
          <NumField key={f.key} label={f.label} unit={f.unit}
            value={m[f.key] as number | null | undefined}
            onChange={(v) => set(f.key, v as never)} />
        ))}
        <label className="col-span-2 block">
          <span className="text-xs text-gray-500">Тип телосложения (1 из 9 по Xiaomi)</span>
          <input value={m.bodyType ?? ''} onChange={(e) => set('bodyType', e.target.value || null)}
            className="mt-1 w-full rounded-2xl bg-white px-3 py-3 outline-none" placeholder="например, «Полный мускулистый»" />
        </label>
      </div>

      <div>
        <div className="mb-2 text-sm font-semibold text-gray-600">Замеры лентой</div>
        <div className="grid grid-cols-2 gap-3">
          {TAPE.map((f) => (
            <NumField key={f.key} label={f.label} unit="см"
              value={m[f.key] as number | null | undefined}
              onChange={(v) => set(f.key, v as never)} />
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm font-semibold text-gray-600">Свои показатели</div>
        <div className="space-y-2">
          {custom.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <input value={c.name} placeholder="Название" onChange={(e) => set('custom', custom.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                className="min-w-0 flex-1 rounded-2xl bg-white px-3 py-3 outline-none" />
              <input value={c.value} placeholder="Знач." onChange={(e) => set('custom', custom.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                className="w-20 rounded-2xl bg-white px-3 py-3 outline-none" />
              <input value={c.unit} placeholder="ед." onChange={(e) => set('custom', custom.map((x, j) => (j === i ? { ...x, unit: e.target.value } : x)))}
                className="w-16 rounded-2xl bg-white px-3 py-3 outline-none" />
              <button type="button" onClick={() => set('custom', custom.filter((_, j) => j !== i))} aria-label="Удалить"><Trash2 size={18} className="text-gray-400" /></button>
            </div>
          ))}
          <button type="button" onClick={() => set('custom', [...custom, { name: '', value: '', unit: '' }])}
            className="flex w-full items-center justify-center gap-1 rounded-full bg-sky-50 py-3 text-brand">
            <Plus size={18} /> Своё поле
          </button>
        </div>
      </div>
    </div>
  );
}
