'use client';

import Link from 'next/link';
import { siWhatsapp } from 'simple-icons';
import { whatsappHref } from '@/lib/content';
import { contactPath } from '@/lib/i18n';
import { useLocale } from '@/lib/useLocale';

/** "Want work like this?": WhatsApp with the message started, or the contact page. */
export default function CallToAction({ subject }: { subject?: string }) {
  const { locale, t } = useLocale();
  const message = subject ? `${t.waGreeting} ${t.waAbout} ${subject}.` : t.waGreeting;
  return (
    <section data-cta className="mx-auto max-w-[40rem] px-5 py-[clamp(4rem,12vh,7rem)] text-center">
      <h2 className="display-wide text-[clamp(1.5rem,3.4vw,2.6rem)] font-bold uppercase">{t.ctaTitle}</h2>
      <p className="mx-auto mt-3 max-w-[38ch] leading-relaxed text-ink/80">{t.ctaText}</p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <a href={whatsappHref(message)} target="_blank" rel="noopener noreferrer" className="button button--solid">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
            <path d={siWhatsapp.path} />
          </svg>
          {t.whatsapp}
        </a>
        <Link href={contactPath(locale)} className="button">
          {t.contactUs}
        </Link>
      </div>
    </section>
  );
}
