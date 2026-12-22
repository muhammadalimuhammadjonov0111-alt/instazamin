import { useEffect, useRef } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { addCoins } from '../lib/useCoins';

/** Admin bergan tangalarni olib, balansga qo'shadi. */
export function CoinGrants() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const done = useRef(false);

  useEffect(() => {
    if (!user || user.is_admin || done.current) return;
    done.current = true;
    api<{ amount: number }>('/coins/claim', { method: 'POST' })
      .then((d) => {
        if (d.amount > 0) {
          addCoins(d.amount);
          showToast(`Sizga ${d.amount.toLocaleString()} ZaminCoin sovg'a qilindi!`, 'success');
        }
      })
      .catch(() => {});
  }, [user, showToast]);

  return null;
}
