'use client';

import { useEffect, useRef, useState } from 'react';
import Pini from './Pini';

const FRASES = ['¡Wiii!', '¡Hola! ¿Salimos?', '¡Atrapame!', '¡Vamos a algún lado!'];

/**
 * Pin Pin del ingreso: mira hacia donde está tu dedo o el mouse, se inclina y se acerca
 * cuando estás cerca; si lo tocás, sale volando, da una vuelta y vuelve. Mientras escribís
 * la contraseña, cierra los ojos.
 */
export default function PinPinLogin({ width = 120 }: { width?: number }) {
  const caja = useRef<HTMLButtonElement>(null);
  const [vuela, setVuela] = useState(false);
  const [frase, setFrase] = useState<string | null>(null);
  const [tapado, setTapado] = useState(false);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    function mirar(x: number, y: number) {
      if (quieto || !el) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height * 0.4;
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.hypot(dx, dy);
        const k = Math.min(d, 260) / 260; // 0 = encima, 1 = lejos
        el.style.setProperty('--pp-ox', `${((dx / (d || 1)) * 5 * Math.min(1, d / 60)).toFixed(2)}px`);
        el.style.setProperty('--pp-oy', `${((dy / (d || 1)) * 4 * Math.min(1, d / 60)).toFixed(2)}px`);
        el.style.setProperty('--pp-rot', `${Math.max(-12, Math.min(12, dx / 18)).toFixed(2)}deg`);
        el.style.setProperty('--pp-esc', `${(1 + (1 - k) * 0.14).toFixed(3)}`);
        el.style.setProperty('--pp-dy', `${(Math.max(-1, Math.min(1, dy / 200)) * 6).toFixed(2)}px`);
      });
    }
    const onMove = (e: PointerEvent) => mirar(e.clientX, e.clientY);
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null;
      if (!(t instanceof HTMLInputElement)) return;
      const esClave = t.type === 'password' || /password/.test(t.autocomplete || '') || /contrase/i.test(t.labels?.[0]?.textContent || '');
      setTapado(esClave);
      if (!esClave) {
        const r = t.getBoundingClientRect();
        mirar(r.left + Math.min(r.width, 40 + t.value.length * 8), r.top + r.height / 2);
      }
    };
    const onInput = (e: Event) => {
      const t = e.target as HTMLInputElement;
      if (t instanceof HTMLInputElement && t.type !== 'password') {
        const r = t.getBoundingClientRect();
        mirar(r.left + Math.min(r.width - 10, 30 + t.value.length * 8), r.top + r.height / 2);
      }
    };
    const onBlur = () => setTapado(false);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onBlur);
    document.addEventListener('input', onInput);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onBlur);
      document.removeEventListener('input', onInput);
    };
  }, []);

  function volar() {
    if (vuela) return;
    setVuela(true);
    setFrase(FRASES[Math.floor(Math.random() * FRASES.length)]);
    setTimeout(() => setVuela(false), 1700);
    setTimeout(() => setFrase(null), 2300);
  }

  return (
    <button ref={caja} type="button" className={`pp-login${vuela ? ' pp-login-vuela' : ''}`} onClick={volar} aria-label="Pin Pin: tocalo y sale volando">
      <span className="pp-login-cuerpo">
        <Pini title="Pin Pin" cara={tapado ? 'ojos-cerrados' : vuela ? 'celebra' : undefined} style={{ width }} />
      </span>
      {frase && <span className="pp-burbuja pp-burbuja-login" role="status">{frase}</span>}
    </button>
  );
}
