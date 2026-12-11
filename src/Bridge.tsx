import type { CSSProperties } from 'react';
import { buildDeck } from './deck';
import { useCountUp, useDrip, useReducedMotion } from './motion';
import type { Vacancy } from './scanState';

type Props = {
  studentSkills: string[];
  vacancies: Vacancy[];
  status: 'idle' | 'scanning' | 'done' | 'error';
};

// One vacancy lands on the tower every DRIP_MS; the bridge grows with each.
const DRIP_MS = 170;

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

function salary(v: Vacancy) {
  if (v.salary_min && v.salary_max && v.salary_min !== v.salary_max) {
    return `${money.format(v.salary_min)} – ${money.format(v.salary_max)}`;
  }
  if (v.salary_min ?? v.salary_max) return money.format((v.salary_min ?? v.salary_max)!);
  return 'Sueldo no publicado';
}

const order = (i: number) => ({ '--i': i }) as CSSProperties;

export function Bridge({ studentSkills, vacancies, status }: Props) {
  const reduce = useReducedMotion();
  const shown = useDrip(vacancies.length, DRIP_MS, reduce);
  const deck = buildDeck(studentSkills, vacancies, shown);
  const pct = useCountUp(deck.livePct, 420, reduce);

  const hasMarket = vacancies.length > 0;
  const landed = hasMarket && shown >= vacancies.length;
  const latest = shown > 0 ? vacancies[shown - 1] : null;

  return (
    <section className={landed ? 'scene is-landed' : 'scene'} aria-label="Puente entre tu experiencia y el mercado">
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
            {studentSkills.map((skill, i) => {
              const state = !hasMarket
                ? ''
                : deck.confirmed.has(skill)
                  ? ' chip-confirmed'
                  : landed
                    ? ' chip-unasked'
                    : '';
              return (
                <li key={skill} className={`chip${state}`} style={order(i)}>
                  {skill}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="span">
        {hasMarket ? (
          <>
            <p className="verdict" data-testid="coverage">
              Ya tienes <strong>{pct}%</strong> de lo que pide el mercado.
            </p>
            <p className="progress" aria-hidden="true">
              {landed
                ? `${vacancies.length} vacantes reales de OCC analizadas`
                : `Leyendo vacante ${shown} de ${vacancies.length}`}
            </p>

            <div className="bridge">
              <div className="walker" style={{ transform: `translateX(${pct}%)` }} aria-hidden="true">
                <span className="walker-tag">Tú</span>
              </div>
              <div className="deck" role="img" aria-label={`Puente completo al ${deck.final.coveragePct} por ciento`}>
                {deck.slots.slice(0, 12).map((slot) => (
                  <div
                    key={slot.skill}
                    className={slot.owned ? 'slot slot-owned' : 'slot slot-gap'}
                    style={{ flexGrow: slot.count }}
                    title={`${slot.skill}: ${slot.count} de ${slot.total} vacantes`}
                  >
                    <span className="fill" style={{ transform: `scaleX(${slot.fill})` }} />
                  </div>
                ))}
              </div>
              <div className="pylons" aria-hidden="true" />
            </div>

            {landed && (
              <div className="ledger">
                <div>
                  <h3 className="ledger-title owned">Ya lo tienes</h3>
                  <ul>
                    {deck.final.matched.slice(0, 6).map((d, i) => (
                      <li key={d.skill} style={order(i)}>
                        <span>{d.skill}</span>
                        <span className="count">{d.count} de {d.total}</span>
                      </li>
                    ))}
                    {deck.final.matched.length === 0 && <li className="muted">Todavía nada coincide.</li>}
                  </ul>
                </div>
                <div>
                  <h3 className="ledger-title gap">Te falta</h3>
                  <ul>
                    {deck.final.missing.slice(0, 6).map((d, i) => (
                      <li key={d.skill} style={order(i + 2)}>
                        <span>{d.skill}</span>
                        <span className="count">{d.count} de {d.total}</span>
                      </li>
                    ))}
                    {deck.final.missing.length === 0 && <li className="muted">Nada. Cruzaste completo.</li>}
                  </ul>
                </div>
              </div>
            )}
            <p className="sr-only" aria-live="polite">
              {landed ? `Ya tienes ${deck.final.coveragePct}% de lo que pide el mercado.` : ''}
            </p>
          </>
        ) : (
          <div className={status === 'scanning' ? 'deck-empty is-scanning' : 'deck-empty'} aria-hidden="true">
            {status === 'scanning' && <span className="pulse">Buscando vacantes de OCC…</span>}
          </div>
        )}
      </div>

      <div className="market">
        <h2 className="column-title">
          Vacantes reales <span className="count">{shown || ''}</span>
        </h2>
        <ol className="tower" aria-label="Vacantes de OCC Mundial">
          {vacancies.slice(0, shown).map((v) => (
            <li key={v.id} className="brick" title={`${v.title} · ${v.company ?? 'Empresa confidencial'} · ${salary(v)}`}>
              {v.url ? (
                <a href={v.url} target="_blank" rel="noreferrer">
                  {v.title}
                </a>
              ) : (
                <span>{v.title}</span>
              )}
            </li>
          ))}
        </ol>
        {!hasMarket && status !== 'scanning' && (
          <p className="hint">Las vacantes de OCC Mundial llegarán aquí en vivo.</p>
        )}
        {latest && (
          <p key={latest.id} className="reading">
            <strong>{latest.title}</strong>
            <span>
              {latest.company ?? 'Empresa confidencial'} · {salary(latest)}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
