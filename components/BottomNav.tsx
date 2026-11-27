import Link from 'next/link';

type Tab = 'inicio' | 'viajes' | 'agregar' | 'perfil';

export default function BottomNav({ active }: { active: Tab }) {
  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      <ul>
        <li>
          <Link href="/" aria-current={active === 'inicio' ? 'page' : undefined}>
            <img src="/icons/casa.png" alt="" />
            Inicio
          </Link>
        </li>
        <li>
          <Link href="/colecciones" aria-current={active === 'viajes' ? 'page' : undefined}>
            <img src="/icons/hoja.png" alt="" />
            Viajes
          </Link>
        </li>
        <li>
          <Link href="/lugares/nuevo" aria-current={active === 'agregar' ? 'page' : undefined}>
            <span className="nav-plus" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#523354" strokeWidth="2.4" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            Agregar
          </Link>
        </li>
        <li>
          <Link href="/perfil" aria-current={active === 'perfil' ? 'page' : undefined}>
            <img src="/icons/perfil.png" alt="" />
            Perfil
          </Link>
        </li>
      </ul>
    </nav>
  );
}
