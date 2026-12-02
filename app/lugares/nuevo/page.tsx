import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import PlaceForm from '@/components/PlaceForm';
import Link from 'next/link';
import { BOT_URL } from '@/lib/bot';
import Ilus from '@/components/Ilus';

export const dynamic = 'force-dynamic';

export default async function NewPlacePage() {
  const { user, isMember } = await getSession();
  if (!isMember) return <NotMember email={user.email} />;
  return (
    <main className="app">
      <Topbar backHref="/" backLabel="Lugares" />
      <h1 style={{ fontSize: 28, marginBottom: 14 }}>Agregar un lugar</h1>
      <div className="card bot-card" style={{ marginBottom: 14 }}>
        <Ilus name="saludo-transparente" alt="" className="bot-card-img" style={{ width: 70 }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
          <strong>¿Lo viste en Maps o Instagram?</strong>
          <span className="muted">Es más rápido compartírselo al bot de Telegram: lo encuentra y lo guarda solo.</span>
          <div className="row" style={{ gap: 8 }}>
            <a className="btn btn-chico btn-primario" href={BOT_URL} target="_blank" rel="noreferrer">Abrir el bot</a>
            <Link className="btn btn-chico btn-suave" href="/como-usar">Cómo usarlo</Link>
          </div>
        </div>
      </div>
      <div className="card" style={{ padding: 18 }}>
        <PlaceForm userId={user.id} />
      </div>
      <BottomNav active="agregar" />
    </main>
  );
}
