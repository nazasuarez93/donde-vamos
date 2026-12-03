'use client';

import { useEffect, useState } from 'react';
import { applyEstilo, ESTILO_KEY, leerEstilo, type EstiloPref } from '@/lib/theme';

export default function StylePicker() {
  const [estilo, setEstilo] = useState<EstiloPref>('fresca');

  useEffect(() => setEstilo(leerEstilo()), []);

  function choose(next: EstiloPref) {
    setEstilo(next);
    try {
      if (next === 'fresca') localStorage.removeItem(ESTILO_KEY);
      else localStorage.setItem(ESTILO_KEY, next);
    } catch {}
    applyEstilo(next);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h2 style={{ fontSize: 17 }}>Estilo</h2>
      <div className="estilos" role="group" aria-label="Estilo de la app">
        <button type="button" className="estilo-op" aria-pressed={estilo === 'fresca'} onClick={() => choose('fresca')}>
          <span className="estilo-mini estilo-mini-fresco" aria-hidden="true">
            <i /><i /><i /><i />
          </span>
          <span className="estilo-nombre">Fresco</span>
        </button>
        <button type="button" className="estilo-op" aria-pressed={estilo === 'carpinchos'} onClick={() => choose('carpinchos')}>
          <span className="estilo-mini estilo-mini-carpi" aria-hidden="true">
            <i /><i /><i /><i />
          </span>
          <span className="estilo-nombre">Carpinchos</span>
        </button>
      </div>
    </div>
  );
}
