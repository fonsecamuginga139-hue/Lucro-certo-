import { useId } from 'react';
import { cn } from '../../lib/utils';

interface MarginSliderProps {
  value: number;
  onChange: (nextMargin: number) => void;
  min?: number;
  max?: number;
  className?: string;
}

function getMarginFeedback(margin: number): { label: string; colorClass: string } {
  if (margin <= 0) {
    return { label: 'Sem margem (preço igual ao custo)', colorClass: 'text-[#8D9A92]' };
  }
  if (margin < 15) {
    return { label: 'Margem baixa', colorClass: 'text-[#8D9A92]' };
  }
  if (margin < 30) {
    return { label: 'Margem equilibrada', colorClass: 'text-[#28C98A]' };
  }
  if (margin < 50) {
    return { label: 'Margem forte', colorClass: 'text-[#45D99D]' };
  }
  return { label: 'Margem elevada', colorClass: 'text-[#45D99D]' };
}

export function MarginSlider({
  value,
  onChange,
  min = 0,
  max = 90,
  className,
}: MarginSliderProps) {
  const inputId = useId();
  const safeValue = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : 20;
  const percent = ((safeValue - min) / (max - min)) * 100;
  const feedback = getMarginFeedback(safeValue);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={inputId}
          className="text-[15px] sm:text-lg font-bold tracking-tight text-[#F1F5F2] cursor-pointer"
        >
          Margem de lucro desejada
        </label>
        <span className="text-xl sm:text-2xl font-bold text-[#28C98A] tabular-nums shrink-0">
          {Math.round(safeValue)}%
        </span>
      </div>

      <div className="relative h-11 flex items-center select-none group">
        {/* Track wrapper with horizontal inset matching half thumb width */}
        <div className="relative w-full h-2 rounded-full bg-[#222C28] overflow-visible">
          {/* Active white fill */}
          <div
            className="h-full rounded-full bg-[#F1F5F2] transition-[width] duration-75"
            style={{ width: `${percent}%` }}
          />
          {/* Dark circular thumb with subtle ring & glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-7 w-7 rounded-full bg-[#0B0F0E] border border-[#526059] shadow-[0_0_16px_rgba(241,245,242,0.18)] transition-transform duration-100 group-active:scale-110"
            style={{ left: `${percent}%` }}
          />
        </div>

        {/* Accessible native range input overlay */}
        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={1}
          value={Math.round(safeValue)}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label="Margem de lucro desejada"
          aria-valuetext={`${Math.round(safeValue)}%`}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 m-0"
        />
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className={cn('font-medium', feedback.colorClass)}>{feedback.label}</span>
        <span className="text-[#8D9A92] tabular-nums">
          {min}% – {max}%
        </span>
      </div>
    </div>
  );
}
