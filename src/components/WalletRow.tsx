import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import { CoinChip } from './CoinChip';
import { ArcadeGame } from './ArcadeGame';
import '../styles/arcade.css';

/** Tanga balansi + arkada o'yinini ochish tugmasi. */
export function WalletRow() {
  const [game, setGame] = useState(false);
  return (
    <div className="wallet-row">
      <CoinChip />
      <button
        type="button"
        className="wallet-game"
        onClick={() => setGame(true)}
        title="O'ynash va tanga yutish"
        aria-label="Arkada o'yini"
      >
        <Gamepad2 />
      </button>
      {game && <ArcadeGame onClose={() => setGame(false)} />}
    </div>
  );
}
