'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { PlaceStatus } from '@/lib/types';
import Ilus from '@/components/Ilus';
import { pinpin } from '@/components/PinPinReaccion';

export default function StatusToggle({ placeId, status, visitedOn }: { placeId: string; status: PlaceStatus; visitedOn: string | null }) {
  const router = useRouter();
  const [date, setDate] = useState(visitedOn ?? new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: PlaceStatus) {
    setSaving(true);
    setError(null);
    const { error } = await createClient()
      .from('places')
      .update({ status: next, visited_on: next === 'fuimos' ? date : null })
      .eq('id', placeId);
    setSaving(false);
    if (error) setError('No se pudo guardar. Probá de nuevo.');
    else {
      if (next === 'fuimos') pinpin('fuimos', '¡Anotado, ya fueron!');
      router.refresh();
    }
  }

  if (status === 'fuimos') {
    return (
      <div className="row spread">
        <span>
          <span className="chip chip-fuimos">¡Fuimos!</span>{' '}
          {visitedOn && <span className="muted">el {new Date(visitedOn + 'T12:00:00').toLocaleDateString('es-AR')}</span>}
        </span>
        <button type="button" className="btn btn-chico btn-suave" disabled={saving} onClick={() => save('pendiente')}>
          Volver a pendiente
        </button>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="form">
      <label className="field">
        ¿Cuándo fueron?
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <button type="button" className="btn btn-bloque" disabled={saving} onClick={() => save('fuimos')}>
        <Ilus name="corazon" alt="" style={{ width: 28, height: 28 }} />
        ¡Fuimos!
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
