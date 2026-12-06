'use client';

import { useRef, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { SERVICES } from '@/lib/content';
import { RING, TRACK_VH } from '@/lib/timeline';
import { scrollToProgress, setTrack, trackToProgress } from '@/lib/scroll';
import { useStore } from '@/lib/store';
import { homeEntry } from '@/lib/transition';
import Header from './Header';
import Hero from './Hero';
import ScrollGuide from './ScrollGuide';
import ChapterIndicator from './ChapterIndicator';
import Wordmark from './Wordmark';
import RingOverlay from './RingOverlay';
import { useJourneySnap } from './useJourneySnap';
import { useRingCarousel } from './useRingCarousel';
import StaticServices from '../static/StaticServices';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Coming back from a service page (client navigation, browser back, or a `/?ring=slug` link): park the journey
 * on that hologram. From a service page the camera simply pulls back (no snap); on a fresh load it snaps.
 */
function returnToRing() {
  const slug = new URLSearchParams(window.location.search).get('ring');
  const st = useStore.getState();
  const fromService = st.mode === 'service';
  const toTop = homeEntry.target === 'top';
  homeEntry.target = null;
  let index = slug ? SERVICES.findIndex((x) => x.slug === slug) : -1;
  if (index < 0 && fromService && !toTop) index = st.serviceIndex;
  if (toTop && fromService) {
    // Logo link: start of the journey — jump the camera there instead of flying back through every scene.
    useStore.setState((s) => ({ snapId: s.snapId + 1 }));
  }
  if (index >= 0) {
    // Back in the ring (the end of the page), that service in front.
    scrollToProgress(RING.start, { immediate: true });
    st.setProgress(RING.start);
    st.ringTo(index);
    if (!fromService) useStore.setState((s) => ({ snapId: s.snapId + 1 }));
  }
  useStore.setState({ mode: 'journey' });
  if (slug) window.history.replaceState(null, '', window.location.pathname);
}

/** What drives the 3D journey: the scroll track's progress, its snapping, and the overlays that follow it. */
function Journey({ track }: { track: RefObject<HTMLElement | null> }) {
  useJourneySnap();
  useRingCarousel();

  useGSAP(() => {
    const el = track.current!;
    setTrack(el);
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => useStore.getState().setProgress(trackToProgress(self.progress)),
    });
    useStore.getState().setProgress(trackToProgress(st.progress));
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    // After Next's own scroll handling for the new route has run.
    let f2 = 0;
    const f1 = requestAnimationFrame(() => (f2 = requestAnimationFrame(returnToRing)));
    return () => {
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
      setTrack(null);
    };
  });

  return (
    <>
      <Wordmark />
      <RingOverlay />
      <ChapterIndicator />
      <ScrollGuide />
    </>
  );
}

/**
 * The home page: the hero over the tall scroll track that drives the 0–1 journey. Without the 3D, the same hero
 * (so nothing is repainted when the device turns out not to run it) followed by the services.
 */
export default function HomeJourney() {
  const track = useRef<HTMLElement>(null);
  const flat = useStore((s) => s.webgl === false);

  return (
    <>
      <Header />
      <main ref={track} className="relative" style={flat ? undefined : { height: `${TRACK_VH}vh` }}>
        <Hero />
        {flat && <StaticServices />}
      </main>
      {!flat && <Journey track={track} />}
    </>
  );
}
