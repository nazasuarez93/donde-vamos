import Link from 'next/link';

export default function Topbar({ backHref, backLabel = 'Volver', groupName }: { backHref?: string; backLabel?: string; groupName?: string }) {
  return (
    <header className="topbar">
      {backHref ? (
        <Link href={backHref} className="back">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          {backLabel}
        </Link>
      ) : (
        <Link href="/" className="brand">
          <img src="/img/logo.png" alt="" />
          <span>¿Dónde vamos?</span>
        </Link>
      )}
      {groupName && (
        <Link href="/perfil" className="chip" style={{ fontSize: 13, padding: '6px 12px', textDecoration: 'none', maxWidth: '45%' }} title="Cambiar de grupo o invitar">
          {groupName}
        </Link>
      )}
    </header>
  );
}
