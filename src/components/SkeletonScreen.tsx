import { useEffect, useState } from 'react';

function Bar({ className = '' }: { className?: string }) {
  return <span className={`skeleton-bar ${className}`} aria-hidden="true" />;
}

export function SkeletonScreen() {
  return (
    <div className="loading-screen" role="status" aria-live="polite" aria-label="Loading SynoraAI Labs website">
      <div className="skeleton-inner">
        <div className="skeleton-header">
          <Bar className="skeleton-logo" />
          <div className="skeleton-nav"><Bar /><Bar /><Bar /><Bar /></div>
          <Bar className="skeleton-action" />
        </div>
        <div className="skeleton-hero">
          <div className="skeleton-hero-copy">
            <Bar className="skeleton-eyebrow" />
            <Bar className="skeleton-title-line" />
            <Bar className="skeleton-title-line short" />
            <Bar className="skeleton-paragraph" />
            <Bar className="skeleton-paragraph medium" />
            <Bar className="skeleton-button" />
          </div>
          <div className="skeleton-hero-visual">
            <Bar className="skeleton-orbit" />
            <Bar className="skeleton-logo-card" />
            <Bar className="skeleton-float-card" />
          </div>
        </div>
        <div className="skeleton-section-heading"><Bar className="skeleton-eyebrow" /><Bar className="skeleton-title-line medium" /></div>
        <div className="skeleton-card-row"><Bar /><Bar /><Bar /></div>
        <div className="skeleton-loading-label"><span className="loading-dot" /> Preparing the experience…</div>
      </div>
    </div>
  );
}

export function ImageWithSkeleton({
  src,
  alt,
  className = '',
  critical = false,
}: {
  src: string;
  alt: string;
  className?: string;
  critical?: boolean;
}) {
  return <ImageFrame src={src} alt={alt} className={className} critical={critical} />;
}

function ImageFrame({ src, alt, className, critical }: {
  src: string;
  alt: string;
  className: string;
  critical: boolean;
}) {
  // The wrapper remains a skeleton until the original image has loaded or failed.
  const [loaded, setLoaded] = useImageLoaded(src);
  return (
    <span className={`image-skeleton ${loaded ? 'is-loaded' : ''} ${className}`}>
      {!loaded && <span className="image-skeleton-shimmer" aria-hidden="true" />}
      <img
        src={src}
        alt={alt}
        loading={critical ? 'eager' : 'lazy'}
        data-critical={critical ? 'true' : undefined}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </span>
  );
}

function useImageLoaded(src: string): [boolean, (value: boolean) => void] {
  // Local hook keeps each image's skeleton independent of the page-level loader.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const images = document.querySelectorAll<HTMLImageElement>(`img[src="${src}"]`);
    const image = images[images.length - 1];
    if (image?.complete) setLoaded(true);
  }, [src]);
  return [loaded, setLoaded];
}

