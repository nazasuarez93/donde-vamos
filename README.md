# ¿Dónde vamos?

Webapp (PWA) para guardar, puntuar y elegir los lugares a los que queremos ir: desayuno, almuerzo, merienda, cena y eventos, en cualquier ciudad.

## Stack

- Next.js 15 (App Router) + TypeScript
- Supabase (auth con mail y contraseña, base de datos con RLS) — proyecto `donde-vamos`
- Publicada en Vercel

## Correr en local

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Variables de entorno (Vercel)

| Variable | Valor |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://hphcxrionfiqfdwvxfsh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | la clave publishable del proyecto (está en `.env.example`) |

## Qué hay hoy

- Login y registro con mail y contraseña. Solo los mails habilitados en `member_allowlist` ven datos.
- Lista de lugares con pestañas por categoría, búsqueda, filtros por estado y ciudad, orden por puntaje y botón Sorprendeme.
- Ficha del lugar: datos, link a Maps, estado ¡Fuimos! con fecha, estrellas de 1 a 5, "qué pedimos" y comentario de cada uno.
- Agregar y editar lugares a mano.
- Perfil con el número de WhatsApp que va a usar el bot.

## Próximo

Mapa con pins, etiquetas, colecciones por viaje, links para compartir y el bot de WhatsApp.
