import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  Image as ImageIcon,
  MapPin,
  Music,
  RefreshCw,
  Settings,
  Sparkles,
  Timer,
  Type,
  Video,
  Wand2,
  X,
  Zap,
  ZapOff,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MUSIC_TRACKS } from '../data/mockData';
import { api } from '../api/client';
import { compressImage, compressToLimit } from '../lib/media';
import { createCloudPost, uploadMedia } from '../lib/cloud';
import { addCoins } from '../lib/useCoins';
import { bumpQuest, refreshQuestCounters } from '../lib/useQuests';
import { isDoubleCoins } from '../lib/useMarket';

type Mode = 'POST' | 'STORY' | 'REEL';
type Panel = null | 'music' | 'filters' | 'timer' | 'settings';

interface Filter {
  key: string;
  label: string;
  css: string;
}

const FILTERS: Filter[] = [
  { key: 'normal', label: 'Normal', css: 'none' },
  { key: 'gold', label: 'Warm Gold', css: 'sepia(0.35) saturate(1.45) hue-rotate(-8deg)' },
  { key: 'neon', label: 'Cyber Neon', css: 'contrast(1.25) saturate(1.6) hue-rotate(25deg)' },
  { key: 'vintage', label: 'Vintage', css: 'sepia(0.55) contrast(1.1) brightness(0.95)' },
  { key: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.28)' },
];

const BOOST_CSS = 'brightness(1.16) contrast(1.14)';
const CITIES = ['Toshkent', 'Samarqand', 'Buxoro', "O'zbekiston"];
const MODES: Mode[] = ['POST', 'STORY', 'REEL'];

interface Capture {
  type: 'image' | 'video';
  url: string;
}

interface MobileCameraCreateProps {
  onClose: () => void;
}

