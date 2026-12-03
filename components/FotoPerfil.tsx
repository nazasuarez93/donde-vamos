'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Icono from './Icono';

/** Achica la foto a 400px (cuadrada, recortada al centro) y la pasa a JPEG. */
async function achicar(archivo: File): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = mal;
      i.src = url;
    });
    const lado = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = c.height = 400;
    c.getContext('2d')!.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, 400, 400);
    return await new Promise<Blob>((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('sin_blob'))), 'image/jpeg', 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function FotoPerfil({ userId, foto, iniciales }: { userId: string; foto: string | null; iniciales: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [actual, setActual] = useState(foto);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function elegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) return setError('Elegí una imagen.');
    setSubiendo(true);
    setError(null);
    try {
      const blob = await achicar(archivo);
      const supabase = createClient();
      const ruta = `${userId}/foto-${Date.now()}.jpg`;
      const { error: errSubir } = await supabase.storage.from('avatars').upload(ruta, blob, { contentType: 'image/jpeg', upsert: false });
      if (errSubir) throw errSubir;
      const url = supabase.storage.from('avatars').getPublicUrl(ruta).data.publicUrl;
      const { error: errPerfil } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', userId);
      if (errPerfil) throw errPerfil;
      // Borra las fotos viejas para no acumular.
      const { data: viejas } = await supabase.storage.from('avatars').list(userId);
      const borrar = (viejas ?? []).map((f) => `${userId}/${f.name}`).filter((r) => r !== ruta);
      if (borrar.length) await supabase.storage.from('avatars').remove(borrar);
      setActual(url);
      router.refresh();
    } catch {
      setError('No se pudo subir la foto. Probá con otra.');
    }
    setSubiendo(false);
  }

  async function quitar() {
    setSubiendo(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', userId);
    if (!error) {
      const { data: viejas } = await supabase.storage.from('avatars').list(userId);
      if (viejas?.length) await supabase.storage.from('avatars').remove(viejas.map((f) => `${userId}/${f.name}`));
      setActual(null);
      router.refresh();
    } else setError('No se pudo sacar la foto.');
    setSubiendo(false);
  }

  return (
    <div className="foto-perfil">
      <button type="button" className="perfil-av perfil-av-grande foto-boton" onClick={() => input.current?.click()} disabled={subiendo} aria-label={actual ? 'Cambiar foto' : 'Subir foto'}>
        {actual ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={actual} alt="" />
        ) : (
          iniciales
        )}
        <span className="foto-camara" aria-hidden="true"><Icono name="lapiz" size={14} /></span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={elegir} />
      <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
        <button type="button" className="btn btn-chico btn-suave" onClick={() => input.current?.click()} disabled={subiendo}>
          {subiendo ? 'Subiendo…' : actual ? 'Cambiar foto' : 'Subir foto'}
        </button>
        {actual && (
          <button type="button" className="btn btn-chico btn-suave" onClick={quitar} disabled={subiendo}>Usar mis iniciales</button>
        )}
      </div>
      {error && <p className="error" role="alert" style={{ marginTop: 10 }}>{error}</p>}
    </div>
  );
}
