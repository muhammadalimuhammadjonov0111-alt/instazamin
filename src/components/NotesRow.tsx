import type { Note, User } from '../types';
import { Avatar } from './Avatar';
import { useLang } from '../lib/useLanguage';
import '../styles/direct.css';

interface NotesRowProps {
  notes: Note[];
  user?: User;
  onOwnClick: () => void;
  onView: (note: Note) => void;
}

/** Direct tepasidagi 24 soatlik eslatmalar - avatar ustida suzuvchi pufakchalar. */
export function NotesRow({ notes, user, onOwnClick, onView }: NotesRowProps) {
  const myNote = notes.find((n) => n.user_id === user?.id);
  const { t } = useLang();
  const others = notes.filter((n) => n.user_id !== user?.id);

  return (
    <div className="notes-row">
      <button type="button" className="note-item own-note" onClick={onOwnClick}>
        <span className={`note-bubble${myNote ? '' : ' empty'}`}>{myNote ? myNote.text : t('notes.write')}</span>
        <span className="note-avatar">
          <Avatar user={user ?? { username: 'siz', avatar: '' }} size="md" />
        </span>
        <span className="note-name">Siz</span>
      </button>
      {others.map((n) => (
        <button type="button" className="note-item" key={n.id} onClick={() => onView(n)}>
          <span className="note-bubble">{n.text}</span>
          <span className="note-avatar">
            <Avatar user={n} size="md" />
          </span>
          <span className="note-name">{n.username}</span>
        </button>
      ))}
    </div>
  );
}
