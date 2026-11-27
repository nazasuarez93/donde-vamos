'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Link = { token: string; is_active: boolean; include_reviews: boolean } | null;

export default function ShareLink({ collectionId, userId, link }: { collectionId: string; userId: string; link: Link }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);

  const url = link ? `${origin}/compartido/${link.token}` : '';

  async function create(includeReviews: boolean) {
    setBusy(true);
    await createClient().from('share_links').insert({ kind: 'collection', collection_id: collectionId, include_reviews: includeReviews, created_by: userId });
    setBusy(false);
    router.refresh();
  }

  async function setActive(active: boolean) {
    if (!link) return;
    setBusy(true);
    await createClient().from('share_links').update({ is_active: active }).eq('token', link.token);
    setBusy(false);
    router.refresh();
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: '¿Dónde vamos?', url });
        return;
      } catch {
        /* se canceló */
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!link) {
    return (
      <div className="form" style={{ gap: 10 }}>
        <p className="muted" style={{ margin: 0 }}>Quien abra el link ve los lugares y el mapa, sin cuenta. No puede editar nada.</p>
        <div className="row">
          <button type="button" className="btn btn-chico" disabled={busy} onClick={() => create(false)}>Crear link</button>
          <button type="button" className="btn btn-chico btn-suave" disabled={busy} onClick={() => create(true)}>Crear link con estrellas</button>
        </div>
      </div>
    );
  }

  return (
    <div className="form" style={{ gap: 10 }}>
      {link.is_active ? (
        <>
          <input className="input" readOnly value={url} aria-label="Link para compartir" onFocus={(e) => e.currentTarget.select()} style={{ fontSize: 13 }} />
          <div className="row">
            <button type="button" className="btn btn-chico" onClick={share}>{copied ? '¡Copiado!' : 'Compartir'}</button>
            <button type="button" className="btn btn-chico btn-peligro" disabled={busy} onClick={() => setActive(false)}>Desactivar link</button>
          </div>
          <p className="muted" style={{ margin: 0 }}>{link.include_reviews ? 'Muestra el promedio de estrellas.' : 'No muestra estrellas ni comentarios.'}</p>
        </>
      ) : (
        <div className="row">
          <span className="muted">El link está desactivado.</span>
          <button type="button" className="btn btn-chico" disabled={busy} onClick={() => setActive(true)}>Reactivar</button>
        </div>
      )}
    </div>
  );
}
