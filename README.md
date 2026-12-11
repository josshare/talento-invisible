# Talento Invisible

Cuenta lo que haces y descubre cuánto de eso piden hoy las vacantes reales de OCC.

Muchos estudiantes en línea ya trabajan: atienden el negocio familiar, venden por WhatsApp, organizan entregas. Esa experiencia no aparece en su currículum porque no saben cómo se llama en el mercado laboral. Talento Invisible la traduce y la compara con vacantes reales.

## Cómo funciona

1. Escribes lo que haces hoy, el puesto que quieres y tu ciudad.
2. La app detecta tus habilidades con un diccionario en español.
3. La Edge Function `market-scan` guarda la búsqueda y devuelve hasta 20 vacantes reales de OCC Mundial para ese puesto. Salen de `market_vacancies`, una muestra de 60 vacantes de Ciudad de México que recopilamos durante la investigación de mercado.
4. Las vacantes caen una por una en la torre y el puente crece con cada una.
5. Se construye un puente: cada tablón mide cuántas vacantes piden esa habilidad. Los tablones dorados ya los tienes. Los rosas son lo que te falta.

## Stack

- **Supabase (free tier):** Postgres con RLS y Edge Functions.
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
- La función no llama a servicios externos: solo lee `market_vacancies`.

Construido en Supabase Builder Day.
