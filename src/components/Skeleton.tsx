import '../styles/skeleton.css';

interface SkeletonProps {
  className?: string;
}

/** Miltillovchi yuklanish bloki. */
export function Skeleton({ className = '' }: SkeletonProps) {
  return <span className={`skeleton ${className}`} aria-hidden="true" />;
}

/** Lenta uchun post skeleti. */
export function SkeletonPost() {
  return (
    <div className="sk-post">
      <div className="sk-post-head">
        <Skeleton className="sk-circle" />
        <div className="sk-lines">
          <Skeleton className="sk-line w40" />
          <Skeleton className="sk-line w25" />
        </div>
      </div>
      <Skeleton className="sk-media" />
      <div className="sk-post-foot">
        <Skeleton className="sk-line w70" />
        <Skeleton className="sk-line w45" />
      </div>
    </div>
  );
}

/** Butun ekran yuklanishi: logo, stories va postlar skeleti. */
export function AppSkeleton() {
  return (
    <div className="sk-screen">
      <div className="sk-topbar">
        <Skeleton className="sk-logo" />
        <Skeleton className="sk-circle sm" />
      </div>
      <div className="sk-stories">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="sk-story" />
        ))}
      </div>
      <SkeletonPost />
      <SkeletonPost />
    </div>
  );
}

/** Profil sahifasi skeleti. */
export function SkeletonProfile() {
  return (
    <div className="sk-profile">
      <div className="sk-profile-top">
        <Skeleton className="sk-avatar-xl" />
        <div className="sk-lines">
          <Skeleton className="sk-line w40" />
          <Skeleton className="sk-line w60" />
          <Skeleton className="sk-line w30" />
        </div>
      </div>
      <div className="sk-grid">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="sk-square" />
        ))}
      </div>
    </div>
  );
}

/** Reels kartasi skeleti. */
export function SkeletonReel() {
  return (
    <div className="sk-reel">
      <Skeleton className="sk-reel-inner" />
    </div>
  );
}

/** Ro'yxat qatori skeleti. */
export function SkeletonRow() {
  return (
    <div className="sk-row">
      <Skeleton className="sk-circle" />
      <div className="sk-lines">
        <Skeleton className="sk-line w50" />
        <Skeleton className="sk-line w30" />
      </div>
      <Skeleton className="sk-btn" />
    </div>
  );
}
