// Shared rAF scrubber for the sector-splice bands.
// Each band exposes its viewport progress as a single CSS custom property `--p`
// (0 = band just entering from the bottom, 1 = band just left through the top).
// One loop drives every registered band so the scroll transition stays in sync.

const targets = new Set();
let rafId = null;

function tick() {
  const vh = window.innerHeight || 1;
  targets.forEach((el) => {
    const rect = el.getBoundingClientRect();
    const raw = (vh - rect.top) / (vh + rect.height);
    const p = raw < 0 ? 0 : raw > 1 ? 1 : raw;
    el.style.setProperty('--p', p.toFixed(4));
  });
  rafId = requestAnimationFrame(tick);
}

function start() {
  if (rafId == null) rafId = requestAnimationFrame(tick);
}

function stop() {
  if (rafId != null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

export function registerScrubTarget(el) {
  if (!el) return () => {};

  const reduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce) {
    el.style.setProperty('--p', '0.5');
    return () => {};
  }

  targets.add(el);
  start();

  return () => {
    targets.delete(el);
    if (targets.size === 0) stop();
  };
}
