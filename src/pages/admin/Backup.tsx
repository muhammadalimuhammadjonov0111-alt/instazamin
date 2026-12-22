import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, Download, RotateCcw, Upload } from 'lucide-react';
import { api, setToken } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import '../../styles/admin-common.css';
import '../../styles/admin-backup.css';

type Pending = 'restore' | 'reset' | null;

/** Admin: to'liq zaxira, tiklash va demo ma'lumotlarni qayta yuklash. */
export default function Backup() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupFile, setBackupFile] = useState<{ name: string; data: unknown } | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      const data = await api<Record<string, unknown>>('/admin/backup');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `instazamin-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Zaxira fayli yuklab olindi');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setDownloading(false);
    }
  };

  const pickFile = async (file?: File) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.app !== 'InstaZamin' || typeof data.tables !== 'object')
        throw new Error('Bu InstaZamin zaxira fayli emas');
      setBackupFile({ name: file.name, data });
      setPending('restore');
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Fayl o'qilmadi");
    }
  };

  const run = async () => {
    setBusy(true);
    try {
      if (pending === 'restore' && backupFile) {
        await api('/admin/restore', { method: 'POST', body: { backup: backupFile.data } });
      } else if (pending === 'reset') {
        await api('/admin/reset', { method: 'POST' });
      }
      setToken(null);
      navigate('/auth');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xatolik');
      setBusy(false);
      setPending(null);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Zaxira va tiklash</h1>
          <p>Barcha ma&apos;lumotlarni bitta faylga saqlang yoki kerak bo&apos;lsa qayta tiklang.</p>
        </div>
      </div>

      <div className="backup-grid">
        <section className="backup-card admin-card">
          <span className="backup-icon blue">
            <Download />
          </span>
          <b>To&apos;liq zaxira nusxa</b>
          <p className="muted small">
            Foydalanuvchilar, postlar, chatlar, izohlar, sozlamalar - hammasi bitta JSON faylda.
          </p>
          <button type="button" className="btn-primary" disabled={downloading} onClick={download}>
            <Download /> {downloading ? 'Tayyorlanmoqda...' : 'Zaxira yuklab olish'}
          </button>
        </section>

        <section className="backup-card admin-card">
          <span className="backup-icon purple">
            <Upload />
          </span>
          <b>Zaxirani tiklash</b>
          <p className="muted small">Avval yuklab olingan JSON faylni tanlang. Barcha hozirgi ma&apos;lumotlar almashtiriladi.</p>
          <input
            type="file"
            accept="application/json,.json"
            hidden
            ref={fileRef}
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button type="button" className="btn-outline" onClick={() => fileRef.current?.click()}>
            <Upload /> Fayl tanlash
          </button>
          {backupFile && <p className="backup-file small">{backupFile.name} tanlandi</p>}
        </section>

        <section className="backup-card admin-card danger-zone">
          <span className="backup-icon red">
            <RotateCcw />
          </span>
          <b>Demo ma&apos;lumotlarni qayta yuklash</b>
          <p className="muted small">
            Barcha hozirgi ma&apos;lumotlar o&apos;chib, boshlang&apos;ich demo ma&apos;lumotlar yuklanadi.
          </p>
          <button type="button" className="btn-danger" onClick={() => setPending('reset')}>
            <RotateCcw /> Qayta yuklash
          </button>
        </section>
      </div>

      <div className="backup-note admin-card">
        <span className="backup-icon">
          <Database />
        </span>
        <p className="muted small">
          Zaxira fayl faqat yozuvlarni (matn va media havolalarini) saqlaydi. Tiklangandan keyin xavfsizlik uchun
          tizimga qaytadan kirish so&apos;raladi.
        </p>
      </div>

      {pending && (
        <ConfirmDialog
          title={pending === 'restore' ? 'Zaxirani tiklash' : 'Demo ma’lumotlarni qayta yuklash'}
          text={
            pending === 'restore'
              ? `"${backupFile?.name}" faylidan tiklanadi. Hozirgi barcha ma'lumotlar almashtiriladi.`
              : "Hozirgi barcha ma'lumotlar o'chib, boshlang'ich demo ma'lumotlar yuklanadi. Davom etasizmi?"
          }
          confirmLabel={pending === 'restore' ? 'Tiklash' : 'Qayta yuklash'}
          danger
          busy={busy}
          onConfirm={run}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  );
}
