import RootDocument, { siteMetadata, siteViewport } from '@/components/system/RootDocument';
import { archivo, manrope, mono } from '@/lib/fonts';

export const metadata = siteMetadata('en');
export const viewport = siteViewport;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RootDocument locale="en" fontClass={`${archivo.variable} ${manrope.variable} ${mono.variable}`}>
      {children}
    </RootDocument>
  );
}
