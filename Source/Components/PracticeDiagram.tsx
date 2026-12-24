import type { RefObject } from 'react';
import { engineeringTopics } from '../Content/Practice.ts';
import type { EngineeringTopic } from '../Content/Practice.ts';
import { EngineeringMark } from './EngineeringMark.tsx';
import { usePracticeDiagramLayout } from './PracticeDiagramLayout.ts';
import { PixelTagList } from './PixelTags.tsx';
import {
  diagramSide,
  diagramWidth,
  diagramHeight,
  diagramPlacement,
  plateSideFill,
  plateTopFill,
  projectPlate,
  stackExpanded,
} from './PracticeDiagramGeometry.ts';

const basePlate = projectPlate();

function DiagramLayer({ topic, index }: { topic: EngineeringTopic; index: number }) {
  const transform = 'translate(0 ' + String(stackExpanded[index] ?? 0) + ')';
  return (
    <g
      className="practice-diagram-layer"
      data-topic={topic.id}
      data-stack-index={index}
      transform={transform}
    >
      <g className="practice-layer-body" transform={diagramPlacement}>
        {basePlate.faces.map((face, faceIndex) => (
          <path
            key={faceIndex}
            data-stack-face={faceIndex}
            className="practice-layer-surface"
            fill={plateSideFill(faceIndex % 2 === 0 ? 1 : 0)}
            d={face.path}
            opacity={face.opacity}
          />
        ))}
        <g className="practice-layer-plane" transform={basePlate.plane}>
          <foreignObject width={diagramSide} height={diagramSide}>
            <div className="practice-layer-glass" />
          </foreignObject>
          <rect
            className="practice-layer-surface"
            fill={plateTopFill}
            width={diagramSide}
            height={diagramSide}
          />
          <g transform="translate(40 40)" data-practice-impact>
            <EngineeringMark topic={topic.id} />
          </g>
        </g>
      </g>
    </g>
  );
}

export function PracticeDiagram({ diagramRef }: { diagramRef: RefObject<HTMLDivElement | null> }) {
  usePracticeDiagramLayout(diagramRef);
  return (
    <div className="practice-diagram" ref={diagramRef}>
      <div className="practice-diagram-art-slot">
        <svg
          className="practice-diagram-art"
          viewBox={'0 0 ' + String(diagramWidth) + ' ' + String(diagramHeight)}
          preserveAspectRatio="xMaxYMid meet"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {[...engineeringTopics].reverse().map((topic) => (
            <DiagramLayer
              key={topic.id}
              topic={topic}
              index={engineeringTopics.findIndex((item) => item.id === topic.id)}
            />
          ))}
        </svg>
      </div>
      {engineeringTopics.map((topic, index) => (
        <article
          className="practice-callout"
          key={topic.id}
          data-callout={index + 1}
          data-topic={topic.id}
        >
          <span className="practice-callout-title" data-practice-impact>
            <span className="practice-number mono">{topic.number}</span>
            <span className="practice-callout-name">{topic.title}</span>
          </span>
          <p className="practice-callout-description">{topic.description}</p>
          <span className="practice-meta mono">
            <PixelTagList items={topic.meta} tone={topic.tone} />
          </span>
        </article>
      ))}
    </div>
  );
}
