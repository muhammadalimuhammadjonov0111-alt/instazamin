import { useState } from 'react';
import { Check, Download, Share, Smartphone, X } from 'lucide-react';
import { useInstallPrompt } from '../lib/useInstallPrompt';
import { Modal } from './Modal';
import '../styles/install-app.css';

/** "Ilovani telefonga o'rnatish" tugmasi va iOS yo'riqnomasi. */
export function InstallApp() {
  const { install, isIos, installed } = useInstallPrompt();
  const [guide, setGuide] = useState(false);
  const [done, setDone] = useState(false);

  const handle = async () => {
    const result = await install();
    if (result === 'ios' || result === 'unavailable') setGuide(true);
    if (result === 'accepted') setDone(true);
  };

  if (installed || done) {
    return (
      <p className="install-done">
        <Check /> Ilova telefoningizga o'rnatilgan
      </p>
    );
  }

  return (
    <>
      <button type="button" className="install-btn" onClick={handle}>
        <Download /> Ilovani telefonga o&apos;rnatish
      </button>

      {guide && (
        <Modal onClose={() => setGuide(false)} className="install-guide">
          <div className="ig-head">
            <span className="ig-icon">
              <Smartphone />
            </span>
            <div>
              <h3>Ilovani o&apos;rnatish</h3>
              <p className="muted small">{isIos ? 'iPhone / iPad (Safari)' : 'Brauzer menyusidan'}</p>
            </div>
            <button type="button" className="ig-close" onClick={() => setGuide(false)} aria-label="Yopish">
              <X />
            </button>
          </div>

          {isIos ? (
            <ol className="ig-steps">
              <li>
                <Share /> Pastdagi <b>Ulashish</b> (Share) tugmasini bosing
              </li>
              <li>
                <Smartphone /> <b>&quot;Ekran asosiy oynasiga qo&apos;shish&quot;</b> (Add to Home Screen) ni tanlang
              </li>
              <li>
                <Check /> <b>Qo&apos;shish</b> tugmasini bosing - ilova ekraningizda paydo bo&apos;ladi
              </li>
            </ol>
          ) : (
            <ol className="ig-steps">
              <li>
                Brauzer menyusini (⋮) oching
              </li>
              <li>
                <b>&quot;Ilovani o&apos;rnatish&quot;</b> yoki <b>&quot;Bosh ekranga qo&apos;shish&quot;</b>ni tanlang
              </li>
            </ol>
          )}

          <button type="button" className="btn-primary" onClick={() => setGuide(false)}>
            Tushundim
          </button>
        </Modal>
      )}
    </>
  );
}
