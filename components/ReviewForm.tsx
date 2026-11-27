'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Star } from './Stars';
import type { Review } from '@/lib/types';

export default function ReviewForm({ placeId, userId, review }: { placeId: string; userId: string; review: Review | null }) {
  const router = useRouter();
  const [rating, setRating] = useState<number | null>(review?.rating ?? null);
  const [ordered, setOrdered] = useState(review?.ordered ?? '');
  const [comment, setComment] = useState(review?.comment ?? '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('saving');
    const { error } = await createClient()
      .from('reviews')
      .upsert(
        { place_id: placeId, user_id: userId, rating, ordered: ordered.trim() || null, comment: comment.trim() || null },
        { onConflict: 'place_id,user_id' },
      );
    if (error) setState('error');
    else {
      setState('saved');
      router.refresh();
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend className="field" style={{ marginBottom: 4 }}>Tus estrellas</legend>
        <div className="stars" role="radiogroup" aria-label="Puntaje de 1 a 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className="star-btn"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
              onClick={() => setRating(rating === n ? null : n)}
            >
              <Star filled={rating !== null && n <= rating} size={32} />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">
        Qué pedimos / qué comimos
        <input className="input" value={ordered} onChange={(e) => setOrdered(e.target.value)} placeholder="Ej: medialunas y café con leche" />
      </label>
      <label className="field">
        Comentario
        <textarea className="textarea" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="¿Qué te pareció?" />
      </label>
      <button className="btn btn-primario" disabled={state === 'saving'}>
        {state === 'saving' ? 'Guardando…' : review ? 'Actualizar mi opinión' : 'Guardar mi opinión'}
      </button>
      {state === 'saved' && <p className="ok" role="status">¡Guardado!</p>}
      {state === 'error' && <p className="error" role="alert">No se pudo guardar. Probá de nuevo.</p>}
    </form>
  );
}
