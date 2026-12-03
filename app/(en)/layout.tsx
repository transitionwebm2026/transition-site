import RootDocument, { siteMetadata, siteViewport } from '@/components/system/RootDocument';

export const metadata = siteMetadata('en');
export const viewport = siteViewport;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="en">{children}</RootDocument>;
}
