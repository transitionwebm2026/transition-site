/**
 * Site copy. Everything marked PLACEHOLDER is temporary until the client sends the real content.
 */

export const COMPANY = {
  name: 'Transition',
  descriptor: 'Advertising Agency',
  /** PLACEHOLDER tagline */
  tagline: 'Every signal, one focus.',
} as const;

export type SymbolKind = 'prism' | 'orbit' | 'lens' | 'pulse' | 'grid';

export type Service = {
  slug: string;
  title: string;
  description: string;
  /** Which procedural 3D symbol the hologram shows. */
  symbol: SymbolKind;
  /** Longer intro for the service page. */
  intro: string;
  deliverables: readonly string[];
};

/** PLACEHOLDER services: everything below is to be replaced by the client's list. */
export const SERVICES: readonly Service[] = [
  {
    slug: 'brand-strategy',
    title: 'Brand Strategy',
    description: 'Positioning, identity and a story your audience remembers.',
    symbol: 'prism',
    intro:
      'We find the one thing your brand can own, then build the identity, voice and story that make it impossible to ignore.',
    deliverables: ['Positioning & messaging', 'Visual identity systems', 'Brand voice & guidelines', 'Launch & rebrand roll-outs'],
  },
  {
    slug: 'social-media',
    title: 'Social Media',
    description: 'Always-on content and community across every platform.',
    symbol: 'orbit',
    intro:
      'Consistent, native content for every platform your audience lives on, with a community team that keeps the conversation going.',
    deliverables: ['Platform strategy & calendars', 'Content creation', 'Community management', 'Monthly reporting'],
  },
  {
    slug: 'production',
    title: 'Content Production',
    description: 'Photo, video and motion made in-house, built for the feed.',
    symbol: 'lens',
    intro:
      'From concept to final cut in one studio: photography, video and motion designed for the way people actually watch.',
    deliverables: ['Campaign shoots', 'Short-form video & reels', 'Motion graphics', 'Product photography'],
  },
  {
    slug: 'performance',
    title: 'Performance Ads',
    description: 'Paid campaigns tuned daily for reach, leads and sales.',
    symbol: 'pulse',
    intro:
      'Paid media planned around your numbers. We test, measure and reallocate every day so the budget goes where it performs.',
    deliverables: ['Meta, TikTok & Google Ads', 'Funnel & audience strategy', 'Creative testing', 'Dashboards & attribution'],
  },
  {
    slug: 'digital',
    title: 'Web & Digital',
    description: 'Websites and digital experiences that turn attention into action.',
    symbol: 'grid',
    intro:
      'Fast, memorable websites and digital products that carry the brand all the way to the conversion.',
    deliverables: ['Websites & landing pages', 'UX & interface design', 'E-commerce', 'Interactive & 3D experiences'],
  },
];

/** PLACEHOLDER: shared working process shown on every service page. */
export const APPROACH = [
  { title: 'Discover', text: 'Audience, market and data first — we learn what moves the needle before we make anything.' },
  { title: 'Shape', text: 'One clear idea, designed and tested across every touchpoint it has to live on.' },
  { title: 'Launch & learn', text: 'We ship, measure and refine. Every result feeds the next round.' },
] as const;
