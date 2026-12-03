import ContactView from '@/components/contact/ContactView';
import { COMPANY } from '@/lib/content';
import { STRINGS } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata('en', '/contact', {
  title: `${STRINGS.en.contact} — ${COMPANY.name}`,
  description: STRINGS.en.contactIntro,
});

export default function ContactPage() {
  return <ContactView />;
}
