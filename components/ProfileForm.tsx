'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/lib/types';
import { formatPhone, normalizePhone } from '@/lib/phone';

export default function ProfileForm({ profile, phone: initialPhone }: { profile: Profile; phone: string | null }) {
  const router = useRouter();
  const [name, setName] = useState(profile.display_name ?? '');
  const [phone, setPhone] = useState(initialPhone ? formatPhone(normalizePhone(initialPhone)) : '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error' | 'dup' | 'short'>('idle');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('saving');
    const digits = normalizePhone(phone);
    if (digits && digits.length < 10) {
      setState('short');
      return;
    }
    const { error } = await createClient()
      .from('profiles')
      .update({ display_name: name.trim() || null, whatsapp_phone: digits || null })
      .eq('id', profile.id);
    if (error) setState(error.code === '23505' ? 'dup' : 'error');
    else {
      setState('saved');
      if (digits) setPhone(formatPhone(digits));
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
        <input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 223 581-8632" autoComplete="tel" />
        <span className="muted" style={{ fontWeight: 600 }}>
          Con código de área, como lo escribas (con o sin 0 y 15). Si no es de Argentina, empezá con + y el código de país. El bot te reconoce por este número.
        </span>
      </label>
      <button className="btn btn-primario" disabled={state === 'saving'}>
        {state === 'saving' ? 'Guardando…' : 'Guardar'}
      </button>
      {state === 'saved' && <p className="ok" role="status">¡Guardado!{phone ? ` Tu celular quedó como ${phone}.` : ''}</p>}
      {state === 'short' && <p className="error" role="alert">Ese número parece incompleto. Poné el código de área y el número, ej: 223 581-8632.</p>}
      {state === 'dup' && <p className="error" role="alert">Ese número ya está asociado a otra cuenta.</p>}
      {state === 'error' && <p className="error" role="alert">No se pudo guardar. Probá de nuevo.</p>}
    </form>
  );
}
