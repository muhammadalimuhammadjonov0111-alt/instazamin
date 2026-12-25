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
import '../styles/home.css';

/** Bosh sahifa: stories paneli + feed. */
export default function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [cloudPosts, setCloudPosts] = useState<CloudPost[]>([]);
  const [storyIndex, setStoryIndex] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const { createdPost, clearCreatedPost } = useUI();
  const navigate = useNavigate();

  const load = useCallback(async () => {
    // Supabase postlari lokal serverdan mustaqil yuklanadi.
    fetchCloudPosts()
      .then(setCloudPosts)
      .catch(() => {});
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
  }, []);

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
      ) : posts.length > 0 || cloudPosts.length > 0 ? (
        <>
          {cloudPosts.map((c) => (
            <CloudPostCard key={`cloud-${c.id}`} post={c} />
          ))}
          {posts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              top={p.id === topId}
              onRemoved={(id) => setPosts((ps) => ps.filter((x) => x.id !== id))}
            />
          ))}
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
