'use client';

import { usePathname } from 'next/navigation';
/**
 * Pin Pin, la mascota del estilo fresco: un pin de mapa negro con la cara en un círculo
 * blanco, una órbita pastel con estrella y un bracito con tenedor.
 * Estados: idle (flota), hover (salta y mueve el tenedor), selected (crece y brilla la
 * estrella) y visited (gris, con un tilde en la cara). Las animaciones están en globals.css.
 */
export type PinPinEstado = 'idle' | 'selected' | 'visited';
export type PinPinAccion = 'llama' | 'busca' | 'come' | 'baila' | 'marca' | 'saluda';

/** Qué hace Pin Pin en cada pantalla, si no se le indica otra cosa. */
function porPagina(ruta: string | null): { accion: PinPinAccion; dice: [string, string] } {
  const r = ruta ?? '';
  if (/^\/(login|unirse|bienvenida|restablecer)/.test(r)) return { accion: 'llama', dice: ['toc toc', '¡ey!'] };
  if (r === '/') return { accion: 'busca', dice: ['¿qué hay?', '¡mirá!'] };
  if (r.startsWith('/mapa')) return { accion: 'marca', dice: ['¡acá!', '¡vamos!'] };
  if (r.startsWith('/lugares/nuevo')) return { accion: 'marca', dice: ['¡pinneá!', '¡acá!'] };
  if (r.startsWith('/lugares/')) return { accion: 'come', dice: ['ñam ñam', '¡rico!'] };
  if (r.startsWith('/calendario/nuevo')) return { accion: 'marca', dice: ['¿qué día?', '¡anotado!'] };
  if (r.startsWith('/calendario')) return { accion: 'busca', dice: ['¿cuándo?', '¡armemos!'] };
  if (r.startsWith('/colecciones') || r.startsWith('/compartido')) return { accion: 'busca', dice: ['¿un viaje?', '¡armemos!'] };
  if (r.startsWith('/perfil')) return { accion: 'saluda', dice: ['¡hola!', '¡sos vos!'] };
  if (r.startsWith('/como-usar')) return { accion: 'llama', dice: ['toc toc', '¡escribime!'] };
  return { accion: 'saluda', dice: ['¡hola!', '¡ey!'] };
}
type Props = {
  /** Se mantiene por compatibilidad; Pin Pin siempre sostiene el tenedor. */
  saluda?: boolean;
  estado?: PinPinEstado;
  /** Cara: feliz (por defecto), celebra (ojos cerrados y boca abierta) o tilde. */
  cara?: 'feliz' | 'celebra' | 'tilde' | 'ojos-cerrados';
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  /** Segundos de desfase del ciclo de acciones (si no se pasa, sale del tamaño y la clase). */
  retraso?: number;
  /** Sin acciones (solo flota). */
  quieto?: boolean;
  /** Acción que repite cada tanto (si no, depende de la pantalla). */
  accion?: PinPinAccion;
  /** Los dos globitos de la acción. */
  dice?: [string, string];
};

const CICLO = 11;
const DICE: Record<PinPinAccion, [string, string]> = {
  llama: ['toc toc', '¡ey!'],
  busca: ['¿qué hay?', '¡mirá!'],
  come: ['ñam ñam', '¡rico!'],
  baila: ['♪', '♫ ♪'],
  marca: ['¡acá!', '¡vamos!'],
  saluda: ['¡hola!', '¡ey!'],
};
const ancho = (t: string) => Math.max(40, Math.round(t.length * 8.4 + 24));
function desfase(semilla: string) {
  let h = 0;
  for (let i = 0; i < semilla.length; i++) h = (h * 31 + semilla.charCodeAt(i)) % 997;
  return (h % (CICLO * 10)) / 10;
}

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

export default function Pini({ estado = 'idle', cara, className, style, title, retraso, quieto, accion, dice }: Props) {
  const ruta = usePathname();
  const pag = porPagina(ruta);
  const acc = accion ?? pag.accion;
  const [d1, d2] = dice ?? (accion ? DICE[accion] : pag.dice);
  const d = retraso ?? desfase(`${className ?? ''}${style?.width ?? ''}${cara ?? ''}`);
  const visitado = cara === 'tilde' || (!cara && estado === 'visited');
  const celebra = cara === 'celebra';
  const cerrados = cara === 'ojos-cerrados';
  return (
    <svg
      viewBox="0 0 200 220"
      className={['pini', 'pinpin', className].filter(Boolean).join(' ')}
      data-estado={estado}
      data-quieto={quieto ? '' : undefined}
      data-accion={acc}
      style={{ height: 'auto', overflow: 'visible', ['--pp-d' as string]: `-${d}s`, ...style }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {/* Sombra */}
      <ellipse className="pp-sombra" cx="100" cy="204" rx="40" ry="7" fill={CIELO} opacity="0.55" />
      <ellipse className="pp-onda" cx="100" cy="204" rx="40" ry="7" fill="none" stroke={CIELO} strokeWidth="4" />
      <g className="pp-accion">
      <g className="pp-flota">
        {/* Órbita, parte de atrás */}
        <path className="pp-orbita" d="M152 92 C176 100 178 118 160 134" fill="none" stroke={LIMA} strokeWidth="6" strokeLinecap="round" strokeDasharray="22 10" />
        {/* Cuerpo */}
        <path className="pp-cuerpo" d="M100 196 C78 160 44 128 44 86 A56 56 0 0 1 156 86 C156 128 122 160 100 196 Z" fill={INK} />
        {/* Brazo derecho */}
        <g className="pp-mano-der">
          <path d="M146 124 C156 130 160 138 158 146" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
          <circle cx="157" cy="150" r="7" fill={INK} />
        </g>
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
        {/* Golpecitos en la pantalla */}
        <g className="pp-golpe" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round">
          <path d="M178 86 l10 -6 M181 100 l12 0 M178 114 l10 6" />
        </g>
        <g className="pp-dice pp-dice-1">
          <rect x="118" y="-6" width={ancho(d1)} height="30" rx="15" fill={INK} />
          <text x={118 + ancho(d1) / 2} y="14" textAnchor="middle" fontSize="15" fontWeight="700" fill="#FFFFFF" fontFamily="var(--font-texto), sans-serif">{d1}</text>
        </g>
        <g className="pp-dice pp-dice-2">
          <rect x="124" y="-6" width={ancho(d2)} height="30" rx="15" fill={LIMA} stroke={INK} strokeWidth="2" />
          <text x={124 + ancho(d2) / 2} y="14" textAnchor="middle" fontSize="15" fontWeight="700" fill={INK} fontFamily="var(--font-texto), sans-serif">{d2}</text>
        </g>
      </g>
      </g>
    </svg>
  );
}
