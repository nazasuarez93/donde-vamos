'use client';

import Pini from './Pini';

const CARAS = ['feliz', 'celebra', 'ojos-cerrados'] as const;

/** Cuadro de color de un lugar sin foto, con un Pin Pin quieto adentro. */
export default function ThumbPinPin({ fuimos, semilla = 0, style }: { fuimos?: boolean; semilla?: number; style?: React.CSSProperties }) {
  return (
    <div className="place-thumb thumb-pinpin" style={style} aria-hidden="true">
      <Pini quieto estado={fuimos ? 'visited' : 'idle'} cara={fuimos ? 'tilde' : CARAS[semilla % CARAS.length]} className="pini-thumb solo-editorial" />
    </div>
  );
}
