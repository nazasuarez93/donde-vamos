import Link from 'next/link';
import Ilus from '@/components/Ilus';
import Icono from '@/components/Icono';
import AyudantePin from '@/components/AyudantePin';

type Tab = 'inicio' | 'mapa' | 'viajes' | 'agregar' | 'perfil' | 'calendario';

export default function BottomNav({ active }: { active: Tab }) {
  return (
    <>
    <AyudantePin />
    <nav className="bottom-nav" aria-label="Navegación principal">
      <ul>
        <li>
          <Link href="/" aria-label="Explorar" aria-current={active === 'inicio' ? 'page' : undefined}>
            <Ilus name="casa" alt="" />
            <span className="nav-txt"><span className="solo-carpinchos">Inicio</span><span className="solo-editorial">Explorar</span></span>
          </Link>
        </li>
        <li>
          <Link href="/mapa" aria-label="Mapa" aria-current={active === 'mapa' ? 'page' : undefined}>
            <Icono name="mapa" className="solo-editorial" />
            <span className="nav-plus solo-carpinchos" aria-hidden="true" style={{ background: 'var(--lavanda)', borderColor: 'var(--violeta-borde)' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" stroke="#523354" strokeWidth="1.8" strokeLinejoin="round">
                <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" fill="#E6D9F3" />
                <path d="M9 4v14M15 6v14" fill="none" />
              </svg>
            </span>
            <span className="nav-txt">Mapa</span>
          </Link>
        </li>
        <li>
          <Link href="/lugares/nuevo" aria-label="Agregar un lugar" className="nav-agregar" aria-current={active === 'agregar' ? 'page' : undefined}>
            <span className="nav-plus" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#523354" strokeWidth="2.4" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span className="nav-txt">Agregar</span>
          </Link>
        </li>
        <li>
          <Link href="/calendario" aria-label="Calendario" aria-current={active === 'calendario' ? 'page' : undefined}>
            <Icono name="calendario" className="nav-ico-cal" />
            <span className="nav-txt">Calendario</span>
          </Link>
        </li>
        <li>
          <Link href="/colecciones" aria-label="Guardados" aria-current={active === 'viajes' ? 'page' : undefined}>
            <Ilus name="hoja" alt="" />
            <span className="nav-txt"><span className="solo-carpinchos">Viajes</span><span className="solo-editorial">Guardados</span></span>
          </Link>
        </li>
        <li>
          <Link href="/perfil" aria-label="Perfil" aria-current={active === 'perfil' ? 'page' : undefined}>
            <Ilus name="perfil" alt="" />
            <span className="nav-txt">Perfil</span>
          </Link>
        </li>
      </ul>
    </nav>
    </>
  );
}
