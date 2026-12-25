import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Plus } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import type { Post, StoryGroup } from '../types';
import type { CloudPost } from '../lib/cloud';
import { fetchCloudPosts, subscribeCloudPosts } from '../lib/cloud';
import { CloudPostCard } from '../components/CloudPostCard';
import { PostCard } from '../components/PostCard';
import { LiveCounters } from '../components/LiveCounters';
import { NewYearCountdown } from '../components/WinterMagic';
import { SkeletonPost } from '../components/Skeleton';
import { StoriesBar } from '../components/StoriesBar';
import { LiveRooms } from '../components/LiveRooms';
import { StoryCreator } from '../components/StoryCreator';
import { StoryViewer } from '../components/StoryViewer';
import { NotificationBanner } from '../components/NotificationBanner';
import { SponsoredPostCard } from '../components/SponsoredPostCard';
import { fetchActiveSponsoredAds, type SponsoredAd } from '../lib/monetization';
import '../styles/home.css';

/** Bosh sahifa: stories paneli + feed. */
export default function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [cloudPosts, setCloudPosts] = useState<CloudPost[]>([]);
  const [ads, setAds] = useState<SponsoredAd[]>([]);
  const [storyIndex, setStoryIndex] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const { createdPost, clearCreatedPost } = useUI();
  const navigate = useNavigate();

  const loadAds = useCallback(() => {
    fetchActiveSponsoredAds().then(setAds).catch(() => setAds([]));
  }, []);

  const load = useCallback(async () => {
    // Supabase postlari lokal serverdan mustaqil yuklanadi.
    fetchCloudPosts()
      .then(setCloudPosts)
      .catch(() => {});
    loadAds();
    try {
      const [feed, stories] = await Promise.all([
        api<{ posts: Post[] }>('/feed'),
        api<{ groups: StoryGroup[] }>('/stories'),
      ]);
      setPosts(Array.isArray(feed?.posts) ? feed.posts : []);
      setGroups(Array.isArray(stories?.groups) ? stories.groups : []);
    } catch {
      // Lokal server yo'q (masalan Vercel) - bulutli postlar yetarli.
      setPosts([]);
    }
  }, [loadAds]);

  useEffect(() => {
    load()
      .catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'))
      .finally(() => setLoading(false));
  }, [load, showToast]);

  // Bulutdan real vaqtda yangi postlar.
  useEffect(
    () =>
      subscribeCloudPosts((post) => {
        setCloudPosts((cs) => [post, ...cs.filter((x) => x.id !== post.id)]);
        window.dispatchEvent(new Event('iz:counters'));
      }),
    []
  );

  // Admin reklama qo'shgan/o'chirganda lenta darhol yangilanadi.
  useEffect(() => {
    const refresh = () => loadAds();
    window.addEventListener('iz:monetization-changed', refresh);
    return () => window.removeEventListener('iz:monetization-changed', refresh);
  }, [loadAds]);

  // Create modalda story joylanganda lentadagi stories yangilanadi.
  useEffect(() => {
    const refresh = () => load().catch(() => {});
    window.addEventListener('iz:stories-changed', refresh);
    return () => window.removeEventListener('iz:stories-changed', refresh);
  }, [load]);

  // Create modaldan yangi post kelganda lentaning eng tepasiga qo'shamiz.
  useEffect(() => {
    if (!createdPost) return;
    setPosts((ps) => [createdPost, ...(Array.isArray(ps) ? ps : []).filter((p) => p.id !== createdPost.id)]);
    clearCreatedPost();
  }, [createdPost, clearCreatedPost]);

  const topId = posts.length ? posts.reduce((best, p) => (p.likes > best.likes ? p : best), posts[0]).id : null;

  // Har 5 ta oddiy postdan keyin bitta aktiv Hamkorlik posti qo'yiladi.
  const feedItems: Array<
    | { kind: 'cloud'; key: string; post: CloudPost }
    | { kind: 'local'; key: string; post: Post }
    | { kind: 'ad'; key: string; ad: SponsoredAd }
  > = [];
  let regularCount = 0;
  let adIndex = 0;
  const pushAd = () => {
    if (!ads.length) return;
    const ad = ads[adIndex % ads.length];
    adIndex += 1;
    feedItems.push({ kind: 'ad', key: `ad-${ad.id}-${adIndex}`, ad });
  };
  for (const c of cloudPosts) {
    feedItems.push({ kind: 'cloud', key: `cloud-${c.id}`, post: c });
    regularCount += 1;
    if (regularCount % 5 === 0) pushAd();
  }
  for (const p of posts) {
    feedItems.push({ kind: 'local', key: `post-${p.id}`, post: p });
    regularCount += 1;
    if (regularCount % 5 === 0) pushAd();
  }

  return (
    <>
      {/* Telefon ekraniga bildirishnoma — bepul Web Notifications */}
      <NotificationBanner />

      <NewYearCountdown />

      <div className="stories-panel card">
        <StoriesBar groups={groups} onOpen={setStoryIndex} onAdd={() => setCreating(true)} />
      </div>

      {/* Jonli suhbat xonalari — stories yonida (bosh sahifa tepasi) */}
      <LiveRooms />

      <LiveCounters />

      {loading ? (
        <>
          <SkeletonPost />
          <SkeletonPost />
        </>
      ) : feedItems.length > 0 ? (
        <>
          {feedItems.map((item) =>
            item.kind === 'cloud' ? (
              <CloudPostCard key={item.key} post={item.post} />
            ) : item.kind === 'local' ? (
              <PostCard
                key={item.key}
                post={item.post}
                top={item.post.id === topId}
                onRemoved={(id) => setPosts((ps) => ps.filter((x) => x.id !== id))}
              />
            ) : (
              <SponsoredPostCard key={item.key} ad={item.ad} />
            )
          )}
        </>
      ) : (
        <div className="home-empty card">
          <span className="he-icon">
            <Camera />
          </span>
          <h3>Hali post yoki Reels joylanmagan</h3>
          <p className="muted">Birinchi bo&apos;lib o&apos;zingiz joylang!</p>
          <button type="button" className="btn-primary" onClick={() => navigate('/create')}>
            <Plus /> Birinchi postni yaratish
          </button>
        </div>
      )}

      {storyIndex !== null && (
        <StoryViewer
          groups={groups}
          initialGroup={storyIndex}
          onClose={() => {
            setStoryIndex(null);
            load().catch(() => {});
          }}
        />
      )}
      {creating && (
        <StoryCreator onClose={() => setCreating(false)} onCreated={() => load().catch(() => {})} />
      )}
    </>
  );
}
