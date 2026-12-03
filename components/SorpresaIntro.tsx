'use client';

import { useEffect, useRef, useState } from 'react';
import Pini from './Pini';

/**
 * Cuando Sorprendeme elige un lugar: Pin Pin aparece grande en toda la pantalla,
 * anuncia el lugar y después vuela achicándose hasta su lugar en el cartel.
 */
export default function SorpresaIntro({ nombre }: { nombre: string }) {
  const [fase, setFase] = useState<'grande' | 'vuela' | 'fin'>('grande');
  const [destino, setDestino] = useState<React.CSSProperties>({});
  const pin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFase('fin');
      return;
    }
    html.classList.add('sorpresa-intro');
    window.scrollTo(0, 0);
    const t1 = setTimeout(() => {
      const objetivo = document.querySelector('.sorpresa .pini');
      const actual = pin.current;
      if (objetivo && actual) {
        const a = actual.getBoundingClientRect();
        const b = objetivo.getBoundingClientRect();
        const escala = b.width / a.width;
        const dx = b.left + b.width / 2 - (a.left + a.width / 2);
        const dy = b.top + b.height / 2 - (a.top + a.height / 2);
        setDestino({ transform: `translate(${dx}px, ${dy}px) scale(${escala})` });
      }
      setFase('vuela');
    }, 1900);
    const t2 = setTimeout(() => {
      setFase('fin');
      html.classList.remove('sorpresa-intro');
    }, 2700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      html.classList.remove('sorpresa-intro');
    };
  }, []);

  if (fase === 'fin') return null;
  return (
    <div className="sorpresa-pantalla solo-editorial" data-fase={fase} aria-hidden="true" onClick={() => setFase('fin')}>
      <span className="sorpresa-pantalla-confeti">
        {Array.from({ length: 28 }, (_, i) => (
          <i key={i} style={{ '--i': i } as React.CSSProperties} />
        ))}
      </span>
      <p className="sorpresa-pantalla-txt" data-largo={nombre.length > 28 ? 'mucho' : nombre.length > 16 ? 'medio' : undefined}>
        ¡hoy les toca<br />
        <span className="hoy-resaltado">{nombre}!</span>
      </p>
      <div ref={pin} className="sorpresa-pantalla-pin" style={fase === 'vuela' ? destino : undefined}>
        <div className="sorpresa-pantalla-pop">
          <Pini estado="selected" cara="celebra" accion="baila" style={{ width: '100%' }} retraso={0} />
        </div>
      </div>
    </div>
  );
}
