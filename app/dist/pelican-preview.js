// Runs only inside opaque, sandboxed gallery cards. Fullscreen, comparison and
// downloaded originals retain their own clocks. The CSP pins this exact script.
export function previewClock() {
  const raf = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  const callbacks = new Map();
  let counter = 0, scheduled = 0, due = 0, rate = 0;

  function schedule() {
    if (rate && !scheduled && callbacks.size) scheduled = raf(tick);
  }
  function tick(now) {
    scheduled = 0;
    if (now >= due - 1) {
      const period = 1000 / (rate || 30);
      due = (due && now - due < period ? due : now) + period;
      for (const key of [...callbacks.keys()]) {
        const callback = callbacks.get(key);
        if (!callback) continue;
        callbacks.delete(key);
        callback(now);
      }
    }
    schedule();
  }
  window.requestAnimationFrame = callback => {
    callbacks.set(++counter, callback);
    schedule();
    return counter;
  };
  window.cancelAnimationFrame = key => callbacks.delete(key);

  let frozen = [], timelines = [];
  function pause() {
    cancel(scheduled);
    scheduled = 0;
    frozen = document.getAnimations().filter(a => a.playState === "running");
    timelines = [...document.querySelectorAll("svg")].filter(s => !s.animationsPaused?.());
    for (const a of frozen) a.pause();
    for (const svg of timelines) svg.pauseAnimations?.();
  }
  document.addEventListener("DOMContentLoaded", () => {
    // Produce a real vector frame even if the user prefers reduced motion.
    tick(performance.now());
    if (!rate) pause();
  }, {once: true});
  window.addEventListener("message", event => {
    if (event.source !== window.parent) return;
    const next = event.data?.traceOnePreview;
    if (![0, 24, 30].includes(next) || rate === next) return;
    rate = next;
    if (!rate) return pause();
    for (const a of frozen) a.play();
    for (const svg of timelines) svg.unpauseAnimations?.();
    frozen = [];
    timelines = [];
    due = 0;
    schedule();
  });
}

export const clockSource = "(" + previewClock.toString() + ")();";
