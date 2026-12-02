export {};

declare global {
  interface Window {
    /** Test/debug hook, only present with ?debug or ?shot. Used by scripts/shoot.mjs. */
    __transition?: {
      ready: () => boolean;
      /** Progress past the ring start (legacy, e.g. 0.6625) means "the ring, with that hologram in front". */
      scrollToProgress: (p: number, immediate?: boolean) => void;
      /** Bring service i to the front of the ring. */
      ring: (i: number) => void;
      /** Hold the icon explosion clock at E (0…1) for screenshots; null lets it run in real time again. */
      explode: (E: number | null) => void;
      state: () => unknown;
    };
  }
}
