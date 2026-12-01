// @/components/ai/followWriting.ts — keeps the words being written in view
// while a document streams in (AI Tools → any tool → Generate).
//
// The page does not scroll as a whole: the app frame (DashboardLayout) scrolls
// its <main> panel. So the hook finds whichever box really scrolls (the
// nearest parent set to scroll, or the window) and moves that one.
// It is chosen by its CSS (overflow-y: auto), not by whether it is already
// too full: when writing starts the document is short, <main> has nothing to
// scroll yet, and choosing "the window" then (as before November 30, 2026)
// meant every later scroll went to the window, which never moves, so on a
// laptop the writing ran off the bottom of the screen.
//
// No empty space is added under the document (1 December 2026). Until then it
// got 45% of a screen of blank space underneath while writing, so the newest
// line could sit higher up; teachers saw it as a big white gap under the paper
// that then vanished with a jump when the writing ended. Now the page just
// scrolls as far as the document goes: the newest line stays in view at the
// bottom of the screen near the end, and nothing moves when the writing stops.
//
// While following, every frame it eases the writing point (the glowing pen,
// .doc-caret-line, or the newest block) to about two thirds of the way down
// the screen, so new lines are always visible on phones and computers alike.
// While the pencil draws a figure, it keeps the whole figure in view instead.
// When the teacher scrolls up to read, it stops following and offers a
// "Jump to writing" button (`following` is false); it starts again by itself
// when they scroll back down to the writing, or when they press the button
// (`resume`).
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/**
 * The nearest parent set to scroll up and down (the app's <main> panel), or
 * the page itself. Chosen by its style, even while it has nothing to scroll yet.
 */
export function scrollParent(el: HTMLElement | null): HTMLElement {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    if (p === document.body || p === document.documentElement) break;
    const { overflowY } = getComputedStyle(p);
    if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') && p.clientHeight > 0) return p;
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement;
}

/** The point where text is being written: the pen, else the last thing on the page. */
function writingPoint(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>('.doc-caret-line')
    ?? root.querySelector<HTMLElement>('.doc-body > :last-child')
    ?? null;
}

export function useFollowWriting(active: boolean, root: RefObject<HTMLElement>) {
  const [following, setFollowing] = useState(true);
  const followRef = useRef(true);
  const set = (v: boolean) => { if (followRef.current !== v) { followRef.current = v; setFollowing(v); } };
  // Scrolls we make ourselves are not the teacher scrolling.
  const ours = useRef(0);

  useEffect(() => {
    if (!active) return;
    set(true);
    let frame = 0;
    let box: HTMLElement | null = null;
    let touchY: number | null = null;
    const isPage = (b: HTMLElement) => b === document.scrollingElement || b === document.documentElement;
    const viewport = (b: HTMLElement) => (isPage(b) ? { top: 0, height: window.innerHeight } : (() => { const r = b.getBoundingClientRect(); return { top: Math.max(0, r.top), height: Math.min(window.innerHeight, r.bottom) - Math.max(0, r.top) }; })());

    /** Is the writing point on screen, in the lower part where new text appears? */
    const writingVisible = () => {
      const el = root.current && writingPoint(root.current);
      if (!el || !box) return false;
      const v = viewport(box);
      const r = el.getBoundingClientRect();
      return r.top < v.top + v.height && r.bottom > v.top + v.height * 0.3;
    };

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const el = root.current && writingPoint(root.current);
      if (!el) return;
      box ??= scrollParent(root.current);
      if (!followRef.current) return;
      const v = viewport(box);
      // A figure being drawn: keep the whole figure in view (its bottom above the last tenth of the screen,
      // its top never pushed off the top), so every line can be watched going down.
      const drawingStage = root.current?.querySelector<HTMLElement>('.doc-pencil.is-drawing')?.closest<HTMLElement>('.doc-figure-stage');
      let gap: number;
      if (drawingStage) {
        const f = drawingStage.getBoundingClientRect();
        gap = Math.min(f.bottom - (v.top + v.height * 0.9), f.top - (v.top + v.height * 0.08));
      } else {
        const r = el.getBoundingClientRect();
        // Keep the pen about 70% of the way down: below that, move down; never jump up.
        gap = r.bottom - (v.top + v.height * 0.7);
      }
      if (gap <= 2) return;
      // Ease: a fraction of the distance each frame, quicker when far behind.
      const step = Math.max(1, Math.min(gap, gap * (gap > v.height ? 0.35 : 0.18)));
      ours.current = performance.now();
      if (isPage(box)) window.scrollBy(0, step); else box.scrollTop += step;
    };
    // Look again for the box that scrolls when the layout changes (rotating a phone, opening the menu).
    const reset = () => { box = null; };
    window.addEventListener('resize', reset);
    frame = requestAnimationFrame(tick);

    // The teacher scrolling up stops following; scrolling back down to the writing starts it again.
    const up = () => set(false);
    const down = () => { if (!followRef.current && writingVisible()) set(true); };
    const onWheel = (e: WheelEvent) => (e.deltaY < 0 ? up() : down());
    const onTouchStart = (e: TouchEvent) => { touchY = e.touches[0]?.clientY ?? null; };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY;
      if (touchY === null || y === undefined) return;
      if (y - touchY > 8) up(); // finger moving down = page moving up
      else if (touchY - y > 8) down();
      touchY = y;
    };
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) up();
      if (['ArrowDown', 'PageDown', 'End', ' '].includes(e.key)) setTimeout(down, 50);
    };
    // Any scrolling that is not ours (scroll bar, momentum after a swipe): up stops following, down to the writing starts it.
    let lastTop = -1;
    const onScroll = () => {
      if (!box) return;
      const top = isPage(box) ? window.scrollY : box.scrollTop;
      const moved = lastTop < 0 ? 0 : top - lastTop;
      lastTop = top;
      if (performance.now() - ours.current < 120) return;
      if (moved < -2) up();
      else if (moved > 2) down();
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', reset);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  /** Back to the writing (the "Jump to writing" button). */
  const resume = useCallback(() => {
    const el = root.current && writingPoint(root.current);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    set(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root]);

  return { following: !active || following, resume };
}
