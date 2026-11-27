import { getSession } from '@/lib/session';
import NotMember from '@/components/NotMember';
import Topbar from '@/components/Topbar';
import BottomNav from '@/components/BottomNav';
import ProfileForm from '@/components/ProfileForm';
import SignOutButton from '@/components/SignOutButton';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const { user, profile, isMember } = await getSession();
  if (!isMember || !profile) return <NotMember email={user.email} />;
  return (
    <main className="app">
      <Topbar />
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Tu perfil</h1>
      <p className="muted" style={{ marginTop: 0 }}>{user.email}</p>
      <div className="card" style={{ padding: 18 }}>
        <ProfileForm profile={profile} />
      </div>
      <div className="section">
        <SignOutButton />
      </div>
      <BottomNav active="perfil" />
    </main>
  );
}
