import type { Challenge } from '../data/challenges';
import { LEVEL_LABELS } from '../lib/labels';

interface Props {
  challenge?: Challenge;
  visible: boolean;
}

export function ChallengeCard({ challenge, visible }: Props) {
  if (!visible || !challenge) {
    return (
      <section className="challenge-card challenge-placeholder" aria-label="挑战卡">
        <div className="challenge-topline">
          <span>CHALLENGE CARD</span>
          <span className="mono-dim">NO SIGNAL</span>
        </div>
        <div className="challenge-empty">
          <span className="challenge-empty-mark">?</span>
          <div>
            <strong>挑战尚未揭示</strong>
            <p>拉下摇杆，抽到的挑战会盖在这里。</p>
          </div>
        </div>
      </section>
    );
  }

  const pips = [1, 2, 3];
  return (
    <section className={`challenge-card${challenge.hidden ? ' challenge-hidden' : ''}`} aria-label="抽到的挑战">
      <div className="challenge-topline">
        <span>CHALLENGE CARD</span>
        <span className="mono-dim">{challenge.hidden ? 'HIDDEN FILE' : `FILE / ${challenge.category}`}</span>
      </div>
      <div className="challenge-main">
        <div className="challenge-meta">
          <span className="challenge-category">{challenge.category}</span>
          <span className="challenge-level" aria-label={`难度：${LEVEL_LABELS[challenge.level]}`}>
            {pips.map(n => (
              <i key={n} className={n <= challenge.level ? 'on' : ''} />
            ))}
          </span>
          <span className="mono-dim">{LEVEL_LABELS[challenge.level]}</span>
          {challenge.hidden ? <span className="hidden-badge">隐藏挑战</span> : null}
        </div>
        <h3 className="challenge-title">{challenge.title}</h3>
        <p className="challenge-rule">{challenge.rule}</p>
      </div>
      {challenge.hidden ? <div className="challenge-stamp" aria-hidden="true">HIDDEN</div> : null}
    </section>
  );
}
