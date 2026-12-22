import type { SupabaseClient } from '@supabase/supabase-js';
import { readExamRows } from '@/services/supabase/ExamSupabaseService';
import { withReadTimeout } from '@/services/supabase/readPages';
import { mapExamResultRowToAttempt } from '@/services/exam/examSyncService';
import { fetchPublishedLessonsByArea } from '@/services/learning/learningContentServer';
import { readLearningProgressRemoteMeta, skippedSectionIdsByAreaFromRecords } from '@/services/learning';
import { buildProfileCourseProgress } from '@/features/user/services/profileCourseProgressBuild';
import type { ProfileCourseProgressSnapshot } from '@/features/user/types/profileCourseProgress';
import { HOME_AREA_IDS, type AreaId } from '@/shared/constants';
import type { LocalAttemptRecord } from '@/services/demo/mapLocalAttemptToExamResult';

export async function fetchPublicCourseProgress(
  sb: SupabaseClient,
  userId: string
): Promise<ProfileCourseProgressSnapshot> {
  const [examRows, gamificationResult, lessonsByArea] = await Promise.all([
    readExamRows(sb, userId).catch((error) => {
      console.error('public profile course progress:', error);
      return [];
    }),
    withReadTimeout((signal) =>
      sb
        .from('user_gamification')
        .select('achievements')
        .eq('user_id', userId)
        .abortSignal(signal)
        .retry(false)
        .maybeSingle()
    ).catch(() => null),
    fetchPublishedLessonsByArea(sb),
  ]);

  const attempts = examRows.map(mapExamResultRowToAttempt) as LocalAttemptRecord[];

  const learningProgress = readLearningProgressRemoteMeta(gamificationResult?.data?.achievements);
  const skipMap = skippedSectionIdsByAreaFromRecords(learningProgress.phaseSkips);
  const skippedSectionIdsByArea = Object.fromEntries(
    HOME_AREA_IDS.map((areaId) => [areaId, skipMap[areaId] ?? new Set<string>()])
  ) as Partial<Record<AreaId, Set<string>>>;

  const hasLessonCatalog = HOME_AREA_IDS.some((areaId) => (lessonsByArea[areaId]?.length ?? 0) > 0);

  return buildProfileCourseProgress({
    lessonsByArea,
    completedLessonIds: learningProgress.completedLessons,
    skippedSectionIdsByArea,
    attempts,
    phasesAvailable: hasLessonCatalog,
  });
}
