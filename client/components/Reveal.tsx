// Slides a block up into view as it scrolls onto the screen (landing page).
// The same helper as Catalyst AI's. Only blocks that start below the screen are
// hidden first, so the top of the page never flashes, and everything still shows
// with JavaScript off or with "less motion" asked for.
// Styles: .reveal-armed / .is-visible in global.css.
import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Reveal({ children, className, delay = 0, as: Tag = 'div' }: {
  children: ReactNode;
  className?: string;
  /** Milliseconds to wait after it comes into view, to stagger neighbours. */
  delay?: number;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { el.classList.add('is-visible'); return; }
    const below = el.getBoundingClientRect().top > window.innerHeight * 0.92;
    if (!below) { el.classList.add('is-visible'); return; }
    el.classList.add('reveal-armed');
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { el.classList.add('is-visible'); io.disconnect(); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={cn(className)} style={delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined}>{children}</Tag>;
}
