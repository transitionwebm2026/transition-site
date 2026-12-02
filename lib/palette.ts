/** Single source of truth for colors used in WebGL. CSS tokens mirror the UI subset in app/globals.css. */
export const PALETTE = {
  // UI
  void: '#07060D',
  ink: '#F4ECE1',
  amber: '#FFB45C',
  muted: '#9A93A8',
  line: '#231E38',
  // Scene light
  indigo: '#1B1642',
  orange: '#FF7A45',
  rose: '#C9849A',
  gold: '#E9C46A',
  // Holograms
  holo: '#FFC98A',
  holoRim: '#FFE9C7',
} as const;
