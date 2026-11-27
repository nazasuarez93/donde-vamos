'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Collection = { id: string; name: string };

export default function AddToCollection({
  placeId,
  collections,
  inCollections,
}: {
  placeId: string;
  collections: Collection[];
  inCollections: string[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const inSet = new Set(inCollections);
  const available = collections.filter((c) => !inSet.has(c.id));
  const current = collections.filter((c) => inSet.has(c.id));

  async function add() {
    if (!selected) return;
    setBusy(true);
    await createClient().from('collection_places').upsert({ collection_id: selected, place_id: placeId });
    setBusy(false);
    setSelected('');
    router.refresh();
  }

  async function remove(collectionId: string) {
    setBusy(true);
    await createClient().from('collection_places').delete().eq('collection_id', collectionId).eq('place_id', placeId);
    setBusy(false);
    router.refresh();
  }

  if (!collections.length) {
    return (
      <p className="muted" style={{ margin: 0 }}>
        No tienen colecciones todavía. <Link href="/colecciones">Crear una</Link>
      </p>
    );
  }

  return (
    <div className="form" style={{ gap: 10 }}>
      {current.length > 0 && (
        <div className="chips">
          {current.map((c) => (
            <span key={c.id} className="chip chip-cat" style={{ paddingRight: 4 }}>
              <Link href={`/colecciones/${c.id}`} style={{ textDecoration: 'none' }}>{c.name}</Link>
              <button
                type="button"
                onClick={() => remove(c.id)}
                disabled={busy}
                aria-label={`Sacar de ${c.name}`}
                style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0 4px', minHeight: 24, fontWeight: 700, color: 'var(--ciruela)' }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      {available.length > 0 && (
        <div className="row">
          <label className="sr-only" htmlFor={`col-${placeId}`}>Colección</label>
          <select id={`col-${placeId}`} className="select" value={selected} onChange={(e) => setSelected(e.target.value)} style={{ flex: '1 1 210px' }}>
            <option value="">Elegí una colección</option>
            {available.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button type="button" className="btn btn-chico" disabled={busy || !selected} onClick={add}>Sumar</button>
        </div>
      )}
    </div>
  );
}
