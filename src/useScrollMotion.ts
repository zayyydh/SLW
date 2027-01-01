import { useEffect } from 'react';

/** Scroll-linked variables and one-time section reveals. */
export function useScrollMotion(enabled: boolean, themeStyle?: string) {
  useEffect(() => {
    if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = root.scrollHeight - window.innerHeight;
      root.style.setProperty('--scroll', String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
      const heroProgress = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
      root.style.setProperty('--hero-copy-y', `${heroProgress * -40}px`);
      root.style.setProperty('--hero-copy-opacity', String(1 - heroProgress * (themeStyle === 'hyperrealism' ? 1 : 0.6)));
      root.style.setProperty('--hero-visual-y', `${heroProgress * 50}px`);
      root.style.setProperty('--hero-water-y', `${heroProgress * 90}px`);
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    const targets = Array.from(document.querySelectorAll<HTMLElement>('.section-heading, .section .glass-surface'));
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          (entry.target as HTMLElement).dataset.reveal = 'in';
          observer?.unobserve(entry.target);
        }), { threshold: 0.12 })
      : null;
    if (observer) targets.forEach((el) => { el.dataset.reveal = 'out'; observer.observe(el); });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      observer?.disconnect();
      targets.forEach((el) => delete el.dataset.reveal);
      root.style.removeProperty('--scroll');
      root.style.removeProperty('--hero-copy-y');
      root.style.removeProperty('--hero-copy-opacity');
      root.style.removeProperty('--hero-visual-y');
      root.style.removeProperty('--hero-water-y');
    };
  }, [enabled, themeStyle]);
}
