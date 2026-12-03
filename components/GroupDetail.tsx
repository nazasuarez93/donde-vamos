'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Group } from '@/lib/types';
import Icono from './Icono';

type Member = { id: string; name: string; role: 'admin' | 'miembro'; isMe: boolean };

/** Pantalla de un grupo: invitar, integrantes, renombrar y salir. */
export default function GroupDetail({ group, members, isAdmin, inviteToken }: { group: Group; members: Member[]; isAdmin: boolean; inviteToken: string | null }) {
  const router = useRouter();
  const [token, setToken] = useState(inviteToken);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(group.name);
  const [editing, setEditing] = useState(false);
  const [origen, setOrigen] = useState('');
  useEffect(() => setOrigen(window.location.origin), []);
  const inviteUrl = token && origen ? `${origen}/unirse/${token}` : null;
  const ini = (n: string) => n.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  async function createInvite() {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const { data, error } = await supabase.from('group_invites').insert({ group_id: group.id, created_by: claims?.claims?.sub }).select('token').single();
    setBusy(false);
    if (error || !data) return setError('No se pudo crear la invitación.');
    setToken(data.token);
  }
  async function copy() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }
  async function share() {
    if (!inviteUrl) return;
    const text = `Sumate a "${group.name}" en ¿Dónde vamos? para guardar juntos los lugares a los que queremos ir`;
    if (navigator.share) {
      try {
        return await navigator.share({ title: '¿Dónde vamos?', text, url: inviteUrl });
      } catch {
        /* canceló */
      }
    }
    copy();
  }
  async function revokeInvite() {
    if (!token) return;
    setBusy(true);
    await createClient().from('group_invites').update({ is_active: false }).eq('token', token);
    setBusy(false);
    setToken(null);
  }
  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const { error } = await createClient().from('groups').update({ name: name.trim() }).eq('id', group.id);
    setBusy(false);
    if (error) return setError('No se pudo cambiar el nombre.');
    setEditing(false);
    router.refresh();
  }
  async function leave() {
    const alone = members.length === 1;
    const msg = alone
      ? `Sos la única persona en "${group.name}". Si salís, el grupo y todos sus lugares se borran para siempre. ¿Seguro?`
      : `¿Salir de "${group.name}"? Vas a dejar de ver sus lugares.`;
    if (!window.confirm(msg)) return;
    setBusy(true);
    const { error } = await createClient().rpc('leave_group', { p_group: group.id });
    setBusy(false);
    if (error) return setError('No se pudo salir del grupo.');
    router.replace('/perfil');
    router.refresh();
  }

  const yo = members.find((m) => m.isMe);
  return (
    <>
      {editing ? (
        <form className="row" onSubmit={rename} style={{ marginBottom: 8 }}>
          <label className="sr-only" htmlFor="nombre-grupo">Nombre del grupo</label>
          <input id="nombre-grupo" className="input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} style={{ flex: '1 1 180px' }} autoFocus />
          <button className="btn btn-chico btn-primario" disabled={busy}>Guardar</button>
        </form>
      ) : (
        <div className="row spread" style={{ flexWrap: 'nowrap' }}>
          <h1 className="pantalla-titulo">{group.name}</h1>
          {isAdmin && (
            <button type="button" className="boton-circulo" aria-label="Cambiar nombre del grupo" onClick={() => setEditing(true)}>
              <Icono name="lapiz" size={17} />
            </button>
          )}
        </div>
      )}
      <p className="muted" style={{ margin: '2px 0 16px' }}>
        {members.length} {members.length === 1 ? 'integrante' : 'integrantes'}
        {yo?.role === 'admin' ? ' · vos sos admin' : ''}
      </p>

      <section id="invitar" className="card invitar">
        <h2 style={{ fontSize: 17 }}>Invitar al grupo</h2>
        <p className="muted" style={{ margin: '4px 0 12px' }}>Quien abra el link se suma y ve los lugares. Vence en 30 días.</p>
        {token ? (
          <>
            <div className="link-invitacion">
              <span>{inviteUrl?.replace(/^https?:\/\//, '')}</span>
              <button type="button" className="boton-circulo" aria-label="Copiar link" onClick={copy}>
                <Icono name={copied ? 'check' : 'copiar'} size={16} />
              </button>
            </div>
            <div className="row" style={{ marginTop: 10, flexWrap: 'nowrap' }}>
              <button type="button" className="btn btn-primario btn-chico" style={{ flex: 1 }} onClick={share}>
                <Icono name="compartir" size={16} />
                {copied ? '¡Copiado!' : 'Compartir'}
              </button>
              <button type="button" className="btn btn-peligro btn-chico" disabled={busy} onClick={revokeInvite}>Desactivar</button>
            </div>
          </>
        ) : (
          <button type="button" className="btn btn-primario btn-chico" disabled={busy} onClick={createInvite}>
            <Icono name="enlace" size={16} />
            Crear link de invitación
          </button>
        )}
      </section>

      <section className="section">
        <h2 className="lista-titulo">Integrantes</h2>
        <ul className="lista-ajustes integrantes">
          {members.map((m, i) => (
            <li key={m.id} className="fila fila-quieta">
              <span className="fila-ico integrante-av" data-n={i % 3}>{ini(m.name)}</span>
              <span className="fila-txt"><b>{m.isMe ? `${m.name} (vos)` : m.name}</b></span>
              {m.role === 'admin' && (
                <span className="chip"><Icono name="corona" size={13} /> admin</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {error && <p className="error" role="alert">{error}</p>}

      <section className="section">
        <div className="lista-ajustes">
          <button type="button" className="fila" data-peligro="" onClick={leave} disabled={busy}>
            <span className="fila-ico" style={{ background: '#fde8e6' }}><Icono name="salir" size={19} /></span>
            <span className="fila-txt"><b>Salir del grupo</b></span>
          </button>
        </div>
      </section>
    </>
  );
}
