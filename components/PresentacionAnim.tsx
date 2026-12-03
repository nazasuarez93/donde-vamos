'use client';

import { useEffect, useState } from 'react';
import Icono from './Icono';

/** Avanza de a un paso cada `ms` y vuelve a empezar (con movimiento reducido se queda en el final). */
function useSecuencia(total: number, ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(total - 1);
    const t = setInterval(() => setN((x) => (x + 1) % total), ms);
    return () => clearInterval(t);
  }, [total, ms]);
  return n;
}

/** Paso 2: un chat con el bot de Telegram. Mandás un link, el bot pregunta la categoría y lo guarda. */
export function AnimBot() {
  const n = useSecuencia(9, 900);
  return (
    <div className="anim-chat" aria-hidden="true">
      <div className="anim-chat-cabeza">
        <span className="anim-chat-av"><Icono name="bot" size={15} /></span>
        <span><b>Pin Pin bot</b><small>@dondevamosbot</small></span>
      </div>
      <div className="anim-chat-cuerpo">
        {n >= 1 && (
          <div className="msj msj-yo">
            <span className="msj-link">maps.app.goo.gl/manolo</span>
            <span className="msj-prev"><i />Manolo · Google Maps</span>
          </div>
        )}
        {n >= 2 && n < 3 && <div className="msj msj-bot msj-escribiendo"><i /><i /><i /></div>}
        {n >= 3 && (
          <div className="msj msj-bot">
            Encontré <b>Manolo</b> 📍 Bv. Marítimo<br />¿En qué categoría lo guardo?
            <span className="msj-botones">
              <span>Desayuno</span>
              <span data-toque={n === 4 ? '' : undefined} data-elegido={n >= 5 ? '' : undefined}>Merienda</span>
              <span>Cena</span>
            </span>
          </div>
        )}
        {n >= 6 && <div className="msj msj-bot">¡Listo! Guardé <b>Manolo</b> en Merienda 🐾</div>}
        {n >= 7 && (
          <div className="anim-guardado">
            <span className="anim-guardado-th" />
            <span><b>Manolo</b><small>Merienda · Pendiente</small></span>
            <span className="anim-nuevo">Nuevo</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** Paso 3: un plan al que se van sumando, y después Sorprendeme elige un lugar. */
export function AnimPlanes() {
  const n = useSecuencia(10, 900);
  const gente = [
    { ini: 'NS', c: '#e8ec9b', desde: 0 },
    { ini: 'A', c: '#a9cee8', desde: 2 },
    { ini: 'M', c: '#c4dfb2', desde: 3 },
    { ini: 'L', c: '#fde3cf', desde: 4 },
  ].filter((g) => n >= g.desde);
  const aviso = n === 2 ? 'Ale dijo Voy ✅' : n === 3 ? 'Marcos dijo Voy ✅' : n === 4 ? 'Lu dijo Voy ✅' : null;
  return (
    <div className="anim-planes" aria-hidden="true">
      <div className="anim-plan">
        <span className="anim-fecha"><small>Sáb</small>12</span>
        <span className="anim-plan-txt">
          <b>Feria de Diseño</b>
          <small>19:00 · Plaza Mitre</small>
          <span className="anim-gente">
            {gente.map((g) => (
              <i key={g.ini} style={{ background: g.c }}>{g.ini}</i>
            ))}
            <em>{gente.length} {gente.length === 1 ? 'va' : 'van'}</em>
          </span>
        </span>
        <span className="anim-voy">Voy</span>
      </div>
      {aviso && <div className="anim-toast" key={aviso}>{aviso}</div>}
      {n >= 6 && (
        <div className="anim-sorp" data-girando={n === 6 || n === 7 ? '' : undefined}>
          <span className="anim-dado"><Icono name="azar" size={18} /></span>
          {n >= 8 ? <span>¡hoy les toca <b className="anim-res">Café Fortuna!</b></span> : <span>Sorprendeme…</span>}
        </div>
      )}
    </div>
  );
}
