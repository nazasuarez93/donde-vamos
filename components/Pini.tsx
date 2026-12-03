/**
 * Pin Pin, la mascota del estilo fresco: un pin de mapa negro con la cara en un círculo
 * blanco, una órbita pastel con estrella y un bracito con tenedor.
 * Estados: idle (flota), hover (salta y mueve el tenedor), selected (crece y brilla la
 * estrella) y visited (gris, con un tilde en la cara). Las animaciones están en globals.css.
 */
export type PinPinEstado = 'idle' | 'selected' | 'visited';
type Props = {
  /** Se mantiene por compatibilidad; Pin Pin siempre sostiene el tenedor. */
  saluda?: boolean;
  estado?: PinPinEstado;
  /** Cara: feliz (por defecto), celebra (ojos cerrados y boca abierta) o tilde. */
  cara?: 'feliz' | 'celebra' | 'tilde' | 'ojos-cerrados';
  className?: string;
  style?: React.CSSProperties;
  title?: string;
};

const INK = '#141414';
const CIELO = '#A9CEE8';
const LIMA = '#E8EC9B';

const Destello = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 -8 C1 -2 2 -1 8 0 C2 1 1 2 0 8 C-1 2 -2 1 -8 0 C-2 -1 -1 -2 0 -8 Z"
    fill={LIMA}
  />
);

export default function Pini({ estado = 'idle', cara, className, style, title }: Props) {
  const visitado = cara === 'tilde' || (!cara && estado === 'visited');
  const celebra = cara === 'celebra';
  const cerrados = cara === 'ojos-cerrados';
  return (
    <svg
      viewBox="0 0 200 220"
      className={['pini', 'pinpin', className].filter(Boolean).join(' ')}
      data-estado={estado}
      style={{ height: 'auto', overflow: 'visible', ...style }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {/* Sombra */}
      <ellipse className="pp-sombra" cx="100" cy="204" rx="40" ry="7" fill={CIELO} opacity="0.55" />
      <g className="pp-flota">
        {/* Órbita, parte de atrás */}
        <path className="pp-orbita" d="M152 92 C176 100 178 118 160 134" fill="none" stroke={LIMA} strokeWidth="6" strokeLinecap="round" strokeDasharray="22 10" />
        {/* Brazo derecho */}
        <path d="M146 124 C156 130 160 138 158 146" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
        <circle cx="157" cy="150" r="6" fill={INK} />
        {/* Cuerpo */}
        <path className="pp-cuerpo" d="M100 196 C78 160 44 128 44 86 A56 56 0 0 1 156 86 C156 128 122 160 100 196 Z" fill={INK} />
        {/* Brillo */}
        <path d="M66 58 A44 44 0 0 1 118 38" fill="none" stroke={CIELO} strokeWidth="6" strokeLinecap="round" />
        <circle cx="61" cy="68" r="3.2" fill={CIELO} />
        {/* Cara */}
        <g className="pp-cara">
          <circle cx="100" cy="88" r="31" fill="#FFFFFF" />
          {visitado ? (
            <path d="M86 89 L96 99 L115 78" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          ) : cerrados ? (
            <>
              <path d="M83 84 Q89 90 95 84 M105 84 Q111 90 117 84" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
              <path d="M94 99 Q100 103 106 99" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
            </>
          ) : celebra ? (
            <>
              <path d="M83 85 Q89 77 95 85 M105 85 Q111 77 117 85" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
              <path d="M89 94 Q100 110 111 94 Z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
            </>
          ) : (
            <>
              <g className="pp-mirada">
                <g className="pp-ojos">
                  <circle cx="89" cy="83" r="4.4" fill={INK} />
                  <circle cx="111" cy="83" r="4.4" fill={INK} />
                </g>
                <path d="M91 97 Q100 105 109 97" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
              </g>
            </>
          )}
        </g>
        {/* Órbita, parte de adelante */}
        <path className="pp-orbita" d="M34 132 C30 154 70 158 110 140 C130 131 146 118 156 104" fill="none" stroke={CIELO} strokeWidth="6" strokeLinecap="round" strokeDasharray="60 10 200" />
        <circle cx="62" cy="152" r="4" fill={LIMA} />
        {/* Estrella */}
        <path
          className="pp-estrella"
          d="M120 122 l4.4 8.9 9.8 1.4 -7.1 6.9 1.7 9.8 -8.8 -4.6 -8.8 4.6 1.7 -9.8 -7.1 -6.9 9.8 -1.4 z"
          fill={LIMA}
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Brazo izquierdo con tenedor */}
        <g className="pp-prop">
          <path d="M54 124 C44 122 38 116 36 108" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <path d="M34 112 L28 70" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M20 56 L22 72 Q28 80 34 70 L32 54 M27 55 L28 72" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="36" cy="108" r="7" fill={INK} />
        </g>
        {/* Destellos */}
        <Destello x={38} y={40} />
        <Destello x={172} y={150} s={0.8} />
        <Destello x={168} y={44} s={0.6} />
      </g>
    </svg>
  );
}
