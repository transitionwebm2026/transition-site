import { useStore } from '../store';
import { sound } from './engine';

const KEY = 'transition:sound';

/** Turn sound on/off. Call it from the click itself: browsers only start audio inside a user gesture. */
export function setSound(on: boolean) {
  if (on) sound.enable();
  else sound.disable();
  useStore.setState({ soundOn: on });
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Storage blocked (private mode): the choice just isn't remembered.
  }
}

/** The visitor's last choice, if any (pre-selects the matching button in the preloader). */
export function savedSound(): 'on' | 'off' | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'on' || v === 'off' ? v : null;
  } catch {
    return null;
  }
}
