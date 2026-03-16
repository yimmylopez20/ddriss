'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Input, Text } from 'rizzui';
import { PiSpinnerBold } from 'react-icons/pi';
import clsx from 'clsx';

import type { User } from '@/app/user/dashboard/tableUser/columns';
import { UserService } from '@/services/userService';

type Option = {
  id: number;
  username: string;
  name: string;
};

export default function UserComboBox({
  value,
  onChange,
  placeholder = 'Buscar usuario…',
  activos = 'true',
  branchId,
  roleId,
  className = '',
  dropdownClassName = '',
  inputClassName = '',
  limit = 25,
  resetTrigger,
}: {
  value?: number | '';
  onChange: (id: number | '') => void;
  placeholder?: string;

  activos?: boolean | 'true' | 'false';
  branchId?: number;
  roleId?: number;

  className?: string;
  dropdownClassName?: string;
  inputClassName?: string;
  limit?: number;
  resetTrigger?: number;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [highlight, setHighlight] = useState(0);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);

  const selectedLabel = useMemo(() => {
    const found = options.find((o) => o.id === value);
    if (!found) return '';
    const left = found.username || `#${found.id}`;
    const right = found.name?.trim();
    return right ? `${left} | ${right}` : left;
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
        if (!value || typeof value !== 'number') return;
        try {
        const u: User = await UserService.getById(value);
        if (ignore) return;

        const username = String((u as any)?.username ?? '');
        const name = String(
            (u as any)?.name ??
            ((u as any)?.names ?? '') + ' ' + ((u as any)?.last_names ?? '')
        ).trim();

        const opt: Option = {
            id: Number((u as any)?.user_id ?? value),
            username,
            name,
        };
        const label = name ? `${username} | ${name}` : username;
        setQuery(label);

        setOptions((prev) => {
            const exists = prev.some((p) => p.id === opt.id);
            return exists ? prev : [opt, ...prev].slice(0, limit);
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
        const list = await UserService.search(next, {
          activos,
          branch_id: branchId,
          role_id: roleId,
          limit,
        });
        const mapped: Option[] = (list || []).map((u) => {
          const id = Number((u as any)?.user_id);
          const username = String((u as any)?.username ?? '');
          const name = String(
            (u as any)?.name ??
              ((u as any)?.names ?? '') + ' ' + ((u as any)?.last_names ?? '')
          ).trim();
        return { id, username, name };
        });
        setOptions(mapped);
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
    const left = opt.username || `#${opt.id}`;
    const right = opt.name?.trim();
    setQuery(`${left}${right ? ` | ${right}` : ''}`);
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
        const opt = options[0];
        onChange(opt.id);
        const left = opt.username || `#${opt.id}`;
        const right = opt.name?.trim();
        setQuery(`${left}${right ? ` | ${right}` : ''}`);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  return (
    <div ref={wrapRef} className={clsx('relative', className)}>
      <Input
        aria-label="Usuario"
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
        }}
        onKeyDown={onKeyDown}
        className={clsx('h-9 pr-9', inputClassName)}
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
            'absolute z-[60] mt-1 max-h-72 w-full overflow-auto rounded-md border border-gray-200 bg-white shadow-lg',
            dropdownClassName
          )}
        >
          {options.length === 0 && !loading && (
            <div className="p-3 text-sm text-gray-500">Sin resultados…</div>
          )}

          {options.map((opt, idx) => {
            const active = idx === highlight;
            const left = opt.username || `#${opt.id}`;
            const right = opt.name?.trim();
            return (
              <button
                key={opt.id}
                type="button"
                title={`${left}${right ? ` | ${right}` : ''}`}
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => selectByIndex(idx)}
                className={clsx(
                  'flex w-full items-center gap-2 px-3 py-2 text-left text-sm',
                  active && 'bg-gray-100'
                )}
              >
                <span className="font-mono text-xs leading-5 text-gray-700">{left}</span>
                {right ? (
                  <>
                    <span className="h-4 w-px bg-gray-200" />
                    <Text className="truncate leading-5">{right}</Text>
                  </>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
