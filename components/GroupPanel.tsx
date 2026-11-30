'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { Group } from '@/lib/types';
import CreateGroupForm from './CreateGroupForm';

type Member = { id: string; name: string; role: 'admin' | 'miembro'; isMe: boolean };

type Props = {
  group: Group;
  groups: Group[];
  members: Member[];
  isAdmin: boolean;
  inviteToken: string | null;
};

export default function GroupPanel({ group, groups, members, isAdmin, inviteToken }: Props) {
  const router = useRouter();
  const [token, setToken] = useState(inviteToken);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(group.name);
  const [editing, setEditing] = useState(false);

  const inviteUrl = token && typeof window !== 'undefined' ? `${window.location.origin}/unirse/${token}` : null;

  async function createInvite() {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('group_invites')
      .insert({ group_id: group.id, created_by: user?.id })
      .select('token')
      .single();
    setBusy(false);
    if (error || !data) {
      setError('No se pudo crear la invitación.');
      return;
    }
    setToken(data.token);
  }

  async function share() {
    if (!inviteUrl) return;
    const text = `Sumate a "${group.name}" en ¿Dónde vamos? para guardar juntos los lugares a los que queremos ir 🐾`;
    if (navigator.share) {
      try {
        await navigator.share({ title: '¿Dónde vamos?', text, url: inviteUrl });
        return;
      } catch {
        /* canceló: copiamos */
      }
    }
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function revokeInvite() {
    if (!token) return;
    setBusy(true);
    await createClient().from('group_invites').update({ is_active: false }).eq('token', token);
    setBusy(false);
    setToken(null);
  }

  async function switchGroup(id: string) {
    if (id === group.id) return;
    setBusy(true);
    const { error } = await createClient().rpc('set_current_group', { p_group: id });
    setBusy(false);
    if (error) setError('No se pudo cambiar de grupo.');
    else {
      router.replace('/');
      router.refresh();
    }
  }

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const { error } = await createClient().from('groups').update({ name: name.trim() }).eq('id', group.id);
    setBusy(false);
    if (error) setError('No se pudo cambiar el nombre.');
    else {
      setEditing(false);
      router.refresh();
    }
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
    if (error) setError('No se pudo salir del grupo.');
    else {
      router.replace('/');
      router.refresh();
    }
  }

  return (
    <div className="form" style={{ gap: 16 }}>
      {editing ? (
        <form className="row" onSubmit={rename}>
          <label className="sr-only" htmlFor="nombre-grupo">Nombre del grupo</label>
          <input id="nombre-grupo" className="input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} style={{ flex: '1 1 180px' }} />
          <button className="btn btn-chico btn-primario" disabled={busy}>Guardar</button>
        </form>
      ) : (
        <div className="row spread">
          <h2 style={{ fontSize: 22 }}>{group.name}</h2>
          {isAdmin && (
            <button type="button" className="btn btn-chico btn-suave" onClick={() => setEditing(true)}>Cambiar nombre</button>
          )}
        </div>
      )}

      <div>
        <p className="muted" style={{ margin: '0 0 6px' }}>Integrantes</p>
        <div className="chips">
          {members.map((m) => (
            <span key={m.id} className="chip">
              {m.isMe ? `${m.name} (vos)` : m.name}
              {m.role === 'admin' ? ' · admin' : ''}
            </span>
          ))}
        </div>
      </div>

      <div>
        <p className="muted" style={{ margin: '0 0 8px' }}>Invitá a alguien con un link. Quien lo abra se suma a este grupo y ve sus lugares.</p>
        {token ? (
          <div className="form" style={{ gap: 10 }}>
            <input className="input" readOnly value={inviteUrl ?? ''} aria-label="Link de invitación" onFocus={(e) => e.currentTarget.select()} />
            <div className="row">
              <button type="button" className="btn btn-chico btn-primario" onClick={share}>{copied ? '¡Copiado!' : 'Compartir invitación'}</button>
              <button type="button" className="btn btn-chico btn-peligro" disabled={busy} onClick={revokeInvite}>Desactivar link</button>
            </div>
            <span className="muted">El link vence a los 30 días.</span>
          </div>
        ) : (
          <button type="button" className="btn btn-chico" disabled={busy} onClick={createInvite}>Crear link de invitación</button>
        )}
      </div>

      {groups.length > 1 && (
        <label className="field">
          Cambiar de grupo
          <select className="select" value={group.id} disabled={busy} onChange={(e) => switchGroup(e.target.value)}>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
          <span className="muted" style={{ fontWeight: 600 }}>La app y el bot guardan en el grupo que elijas acá.</span>
        </label>
      )}

      <details>
        <summary style={{ fontWeight: 700, cursor: 'pointer' }}>Crear otro grupo</summary>
        <div style={{ marginTop: 12 }}>
          <CreateGroupForm />
        </div>
      </details>

      {error && <p className="error">{error}</p>}

      <button type="button" className="btn btn-chico btn-peligro" disabled={busy} onClick={leave} style={{ alignSelf: 'flex-start' }}>
        Salir del grupo
      </button>
    </div>
  );
}
