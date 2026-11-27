'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Mode = 'ingresar' | 'crear';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('ingresar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    const supabase = createClient();
    try {
      if (mode === 'ingresar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace('/');
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name.trim() || undefined } },
        });
        if (error) throw error;
        if (data.session) {
          router.replace('/');
          router.refresh();
        } else {
          setInfo('Te mandamos un mail para confirmar la cuenta. Después volvé y entrá.');
          setMode('ingresar');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Algo salió mal';
      setError(
        msg.includes('Invalid login credentials')
          ? 'Mail o contraseña incorrectos.'
          : msg.includes('Email not confirmed')
            ? 'Todavía no confirmaste tu mail. Revisá tu bandeja de entrada.'
            : msg.includes('Password should be')
              ? 'La contraseña tiene que tener al menos 6 caracteres.'
              : msg,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app" style={{ paddingBottom: 40 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, paddingTop: 28 }}>
        <img src="/img/logo.png" alt="Logo de ¿Dónde vamos?" style={{ width: 200, height: 200 }} />
      </div>

      <div className="card" style={{ padding: 20, marginTop: 16 }}>
        <div className="tabs" role="group" aria-label="Elegí una opción" style={{ marginBottom: 16 }}>
          <button type="button" className="tab" aria-pressed={mode === 'ingresar'} onClick={() => setMode('ingresar')} style={{ flex: 1 }}>
            Ingresar
          </button>
          <button type="button" className="tab" aria-pressed={mode === 'crear'} onClick={() => setMode('crear')} style={{ flex: 1 }}>
            Crear cuenta
          </button>
        </div>

        <form className="form" onSubmit={onSubmit}>
          {mode === 'crear' && (
            <label className="field">
              Tu nombre
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Cómo te ve el otro" autoComplete="given-name" />
            </label>
          )}
          <label className="field">
            Mail
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="field">
            Contraseña
            <input
              className="input"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'ingresar' ? 'current-password' : 'new-password'}
            />
          </label>

          {error && <p className="error" role="alert">{error}</p>}
          {info && <p className="ok" role="status">{info}</p>}

          <button className="btn btn-primario btn-bloque" disabled={loading}>
            {loading ? 'Un momento…' : mode === 'ingresar' ? '¡Vamos!' : 'Crear cuenta'}
          </button>
        </form>
      </div>
    </main>
  );
}
