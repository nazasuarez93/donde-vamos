import type { Metadata } from 'next';
import Link from 'next/link';
import { BOT_URL } from '@/lib/bot';
import Ilus, { LogoTexto } from '@/components/Ilus';

export const metadata: Metadata = { title: 'Cómo usar el bot · ¿Dónde vamos?' };

const STEPS: { title: string; img: string; body: React.ReactNode }[] = [
  {
    title: 'Conectate una sola vez',
    img: '/img/saludo-transparente.png',
    body: (
      <>
        Cargá tu celular en <strong>Perfil</strong>. Después abrí <a href={BOT_URL} target="_blank" rel="noreferrer">@dondevamosbot</a> en Telegram, tocá{' '}
        <strong>Iniciar</strong> y <strong>Compartir mi número</strong>. Listo: ya te reconoce.
      </>
    ),
  },
  {
    title: 'Desde Google Maps',
    img: '/img/ventana.png',
    body: (
      <>
        Abrí el lugar en Maps, tocá <strong>Compartir</strong>, elegí <strong>Telegram</strong> y mandalo al chat de <strong>¿Dónde vamos?</strong>.
      </>
    ),
  },
  {
    title: 'Desde Instagram',
    img: '/img/ventana.png',
    body: (
      <>
        Lo que mejor funciona es compartir el <strong>perfil</strong> del lugar (tocá su nombre → ⋯ → Compartir). Si mandás una publicación, escribí el
        nombre del lugar al lado del link, porque Instagram no deja leer las publicaciones.
      </>
    ),
  },
  {
    title: 'Sin link',
    img: '/img/saludo-transparente.png',
    body: (
      <>
        Escribile el nombre y la ciudad, por ejemplo <em>“Manolo Mar del Plata”</em>, y lo busca en Google.
      </>
    ),
  },
  {
    title: 'Elegí la categoría',
    img: '/img/pareja.png',
    body: (
      <>
        El bot te muestra el lugar que encontró con botones: <strong>Desayuno, Almuerzo, Merienda, Cena o Evento</strong>. Tocás uno y aparece en la app con
        foto, dirección y horarios.
      </>
    ),
  },
];

export default function HowToPage() {
  return (
    <main className="app" style={{ paddingTop: 12 }}>
      <header className="topbar">
        <Link href="/" className="brand">
          <Ilus name="logo" alt="" />
          <span className="solo-carpinchos">¿Dónde vamos?</span>
          <LogoTexto className="solo-editorial sobre-lima" />
        </Link>
      </header>

      <h1 style={{ fontSize: 28, margin: '4px 0 6px' }}>Cómo usar el bot</h1>
      <p className="muted" style={{ marginTop: 0, fontSize: 15 }}>
        Guardá lugares desde Telegram en segundos, sin abrir la app.
      </p>
      <a className="btn btn-primario btn-bloque" href={BOT_URL} target="_blank" rel="noreferrer">Abrir @dondevamosbot</a>

      <ol className="howto">
        {STEPS.map((s, i) => (
          <li key={s.title} className="card howto-step">
            <span className="howto-num">{i + 1}</span>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: 19, marginBottom: 4 }}>{s.title}</h2>
              <p style={{ margin: 0, lineHeight: 1.5 }}>{s.body}</p>
            </div>
            <Ilus name={s.img} alt="" className="howto-img" />
          </li>
        ))}
      </ol>

      <section className="card section" style={{ padding: 18 }}>
        <h2 style={{ fontSize: 20 }}>Trucos</h2>
        <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
          <li>Sumá la categoría y etiquetas en el mismo mensaje: <em>link + “cena #cita”</em> y se guarda directo.</li>
          <li>Si estás en más de un grupo, con <strong>/grupo</strong> elegís dónde guarda.</li>
          <li>Con <strong>/app</strong> el bot te explica cómo tener la app en el celular.</li>
          <li>Cada persona puede guardar hasta 40 lugares por día con el bot.</li>
        </ul>
      </section>

      <section className="section">
        <h2 style={{ fontSize: 20 }}>Miralo en 40 segundos</h2>
        <video className="howto-video" src="/video/tutorial.mp4" poster="/video/tutorial.jpg" controls playsInline preload="none" />
      </section>

      <div className="section">
        <Link className="btn btn-suave" href="/">Volver a la app</Link>
      </div>
    </main>
  );
}