/** Telefon uchun to'liq ekranli Instagram-uslubida kamera + tahrirlash + Supabase ulashish. */
export function MobileCameraCreate({ onClose }: MobileCameraCreateProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const holdRef = useRef<number | null>(null);
  const holdStartedRef = useRef(false);
  const countdownRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);
  const recordStartRef = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraPhotoRef = useRef<HTMLInputElement>(null);
  const cameraVideoRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>('POST');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [filterKey, setFilterKey] = useState('normal');
  const [boost, setBoost] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);
  const [captureTimer, setCaptureTimer] = useState<0 | 3 | 10>(0);
  const [videoLimit, setVideoLimit] = useState<15 | 30 | 60>(30);
  const [torch, setTorch] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [music, setMusic] = useState('');
  const [location, setLocation] = useState('');
  const [cameraError, setCameraError] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [flashOn, setFlashOn] = useState(false);
  const [captured, setCaptured] = useState<Capture | null>(null);
  const [overlayText, setOverlayText] = useState('');
  const [caption, setCaption] = useState('');
  const [textOpen, setTextOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const activeFilter = FILTERS.find((f) => f.key === filterKey) || FILTERS[0];
  const combinedCss = [activeFilter.css === 'none' ? '' : activeFilter.css, boost ? BOOST_CSS : '']
    .filter(Boolean)
    .join(' ') || 'none';

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  /** Jonli kamera oqimi: bloklansa xato chiqarmay, telefonning haqiqiy kamera tugmalariga o'tamiz. */
  useEffect(() => {
    let alive = true;
    let settled = false;
    stopCamera();

    const fallback = () => {
      if (!alive || settled) return;
      settled = true;
      window.clearTimeout(timeout);
      setCameraError(true);
    };

    // Telegram ichki brauzeri kabi getUserMedia'ni javobsiz qoldiradigan holatlar uchun.
    const timeout = window.setTimeout(fallback, 4000);

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        fallback();
        return;
      }
      const constraints: MediaStreamConstraints[] = [
        { video: { facingMode }, audio: true },
        { video: { facingMode }, audio: false },
        { video: true, audio: false },
      ];
      for (const c of constraints) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia(c);
          if (!alive || settled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          settled = true;
          window.clearTimeout(timeout);
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play().catch(() => {});
          }
          setCameraError(false);
          setTorch(false);
          return;
        } catch {
          /* keyingi variantga o'tamiz */
        }
      }
      fallback();
    };
    start();

    return () => {
      alive = false;
      window.clearTimeout(timeout);
      if (countdownRef.current) window.clearInterval(countdownRef.current);
      if (tickRef.current) window.clearInterval(tickRef.current);
      if (holdRef.current) window.clearTimeout(holdRef.current);
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      stopCamera();
    };
  }, [facingMode, stopCamera]);

  /** Tahrirlashdan qaytganda jonli oqimni qayta ulaymiz. */
  useEffect(() => {
    if (!captured && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [captured]);

  /** Chiroq (torch) — qo'llab-quvvatlagan telefonlarda haqiqiy LED, aks holda ekran chaqnog'i. */
  const toggleTorch = async () => {
    const next = !torch;
    setTorch(next);
    const track = streamRef.current?.getVideoTracks()[0];
    const caps = track?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
    if (track && caps && 'torch' in caps) {
      try {
        await track.applyConstraints({
          advanced: [{ torch: next } as MediaTrackConstraintSet],
        });
        return;
      } catch {
        /* qo'llab-quvvatlanmasa ekran chaqnog'i */
      }
    }
    if (next) {
      setFlashOn(true);
      window.setTimeout(() => setFlashOn(false), 220);
      showToast('Bu qurilmada LED chiroq yo‘q — ekran chaqnog‘i ishlatildi');
    }
  };

  const triggerFlash = () => {
    setFlashOn(true);
    window.setTimeout(() => setFlashOn(false), 180);
  };

  /** Rasmni jonli filtr + yorug'lik + matn qatlami bilan olamiz. */
  const takePhoto = useCallback(() => {
    const video = videoRef.current;
    if (cameraError || !video || video.videoWidth === 0) {
      cameraPhotoRef.current?.click();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.filter = combinedCss;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    if (overlayText.trim()) {
      const text = overlayText.trim();
      const fontSize = Math.max(24, Math.round(canvas.width / 16));
      ctx.save();
      ctx.font = `800 ${fontSize}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#fff';
      ctx.fillText(text, canvas.width / 2, canvas.height - fontSize * 2, canvas.width - 40);
      ctx.restore();
    }
    setCaptured({ type: 'image', url: canvas.toDataURL('image/jpeg', 0.88) });
    triggerFlash();
  }, [cameraError, combinedCss, facingMode, overlayText]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  }, []);

  const startRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || recorderRef.current?.state === 'recording') {
      cameraVideoRef.current?.click();
      return;
    }
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(
      (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
    );
    try {
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorderRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'video/webm' });
        if (blob.size < 1000) {
          showToast('Video yozilmadi, qayta urinib ko‘ring');
          setRecording(false);
          setRecordProgress(0);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => setCaptured({ type: 'video', url: String(reader.result) });
        reader.readAsDataURL(blob);
        setRecording(false);
        setRecordProgress(0);
      };
      rec.start(200);
      recordStartRef.current = Date.now();
      setRecording(true);
      setRecordProgress(0);
      tickRef.current = window.setInterval(() => {
        const passed = Date.now() - recordStartRef.current;
        const pct = Math.min(100, (passed / (videoLimit * 1000)) * 100);
        setRecordProgress(pct);
        if (pct >= 100) {
          if (tickRef.current) window.clearInterval(tickRef.current);
          tickRef.current = null;
          stopRecording();
        }
      }, 120);
    } catch {
      cameraVideoRef.current?.click();
    }
  }, [stopRecording, videoLimit]);

  /** Taymer (3s / 10s) bilan suratga olish. */
  const scheduleCapture = () => {
    if (captureTimer === 0) {
      takePhoto();
      return;
    }
    setCountdown(captureTimer);
    let left = captureTimer;
    countdownRef.current = window.setInterval(() => {
      left -= 1;
      if (left <= 0) {
        if (countdownRef.current) window.clearInterval(countdownRef.current);
        countdownRef.current = null;
        setCountdown(null);
        takePhoto();
      } else {
        setCountdown(left);
      }
    }, 1000);
  };

  const onShutterDown = () => {
    holdStartedRef.current = false;
    holdRef.current = window.setTimeout(() => {
      holdStartedRef.current = true;
      startRecording();
    }, 450);
  };

  const onShutterUp = () => {
    if (holdRef.current) window.clearTimeout(holdRef.current);
    holdRef.current = null;
    if (holdStartedRef.current) {
      holdStartedRef.current = false;
      stopRecording();
      return;
    }
    if (mode === 'REEL') {
      if (recording) stopRecording();
      else startRecording();
      return;
    }
    if (recording) {
      stopRecording();
      return;
    }
    scheduleCapture();
  };

  /** Galereya: tayyor rasm yoki video tanlash — kamera bo'lmasa ham 100% ishlaydi. */
  const pickGallery = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 14 * 1024 * 1024) {
      showToast('Fayl juda katta (14 MB gacha)');
      return;
    }
    try {
      if (file.type.startsWith('image/')) {
        const url = await compressImage(file);
        setCaptured({ type: 'image', url });
      } else if (file.type.startsWith('video/')) {
        const url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Videoni o'qib bo'lmadi"));
          reader.readAsDataURL(file);
        });
        setCaptured({ type: 'video', url });
      } else {
        showToast('Faqat rasm yoki video tanlang');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    }
  };

  const retake = () => {
    setCaptured(null);
    setOverlayText('');
    setCaption('');
    setTextOpen(false);
    setLocOpen(false);
  };

  /** To'g'ridan-to'g'ri Supabase posts jadvaliga yuklash. */
  const share = async () => {
    if (!captured || busy) return;
    setBusy(true);
    try {
      let mediaUrl = captured.url;
      if (captured.type === 'image') {
        mediaUrl = (await uploadMedia(captured.url, 'mobile-create')) ?? (await compressToLimit(captured.url));
      } else {
        mediaUrl = (await uploadMedia(captured.url, 'mobile-create')) ?? captured.url;
        if (!mediaUrl.startsWith('data:') && !mediaUrl.startsWith('http')) throw new Error('Video yuklanmadi');
      }
      const tag = mode === 'STORY' ? '[STORY]' : mode === 'REEL' ? '[REEL]' : '[POST]';
      const extras = [
        overlayText.trim() ? `Matn: ${overlayText.trim()}` : '',
        location.trim() ? `Joylashuv: ${location.trim()}` : '',
        music ? `Musiqa: ${music}` : '',
      ].filter(Boolean);
      const fullCaption = [tag, caption.trim(), ...extras].filter(Boolean).join('\n');

      const created = await createCloudPost({
        username: user?.username || 'anonim',
        caption: fullCaption,
        media_url: mediaUrl,
      });
      if (!created) throw new Error('Supabase bazasiga ulanib bo‘lmadi');

      // Lokal server mavjud bo'lsa story/reel qo'shimcha ko'rinishi uchun (xatolik e'tiborsiz).
      if (mode === 'STORY') {
        api('/stories', { method: 'POST', body: { image: mediaUrl, text: overlayText || caption } }).catch(() => {});
      }
      addCoins(isDoubleCoins() ? 20 : 10);
      bumpQuest('post', 1);
      refreshQuestCounters();
      window.dispatchEvent(new Event('iz:stories-changed'));
      window.dispatchEvent(new Event('iz:counters'));
      showToast(
        mode === 'STORY' ? 'Story Supabase’ga yuklandi' : mode === 'REEL' ? 'Reel Supabase’ga yuklandi' : 'Post Supabase’ga yuklandi',
        'success'
      );
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Yuklashda xatolik');
      setBusy(false);
    }
  };

  const togglePanel = (p: Exclude<Panel, null>) => setPanel((cur) => (cur === p ? null : p));

  const railItems: { key: Exclude<Panel, null>; label: string; Icon: LucideIcon; active?: boolean }[] = [
    { key: 'music', label: 'Musiqa', Icon: Music, active: !!music },
    { key: 'filters', label: 'Filtrlar', Icon: Sparkles, active: filterKey !== 'normal' },
    { key: 'settings', label: 'Yorug‘lik', Icon: Wand2, active: boost },
    { key: 'timer', label: 'Taymer', Icon: Timer, active: captureTimer > 0 || videoLimit !== 30 },
  ];

  return (
    <div className="mcc-root" role="dialog" aria-label="Kontent yaratish">
      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        hidden
        onChange={(e) => {
          pickGallery(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraPhotoRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          pickGallery(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraVideoRef}
        type="file"
        accept="video/*"
        capture="environment"
        hidden
        onChange={(e) => {
          pickGallery(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <canvas ref={canvasRef} hidden />

      {!captured ? (
        <>
          {/* Jonli kamera oqimi / qorong'i zaxira fon */}
          <div className={`mcc-viewport${cameraError ? ' no-camera' : ''}`}>
            <video
              ref={videoRef}
              className="mcc-video"
              autoPlay
              playsInline
              muted
              style={{ filter: combinedCss, transform: facingMode === 'user' ? 'scaleX(-1)' : undefined }}
            />
            {cameraError && (
              <div className="mcc-no-camera">
                <span className="mcc-no-camera-icon">
                  <Camera size={34} />
                </span>
                <b>Kontent yaratish</b>
                <p>Telefon kamerasi yoki galereyadan rasm va video tanlang.</p>
                <div className="mcc-native-actions">
                  <button type="button" className="mcc-gallery-cta" onClick={() => cameraPhotoRef.current?.click()}>
                    <Camera size={16} /> Kamera orqali rasmga olish
                  </button>
                  <button type="button" className="mcc-gallery-cta alt" onClick={() => cameraVideoRef.current?.click()}>
                    <Video size={16} /> Kamera orqali video olish
                  </button>
                  <button type="button" className="mcc-gallery-cta ghost" onClick={() => fileRef.current?.click()}>
                    <ImageIcon size={16} /> Galereyadan tanlash
                  </button>
                </div>
              </div>
            )}
            {overlayText.trim() && <div className="mcc-live-text">{overlayText.trim()}</div>}
            {flashOn && <div className="mcc-flash" />}
            {recording && (
              <div className="mcc-rec-badge">
                <i /> REC {Math.round(recordProgress)}%
              </div>
            )}
            {countdown !== null && <div className="mcc-countdown">{countdown}</div>}
          </div>

          {/* Yuqori panel */}
          <header className="mcc-top">
            <button type="button" className="mcc-icon-btn" onClick={onClose} aria-label="Yopish">
              <X size={22} />
            </button>
            <div className="mcc-top-center glass">
              <button
                type="button"
                className={`mcc-chip${torch ? ' active' : ''}`}
                onClick={toggleTorch}
                title="Chiroq"
              >
                {torch ? <Zap size={16} /> : <ZapOff size={16} />}
              </button>
              <button
                type="button"
                className="mcc-chip"
                onClick={() => setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))}
                title="Tezlik"
              >
                {speed}x
              </button>
              <button
                type="button"
                className={`mcc-chip${captureTimer > 0 ? ' active' : ''}`}
                onClick={() => setCaptureTimer((t) => (t === 0 ? 3 : t === 3 ? 10 : 0))}
                title="Taymer"
              >
                {captureTimer === 0 ? 'Off' : `${captureTimer}s`}
              </button>
            </div>
            <button
              type="button"
              className={`mcc-icon-btn${panel === 'settings' ? ' active' : ''}`}
              onClick={() => togglePanel('settings')}
              aria-label="Sozlamalar"
            >
              <Settings size={21} />
            </button>
          </header>

          {/* Chap vertikal shisha tugmalar */}
          <aside className="mcc-rail">
            {railItems.map(({ key, label, Icon, active }) => (
              <button
                key={key}
                type="button"
                className={`mcc-rail-btn${panel === key || active ? ' active' : ''}`}
                onClick={() => togglePanel(key)}
                title={label}
              >
                <Icon size={19} />
                <span>{label}</span>
              </button>
            ))}
          </aside>

          {/* Yon panellar */}
          {panel === 'music' && (
            <div className="mcc-sheet">
              <div className="mcc-sheet-head">
                <b>
                  <Music size={15} /> Musiqa tanlash
                </b>
                <button type="button" onClick={() => setPanel(null)} aria-label="Yopish">
                  <X size={16} />
                </button>
              </div>
              <button type="button" className={`mcc-music-row${!music ? ' active' : ''}`} onClick={() => setMusic('')}>
                Musiqa yo‘q {!music && <Check size={14} />}
              </button>
              {MUSIC_TRACKS.map((track) => (
                <button
                  key={track}
                  type="button"
                  className={`mcc-music-row${music === track ? ' active' : ''}`}
                  onClick={() => {
                    setMusic(track);
                    setPanel(null);
                  }}
                >
                  <Music size={13} /> {track} {music === track && <Check size={14} />}
                </button>
              ))}
            </div>
          )}

          {panel === 'filters' && (
            <div className="mcc-sheet">
              <div className="mcc-sheet-head">
                <b>
                  <Sparkles size={15} /> Jonli filtrlar
                </b>
                <button type="button" onClick={() => setPanel(null)} aria-label="Yopish">
                  <X size={16} />
                </button>
              </div>
              <div className="mcc-filter-list">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`mcc-filter-item${filterKey === f.key ? ' active' : ''}`}
                    onClick={() => setFilterKey(f.key)}
                  >
                    <span className="mcc-filter-preview" style={{ filter: f.css }} />
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {panel === 'timer' && (
            <div className="mcc-sheet">
              <div className="mcc-sheet-head">
                <b>
                  <Timer size={15} /> Video limiti
                </b>
                <button type="button" onClick={() => setPanel(null)} aria-label="Yopish">
                  <X size={16} />
                </button>
              </div>
              <div className="mcc-option-row">
                {([15, 30, 60] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={videoLimit === s ? 'active' : ''}
                    onClick={() => setVideoLimit(s)}
                  >
                    {s}s
                  </button>
                ))}
              </div>
              <p className="mcc-sheet-hint">Suratga olish taymeri: {captureTimer ? `${captureTimer} soniya` : 'o‘chirilgan'}</p>
            </div>
          )}

          {panel === 'settings' && (
            <div className="mcc-sheet">
              <div className="mcc-sheet-head">
                <b>
                  <Wand2 size={15} /> Yorug‘lik va tiniqlik
                </b>
                <button type="button" onClick={() => setPanel(null)} aria-label="Yopish">
                  <X size={16} />
                </button>
              </div>
              <button
                type="button"
                className={`mcc-boost-btn${boost ? ' active' : ''}`}
                onClick={() => setBoost((v) => !v)}
              >
                <Wand2 size={15} /> {boost ? 'Yorug‘lik kuchaytirilgan' : 'Yorug‘likni kuchaytirish'} {boost && <Check size={14} />}
              </button>
              <p className="mcc-sheet-hint">
                Tezlik: {speed}x • Chiroq: {torch ? 'yoqilgan' : 'o‘chirilgan'} • Kamera: {facingMode === 'user' ? 'old' : 'orqa'}
              </p>
            </div>
          )}

          {/* Pastki boshqaruv */}
          <footer className="mcc-bottom">
            <div className="mcc-native-bar" aria-label="Telefon kamerasi">
              <button type="button" className="mcc-native-btn" onClick={() => cameraPhotoRef.current?.click()}>
                <Camera size={16} /> Rasmga olish
              </button>
              <button type="button" className="mcc-native-btn alt" onClick={() => cameraVideoRef.current?.click()}>
                <Video size={16} /> Video olish
              </button>
            </div>

            <div className="mcc-shutter-wrap">
              <svg className="mcc-progress-ring" viewBox="0 0 100 100" aria-hidden="true">
                <circle className="mcc-progress-bg" cx="50" cy="50" r="45" />
                {recording && (
                  <circle
                    className="mcc-progress-fill"
                    cx="50"
                    cy="50"
                    r="45"
                    strokeDasharray={`${(recordProgress / 100) * 283} 283`}
                  />
                )}
              </svg>
              <button
                type="button"
                className={`mcc-shutter${recording ? ' recording' : ''}`}
                onPointerDown={onShutterDown}
                onPointerUp={onShutterUp}
                onPointerLeave={() => {
                  if (holdRef.current) window.clearTimeout(holdRef.current);
                  holdRef.current = null;
                  holdStartedRef.current = false;
                }}
                aria-label="Suratga olish yoki video yozish"
              />
            </div>

            <div className="mcc-bottom-row">
              <button
                type="button"
                className="mcc-gallery-btn"
                onClick={() => fileRef.current?.click()}
                aria-label="Galereya"
                title="Galereya"
              >
                <ImageIcon size={22} />
              </button>

              <div className="mcc-mode-carousel">
                {MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={mode === m ? 'active' : ''}
                    onClick={() => {
                      if (recording) stopRecording();
                      setMode(m);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="mcc-gallery-btn"
                onClick={() => setFacingMode((f) => (f === 'user' ? 'environment' : 'user'))}
                aria-label="Kamerani almashtirish"
                title="Old / Orqa kamera"
              >
                <RefreshCw size={20} />
              </button>
            </div>
          </footer>
        </>
      ) : (
        /* ===== Olingandan keyingi tahrirlash ekrani ===== */
        <div className="mcc-edit">
          <header className="mcc-edit-top">
            <button type="button" className="mcc-icon-btn" onClick={retake} aria-label="Qayta olish">
              <ArrowLeft size={21} />
            </button>
            <div className="mcc-edit-tools">
              <button
                type="button"
                className={`mcc-chip${textOpen ? ' active' : ''}`}
                onClick={() => {
                  setTextOpen((v) => !v);
                  setLocOpen(false);
                }}
                title="Matn qo'shish"
              >
                <Type size={15} /> Matn
              </button>
              <button
                type="button"
                className={`mcc-chip${locOpen ? ' active' : ''}`}
                onClick={() => {
                  setLocOpen((v) => !v);
                  setTextOpen(false);
                }}
                title="Joylashuv"
              >
                <MapPin size={15} /> Joylashuv
              </button>
            </div>
            <button type="button" className="mcc-icon-btn" onClick={onClose} aria-label="Yopish">
              <X size={20} />
            </button>
          </header>

          <div className="mcc-edit-preview">
            {captured.type === 'image' ? (
              <img src={captured.url} alt="Olingan rasm" style={{ filter: combinedCss }} />
            ) : (
              <video
                src={captured.url}
                controls
                playsInline
                autoPlay
                loop
                style={{ filter: combinedCss }}
                onLoadedMetadata={(e) => {
                  e.currentTarget.playbackRate = speed;
                }}
              />
            )}
            {overlayText.trim() && <div className="mcc-edit-overlay">{overlayText.trim()}</div>}
          </div>

          {(textOpen || locOpen) && (
            <div className="mcc-edit-pop">
              {textOpen ? (
                <>
                  <span>
                    <Type size={14} /> Rasm ustiga matn
                  </span>
                  <input
                    value={overlayText}
                    onChange={(e) => setOverlayText(e.target.value)}
                    placeholder="Rasm ustiga yozing..."
                    maxLength={120}
                    autoFocus
                  />
                </>
              ) : (
                <>
                  <span>
                    <MapPin size={14} /> Joylashuv
                  </span>
                  <div className="mcc-city-row">
                    {CITIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={location === c ? 'active' : ''}
                        onClick={() => setLocation((cur) => (cur === c ? '' : c))}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Shahar / joylashuv..."
                    maxLength={80}
                  />
                </>
              )}
            </div>
          )}

          <div className="mcc-edit-bottom">
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Izoh yozing..."
              rows={2}
              maxLength={2200}
            />
            <div className="mcc-edit-foot">
              <span className="mcc-edit-mode">
                {mode} {music ? `• ${music}` : ''}
              </span>
              <button type="button" className="mcc-share-btn" disabled={busy} onClick={share}>
                {busy ? 'Yuklanmoqda...' : 'Ulashish'} <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MobileCameraCreate;
