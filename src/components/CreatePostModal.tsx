import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  Film,
  Image as ImageIcon,
  MapPin,
  Music,
  Palette,
  Send,
  Sparkles,
  Timer,
  Smile,
  X,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { useAuth } from '../context/AuthContext';
import { MUSIC_TRACKS, POST_FILTERS } from '../data/mockData';
import { compressToLimit, processImage, type AspectRatio } from '../lib/media';
import { addCoins } from '../lib/useCoins';
import { bumpQuest, refreshQuestCounters } from '../lib/useQuests';
import { isDoubleCoins } from '../lib/useMarket';
import { createCloudPost, uploadMedia } from '../lib/cloud';
import type { Post } from '../types';
import { CreateUploader } from './CreateUploader';
import { DrawCanvas } from './DrawCanvas';
import { EmojiPicker } from './EmojiPicker';
import { Modal } from './Modal';
import '../styles/create.css';

type Tab = 'post' | 'story' | 'reel' | 'draw';

const TABS: { key: Tab; label: string; Icon: LucideIcon }[] = [
  { key: 'post', label: 'Post', Icon: ImageIcon },
  { key: 'story', label: 'Story', Icon: Camera },
  { key: 'reel', label: 'Reel', Icon: Film },
  { key: 'draw', label: 'Chizish', Icon: Palette },
];

const RATIOS: { key: AspectRatio; label: string }[] = [
  { key: '1:1', label: '1:1 Kvadrat' },
  { key: '4:5', label: '4:5 Portret' },
  { key: '16:9', label: '16:9 Keng' },
  { key: 'original', label: 'Asl' },
];

const CITIES = ['Toshkent', 'Samarqand', 'Buxoro'];

