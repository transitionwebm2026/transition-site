/**
 * The work shown inside each service, split in two: medical clients and everyone else.
 *
 * PLACEHOLDER: everything here is a sample. Names and numbers are deliberately blank — put in the real ones only.
 * - Brands: `layers` are SVG / transparent PNG files drawn on one shared artboard (`width` × `height`), bottom layer
 *   first; the sample is our own logo (scripts/brand-layers.mjs).
 * - Websites (real ones): `url` is shown live inside the device. A site that refuses to be framed (X-Frame-Options /
 *   frame-ancestors) needs `embed: false`; its screenshots are shown instead. Every site has screenshots under `shots`:
 *   node scripts/site-shots.mjs <shots> <url>.
 * - Social profiles: `url` links to the page; `avatar` and `posts` are image paths under /public (e.g. /work/a.jpg).
 * - Videos: `src` is a file under /public/videos or a full URL (mp4 / webm); `poster` is its still image.
 */
import type { Locale } from './i18n';
import type shots from './siteShots.json';

export const CATEGORIES = ['medical', 'others'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Text = Record<Locale, string>;

export type Platform = 'instagram' | 'facebook' | 'tiktok';

export type Profile = {
  name: Text;
  field: Text;
  platforms: readonly Platform[];
  url?: string;
  avatar?: string;
  posts?: readonly string[];
  /** Shown as written, e.g. '+120%'. */
  stats: readonly { label: Text; value: string }[];
  /** How the page was run. */
  story: readonly Text[];
};

export type Video = {
  title: Text;
  src?: string;
  poster?: string;
  /** 'tall' = 9:16 (reels), 'wide' = 16:9. */
  shape: 'tall' | 'wide';
};

const text = (en: string, ar: string): Text => ({ en, ar });

const STATS = [
  { label: text('Followers', 'المتابعين'), value: '—' },
  { label: text('Reach', 'الوصول'), value: '—' },
  { label: text('Engagement', 'التفاعل'), value: '—' },
];

const STORY = [
  text('Where the page started, and what it needed.', 'الصفحة بدأت إزاي، وكانت محتاجة إيه.'),
  text('The content plan: what we posted, how often, and why.', 'خطة المحتوى: نشرنا إيه، وكل قد إيه، وليه.'),
  text('What changed: the results we can show.', 'إيه اللي اتغير: النتائج اللي نقدر نعرضها.'),
];

const profile = (n: number, field: Text): Profile => ({
  name: text(`Client page ${n}`, `صفحة العميل ${n}`),
  field,
  platforms: ['instagram', 'facebook', 'tiktok'],
  stats: STATS,
  story: STORY,
});

export const PROFILES: Record<Category, readonly Profile[]> = {
  medical: [profile(1, text('Medical', 'طبي')), profile(2, text('Medical', 'طبي')), profile(3, text('Medical', 'طبي'))],
  others: [profile(1, text('Business field', 'مجال العمل')), profile(2, text('Business field', 'مجال العمل')), profile(3, text('Business field', 'مجال العمل'))],
};

const videos = (): readonly Video[] =>
  (['tall', 'wide', 'tall', 'wide', 'tall', 'wide'] as const).map((shape, i) => ({ title: text(`Video ${i + 1}`, `فيديو ${i + 1}`), shape }));

export const VIDEOS: Record<Category, readonly Video[]> = { medical: videos(), others: videos() };

export type Brand = {
  name: Text;
  /** Marked on the page as an example, not a client's work. */
  sample?: boolean;
  width: number;
  height: number;
  layers: readonly { label: Text; src: string; glow: string }[];
  /** The finished logo (light, for dark grounds) and its symbol alone, used on the applications. */
  logo: string;
  mark: string;
  colors: readonly { name: Text; hex: string }[];
  /** `family`: 'archivo' | 'manrope' for the site's own faces, otherwise any CSS font-family. */
  fonts: readonly { name: string; role: Text; family: string }[];
  /** Photos of the identity in use. Without them, mockups are drawn from the logo and colours. */
  applications?: readonly string[];
};

const layer = (n: number, en: string, ar: string, glow: string) => ({ label: text(en, ar), src: `/work/transition/layer-${n}.svg`, glow });

const TRANSITION: Brand = {
  name: text('Transition', 'Transition'),
  sample: true,
  width: 1024,
  height: 863,
  layers: [
    layer(1, 'The R frame', 'هيكل حرف R', '#ffb45c'),
    layer(2, 'Speed lines', 'خطوط السرعة', '#ff7a45'),
    layer(3, 'The T', 'حرف T', '#e8799c'),
    layer(4, 'Lens ring', 'حلقة العدسة', '#7d9bff'),
    layer(5, 'Aperture blades', 'ريش الشاتر', '#5fe3e0'),
    layer(6, 'Wordmark', 'اسم البراند', '#e9c46a'),
  ],
  logo: '/work/transition/logo.svg',
  mark: '/brand/mark-1024.png',
  colors: [
    { name: text('Deep space', 'أسود الفضاء'), hex: '#07060D' },
    { name: text('Starlight', 'ضوء النجوم'), hex: '#F4ECE1' },
    { name: text('Amber', 'كهرماني'), hex: '#FFB45C' },
    { name: text('Nebula rose', 'وردي السديم'), hex: '#C9849A' },
    { name: text('Indigo', 'نيلي'), hex: '#1B1642' },
  ],
  fonts: [
    { name: 'Archivo Expanded', role: text('Headlines', 'العناوين'), family: 'archivo' },
    { name: 'Manrope', role: text('Body text', 'النصوص'), family: 'manrope' },
  ],
};

export const BRANDS: Record<Category, readonly Brand[]> = { medical: [TRANSITION], others: [TRANSITION] };

export type Site = {
  name: Text;
  field: Text;
  url: string;
  /** false: the site cannot be framed — show its screenshots, and link to `url`. */
  embed?: boolean;
  /** Its name in lib/siteShots.json and public/work/sites/. */
  shots: keyof typeof shots;
};

export const SITES: Record<Category, readonly Site[]> = {
  medical: [
    {
      name: text('Dr. Ahmed Shoulah', 'د. أحمد شولح'),
      field: text('Plastic, reconstructive & burn surgery', 'جراحة التجميل والإصلاح والحروق'),
      url: 'https://dr-ahmedshoulah.com/',
      embed: false,
      shots: 'ahmed-shoulah',
    },
    {
      name: text('Dr. Waleed Moussa', 'د. وليد موسى'),
      field: text("Andrology, men's health & infertility", 'أمراض الذكورة وصحة الرجل والعقم'),
      url: 'https://dr-waleedmoussa.com/',
      shots: 'waleed-moussa',
    },
  ],
  others: [
    {
      name: text('Indigo Interiors', 'Indigo Interiors'),
      field: text('Interior design & fit-out', 'التصميم الداخلي والتشطيبات'),
      url: 'https://indigoegy.com/',
      embed: false,
      shots: 'indigo',
    },
  ],
};
