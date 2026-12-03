/**
 * Two versions of the site: English at `/`, Arabic at `/ar`. Each has its own root layout, so switching language is
 * a full page load and the locale never changes during a page's life.
 */
export type Locale = 'en' | 'ar';

export const localeFromPath = (path: string): Locale => (path === '/ar' || path.startsWith('/ar/') ? 'ar' : 'en');

/** For code outside React (canvas, GSAP callbacks). Client only. */
export const currentLocale = (): Locale => (document.documentElement.lang === 'ar' ? 'ar' : 'en');

export const homePath = (locale: Locale) => (locale === 'ar' ? '/ar' : '/');
export const servicePath = (locale: Locale, slug: string) => `${locale === 'ar' ? '/ar' : ''}/services/${slug}`;

/** The same page in the other language. */
export const otherLocalePath = (path: string) =>
  localeFromPath(path) === 'ar' ? path.slice(3) || '/' : path === '/' ? '/ar' : `/ar${path}`;

const EN = {
  loading: 'Loading',
  scrollDown: 'Scroll down',
  services: 'Services',
  allServices: 'All services',
  primaryNav: 'Primary',
  backToStart: 'back to start',
  home: 'home',
  sound: 'Sound',
  /** The language switch is written in the language it leads to. */
  switchTo: 'عربي',
  switchLabel: 'النسخة العربية',
  switchLang: 'ar',
  prevService: 'Previous service',
  nextService: 'Next service',
  explore: 'Explore',
  backToTop: 'Back to top',
  service: 'Service',
  backToRing: '← Back to the ring',
  deliver: 'What we deliver',
  how: 'How we work',
  whatWeDo: 'What we do',
  whatsapp: 'Chat with us on WhatsApp',
  call: 'Call us',
  choose: 'Choose a field',
  categories: { medical: 'Medical', others: 'Others' },
  enter: 'Enter',
  backToCards: '← Back',
  managed: 'How we ran it',
  posts: 'Posts',
  visitPage: 'Visit the page',
  videoSoon: 'Your video here',
  mute: 'Mute',
  unmute: 'Sound on',
  scrollForMore: 'Scroll for the next video',
  workSoon: 'Our work in this field is coming soon.',
  sample: 'Sample — our own logo',
  scrollToAssemble: 'Scroll to assemble the logo',
  assembled: 'Logo assembled',
  layer: 'Layer',
  colors: 'Colours',
  type: 'Typography',
  inUse: 'The identity in use',
  view: 'View the website',
  openSite: 'Open in a new tab',
  close: 'Close',
  phone: 'Phone',
  desktop: 'Desktop',
  previewNote: 'A preview of the page — scroll it, or visit the live website.',
  phases: { space: 'Entering space', assemble: 'Signals align', dive: 'Into the lens', ring: 'What we do' },
};

export type Strings = typeof EN;

const AR: Strings = {
  loading: 'جارٍ التحميل',
  scrollDown: 'اسحب لأسفل',
  services: 'خدماتنا',
  allServices: 'كل الخدمات',
  primaryNav: 'القائمة الرئيسية',
  backToStart: 'العودة للبداية',
  home: 'الرئيسية',
  sound: 'الصوت',
  switchTo: 'EN',
  switchLabel: 'English version',
  switchLang: 'en',
  prevService: 'الخدمة السابقة',
  nextService: 'الخدمة التالية',
  explore: 'اكتشف',
  backToTop: 'العودة للأعلى',
  service: 'الخدمة',
  backToRing: 'العودة للخدمات →',
  deliver: 'ماذا نقدّم',
  how: 'كيف نعمل',
  whatWeDo: 'ماذا نفعل',
  whatsapp: 'تواصل معنا على واتساب',
  call: 'اتصل بنا',
  choose: 'اختر المجال',
  categories: { medical: 'طبي', others: 'مجالات أخرى' },
  enter: 'ادخل',
  backToCards: 'رجوع →',
  managed: 'أدرناها إزاي',
  posts: 'المنشورات',
  visitPage: 'زيارة الصفحة',
  videoSoon: 'مكان الفيديو',
  mute: 'كتم الصوت',
  unmute: 'تشغيل الصوت',
  scrollForMore: 'اسحب للفيديو التالي',
  workSoon: 'أعمالنا في هذا المجال قريباً.',
  sample: 'مثال — لوجو وكالتنا',
  scrollToAssemble: 'اسحب لتجميع اللوجو',
  assembled: 'اللوجو اكتمل',
  layer: 'طبقة',
  colors: 'الألوان',
  type: 'الخطوط',
  inUse: 'الهوية على أرض الواقع',
  view: 'شاهد الموقع',
  openSite: 'افتح في تبويب جديد',
  close: 'إغلاق',
  phone: 'موبايل',
  desktop: 'كمبيوتر',
  previewNote: 'معاينة للصفحة — اسحب فيها، أو ادخل على الموقع نفسه.',
  phases: { space: 'دخول الفضاء', assemble: 'الإشارات تتجمّع', dive: 'داخل العدسة', ring: 'ماذا نفعل' },
};

export const STRINGS: Record<Locale, Strings> = { en: EN, ar: AR };
