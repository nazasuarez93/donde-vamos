'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function DeleteCollection({ collectionId }: { collectionId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!confirming) {
    return (
      <button type="button" className="btn btn-chico btn-peligro" onClick={() => setConfirming(true)} style={{ alignSelf: 'flex-start' }}>
        Borrar colección
      </button>
    );
  }
  return (
    <span className="row">
      <span className="muted">Se borra la colección y su link. Los lugares quedan guardados.</span>
      <button
        type="button"
        className="btn btn-chico btn-peligro"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const { error } = await createClient().from('collections').delete().eq('id', collectionId);
          if (!error) {
            router.replace('/colecciones');
            router.refresh();
          } else setBusy(false);
        }}
      >
        Sí, borrar
      </button>
      <button type="button" className="btn btn-chico btn-suave" onClick={() => setConfirming(false)}>Cancelar</button>
    </span>
  );
}
