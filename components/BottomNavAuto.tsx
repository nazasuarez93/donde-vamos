'use client';

import { usePathname } from 'next/navigation';
import BottomNav from './BottomNav';

/** La barra de abajo con la pestaña marcada según la ruta (para la pantalla de carga). */
export default function BottomNavAuto() {
  const r = usePathname() ?? '/';
  const active =
    r.startsWith('/mapa') ? 'mapa'
    : r.startsWith('/lugares/nuevo') ? 'agregar'
    : r.startsWith('/calendario') ? 'calendario'
    : r.startsWith('/colecciones') ? 'viajes'
    : r.startsWith('/perfil') ? 'perfil'
    : 'inicio';
  return <BottomNav active={active} />;
}
