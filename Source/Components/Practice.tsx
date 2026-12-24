import { SectionDivider } from './SectionDivider.tsx';
import { useRef } from 'react';
import { practiceHeading, practiceLabel } from '../Content/Practice.ts';
import { PracticeDiagram } from './PracticeDiagram.tsx';
import { usePracticeDiagramMotion } from './PracticeDiagramMotion.ts';

export function Practice() {
  const diagramRef = useRef<HTMLDivElement>(null);
  usePracticeDiagramMotion(diagramRef);
  return (
    <section
      id="practice"
      className="colophon"
      data-timeline-label={practiceLabel}
      aria-labelledby="practice-title"
    >
      <div className="practice-content section-start">
        <SectionDivider label={practiceLabel} />
        <h2
          id="practice-title"
          className="section-title section-title-compact section-heading"
          data-shelves-reveal=""
        >
          {practiceHeading}
        </h2>
        <PracticeDiagram diagramRef={diagramRef} />
      </div>
    </section>
  );
}
