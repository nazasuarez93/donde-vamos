'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type Tag = { id: string; name: string };

export default function TagEditor({
  placeId,
  userId,
  tags,
  allTags,
}: {
  placeId: string;
  userId: string;
  tags: Tag[];
  allTags: Tag[];
}) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = new Set(tags.map((t) => t.id));
  const suggestions = allTags.filter((t) => !current.has(t.id));

  async function add(name: string) {
    const clean = name.trim().replace(/^#/, '');
    if (!clean) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    let tag = allTags.find((t) => t.name.toLowerCase() === clean.toLowerCase());
    if (!tag) {
      const { data, error } = await supabase.from('tags').insert({ name: clean, created_by: userId }).select('id, name').single();
      if (error || !data) {
        // Puede existir con otra mayúscula: la busco.
        const { data: found } = await supabase.from('tags').select('id, name').ilike('name', clean).maybeSingle();
        if (!found) {
          setBusy(false);
          setError('No se pudo crear la etiqueta.');
          return;
        }
        tag = found;
      } else tag = data;
    }
    const { error } = await supabase.from('place_tags').upsert({ place_id: placeId, tag_id: tag.id });
    setBusy(false);
    if (error) setError('No se pudo agregar la etiqueta.');
    else {
      setText('');
      router.refresh();
    }
  }

  async function remove(tagId: string) {
    setBusy(true);
    await createClient().from('place_tags').delete().eq('place_id', placeId).eq('tag_id', tagId);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="form" style={{ gap: 10 }}>
      {tags.length > 0 ? (
        <div className="chips">
          {tags.map((t) => (
            <span key={t.id} className="chip" style={{ paddingRight: 4 }}>
              #{t.name}
              <button
                type="button"
                onClick={() => remove(t.id)}
                disabled={busy}
                aria-label={`Quitar etiqueta ${t.name}`}
                style={{ border: 'none', background: 'none', cursor: 'pointer', padding: '0 4px', minHeight: 24, fontWeight: 700, color: 'var(--ciruela)' }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="muted" style={{ margin: 0 }}>Todavía sin etiquetas.</p>
      )}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          add(text);
        }}
      >
        <label className="sr-only" htmlFor={`tag-${placeId}`}>Nueva etiqueta</label>
        <input id={`tag-${placeId}`} className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ej: para una cita" list={`tags-${placeId}`} style={{ flex: '1 1 160px' }} />
        <datalist id={`tags-${placeId}`}>
          {suggestions.map((t) => (
            <option key={t.id} value={t.name} />
          ))}
        </datalist>
        <button className="btn btn-chico" disabled={busy || !text.trim()}>Agregar</button>
      </form>
      {suggestions.length > 0 && (
        <div className="chips">
          {suggestions.slice(0, 8).map((t) => (
            <button key={t.id} type="button" className="chip" onClick={() => add(t.name)} disabled={busy} style={{ cursor: 'pointer', minHeight: 32 }}>
              + {t.name}
            </button>
          ))}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
