'use client';

import { LearningRoadmap } from '@/features/learning/components';
import { Suspense } from 'react';
import { RoadmapPageSkeleton } from '@/shared/components/PageSkeletons';

const Component = () => {
  return (
    <div id="container-main" className="relative min-h-0 p-0">
      <LearningRoadmap />
    </div>
  );
};

export const LearningRoadmapPage = () => {
  return (
    <Suspense fallback={<RoadmapPageSkeleton />}>
      <Component />
    </Suspense>
  );
};
