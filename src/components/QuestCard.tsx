import { useEffect, useState } from 'react';
import { Check, Clock, Coins, Gift } from 'lucide-react';
import { useLang } from '../lib/useLanguage';
import {
  QUESTS,
  SUPER_BONUS,
  claimQuest,
  claimSuperBonus,
  useQuestCounters,
  useQuestDay,
} from '../lib/useQuests';
import '../styles/quests.css';

function msToMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime() - now.getTime();
}

/** O'ng paneldagi kunlik vazifalar kartochkasi. */
export function QuestCard() {
  const day = useQuestDay();
  const counters = useQuestCounters();
  const { t } = useLang();
  const [left, setLeft] = useState(msToMidnight);

  useEffect(() => {
    const t = window.setInterval(() => setLeft(msToMidnight()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const hh = String(Math.floor(left / 3600000)).padStart(2, '0');
  const mm = String(Math.floor((left % 3600000) / 60000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');

  const valueOf = (key: string) => {
    const liked = Number(counters?.liked || 0);
    const saved = Number(counters?.saved || 0);
    const postsToday = Number(counters?.postsToday || 0);
    if (key === 'like') return Math.min(3, liked);
    if (key === 'save') return Math.min(2, saved);
    if (key === 'post') return Math.min(1, postsToday);
    return 0;
  };

  const allClaimed = QUESTS.every((q) => day.claimed[q.key]);

  return (
    <section className="quest-card">
      <div className="quest-head">
        <b>{t('quest.title')}</b>
        <span className="quest-timer" title="Yangi vazifalargacha">
          <Clock /> {hh}:{mm}:{ss}
        </span>
      </div>
      <p className="quest-reset">{t('quest.reset')}</p>

      <div className="quest-list">
        {QUESTS.map((q) => {
          const value = valueOf(q.key);
          const done = value >= q.goal;
          const claimed = !!day.claimed[q.key];
          const Icon = q.Icon;
          return (
            <div className={`quest-item${done ? ' done' : ''}${claimed ? ' claimed' : ''}`} key={q.key}>
              <span className="quest-icon">
                <Icon />
              </span>
              <div className="quest-info">
                <span className="quest-label">{t('quest.' + q.key, q.label)}</span>
                <span className="quest-bar">
                  <i style={{ width: `${(value / q.goal) * 100}%` }} />
                </span>
                <div className="quest-bottom">
                  <span className="quest-progress">
                    {value}/{q.goal}
                  </span>
                  <span className="quest-reward">
                    <Coins /> {q.reward}
                  </span>
                  {done && !claimed && (
                    <button
                      type="button"
                      className="quest-claim"
                      onClick={() => claimQuest(q.key, q.reward)}
                    >
                      {t('quest.claim')} (+{q.reward})
                    </button>
                  )}
                  {claimed && (
                    <span className="quest-claimed">
                      <Check /> {t('quest.claimed')}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className={`quest-chest${allClaimed ? ' unlocked' : ''}${day.superClaimed ? ' opened' : ''}`}>
        <span className="chest-icon">
          <Gift />
        </span>
        <div className="chest-info">
          <b>{t('quest.chest')}</b>
          <span>
            {day.superClaimed
              ? "Ochilgan - bonus olindi"
              : allClaimed
                ? `${t('quest.chestReady')} +${SUPER_BONUS} ZaminCoin`
                : t('quest.chestHint')}
          </span>
        </div>
        {allClaimed && !day.superClaimed && (
          <button type="button" className="chest-btn" onClick={claimSuperBonus}>
            {t('quest.open')}
          </button>
        )}
        {day.superClaimed && (
          <span className="chest-done">
            <Check />
          </span>
        )}
      </div>
    </section>
  );
}