/** "Yangi kontent yaratish" oynasi: Post / Story / Reel, filtr va nisbat bilan. */
export function CreatePostModal() {
  const { createOpen, closeCreate, notifyPostCreated } = useUI();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [tab, setTab] = useState<Tab>('post');
  const [media, setMedia] = useState<string[]>([]);
  const [filter, setFilter] = useState('none');
  const [ratio, setRatio] = useState<AspectRatio>('original');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [music, setMusic] = useState('');
  const [capsule, setCapsule] = useState(false);
  const [drawData, setDrawData] = useState<string | null>(null);
  const [storyText, setStoryText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!createOpen) return null;

  const reset = () => {
    setTab('post');
    setMedia([]);
    setFilter('none');
    setRatio('original');
    setCaption('');
    setLocation('');
    setMusic('');
    setCapsule(false);
    setDrawData(null);
    setStoryText('');
    setEmojiOpen(false);
    setBusy(false);
  };
  const close = () => {
    reset();
    closeCreate();
  };
  const switchTab = (next: Tab) => {
    if (next === tab) return;
    setTab(next);
    setMedia([]);
    setFilter('none');
    setRatio('original');
    setEmojiOpen(false);
  };

  const aiCaption = () => {
    const city = location || 'Toshkent';
    const openers = [
      `${city}da yana bir go'zal kun ✨`,
      `Yangi lahza, yangi hikoya - ${city} 🌿`,
      "Hayot go'zal - har kun yangi imkoniyat 💫",
      'Bugungi kayfiyat: ilhom va ranglar 🎨',
    ];
    const tags = ['#instazamin', '#toshkent', '#uzbekistan', '#travel', '#vibes', '#kunlik', '#photooftheday'];
    const picked = [...tags].sort(() => Math.random() - 0.5).slice(0, 3);
    setCaption(`${openers[Math.floor(Math.random() * openers.length)]}

${picked.join(' ')}`);
  };

  const first = media[0];
  const isVideo = !!first?.startsWith('data:video');
  const activeFilter = POST_FILTERS.find((f) => f.css === filter);
  const ratioClass = `ratio-${ratio.replace(':', '-')}`;

  const share = async () => {
    if (!media.length) return;
    setBusy(true);
    try {
      if (tab === 'story') {
        const image = await processImage(media[0], filter, ratio);
        await api('/stories', { method: 'POST', body: { image, text: storyText } });
        window.dispatchEvent(new Event('iz:stories-changed'));
        addCoins(5);
        refreshQuestCounters();
        showToast('Story joylandi', 'success');
      } else {
        const processed = await Promise.all(media.map((m) => processImage(m, filter, ratio)));
        try {
          const data = await api<{ post: Post; pioneer?: boolean }>('/posts', {
            method: 'POST',
            body: {
              media: processed,
              caption,
              location,
              music,
              capsule: capsule ? 30 : 0,
              kind: tab === 'reel' ? 'reel' : 'post',
            },
          });
          notifyPostCreated(data.post);
          // Boshqa akkauntlarda ham ko'rinsin - bulutga nusxa
          compressToLimit(processed[0])
            .then(async (compressed) => {
              const url = (await uploadMedia(compressed, 'posts')) ?? compressed;
              await createCloudPost({ username: user?.username || 'anonim', caption, media_url: url });
            })
            .catch(() => {});
          if (data.pioneer) {
            localStorage.setItem('instazamin_pioneer', user?.username || '');
            addCoins(100);
            window.dispatchEvent(new CustomEvent('iz:confetti'));
            showToast('Birinchi muallif! +100 ZaminCoin', 'success');
          }
        } catch {
          // Lokal server yo'q (Vercel) - to'g'ridan-to'g'ri Supabase'ga joylaymiz
          let cloudMedia = processed[0];
          if (!cloudMedia) throw new Error('Media tayyor emas');
          // Avval Storage'ga, bo'lmasa siqilgan dataURL
          cloudMedia = (await uploadMedia(cloudMedia, 'posts')) ?? (await compressToLimit(cloudMedia));
          const cloud = await createCloudPost({
            username: user?.username || 'anonim',
            caption,
            media_url: cloudMedia,
          });
          if (!cloud) throw new Error("Bulutga ulanish imkoni yo'q");
          showToast('Post bulutga joylandi', 'success');
        }
        addCoins(isDoubleCoins() ? 20 : 10);
        bumpQuest('post', 1);
        refreshQuestCounters();
        showToast(tab === 'reel' ? 'Reel joylandi' : 'Post ulashildi', 'success');
        navigate(tab === 'reel' ? '/reels' : '/');
      }
      reset();
      closeCreate();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik', 'error');
      setBusy(false);
    }
  };

  return (
    <Modal onClose={close} className={`create-modal${tab === 'draw' ? ' draw-mode' : ''}`}>
      <header className="create-head">
        <h3>Yangi kontent yaratish</h3>
        <button type="button" className="create-close" onClick={close} aria-label="Yopish">
          <X />
        </button>
      </header>

      <div className="create-tabs">
        <span
          className="create-tab-indicator"
          style={{
            width: `calc((100% - 40px - ${(TABS.length - 1) * 4}px) / ${TABS.length})`,
            transform: `translateX(calc(${TABS.findIndex((t) => t.key === tab)} * (100% + 4px)))`,
          }}
        />
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className={`create-tab${tab === key ? ' active' : ''}`}
            onClick={() => switchTab(key)}
          >
            <Icon /> {label}
          </button>
        ))}
      </div>

      <div className="create-body">
        {tab === 'draw' && (
          <DrawCanvas
            onChange={(d) => {
              setDrawData(d);
              setMedia(d ? [d] : []);
            }}
          />
        )}

        <CreateUploader
          media={media}
          onChange={setMedia}
          allowVideo={tab !== 'story'}
          maxFiles={tab === 'post' ? 10 : 1}
          hint={
            tab === 'story'
              ? 'Story uchun bitta rasm · JPG, PNG'
              : tab === 'reel'
                ? 'Reel uchun video yoki rasm · 15MB gacha'
                : 'JPG, PNG, MP4 · 10 tagacha fayl'
          }
        />

        {first && tab !== 'draw' && (
          <>
            <div className={`create-preview ${ratioClass}`}>
              {isVideo ? (
                <video src={first} muted autoPlay loop style={{ filter }} />
              ) : (
                <img src={first} alt="Ko'rinish" style={{ filter }} />
              )}
              <span className="preview-filter-name">{activeFilter?.name ?? 'Normal'}</span>
            </div>

            <div className="create-block">
              <span className="create-row-label">Filtrlar</span>
              <div className="filters-row">
                {POST_FILTERS.map((f) => (
                  <button
                    key={f.name}
                    type="button"
                    className={`filter-btn${filter === f.css ? ' active' : ''}`}
                    onClick={() => setFilter(f.css)}
                  >
                    <span className="filter-swatch">
                      {isVideo ? (
                        <video src={first} muted style={{ filter: f.css }} />
                      ) : (
                        <img src={first} alt={f.name} style={{ filter: f.css }} />
                      )}
                    </span>
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="create-block">
              <span className="create-row-label">Rasm nisbati</span>
              <div className="ratio-row">
                {RATIOS.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    className={`ratio-btn${ratio === r.key ? ' active' : ''}`}
                    onClick={() => setRatio(r.key)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'story' ? (
          <div className="caption-box">
            <textarea
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder="Story matni (ixtiyoriy)"
            />
            <div className="caption-tools">
              <span className="caption-count">{storyText.length}/300</span>
            </div>
          </div>
        ) : (
          <>
            <div className="caption-box">
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={2200}
                rows={3}
                placeholder="Izoh yozing..."
              />
              <div className="caption-tools">
                <button
                  type="button"
                  className="caption-ai-btn"
                  onClick={aiCaption}
                  title="AI Izoh"
                  aria-label="AI Izoh"
                >
                  <Sparkles />
                </button>
                <button
                  type="button"
                  className="caption-emoji-btn"
                  onClick={() => setEmojiOpen((v) => !v)}
                  aria-label="Emoji tanlash"
                >
                  <Smile />
                </button>
                <span className="caption-count">{caption.length}/2200</span>
              </div>
              {emojiOpen && (
                <div className="caption-emoji-pop">
                  <EmojiPicker
                    onPick={(emoji) => {
                      setCaption((c) => c + emoji);
                      setEmojiOpen(false);
                    }}
                  />
                </div>
              )}
            </div>

            <div className="create-block">
              <span className="create-row-label">Musiqa (ixtiyoriy)</span>
              <div className="music-chips">
                {MUSIC_TRACKS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`music-chip${music === m ? ' active' : ''}`}
                    onClick={() => setMusic(music === m ? '' : m)}
                  >
                    <Music /> {m.split(' - ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <button type="button" className={`capsule-toggle${capsule ? ' on' : ''}`} onClick={() => setCapsule((v) => !v)}>
              <Timer />
              <span className="capsule-toggle-text">
                <b>Vaqt kapsulasi</b>
                <small>30 soniyadan keyin ochilsin</small>
              </span>
              <span className="capsule-switch">
                <i />
              </span>
            </button>

            <div className="loc-wrap">
              <div className="loc-field">
                <MapPin />
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Joylashuv (ixtiyoriy)"
                  maxLength={100}
                />
              </div>
              <div className="city-chips">
                {CITIES.map((city) => (
                  <button
                    key={city}
                    type="button"
                    className={`city-chip${location === city ? ' active' : ''}`}
                    onClick={() => setLocation(location === city ? '' : city)}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <footer className="create-foot">
        <button type="button" className="btn-outline" onClick={close}>
          Bekor qilish
        </button>
        <button type="button" className="btn-primary" disabled={!media.length || busy} onClick={share}>
          <Send /> {busy ? 'Joylanmoqda...' : tab === 'story' ? "Story qo'shish" : 'Ulashish'}
        </button>
      </footer>
    </Modal>
  );
}
