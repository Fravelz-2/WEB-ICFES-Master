import { findPhaseBlockDef } from '@/features/learning/data/phaseBlocks';
import type { LessonPathStatus } from '@/features/learning/utils/lessonPathStatus';
import { Icon } from '@/shared/components/Icon';
import { ScrollScenes } from '@/shared/components/ScrollScenes';
import type { AreaId } from '@/shared/constants';
import { PathNode, type RouteStopKind } from './PathNode';
import styles from './Roadmap.module.css';

export const ROADMAP_AREA_ICONS: Record<string, string> = {
  matematicas: 'calculator',
  'lectura-critica': 'book',
  'ciencias-naturales': 'flask',
  'sociales-ciudadanas': 'landmark',
  ingles: 'language',
  'examen-completo': 'brain',
};

export interface PathNodeData {
  id: string;
  title?: string;
  description?: string;
  type?: string;
  moduleType?: string;
  status?: LessonPathStatus;
  blockId?: string;
  lessonIds?: string[];
  catalogSource?: 'static-fallback';
  routeKind?: RouteStopKind;
  routeNote?: string;
  [key: string]: unknown;
}

export interface PathSection {
  id: string;
  title: string;
  description: string;
  nodes: PathNodeData[];
  blocks?: ReadonlyMap<string, { title: string; summary: string }>;
}

type AreaPathProps = {
  areaId: string;
  onNodeClick: (node: PathNodeData) => void;
  sections: PathSection[];
};

type BlockGroup = {
  blockId: string | null;
  nodes: PathNodeData[];
};

const stopPositions = [36, 27, 37, 62, 73, 64];

function groupNodesByBlock(nodes: PathNodeData[]): BlockGroup[] {
  const groups: BlockGroup[] = [];

  for (const node of nodes) {
    const blockId = node.blockId ?? null;
    const current = groups.at(-1);

    if (current && current.blockId === blockId) {
      current.nodes.push(node);
    } else {
      groups.push({ blockId, nodes: [node] });
    }
  }

  return groups;
}

function getStopKind(node: PathNodeData): RouteStopKind {
  if (node.routeKind) return node.routeKind;
  if (node.type === 'minimum-requirements') return 'requirements';
  if (node.type === 'checkpoint' || node.moduleType === 'block-checkpoint') return 'block';
  return 'lesson';
}

export function AreaPath({ areaId, onNodeClick, sections }: AreaPathProps) {
  const areaIcon = ROADMAP_AREA_ICONS[areaId] ?? 'book';
  const layoutKey = [areaId, ...sections.flatMap(({ id, nodes }) => [id, ...nodes.map((node) => node.id)])].join('|');

  return (
    <ScrollScenes className={styles.path} data-area={areaId} layoutKey={layoutKey}>
      {sections.map((section) => {
        let lessonNumber = 0;
        let blockNumber = 0;
        return (
          <section key={section.id} aria-label={section.title} className={styles.pathSection}>
            {groupNodesByBlock(section.nodes).map(({ blockId, nodes }) => {
              const lessons = nodes.filter((node) => getStopKind(node) === 'lesson');
              const completed = lessons.filter((node) => node.status === 'completed').length;
              const groupLocked = lessons.length > 0 && lessons.every((node) => node.status === 'locked');
              const definition = blockId ? findPhaseBlockDef(areaId as AreaId, blockId) : undefined;
              const block = blockId ? section.blocks?.get(blockId) : undefined;
              const title = block?.title ?? definition?.title ?? blockId;
              const summary = block?.summary ?? definition?.description;
              const hasBlockExam = nodes.some((node) => getStopKind(node) === 'block');
              const hasCumulative = nodes.some((node) => getStopKind(node) === 'cumulative');
              if (blockId) blockNumber++;

              return (
                <div key={blockId ?? nodes[0].id} className={styles.pathGroup}>
                  {blockId && (
                    <div data-scroll-scene>
                      <header className={styles.blockHeader} data-scroll-layer data-locked={groupLocked}>
                        <div className={styles.blockSymbol} aria-hidden="true">
                          <Icon name={areaIcon} />
                        </div>
                        <div className={styles.blockHeading}>
                          <p>Bloque {blockNumber}</p>
                          <h2>{title}</h2>
                        </div>
                        <span className={styles.blockProgress}>
                          <strong>
                            {completed}/{lessons.length}
                          </strong>{' '}
                          lecciones
                        </span>
                        <details className={styles.blockDetails}>
                          <summary>
                            <Icon name="book-open" /> Detalles del bloque
                          </summary>
                          <div>
                            {summary && <p>{summary}</p>}
                            {groupLocked ? (
                              <p>Completa el requisito anterior para abrir estas lecciones.</p>
                            ) : (
                              <p>
                                {lessons.length} {lessons.length === 1 ? 'lección' : 'lecciones'}
                                {hasBlockExam ? ' y un examen de bloque' : ''}
                                {hasCumulative ? ', seguido por el examen acumulado' : ''}.
                              </p>
                            )}
                          </div>
                        </details>
                      </header>
                    </div>
                  )}
                  <ol className={styles.trail} aria-label={title ?? 'Hitos del recorrido'}>
                    {nodes.map((node, index) => {
                      const kind = getStopKind(node);
                      if (kind === 'lesson') lessonNumber++;
                      const detail = node.routeNote ?? (node.status === 'locked' ? 'Bloqueado' : undefined);
                      return (
                        <PathNode
                          key={node.id}
                          title={node.title ?? 'Lección'}
                          kind={kind}
                          lessonNumber={lessonNumber}
                          lessonIcon={areaIcon}
                          status={node.status}
                          detail={detail}
                          position={stopPositions[index % stopPositions.length]}
                          nextPosition={
                            index + 1 < nodes.length ? stopPositions[(index + 1) % stopPositions.length] : undefined
                          }
                          onClick={() => onNodeClick(node)}
                        />
                      );
                    })}
                  </ol>
                </div>
              );
            })}
          </section>
        );
      })}
    </ScrollScenes>
  );
}
