import type { ReactNode } from 'react';
import { Icon } from '@/shared/components/Icon';
import { ROADMAP_AREA_ICONS } from './AreaPath';
import styles from './Roadmap.module.css';

export function RoadmapHero({
  areaId,
  label,
  title,
  description,
  children,
}: {
  areaId: string;
  label: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className={styles.hero} data-area={areaId}>
      <div>
        <p className={styles.phaseLabel}>{label}</p>
        <h1>{title}</h1>
        <p className={styles.heroDescription}>{description}</p>
      </div>
      <div className={styles.heroSymbol} aria-hidden="true">
        <Icon name={ROADMAP_AREA_ICONS[areaId] ?? 'map'} />
      </div>
      {children && <div className={styles.heroActions}>{children}</div>}
    </header>
  );
}
