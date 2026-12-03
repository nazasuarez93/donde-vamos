import Link from 'next/link';
import Ilus, { LogoTexto } from '@/components/Ilus';
import Pini from '@/components/Pini';

type Props = {
  backHref?: string;
  backLabel?: string;
  groupName?: string;
  /** Solo en el inicio: muestra "Hola, …" y "¿Dónde vamos hoy?" en lugar del nombre de la app. */
  greetName?: string | null;
};

export default function Topbar({ backHref, backLabel = 'Volver', groupName, greetName }: Props) {
  if (greetName !== undefined && !backHref) {
    const first = greetName?.trim().split(/\s+/)[0];
    return (
      <>
      <header className="topbar topbar-saludo solo-carpinchos">
        <Ilus name="logo" className="saludo-logo" alt="¿Dónde vamos?" />
        <div className="saludo-textos">
          <span className="saludo-hola">{first ? `Hola, ${first}` : '¡Hola!'}</span>
          <h1 className="saludo-pregunta">¿Dónde vamos <span className="marca-corchete">hoy?</span></h1>
          {groupName && (
            <Link href="/perfil" className="saludo-grupo" title="Cambiar de grupo o invitar">
              con <strong>{groupName}</strong>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </Link>
          )}
        </div>
      </header>
      <header className="topbar topbar-fresca solo-editorial">
        <div className="fresca-fila">
          <Pini style={{ width: 46 }} className="saludo-pini" />
          {groupName ? (
            <Link href="/perfil" className="saludo-grupo fresca-grupo" title="Cambiar de grupo o invitar">
              <span className="fresca-hola">{first ? `Hola, ${first}` : '¡Hola!'} · con</span> <strong>{groupName}</strong>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </Link>
          ) : (
            <span className="fresca-hola">{first ? `Hola, ${first}` : '¡Hola!'}</span>
          )}
          <Link href="/lugares/nuevo" className="fresca-mas" aria-label="Pinnear lugar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
        </div>
        <h1 className="fresca-titulo">
          Encontrá tu
          <br />
          próximo plan
        </h1>
      </header>
      </>
    );
  }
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
          <Ilus name="logo" alt="" />
          <span className="solo-carpinchos">¿Dónde vamos?</span>
          <LogoTexto className="solo-editorial sobre-lima" />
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
