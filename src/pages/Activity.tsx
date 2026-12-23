import { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, BellRing, Crown, Heart, Megaphone, MessageCircle, UserPlus } from 'lucide-react';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import { useToast } from '../context/ToastContext';
import { timeAgo } from '../lib/format';
import type { Notification } from '../types';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import {
  fetchCloudNotifications,
  parseCloudNotification,
  subscribeCloudNotifications,
  type CloudNotification,
} from '../lib/cloud';
import { resetCloudNotifUnread } from '../lib/useCloudUnread';
import '../styles/activity.css';

/** Server vaqti (UTC, "YYYY-MM-DD HH:MM:SS") -> millisekund. */
function parseTime(value: string): number {
  return new Date(`${value.replace(' ', 'T')}Z`).getTime();
}

function kindIcon(type: string) {
  if (type === 'follow') return <UserPlus />;
  if (type === 'comment') return <MessageCircle />;
  if (type === 'announcement') return <Megaphone />;
  if (type === 'verified') return <BadgeCheck />;
  if (type === 'premium') return <Crown />;
  return <Heart />;
}

/** Bildirishnomalar (Activity) sahifasi: vaqt bo'yicha guruhlangan. */
export default function Activity() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const { showToast } = useToast();
  const { user } = useAuth();
  const [cloud, setCloud] = useState<CloudNotification[]>([]);

  // Bulutdagi bildirishnomalar (like / izoh / obuna) real vaqtda
  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetchCloudNotifications(user.username)
      .then((list) => {
        if (!alive) return;
        setCloud(list.map(parseCloudNotification).filter((n): n is CloudNotification => !!n));
      })
      .catch(() => {});
    const unsubscribe = subscribeCloudNotifications(user.username, (m) => {
      const notif = parseCloudNotification(m);
      if (notif) setCloud((cs) => [notif, ...cs]);
    });
    resetCloudNotifUnread();
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [user]);
  const { refreshNotifUnread } = useRealtime();

  useEffect(() => {
    api<{ notifications: Notification[] }>('/notifications')
      .then((data) => {
        setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
        api('/notifications/read', { method: 'POST' })
          .then(() => refreshNotifUnread())
          .catch(() => {});
      })
      .catch(() => {});
  }, [showToast, refreshNotifUnread]);

  const groups = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayAt = startOfToday.getTime();
    const weekAt = Date.now() - 7 * 24 * 60 * 60 * 1000;

    const today: Notification[] = [];
    const week: Notification[] = [];
    const older: Notification[] = [];
    for (const n of notifications) {
      const t = parseTime(n.created_at);
      if (t >= todayAt) today.push(n);
      else if (t >= weekAt) week.push(n);
      else older.push(n);
    }
    return [
      { title: 'Bugun', items: today },
      { title: 'Shu hafta', items: week },
      { title: 'Avvalroq', items: older },
    ].filter((g) => g.items.length > 0);
  }, [notifications]);

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <>
      <div className="activity-head">
        <h2 className="page-title">Bildirishnomalar</h2>
        {unread > 0 && <span className="badge activity-badge">{unread} yangi</span>}
      </div>

      {cloud.length > 0 && (
        <section className="activity-group">
          <h3 className="activity-group-title">Bulut</h3>
          <div className="card activity-list">
            {cloud.map((n) => (
              <div className="activity-item" key={`cloud-${n.id}`}>
                <div className="activity-avatar">
                  <span className="cloud-avatar">{n.from.charAt(0).toUpperCase()}</span>
                  <span className="activity-kind kind-like">
                    <Heart />
                  </span>
                </div>
                <div className="activity-text">
                  <span>{n.text}</span>
                  <span className="time muted">{timeAgo(n.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {groups.map((group) => (
        <section className="activity-group" key={group.title}>
          <h3 className="activity-group-title">{group.title}</h3>
          <div className="card activity-list">
            {group.items.map((n) => (
              <div className={`activity-item${n.read ? '' : ' unread'}`} key={n.id}>
                <div className="activity-avatar">
                  <Avatar user={n} size="md" />
                  <span className={`activity-kind kind-${n.type}`}>{kindIcon(n.type)}</span>
                </div>
                <div className="activity-text">
                  <span>{n.text}</span>
                  <span className="time muted">{timeAgo(n.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {notifications.length === 0 && (
        <div className="card activity-empty">
          <span className="activity-empty-emoji"><BellRing /></span>
          <p>Hali bildirishnoma yo&apos;q.</p>
          <p className="muted small">Kimnidir kuzating yoki post qo&apos;ying - yangiliklari shu yerda ko&apos;rinadi.</p>
        </div>
      )}
    </>
  );
}
