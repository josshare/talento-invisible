import type { CSSProperties } from 'react';
import { aggregateDemand, matchProfile } from '../supabase/functions/_shared/skills.ts';
import type { Vacancy } from './scanState';

type Props = {
  studentSkills: string[];
  vacancies: Vacancy[];
  status: 'idle' | 'scanning' | 'done' | 'error';
};

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

function salary(v: Vacancy) {
  if (v.salary_min && v.salary_max) return `${money.format(v.salary_min)} – ${money.format(v.salary_max)}`;
  if (v.salary_min ?? v.salary_max) return money.format((v.salary_min ?? v.salary_max)!);
  return 'Sueldo no publicado';
}

const delay = (i: number) => ({ '--i': i }) as CSSProperties;

export function Bridge({ studentSkills, vacancies, status }: Props) {
  const demand = aggregateDemand(vacancies);
  const match = matchProfile(studentSkills, demand);
  const deck = demand.slice(0, 10);
  const hasMarket = vacancies.length > 0;

  return (
    <section className="scene" aria-label="Puente entre tu experiencia y el mercado">
      <div className="you">
        <svg className="silhouette" viewBox="0 0 120 200" aria-hidden="true">
          <circle cx="60" cy="38" r="26" />
          <path d="M14 200c0-52 18-104 46-104s46 52 46 104z" />
        </svg>
        <h2 className="column-title">Tu experiencia</h2>
        {studentSkills.length === 0 ? (
          <p className="hint">Cuenta lo que haces y aquí aparecerán tus habilidades.</p>
        ) : (
          <ul className="chips" aria-label="Habilidades detectadas en tu historia">
            {studentSkills.map((skill, i) => (
              <li key={skill} className="chip" style={delay(i)}>
                {skill}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="span">
        {hasMarket ? (
          <>
            <p className="verdict" data-testid="coverage">
              Ya tienes <strong>{match.coveragePct}%</strong> de lo que pide el mercado.
            </p>
            <div className="deck" role="img" aria-label={`Puente completo al ${match.coveragePct} por ciento`}>
              {deck.map((d, i) => {
                const owned = studentSkills.includes(d.skill);
                return (
                  <div
                    key={d.skill}
                    className={owned ? 'plank plank-owned' : 'plank plank-gap'}
                    style={{ flexGrow: d.count, ...delay(i) }}
                    title={`${d.skill}: ${d.count} de ${d.total} vacantes`}
                  />
                );
              })}
            </div>
            <div className="ledger">
              <div>
                <h3 className="ledger-title owned">Ya lo tienes</h3>
                <ul>
                  {match.matched.slice(0, 6).map((d) => (
                    <li key={d.skill}>
                      <span>{d.skill}</span>
                      <span className="count">{d.count} de {d.total}</span>
                    </li>
                  ))}
                  {match.matched.length === 0 && <li className="muted">Todavía nada coincide.</li>}
                </ul>
              </div>
              <div>
                <h3 className="ledger-title gap">Te falta</h3>
                <ul>
                  {match.missing.slice(0, 6).map((d) => (
                    <li key={d.skill}>
                      <span>{d.skill}</span>
                      <span className="count">{d.count} de {d.total}</span>
                    </li>
                  ))}
                  {match.missing.length === 0 && <li className="muted">Nada. Cruzaste completo.</li>}
                </ul>
              </div>
            </div>
          </>
        ) : (
          <div className="deck deck-empty" aria-hidden="true">
            {status === 'scanning' && <span className="pulse">Buscando vacantes en OCC…</span>}
          </div>
        )}
      </div>

      <div className="market">
        <h2 className="column-title">
          Vacantes reales <span className="count">{vacancies.length || ''}</span>
        </h2>
        <ol className="tower" aria-label="Vacantes de OCC Mundial">
          {vacancies.map((v, i) => (
            <li key={v.id} className="job" style={delay(i)}>
              {v.url ? (
                <a href={v.url} target="_blank" rel="noreferrer">
                  {v.title}
                </a>
              ) : (
                <span>{v.title}</span>
              )}
              <small>
                {v.company ?? 'Empresa confidencial'} · {salary(v)}
              </small>
            </li>
          ))}
          {!hasMarket && status !== 'scanning' && (
            <li className="hint">Las vacantes de OCC Mundial llegarán aquí en vivo.</li>
          )}
        </ol>
      </div>
    </section>
  );
}
