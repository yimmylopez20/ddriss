'use client';

import cn from '@core/utils/class-names';

type Item = { label: string; value: string };

type Props = {
  items: Item[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
};

export default function FormNav({ items, activeId, onChange, className }: Props) {
  return (
    <div
      className={cn(
        'sticky top-[68px] z-20 border-b border-gray-300 bg-white py-0 font-medium text-gray-500 @2xl:top-[72px] dark:bg-gray-50 2xl:top-20',
        className
      )}
    >
      <div className="custom-scrollbar overflow-x-auto">
        <div className="inline-grid grid-flow-col gap-5 md:gap-7 lg:gap-10">
          {items.map((it) => {
            const active = it.value === activeId;
            return (
              <button
                key={it.value}
                type="button"
                onClick={() => onChange(it.value)}
                className={cn(
                  'relative cursor-pointer whitespace-nowrap py-4 transition-colors',
                  active ? 'font-semibold text-gray-1000' : 'hover:text-gray-1000'
                )}
              >
                {it.label}
                {active && <span className="absolute bottom-0 left-0 h-0.5 w-full bg-gray-1000" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
