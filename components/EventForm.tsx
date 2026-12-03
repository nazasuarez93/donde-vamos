'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { aIso, hhmm, hoy, ymd } from '@/lib/fechas';
import { pinpin } from '@/components/PinPinReaccion';
import type { CategoryId, GroupEvent } from '@/lib/types';

type LugarOpcion = { id: string; name: string; city: string | null; category_id: CategoryId | null };

/** Crear o editar un plan del grupo. */
export default function EventForm({
  lugares,
  evento,
  diaInicial,
  lugarInicial,
}: {
  lugares: LugarOpcion[];
  evento?: GroupEvent;
  diaInicial?: string;
  lugarInicial?: string;
}) {
  const router = useRouter();
  const lugarPre = lugares.find((l) => l.id === (evento?.place_id ?? lugarInicial));
  const [titulo, setTitulo] = useState(evento?.title ?? (lugarPre ? `Salida a ${lugarPre.name}` : ''));
  const [fecha, setFecha] = useState(evento ? ymd(evento.starts_at) : diaInicial ?? hoy());
  const [hora, setHora] = useState(evento ? hhmm(evento.starts_at) : '21:00');
  const [horaFin, setHoraFin] = useState(evento?.ends_at ? hhmm(evento.ends_at) : '');
  const [lugar, setLugar] = useState(lugarPre?.id ?? '');
  const [notas, setNotas] = useState(evento?.notes ?? '');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!titulo.trim()) return setError('Ponele un nombre al plan.');
    if (!fecha || !hora) return setError('Elegí el día y la hora.');
    if (horaFin && horaFin < hora) return setError('La hora de fin tiene que ser después de la de inicio.');
    setGuardando(true);
    setError(null);
    const supabase = createClient();
    const valores = {
      title: titulo.trim(),
      starts_at: aIso(fecha, hora),
      ends_at: horaFin ? aIso(fecha, horaFin) : null,
      place_id: lugar || null,
      notes: notas.trim() || null,
    };
    const guardar = () =>
      evento
        ? supabase.from('events').update(valores).eq('id', evento.id).select('id').single()
        : supabase.from('events').insert(valores).select('id').single();
    let res = await guardar();
    if (res.error || !res.data) {
      // Un reintento automático: en el celu a veces se corta la conexión o vence la sesión.
      await supabase.auth.refreshSession().catch(() => null);
      res = await guardar();
    }
    if (res.error || !res.data) {
      setGuardando(false);
      const sinRed = typeof navigator !== 'undefined' && !navigator.onLine;
      return setError(sinRed ? 'Parece que no tenés conexión. Probá de nuevo en un ratito.' : `No se pudo guardar el plan. Probá de nuevo.${res.error?.message ? ` (${res.error.message})` : ''}`);
    }
    if (!evento) {
      // Quien arma el plan, va.
      await supabase.from('event_attendees').upsert({ event_id: res.data.id, response: 'voy' }, { onConflict: 'event_id,user_id' });
      pinpin('pinneado', '¡Plan armado!');
      // Avisar al resto del grupo por Telegram (no frena si falla)
      supabase.functions.invoke('avisos-planes', { body: { tipo: 'nuevo', event_id: res.data.id } }).catch(() => {});
    }
    router.replace(`/calendario/${res.data.id}`);
    router.refresh();
  }

  return (
    <form className="form" onSubmit={guardar}>
      <label className="field">
        ¿Qué plan es?
        <input className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} placeholder="Ej: Cena de cumple, Feria del finde" required />
      </label>
      <label className="field">
        Día
        <input className="input" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
      </label>
      <div className="form-par">
        <label className="field">
          Desde
          <input className="input" type="time" value={hora} onChange={(e) => setHora(e.target.value)} required />
        </label>
        <label className="field">
          Hasta (opcional)
          <input className="input" type="time" value={horaFin} onChange={(e) => setHoraFin(e.target.value)} />
        </label>
      </div>
      <label className="field">
        Lugar (opcional)
        <select className="select" value={lugar} onChange={(e) => setLugar(e.target.value)}>
          <option value="">Sin lugar por ahora</option>
          {lugares.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
              {l.city ? ` · ${l.city}` : ''}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        ¿Qué hacemos? (opcional)
        <textarea className="textarea" value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={1000} placeholder="Ej: choris a la parri, cada uno lleva su bebida" />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primario btn-bloque" disabled={guardando}>
        {guardando ? 'Guardando…' : evento ? 'Guardar cambios' : 'Armar plan'}
      </button>
    </form>
  );
}
