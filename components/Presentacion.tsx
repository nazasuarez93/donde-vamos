'use client';

import { useState } from 'react';
import Pini from './Pini';
import Icono from './Icono';
import { marcar } from '@/lib/perfilFlags';

const SLIDES = [
  {
    fondo: 'linear-gradient(160deg, #e8ec9b, #c4dfb2 55%, #a9cee8)',
    titulo: ['Guardá los lugares que querés', 'conocer'],
    texto: 'Restaurantes, cafés, bares y eventos, todo en un mismo lugar con tu grupo.',
    dice: ['¡Hola!', 'Soy Pin Pin'] as [string, string],
  },
  {
    fondo: '#eef5fb',
    titulo: ['Mandale un link al', 'bot'],
    texto: 'Compartí un lugar de Google Maps o Instagram con el bot de Telegram y aparece solo en la app.',
    dice: ['¡pasame', 'un link!'] as [string, string],
  },
  {
    fondo: '#f4f7de',
    titulo: ['Armen', 'planes juntos'],
    texto: 'Elegí un día, avisale al grupo y cada uno dice si va. ¿No saben a dónde ir? Tocá Sorprendeme.',
    dice: ['¿salimos?', '¡vamos!'] as [string, string],
  },
];

/** Presentación de la app (la primera vez que alguien entra). */
export default function Presentacion() {
  const [abierta, setAbierta] = useState(true);
  const [i, setI] = useState(0);
  if (!abierta) return null;
  const s = SLIDES[i];
  const ultima = i === SLIDES.length - 1;

  function terminar() {
    setAbierta(false);
    marcar('intro_vista_at').catch(() => {});
    window.dispatchEvent(new Event('dv-intro-fin'));
  }

  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Bienvenida a ¿Dónde vamos?">
      <div className="intro-ilus" style={{ background: s.fondo }} key={i}>
        {i === 1 && (
          <>
            <span className="intro-burbuja intro-b1">
              <span className="intro-bico" style={{ background: '#a9cee8' }}><Icono name="bot" size={17} /></span>
              <span><b>@dondevamosbot</b><br /><small>maps.app.goo.gl/manolo…</small></span>
            </span>
            <span className="intro-burbuja intro-b2">¡Listo! Guardé <b>Manolo</b> en Merienda</span>
          </>
        )}
        {i === 2 && (
          <>
            <span className="intro-burbuja intro-b1">
              <span className="intro-fecha"><small>Sáb</small>12</span>
              <span><b>Feria de Diseño</b><br /><small>19:00 · 4 van</small></span>
              <span className="intro-voy">Voy</span>
            </span>
            <span className="intro-burbuja intro-b3"><Icono name="azar" size={17} /> Sorprendeme</span>
          </>
        )}
        <span className={`intro-pin intro-pin-${i}`}>
          <Pini accion={i === 0 ? 'saluda' : i === 1 ? 'marca' : 'baila'} dice={s.dice} retraso={-6.2} style={{ width: i === 0 ? 190 : 140 }} />
        </span>
      </div>
      <h2 className="intro-titulo">
        {s.titulo[0]} <span className="hoy-resaltado">{s.titulo[1]}</span>
      </h2>
      <p className="intro-texto">{s.texto}</p>
      <div className="intro-puntos" aria-hidden="true">
        {SLIDES.map((_, k) => (
          <i key={k} data-on={k === i ? '' : undefined} />
        ))}
      </div>
      <div className="intro-pie">
        <button type="button" className="intro-saltar" onClick={terminar}>{ultima ? '' : 'Saltar'}</button>
        <button type="button" className="btn btn-primario" onClick={() => (ultima ? terminar() : setI(i + 1))}>
          {ultima ? '¡Empezar!' : 'Siguiente'}
        </button>
      </div>
    </div>
  );
}
