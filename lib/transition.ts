import { gsap } from 'gsap';
import { SERVICES } from './content';
import { currentLocale, servicePath, type Locale } from './i18n';
import { useStore } from './store';

type Router = { push: (href: string) => void };

/** Read every frame by <Flash />; mutated by GSAP here (never React state). */
export const routeFlash = { expand: 0, intensity: 0 };

let busy = false;
let router: Router | null = null;

/**
 * Where the home journey should land on its next mount. 'top' = the logo link (start of the journey);
 * null = default (return to the last hologram when coming from a service page).
 */
export const homeEntry: { target: 'top' | null } = { target: null };

/** Registered by <RouterBridge /> so code inside the R3F canvas can navigate without React context. */
export function registerRouter(r: Router | null) {
  router = r;
}

export const serviceHref = (slug: string, locale: Locale) => servicePath(locale, slug);
export const categoryHref = (slug: string, category: string, locale: Locale) => `${servicePath(locale, slug)}/${category}`;

/**
 * Fly into a hologram and open its service page: the camera starts moving to the service shot (store.mode),
 * a light flash grows from the centre, the route changes under the peak of the flash, then the light fades.
 */
export function goToService(slug: string) {
  const index = SERVICES.findIndex((s) => s.slug === slug);
  if (index < 0 || busy || !router) return;
  const href = serviceHref(slug, currentLocale());
  const nav = router;
  const s = useStore.getState();
  if (s.reducedMotion || s.tier === 0) {
    nav.push(href);
    return;
  }
  busy = true;
  useStore.setState({ mode: 'service', serviceIndex: index, hovered: -1 });
  document.body.style.cursor = '';

  gsap.killTweensOf(routeFlash);
  const tl = gsap.timeline({ onComplete: () => void (busy = false) });
  tl.to(routeFlash, { expand: 1, duration: 0.95, ease: 'power2.in' }, 0)
    .to(routeFlash, { intensity: 1, duration: 0.55, ease: 'power1.in' }, 0.35)
    .add(() => nav.push(href))
    .to(routeFlash, { intensity: 0, duration: 1.1, ease: 'power2.out' }, '+=0.25')
    .set(routeFlash, { expand: 0 });
}
