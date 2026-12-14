import type { Token } from '../curriculum/types';

interface Props {
  tokens: Token[];
  input?: string;
  state?: 'idle' | 'good' | 'retry' | 'explain';
  size?: 'xl' | 'l' | 'm';
}

/** Een som zoals "7 × 8 = [  ]", met het antwoordvak op de plek van het vraagteken. */
export function ProblemView({ tokens, input = '', state = 'idle', size = 'xl' }: Props) {
  return (
    <div className={`problem problem-${size}`} aria-live="polite">
      {tokens.map((t, i) => {
        if (t.t === 'num') return <span key={i} className="num">{t.v}</span>;
        if (t.t === 'op') return <span key={i} className="op">{t.v}</span>;
        return (
          <span key={i} className={`answer-box answer-${state}`} aria-label={input ? `antwoord ${input}` : 'leeg antwoordvak'}>
            {input || <span className="caret" />}
          </span>
        );
      })}
    </div>
  );
}
