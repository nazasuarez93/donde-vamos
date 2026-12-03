'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Icono from '@/components/Icono';

export default function SignOutButton() {
  const router = useRouter();
  return (
    <div className="lista-ajustes">
      <button
        type="button"
        className="fila"
        data-peligro=""
        onClick={async () => {
          await createClient().auth.signOut();
          router.replace('/login');
          router.refresh();
        }}
      >
        <span className="fila-ico" style={{ background: '#fde8e6' }}><Icono name="salir" size={19} /></span>
        <span className="fila-txt"><b>Cerrar sesión</b></span>
      </button>
    </div>
  );
}
