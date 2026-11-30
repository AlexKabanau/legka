'use client';
import { useState } from 'react';
import Sheet from '@/components/Sheet';

export default function NoteSheet({
  value, onSave, onClose,
}: { value: string; onSave: (t: string) => void; onClose: () => void }) {
  const [t, setT] = useState(value);
  return (
    <Sheet title="Поделись своим днём" subtitle="Пара строк для себя" onClose={onClose}>
      <textarea value={t} onChange={(e) => setT(e.target.value)} placeholder="Напиши коротко…" rows={5}
        className="w-full rounded-2xl border-2 border-brand bg-white p-4 outline-none" />
      <div className="mt-4 flex gap-3">
        <button onClick={() => setT('')} className="flex-1 rounded-full border border-gray-200 bg-white py-3">Очистить</button>
        <button onClick={() => { onSave(t); onClose(); }} className="flex-1 rounded-full bg-brand py-3 font-semibold text-white">Сохранить</button>
      </div>
    </Sheet>
  );
}
