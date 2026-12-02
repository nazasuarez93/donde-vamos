'use client';

import { useEffect, useState } from 'react';
import { applyEstilo, ESTILO_KEY, leerEstilo, type EstiloPref } from '@/lib/theme';
import Pini from './Pini';

export default function StylePicker() {
  const [estilo, setEstilo] = useState<EstiloPref>('editorial');

  useEffect(() => setEstilo(leerEstilo()), []);

  function choose(next: EstiloPref) {
    setEstilo(next);
    try {
      if (next === 'editorial') localStorage.removeItem(ESTILO_KEY);
      else localStorage.setItem(ESTILO_KEY, next);
    } catch {}
    applyEstilo(next);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h2 style={{ fontSize: 20 }}>Estilo de la app</h2>
      <div className="tema" role="group" aria-label="Estilo de la app">
        <button type="button" className="tab" aria-pressed={estilo === 'editorial'} onClick={() => choose('editorial')}>
          <Pini saluda={false} style={{ width: 22 }} />
          Editorial
        </button>
        <button type="button" className="tab" aria-pressed={estilo === 'carpinchos'} onClick={() => choose('carpinchos')}>
          <img src="/img/logo.png" alt="" style={{ width: 24, height: 24 }} />
          Carpinchos
        </button>
      </div>
      <p className="muted" style={{ margin: 0 }}>Cambia cómo se ve la app. Se guarda en este dispositivo.</p>
    </div>
  );
}
