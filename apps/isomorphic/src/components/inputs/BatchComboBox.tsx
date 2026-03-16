'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Input } from 'rizzui';
import { PiSpinnerBold, PiCheckBold } from 'react-icons/pi';
import clsx from 'clsx';
import { Batch, BatchService } from '@/services/batchService';

type Option = {
  id: number;
  code: string;
  supplyName: string;
  supplyCode: string;
};

type Props = {
  value: string | ''; 
  onChange: (batchCode: string | '') => void;
  placeholder?: string;
  active?: boolean | 'true' | 'false';
  branchId?: number;
  supplyId?: number;
  className?: string;
  inputClassName?: string;
  dropdownClassName?: string;
  limit?: number;
  resetTrigger?: number;
};

export default function BatchComboBox({
  value,
  onChange,
  placeholder = 'Código de lote…',
  active,
  branchId,
  supplyId,
  className,
  inputClassName,
  dropdownClassName,
  limit = 25,
  resetTrigger,
}: Props) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [highlight, setHighlight] = useState(0);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);

  const selectedLabel = useMemo(() => {
    const found = options.find((o) => o.code === value);
    return found ? `${found.code} — ${found.supplyName}` : value;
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
        const batches = await BatchService.getAllFiltered({ batch_code: value });
        if (ignore) return;
        const opts: Option[] = batches.map((b) => ({
          id: b.batch_id,
          code: b.batch_code,
          supplyName: b.stock?.supply?.supply_name ?? '',
          supplyCode: b.stock?.supply?.supply_code ?? '',
        }));
        setOptions((prev) => {
          const exists = prev.some((p) => p.code === value);
          return exists ? prev : [...opts, ...prev].slice(0, limit);
        });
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
        const list = await BatchService.getAllFiltered({
          active,
          branch_id: branchId,
          supply_id: supplyId,
        });
        const filtered = list.filter((b) =>
          (b.batch_code ?? '').toLowerCase().includes(next.toLowerCase())
        );
        setOptions(
          filtered.slice(0, limit).map((b) => ({
            id: b.batch_id,
            code: b.batch_code,
            supplyName: b.stock?.supply?.supply_name ?? '',
            supplyCode: b.stock?.supply?.supply_code ?? '',
          }))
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
    onChange(opt.code);
    setQuery(opt.code);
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
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <Input
        aria-label="Código de lote"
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
          ref={listRef}
          className={clsx(
            'absolute z-[60] mt-1 max-h-64 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow-lg',
            dropdownClassName
          )}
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
                title={`${opt.code} — ${opt.supplyName}`}
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => selectByIndex(idx)}
                className={clsx(
                  'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm',
                  active ? 'bg-gray-100' : ''
                )}
              >
                <div className="flex flex-col truncate">
                  <span className="font-medium">{opt.code}</span>
                  <span className="text-xs text-gray-500 truncate">
                    {opt.supplyName}
                    {opt.supplyCode ? ` • ${opt.supplyCode}` : ''}
                  </span>
                </div>
                {value === opt.code && <PiCheckBold className="text-gray-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
