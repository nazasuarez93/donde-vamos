import Link from 'next/link';
import { BOT_URL } from '@/lib/bot';
import Ilus from '@/components/Ilus';

/** Tarjeta del inicio para quien todavía no conectó el bot. */
export default function BotHomeCard({ hasPhone }: { hasPhone: boolean }) {
  return (
    <div className="card bot-card" style={{ marginTop: 12 }}>
      <Ilus name="ventana" alt="" className="bot-card-img" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
        <strong style={{ fontSize: 16 }}>Guardá lugares sin abrir la app</strong>
        <span className="muted" style={{ fontSize: 13 }}>
          Mandale al bot de Telegram un link de Google Maps o Instagram y lo guarda solo.
        </span>
        <div className="row" style={{ gap: 8 }}>
          {hasPhone ? (
            <a className="btn btn-chico btn-primario" href={BOT_URL} target="_blank" rel="noreferrer">Abrir el bot</a>
          ) : (
            <Link className="btn btn-chico btn-primario" href="/perfil#bot">Conectar el bot</Link>
          )}
          <Link className="btn btn-chico btn-suave" href="/como-usar">¿Cómo funciona?</Link>
        </div>
      </div>
    </div>
  );
}
