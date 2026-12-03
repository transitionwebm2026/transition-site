import '@fontsource-variable/alexandria';
import RootDocument, { siteMetadata, siteViewport } from '@/components/system/RootDocument';

export const metadata = siteMetadata('ar');
export const viewport = siteViewport;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="ar">{children}</RootDocument>;
}
