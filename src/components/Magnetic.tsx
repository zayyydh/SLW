import { useEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

type MagneticProps = {
  children: ReactNode;
  enabled?: boolean;
  strength?: number;
  className?: string;
  /** Extra transparent hover area around the visible control, in pixels. */
  activationPadding?: number;
};

/**
 * Local magnetic interaction for a single control.
 * The pointer is never tracked globally: movement is calculated only while
 * the pointer is inside this wrapper's small activation area.
 */
export function Magnetic({
  children,
  enabled = true,
  strength = 8,
  className = '',
  activationPadding = 9,
}: MagneticProps) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<number | null>(null);

  const reset = () => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    const element = wrapperRef.current;
    if (!element) return;
    element.style.setProperty('--magnetic-x', '0px');
    element.style.setProperty('--magnetic-y', '0px');
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (!enabled || event.pointerType === 'touch' || !event.isPrimary) return;
    const element = wrapperRef.current;
    if (!element) return;

    const bounds = element.getBoundingClientRect();
    const localX = (event.clientX - bounds.left) / Math.max(bounds.width, 1);
    const localY = (event.clientY - bounds.top) / Math.max(bounds.height, 1);
    const offsetX = (localX - 0.5) * 2;
    const offsetY = (localY - 0.5) * 2;
    const x = Math.max(-strength, Math.min(strength, offsetX * strength));
    const y = Math.max(-strength, Math.min(strength, offsetY * strength * 0.72));

    if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    frameRef.current = window.requestAnimationFrame(() => {
      element.style.setProperty('--magnetic-x', `${x.toFixed(2)}px`);
      element.style.setProperty('--magnetic-y', `${y.toFixed(2)}px`);
      frameRef.current = null;
    });
  };

  useEffect(() => reset, []);
  useEffect(() => {
    if (!enabled) reset();
  }, [enabled]);

  return (
    <span
      ref={wrapperRef}
      className={`magnetic-wrap ${className}`.trim()}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      style={{ '--magnetic-padding': `${activationPadding}px` } as CSSProperties & { '--magnetic-padding': string }}
    >
      {children}
    </span>
  );
}
