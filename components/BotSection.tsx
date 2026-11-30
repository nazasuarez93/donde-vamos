import Link from 'next/link';
import { BOT_URL, type BotStatus } from '@/lib/bot';

/** Sección "Bot de Telegram" del Perfil: estado y qué falta para conectarlo. */
export default function BotSection({ status }: { status: BotStatus }) {
  return (
    <div id="bot" className="form" style={{ gap: 12 }}>
      <div className="row spread">
        <h2 style={{ fontSize: 20 }}>Bot de Telegram</h2>
        <span className={`chip ${status.linked ? 'chip-fuimos' : 'chip-instagram'}`}>{status.linked ? 'Conectado' : 'Sin conectar'}</span>
      </div>
      {status.linked ? (
        <p className="muted" style={{ margin: 0 }}>
          Ya te reconoce. Mandale links de Google Maps o Instagram, o el nombre y la ciudad de un lugar. Con <strong>/grupo</strong> elegís en qué grupo guarda y con <strong>/app</strong> ves cómo instalar la app.
        </p>
      ) : status.has_phone ? (
        <p className="muted" style={{ margin: 0 }}>
          Abrí el bot, tocá <strong>Iniciar</strong> y después <strong>Compartir mi número</strong>. Tiene que ser el mismo celular que cargaste abajo.
        </p>
      ) : (
        <p className="muted" style={{ margin: 0 }}>
          Primero cargá tu celular acá abajo: el bot te reconoce por ese número. Después abrí el bot y tocá <strong>Compartir mi número</strong>.
        </p>
      )}
      <div className="row">
        <a className="btn btn-chico btn-primario" href={BOT_URL} target="_blank" rel="noreferrer">Abrir @dondevamosbot</a>
        <Link className="btn btn-chico btn-suave" href="/como-usar">Cómo usarlo</Link>
      </div>
    </div>
  );
}
