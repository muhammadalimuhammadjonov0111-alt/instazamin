import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Megaphone, Send } from 'lucide-react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { MediaPicker } from '../../components/MediaPicker';
import type { PostKind } from '../../types';
import '../../styles/admin-common.css';
import '../../styles/admin-sponsor.css';

type Tab = 'post' | 'story';

/** Admin: asosiy lentaga rasmiy / reklama post yoki story joylash. */
export default function Sponsor() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('post');
  const [media, setMedia] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [kind, setKind] = useState<PostKind>('post');
  const [sponsored, setSponsored] = useState(true);
  const [storyText, setStoryText] = useState('');
  const [busy, setBusy] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [lastUrl, setLastUrl] = useState('');

  const share = async () => {
    if (!media.length) {
      showToast('Avval rasm yoki video tanlang');
      return;
    }
    setBusy(true);
    try {
      if (tab === 'post') {
        await api('/admin/sponsor-post', {
          method: 'POST',
          body: { media: media[0], caption, location, kind, sponsored },
        });
        setLastUrl(kind === 'reel' ? '/reels' : '/');
        showToast('Rasmiy post lentaga joylandi');
        setCaption('');
        setLocation('');
      } else {
        await api('/admin/sponsor-story', { method: 'POST', body: { image: media[0], text: storyText } });
        setLastUrl('/');
        showToast('Rasmiy story joylandi');
        setStoryText('');
      }
      setMedia([]);
      setResetKey((k) => k + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Rasmiy post</h1>
          <p>Asosiy lentaga &quot;Rasmiy&quot; belgisi bilan post yoki story joylang.</p>
        </div>
      </div>

      <div className="admin-tabs sponsor-tabs">
        <button type="button" className={`admin-tab${tab === 'post' ? ' active' : ''}`} onClick={() => setTab('post')}>
          Post
        </button>
        <button type="button" className={`admin-tab${tab === 'story' ? ' active' : ''}`} onClick={() => setTab('story')}>
          Story
        </button>
      </div>

      <section className="sponsor-card admin-card">
        <div className="sponsor-preview-head">
          <BadgeCheck />
          <div>
            <b>InstaZamin Admin</b>
            <span className="muted">Rasmiy akkaunt</span>
          </div>
          {tab === 'post' && sponsored && <span className="sponsored-chip">Rasmiy</span>}
        </div>

        <MediaPicker
          key={resetKey}
          allowVideo={tab === 'post'}
          maxFiles={1}
          onChange={setMedia}
          hint={tab === 'post' ? 'Rasm yoki video tanlash uchun bosing' : 'Story uchun rasm tanlang'}
        />

        {tab === 'post' ? (
          <>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Post izohi..."
              maxLength={2200}
              rows={3}
            />
            <div className="sponsor-row">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Joylashuv (ixtiyoriy)"
                maxLength={100}
              />
              <div className="kind-toggle">
                <button type="button" className={`kind-btn${kind === 'post' ? ' active' : ''}`} onClick={() => setKind('post')}>
                  Post
                </button>
                <button type="button" className={`kind-btn${kind === 'reel' ? ' active' : ''}`} onClick={() => setKind('reel')}>
                  Reel
                </button>
              </div>
            </div>
            <label className="sponsor-check">
              <input type="checkbox" checked={sponsored} onChange={(e) => setSponsored(e.target.checked)} />
              <span>
                <b>Rasmiy / Reklama belgisi</b>
                <small className="muted">Postda oltin &quot;Rasmiy&quot; nishoni ko&apos;rinadi</small>
              </span>
            </label>
          </>
        ) : (
          <input
            value={storyText}
            onChange={(e) => setStoryText(e.target.value)}
            placeholder="Story matni (ixtiyoriy)"
            maxLength={200}
          />
        )}

        <div className="sponsor-foot">
          <span className="sponsor-note muted small">
            <Megaphone /> Post admin nomidan joylanadi
          </span>
          <button type="button" className="btn-primary" disabled={busy || !media.length} onClick={share}>
            <Send /> {busy ? 'Joylanmoqda...' : 'Joylash'}
          </button>
        </div>

        {lastUrl && (
          <p className="sponsor-done small">
            Joylandi. <Link to={lastUrl}>Ko&apos;rish</Link>
          </p>
        )}
      </section>
    </div>
  );
}
