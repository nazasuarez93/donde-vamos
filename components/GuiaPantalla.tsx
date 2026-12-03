'use client';

import { useCallback, useEffect, useState } from 'react';
import Pini from './Pini';
import { marcar } from '@/lib/perfilFlags';

const PASOS = [
  { sel: '.bottom-nav a.nav-agregar', titulo: 'Acá agregás lugares', texto: 'Tocá el + para guardar un lugar a mano. También podés mandárselo al bot de Telegram.' },
  { sel: '.busca-fila', titulo: 'Buscá, filtrá y sorprendete', texto: 'Buscá por nombre, usá los filtros o tocá las flechas cruzadas y te elijo un lugar pendiente.' },
  { sel: '.ayudante', titulo: '¿Algo no anda?', texto: 'Tocame cuando quieras para contarnos un error o una idea.' },
];

type Caja = { x: number; y: number; w: number; h: number };

/** Guía en pantalla: resalta los botones clave la primera vez. */
export default function GuiaPantalla({ esperarIntro }: { esperarIntro: boolean }) {
  const [activo, setActivo] = useState(false);
  const [paso, setPaso] = useState(0);
  const [caja, setCaja] = useState<Caja | null>(null);

  useEffect(() => {
    if (!esperarIntro) {
      const t = setTimeout(() => setActivo(true), 900);
      return () => clearTimeout(t);
    }
    const empezar = () => setTimeout(() => setActivo(true), 500);
    window.addEventListener('dv-intro-fin', empezar);
    return () => window.removeEventListener('dv-intro-fin', empezar);
  }, [esperarIntro]);

  const medir = useCallback(() => {
    const el = document.querySelector<HTMLElement>(PASOS[paso]?.sel ?? '');
    if (!el) return setCaja(null);
    // Si está tapado por la barra de abajo o fuera de la pantalla, lo centra antes de resaltarlo
    const r0 = el.getBoundingClientRect();
    const fijo = getComputedStyle(el).position === 'fixed' || el.closest('.bottom-nav');
    if (!fijo && (r0.top < 80 || r0.bottom > window.innerHeight - 120)) el.scrollIntoView({ block: 'center' });
    setTimeout(() => {
      const r = el.getBoundingClientRect();
      setCaja({ x: r.left - 6, y: r.top - 6, w: r.width + 12, h: r.height + 12 });
    }, 80);
  }, [paso]);

  // Se marca como vista apenas empieza (una sola vez por cuenta)
  useEffect(() => {
    if (!activo) return;
    try {
      if (sessionStorage.getItem('dv-guia')) return setActivo(false);
      sessionStorage.setItem('dv-guia', '1');
    } catch {}
    marcar('guia_vista_at').catch(() => {});
  }, [activo]);

  useEffect(() => {
    if (!activo) return;
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [activo, medir]);

  if (!activo) return null;
  const p = PASOS[paso];
  const fin = () => setActivo(false);
  const siguiente = () => (paso < PASOS.length - 1 ? setPaso(paso + 1) : fin());
  const abajo = caja ? caja.y > window.innerHeight / 2 : true;

  return (
    <div className="guia" role="dialog" aria-modal="true" aria-label="Guía de la app">
      {caja ? (
        <span
          className="guia-foco"
          style={{ left: caja.x, top: caja.y, width: caja.w, height: caja.h, borderRadius: Math.min(caja.h / 2, 999) }}
        />
      ) : (
        <span className="guia-velo" />
      )}
      <div className="guia-globo" style={abajo ? { bottom: caja ? window.innerHeight - caja.y + 14 : 120 } : { top: (caja?.y ?? 0) + (caja?.h ?? 0) + 14 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <Pini quieto cara="celebra" style={{ width: 46, flexShrink: 0 }} />
          <div>
            <b>{p.titulo}</b>
            <p>{p.texto}</p>
          </div>
        </div>
        <div className="guia-pie">
          <button type="button" className="guia-saltar" onClick={fin}>
            {paso + 1} de {PASOS.length} · Saltar
          </button>
          <button type="button" className="btn btn-primario btn-chico" onClick={siguiente}>
            {paso < PASOS.length - 1 ? 'Siguiente' : '¡Listo!'}
          </button>
        </div>
      </div>
    </div>
  );
}
