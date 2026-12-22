import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { Post } from '../types';
import { PostCard } from '../components/PostCard';
import { SkeletonPost } from '../components/Skeleton';
import '../styles/post.css';

/** Bitta post sahifasi (havola orqali ochilganda). */
export default function PostPage() {
  const { id } = useParams();
  const [post, setPost] = useState<Post | null>(null);
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    api<{ post: Post }>(`/posts/${id}`)
      .then((d) => setPost(d.post))
      .catch((err) => {
        showToast(err instanceof Error ? err.message : 'Xatolik');
        navigate('/');
      });
  }, [id, navigate, showToast]);

  if (!post) return <SkeletonPost />;

  return (
    <div className="post-page">
      <button type="button" className="btn-outline back-home" onClick={() => navigate(-1)}>
        <ArrowLeft /> Orqaga
      </button>
      <PostCard post={post} onRemoved={() => navigate('/')} />
    </div>
  );
}
