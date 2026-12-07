import type { ImgHTMLAttributes } from 'react';
import { responsive } from '@/lib/img';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes'> & {
  /** Path under /public, e.g. /work/hetta/design-1.webp. */
  src: string;
  /** How wide it shows (CSS `sizes`): the browser takes the smallest copy that is sharp at that width. */
  sizes: string;
};

/**
 * A picture under /public/work in the size the screen needs (lib/img.ts). It keeps its own width and height as
 * attributes, so the copy chosen never changes the layout, and an opaque one shows its main colour while it loads.
 */
export default function Img({ src, sizes, alt = '', style, ...rest }: Props) {
  const r = responsive(src);
  return (
    // sizes and srcset before src, so no browser starts on the full picture first.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      sizes={r.srcSet ? sizes : undefined}
      srcSet={r.srcSet}
      src={r.src}
      width={r.width}
      height={r.height}
      alt={alt}
      decoding="async"
      style={r.color ? { backgroundColor: r.color, ...style } : style}
      {...rest}
    />
  );
}
