'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Pini from './Pini';
import Icono from './Icono';

const TIPOS = [
  { id: 'error', txt: 'Algo no funciona' },
  { id: 'visual', txt: 'Se ve mal' },
  { id: 'idea', txt: 'Tengo una idea' },
] as const;
type Tipo = (typeof TIPOS)[number]['id'];

/**
 * Ayudante flotante: Pin Pin en la esquina. Al tocarlo se abre un panel para reportar
 * un error o mandar una idea. Se guarda con la pantalla y el dispositivo para poder revisarlo.
 */
export default function AyudantePin() {
  const ruta = usePathname() ?? '/';
  const [abierto, setAbierto] = useState(false);
  const [aviso, setAviso] = useState(false);
  const [tipo, setTipo] = useState<Tipo>('error');
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState<'listo' | 'enviando' | 'gracias' | 'error'>('listo');
  const area = useRef<HTMLTextAreaElement>(null);
  const [escondido, setEscondido] = useState(false);

  // Se esconde mientras bajás la pantalla (no tapa los lugares) y vuelve al subir
  useEffect(() => {
    let ultimo = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - ultimo) < 8) return;
      setEscondido(y > ultimo && y > 120);
      ultimo = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Una vez por sesión, Pin Pin avisa que está para ayudar
  useEffect(() => {
    try {
      if (sessionStorage.getItem('dv-ayudante')) return;
      sessionStorage.setItem('dv-ayudante', '1');
    } catch {
      return;
    }
    const a = setTimeout(() => setAviso(true), 2500);
    const b = setTimeout(() => setAviso(false), 7500);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);

  useEffect(() => {
    if (abierto) setTimeout(() => area.current?.focus(), 250);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [abierto]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (texto.trim().length < 3) return;
    setEstado('enviando');
    const supabase = createClient();
    const { data: grupo } = await supabase.rpc('current_group');
    const root = document.documentElement;
    const { error } = await supabase.from('error_reports').insert({
      page: `${ruta}${window.location.search}`.slice(0, 300),
      description: texto.trim().slice(0, 2000),
      group_id: (grupo as string | null) ?? null,
      context: {
        tipo,
        navegador: navigator.userAgent,
        pantalla: `${window.innerWidth}x${window.innerHeight}`,
        tema: root.dataset.theme,
        estilo: root.dataset.estilo,
        instalada: window.matchMedia('(display-mode: standalone)').matches,
      },
    });
    if (error) return setEstado('error');
    setEstado('gracias');
    setTexto('');
    setTimeout(() => {
      setAbierto(false);
      setEstado('listo');
    }, 2200);
  }

  return (
    <>
      <button
        type="button"
        className="ayudante"
        data-escondido={escondido && !abierto ? '' : undefined}
        aria-label="Reportar un error o mandar una idea"
        aria-expanded={abierto}
        onClick={() => {
          setAviso(false);
          setAbierto((v) => !v);
        }}
      >
        <span className="solo-editorial" style={{ display: 'contents' }}>
          <Pini quieto style={{ width: 40 }} />
        </span>
        <span className="solo-carpinchos ayudante-carpi" aria-hidden="true"><Icono name="ayuda" size={22} /></span>
      </button>
      {aviso && !abierto && (
        <span className="ayudante-aviso" role="status">
          ¿Algo no anda? Tocame y contame
        </span>
      )}
      {abierto && (
        <div className="ayudante-fondo" onClick={() => setAbierto(false)}>
          <form className="ayudante-panel" onSubmit={enviar} onClick={(e) => e.stopPropagation()} aria-label="Reportar un error">
            <div className="ayudante-cabeza">
              <span className="solo-editorial" style={{ display: 'contents' }}>
                <Pini estado={estado === 'gracias' ? 'selected' : 'idle'} cara={estado === 'gracias' ? 'celebra' : undefined} quieto style={{ width: 56 }} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 style={{ fontSize: 19, margin: 0 }}>{estado === 'gracias' ? '¡Gracias!' : '¿Qué pasó?'}</h2>
                <p className="muted" style={{ margin: '2px 0 0' }}>
                  {estado === 'gracias' ? 'Lo anoté para revisarlo.' : 'Contanos qué viste. Guardamos en qué pantalla estabas.'}
                </p>
              </div>
              <button type="button" className="boton-circulo" aria-label="Cerrar" onClick={() => setAbierto(false)}>
                <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>×</span>
              </button>
            </div>
            {estado !== 'gracias' && (
              <>
                <div className="tabs ayudante-tipos" role="group" aria-label="Tipo">
                  {TIPOS.map((t) => (
                    <button key={t.id} type="button" className="tab" aria-pressed={tipo === t.id} onClick={() => setTipo(t.id)}>
                      {t.txt}
                    </button>
                  ))}
                </div>
                <label className="sr-only" htmlFor="ayudante-texto">Descripción</label>
                <textarea
                  id="ayudante-texto"
                  ref={area}
                  className="textarea"
                  maxLength={2000}
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder={tipo === 'idea' ? 'Estaría bueno que…' : 'Ej: toqué Guardar y no pasó nada'}
                />
                {estado === 'error' && <p className="error" role="alert">No se pudo mandar. Probá de nuevo.</p>}
                <button type="submit" className="btn btn-primario btn-bloque" disabled={estado === 'enviando' || texto.trim().length < 3}>
                  <Icono name="bot" size={17} />
                  {estado === 'enviando' ? 'Mandando…' : 'Mandar'}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}
