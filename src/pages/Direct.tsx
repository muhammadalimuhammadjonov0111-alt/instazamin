import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BadgeCheck, Cloud, Flame, MessageCircle, Search, Sparkles, SquarePen, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../lib/useLanguage';
import { usePresence } from '../lib/usePresence';
import { fetchIncomingMessages } from '../lib/cloud';
import { getReadId, isUnreadFrom, markConversationRead, useReadMap } from '../lib/useReadState';
import type { Conversation, Note } from '../types';
import { fetchProfiles, type CloudProfile } from '../lib/cloud';
import { Avatar } from '../components/Avatar';
import { ChatWindow } from '../components/ChatWindow';
import { CloudChat } from '../components/CloudChat';
import { ZaminAIChat } from '../components/ZaminAIChat';
import { NewChatModal } from '../components/NewChatModal';
import { NoteEditorModal } from '../components/NoteEditorModal';
import { NotesRow } from '../components/NotesRow';
import '../styles/direct.css';

/** Suhbatlar ro'yxatidagi qisqa vaqt (bugun - soat, keyin - kun/sana). */
function convTime(value?: string | null): string {
  if (!value) return '';
  const d = new Date(`${value.replace(' ', 'T')}Z`);
  const diff = Date.now() - d.getTime();
  if (diff < 24 * 60 * 60 * 1000)
    return d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  if (diff < 7 * 24 * 60 * 60 * 1000)
    return ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'][d.getDay()];
  return d.toLocaleDateString();
}

/**
 * Xabarlar: to'liq ekranli ikki ustunli split-layout.
 * Chapda notes + suhbatlar (380px), o'ngda ochiq chat.
 */
