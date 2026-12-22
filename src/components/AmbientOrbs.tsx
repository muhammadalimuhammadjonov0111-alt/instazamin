import '../styles/ambient.css';

/** Fon bo'ylab suzib yuruvchi neon nurlar (binafsha, pushti, ko'k). */
export function AmbientOrbs() {
  return (
    <div className="ambient" aria-hidden="true">
      <span className="orb orb-purple" />
      <span className="orb orb-pink" />
      <span className="orb orb-blue" />
    </div>
  );
}
