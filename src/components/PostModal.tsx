import type { Post } from '../types';
import { Modal } from './Modal';
import { PostCard } from './PostCard';

interface PostModalProps {
  post: Post;
  onClose: () => void;
  onRemoved?: (id: number) => void;
}

/** Postni katta oynada ko'rish (grid'dan bosilganda). */
export function PostModal({ post, onClose, onRemoved }: PostModalProps) {
  return (
    <Modal onClose={onClose} className="post-modal">
      <PostCard
        post={post}
        onRemoved={(id) => {
          onRemoved?.(id);
          onClose();
        }}
      />
    </Modal>
  );
}
