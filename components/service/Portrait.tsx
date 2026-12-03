/** A profile's photo; until there is one, a silhouette. */
export default function Portrait({ src, alt }: { src?: string; alt: string }) {
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className="size-full object-cover" />;
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" className="portrait-empty">
      <circle cx="50" cy="38" r="19" />
      <path d="M14 100c2-24 17-36 36-36s34 12 36 36z" />
    </svg>
  );
}
