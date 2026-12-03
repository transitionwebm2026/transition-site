'use client';

import { siFacebook, siInstagram, siTiktok, siWhatsapp, siYoutube } from 'simple-icons';
import { ABOUT, CONTACT, whatsappHref } from '@/lib/content';
import { useLocale } from '@/lib/useLocale';
import ServiceShell from '../service/ServiceShell';

/** LinkedIn is not in simple-icons. */
const LINKEDIN =
  'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z';

const SOCIAL = {
  instagram: { path: siInstagram.path, title: 'Instagram' },
  facebook: { path: siFacebook.path, title: 'Facebook' },
  tiktok: { path: siTiktok.path, title: 'TikTok' },
  linkedin: { path: LINKEDIN, title: 'LinkedIn' },
  youtube: { path: siYoutube.path, title: 'YouTube' },
};

const label = 'font-mono text-[11px] tracking-[0.3em] text-muted uppercase';

/** How to reach the agency. The form needs no server: it writes the WhatsApp message and opens the chat. */
export default function ContactView() {
  const { locale, t, services } = useLocale();
  const socials = Object.entries(CONTACT.socials).filter(([, url]) => url) as [keyof typeof SOCIAL, string][];

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const service = String(data.get('service') ?? '');
    const message = String(data.get('message') ?? '').trim();
    const lines = [t.waGreeting, name && `${t.waName}: ${name}`, service && `${t.waAbout} ${service}.`, message].filter(Boolean);
    window.open(whatsappHref(lines.join('\n')), '_blank', 'noopener,noreferrer');
  };

  return (
    <ServiceShell index={0}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-void/85" />
      <main className="relative mx-auto max-w-4xl px-5 pt-28 pb-44">
        <header className="text-center">
          <p className="font-mono text-[11px] tracking-[0.35em] text-amber uppercase">{t.contact}</p>
          <h1 className="display-wide mt-2 text-[clamp(2rem,6vw,3.5rem)] font-bold uppercase">{t.contactTitle}</h1>
          <p className="mx-auto mt-3 max-w-[40ch] leading-relaxed text-ink/80">{t.contactIntro}</p>
        </header>

        <div className="mt-10 grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <form onSubmit={send} className="holo-panel flex flex-col gap-4 p-6 md:p-8">
            <label className="flex flex-col gap-2">
              <span className={label}>{t.formName}</span>
              <input name="name" autoComplete="name" className="field" />
            </label>
            <label className="flex flex-col gap-2">
              <span className={label}>{t.formService}</span>
              <select name="service" defaultValue="" className="field">
                <option value="">{t.formAny}</option>
                {services.map((s) => (
                  <option key={s.slug} value={s.title}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2">
              <span className={label}>{t.formMessage}</span>
              <textarea name="message" rows={4} className="field resize-y" />
            </label>
            <button type="submit" className="button button--solid mt-1">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
                <path d={siWhatsapp.path} />
              </svg>
              {t.formSend}
            </button>
          </form>

          <div className="flex flex-col gap-6">
            <ul className="holo-panel space-y-5 p-6 md:p-8">
              <li>
                <p className={label}>{t.whatsapp}</p>
                <a href={whatsappHref(t.waGreeting)} target="_blank" rel="noopener noreferrer" className="mt-1 block text-lg hover:text-amber">
                  <bdi dir="ltr">{CONTACT.whatsapp}</bdi>
                </a>
              </li>
              <li>
                <p className={label}>{t.call}</p>
                <a href={`tel:${CONTACT.phone}`} className="mt-1 block text-lg hover:text-amber">
                  <bdi dir="ltr">{CONTACT.phone}</bdi>
                </a>
              </li>
              {CONTACT.email && (
                <li>
                  <p className={label}>{t.email}</p>
                  <a href={`mailto:${CONTACT.email}`} className="mt-1 block text-lg break-all hover:text-amber">
                    <bdi dir="ltr">{CONTACT.email}</bdi>
                  </a>
                </li>
              )}
              {CONTACT.address[locale] && (
                <li>
                  <p className={label}>{t.address}</p>
                  <p className="mt-1">{CONTACT.address[locale]}</p>
                </li>
              )}
              {socials.length > 0 && (
                <li>
                  <p className={label}>{t.follow}</p>
                  <ul className="mt-3 flex gap-4">
                    {socials.map(([key, url]) => (
                      <li key={key}>
                        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL[key].title} className="block p-1 hover:text-amber">
                          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
                            <path d={SOCIAL[key].path} />
                          </svg>
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              )}
            </ul>
            {ABOUT[locale] && (
              <section aria-labelledby="about" className="holo-panel p-6 md:p-8">
                <h2 id="about" className={label}>
                  {t.about}
                </h2>
                <p className="mt-3 leading-relaxed text-ink/85">{ABOUT[locale]}</p>
              </section>
            )}
          </div>
        </div>
      </main>
    </ServiceShell>
  );
}
