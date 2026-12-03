'use client';

import { useRef, useState } from 'react';
import Pini from './Pini';

const FRASES = [
  '¿Y si probamos algo nuevo?',
  '¡Pinneá algo para el finde!',
  'Tengo un hambre…',
  '¿Merienda o cena?',
  '¡Vamos, vamos!',
  'Tocá Sorprendeme y elijo yo',
];

/** Pin Pin del encabezado: si lo tocás, salta y dice algo. */
export default function PinPinTocable({ width = 60, className }: { width?: number; className?: string }) {
  const [frase, setFrase] = useState<string | null>(null);
  const [n, setN] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function tocar() {
    setN((x) => x + 1);
    setFrase((prev) => {
      const otras = FRASES.filter((f) => f !== prev);
      return otras[Math.floor(Math.random() * otras.length)];
    });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFrase(null), 2400);
  }

  return (
    <button type="button" className={['pp-tocable', className].filter(Boolean).join(' ')} onClick={tocar} aria-label="Pin Pin">
      <Pini key={n} className={n ? 'pp-salta' : undefined} style={{ width }} />
      {frase && (
        <span className="pp-burbuja pp-burbuja-chica" role="status">
          {frase}
        </span>
      )}
    </button>
  );
}
