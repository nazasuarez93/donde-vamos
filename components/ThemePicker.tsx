'use client';

import { useEffect, useState } from 'react';
import { applyTheme, THEME_KEY, type ThemePref } from '@/lib/theme';

const ICON = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

const OPTIONS: { id: ThemePref; label: string; icon: React.ReactNode }[] = [
  { id: 'auto', label: 'Auto', icon: <svg {...ICON}><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 18h2" /></svg> },
  {
    id: 'claro',
    label: 'Claro',
    icon: <svg {...ICON}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>,
  },
  { id: 'oscuro', label: 'Oscuro', icon: <svg {...ICON}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg> },
];

export default function ThemePicker({ titulo = 'Apariencia', ayuda = true }: { titulo?: string | null; ayuda?: boolean }) {
  const [pref, setPref] = useState<ThemePref>('auto');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY) as ThemePref | null;
      if (saved === 'claro' || saved === 'oscuro') setPref(saved);
    } catch {}
  }, []);

  function choose(next: ThemePref) {
    setPref(next);
    try {
      if (next === 'auto') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {}
    applyTheme(next);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {titulo && <h2 style={{ fontSize: 20 }}>{titulo}</h2>}
      <div className="tema" role="group" aria-label="Apariencia">
        {OPTIONS.map((o) => (
          <button key={o.id} type="button" className="tab" aria-pressed={pref === o.id} onClick={() => choose(o.id)}>
            {o.icon}
            {o.label}
          </button>
        ))}
      </div>
      {ayuda && <p className="muted" style={{ margin: 0 }}>Auto usa el mismo modo que tu celular.</p>}
    </div>
  );
}
