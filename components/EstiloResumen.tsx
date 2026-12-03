'use client';

import { useEffect, useState } from 'react';
import { THEME_KEY, leerEstilo } from '@/lib/theme';

/** "Fresco · Auto": lo que está elegido en este celular (se guarda en el dispositivo). */
export default function EstiloResumen() {
  const [txt, setTxt] = useState('');
  useEffect(() => {
    let modo = 'Auto';
    try {
      const t = localStorage.getItem(THEME_KEY);
      modo = t === 'claro' ? 'Claro' : t === 'oscuro' ? 'Oscuro' : 'Auto';
    } catch {}
    setTxt(`${leerEstilo() === 'carpinchos' ? 'Carpinchos' : 'Fresco'} · ${modo}`);
  }, []);
  return <span className="muted fila-valor">{txt}</span>;
}
