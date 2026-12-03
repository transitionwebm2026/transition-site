/**
 * Site copy. Everything marked PLACEHOLDER is temporary until the client sends the real content.
 */
import { APPROACH_AR, COMPANY_AR, SERVICES_AR } from './contentAr';
import type { Locale } from './i18n';

/**
 * PLACEHOLDER numbers, international format: replace with the real ones.
 * The rest is optional and stays off the site while empty.
 */
export const CONTACT: {
  phone: string;
  whatsapp: string;
  email: string;
  address: Record<Locale, string>;
  socials: Partial<Record<'instagram' | 'facebook' | 'tiktok' | 'linkedin' | 'youtube', string>>;
} = {
  phone: '+201000000000',
  whatsapp: '+201000000000',
  email: '',
  address: { en: '', ar: '' },
  /** Full links, e.g. instagram: 'https://instagram.com/…'. */
  socials: {},
};

/** A few lines about the agency, on the contact page. Hidden while empty. */
export const ABOUT: Record<Locale, string> = { en: '', ar: '' };

export const whatsappHref = (message?: string) =>
  `https://wa.me/${CONTACT.whatsapp.replace(/\D/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`;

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

/** The client's five services, in their order. PLACEHOLDER: the descriptions, intros and deliverables. */
export const SERVICES: readonly Service[] = [
  {
    slug: 'social-media',
    title: 'Social Media Management',
    description: 'Pages planned, filled and looked after on every platform.',
    symbol: 'orbit',
    intro: 'We run your pages end to end: the plan, the content, the community and the numbers behind them.',
    deliverables: ['Platform strategy & calendars', 'Content creation', 'Community management', 'Monthly reporting'],
  },
  {
    slug: 'media-production',
    title: 'Media Production',
    description: 'Photo, video and motion made in-house, built for the feed.',
    symbol: 'lens',
    intro: 'From concept to final cut in one studio: photography, video and motion designed for the way people actually watch.',
    deliverables: ['Campaign shoots', 'Short-form video & reels', 'Motion graphics', 'Product photography'],
  },
  {
    slug: 'branding',
    title: 'Branding',
    description: 'Positioning, identity and a story your audience remembers.',
    symbol: 'prism',
    intro: 'We find the one thing your brand can own, then build the identity, voice and story that make it impossible to ignore.',
    deliverables: ['Positioning & messaging', 'Visual identity systems', 'Brand voice & guidelines', 'Launch & rebrand roll-outs'],
  },
  {
    slug: 'web-development',
    title: 'Web Development',
    description: 'Websites that turn attention into action.',
    symbol: 'grid',
    intro: 'Fast, memorable websites and digital products that carry the brand all the way to the conversion.',
    deliverables: ['Websites & landing pages', 'UX & interface design', 'E-commerce', 'Interactive & 3D experiences'],
  },
  {
    slug: 'systems',
    title: 'Systems',
    description: 'Software that runs the work behind your business.',
    symbol: 'pulse',
    intro: 'Custom systems that organise your bookings, clients, teams and reports in one place.',
    deliverables: ['Management systems', 'Booking & CRM', 'Dashboards & reports', 'Integrations & automation'],
  },
];

/** PLACEHOLDER: shared working process shown on every service page. */
export const APPROACH = [
  { title: 'Discover', text: 'Audience, market and data first — we learn what moves the needle before we make anything.' },
  { title: 'Shape', text: 'One clear idea, designed and tested across every touchpoint it has to live on.' },
  { title: 'Launch & learn', text: 'We ship, measure and refine. Every result feeds the next round.' },
] as const;

type Content = {
  company: { name: string; descriptor: string; tagline: string };
  services: readonly Service[];
  approach: readonly { title: string; text: string }[];
};

const CONTENT: Record<Locale, Content> = {
  en: { company: COMPANY, services: SERVICES, approach: APPROACH },
  ar: {
    company: { name: COMPANY.name, ...COMPANY_AR },
    services: SERVICES.map((s, i) => ({ ...s, ...SERVICES_AR[i] })),
    approach: APPROACH_AR,
  },
};

export const getContent = (locale: Locale) => CONTENT[locale];
