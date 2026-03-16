'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Input, Text } from 'rizzui';
import { PiSpinnerBold } from 'react-icons/pi';
import { Supply, SupplyService } from '@/services/supplyService';

type Option = { id: number; code: string; name: string };

export default function SupplyComboBox({
  value,
  onChange,
  placeholder = 'Buscar por código o nombre…',
  activos = true,
  className = '',
  dropdownClassName = '',
  limit = 20,
  resetTrigger, 
  inputClassName = '',
}: {
  value?: number | '';
  onChange: (id: number | '') => void;
  placeholder?: string;
  activos?: boolean;
  className?: string;
  dropdownClassName?: string;
  limit?: number;
  resetTrigger?: number;   
  inputClassName?: string;  
}) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);

  const selectedLabel = useMemo(() => {
    const found = options.find((o) => o.id === value);
    return found ? `${found.code} – ${found.name}` : '';
  }, [options, value]);

  useEffect(() => {
    if (resetTrigger === undefined) return;
    setQuery('');
    setOpen(false);
    setOptions([]);
    setHighlight(0);
  }, [resetTrigger]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      if (!value) return;
      try {
        const s: Supply = await SupplyService.getById(Number(value));
        if (!ignore) {
          setOptions((prev) => {
            const exists = prev.some((p) => p.id === s.supply_id);
            const opt = { id: s.supply_id, code: s.supply_code, name: s.supply_name };
            return exists ? prev : [opt, ...prev].slice(0, limit);
          });
        }
      } catch {
      }
    })();
    return () => {
      ignore = true;
    };
  }, [value, limit]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function scheduleSearch(next: string) {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      setLoading(true);
      try {
        const list = await SupplyService.search(next, { activos, limit });
        setOptions(
          list.map((s) => ({ id: s.supply_id, code: s.supply_code, name: s.supply_name }))
        );
        setHighlight(0);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, 250);
  }

  function selectByIndex(idx: number) {
    const opt = options[idx];
    if (!opt) return;
    onChange(opt.id);
    setQuery(`${opt.code} – ${opt.name}`);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, Math.max(0, options.length - 1)));
      listRef.current?.children?.[Math.min(highlight + 1, options.length - 1)]?.scrollIntoView({
        block: 'nearest',
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
      listRef.current?.children?.[Math.max(highlight - 1, 0)]?.scrollIntoView({
        block: 'nearest',
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (open && options.length > 0) {
        selectByIndex(highlight);
      } else if (!open && options.length === 1) {
        onChange(options[0].id);
        setQuery(`${options[0].code} – ${options[0].name}`);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <Input
        aria-label="Insumo"
        value={query || selectedLabel}
        placeholder={placeholder}
        title={query || selectedLabel} 
        onFocus={() => {
          if (query || options.length) setOpen(true);
        }}
        onChange={(e) => {
          const v = e.target.value;
          setQuery(v);
          setOpen(true);
          scheduleSearch(v);
          if (value) onChange('');
        }}
        onKeyDown={onKeyDown}
         className={`h-9 pr-9 ${inputClassName}`}   
      />

      {loading && (
        <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2">
          <PiSpinnerBold className="h-4 w-4 animate-spin" />
        </div>
      )}

      {open && (
        <div
          className={`absolute z-[60] mt-1 max-h-64 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow-lg ${dropdownClassName}`}
          ref={listRef}
        >
          {options.length === 0 && !loading && (
            <div className="p-3 text-sm text-gray-500">Sin resultados…</div>
          )}
          {options.map((opt, idx) => {
            const active = idx === highlight;
            return (
              <button
                key={opt.id}
                type="button"
                title={`${opt.code} – ${opt.name}`}
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => selectByIndex(idx)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${
                  active ? 'bg-gray-100' : ''
                }`}
              >
                <span className="font-mono text-xs leading-5 text-gray-700">{opt.code}</span>
                <span className="h-4 w-px bg-gray-200" />
                <Text className="truncate leading-5">{opt.name}</Text>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
