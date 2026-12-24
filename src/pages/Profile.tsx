import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ConnectionsType, Highlight, Post, ProfileData, ProfileTab, StoryGroup } from '../types';
import { Avatar } from '../components/Avatar';
import { ConnectionsModal } from '../components/ConnectionsModal';
import { EditProfileModal } from '../components/EditProfileModal';
import { PostModal } from '../components/PostModal';
import { SkeletonProfile } from '../components/Skeleton';
import { MediaThumb } from '../components/MediaThumb';
import { StoryViewer } from '../components/StoryViewer';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { RoleBadge } from '../components/RoleBadge';
import { MarketBadge } from '../components/MarketBadge';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { RadialShare } from '../components/RadialShare';
import { FrameRing } from '../components/FrameRing';
import { ProfileDashboard } from '../components/ProfileDashboard';
import { ProfileLinks } from '../components/ProfileLinks';
import { loadProfileLinks } from '../lib/profileLinks';
import { useFrames } from '../lib/useFrames';
import { useSpotlight } from '../lib/useSpotlight';
import { useLang } from '../lib/useLanguage';
import { usePins } from '../lib/usePins';
import { fetchCloudPostsByUsername, fetchCloudProfile, type CloudPost } from '../lib/cloud';
import '../styles/spotlight.css';
import { QRModal } from '../components/QRModal';
import { ShareLinkModal } from '../components/ShareLinkModal';
import { Crown, Heart, Link2, Lock, MessageCircle, Pin, Play, QrCode, Send, Share2, Trophy } from 'lucide-react';
import '../styles/profile.css';
import '../styles/profile-mobile.css';

/** Supabase postini ilova Post tipiga aylantiradi. */
function hashId(value: string): number {
  let h = 0;
  for (const ch of value) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return -(h % 1000000000) - 1;
}
function mapCloudToPost(c: CloudPost): Post {
  return {
    id: hashId(c.id),
    kind: c.media_type === 'video' ? 'reel' : 'post',
    caption: c.caption || '',
    location: '',
    created_at: c.created_at,
    archived: false,
    user_id: -1,
    username: c.username,
    name: '',
    avatar: '',
    likes: c.likes_count ?? 0,
    comments: 0,
    liked: false,
    saved: false,
    media: c.media_url
      ? [{ url: c.media_url, type: c.media_type === 'video' ? 'video' : 'image' }]
      : [],
    recentComments: [],
  };
}

