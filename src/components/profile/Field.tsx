'use client';

/** Числовое поле: пустая строка = «не задано» (null). Принимает запятую. */
export function NumField({
  label, value, onChange, unit, step = 'any', placeholder, required,
}: {
  label: string;
  value: number | null | undefined;
  onChange: (v: number | null) => void;
  unit?: string;
  step?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs text-gray-500">{label}{required && <span className="text-red-400"> *</span>}</span>
      <div className="mt-1 flex items-center rounded-2xl bg-white px-3">
        <input
          inputMode="decimal"
          step={step}
          value={value ?? ''}
          placeholder={placeholder}
          onChange={(e) => {
            const raw = e.target.value.replace(',', '.').trim();
            if (raw === '') return onChange(null);
            const n = Number(raw);
            if (!Number.isNaN(n)) onChange(n);
          }}
          className="w-full bg-transparent py-3 outline-none"
        />
        {unit && <span className="pl-2 text-sm text-gray-400">{unit}</span>}
      </div>
    </label>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 mt-6 font-display text-lg">{children}</h2>;
}
