'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/types';

export default function ProfileForm({ profile, phone: initialPhone }: { profile: Profile; phone: string | null }) {
  const router = useRouter();
  const [name, setName] = useState(profile.display_name ?? '');
  const [phone, setPhone] = useState(initialPhone ?? '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error' | 'dup'>('idle');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('saving');
    const digits = phone.replace(/[^\d]/g, '');
    const { error } = await createClient()
      .from('profiles')
      .update({ display_name: name.trim() || null, whatsapp_phone: digits || null })
      .eq('id', profile.id);
    if (error) setState(error.code === '23505' ? 'dup' : 'error');
    else {
      setState('saved');
      router.refresh();
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label className="field">
        Tu nombre
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        Tu celular (para el bot)
        <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 5492231234567" />
        <span className="muted" style={{ fontWeight: 600 }}>Con código de país y sin el 15. El bot te reconoce por este número.</span>
      </label>
      <button className="btn btn-primario" disabled={state === 'saving'}>
        {state === 'saving' ? 'Guardando…' : 'Guardar'}
      </button>
      {state === 'saved' && <p className="ok" role="status">¡Guardado!</p>}
      {state === 'dup' && <p className="error" role="alert">Ese número ya está asociado a otra cuenta.</p>}
      {state === 'error' && <p className="error" role="alert">No se pudo guardar. Probá de nuevo.</p>}
    </form>
  );
}
