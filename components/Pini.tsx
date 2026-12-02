/**
 * Pini, la mascota del estilo editorial: un pin de mapa con cara, brazos y piernas,
 * parado sobre el cuadrado que marca el lugar. Brazos y piernas con contorno oscuro y
 * relleno lima, para que se vean sobre fondos claros y oscuros.
 */
type Props = { saluda?: boolean; className?: string; style?: React.CSSProperties; title?: string };

const INK = '#341509';
const LIMA = '#D8E036';

function Miembro({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={LIMA} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}
const Mano = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r={10} fill="#FAF7F2" stroke={INK} strokeWidth={4} />;

export default function Pini({ saluda = true, className, style, title }: Props) {
  return (
    <svg
      viewBox="0 0 210 236"
      className={['pini', className].filter(Boolean).join(' ')}
      style={{ height: 'auto', ...style }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d="M100 180 L174 205 L100 230 L26 205 Z" fill="#C8B6FF" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M93 210 L107 216 M107 210 L93 216" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <Miembro d="M86 160 L80 200" />
      <Miembro d="M114 160 L120 200" />
      <Miembro d="M54 108 C40 116 34 128 36 140" />
      <Mano x={36} y={146} />
      {saluda ? (
        <>
          <Miembro d="M146 104 C166 98 178 80 176 56" />
          <Mano x={176} y={48} />
          <path d="M188 40 Q194 48 190 58 M196 30 Q206 44 200 62" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" />
        </>
      ) : (
        <>
          <Miembro d="M146 108 C160 116 166 128 164 140" />
          <Mano x={164} y={146} />
        </>
      )}
      <path d="M100 178 C70 146 46 116 46 84 A54 54 0 0 1 154 84 C154 116 130 146 100 178 Z" fill={LIMA} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <path d="M78 80 Q86 70 94 80 M106 80 Q114 70 122 80" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d="M84 100 Q100 116 116 100" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <circle cx={70} cy={96} r={7} fill="#C8B6FF" />
      <circle cx={130} cy={96} r={7} fill="#C8B6FF" />
    </svg>
  );
}