/** Profil sahifasi: ma'lumotlar, highlights, tablar, postlar grid'i. */
export default function Profile() {
  const { username } = useParams();
  const { user: me, setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [profile, setProfile] = useState<ProfileData | null>(() =>
    me
      ? {
          user: me,
          stats: { posts: 0, followers: 0, following: 0 },
          isFollowing: false,
          isMe: !username || username === me.username,
        }
      : null
  );
  const [tab, setTab] = useState<ProfileTab>(() => (searchParams.get('tab') === 'saved' ? 'saved' : 'posts'));
  const [posts, setPosts] = useState<Post[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [highlightViewer, setHighlightViewer] = useState<StoryGroup | null>(null);
  const [connections, setConnections] = useState<ConnectionsType | null>(null);
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<Post | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const { equipped } = useFrames();
  const spotlightRef = useSpotlight<HTMLDivElement>();
  const { t } = useLang();
  const [shareLink, setShareLink] = useState<string | null>(null);

  const target = username ?? me?.username;

  const load = useCallback(async () => {
    if (!target) return;
    try {
      const data = await api<ProfileData>(`/users/${encodeURIComponent(target)}`);
      if (!data?.user) throw new Error('Profil topilmadi');
      setProfile(data);
      const activeTab: ProfileTab = !data.isMe && tab === 'saved' ? 'posts' : tab;
      if (activeTab !== tab) setTab(activeTab);
      const [postsData, highlightsData] = await Promise.all([
        api<{ posts: Post[] }>(`/users/${encodeURIComponent(target)}/posts?tab=${activeTab}`),
        api<{ highlights: Highlight[] }>(`/users/${encodeURIComponent(target)}/highlights`).catch(() => ({
          highlights: [],
        })),
      ]);
      setPosts(Array.isArray(postsData?.posts) ? postsData.posts : []);
      setHighlights(Array.isArray(highlightsData?.highlights) ? highlightsData.highlights : []);
    } catch {
      // Lokal server yo'q (masalan Vercel) - Supabase va localStorage'dan yuklaymiz
      try {
        const cloud = await fetchCloudProfile(target);
        const cloudPosts = await fetchCloudPostsByUsername(target);
        const activeTab: ProfileTab = tab;
        const list =
          activeTab === 'reels'
            ? cloudPosts.filter((c) => c.media_type === 'video')
            : activeTab === 'saved'
              ? []
              : cloudPosts;
        setProfile({
          user: {
            id: -1,
            username: target,
            name: cloud?.full_name || '',
            bio: cloud?.bio || '',
            avatar: cloud?.avatar_url || '',
          },
          stats: { posts: cloudPosts.length, followers: 0, following: 0 },
          isFollowing: false,
          isMe: target === me?.username,
        });
        setPosts(list.map(mapCloudToPost));
        setHighlights([]);
      } catch {
        setProfile({
          user: { id: -1, username: target, avatar: '', name: '', bio: '' },
          stats: { posts: 0, followers: 0, following: 0 },
          isFollowing: false,
          isMe: target === me?.username,
        });
        setPosts([]);
        setHighlights([]);
      }
    }
  }, [target, tab, me?.username]);

  useEffect(() => {
    load().catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'));
  }, [load, showToast]);

  if (!profile?.user) return <SkeletonProfile />;

  const { user, stats, isFollowing, isMe } = profile;
  // Raqamli vizitka: Telegram, sayt/YouTube va telefon havolalari.
  const profileLinks = loadProfileLinks(user.username);
  const vizitka = { ...profileLinks, website: profileLinks.website || user.website };
  const isPioneer = !!user.username && localStorage.getItem('instazamin_pioneer') === user.username;
  const { pins, toggle } = usePins(user.username);

  const toggleFollow = async () => {
    try {
      const data = await api<{ following: boolean; stats: typeof stats }>(`/users/${user.id}/follow`, {
        method: 'POST',
      });
      setProfile({ ...profile, isFollowing: data.following, stats: data.stats });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const profileUrl = `${window.location.origin}/profile/${user.username}`;

  const copyProfileLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      showToast('Havola nusxalandi!', 'success');
    } catch {
      window.prompt('Havolani nusxalang:', profileUrl);
    }
  };

  const openMessage = async () => {
    try {
      const data = await api<{ conversation: { id: number } }>(`/conversations/with/${user.id}`, {
        method: 'POST',
      });
      navigate(`/direct/${data.conversation.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  return (
    <>
      <div className="profile-page">
      <div className="profile card" ref={spotlightRef}>
        {/* Mobil qoplama banner (faqat <=768px ko'rinadi, desktopda display:none) */}
        <div className="profile-cover" aria-hidden="true" />
        <div className="profile-top">
          <div className="profile-avatar">
            <FrameRing frame={equipped}>
              <Avatar user={user} size="xl" />
            </FrameRing>
            {user.is_verified ? (
              <span className="profile-avatar-verified" aria-label="Tasdiqlangan akkaunt">
                <VerifiedBadge size={13} />
              </span>
            ) : null}
          </div>
          <div className="profile-head">
            {/* Mobil: to'liq ism @username ustida (desktopda yashiriladi) */}
            {user.name && <p className="profile-name profile-name-top">{user.name}</p>}
            <h2 className="profile-username">
              {user.username}
              {user?.is_verified ? <VerifiedBadge size={16} /> : null}
              {user.is_premium ? <Crown className="premium-badge" size={16} /> : null}
              {user.is_private ? <Lock className="private-lock" size={15} /> : null}
              <RoleBadge role={user.role} />
              {isMe && <MarketBadge />}
            </h2>
            <div className="stats">
              <span className="stat">
                <b><AnimatedNumber value={stats.posts} /></b>
                <span className="stat-label">{t('stat.post')}</span>
              </span>
              <button type="button" className="stat stat-btn" onClick={() => setConnections('followers')}>
                <b><AnimatedNumber value={stats.followers} /></b>
                <span className="stat-label">{t('stat.followers')}</span>
              </button>
              <button type="button" className="stat stat-btn" onClick={() => setConnections('following')}>
                <b><AnimatedNumber value={stats.following} /></b>
                <span className="stat-label">{t('stat.following')}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="profile-bio-block">
          {isPioneer && (
            <span className="pioneer-badge">
              <Trophy /> Birinchi Muallif #1
            </span>
          )}
          {user.name && <p className="profile-name">{user.name}</p>}
          {user.bio && <p className="bio">{user.bio}</p>}
          {/* Raqamli vizitka — shisha tugmalar (Telegram / Qo'ng'iroq / Veb-sayt) */}
          <ProfileLinks links={vizitka} />
        </div>

        <div className="profile-actions">
          {isMe ? (
            <>
              <button type="button" className="btn-outline profile-edit" onClick={() => setEditing(true)}>
                {t('profile.edit')}
              </button>
              <RadialShare
                className="btn-outline profile-share"
                title="Profilni ulashish"
                direction="down"
                trigger={
                  <>
                    <Share2 /> {t('profile.share')}
                  </>
                }
                items={[
                  { key: 'copy', label: 'Havolani nusxalash', icon: Link2, tone: 'copy', onClick: copyProfileLink },
                  { key: 'qr', label: 'QR-kod', icon: QrCode, tone: 'qr', onClick: () => setQrUrl(profileUrl) },
                  { key: 'dm', label: 'Direct orqali', icon: Send, tone: 'direct', onClick: () => setShareLink(profileUrl) },
                ]}
              />
            </>
          ) : (
            <>
              <button type="button" className="btn-primary" onClick={toggleFollow}>
                {isFollowing ? t('profile.unfollow') : t('profile.follow')}
              </button>
              <button type="button" className="btn-outline" onClick={openMessage}>
                {t('profile.message')}
              </button>
            </>
          )}
        </div>

        {highlights.length > 0 && (
          <div className="highlights-row">
            {highlights.map((h) => (
              <button
                type="button"
                className="highlight"
                key={h.id}
                onClick={() =>
                  setHighlightViewer({
                    user,
                    stories: [
                      { id: -h.id, image: h.image, text: h.title, created_at: '', seen: true },
                    ],
                  })
                }
              >
                <span className="highlight-ring">
                  <img src={h.image} alt={h.title} />
                </span>
                <span className="highlight-title">{h.title}</span>
              </button>
            ))}
          </div>
        )}

        <ProfileDashboard username={user.username} />

        <div className="profile-tabs">
          {(() => {
            const tabs: { key: ProfileTab; label: string }[] = [
              { key: 'posts', label: t('profile.posts') },
              { key: 'reels', label: t('profile.reels') },
              ...(isMe ? [{ key: 'saved' as ProfileTab, label: t('profile.saved') }] : []),
            ];
            const activeIndex = Math.max(0, tabs.findIndex((t) => t.key === tab));
            return (
              <>
                <span
                  className="tab-indicator"
                  style={{
                    width: `${100 / tabs.length}%`,
                    transform: `translateX(${activeIndex * 100}%)`,
                  }}
                />
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={`tab-btn${tab === t.key ? ' active' : ''}`}
                    onClick={() => setTab(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </>
            );
          })()}
        </div>
      </div>

      {posts.length > 0 ? (
        <div className="grid">
          {[...posts]
            .sort((a, b) => Number(pins.includes(String(b.id))) - Number(pins.includes(String(a.id))))
            .map((p) => {
              const pinned = pins.includes(String(p.id));
              return (
                <button type="button" className="thumb" key={p.id} onClick={() => setSelected(p)} title={p.caption}>
                  <MediaThumb media={p.media[0]} />
                  <span className="thumb-overlay">
                    <span>
                      <Heart fill="currentColor" /> {p.likes}
                    </span>
                    <span>
                      <MessageCircle fill="currentColor" /> {p.comments}
                    </span>
                  </span>
                  {pinned && (
                    <span className="pin-badge">
                      <Pin />
                    </span>
                  )}
                  {isMe && (
                    <span
                      className="thumb-pin"
                      role="button"
                      tabIndex={0}
                      title="Profil tepasiga qadash"
                      onClick={(e) => {
                        e.stopPropagation();
                        const res = toggle(p.id);
                        if (!res.ok) showToast("Ko'pi bilan 3 ta post qadash mumkin", 'error');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.stopPropagation();
                          toggle(p.id);
                        }
                      }}
                    >
                      <Pin />
                    </span>
                  )}
                  {p.media[0]?.type === 'video' && (
                    <span className="video-mark">
                      <Play />
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      ) : null}
      </div>

      {connections && (
        <ConnectionsModal userId={user.id} type={connections} onClose={() => setConnections(null)} />
      )}
      {editing && (
        <EditProfileModal
          user={user}
          onClose={() => setEditing(false)}
          onSaved={(u) => {
            setUser(u);
            setProfile({ ...profile, user: u });
          }}
        />
      )}
      {selected && <PostModal post={selected} onClose={() => setSelected(null)} />}
      {qrUrl && (
        <QRModal url={qrUrl} title="Profil QR-kodi" subtitle="Profilni ulashish uchun skanerlang" onClose={() => setQrUrl(null)} />
      )}
      {shareLink && (
        <ShareLinkModal link={shareLink} title="Profilni ulashish" onClose={() => setShareLink(null)} />
      )}
      {highlightViewer && (
        <StoryViewer groups={[highlightViewer]} initialGroup={0} onClose={() => setHighlightViewer(null)} />
      )}
    </>
  );
}
