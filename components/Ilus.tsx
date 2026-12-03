import Pini, { type PinPinAccion } from './Pini';
import Icono from './Icono';

/** [¿DÓNDE VAMOS?] en mayúscula, con DÓNDE resaltado. */
export function LogoTexto({ className }: { className?: string }) {
  return (
    <span className={['logo-texto', className].filter(Boolean).join(' ')}>
      <span className="logo-corchete">[</span>¿<span className="logo-donde">DÓNDE</span> VAMOS?<span className="logo-corchete">]</span>
    </span>
  );
}

/**
 * Ilustración que cambia según el estilo de la app.
 * Renderiza las dos versiones y el CSS muestra la que corresponde
 * (html[data-estilo="fresca"] o "carpinchos"), así no hay parpadeo.
 */
const SRC: Record<string, string> = {
  logo: '/img/logo.png',
  ventana: '/img/ventana.png',
  saludo: '/img/saludo.png',
  'saludo-transparente': '/img/saludo-transparente.png',
  pareja: '/img/pareja.png',
  patita: '/icons/patita.png',
  corazon: '/icons/corazon.png',
  hoja: '/icons/hoja.png',
  casa: '/icons/casa.png',
  perfil: '/icons/perfil.png',
};
// en el estilo fresco, los íconos de carpinchos pasan a íconos de línea
const ICONO: Record<string, string> = { patita: 'azar', corazon: 'corazon', hoja: 'guardado', casa: 'brujula', perfil: 'usuario' };

type Props = { name: keyof typeof SRC | string; alt?: string; className?: string; style?: React.CSSProperties; saluda?: boolean; accion?: PinPinAccion; dice?: [string, string]; retraso?: number };

export default function Ilus({ name, alt = '', className, style, saluda = true, accion, dice, retraso }: Props) {
  const cls = (extra: string) => [extra, className].filter(Boolean).join(' ');
  const icono = ICONO[name];
  return (
    <>
      <img src={SRC[name] ?? name} alt={alt} className={cls('solo-carpinchos')} style={style} />
      {name === 'logo' && typeof style?.width === 'number' && style.width >= 120 ? (
        <span className={cls('solo-editorial logo-editorial')} style={{ margin: style.margin }}>
          <Pini saluda={saluda} accion={accion} dice={dice} style={{ width: Math.round(style.width * 0.6) }} />
          <LogoTexto />
        </span>
      ) : icono ? (
        <Icono name={icono} className={cls('solo-editorial')} size={typeof style?.width === 'number' ? Math.round(style.width * 0.8) : 24} />
      ) : (
        <Pini saluda={saluda} accion={accion} dice={dice} retraso={retraso} className={cls('solo-editorial')} style={style} title={alt || undefined} />
      )}
    </>
  );
}
