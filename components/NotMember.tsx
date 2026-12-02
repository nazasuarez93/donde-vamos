import SignOutButton from './SignOutButton';
import Ilus from '@/components/Ilus';

export default function NotMember({ email }: { email?: string | null }) {
  return (
    <main className="app">
      <div className="empty card" style={{ marginTop: 48 }}>
        <Ilus name="ventana" alt="" />
        <h1 style={{ fontSize: 24 }}>Tu cuenta todavía no está habilitada</h1>
        <p className="muted">
          {email ? `Entraste como ${email}. ` : ''}Esta app es solo para los miembros habilitados. Si es un error, avisale a
          quien administra ¿Dónde vamos?
        </p>
        <SignOutButton />
      </div>
    </main>
  );
}
