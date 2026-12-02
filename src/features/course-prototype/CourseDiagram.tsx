'use client';

import { useId, useState } from 'react';
import { cn } from '@/utils/cn';
import type { DiagramBlock, DiagramPrimitive, DiagramTone } from './types';

const toneColors: Record<DiagramTone, string> = {
  blue: 'var(--icfes-chart-blue)',
  orange: 'var(--icfes-chart-orange)',
  muted: 'var(--icfes-on-surface-muted)',
};
const textAnchors = { start: 'start', center: 'middle', end: 'end' } as const;
const strokeStyle = { strokeWidth: 2.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

function DiagramShape({ primitive }: { primitive: DiagramPrimitive }) {
  const color = toneColors[primitive.tone] ?? toneColors.muted;

  switch (primitive.kind) {
    case 'polygon':
      return (
        <polygon
          points={primitive.points.map(([x, y]) => `${x},${y}`).join(' ')}
          fill={primitive.filled ? color : 'none'}
          fillOpacity={0.12}
          stroke={color}
          {...strokeStyle}
        />
      );
    case 'line': {
      const {
        from: [x1, y1],
        to: [x2, y2],
        dashed,
      } = primitive;
      return (
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={color}
          strokeDasharray={dashed ? '6 4' : undefined}
          {...strokeStyle}
        />
      );
    }
    case 'circle': {
      const {
        center: [cx, cy],
        radius,
        filled,
      } = primitive;
      return (
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill={filled ? color : 'none'}
          fillOpacity={0.12}
          stroke={color}
          {...strokeStyle}
        />
      );
    }
    case 'arc': {
      const {
        center: [cx, cy],
        radius,
        startAngle,
        sweepAngle,
      } = primitive;
      const start = (startAngle * Math.PI) / 180;
      const end = ((startAngle + sweepAngle) * Math.PI) / 180;
      const x1 = cx + radius * Math.cos(start);
      const y1 = cy + radius * Math.sin(start);
      const x2 = cx + radius * Math.cos(end);
      const y2 = cy + radius * Math.sin(end);
      const largeArc = sweepAngle > 180 ? 1 : 0;
      return (
        <path
          d={`M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`}
          fill="none"
          stroke={color}
          {...strokeStyle}
        />
      );
    }
    case 'point':
      return <circle cx={primitive.at[0]} cy={primitive.at[1]} r={5} fill={color} />;
    case 'label':
      return (
        <text
          x={primitive.at[0]}
          y={primitive.at[1]}
          fill={color}
          textAnchor={textAnchors[primitive.align]}
          dominantBaseline="middle"
          fontSize="17"
          fontWeight="650"
        >
          {primitive.text}
        </text>
      );
    default:
      return null;
  }
}

export function CourseDiagram({ block }: { block: DiagramBlock }) {
  const [zoomed, setZoomed] = useState(false);
  const viewportId = useId();
  const gridId = useId();

  return (
    <figure
      className="border-surface-border bg-surface-elevated min-w-0 overflow-hidden rounded-xl border"
      data-course-diagram={block.id}
    >
      <figcaption className="px-4 pt-4 pb-3">
        <p className="text-on-surface font-bold">{block.title}</p>
        <p className="text-on-surface-muted mt-1 text-sm leading-relaxed">{block.caption}</p>
      </figcaption>
      <div
        id={viewportId}
        className="border-surface-border bg-surface-via mx-3 overflow-auto rounded-lg border sm:mx-4"
        role={zoomed ? 'region' : undefined}
        aria-label={zoomed ? `Figura ampliada: ${block.title}` : undefined}
        tabIndex={zoomed ? 0 : undefined}
      >
        <svg
          role="img"
          aria-label={block.description}
          viewBox={`0 0 ${block.width} ${block.height}`}
          className={cn('block h-auto w-full', zoomed && 'w-[160%] max-w-none min-w-[37rem]')}
        >
          <defs>
            <pattern id={gridId} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 H 0 V 20" fill="none" stroke="var(--icfes-surface-border)" strokeOpacity="0.65" />
            </pattern>
          </defs>
          <rect width={block.width} height={block.height} fill={`url(#${gridId})`} />
          {block.primitives.map((primitive, index) => (
            <DiagramShape key={index} primitive={primitive} />
          ))}
        </svg>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 px-4 py-2.5">
        <button
          type="button"
          className="text-app-accent hover:text-app-accent-muted inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg pr-2 text-sm font-bold"
          aria-expanded={zoomed}
          aria-controls={viewportId}
          onClick={() => setZoomed((previous) => !previous)}
        >
          {zoomed ? 'Volver al tamaño inicial' : 'Ampliar figura'}
        </button>
        {zoomed && <span className="text-on-surface-muted text-xs lg:hidden">Desliza la figura para recorrerla.</span>}
      </div>
    </figure>
  );
}
