import type { Category } from '@/lib/work';
import ProfileView from './ProfileView';
import VideoView from './VideoView';

/** A single thing with its own address: a social profile or a video. */
export default function ItemView({ index, slug, category, id }: { index: number; slug: string; category: Category; id: string }) {
  return slug === 'social-media' ? (
    <ProfileView index={index} category={category} id={id} />
  ) : (
    <VideoView index={index} category={category} id={id} />
  );
}
