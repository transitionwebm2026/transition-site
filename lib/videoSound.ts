import { sound } from './audio/engine';

/** The visitor's choice for every video: sound on until they mute one. Kept for the visit. */
let muteChosen = false;
/** Playing muted only because the browser refused sound: the next tap turns it on. */
const waiting = new Set<HTMLVideoElement>();
/** Videos being heard right now: the site's own soundtrack steps back for them. */
const audible = new Set<HTMLVideoElement>();

function unmuteOnTap(e: Event) {
  if (!waiting.size) return;
  // The video's own buttons decide for themselves.
  if ((e.target as Element).closest?.('[data-video-controls]')) return;
  // A touch that scrolled is not a gesture to the browser: unmuting then would pause the video.
  if (navigator.userActivation && !navigator.userActivation.isActive) return;
  waiting.forEach((v) => {
    if (!v.paused && !muteChosen) v.muted = false;
  });
  waiting.clear();
}

if (typeof window !== 'undefined') {
  for (const type of ['pointerup', 'touchend', 'keydown']) window.addEventListener(type, unmuteOnTap, true);
}

/**
 * Plays with sound, unless the visitor muted. Browsers allow sound only after a first tap on the site (e.g. someone
 * opening a shared link has not given one): then it plays muted until they touch the page.
 */
export function playVideo(v: HTMLVideoElement) {
  v.muted = muteChosen;
  v.play().catch((error: DOMException) => {
    if (error.name !== 'NotAllowedError' || v.muted) return;
    v.muted = true;
    waiting.add(v);
    v.play().catch(() => {});
  });
}

export function toggleSound(v: HTMLVideoElement) {
  muteChosen = !v.muted;
  v.muted = muteChosen;
  waiting.delete(v);
}

/** Call on play, pause and volume change, and with `gone` when the video leaves the page. */
export function trackAudible(v: HTMLVideoElement, gone = false) {
  if (!gone && !v.paused && !v.muted) audible.add(v);
  else audible.delete(v);
  audible.forEach((other) => {
    if (!other.isConnected) audible.delete(other);
  });
  sound.duck(audible.size > 0);
}
