/** Finite, interruptible diagram motion. Static DOM is always the source of truth. */
export class FigureMotion {
  private animations = new Set<Animation>();
  private preference = matchMedia('(prefers-reduced-motion: reduce)');
  private firstView?: () => void;
  private seen = false;
  private observer: IntersectionObserver;
  private stop = () => { this.cancel(); this.onStop?.(); };
  private visibility = () => { if (document.hidden) this.stop(); };
  private preferenceChanged = () => {
    this.stop();
    this.root.querySelectorAll<HTMLButtonElement>('[data-replay-motion]').forEach(b => b.disabled = this.preference.matches);
  };

  constructor(private root: HTMLElement, private onStop?: () => void) {
    this.observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (!entry.isIntersecting) this.stop();
      if (!this.seen && entry.intersectionRatio >= .25 && this.firstView) {
        this.seen = true;
        if (this.enabled) this.firstView();
      }
    }, { threshold: [0, .25] });
    this.observer.observe(root);
    this.preference.addEventListener('change', this.preferenceChanged);
    document.addEventListener('visibilitychange', this.visibility);
    window.addEventListener('beforeprint', this.stop);
    this.preferenceChanged();
  }

  get enabled() {
    const rect = this.root.getBoundingClientRect();
    return !this.preference.matches && !document.hidden && rect.bottom > 0 && rect.top < innerHeight;
  }

  onceVisible(run: () => void) { this.firstView = run; }

  animate(element: Element, frames: Keyframe[], options: KeyframeAnimationOptions, cleanup?: () => void) {
    if (!this.enabled) { cleanup?.(); return; }
    const animation = element.animate(frames, { easing: 'ease-in-out', ...options });
    this.animations.add(animation);
    const done = () => { this.animations.delete(animation); cleanup?.(); };
    animation.finished.then(done, done);
    return animation;
  }

  pulse(element: Element | null, delay = 0) {
    if (!element) return;
    this.animate(element, [
      { boxShadow: 'inset 0 0 0 1px transparent', backgroundColor: 'transparent' },
      { boxShadow: 'inset 0 0 0 1px #659580', backgroundColor: '#dfebe1', offset: .45 },
      { boxShadow: 'inset 0 0 0 1px transparent', backgroundColor: 'transparent' },
    ], { duration: 650, delay });
  }

  /** A small labeled record moves between existing DOM positions without reflow. */
  fly(from: Element, to: Element, label: string, delay = 0) {
    if (!this.enabled) return;
    const root = this.root.getBoundingClientRect();
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (!a.width || !a.height || !b.width || !b.height) return;
    const packet = document.createElement('span');
    packet.className = 'bf-flight'; packet.textContent = label; packet.setAttribute('aria-hidden', 'true');
    this.root.append(packet);
    const x = (r: DOMRect) => r.left + r.width / 2 - root.left;
    const y = (r: DOMRect) => r.top + r.height / 2 - root.top;
    const transform = (r: DOMRect) => `translate(${x(r)}px, ${y(r)}px) translate(-50%, -50%)`;
    this.animate(packet, [
      { transform: transform(a), opacity: 0 },
      { transform: transform(a), opacity: 1, offset: .12 },
      { transform: transform(b), opacity: 1, offset: .85 },
      { transform: transform(b), opacity: 0 },
    ], { duration: 850, delay, fill: 'backwards' }, () => packet.remove());
  }

  cancel() { this.animations.forEach(a => a.cancel()); this.animations.clear(); }
  dispose() {
    this.cancel(); this.observer.disconnect();
    this.preference.removeEventListener('change', this.preferenceChanged);
    document.removeEventListener('visibilitychange', this.visibility);
    window.removeEventListener('beforeprint', this.stop);
  }
}
