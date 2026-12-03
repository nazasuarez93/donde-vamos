'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icono from './Icono';
import { marcar } from '@/lib/perfilFlags';

type Pasos = { grupo: string; lugar: string | null; invitar: boolean; bot: boolean; instalada: boolean };

/** Tarjeta "Primeros pasos" del inicio: se tilda sola a medida que la persona avanza. */
export default function PrimerosPasos({ pasos }: { pasos: Pasos }) {
  const [instalada, setInstalada] = useState(pasos.instalada);
  const [oculta, setOculta] = useState(false);
  const [comoInstalar, setComoInstalar] = useState(false);

  useEffect(() => {
    if (!pasos.instalada && window.matchMedia('(display-mode: standalone)').matches) {
      setInstalada(true);
      marcar('app_instalada_at').catch(() => {});
    }
  }, [pasos.instalada]);

  const lista = [
    { ok: true, icono: 'grupo', titulo: 'Creá tu grupo', sub: `Listo: ${pasos.grupo}` },
    { ok: Boolean(pasos.lugar), icono: 'pin', titulo: 'Guardá tu primer lugar', sub: pasos.lugar ? `Listo: ${pasos.lugar}` : 'Con el + o mandándoselo al bot', ir: { txt: 'Agregar', href: '/lugares/nuevo' } },
    { ok: pasos.invitar, icono: 'enlace', titulo: 'Invitá a alguien', sub: 'Mandales el link del grupo', ir: { txt: 'Invitar', href: '/perfil/grupo#invitar' } },
    { ok: pasos.bot, icono: 'bot', titulo: 'Conectá el bot de Telegram', sub: 'Para guardar lugares con un link', ir: { txt: 'Conectar', href: '/perfil/bot' } },
    { ok: instalada, icono: 'celu', titulo: 'Instalá la app en tu celu', sub: 'Así la abrís como cualquier app', ir: { txt: 'Cómo', href: '' } },
  ];
  const hechos = lista.filter((p) => p.ok).length;
  if (oculta || hechos === lista.length) return null;

  return (
    <section className="pasos" aria-label="Primeros pasos">
      <div className="row spread" style={{ flexWrap: 'nowrap' }}>
        <h2 style={{ fontSize: 17, margin: 0 }}>Primeros pasos</h2>
        <span className="pasos-n">{hechos} de {lista.length}</span>
      </div>
      <div className="pasos-barra" aria-hidden="true"><i style={{ width: `${(hechos / lista.length) * 100}%` }} /></div>
      <ul className="pasos-lista">
        {lista.map((p) => (
          <li key={p.titulo} className="paso" data-ok={p.ok ? '' : undefined}>
            <span className="paso-check">{p.ok ? <Icono name="check" size={16} /> : <Icono name={p.icono} size={15} />}</span>
            <span className="paso-txt">
              <b>{p.titulo}</b>
              <small>{p.sub}</small>
            </span>
            {!p.ok && p.ir &&
              (p.ir.href ? (
                <Link href={p.ir.href} className="paso-ir">{p.ir.txt}</Link>
              ) : (
                <button type="button" className="paso-ir" onClick={() => setComoInstalar((v) => !v)}>{p.ir.txt}</button>
              ))}
          </li>
        ))}
      </ul>
      {comoInstalar && (
        <div className="pasos-instalar">
          <p><b>iPhone:</b> abrí la app en Safari, tocá <b>Compartir</b> (el cuadrado con la flecha) y elegí <b>Agregar a pantalla de inicio</b>.</p>
          <p><b>Android:</b> en Chrome, tocá los tres puntitos <b>⋮</b> y elegí <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.</p>
        </div>
      )}
      <button
        type="button"
        className="pasos-ocultar"
        onClick={() => {
          setOculta(true);
          marcar('pasos_ocultos_at').catch(() => {});
        }}
      >
        Ocultar
      </button>
    </section>
  );
}
