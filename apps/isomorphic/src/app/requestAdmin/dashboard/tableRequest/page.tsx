'use client';

import { useEffect, useMemo, useState, type ComponentType } from 'react';
import dynamic from 'next/dynamic';
import FormNav from '@/app/requestAdmin/dashboard/components/form-nav'
import { getRequestViews, type RequestViewId } from './viewsConfig';

const RequestsTable = dynamic(() => import('./requestsTable'), { ssr: false }) as ComponentType<any>;

export default function RequestsDashboardAdminPage() {
  const allViews = useMemo(() => getRequestViews(), []);
  const [hidden, setHidden] = useState<Set<RequestViewId>>(new Set());

  const views = useMemo(
    () => allViews.filter((v) => !hidden.has(v.id)),
    [allViews, hidden]
  );

  const [activeId, setActiveId] = useState<string>(views[0]?.id ?? 'generales');

  const menuItems = useMemo(
    () => views.map((v) => ({ label: v.label, value: v.id })),
    [views]
  );

  useEffect(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    const exists = menuItems.some((m) => m.value === hash);
    const fallback = views[0]?.id ?? 'generales';
    setActiveId(exists ? hash : fallback);
  }, [menuItems, views]);

  useEffect(() => {
    if (typeof window !== 'undefined' && activeId) {
      const newHash = `#${activeId}`;
      if (window.location.hash !== newHash) history.replaceState(null, '', newHash);
    }
  }, [activeId]);

  const activeView = useMemo(
    () => views.find((v) => v.id === activeId) ?? views[0],
    [activeId, views]
  );

  const handleFatal = (viewId: RequestViewId) => {
    setHidden((h) => {
      if (h.has(viewId)) return h;
      const next = new Set(h);
      next.add(viewId);
      return next;
    });
  };

  if (!activeView) return null;

  return (
    <main>
      <FormNav items={menuItems} activeId={activeId} onChange={setActiveId} />
      <RequestsTable
        key={activeView.id}
        title={activeView.label}
        fixedFilters={activeView.fixedFilters}
        showFilters={activeView.showFilters !== false}
        filtersUI={activeView.filtersUI}
        viewId={activeView.id}
        onFatalViewError={handleFatal}
      />
    </main>
  );
}
