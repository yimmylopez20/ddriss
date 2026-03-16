'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Input, Text } from 'rizzui';
import { PiSpinnerBold } from 'react-icons/pi';
import { Branch, BranchService } from '@/services/branchService';

type Option = { id: number; name: string };

type Props = {
  value?: number | '';
  onChange: (id: number | '') => void;
  placeholder?: string;
  /** Solo sedes activas (default: true) */
  activos?: boolean;
  className?: string;
  dropdownClassName?: string;
  inputClassName?: string;
  /** Máximo de opciones a mostrar (default: 20) */
  limit?: number;
  /** Cambia este valor para forzar reset externo */
  resetTrigger?: number;
  /** Filtro por municipio(s) */
  municipalityFilter?: number | number[];
  /** Filtro por tipo(s) de sede; por defecto 2..6 (receptoras) */
  branchTypeFilter?: number | number[];
  /** Longitud mínima de búsqueda (default: 1) */
  minChars?: number;
};

export default function BranchReceiverComboBox({
  value,
  onChange,
  placeholder = 'Buscar sede receptora…',
  activos = true,
  className = '',
  dropdownClassName = '',
  inputClassName = '',
  limit = 20,
  resetTrigger,
  municipalityFilter,
  branchTypeFilter = [2, 3, 4, 5, 6], 
  minChars = 1,
}: Props) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [highlight, setHighlight] = useState(0);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);

  const muniKey = useMemo(() => {
    if (Array.isArray(municipalityFilter)) {
      return municipalityFilter.map(Number).sort((a, b) => a - b).join(',');
    }
    return municipalityFilter == null ? '' : String(municipalityFilter);
  }, [municipalityFilter]);

  const typesKey = useMemo(() => {
    if (Array.isArray(branchTypeFilter)) {
      return branchTypeFilter.map(Number).sort((a, b) => a - b).join(',');
    }
    return branchTypeFilter == null ? '' : String(branchTypeFilter);
  }, [branchTypeFilter]);

  const selectedLabel = useMemo(() => {
    const found = options.find((o) => o.id === value);
    return found ? found.name : '';
  }, [options, value]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      if (!value) return;
      try {
        const b: Branch = await BranchService.getById(Number(value));
        if (!ignore && b) {
          setOptions((prev) => {
            const exists = prev.some((p) => p.id === b.branch_id);
            const opt = { id: b.branch_id, name: b.branch_name };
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

  // Cerrar al hacer click fuera
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (resetTrigger === undefined) return;
    setQuery('');
    setOpen(false);
    setOptions([]);
    setHighlight(0);
  }, [resetTrigger]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (open || query.trim().length >= minChars) {
      scheduleSearch(query);
    }
  }, [muniKey, activos, limit, typesKey, minChars]); 

  function scheduleSearch(next: string) {
    const q = (next ?? '').trim();

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      if (q.length < minChars) {
        setOptions([]);
        setHighlight(0);
        if (!open) setOpen(false);
        return;
      }

      setLoading(true);
      try {
        const allowed = typesKey
          ? typesKey.split(',').filter(Boolean).map(Number)
          : [];

        const raw = await BranchService.search(q, {
          activos,
          limit: Math.min(limit * 2, 50),
          municipality_id: muniKey
            ? muniKey.split(',').filter(Boolean).map(Number)
            : undefined,
          branch_type_id: allowed.length ? allowed : undefined,
        });

        const filtered = allowed.length
          ? raw.filter((b) => b?.branch_type_id != null && allowed.includes(Number(b.branch_type_id)))
          : raw;

        const final = filtered
          .slice(0, limit)
          .map((b) => ({ id: b.branch_id, name: b.branch_name }));

        setOptions(final);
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
    setQuery(opt.name);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      if (options.length || query.trim().length >= minChars) setOpen(true);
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
        setQuery(options[0].name);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <Input
        aria-label="Sede receptora"
        value={query || selectedLabel}
        placeholder={placeholder}
        title={query || selectedLabel}
        onFocus={() => {
          if (query || options.length) setOpen(true);
          if (!options.length && query.trim().length >= minChars) {
            scheduleSearch(query);
          }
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
          className={`absolute z-[60] mt-1 max-h-64 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow-lg ${dropdownClassName}`}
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
                title={opt.name}
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => selectByIndex(idx)}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${active ? 'bg-gray-100' : ''}`}
              >
                <Text className="truncate leading-5">{opt.name}</Text>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
