/**
 * The work shown inside each service, split in two: medical clients and everyone else.
 *
 * PLACEHOLDER: everything here is a sample. Names and numbers are deliberately blank — put in the real ones only.
 * - Brands: `layers` are SVG / transparent PNG files drawn on one shared artboard (`width` × `height`), bottom layer
 *   first; the sample is our own logo (scripts/brand-layers.mjs).
 * - Websites (real ones): `url` is shown live inside the device. A site that refuses to be framed (X-Frame-Options /
 *   frame-ancestors) needs `embed: false`; its screenshots are shown instead. Every site has screenshots under `shots`:
 *   node scripts/site-shots.mjs <shots> <url>.
 * - Social profiles (the doctors / clients): `photo` and `designs` are image paths under /public (e.g. /work/a.jpg),
 *   `url` links to the page. Each has its own page: /services/social-media/<category>/<id>.
 * - Videos: all portrait (9:16). `src` is a file under /public/videos or a full URL (mp4 / webm); `poster` is its
 *   still image. Each has its own page, to send to someone: /services/media-production/<category>/<id>.
 * - Ids are the address of a page: lowercase letters, digits and dashes, and keep them once shared.
 */
import type { Locale } from './i18n';
import type shots from './siteShots.json';

export const CATEGORIES = ['medical', 'others'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Text = Record<Locale, string>;

export type Platform = 'instagram' | 'facebook' | 'tiktok';

export type Video = {
  id: string;
  title: Text;
  src?: string;
  poster?: string;
};

export type Profile = {
  id: string;
  name: Text;
  field: Text;
  /** A few words about them, under their photo. */
  about: Text;
  platforms: readonly Platform[];
  url?: string;
  photo?: string;
  /** Their designs, image paths under /public (4:5 or square). */
  designs: readonly string[];
  videos: readonly Video[];
  /** Shown as written, e.g. '+120%'. */
  stats: readonly { label: Text; value: string }[];
  /** How the page was run. */
  story: readonly Text[];
};

const text = (en: string, ar: string): Text => ({ en, ar });

const videos = (count: number): readonly Video[] =>
  Array.from({ length: count }, (_, i) => ({ id: `video-${i + 1}`, title: text(`Video ${i + 1}`, `فيديو ${i + 1}`) }));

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

/** PLACEHOLDER profiles: replace each with a real one (name, field, words, photo, designs, videos). */
const profile = (id: string, name: Text, field: Text, about: Text): Profile => ({
  id,
  name,
  field,
  about,
  platforms: ['instagram', 'facebook', 'tiktok'],
  designs: [],
  videos: videos(4),
  stats: STATS,
  story: STORY,
});

const six = <T>(make: (n: number) => T) => Array.from({ length: 6 }, (_, i) => make(i + 1));

export const PROFILES: Record<Category, readonly Profile[]> = {
  medical: six((n) =>
    profile(
      `doctor-${n}`,
      text(`Doctor ${n}`, `دكتور ${n}`),
      text('Specialty', 'التخصص'),
      text('A few words about the doctor: the specialty, the clinic, and what we do for the page.', 'كلمتين عن الدكتور: التخصص، والعيادة، وإحنا بنعمل إيه في الصفحة.'),
    ),
  ),
  others: six((n) =>
    profile(
      `client-${n}`,
      text(`Client ${n}`, `العميل ${n}`),
      text('Business field', 'مجال العمل'),
      text('A few words about the client: the business, and what we do for the page.', 'كلمتين عن العميل: المجال، وإحنا بنعمل إيه في الصفحة.'),
    ),
  ),
};

export const VIDEOS: Record<Category, readonly Video[]> = { medical: videos(6), others: videos(6) };

export type Brand = {
  id: string;
  /** The logo as it sits on its tile in the branding gallery (light, for dark grounds). */
  icon: string;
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
  id: 'transition',
  icon: '/brand/mark-256.webp',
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

/** One tile each in the branding gallery; each opens its own page (/services/branding/<id>). */
export const BRANDS: readonly Brand[] = [TRANSITION];

/** PLACEHOLDER: the gallery shows at least this many tiles; the ones without a brand wait empty. */
export const BRAND_TILES = 6;

export type Site = {
  name: Text;
  field: Text;
  url: string;
  /** The site refuses to be framed (X-Frame-Options / frame-ancestors): show it through app/api/site-proxy. */
  proxy?: boolean;
  /** false: never frame it — show its screenshots, and link to `url`. */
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
      proxy: true,
      shots: 'ahmed-shoulah',
    },
    {
      name: text('Dr. Waleed Moussa', 'د. وليد موسى'),
      field: text("Andrology, men's health & infertility", 'أمراض الذكورة وصحة الرجل والعقم'),
      url: 'https://dr-waleedmoussa.com/',
      shots: 'waleed-moussa',
    },
    {
      name: text('Dr. Ayman Tarek', 'د. أيمن طارق'),
      field: text('Neurosurgery & neurology', 'جراحة المخ والأعصاب'),
      url: 'https://dr-aymantarek.com/',
      proxy: true,
      shots: 'ayman-tarek',
    },
    {
      name: text('Dr. Ahmed Abdelsalam', 'د. أحمد عبد السلام'),
      field: text('Orthopaedics', 'جراحة العظام'),
      url: 'https://dr-ahmedabdelsalam.com/',
      shots: 'ahmed-abdelsalam',
    },
    {
      name: text('Dr. Mohamed Samy', 'د. محمد سامي'),
      field: text('Gastroenterology, hepatology & endoscopy', 'الجهاز الهضمي والكبد والمناظير'),
      url: 'https://www.dr-mohamedsamy.com/ar',
      shots: 'mohamed-samy',
    },
    {
      name: text('Dr. Islam Mousa', 'د. إسلام موسى'),
      field: text('Orthopaedic & joint replacement surgery', 'جراحة العظام والمفاصل الصناعية'),
      url: 'https://dr-islammousa.com/ar',
      shots: 'islam-mousa',
    },
  ],
  others: [
    {
      name: text('Indigo Interiors', 'Indigo Interiors'),
      field: text('Interior design & fit-out', 'التصميم الداخلي والتشطيبات'),
      url: 'https://indigoegy.com/',
      proxy: true,
      shots: 'indigo',
    },
    {
      name: text('TOP POWER', 'توب باور'),
      field: text('Fire protection & MEP supplies', 'أنظمة الحماية من الحريق ومستلزمات MEP'),
      url: 'https://toppower-mep.com/',
      proxy: true,
      shots: 'toppower',
    },
    {
      name: text('Gaint Storage', 'جاينت ستوريدج'),
      field: text('Plastic pallets & industrial storage', 'البالتات البلاستيكية وحلول التخزين الصناعي'),
      url: 'https://gaintstorage.com/',
      proxy: true,
      shots: 'gaint-storage',
    },
  ],
};
