'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { pinpin } from '@/components/PinPinReaccion';
import { RSVP_LABEL, type RsvpResponse } from '@/lib/types';

/** Botones "Voy / Quizás / No puedo" de un plan. */
export function Rsvp({ eventId, actual }: { eventId: string; actual: RsvpResponse | null }) {
  const router = useRouter();
  const [resp, setResp] = useState<RsvpResponse | null>(actual);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function elegir(r: RsvpResponse) {
    const previa = resp;
    setResp(r);
    setGuardando(true);
    setError(null);
    const { error } = await createClient().from('event_attendees').upsert({ event_id: eventId, response: r }, { onConflict: 'event_id,user_id' });
    setGuardando(false);
    if (error) {
      setResp(previa);
      return setError('No se pudo guardar tu respuesta.');
    }
    if (r === 'voy' && previa !== 'voy') pinpin('pinneado', '¡Nos vemos ahí!');
    router.refresh();
  }

  return (
    <div className="form" style={{ gap: 8 }}>
      <div className="tabs rsvp" role="group" aria-label="¿Vas?">
        {(['voy', 'quizas', 'no'] as RsvpResponse[]).map((r) => (
          <button key={r} type="button" className="tab" aria-pressed={resp === r} disabled={guardando} onClick={() => elegir(r)}>
            {RSVP_LABEL[r]}
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

/** Compartir el plan por WhatsApp, Telegram, etc. (usa el menú del celular). */
export function CompartirPlan({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  async function compartir() {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ text: texto, url });
      await navigator.clipboard.writeText(`${texto}\n${url}`);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {}
  }
  return (
    <button type="button" className="btn btn-suave btn-chico" onClick={compartir}>
      {copiado ? '¡Copiado!' : 'Compartir'}
    </button>
  );
}

/** Borrar el plan, con un segundo toque para confirmar. */
export function BorrarPlan({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [seguro, setSeguro] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function borrar() {
    if (!seguro) return setSeguro(true);
    setBorrando(true);
    const { error } = await createClient().from('events').delete().eq('id', eventId);
    setBorrando(false);
    if (error) return setError('No se pudo borrar.');
    router.replace('/calendario');
    router.refresh();
  }
  return (
    <>
      <button type="button" className="btn btn-peligro btn-chico" onClick={borrar} disabled={borrando}>
        {seguro ? '¿Seguro? Tocá de nuevo para borrar' : 'Borrar plan'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}
