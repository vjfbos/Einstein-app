import type { AnswerKind, Token } from '../curriculum/types';
import { display } from '../curriculum/answers';

interface Props {
  tokens: Token[];
  input?: string;
  kind?: AnswerKind;
  unit?: string;
  state?: 'idle' | 'good' | 'retry' | 'explain';
  size?: 'xl' | 'l' | 'm';
}

/** "4[7]3.215" → de 7 gemarkeerd. */
function Marked({ v }: { v: string }) {
  const m = /^(.*)\[(.)\](.*)$/.exec(v);
  if (!m) return <>{v}</>;
  return (
    <>
      {m[1]}
      <mark className="digit-mark">{m[2]}</mark>
      {m[3]}
    </>
  );
}

/** Wat er in het antwoordvak staat. Een breuk staat als teller boven noemer. */
function BoxContent({ input, kind }: { input: string; kind: AnswerKind }) {
  if (!input) return <span className="caret" />;
  if (kind === 'frac' && input.includes('/')) {
    const [n, d] = input.split('/');
    return (
      <span className="frac frac-in">
        <span>{n}</span>
        <span className="frac-bar" />
        <span>{d || <span className="caret" />}</span>
      </span>
    );
  }
  return <>{display(kind, input)}</>;
}

function isUnitText(t: Token | undefined, unit: string) {
  return t?.t === 'text' && t.v === unit;
}

/** Een som zoals "7 × 8 = [  ]", met het antwoordvak op de plek van het vraagteken. */
export function ProblemView({ tokens, input = '', kind = 'int', unit, state = 'idle', size = 'xl' }: Props) {
  const box = (key: number | string) => (
    <span key={key} className={`answer-box answer-${state} ${kind === 'choice' ? 'answer-choice' : ''}`} aria-label={input ? `antwoord ${input}` : 'leeg antwoordvak'}>
      <BoxContent input={input} kind={kind} />
    </span>
  );
  return (
    <div className={`problem problem-${size}`} aria-live="polite">
      {tokens.map((t, i) => {
        if (t.t === 'num') return <span key={i} className="num">{typeof t.v === 'string' ? <Marked v={t.v} /> : t.v}</span>;
        if (t.t === 'op') return <span key={i} className="op">{t.v}</span>;
        if (t.t === 'text') return <span key={i} className="word">{t.v}</span>;
        if (t.t === 'frac') {
          return (
            <span key={i} className="frac">
              {t.n === '?' ? box(`n${i}`) : <span>{t.n}</span>}
              <span className="frac-bar" />
              {t.d === '?' ? box(`d${i}`) : <span>{t.d}</span>}
            </span>
          );
        }
        return (
          <span key={i} className="blank-wrap">
            {box(i)}
            {unit && !isUnitText(tokens[i + 1], unit) && <span className="unit">{unit}</span>}
          </span>
        );
      })}
    </div>
  );
}
