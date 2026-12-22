import { useState } from 'react';
import { Ban, Bookmark, Flag, Link2, MoreHorizontal, UserMinus } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import '../styles/post-menu.css';

interface PostMenuProps {
  postUrl: string;
  saved: boolean;
  onSave: () => void;
  onUnfollow?: () => void;
  onBlock?: () => void;
  onReport: () => void;
}

/** Post boshidagi "3 nuqta" menyusi. */
export function PostMenu({ postUrl, saved, onSave, onUnfollow, onBlock, onReport }: PostMenuProps) {
  const [open, setOpen] = useState(false);
  const { showToast } = useToast();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      showToast('Havola nusxalandi!', 'success');
    } catch {
      window.prompt('Havolani nusxalang:', postUrl);
    }
  };

  return (
    <div className="post-menu-wrap">
      <button
        type="button"
        className="icon-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Ko'proq"
        aria-expanded={open}
      >
        <MoreHorizontal />
      </button>

      {open && (
        <>
          <span className="post-menu-backdrop" onClick={() => setOpen(false)} />
          <div className="post-menu">
            <button
              type="button"
              onClick={() => {
                copyLink();
                setOpen(false);
              }}
            >
              <Link2 /> Havolani nusxalash
            </button>
            <button
              type="button"
              onClick={() => {
                onSave();
                setOpen(false);
              }}
            >
              <Bookmark fill={saved ? 'currentColor' : 'none'} />
              {saved ? "Saqlanganlardan olib tashlash" : "Saqlanganlarga qo'shish"}
            </button>
            {onUnfollow && (
              <button
                type="button"
                onClick={() => {
                  onUnfollow();
                  setOpen(false);
                }}
              >
                <UserMinus /> Kuzatishni to&apos;xtatish
              </button>
            )}
            {onBlock && (
              <button
                type="button"
                onClick={() => {
                  onBlock();
                  setOpen(false);
                }}
              >
                <Ban /> Bloklash
              </button>
            )}
            <button
              type="button"
              className="danger"
              onClick={() => {
                onReport();
                setOpen(false);
              }}
            >
              <Flag /> Shikoyat qilish
            </button>
          </div>
        </>
      )}
    </div>
  );
}
