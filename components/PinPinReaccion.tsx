'use client';

import { useEffect, useState } from 'react';
import Pini from './Pini';

/**
 * Reacciones de Pin Pin: cualquier parte de la app llama a pinpin(...) y Pin Pin
 * aparece abajo un momento (celebra un lugar pinneado, hace el tilde de "fuimos", etc.).
 * Solo se ve en el estilo fresco.
 */
type Tipo = 'pinneado' | 'fuimos' | 'sorpresa' | 'hola';
type Reaccion = { tipo: Tipo; texto: string; n: number };

const EVENTO = 'pinpin';

export function pinpin(tipo: Tipo, texto: string) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: { tipo, texto } }));
}

export default function PinPinReaccion() {
  const [r, setR] = useState<Reaccion | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function on(e: Event) {
      const { tipo, texto } = (e as CustomEvent<{ tipo: Tipo; texto: string }>).detail;
      clearTimeout(timer);
      setR({ tipo, texto, n: Date.now() });
      timer = setTimeout(() => setR(null), tipo === 'sorpresa' ? 1400 : 2200);
    }
    window.addEventListener(EVENTO, on);
    return () => {
      window.removeEventListener(EVENTO, on);
      clearTimeout(timer);
    };
  }, []);

  if (!r) return null;
  return (
    <div key={r.n} className={`pp-reaccion pp-reaccion-${r.tipo} solo-editorial`} role="status" aria-live="polite">
      <span className="pp-burbuja">{r.texto}</span>
      <span className="pp-reaccion-pin">
        <Pini estado="selected" quieto cara={r.tipo === 'fuimos' ? 'tilde' : r.tipo === 'pinneado' ? 'celebra' : undefined} style={{ width: 96 }} />
        {r.tipo !== 'sorpresa' && (
          <span className="pp-chispas" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={{ '--a': `${i * 45}deg` } as React.CSSProperties} />
            ))}
          </span>
        )}
      </span>
    </div>
  );
}
