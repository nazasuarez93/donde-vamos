'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Ilus from '@/components/Ilus';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== repeat) {
      setError('Las dos contraseñas no coinciden.');
      return;
    }
    setSaving(true);
    setError(null);
    const { error } = await createClient().auth.updateUser({ password });
    setSaving(false);
    if (error) {
      setError(
        error.message.includes('should be')
          ? 'La contraseña tiene que tener al menos 6 caracteres.'
          : 'No se pudo cambiar la contraseña. Pedí un link nuevo desde el login.',
      );
      return;
    }
    router.replace('/');
    router.refresh();
  }

  return (
    <main className="app" style={{ paddingBottom: 40 }}>
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 28 }}>
        <Ilus name="logo" alt="Logo de ¿Dónde vamos?" style={{ width: 160, height: 160 }} />
      </div>
      <div className="card" style={{ padding: 20, marginTop: 16 }}>
        <h1 style={{ fontSize: 24, marginBottom: 14 }}>Elegí tu nueva contraseña</h1>
        <form className="form" onSubmit={onSubmit}>
          <label className="field">
            Nueva contraseña
            <input className="input" type={show ? 'text' : 'password'} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          </label>
          <label className="field">
            Repetila
            <input className="input" type={show ? 'text' : 'password'} required minLength={6} value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          </label>
          <label className="row" style={{ fontWeight: 600, fontSize: 14 }}>
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} style={{ width: 20, height: 20 }} />
            Mostrar contraseña
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-primario btn-bloque" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar y entrar'}
          </button>
        </form>
      </div>
    </main>
  );
}
