import Home from '@/components/home/Home';
import { homeMetadata } from '@/lib/seo';

export const metadata = homeMetadata('ar');

export default function HomePage() {
  return <Home />;
}
