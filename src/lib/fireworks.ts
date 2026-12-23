/** Yangi yil so'zlari yozilganda mushakbozlik otadi. */
const WORDS = ['yangi yil', '2027', 'tabriklayman', 'с новым годом', 'с новым', 'yangi yil bilan'];

export function maybeFireworks(text: string): boolean {
  const value = (text || '').toLowerCase();
  if (!WORDS.some((w) => value.includes(w))) return false;
  window.dispatchEvent(new CustomEvent('iz:confetti', { detail: { fireworks: true } }));
  return true;
}
