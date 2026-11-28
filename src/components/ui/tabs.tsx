import { cn } from '../../lib/utils';

interface TabOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedTabsProps<T extends string> {
  value: T;
  onChange: (next: T) => void;
  options: TabOption<T>[];
  className?: string;
}

export function SegmentedTabs<T extends string>({
  value,
  onChange,
  options,
  className,
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'grid gap-1.5 rounded-xl bg-[#121A17] p-1 border border-[#26332D]',
        options.length === 2 ? 'grid-cols-2' : 'grid-cols-3',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28C98A]',
              active
                ? 'bg-[#18221E] text-[#28C98A] border border-[#26332D]'
                : 'text-[#8D9A92] hover:text-[#F1F5F2]'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
