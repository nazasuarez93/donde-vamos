import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import AcceptInvite from '@/components/AcceptInvite';
import Ilus from '@/components/Ilus';

export const dynamic = 'force-dynamic';

/** Vista previa del link de invitación (WhatsApp, Telegram, etc.): con el nombre del grupo y Pin Pin. */
export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc('invite_info', { p_token: token });
  const grupo = (data as { group_name?: string } | null)?.group_name;
  const title = grupo ? `Sumate a “${grupo}” en ¿Dónde vamos?` : 'Te invitaron a ¿Dónde vamos?';
  const description = 'Guarden juntos los lugares a los que quieren ir y armen planes con el grupo.';
  return { title, description, openGraph: { title, description, images: [{ url: '/og.png?v=1', width: 1200, height: 630 }] } };
}

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const [{ data: info }, { data: auth }] = await Promise.all([
    supabase.rpc('invite_info', { p_token: token }),
    supabase.auth.getUser(),
  ]);
  const invite = info as { group_name: string; invited_by: string | null } | null;
  const next = encodeURIComponent(`/unirse/${token}`);

  return (
    <main className="app" style={{ paddingTop: 32 }}>
      <div className="empty card" style={{ marginTop: 24 }}>
        <Ilus name="logo" alt="¿Dónde vamos?" style={{ width: 160 }} />
        {invite ? (
          <>
            <h1 style={{ fontSize: 26 }}>Te invitaron a “{invite.group_name}”</h1>
            <p className="muted" style={{ fontSize: 15 }}>
              {invite.invited_by ? `${invite.invited_by} te invitó` : 'Te invitaron'} a guardar juntos los lugares a los que quieren ir.
            </p>
            {auth.user ? (
              <AcceptInvite token={token} groupName={invite.group_name} />
            ) : (
              <div className="form" style={{ width: '100%' }}>
                <Link className="btn btn-primario btn-bloque" href={`/login?modo=crear&next=${next}`}>Crear mi cuenta</Link>
                <Link className="btn btn-suave btn-bloque" href={`/login?next=${next}`}>Ya tengo cuenta</Link>
              </div>
            )}
          </>
        ) : (
          <>
            <h1 style={{ fontSize: 24 }}>Esta invitación no funciona</h1>
            <p className="muted">Puede que haya vencido o que la hayan desactivado. Pedile a quien te la pasó un link nuevo.</p>
            <Link className="btn" href="/">Ir a ¿Dónde vamos?</Link>
          </>
        )}
      </div>
    </main>
  );
}
