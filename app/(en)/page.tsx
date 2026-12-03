import Home from '@/components/home/Home';
import { homeMetadata } from '@/lib/seo';

export const metadata = homeMetadata('en');

export default function HomePage() {
  return <Home />;
}
