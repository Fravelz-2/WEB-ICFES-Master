'use client';

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import type { ChartBlock } from './types';

const colors = [
  'var(--icfes-chart-blue)',
  'var(--icfes-chart-orange)',
  'var(--icfes-chart-green)',
  'var(--icfes-chart-purple)',
];
const ticks = { fill: 'var(--icfes-on-surface-muted)', fontSize: 12 };
const margins = { top: 8, right: 12, bottom: 0, left: 0 };

export function PrototypeChart({ block }: { block: ChartBlock }) {
  const data = block.labels.map((label, row) => ({
    label,
    ...Object.fromEntries(block.series.map(({ values }, col) => [`series-${col}`, values[row]])),
  }));
  const axes = [
    <CartesianGrid key="grid" stroke="var(--icfes-surface-border)" vertical={false} />,
    <XAxis key="x" dataKey="label" tick={ticks} tickLine={false} />,
    <YAxis key="y" tick={ticks} tickLine={false} width={38} />,
    <Legend key="legend" wrapperStyle={{ fontSize: 13 }} />,
  ];

  return (
    <div aria-hidden="true" className="h-56 w-full min-w-0 sm:h-64">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {block.kind === 'line' ? (
          <LineChart data={data} margin={margins} accessibilityLayer={false}>
            {axes}
            {block.series.map(({ name }, index) => (
              <Line
                key={name}
                name={name}
                dataKey={`series-${index}`}
                stroke={colors[index % colors.length]}
                strokeDasharray={index % 2 ? '6 4' : undefined}
                strokeWidth={3}
                dot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        ) : (
          <BarChart data={data} margin={margins} accessibilityLayer={false}>
            {axes}
            {block.series.map(({ name }, index) => (
              <Bar
                key={name}
                name={name}
                dataKey={`series-${index}`}
                fill={colors[index % colors.length]}
                radius={[5, 5, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
