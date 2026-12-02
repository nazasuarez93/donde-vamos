import Link from 'next/link';
import Ilus from '@/components/Ilus';

export default function NotFound() {
  return (
    <main className="app">
      <div className="empty card" style={{ marginTop: 48 }}>
        <Ilus name="ventana" alt="" />
        <h1 style={{ fontSize: 24 }}>No encontramos ese lugar</h1>
        <Link href="/" className="btn btn-primario">Volver a la lista</Link>
      </div>
    </main>
  );
}
