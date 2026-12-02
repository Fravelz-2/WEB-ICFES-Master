type DiagramCoordinate = [number, number];
export type DiagramTone = 'blue' | 'orange' | 'muted';

export type DiagramPrimitive = (
  | { kind: 'polygon'; points: DiagramCoordinate[]; filled: boolean }
  | { kind: 'line'; from: DiagramCoordinate; to: DiagramCoordinate; dashed: boolean }
  | { kind: 'circle'; center: DiagramCoordinate; radius: number; filled: boolean }
  | { kind: 'arc'; center: DiagramCoordinate; radius: number; startAngle: number; sweepAngle: number }
  | { kind: 'point'; at: DiagramCoordinate }
  | { kind: 'label'; at: DiagramCoordinate; text: string; align: 'start' | 'center' | 'end' }
) & { tone: DiagramTone };

export type DiagramBlock = {
  id: string;
  type: 'diagram';
  title: string;
  description: string;
  caption: string;
  width: number;
  height: number;
  primitives: DiagramPrimitive[];
};

export type ChartBlock = {
  id: string;
  type: 'chart';
  title: string;
  kind: 'bar' | 'line';
  xLabel: string;
  yLabel: string;
  labels: string[];
  series: Array<{ name: string; values: number[] }>;
  description: string;
};

export type Block =
  | { id: string; type: 'text' | 'heading'; text: string }
  | { id: string; type: 'formula'; tex: string; spoken: string }
  | { id: string; type: 'image'; asset: string; alt: string; caption: string; width: number; height: number }
  | { id: string; type: 'table'; caption: string; headers: string[]; rows: string[][] }
  | { id: string; type: 'callout'; title: string; text: string }
  | ChartBlock
  | DiagramBlock;

export type CourseQuestion = {
  id: string;
  prompt: string;
  stimulus: Block[];
  options: Array<{ id: string; blocks: Block[] }>;
};

export type CourseAnswer = { optionId: string; explanation: Block[] };

export type CourseSubject = {
  id: string;
  name: string;
  shortName: string;
  summary: string;
  competency: string;
  lesson: {
    id: string;
    title: string;
    objective: string;
    minutes: number;
    blocks: Block[];
    questions: CourseQuestion[];
  };
};

export type CourseCatalog = {
  schemaVersion: 1;
  subjects: CourseSubject[];
  answerKey: Record<string, CourseAnswer>;
};
