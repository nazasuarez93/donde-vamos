import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="app">
      <div className="empty card" style={{ marginTop: 48 }}>
        <img src="/img/ventana.png" alt="" />
        <h1 style={{ fontSize: 24 }}>No encontramos ese lugar</h1>
        <Link href="/" className="btn btn-primario">Volver a la lista</Link>
      </div>
    </main>
  );
}
