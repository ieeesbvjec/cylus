/* Animate the light page as a pool flowing from or into the switch. */
(() => {
  'use strict';

  // Optional QA hook: window.__CYLUS_BLOB_DEBUG__ = { grow: 6000, drain: 6000 }
  // slows the blob for slow-motion inspection. Not used by the site itself.
  const debug = window.__CYLUS_BLOB_DEBUG__ || {};
  const GROW_MS = debug.grow || 960;   // dark -> light: the white blob floods out
  const DRAIN_MS = debug.drain || 880;  // light -> dark: the white blob drains back in
  const CAPTURE_MS = 250; // cap on waiting for swapped preview images

  // Mirrors --paper for both themes (stations.css). Used by the fallback
  // overlay only; the View Transitions path snapshots the real page.
  const BLOB_BG = { light: '#faf7f2', dark: '#101113' };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const reach = (x, y) =>
    Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

  /* Give swapped `.row-sketch` images a moment to decode so the incoming
     snapshot is complete. Resolves early once every image has settled. */
  function settleImages() {
    return new Promise(resolve => {
      const imgs = [...document.querySelectorAll('.row-sketch img')]
        .filter(img => !img.complete);
      if (!imgs.length) return resolve();
      const done = () => {
        clearTimeout(timer);
        for (const img of imgs) {
          img.removeEventListener('load', done);
          img.removeEventListener('error', done);
        }
        resolve();
      };
      const timer = setTimeout(done, CAPTURE_MS);
      for (const img of imgs) {
        img.addEventListener('load', done);
        img.addEventListener('error', done);
      }
    });
  }

  // Sample the travelling edge in polar coordinates. Different wave speeds
  // make the lobes roll past one another as the liquid spreads. Keep the same
  // cubic segments in every frame so the browser interpolates the surface.
  function clipFrames(x, y, reach, drain) {
    const count = 56, steps = 24;
    const point = (a, b, k) => (a + b * k).toFixed(1);
    const flow = drain ? -1 : 1;
    return Array.from({length: steps + 1}, (_, step) => {
      const t = step / steps;
      const front = reach * t * 1.03;
      const swell = Math.sin(Math.PI * t);
      const phase = flow * t;
      const rim = Array.from({length: count}, (_, i) => {
        const a = 2 * Math.PI * i / count;
        const bend = a + .045 * Math.sin(4*a + 3*phase);
        const wave = .26 * Math.sin(5*bend + 3*phase)
                   + .19 * Math.sin(9*a - 4*phase + .6)
                   + .075 * Math.sin(14*bend + 5*phase)
                   + .032 * Math.cos(18*a - 6*phase);
        const r = front + reach * .39 * swell * (1 - (1-t)**4) * wave;
        return [x + r * Math.cos(a), y + r * Math.sin(a)];
      });
      // Closed Catmull-Rom spline converted to cubic Beziers.
      const vertex = i => rim[(i + count) % count];
      const handle = (i, k) => vertex(i).map((v, axis) =>
        point(v, vertex(i+1)[axis] - vertex(i-1)[axis], k/6)).join(' ');
      let path = 'M' + handle(0,0);
      for (let i=0; i<count; i++) {
        path += 'C' + handle(i,1) + ' ' + handle(i+1,-1) + ' ' + handle(i+1,0);
      }
      return {clipPath: `path("${path}Z")`};
    });
  }

  const pour = 'cubic-bezier(.32,.08,.35,1)';
  const pull = 'cubic-bezier(.55,.02,.64,.96)';

  let run = 0;

  function viewTransitionToggle(goingDark, x, y, apply) {
    const root = document.documentElement;
    const mine = ++run;
    root.classList.remove('blob-grow', 'blob-drain');
    root.classList.add(goingDark ? 'blob-drain' : 'blob-grow');
    const vt = document.startViewTransition(() =>
      Promise.resolve(apply(goingDark)).then(settleImages));
    vt.ready.then(() => {
      root.animate(clipFrames(x, y, reach(x, y), goingDark), {
        duration: goingDark ? DRAIN_MS : GROW_MS,
        direction: goingDark ? 'reverse' : 'normal',
        easing: goingDark ? pull : pour,
        pseudoElement: goingDark
          ? '::view-transition-old(root)'
          : '::view-transition-new(root)',
      });
    }).catch(() => {});
    vt.finished.then(
      () => { if (mine === run) root.classList.remove('blob-grow', 'blob-drain'); },
      () => { if (mine === run) root.classList.remove('blob-grow', 'blob-drain'); }
    );
  }

  // Without snapshots, cover the page with the incoming colour during the swap.
  let overlay = null;

  function forceSettle() {
    if (!overlay) return;
    const { el, commit, applied } = overlay;
    overlay = null;
    el.remove();
    if (!applied) commit();
  }

  function overlayToggle(goingDark, x, y, apply) {
    const el = document.createElement('div');
    el.className = 'cylus-blob';
    el.style.cssText = `background:${BLOB_BG[goingDark ? 'dark' : 'light']}`;
    document.body.appendChild(el);
    const state = { el, commit: () => apply(goingDark), applied: false };
    overlay = state;
    const frames = clipFrames(x, y, reach(x, y), goingDark);
    el.animate(frames, { duration: GROW_MS * .65, easing: pour })
      .finished.then(() => {
        if (overlay !== state) return;   // superseded by a newer click
        state.applied = true;
        apply(goingDark);                 // hidden: the flat blob matches the new bg
        el.animate(frames, { duration: DRAIN_MS * .65, easing: pull, direction: 'reverse' })
          .finished.then(() => {
            if (overlay !== state) return;
            overlay = null;
            el.remove();
          }).catch(() => { if (overlay === state) { overlay = null; el.remove(); } });
      }).catch(() => { if (overlay === state) forceSettle(); });
  }

  function toggle(x, y, apply) {
    forceSettle(); // a blob already in flight finishes instantly
    const goingDark = document.documentElement.dataset.theme !== 'dark';
    if (reduced.matches || !CSS.supports('clip-path', 'path("M0 0L1 1Z")')) return apply(goingDark);
    if (typeof document.startViewTransition === 'function') {
      viewTransitionToggle(goingDark, x, y, apply);
    } else {
      overlayToggle(goingDark, x, y, apply);
    }
  }

  window.CylusBlob = { toggle };
})();
