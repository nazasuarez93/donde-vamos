import Link from 'next/link';
import Icono from './Icono';

/** Fila de lista tipo ajustes: ícono, título, subtítulo y algo a la derecha. */
export default function Fila({
  href,
  icono,
  fondo = 'var(--superficie)',
  titulo,
  sub,
  derecha,
  peligro,
}: {
  href: string;
  icono: string;
  fondo?: string;
  titulo: string;
  sub?: string | null;
  derecha?: React.ReactNode;
  peligro?: boolean;
}) {
  return (
    <Link href={href} className="fila" data-peligro={peligro ? '' : undefined}>
      <span className="fila-ico" style={{ background: fondo }}>
        <Icono name={icono} size={19} />
      </span>
      <span className="fila-txt">
        <b>{titulo}</b>
        {sub && <small>{sub}</small>}
      </span>
      {derecha}
      <Icono name="chev" size={18} className="fila-chev" />
    </Link>
  );
}
