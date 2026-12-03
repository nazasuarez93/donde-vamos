import Link from 'next/link';
import Ilus, { LogoTexto } from '@/components/Ilus';
import PinPinTocable from '@/components/PinPinTocable';
import GroupSwitcher from '@/components/GroupSwitcher';
import type { Group } from '@/lib/types';

type Props = {
  backHref?: string;
  backLabel?: string;
  groupName?: string;
  /** Solo en el inicio: muestra "Hola, …" y "¿Dónde vamos hoy?" en lugar del nombre de la app. */
  greetName?: string | null;
  /** Inicio: grupos de la persona, para cambiar desde el saludo. */
  groups?: Group[];
  groupId?: string;
  /** Título de la pantalla en lugar del nombre de la app: [texto, parte resaltada]. */
  titulo?: [string, string];
  /** Línea chica debajo del título. */
  bajada?: string;
  /** Nombre de la sección, arriba del título (como el "Hola, …" del inicio). */
  seccion?: string;
};

export default function Topbar({ backHref, backLabel = 'Volver', groupName, greetName, titulo, bajada, groups, groupId, seccion }: Props) {
  if (titulo && !backHref) {
    return (
      <header className="topbar topbar-saludo topbar-titulo topbar-pin-der">
        <Ilus name="logo" className="saludo-logo solo-carpinchos" alt="" />
        <PinPinTocable width={104} className="saludo-pini solo-editorial" />
        <div className="saludo-textos">
          {seccion && <span className="saludo-hola">{seccion}</span>}
          <h1 className="titulo-hoy">
            {titulo[0]} <span className="hoy-resaltado">{titulo[1]}</span>
          </h1>
          {bajada && <span className="titulo-bajada">{bajada}</span>}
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
    );
  }
  if (greetName !== undefined && !backHref) {
    const first = greetName?.trim().split(/\s+/)[0];
    return (
      <>
      <header className="topbar topbar-saludo solo-carpinchos">
        <Ilus name="logo" className="saludo-logo" alt="¿Dónde vamos?" />
        <div className="saludo-textos">
          <span className="saludo-hola">{first ? `Hola, ${first}` : '¡Hola!'}</span>
          <h1 className="saludo-pregunta">¿Dónde vamos <span className="marca-corchete">hoy?</span></h1>
          {groupName && groupId && groups && groups.length > 0 ? (
            <GroupSwitcher current={{ id: groupId, name: groupName }} groups={groups} />
          ) : groupName ? (
            <Link href="/perfil" className="saludo-grupo" title="Cambiar de grupo o invitar">
              con <strong>{groupName}</strong>
            </Link>
          ) : null}
        </div>
      </header>
      <header className="topbar topbar-saludo topbar-edi solo-editorial">
        <PinPinTocable width={104} className="saludo-pini" />
        <div className="saludo-textos">
          <span className="saludo-hola">{first ? `Hola, ${first}` : '¡Hola!'}</span>
          <h1 className="titulo-hoy">
            ¿dónde vamos <span className="hoy-resaltado">hoy?</span>
          </h1>
          {groupName && groupId && groups && groups.length > 0 ? (
            <GroupSwitcher current={{ id: groupId, name: groupName }} groups={groups} />
          ) : groupName ? (
            <Link href="/perfil" className="saludo-grupo" title="Cambiar de grupo o invitar">
              con <strong>{groupName}</strong>
            </Link>
          ) : null}
        </div>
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
