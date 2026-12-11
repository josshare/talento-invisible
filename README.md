# Talento Invisible

Cuenta lo que haces y descubre cuánto de eso piden hoy las vacantes reales de OCC.

Muchos estudiantes en línea ya trabajan: atienden el negocio familiar, venden por WhatsApp, organizan entregas. Esa experiencia no aparece en su currículum porque no saben cómo se llama en el mercado laboral. Talento Invisible la traduce y la compara con vacantes reales.

## Cómo funciona

1. Escribes lo que haces hoy, el puesto que quieres y tu ciudad.
2. La app detecta tus habilidades con un diccionario en español.
3. La Edge Function `market-scan` consulta OCC Mundial con Apify y guarda unas 20 vacantes reales.
4. Las vacantes llegan en vivo por Supabase Realtime.
5. Se construye un puente: cada tablón mide cuántas vacantes piden esa habilidad. Los tablones dorados ya los tienes. Los rosas son lo que te falta.

## Stack

- **Supabase (free tier):** Postgres con RLS, Anonymous Auth, Realtime y Edge Functions.
- **Apify:** Actor [`corvuslab/occ-mundial-jobs-scraper`](https://apify.com/corvuslab/occ-mundial-jobs-scraper), con un tope de gasto de USD 0.10 por consulta.
- **Frontend:** Vite, React y TypeScript, desplegado en Cloudflare Pages.
- **Pruebas:** Vitest y Testing Library.

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # completa la URL y la publishable key de Supabase
npm run dev
npm test
```

## Backend

- Migración: `supabase/migrations/`
- Edge Function: `supabase/functions/market-scan/`
- Lógica compartida (frontend y Deno): `supabase/functions/_shared/`
- El token de Apify solo vive como secreto de la función: `APIFY_TOKEN`.

Construido en Supabase Builder Day.
