import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Send, TriangleAlert, Users } from 'lucide-react';
import { api } from '../../api/client';
import { timeAgo } from '../../lib/format';
import { useLocalStorage } from '../../lib/useLocalStorage';
import { useToast } from '../../context/ToastContext';
import '../../styles/admin-common.css';
import '../../styles/admin-announcements.css';

interface Announcement {
  id: number;
  text: string;
  recipients: number;
  created_at: string;
  username: string;
}

/** Admin: barchaga e'lon yuborish va tarix. */
export default function Announcements() {
  const { showToast } = useToast();
  const [draft, setDraft] = useLocalStorage('iz_admin_announce_draft', '');
  const [history, setHistory] = useState<Announcement[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const d = await api<{ announcements: Announcement[] }>('/admin/announcements');
      setHistory(Array.isArray(d?.announcements) ? d.announcements : []);
    } catch {
      /* tarix yuklanmasa ham e'lon yuborish ishlayveradi */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const send = async () => {
    const text = draft.trim();
    if (!text) {
      setError("E'lon matni bo'sh bo'lmasligi kerak");
      return;
    }
    setSending(true);
    setError('');
    try {
      const d = await api<{ sent: number }>('/admin/announce', { method: 'POST', body: { text } });
      setDraft('');
      showToast(`${d.sent} ta foydalanuvchiga yuborildi`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Texnik nosozlik');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>E&apos;lonlar</h1>
          <p>Barcha foydalanuvchilarga bir martalik xabar yuboring.</p>
        </div>
      </div>

      <section className="announce-box admin-card">
        <div className="announce-head">
          <span className="announce-icon">
            <Megaphone />
          </span>
          <div>
            <b>Barchaga xabar yuborish</b>
            <p className="muted small">
              Xabar barcha foydalanuvchilarning Bildirishnomalar bo&apos;limida darhol paydo bo&apos;ladi.
            </p>
          </div>
        </div>
        <textarea
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setError('');
          }}
          maxLength={300}
          rows={4}
          placeholder="E'lon matnini yozing..."
        />
        <div className="announce-foot">
          <span className="muted small">{draft.length}/300</span>
          {error && (
            <span className="announce-error">
              <TriangleAlert /> {error}
            </span>
          )}
          <button type="button" className="btn-primary" disabled={sending || !draft.trim()} onClick={send}>
            <Send /> {sending ? 'Yuborilmoqda...' : 'Yuborish'}
          </button>
        </div>
      </section>

      <section className="announce-history-wrap">
        <h2 className="announce-history-title">Yuborilgan e&apos;lonlar</h2>
        <div className="announce-history">
          {loading ? (
            <p className="muted small">Yuklanmoqda...</p>
          ) : history.length === 0 ? (
            <div className="admin-card admin-empty">
              <Megaphone />
              Hali e&apos;lon yuborilmagan
            </div>
          ) : (
            history.map((a) => (
              <div className="announce-item admin-card" key={a.id}>
                <span className="announce-item-icon">
                  <Megaphone />
                </span>
                <div className="announce-item-body">
                  <p>{a.text}</p>
                  <span className="muted small">
                    <Users /> {a.recipients} qabul qiluvchi · @{a.username} · {timeAgo(a.created_at)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
