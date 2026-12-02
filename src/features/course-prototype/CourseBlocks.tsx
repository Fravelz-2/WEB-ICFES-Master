'use client';

import Image from 'next/image';
import dynamic from 'next/dynamic';
import katex from 'katex';
import { useState } from 'react';
import { CourseDiagram } from './CourseDiagram';
import type { Block } from './types';

const PrototypeChart = dynamic(() => import('./PrototypeChart').then((module) => module.PrototypeChart), {
  loading: () => <div aria-hidden className="bg-surface-overlay/45 h-56 rounded-xl sm:h-64" />,
});

function DataTable({ caption, headers, rows }: { caption: string; headers: string[]; rows: string[][] }) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={caption}
      className="border-surface-border overflow-x-auto rounded-xl border"
    >
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface-overlay">
          <tr>
            {headers.map((header, index) => (
              <th key={index} scope="col" className="px-3 py-2.5 font-semibold sm:px-4">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-surface-border border-t">
              {row.map((cell, index) => (
                <td key={index} className="px-3 py-2.5 align-top tabular-nums sm:px-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Formula({ tex, spoken, inset }: { tex: string; spoken: string; inset: boolean }) {
  let markup: string;
  try {
    markup = katex.renderToString(tex, {
      output: 'html',
      throwOnError: true,
      trust: false,
      maxExpand: 100,
      maxSize: 12,
    });
  } catch {
    return <span>{spoken}</span>;
  }

  return (
    <div
      className={
        inset
          ? 'max-w-full overflow-x-auto'
          : 'bg-surface-overlay max-w-full overflow-x-auto rounded-xl px-4 py-4 text-lg'
      }
    >
      <span className="sr-only">{spoken}</span>
      <span aria-hidden dangerouslySetInnerHTML={{ __html: markup }} />
    </div>
  );
}

function CourseImage({ block }: { block: Extract<Block, { type: 'image' }> }) {
  const [unavailable, setUnavailable] = useState(false);
  return (
    <figure className="border-surface-border bg-surface-elevated overflow-hidden rounded-xl border">
      {unavailable ? (
        <p className="bg-surface-overlay p-4 text-sm">{block.alt}</p>
      ) : (
        <Image
          src={`/course-prototype/${block.asset}`}
          width={block.width}
          height={block.height}
          alt={block.alt}
          className="h-auto w-full"
          sizes="(min-width: 1050px) 740px, 92vw"
          unoptimized
          onError={() => setUnavailable(true)}
        />
      )}
      <figcaption className="text-on-surface-muted px-4 py-3 text-sm">{block.caption}</figcaption>
    </figure>
  );
}

function CourseBlock({ block, inset }: { block: Block; inset: boolean }) {
  switch (block.type) {
    case 'text':
      return <p className={inset ? 'leading-relaxed' : 'text-on-surface leading-7'}>{block.text}</p>;
    case 'heading':
      return <h3 className="pt-1 text-lg font-extrabold">{block.text}</h3>;
    case 'callout':
      return (
        <aside className="bg-surface-overlay rounded-xl border-l-4 border-amber-500 p-4 sm:px-5">
          <p className="font-bold">{block.title}</p>
          <p className="text-on-surface-muted mt-1 text-sm leading-relaxed">{block.text}</p>
        </aside>
      );
    case 'formula':
      return <Formula tex={block.tex} spoken={block.spoken} inset={inset} />;
    case 'image':
      return <CourseImage block={block} />;
    case 'diagram':
      return <CourseDiagram block={block} />;
    case 'table':
      return (
        <figure className="space-y-2">
          <figcaption className="text-on-surface-muted text-sm font-semibold">{block.caption}</figcaption>
          <DataTable caption={block.caption} headers={block.headers} rows={block.rows} />
        </figure>
      );
    case 'chart':
      return (
        <figure className="border-surface-border bg-surface-elevated min-w-0 space-y-2 rounded-xl border p-3 sm:p-5">
          <figcaption className="text-base font-bold">{block.title}</figcaption>
          <p className="text-on-surface-muted text-sm">{block.description}</p>
          <p className="text-on-surface-muted text-xs font-semibold">{block.yLabel}</p>
          <PrototypeChart block={block} />
          <p className="text-on-surface-muted text-center text-xs font-semibold">{block.xLabel}</p>
          <details className="border-surface-border mt-4 border-t pt-2">
            <summary className="text-app-accent cursor-pointer py-2 text-sm font-semibold">
              Ver datos de la gráfica
            </summary>
            <DataTable
              caption={block.title}
              headers={[block.xLabel, ...block.series.map(({ name }) => `${name} (${block.yLabel})`)]}
              rows={block.labels.map((label, index) => [
                label,
                ...block.series.map(({ values }) => String(values[index])),
              ])}
            />
          </details>
        </figure>
      );
    default:
      return <p className="text-on-surface-muted text-sm">Este bloque requiere una versión más reciente del lector.</p>;
  }
}

export function CourseBlocks({ blocks, inset = false }: { blocks: Block[]; inset?: boolean }) {
  return (
    <div className={inset ? 'min-w-0 space-y-2' : 'min-w-0 space-y-5'}>
      {blocks.map((block) => (
        <CourseBlock key={block.id} block={block} inset={inset} />
      ))}
    </div>
  );
}
