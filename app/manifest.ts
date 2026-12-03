import type { MetadataRoute } from 'next';
import { COMPANY } from '@/lib/content';
import { companyDescription } from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${COMPANY.name} — ${COMPANY.descriptor}`,
    short_name: COMPANY.name,
    description: companyDescription('en'),
    start_url: '/',
    display: 'standalone',
    background_color: '#07060D',
    theme_color: '#07060D',
    icons: [
      { src: '/icon.png', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
