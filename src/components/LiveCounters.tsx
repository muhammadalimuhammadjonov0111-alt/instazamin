import { useCallback, useEffect, useState } from 'react';
import { Clapperboard, Eye, Images } from 'lucide-react';
import { api } from '../api/client';
import { useViewedCount } from '../lib/useViewed';
import '../styles/live-counters.css';

interface Stats {
  posts: number;
  reels: number;
  users: number;
}

/** Jonli statistika paneli: jami post/reels va ko'rilganlar foizi. */
export function LiveCounters() {
  const [stats, setStats] = useState<Stats | null>(null);
  const viewed = useViewedCount();

  const load = useCallback(() => {
    api<Stats>('/stats')
      .then(setStats)
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener('iz:counters', refresh);
    return () => window.removeEventListener('iz:counters', refresh);
  }, [load]);

  const total = stats ? stats.posts + stats.reels : 0;
  const seen = Math.min(viewed, total);
  const percent = total > 0 ? Math.round((seen / total) * 100) : 0;

  return (
    <div className="live-counters">
      <span className="lc-item">
        <Images /> Jami postlar: <b>{stats?.posts ?? 0} ta</b>
      </span>
      <span className="lc-sep" />
      <span className="lc-item">
        <Clapperboard /> Jami Reels: <b>{stats?.reels ?? 0} ta</b>
      </span>
      <span className="lc-sep" />
      <span className="lc-item lc-viewed">
        <Eye /> Ko&apos;rilgan: <b>{seen} / {total} ta</b> - {percent}%
      </span>
    </div>
  );
}
