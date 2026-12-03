'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Estado = 'nuevo' | 'revisando' | 'resuelto';

/** Cambiar el estado de un reporte o borrarlo (solo admin). */
export default function ReporteAcciones({ id, estado }: { id: string; estado: Estado }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [seguro, setSeguro] = useState(false);
  async function cambiar(nuevo: Estado) {
    setBusy(true);
    await createClient().from('error_reports').update({ status: nuevo, resolved_at: nuevo === 'resuelto' ? new Date().toISOString() : null }).eq('id', id);
    setBusy(false);
    router.refresh();
  }
  async function borrar() {
    if (!seguro) return setSeguro(true);
    setBusy(true);
    await createClient().from('error_reports').delete().eq('id', id);
    setBusy(false);
    router.refresh();
  }
  return (
    <div className="row" style={{ gap: 6 }}>
      {estado !== 'revisando' && estado !== 'resuelto' && (
        <button type="button" className="btn btn-chico btn-suave" disabled={busy} onClick={() => cambiar('revisando')}>Lo estoy viendo</button>
      )}
      {estado !== 'resuelto' ? (
        <button type="button" className="btn btn-chico btn-primario" disabled={busy} onClick={() => cambiar('resuelto')}>Resuelto</button>
      ) : (
        <button type="button" className="btn btn-chico btn-suave" disabled={busy} onClick={() => cambiar('nuevo')}>Reabrir</button>
      )}
      <button type="button" className="btn btn-chico btn-peligro" disabled={busy} onClick={borrar}>{seguro ? '¿Seguro?' : 'Borrar'}</button>
    </div>
  );
}
