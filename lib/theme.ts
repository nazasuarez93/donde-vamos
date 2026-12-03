export type ThemePref = 'auto' | 'claro' | 'oscuro';
export type EstiloPref = 'fresca' | 'carpinchos';
export const THEME_KEY = 'dv-tema';
export const ESTILO_KEY = 'dv-estilo';
const COLOR = {
  fresca: { claro: '#FFFFFF', oscuro: '#121214' },
  carpinchos: { claro: '#AF96CF', oscuro: '#1C1420' },
} as const;
export const THEME_COLOR = COLOR.carpinchos;

function leerEstilo(): EstiloPref {
  try {
    return localStorage.getItem(ESTILO_KEY) === 'carpinchos' ? 'carpinchos' : 'fresca';
  } catch {
    return 'fresca';
  }
}

function pintarBarra() {
  const root = document.documentElement;
  const estilo = (root.dataset.estilo === 'carpinchos' ? 'carpinchos' : 'fresca') as EstiloPref;
  const modo = root.dataset.theme === 'dark' ? 'oscuro' : 'claro';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLOR[estilo][modo]);
}

/** Aplica la preferencia de modo (claro/oscuro) a <html> y a la barra del navegador. */
export function applyTheme(pref: ThemePref) {
  const dark = pref === 'oscuro' || (pref === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  pintarBarra();
}

/** Aplica el estilo de la app (fresca o carpinchos). */
export function applyEstilo(estilo: EstiloPref) {
  document.documentElement.dataset.estilo = estilo;
  pintarBarra();
}
export { leerEstilo };

/** Corre antes de pintar la página para que no haya parpadeo de modo ni de estilo. */
export const THEME_BOOT = `(function(){try{var C=${JSON.stringify(COLOR)};var r=document.documentElement;var e=localStorage.getItem('${ESTILO_KEY}')==='carpinchos'?'carpinchos':'fresca';r.dataset.estilo=e;var p=localStorage.getItem('${THEME_KEY}')||'auto';var m=window.matchMedia('(prefers-color-scheme: dark)');function a(){var d=p==='oscuro'||(p==='auto'&&m.matches);r.dataset.theme=d?'dark':'light';var t=document.querySelector('meta[name="theme-color"]');if(t)t.setAttribute('content',C[r.dataset.estilo==='carpinchos'?'carpinchos':'fresca'][d?'oscuro':'claro']);}a();m.addEventListener('change',function(){p=localStorage.getItem('${THEME_KEY}')||'auto';if(p==='auto')a();});document.addEventListener('DOMContentLoaded',a);}catch(e){}})();`;
