import '@/components/hero-tree/hero-tree.css';

/**
 * Inner-page background: the home page's forest, blurred, with a thin layer of the page colour over it
 * (the same backdrop the home page settles into as you scroll). Decorative.
 */
export function PageGlow() {
  return (
    <div className="v2-backdrop v2-backdrop-still" aria-hidden="true">
      <div className="v2-backdrop-img" />
      <div className="v2-backdrop-dim" />
    </div>
  );
}
