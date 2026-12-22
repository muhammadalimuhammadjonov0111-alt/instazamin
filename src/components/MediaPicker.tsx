import { useState } from 'react';
import { prepareMedia } from '../lib/media';
import { useToast } from '../context/ToastContext';
import { X } from 'lucide-react';
import '../styles/media-picker.css';

interface MediaPickerProps {
  multiple?: boolean;
  allowVideo?: boolean;
  maxFiles?: number;
  onChange: (media: string[]) => void;
  hint?: string;
}

/** Fayl tanlash va oldindan ko'rish (rasm/video). */
export function MediaPicker({
  multiple = false,
  allowVideo = true,
  maxFiles = 10,
  onChange,
  hint,
}: MediaPickerProps) {
  const [media, setMedia] = useState<string[]>([]);
  const { showToast } = useToast();

  const update = (list: string[]) => {
    setMedia(list);
    onChange(list);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const list = [...media];
    for (const file of Array.from(files)) {
      if (list.length >= maxFiles) {
        showToast(`Ko'pi bilan ${maxFiles} ta media`);
        break;
      }
      try {
        list.push(await prepareMedia(file));
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Xatolik');
      }
    }
    update(list);
  };

  const remove = (index: number) => update(media.filter((_, i) => i !== index));

  return (
    <div className="media-picker">
      <label className="dropzone">
        <input
          type="file"
          accept={allowVideo ? 'image/*,video/*' : 'image/*'}
          multiple={multiple}
          hidden
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <span className="empty-preview">{hint || 'Rasm tanlash uchun bosing'}</span>
      </label>
      {media.length > 0 && (
        <div className="media-previews">
          {media.map((m, i) => (
            <div className="mini-preview" key={`${i}-${m.slice(0, 24)}`}>
              {m.startsWith('data:video') ? (
                <video src={m} muted />
              ) : (
                <img src={m} alt={`media ${i + 1}`} />
              )}
              <button type="button" className="mini-remove" onClick={() => remove(i)}>
                <X />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
