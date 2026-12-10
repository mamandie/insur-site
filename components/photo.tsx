import { imageDimensions } from '../lib/image-dimensions';

interface PhotoProps {
  name: keyof typeof imageDimensions;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}

/** Stable aspect ratio and responsive sources, with explicit above-fold priority. */
export function Photo({ name, alt, className = '', priority = false, sizes = '(max-width: 800px) 100vw, 50vw' }: PhotoProps) {
  const { width, height } = imageDimensions[name];
  return <img className={className} src={`/images/${name}.webp`}
    srcSet={[480, 800, 1200].filter(size => size < width).map(size => `/images/responsive/${name}-${size}.webp ${size}w`).concat(`/images/${name}.webp ${width}w`).join(', ')}
    sizes={sizes} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async"
    fetchPriority={priority ? 'high' : undefined} width={width} height={height} />;
}
