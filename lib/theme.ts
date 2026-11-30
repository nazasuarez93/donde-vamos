export type ThemePref = 'auto' | 'claro' | 'oscuro';
export const THEME_KEY = 'dv-tema';
export const THEME_COLOR = { claro: '#AF96CF', oscuro: '#1C1420' } as const;

/** Aplica la preferencia a <html> y a la barra del navegador. */
export function applyTheme(pref: ThemePref) {
  const dark = pref === 'oscuro' || (pref === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? THEME_COLOR.oscuro : THEME_COLOR.claro);
}

/** Corre antes de pintar la página para que no haya un parpadeo claro. */
export const THEME_BOOT = `(function(){try{var p=localStorage.getItem('${THEME_KEY}')||'auto';var m=window.matchMedia('(prefers-color-scheme: dark)');function a(){var d=p==='oscuro'||(p==='auto'&&m.matches);document.documentElement.dataset.theme=d?'dark':'light';var t=document.querySelector('meta[name="theme-color"]');if(t)t.setAttribute('content',d?'${THEME_COLOR.oscuro}':'${THEME_COLOR.claro}');}a();m.addEventListener('change',function(){p=localStorage.getItem('${THEME_KEY}')||'auto';if(p==='auto')a();});document.addEventListener('DOMContentLoaded',a);}catch(e){}})();`;
