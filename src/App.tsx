import { useMemo, useState, type FormEvent } from 'react';
import { extractSkills } from '../supabase/functions/_shared/skills.ts';
import { Bridge } from './Bridge';
import { supabase } from './supabase';
import { useMarketScan } from './useMarketScan';

const EXAMPLE =
  'Ayudo en el negocio de mi familia: recibo pedidos por WhatsApp, llevo el inventario, organizo las entregas y negocio con proveedores.';

export function App() {
  const [story, setStory] = useState(EXAMPLE);
  const [query, setQuery] = useState('coordinador de operaciones');
  const [location, setLocation] = useState('Ciudad de México');
  const { state, run } = useMarketScan(supabase);
  const studentSkills = useMemo(() => extractSkills(story), [story]);
  const scanning = state.status === 'scanning';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!scanning) run(query.trim(), location.trim(), story.trim());
  };

  return (
    <main>
      <header className="masthead">
        <h1>
          Talento <em>Invisible</em>
        </h1>
        <p>Cuenta lo que haces y descubre cuánto de eso piden hoy las vacantes reales de OCC.</p>
      </header>

      <form className="brief" onSubmit={submit}>
        <label className="field field-story">
          <span>Lo que haces hoy</span>
          <textarea
            value={story}
            onChange={(e) => setStory(e.target.value)}
            maxLength={2000}
            rows={3}
            required
          />
        </label>
        <label className="field">
          <span>Puesto que quieres</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} minLength={2} maxLength={80} required />
        </label>
        <label className="field">
          <span>Ciudad o estado</span>
          <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={80} />
        </label>
        <button type="submit" disabled={scanning}>
          {scanning ? 'Construyendo…' : 'Construir mi puente'}
        </button>
      </form>

      {state.status === 'error' && (
        <p className="alert" role="alert">
          {state.error}{' '}
          <button type="button" className="link" onClick={() => run(query.trim(), location.trim(), story.trim())}>
            Reintentar
          </button>
        </p>
      )}

      <Bridge studentSkills={studentSkills} vacancies={state.vacancies} status={state.status} />

      <footer className="credits">
        {state.source === 'cache' && 'OCC tardó en responder: mostramos la búsqueda guardada más reciente. · '}
        Vacantes de OCC Mundial vía Apify · Datos en Supabase
      </footer>
    </main>
  );
}
