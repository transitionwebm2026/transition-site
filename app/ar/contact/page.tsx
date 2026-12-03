import ContactView from '@/components/contact/ContactView';
import { COMPANY } from '@/lib/content';
import { STRINGS } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata('ar', '/contact', {
  title: `${STRINGS.ar.contact} — ${COMPANY.name}`,
  description: STRINGS.ar.contactIntro,
});

export default function ContactPage() {
  return <ContactView />;
}
