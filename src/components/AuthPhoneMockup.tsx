import {
  Bookmark,
  Film,
  Heart,
  Home,
  MapPin,
  MoreHorizontal,
  MessageCircle,
  Search,
  Send,
  SquarePlus,
  UserPlus,
  Utensils,
} from 'lucide-react';
import '../styles/auth-phone.css';

const stories = [
  { name: 'Siz', avatar: '/mock/avatar-demo.jpg' },
  { name: 'madina', avatar: '/mock/avatar-madina.jpg' },
  { name: 'sardor', avatar: '/mock/avatar-sardor.jpg' },
  { name: 'toshkent', Icon: MapPin },
  { name: 'osh', Icon: Utensils },
];

/**
 * Kirish sahifasidagi telefon maketi:
 * ichida InstaZamin lentasi va suzib yuruvchi like/xabar animatsiyalari.
 */
export function AuthPhoneMockup() {
  return (
    <div className="phone-stage" aria-hidden="true">
      <div className="phone-aura" />

      <div className="phone">
        <div className="phone-island" />
        <div className="phone-screen">
          <div className="mini-top">
            <span className="mini-logo">InstaZamin</span>
            <Heart className="mini-top-icon" />
          </div>

          <div className="mini-stories">
            {stories.map((s) => (
              <div className="mini-story" key={s.name}>
                <span className={`mini-story-ring${s.name === 'Siz' ? ' own' : ''}`}>
                  {s.avatar ? (
                    <img src={s.avatar} alt="" />
                  ) : (
                    <span className="mini-story-icon">{s.Icon && <s.Icon />}</span>
                  )}
                </span>
                <span className="mini-story-name">{s.name}</span>
              </div>
            ))}
          </div>

          <div className="mini-post">
            <div className="mini-post-head">
              <img src="/mock/avatar-madina.jpg" alt="" />
              <div className="mini-post-user">
                <b>madina_travel</b>
                <span>Samarqand, O&apos;zbekiston</span>
              </div>
              <span className="mini-dots"><MoreHorizontal /></span>
            </div>

            <div className="mini-photo">
              <img src="/mock/auth-1.jpg" alt="" />
              <Heart className="mini-big-heart" fill="currentColor" strokeWidth={0} />
              <Heart className="mini-float-heart h1" fill="currentColor" strokeWidth={0} />
              <Heart className="mini-float-heart h2" fill="currentColor" strokeWidth={0} />
              <Heart className="mini-float-heart h3" fill="currentColor" strokeWidth={0} />
            </div>

            <div className="mini-actions">
              <Heart />
              <MessageCircle />
              <Send />
              <Bookmark className="mini-save" />
            </div>
            <div className="mini-likes">1 284 ta yoqtirish</div>
            <div className="mini-caption">
              <b>madina_travel</b> Samarqand ertalabki quyoshda
            </div>
          </div>

          <div className="mini-nav">
            <Home className="active" />
            <Search />
            <SquarePlus />
            <Film />
            <span className="mini-me">
              <img src="/mock/avatar-demo.jpg" alt="" />
            </span>
          </div>
        </div>
      </div>

      <div className="float-card float-like">
        <span className="float-badge badge-heart">
          <Heart fill="currentColor" />
        </span>
        <div>
          <b>tashkent_vibe</b>
          <span>yoqtirdi</span>
        </div>
      </div>
      <div className="float-card float-dm">
        <span className="float-badge badge-dm">
          <MessageCircle />
        </span>
        <div>
          <b>madina_travel</b>
          <span>Rasm zo&apos;r chiqdi!</span>
        </div>
      </div>
      <div className="float-card float-follow">
        <span className="float-badge badge-follow">
          <UserPlus />
        </span>
        <div>
          <b>sardor.dev</b>
          <span>sizni kuzatdi</span>
        </div>
      </div>
    </div>
  );
}
