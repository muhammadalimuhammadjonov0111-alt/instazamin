import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { RealtimeProvider } from './context/RealtimeContext';
import { UIProvider, useUI } from './context/UIContext';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { MobileHeader } from './components/MobileHeader';
import { QuickMessages } from './components/QuickMessages';
import { NewYearSnow } from './components/NewYearSnow';
import { RightPanel } from './components/RightPanel';
import { Create } from './components/Create';
import { ClickRipple } from './components/ClickRipple';
import { CoinBurst } from './components/CoinChip';
import { Confetti } from './components/Confetti';
import { MillionaireWatcher } from './components/MillionGoal';
import { DailyBonus } from './components/DailyBonus';
import { CoinGrants } from './components/CoinGrants';
import { CloudNotifications } from './components/CloudNotifications';
import { GiftCelebrationOverlay } from './components/GiftCelebrationOverlay';
import { PressBounce } from './components/PressBounce';
import { AmbientOrbs } from './components/AmbientOrbs';
import { Starfield } from './components/Starfield';
import { Aurora, MagicTrail } from './components/WinterMagic';
import { ScrollProgress } from './components/ScrollProgress';
import { FaceUnlock } from './components/FaceUnlock';
import { OfflineBanner } from './components/OfflineBanner';
import { PinLock } from './components/PinLock';
import { AppSkeleton } from './components/Skeleton';
import { InterestPicker } from './components/InterestPicker';
import { useInterests } from './lib/useInterests';
import Auth from './pages/Auth';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Reels from './pages/Reels';
import Direct from './pages/Direct';
import Chat from './pages/Chat';
import Profile from './pages/Profile';
import Activity from './pages/Activity';
import Settings from './pages/Settings';
import Premium from './pages/Premium';
import { VipStore } from './components/VipStore';
import { Market } from './components/Market';
import { AdminMonetization } from './components/AdminMonetization';
import PostPage from './pages/PostPage';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import AdminAnalytics from './pages/admin/Analytics';
import AdminUsers from './pages/admin/Users';
import AdminContent from './pages/admin/Content';
import AdminComments from './pages/admin/Comments';
import AdminReports from './pages/admin/Reports';
import AdminSupport from './pages/admin/Support';
import AdminWishes from './pages/admin/Wishes';
import AdminCloud from './pages/admin/CloudPanel';
import AdminAnnouncements from './pages/admin/Announcements';
import AdminSponsor from './pages/admin/Sponsor';
import AdminBackup from './pages/admin/Backup';
import AdminCards from './pages/admin/Cards';
import './styles/app.css';

/** /create yo'li modalni ochib, bosh sahifaga qaytaradi. */
function CreateRedirect() {
  const { openCreate } = useUI();
  useEffect(() => {
    openCreate();
  }, [openCreate]);
  return <Navigate to="/" replace />;
}

/**
 * Asosiy tuzilma (3 ustun):
 * chap panel (240px) | markaziy kontent (600px) | o'ng panel (320px)
 */
function Layout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const { chosen: interestsChosen } = useInterests();
  const isDirect = location.pathname.startsWith('/direct');
  const compactNav = location.pathname.startsWith('/explore') || isDirect;
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('instazamin_sidebar_width'));
    if (Number.isFinite(saved) && saved >= 76 && saved <= 250) return saved;
    return compactNav ? 76 : 240;
  });

  useEffect(() => {
    const saved = localStorage.getItem('instazamin_sidebar_width');
    if (!saved) setSidebarWidth(compactNav ? 76 : 240);
  }, [compactNav]);

  if (loading) return <AppSkeleton />;
  if (!user) return <Navigate to="/auth" replace />;

  const isCompact = sidebarWidth <= 100;
  const isProfile = location.pathname.startsWith('/profile');
  const isWide = isDirect || isProfile || location.pathname.startsWith('/reels');

  return (
    <div className={`app${isCompact ? ' app-compact' : ''}`} style={{ ['--sidebar-w' as string]: `${sidebarWidth}px` }}>
      <Sidebar width={sidebarWidth} onWidthChange={(w) => { setSidebarWidth(w); localStorage.setItem('instazamin_sidebar_width', String(w)); }} />
      {!isDirect && <MobileHeader />}
      <div className={`app-main${isDirect ? ' app-main-full' : ''}`}>
        <main
          key={location.pathname}
          className={`view page-enter${isWide ? ' view-wide' : ''}${isDirect ? ' view-full' : ''}`}
        >
          <Outlet />
        </main>
        {!isWide && <RightPanel />}
      </div>
      <BottomNav />
      {!isDirect && <QuickMessages />}
      <Create />
      {!interestsChosen && <InterestPicker />}
    </div>
  );
}

/** Faqat routing: qaysi yo'l qaysi sahifani ko'rsatadi. */
export default function App() {
  const [unlocked, setUnlocked] = useState(false);
  return (
    <AuthProvider>
      <ToastProvider>
        <RealtimeProvider>
          <UIProvider>
            <OfflineBanner />
            <PinLock />
            <AmbientOrbs />
            <Starfield />
            <div className="ny-garland" aria-hidden="true" />
            <NewYearSnow />
            <Aurora />
            <MagicTrail />
            <ScrollProgress />
            {!unlocked && <FaceUnlock onDone={() => setUnlocked(true)} />}
            <BrowserRouter>
              <ClickRipple />
              <CoinBurst />
              <Confetti />
              <MillionaireWatcher />
              <DailyBonus />
              <CoinGrants />
              <CloudNotifications />
              <GiftCelebrationOverlay />
              <PressBounce />
              <Routes>
                <Route path="/auth" element={<Auth />} />
                <Route element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="explore" element={<Explore />} />
                  <Route path="reels" element={<Reels />} />
                  <Route path="create" element={<CreateRedirect />} />
                  <Route path="direct" element={<Direct />} />
                  <Route path="direct/:id" element={<Chat />} />
                  <Route path="profile" element={<Profile />} />
                  <Route path="profile/:username" element={<Profile />} />
                  <Route path="post/:id" element={<PostPage />} />
                  <Route path="activity" element={<Activity />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="premium" element={<Premium />} />
                  <Route path="vip" element={<VipStore />} />
                  <Route path="market" element={<Market />} />
                </Route>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="analytics" element={<AdminAnalytics />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="content" element={<AdminContent />} />
                  <Route path="comments" element={<AdminComments />} />
                  <Route path="reports" element={<AdminReports />} />
                  <Route path="support" element={<AdminSupport />} />
                  <Route path="wishes" element={<AdminWishes />} />
                  <Route path="cloud" element={<AdminCloud />} />
                  <Route path="announcements" element={<AdminAnnouncements />} />
                  <Route path="sponsor" element={<AdminSponsor />} />
                  <Route path="cards" element={<AdminCards />} />
                  <Route path="monetization" element={<AdminMonetization />} />
                  <Route path="backup" element={<AdminBackup />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </UIProvider>
        </RealtimeProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
