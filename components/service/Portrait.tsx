import Img from '../ui/Img';

/** A profile's photo; until there is one, a silhouette. `sizes`: how wide it shows. */
export default function Portrait({ src, alt, sizes, priority = false }: { src?: string; alt: string; sizes: string; priority?: boolean }) {
  if (src) return <Img src={src} alt={alt} sizes={sizes} fetchPriority={priority ? 'high' : undefined} className="size-full object-cover" />;
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" className="portrait-empty">
      <circle cx="50" cy="38" r="19" />
      <path d="M14 100c2-24 17-36 36-36s34 12 36 36z" />
    </svg>
  );
}
