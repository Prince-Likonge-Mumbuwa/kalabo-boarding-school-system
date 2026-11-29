// @/components/ai/figures/Figure.tsx — one figure in a document: the drawing,
// then "Figure n" and its title underneath (as on ECZ papers).
//
// What the AI server found when it checked the figure (problems, and the
// answers it worked out) shows under the drawing on screen only: the
// `data-screen-only` box is removed before printing and from the Word file.
//
// A figure that arrives while the document is being written is drawn in
// front of the teacher: a pencil traces it line by line (drawAnimation.ts).
// The pencil is on screen only, like the check box.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FigureSpec } from './spec';
import { renderFigure, type Rendered } from './render';
import { PENCIL_SVG, animateDrawing, holdWriting, prefersLessMotion, skippingDrawings, wasDrawn } from './drawAnimation';

const WIDTH = { small: '48%', medium: '68%', large: '100%' } as const;

export function Figure({ spec, number }: { spec: FigureSpec; number: number }) {
  const [out, setOut] = useState<Rendered | null>(null);
  // The drawing depends on the description only, not on the server's notes (_check): when the final, checked
  // document adds those notes, the picture (and a drawing in progress) is left alone.
  const drawKey = useMemo(() => { const { _check, ...rest } = spec as FigureSpec & { _check?: unknown }; void _check; return JSON.stringify(rest); }, [spec]);
  useEffect(() => {
    let live = true;
    setOut(null);
    renderFigure(spec).then((r) => live && setOut(r));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawKey]);

  const art = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pencil = useRef<HTMLDivElement>(null);
  // Drawn by the pencil only while the document is being written (the page has .doc-writing), and only once:
  // the final, checked document that replaces the draft does not draw it again. The key leaves out the server's notes.
  const shouldDraw = () => !prefersLessMotion() && !skippingDrawings() && !wasDrawn(drawKey) && !!stage.current?.closest('.doc-writing');
  // The writing waits from the moment the figure lands (hold) until the pencil is done.
  const hold = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    if (shouldDraw()) hold.current = holdWriting();
    return () => hold.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Before the browser paints, so the finished figure never flashes up first.
  useLayoutEffect(() => {
    if (!out) return;
    const release = hold.current;
    hold.current = null;
    const svgEl = out.svg ? art.current?.querySelector('svg') : null;
    if (!svgEl || !stage.current || !pencil.current || !shouldDraw()) { release?.(); return; }
    const stop = animateDrawing(svgEl, stage.current, pencil.current, drawKey);
    release?.(); // the drawing now holds the writing itself
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out]);

  const size = spec.size ?? (spec.type === 'map' || spec.type === 'diagram' || spec.type === 'scene' ? 'large' : spec.type === 'molecule' || spec.type === 'solid' ? 'small' : 'medium');
  const problems = [...(spec._check?.problems ?? []), ...(out?.problems ?? [])];
  const answers = Object.entries(spec._check?.answers ?? {});
  return (
    <figure className="doc-figure">
      <div ref={stage} className="doc-figure-stage">
        <div ref={art} className="doc-figure-art" data-figure style={{ width: WIDTH[size] }}
          // The SVG is built by our own drawers from escaped text (or by MathJax/Mermaid in strict mode).
          dangerouslySetInnerHTML={{ __html: out?.svg ?? '' }} />
        <div ref={pencil} className="doc-pencil" aria-hidden data-screen-only>
          <span dangerouslySetInnerHTML={{ __html: PENCIL_SVG }} />
        </div>
      </div>
      {!out && <div className="doc-figure-wait">Drawing figure {number}…</div>}
      <figcaption className="doc-figure-cap">Figure {number}{spec.title ? `: ${spec.title}` : ''}</figcaption>
      {(problems.length > 0 || answers.length > 0) && (
        <div data-screen-only className="doc-figure-check">
          {problems.length > 0 && (
            <p><strong>Check this figure:</strong> {[...new Set(problems)].join(' ')}</p>
          )}
          {answers.length > 0 && (
            <p><strong>Worked out from the figure:</strong> {answers.map(([k, v]) => `${k} = ${v}`).join('; ')}</p>
          )}
          <p className="doc-figure-note">Shown here only. Not printed or exported.</p>
        </div>
      )}
    </figure>
  );
}
