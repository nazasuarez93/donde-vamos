'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function NewCollectionForm({ userId }: { userId: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error } = await createClient()
      .from('collections')
      .insert({
        name: name.trim(),
        destination: destination.trim() || null,
        starts_on: start || null,
        ends_on: end || null,
        created_by: userId,
      })
      .select('id')
      .single();
    setBusy(false);
    if (error || !data) {
      setError('No se pudo crear la colección.');
      return;
    }
    router.push(`/colecciones/${data.id}`);
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label className="field">
        Nombre *
        <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Finde en Bariloche" />
      </label>
      <label className="field">
        Destino
        <input className="input" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Ciudad o zona" />
      </label>
      <div className="row">
        <label className="field" style={{ flex: '1 1 140px' }}>
          Desde
          <input className="input" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="field" style={{ flex: '1 1 140px' }}>
          Hasta
          <input className="input" type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primario" disabled={busy || !name.trim()}>
        {busy ? 'Creando…' : 'Crear colección'}
      </button>
    </form>
  );
}
