'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function AcceptInvite({ token, groupName }: { token: string; groupName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setBusy(true);
    setError(null);
    const { error } = await createClient().rpc('accept_invite', { p_token: token });
    setBusy(false);
    if (error) {
      setError(error.message.includes('grupo_lleno') ? 'Este grupo ya está completo.' : 'La invitación venció o ya no está activa.');
      return;
    }
    router.replace('/');
    router.refresh();
  }

  return (
    <div className="form" style={{ width: '100%' }}>
      <button type="button" className="btn btn-primario btn-bloque" disabled={busy} onClick={accept}>
        {busy ? 'Sumándote…' : `Sumarme a ${groupName}`}
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
