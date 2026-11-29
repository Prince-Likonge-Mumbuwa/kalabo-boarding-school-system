// @/components/ai/figures/drawAnimation.ts — a pencil "draws" a figure that
// has just appeared while a document is being written.
//
// The figure is already complete (drawn by render/*.ts). This only animates
// how it is revealed, in the order its parts were made:
//   - lines, curves and outlines are traced along their length
//     (stroke-dasharray), the pencil point following the exact spot;
//   - fills and shading fade in once their outline is finished;
//   - labels and other text appear as the pencil sweeps across them;
//   - pictures and filled shapes without an outline fade in.
// The time is shared out by how much there is to draw, a few seconds in all,
// so a simple sketch and a busy periodic table both feel natural.
//
// Afterwards every part gets its own style back exactly as it was, so
// printing and the Word file see the finished drawing. Nothing runs for
// people who asked their device for less motion.

type Kind = 'stroke' | 'write' | 'fade';
interface Part { el: SVGGraphicsElement; kind: Kind; len: number; start: number; end: number; style: string | null; fill: boolean; done: boolean }

const SKIP = 'defs, marker, pattern, clipPath, mask, symbol, title, desc, metadata, foreignObject';
const SHAPES = 'path, line, polyline, polygon, circle, ellipse, rect, text, image, use';

/**
 * How many figures are being drawn right now. While one is, the writing
 * waits (useSmoothText in GenerationStage.tsx), the way a person stops writing
 * to draw; the text that arrived meanwhile then flows in a little faster.
 */
let drawingNow = 0;
export const isDrawing = () => drawingNow > 0;
/** Stops for every drawing and hold in progress (for "Skip to the end"). */
const running = new Set<() => void>();
/** Figures already drawn once in this visit: never drawn again (the final, checked document replaces the draft). */
const drawn = new Set<string>();
export const wasDrawn = (key: string) => drawn.has(key);
let skipping = false;
export const skippingDrawings = () => skipping;
/** "Skip to the end": finish every drawing now and draw nothing more until skipDrawings(false). */
export function skipDrawings(on = true) {
  skipping = on;
  if (on) for (const stop of [...running]) stop();
}

/**
 * Holds the writing from the moment a figure lands until its drawing is
 * done (or `limit` ms at most, so the writing can never get stuck). Returns
 * the release; calling it twice is harmless.
 */
export function holdWriting(limit = 15000): () => void {
  let held = true;
  drawingNow++;
  const release = () => { if (held) { held = false; drawingNow--; clearTimeout(timer); running.delete(release); } };
  const timer = setTimeout(release, limit);
  running.add(release);
  return release;
}

