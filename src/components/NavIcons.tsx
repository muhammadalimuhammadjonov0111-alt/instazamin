import {
  RiHeart3Fill,
  RiHeart3Line,
  RiHome5Fill,
  RiHome5Line,
  RiMenu4Line,
  RiSearchAi3Line,
  RiSendInsFill,
  RiVideoFill,
  RiVideoLine,
} from 'react-icons/ri';
import { BsPlusSquareDotted } from 'react-icons/bs';

export interface NavIconProps {
  className?: string;
  active?: boolean;
}

/** Bosh sahifa - chiziqli/aktiv to'ldirilgan uycha. */
export function NavHome({ className, active }: NavIconProps) {
  const Cmp = active ? RiHome5Fill : RiHome5Line;
  return <Cmp size={24} className={className} />;
}

/** AI yulduzchali lupa. */
export function NavSearch({ className }: NavIconProps) {
  return <RiSearchAi3Line size={24} className={className} />;
}

/** Nuqtali zamonaviy "+" kvadrat. */
export function NavCreate({ className }: NavIconProps) {
  return <BsPlusSquareDotted size={24} className={className} />;
}

/** Reels - video chiziqli/aktiv. */
export function NavReels({ className, active }: NavIconProps) {
  const Cmp = active ? RiVideoFill : RiVideoLine;
  return <Cmp size={24} className={className} />;
}

/** Instagram Direct samolyotchasi. */
export function NavMessages({ className }: NavIconProps) {
  return <RiSendInsFill size={24} className={className} />;
}

/** Bildirishnomalar - yurakcha chiziqli/aktiv. */
export function NavHeart({ className, active }: NavIconProps) {
  const Cmp = active ? RiHeart3Fill : RiHeart3Line;
  return <Cmp size={24} className={className} />;
}

/** "Yana" menyusi. */
export function NavMenu({ className }: NavIconProps) {
  return <RiMenu4Line size={24} className={className} />;
}

export { RiSendInsFill };
