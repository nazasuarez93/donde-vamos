import type { Metadata } from 'next';
import Ilus, { LogoTexto } from '@/components/Ilus';

export const metadata: Metadata = { title: 'Política de privacidad · ¿Dónde vamos?' };

export default function PrivacyPage() {
  return (
    <main className="app" style={{ paddingBottom: 48 }}>
      <header className="topbar">
        <span className="brand">
          <Ilus name="logo" alt="" />
          <span className="solo-carpinchos">¿Dónde vamos?</span>
          <LogoTexto className="solo-editorial sobre-lima" />
        </span>
      </header>
      <article className="card" style={{ padding: 22, lineHeight: 1.6 }}>
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>Política de privacidad</h1>
        <p className="muted" style={{ marginTop: 0 }}>Última actualización: 30 de noviembre de 2026</p>

        <h2 style={{ fontSize: 19, marginTop: 18 }}>Qué es ¿Dónde vamos?</h2>
        <p>
          ¿Dónde vamos? es una aplicación para que grupos de personas (parejas, amigos, familias) guarden lugares que quieren
          visitar (restaurantes, cafés, eventos) y los califiquen. Cada grupo solo ve sus propios lugares. No se usa con fines
          comerciales.
        </p>

        <h2 style={{ fontSize: 19, marginTop: 18 }}>Qué datos guardamos</h2>
        <ul>
          <li>Datos de la cuenta: nombre, mail y número de celular de cada persona, y los grupos a los que pertenece.</li>
          <li>Los lugares que cada miembro guarda, con sus puntajes, comentarios y etiquetas.</li>
          <li>Los mensajes que cada persona le envía al bot de Telegram para guardar un lugar (texto y links).</li>
        </ul>

        <h2 style={{ fontSize: 19, marginTop: 18 }}>Cómo los usamos</h2>
        <p>
          Solo para el funcionamiento de la app: identificar a quién envía un lugar, guardarlo y mostrarlo. Para identificar
          un lugar usamos Google Places y, en el caso de publicaciones de Instagram, la API de Claude (Anthropic), a los que se
          envía únicamente el texto o el link necesarios. No vendemos ni compartimos datos con terceros con otros fines.
        </p>

        <h2 style={{ fontSize: 19, marginTop: 18 }}>Dónde se guardan</h2>
        <p>En una base de datos de Supabase. Cada grupo solo puede ver sus propios lugares, opiniones y colecciones, y el número de celular de cada persona solo lo ve ella.</p>

        <h2 id="eliminar" style={{ fontSize: 19, marginTop: 18 }}>Cómo eliminar tus datos</h2>
        <p>
          Podés borrar cualquier lugar desde la app, y si salís de un grupo en el que no queda nadie más, se borran todos sus datos. Para eliminar tu cuenta y todos tus datos, escribinos a{' '}
          <a href="mailto:suareznazarena93@gmail.com">suareznazarena93@gmail.com</a> y los borramos en un plazo de 30 días.
        </p>
      </article>
    </main>
  );
}
