import { readPublishedRoadmapRows } from '@/services/supabase/LearningSupabaseService';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { LearningPathLesson } from '@/features/learning/services/LearningService';
import type { AreaId } from '@/shared/constants';
import { groupRoadmapRowsByArea } from '@/services/learning/learningCatalogMap';

export async function fetchPublishedLessonsByArea(
  sb: SupabaseClient
): Promise<Partial<Record<AreaId, LearningPathLesson[]>>> {
  try {
    return groupRoadmapRowsByArea(await readPublishedRoadmapRows(sb));
  } catch (error) {
    console.error('fetchPublishedLessonsByArea:', error);
    return {};
  }
}
