'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Icono from './Icono';

/** Vuelve a mostrar la presentación, la guía y los primeros pasos. */
export default function VerGuiaDeNuevo() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function reiniciar() {
    setBusy(true);
    try {
      sessionStorage.removeItem('dv-intro');
      sessionStorage.removeItem('dv-guia');
    } catch {}
    const supabase = createClient();
    const { data } = await supabase.auth.getClaims();
    const id = data?.claims?.sub;
    if (id) await supabase.from('profiles').update({ intro_vista_at: null, guia_vista_at: null, pasos_ocultos_at: null }).eq('id', id);
    router.push('/');
    router.refresh();
  }
  return (
    <button type="button" className="fila" onClick={reiniciar} disabled={busy}>
      <span className="fila-ico" style={{ background: 'var(--superficie)' }}><Icono name="ayuda" size={19} /></span>
      <span className="fila-txt">
        <b>Ver la guía de nuevo</b>
        <small>La presentación y los primeros pasos</small>
      </span>
      <Icono name="chev" size={18} className="fila-chev" />
    </button>
  );
}
