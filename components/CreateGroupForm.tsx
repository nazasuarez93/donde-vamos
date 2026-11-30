'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function CreateGroupForm({ submitLabel = 'Crear grupo' }: { submitLabel?: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const { error } = await createClient().rpc('create_group', { p_name: name.trim() });
    setBusy(false);
    if (error) {
      setError(error.message.includes('demasiados_grupos') ? 'Llegaste al máximo de 10 grupos.' : 'No se pudo crear el grupo. Probá de nuevo.');
      return;
    }
    router.replace('/');
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label className="field">
        Nombre del grupo
        <input className="input" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Naza y Ale, Las chicas, Familia" />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn btn-primario" disabled={busy || !name.trim()}>
        {busy ? 'Creando…' : submitLabel}
      </button>
    </form>
  );
}
