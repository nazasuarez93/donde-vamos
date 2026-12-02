'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { LogoTexto } from '@/components/Ilus';
import Pini from '@/components/Pini';
import Icono from '@/components/Icono';

type Mode = 'ingresar' | 'crear' | 'recuperar';

const noAuto = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false } as const;

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('ingresar');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('modo') === 'crear') setMode('crear');
    if (params.get('error') === 'link') {
      setError('El link del mail venció o ya se usó. Pedí uno nuevo.');
    }
  }, []);

  function change(next: Mode) {
    setMode(next);
    setError(null);
    setInfo(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    const supabase = createClient();
    const cleanEmail = email.trim().toLowerCase();
    const rawNext = new URLSearchParams(window.location.search).get('next') ?? '/';
    const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/';
    const callback = `${window.location.origin}/auth/callback`;
    try {
      if (mode === 'ingresar') {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        router.replace(next);
        router.refresh();
      } else if (mode === 'crear') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { display_name: name.trim() || undefined }, emailRedirectTo: `${callback}?next=${encodeURIComponent(next)}` },
        });
        if (error) throw error;
        if (data.session) {
          router.replace(next);
          router.refresh();
        } else {
          setInfo('Te mandamos un mail para confirmar la cuenta. Abrilo en este mismo dispositivo.');
          setMode('ingresar');
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${callback}?next=/restablecer`,
        });
        if (error) throw error;
        setInfo('Listo. Te mandamos un mail con un link para elegir una contraseña nueva. Abrilo en este mismo dispositivo.');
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
              : msg.includes('rate limit') || msg.includes('seconds')
                ? 'Esperá un minuto antes de pedir otro mail.'
                : msg,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app" style={{ paddingBottom: 40 }}>
      <div className="solo-carpinchos" style={{ flexDirection: 'column', alignItems: 'center', gap: 6, paddingTop: 28 }}>
        <img src="/img/logo.png" alt="Logo de ¿Dónde vamos?" style={{ width: 200, height: 200, margin: '0 auto' }} />
      </div>
      <div className="solo-editorial login-bento">
        <div className="logo-editorial logo-grande">
          <Pini style={{ width: 120 }} title="Pini" />
          <h1 style={{ margin: 0 }}>
            <LogoTexto />
          </h1>
        </div>
        <div className="login-fila">
          <p className="bento bento-lima lema">
            Pinneá,
            <br />
            Armá,
            <br />
            <span className="lema-corchete">[Salí.]</span>
          </p>
          <div className="bento bento-lila stickers" aria-hidden="true">
            <span className="sticker" style={{ background: '#D8E036', transform: 'rotate(-8deg)' }}><Icono name="pin" /></span>
            <span className="sticker" style={{ transform: 'rotate(6deg)' }}><Icono name="cubiertos" /></span>
            <span className="sticker" style={{ transform: 'rotate(4deg)' }}><Icono name="entrada" /></span>
            <span className="sticker" style={{ background: '#D8E036', transform: 'rotate(-6deg)' }}><Icono name="marcador" /></span>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 20, marginTop: 16 }}>
        {mode === 'recuperar' ? (
          <h1 style={{ fontSize: 22, marginBottom: 6 }}>Recuperar contraseña</h1>
        ) : (
          <div className="tabs" role="group" aria-label="Elegí una opción" style={{ marginBottom: 16 }}>
            <button type="button" className="tab" aria-pressed={mode === 'ingresar'} onClick={() => change('ingresar')} style={{ flex: 1 }}>
              Ingresar
            </button>
            <button type="button" className="tab" aria-pressed={mode === 'crear'} onClick={() => change('crear')} style={{ flex: 1 }}>
              Crear cuenta
            </button>
          </div>
        )}

        <form className="form" onSubmit={onSubmit}>
          {mode === 'recuperar' && (
            <p className="muted" style={{ margin: 0 }}>Escribí tu mail y te mandamos un link para elegir una contraseña nueva.</p>
          )}
          {mode === 'crear' && (
            <label className="field">
              Tu nombre
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Cómo te ve el otro" autoComplete="given-name" />
            </label>
          )}
          <label className="field">
            Mail
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" {...noAuto} />
          </label>
          {mode !== 'recuperar' && (
            <>
              <label className="field">
                Contraseña
                <input
                  className="input"
                  type={show ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'ingresar' ? 'current-password' : 'new-password'}
                  {...noAuto}
                />
              </label>
              <label className="row" style={{ fontWeight: 600, fontSize: 14 }}>
                <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} style={{ width: 20, height: 20 }} />
                Mostrar contraseña
              </label>
            </>
          )}

          {error && <p className="error" role="alert">{error}</p>}
          {info && <p className="ok" role="status">{info}</p>}

          <button className="btn btn-primario btn-bloque" disabled={loading}>
            {loading
              ? 'Un momento…'
              : mode === 'ingresar'
                ? '¡Vamos!'
                : mode === 'crear'
                  ? 'Crear cuenta'
                  : 'Mandarme el link'}
          </button>

          {mode === 'ingresar' && (
            <button type="button" className="btn btn-suave btn-chico" onClick={() => change('recuperar')} style={{ alignSelf: 'center' }}>
              ¿Te olvidaste la contraseña?
            </button>
          )}
          {mode === 'recuperar' && (
            <button type="button" className="btn btn-suave btn-chico" onClick={() => change('ingresar')} style={{ alignSelf: 'center' }}>
              Volver a ingresar
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
