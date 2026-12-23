import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  BarChart3,
  Crown,
  Filter,
  Headphones,
  Sparkles,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import '../styles/premium.css';

interface Benefit {
  key: string;
  title: string;
  text: string;
}

const BENEFIT_ICONS: Record<string, LucideIcon> = {
  verified: BadgeCheck,
  frame: Crown,
  filters: Filter,
  fast: Zap,
  stats: BarChart3,
  support: Headphones,
};

/** Premium imtiyozlari sahifasi. */
export default function Premium() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [premium, setPremium] = useState(Boolean(user?.is_premium));
  const [benefits, setBenefits] = useState<Benefit[]>([]);

  useEffect(() => {
    api<{ premium: boolean; benefits: Benefit[] }>('/premium')
      .then((d) => {
        setPremium(!!d?.premium);
        setBenefits(Array.isArray(d?.benefits) ? d.benefits : []);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Xatolik'));
  }, [showToast]);

  return (
    <div className="premium-page">
      <section className="premium-hero">
        <span className="premium-crown">
          <Crown />
        </span>
        <div className="premium-hero-text">
          <h2>
            InstaZamin <span>Premium</span>
          </h2>
          <p>Profilingiz yorqinroq bo&apos;lsin, imtiyozlardan birinchi bo&apos;lib foydalaning.</p>
        </div>
        <span className={`premium-status${premium ? ' active' : ''}`}>{premium ? 'Faol' : 'Faol emas'}</span>
      </section>

      <div className="premium-grid">
        {benefits.map((b) => {
          const Icon = BENEFIT_ICONS[b.key] ?? Sparkles;
          return (
            <div className="premium-benefit" key={b.key}>
              <span className="pb-icon">
                <Icon />
              </span>
              <b>{b.title}</b>
              <p>{b.text}</p>
            </div>
          );
        })}
      </div>

      <section className="premium-cta">
        <div>
          <b>Premium admin tomonidan beriladi</b>
          <p className="muted small">
            Administrator panelda istalgan foydalanuvchiga Premium obunani yoqishi yoki olib tashlashi mumkin.
          </p>
        </div>
        {user?.is_admin ? (
          <Link to="/admin" className="btn-primary">
            Admin panel
          </Link>
        ) : (
          <button
            type="button"
            className="btn-outline"
            onClick={() => showToast('Premium olish uchun administratorga murojaat qiling')}
          >
            Qanday olish mumkin?
          </button>
        )}
      </section>
    </div>
  );
}
