import { useRef, useState } from 'react';
import { ImagePlus, Plus, X } from 'lucide-react';
import { prepareMedia } from '../lib/media';
import { useToast } from '../context/ToastContext';
import '../styles/create-uploader.css';

interface CreateUploaderProps {
  media: string[];
  onChange: (media: string[]) => void;
  allowVideo?: boolean;
  maxFiles?: number;
  hint?: string;
}

/** Drag & drop rasm/video yuklash maydoni va karusel ko'rinishi. */
export function CreateUploader({ media, onChange, allowVideo = true, maxFiles = 10, hint }: CreateUploaderProps) {
  const [dragging, setDragging] = useState(false);
  const [dropped, setDropped] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const addFiles = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    const list = [...media];
    const before = list.length;
    setBusy(true);
    for (const file of Array.from(files)) {
      if (list.length >= maxFiles) {
        showToast(`Ko'pi bilan ${maxFiles} ta fayl`);
        break;
      }
      if (!allowVideo && file.type.startsWith('video/')) {
        showToast("Bu bo'limda faqat rasm yuklanadi");
        continue;
      }
      try {
        list.push(await prepareMedia(file));
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Fayl yuklanmadi');
      }
    }
    onChange(list);
    setBusy(false);
    if (list.length > before) {
      const last = list[list.length - 1];
      showToast(
        last?.startsWith('data:video') ? "Video muvaffaqiyatli qo'shildi!" : "Rasm muvaffaqiyatli qo'shildi!",
        'success'
      );
    }
  };

  const bounce = () => {
    setDropped(true);
    window.setTimeout(() => setDropped(false), 460);
  };

  const remove = (index: number) => onChange(media.filter((_, i) => i !== index));

  return (
    <div className={`uploader${dropped ? ' dropped' : ''}`}>
      <input
        ref={inputRef}
        type="file"
        accept={allowVideo ? 'image/*,video/*' : 'image/*'}
        multiple={maxFiles > 1}
        hidden
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {media.length === 0 ? (
        <div
          className={`dropzone${dragging ? ' dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            bounce();
            addFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        >
          <span className="dropzone-icon">
            <ImagePlus />
          </span>
          <b>{dragging ? "Qo'yib yuboring..." : 'Rasm yoki videoni shu yerga tashlang'}</b>
          <span className="dropzone-sub">{hint || 'JPG, PNG, MP4 · 15MB gacha'}</span>
          <button
            type="button"
            className="dropzone-btn"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          >
            Kompyuterdan tanlash
          </button>
        </div>
      ) : (
        <div className="preview-strip">
          {media.map((m, i) => (
            <div className="preview-item" key={`${i}-${m.slice(0, 20)}`}>
              {m.startsWith('data:video') ? <video src={m} muted draggable={false} /> : <img src={m} alt={`media ${i + 1}`} draggable={false} />}
              <button type="button" className="preview-remove" onClick={() => remove(i)} aria-label="O'chirish">
                <X />
              </button>
              <span className="preview-index">{i + 1}</span>
            </div>
          ))}
          {media.length < maxFiles && (
            <button type="button" className="preview-add" onClick={() => inputRef.current?.click()}>
              <Plus />
              <span>Qo&apos;shish</span>
            </button>
          )}
        </div>
      )}

      {busy && (
        <div className="uploader-progress">
          <svg viewBox="0 0 44 44" className="donut" aria-hidden="true">
            <circle className="donut-track" cx="22" cy="22" r="18" />
            <circle className="donut-ring" cx="22" cy="22" r="18" />
          </svg>
          <span>Yuklanmoqda...</span>
        </div>
      )}
    </div>
  );
}
