'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Group } from '@/lib/types';

/** "con [grupo] ▾": abre la lista de grupos para cambiar sin salir del inicio. */
export default function GroupSwitcher({ current, groups }: { current: Group; groups: Group[] }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [cambiando, setCambiando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fuera);
      document.removeEventListener('keydown', esc);
    };
  }, [abierto]);

  async function elegir(id: string) {
    if (id === current.id) return setAbierto(false);
    setCambiando(id);
    setError(null);
    const { error } = await createClient().rpc('set_current_group', { p_group: id });
    setCambiando(null);
    if (error) return setError('No se pudo cambiar de grupo.');
    setAbierto(false);
    router.refresh();
  }

  return (
    <div className="grupo-switch" ref={caja}>
      <button type="button" className="saludo-grupo grupo-boton" aria-expanded={abierto} aria-haspopup="listbox" onClick={() => setAbierto((v) => !v)}>
        con <strong>{current.name}</strong>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: abierto ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {abierto && (
        <div className="grupo-menu" role="listbox" aria-label="Tus grupos">
          <span className="grupo-menu-titulo">Tus grupos</span>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              role="option"
              aria-selected={g.id === current.id}
              className="grupo-opcion"
              disabled={cambiando !== null}
              onClick={() => elegir(g.id)}
            >
              <span className="grupo-inicial" aria-hidden="true">{g.name.trim().charAt(0).toUpperCase()}</span>
              <span className="grupo-nombre">{g.name}</span>
              {g.id === current.id ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              ) : cambiando === g.id ? (
                <span className="muted">…</span>
              ) : null}
            </button>
          ))}
          {error && <p className="error" role="alert" style={{ margin: '4px 0 0' }}>{error}</p>}
          <Link href="/perfil" className="grupo-mas" onClick={() => setAbierto(false)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            Crear un grupo o invitar
          </Link>
        </div>
      )}
    </div>
  );
}