export const prefersLessMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The parts of an SVG to reveal, in drawing order (backgrounds left as they are). */
function partsOf(svg: SVGSVGElement): Part[] {
  const vb = svg.viewBox?.baseVal;
  const W = vb && vb.width ? vb.width : svg.getBoundingClientRect().width;
  const H = vb && vb.height ? vb.height : svg.getBoundingClientRect().height;
  const parts: Part[] = [];
  for (const el of svg.querySelectorAll<SVGGraphicsElement>(SHAPES)) {
    if (el.closest(SKIP) || el.parentElement?.closest('text')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const tag = el.tagName.toLowerCase();
    // A rectangle covering the whole picture is its background: it stays.
    if (tag === 'rect') {
      const r = el as SVGRectElement;
      try { if (r.width.baseVal.value >= W * 0.95 && r.height.baseVal.value >= H * 0.95) continue; } catch { /* percentages */ }
    }
    const fill = cs.fill !== 'none' && cs.fillOpacity !== '0';
    let kind: Kind = 'fade', len = 0;
    if (tag === 'text') kind = 'write';
    else if (tag !== 'image' && tag !== 'use' && cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0) {
      try { len = (el as SVGGeometryElement).getTotalLength(); } catch { len = 0; }
      if (len > 0.5) kind = 'stroke';
    }
    parts.push({ el, kind, len, start: 0, end: 0, style: el.getAttribute('style'), fill, done: false });
  }
  return parts;
}

/** How much drawing time a part deserves. */
const weight = (p: Part) => (p.kind === 'stroke' ? Math.min(700, Math.max(14, p.len)) : p.kind === 'write' ? Math.min(240, 40 + (p.el.textContent?.length ?? 0) * 14) : 22);

/**
 * Hides the drawing and reveals it stroke by stroke with the pencil (an
 * element positioned inside `host`, its tip at its own top-left). Returns a
 * function that stops at once and shows the finished drawing.
 */
export function animateDrawing(svg: SVGSVGElement, host: HTMLElement, pencil: HTMLElement, key?: string): () => void {
  if (key) drawn.add(key);
  const parts = partsOf(svg);
  if (!parts.length) return () => {};
  const total = parts.reduce((s, p) => s + weight(p), 0);
  // About 2.5 s for a small sketch, up to 10 s for a crowded figure: slow enough to watch every line go down.
  const duration = Math.max(2500, Math.min(10000, 1500 + total * 2.2));
  let t = 0;
  for (const p of parts) { const w = (weight(p) / total) * duration; p.start = t; p.end = t + w; t += w; }

  // Hide everything that is still to come.
  for (const p of parts) {
    const s = p.el.style;
    if (p.kind === 'stroke') {
      s.strokeDasharray = `${p.len} ${p.len}`;
      s.strokeDashoffset = String(p.len);
      if (p.fill) s.fillOpacity = '0';
      // Arrowheads and end markers wait for their line.
      s.opacity = '0';
    } else s.opacity = '0';
  }

  let frame = 0;
  const begun = performance.now();
  // The pencil glides between places rather than jumping.
  let px = NaN, py = NaN;
  const restore = (p: Part) => {
    if (p.style === null) p.el.removeAttribute('style'); else p.el.setAttribute('style', p.style);
    p.done = true;
  };
  /** A point of the drawing (user units of `el`) in the host's pixels. */
  const toHost = (el: SVGGraphicsElement, x: number, y: number): [number, number] | null => {
    const m = el.getScreenCTM();
    if (!m) return null;
    const hb = host.getBoundingClientRect();
    const pt = new DOMPoint(x, y).matrixTransform(m);
    return [pt.x - hb.left, pt.y - hb.top];
  };
  let counted = true;
  drawingNow++;
  const stopper = () => finish();
  running.add(stopper);
  const finish = () => {
    if (counted) { counted = false; drawingNow--; }
    running.delete(stopper);
    cancelAnimationFrame(frame);
    for (const p of parts) if (!p.done) restore(p);
    pencil.classList.remove('is-drawing');
    pencil.classList.add('is-done');
  };

  pencil.classList.remove('is-done');
  pencil.classList.add('is-drawing');
  const tick = (now: number) => {
    const time = now - begun;
    let tip: [number, number] | null = null;
    for (const p of parts) {
      if (p.done || time < p.start) continue;
      const k = Math.min(1, (time - p.start) / Math.max(1, p.end - p.start));
      const s = p.el.style;
      if (p.kind === 'stroke') {
        s.opacity = '1';
        s.strokeDashoffset = String(p.len * (1 - k));
        if (k < 1) { try { const q = (p.el as SVGGeometryElement).getPointAtLength(p.len * k); tip = toHost(p.el, q.x, q.y); } catch { /* not measurable */ } }
        else if (p.fill) {
          // The outline is done: let the fill come in over a moment, then hand back the style.
          const after = time - p.end;
          s.fillOpacity = String(Math.min(1, after / 260));
          if (after >= 260) restore(p);
          continue;
        }
      } else if (p.kind === 'write') {
        s.opacity = String(Math.min(1, k * 1.4));
        if (k < 1) {
          const b = (p.el as SVGTextElement).getBBox();
          // The pencil writes along the baseline, with a little up-and-down.
          tip = toHost(p.el, b.x + b.width * k, b.y + b.height * (0.75 + 0.12 * Math.sin(k * 28)));
        }
      } else {
        s.opacity = String(k);
        if (k < 1) { try { const b = p.el.getBBox(); tip = toHost(p.el, b.x + b.width / 2, b.y + b.height / 2); } catch { /* not measurable */ } }
      }
      if (k >= 1 && !(p.kind === 'stroke' && p.fill)) restore(p);
    }
    if (tip) {
      if (Number.isNaN(px)) { px = tip[0]; py = tip[1]; }
      // Close enough: follow exactly; far: glide there.
      const f = Math.hypot(tip[0] - px, tip[1] - py) < 12 ? 1 : 0.4;
      px += (tip[0] - px) * f; py += (tip[1] - py) * f;
      pencil.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    }
    if (parts.every((p) => p.done)) { finish(); return; }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return finish;
}

/** The pencil: a small yellow pencil leaning right, as a right-handed writer holds it; its point is 13.5 px across and 32.9 px down. */
export const PENCIL_SVG = `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
<g transform="rotate(38 32 32)">
<rect x="27" y="-6" width="10" height="44" rx="1.5" fill="#f6c343" stroke="#7a5a12" stroke-width="1.2"/>
<rect x="27" y="-6" width="10" height="6" fill="#e86b7a" stroke="#7a5a12" stroke-width="1.2"/>
<rect x="27" y="0" width="10" height="3.5" fill="#c9ccd1" stroke="#7a5a12" stroke-width="1"/>
<line x1="32" y1="4" x2="32" y2="38" stroke="#e3a92d" stroke-width="1.4"/>
<path d="M27 38 L37 38 L32 52 Z" fill="#f1d3a8" stroke="#7a5a12" stroke-width="1.2"/>
<path d="M30.2 47.5 L33.8 47.5 L32 52 Z" fill="#2b2b2b"/>
</g></svg>`;

/** Styles for the pencil (added once with the document's own styles). */
export const PENCIL_CSS = `
.doc-figure-stage{position:relative}
.doc-pencil{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2;opacity:0;transition:opacity .35s ease}
.doc-pencil.is-drawing{opacity:1}
.doc-pencil.is-done{opacity:0}
.doc-pencil>span{position:absolute;left:-13.5px;top:-32.9px;width:44px;height:44px;display:block;transform-origin:13.5px 32.9px;filter:drop-shadow(3px 5px 3px rgba(15,23,42,.25));animation:doc-pencil-wobble .45s ease-in-out infinite alternate}
.doc-pencil>span>svg{display:block}
@keyframes doc-pencil-wobble{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@media (prefers-reduced-motion: reduce){.doc-pencil{display:none}}
`;