export default function Direct() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showChatMobile, setShowChatMobile] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  // Rasmiy "Zamin AI" suhbati — ro'yxatdagi birinchi qator.
  const [aiOpen, setAiOpen] = useState(false);
  const [noteEditor, setNoteEditor] = useState<{ open: boolean; note: Note | null }>({ open: false, note: null });
  const [cloudProfiles, setCloudProfiles] = useState<CloudProfile[]>([]);
  const [cloudPartner, setCloudPartner] = useState<CloudProfile | null>(null);
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { refreshUnread, lastEvent } = useRealtime();
  const { showToast } = useToast();
  const { t } = useLang();
  const onlineUsers = usePresence(user?.username);
  useReadMap();
  const [cloudLast, setCloudLast] = useState<Record<string, string>>({});
  const [cloudLastText, setCloudLastText] = useState<Record<string, string>>({});
  const [cloudUnreadId, setCloudUnreadId] = useState<Record<string, number>>({});

  // Har bir bulut foydalanuvchisidan kelgan oxirgi xabar vaqti va matni.
  useEffect(() => {
    if (!user) return;
    fetchIncomingMessages(user.username)
      .then((list) => {
        const last: Record<string, string> = {};
        const lastText: Record<string, string> = {};
        const unread: Record<string, number> = {};
        for (const m of list) {
          if (!last[m.sender_username]) {
            last[m.sender_username] = m.created_at;
            lastText[m.sender_username] = m.text;
          }
          // faqat is_read === false o'qilmagan hisoblanadi (null/true - o'qilgan)
          if ((m as { is_read?: boolean | null }).is_read === false) {
            unread[m.sender_username] = Math.max(unread[m.sender_username] || 0, m.id);
          }
        }
        setCloudLast(last);
        setCloudLastText(lastText);
        setCloudUnreadId(unread);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (cloudPartner) markConversationRead(cloudPartner.username);
  }, [cloudPartner]);

  const load = useCallback(async () => {
    const [c, n] = await Promise.all([
      api<{ conversations: Conversation[] }>('/conversations'),
      api<{ notes: Note[] }>('/notes'),
    ]);
    setConversations(Array.isArray(c?.conversations) ? c.conversations : []);
    setNotes(Array.isArray(n?.notes) ? n.notes : []);
    refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    load().catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'));
  }, [load, showToast]);

  // Xabarlar bo'limiga kirilganda bildirishnoma soni tozalanadi.
  useEffect(() => {
    document.body.classList.add('direct-open');
    return () => document.body.classList.remove('direct-open');
  }, []);

  // Supabase profiles jadvalidagi barcha foydalanuvchilar + ?cloud= parametri.
  useEffect(() => {
    fetchProfiles()
      .then((list) => {
        const others = list.filter((p) => p.username !== user?.username);
        setCloudProfiles(others);
        const wanted = searchParams.get('cloud');
        if (wanted) {
          const found = others.find((p) => p.username === wanted);
          if (found) {
            setCloudPartner(found);
            setSelectedId(null);
            setShowChatMobile(true);
          }
        }
      })
      .catch(() => {});
  }, [user?.username, searchParams]);

  // Chat avtomatik ochiq turadi (demo uchun birinchi navbatda @uzb_cars).
  // Zamin AI yoki bulutli suhbat ochilgan bo'lsa — avtomatik tanlov boshqa qatorga o'tmaydi.
  useEffect(() => {
    if (aiOpen || cloudPartner || selectedId !== null || conversations.length === 0) return;
    const preferred = conversations.find((c) => (c.user?.username || 'foydalanuvchi') === 'uzb_cars');
    const meaningful = conversations.find((c) => (c.lastText || '').trim().length > 3);
    setSelectedId((preferred ?? meaningful ?? conversations[0]).id);
  }, [conversations, selectedId, aiOpen, cloudPartner]);

  // Yangi xabar kelsa ro'yxatni yangilaymiz.
  useEffect(() => {
    if (lastEvent?.type === 'message') load().catch(() => {});
  }, [lastEvent, load]);

  const myNote = notes.find((n) => n.user_id === user?.id) ?? null;
  const q = query.trim().toLowerCase();
  const filtered = q
    ? conversations.filter(
        (c) =>
          (c.user?.username || 'foydalanuvchi').toLowerCase().includes(q) ||
          ((c.user?.name || '') || '').toLowerCase().includes(q) ||
          (c.lastText || '').toLowerCase().includes(q)
      )
    : conversations;

  const filteredCloud = q
    ? cloudProfiles.filter(
        (p) => p.username.toLowerCase().includes(q) || (p.full_name || '').toLowerCase().includes(q)
      )
    : cloudProfiles;

  return (
    <div className="direct-layout">
      <aside className={`direct-list${showChatMobile ? ' hide-mobile' : ''}`}>
        <header className="direct-head">
          <h2>{user?.username ?? 'Xabarlar'}</h2>
          <button
            type="button"
            className="icon-btn"
            title="Yangi xabar"
            onClick={() => setNewChatOpen(true)}
          >
            <SquarePen />
          </button>
        </header>

        <NotesRow
          notes={notes}
          user={user ?? undefined}
          onOwnClick={() => setNoteEditor({ open: true, note: myNote })}
          onView={(n) => showToast(`${n.username}: ${n.text}`)}
        />

        <div className="direct-search">
          <Search />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.placeholder')}
            aria-label="Suhbatlarni qidirish"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Tozalash">
              <X />
            </button>
          )}
        </div>

        <div className="conv-list">
          {(!q || 'zamin ai @zamin_ai zamin_ai'.includes(q)) && (
            <button
              type="button"
              className={`conv-item zamin-ai-row${aiOpen ? ' active' : ''}`}
              onClick={() => {
                setAiOpen(true);
                setCloudPartner(null);
                setSelectedId(null);
                setShowChatMobile(true);
              }}
            >
              <span className="zamin-ai-avatar" aria-hidden="true">
                <Sparkles />
              </span>
              <div className="conv-mid">
                <b>
                  Zamin AI <BadgeCheck className="zamin-ai-check" size={14} aria-label="Rasmiy akkaunt" />
                </b>
                <span className="muted">@zamin_ai · Rasmiy Aqlli Yordamchi</span>
              </div>
              <span className="zamin-ai-tag" aria-hidden="true">
                <Sparkles size={16} />
              </span>
            </button>
          )}

          {filtered.map((c) => {
            const uname = c.user?.username || 'foydalanuvchi';
            const unread = c.unread > 0;
            return (
              <button
                type="button"
                className={`conv-item${c.id === selectedId ? ' active' : ''}${unread ? ' unread' : ''}`}
                key={c.id}
                onClick={() => {
                  setSelectedId(c.id);
                  setAiOpen(false);
                  setShowChatMobile(true);
                }}
              >
                <Avatar user={c.user ?? { username: '?', avatar: '' }} size="md" online={c.online} />
                <div className="conv-mid">
                  <b>
                    {c.user?.name || uname}
                    {!!c.streak && (
                      <span className="conv-streak">
                        <Flame /> {c.streak}
                      </span>
                    )}
                  </b>
                  {/* oxirgi xabar matni • vaqt (yoki hali xabar bo'lmasa @username) */}
                  <span className="muted">
                    {c.lastText ? `${c.lastText} • ${convTime(c.lastAt)}` : `@${uname}`}
                  </span>
                </div>
                <div className="conv-right">
                  {unread && <span className="badge">{c.unread}</span>}
                  {unread && <span className="unread-dot" aria-label="O'qilmagan xabar" />}
                </div>
              </button>
            );
          })}
          {q && filtered.length === 0 && filteredCloud.length === 0 && <p className="empty">Suhbat topilmadi</p>}

          {filteredCloud.length > 0 && (
            <div className="cloud-users">
              <p className="cloud-users-title">
                <Cloud /> {t('cloud.users')}
              </p>
              {filteredCloud.map((p) => {
                const cloudUnread =
                  (cloudUnreadId[p.username] || 0) > getReadId(user?.username || '', p.username) ||
                  (!cloudUnreadId[p.username] && isUnreadFrom(p.username, cloudLast[p.username]));
                const rawLast = cloudLastText[p.username] || '';
                const lastLine = rawLast
                  ? rawLast.replace(/\s+/g, ' ').slice(0, 44) + (rawLast.length > 44 ? '…' : '')
                  : `@${p.username}`;
                return (
                  <button
                    type="button"
                    className={`conv-item${cloudPartner?.username === p.username ? ' active' : ''}${cloudUnread ? ' unread' : ''}`}
                    key={`cloud-${p.username}`}
                    onClick={() => {
                      setCloudPartner(p);
                      setSelectedId(null);
                      setAiOpen(false);
                      setShowChatMobile(true);
                    }}
                  >
                    <Avatar
                      user={{ username: p.username, avatar: p.avatar_url || '' }}
                      size="md"
                      online={onlineUsers.includes(p.username)}
                    />
                    <div className="conv-mid">
                      <b>{p.full_name || p.username}</b>
                      <span className="muted">{lastLine}</span>
                    </div>
                    <div className="conv-right">
                      {cloudLast[p.username] && (
                        <span className="conv-time">{convTime(cloudLast[p.username])}</span>
                      )}
                      {cloudUnread && <span className="unread-dot" aria-label="O'qilmagan xabar" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      <section className={`direct-chat${showChatMobile ? '' : ' hide-mobile'}`}>
        {aiOpen ? (
          <ZaminAIChat
            onBack={() => {
              setAiOpen(false);
              setShowChatMobile(false);
            }}
          />
        ) : cloudPartner ? (
          <CloudChat
            partner={cloudPartner}
            onBack={() => {
              setCloudPartner(null);
              setShowChatMobile(false);
            }}
          />
        ) : selectedId ? (
          <ChatWindow key={selectedId} conversationId={selectedId} onBack={() => setShowChatMobile(false)} />
        ) : (
          <div className="direct-chat-empty">
            <MessageCircle />
            <p>Yangi suhbat boshlang</p>
            <button type="button" className="btn-primary" onClick={() => setNewChatOpen(true)}>
              Yangi xabar
            </button>
          </div>
        )}
      </section>

      {newChatOpen && (
        <NewChatModal
          onClose={() => setNewChatOpen(false)}
          onOpen={(id) => {
            setSelectedId(id);
            setShowChatMobile(true);
            load().catch(() => {});
          }}
        />
      )}

      {noteEditor.open && (
        <NoteEditorModal
          note={noteEditor.note}
          onClose={() => setNoteEditor({ open: false, note: null })}
          onSaved={() => load().catch(() => {})}
        />
      )}
    </div>
  );
}
