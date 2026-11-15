const EVENT = "ssncee:ready";
let ready = false;

/** Called once the preloader has started opening, or straight away if it was skipped. */
export function markReady() {
  if (ready) return;
  ready = true;
  window.dispatchEvent(new Event(EVENT));
}

export function onReady(callback: () => void) {
  if (ready) {
    callback();
    return () => undefined;
  }
  window.addEventListener(EVENT, callback, { once: true });
  return () => window.removeEventListener(EVENT, callback);
}
