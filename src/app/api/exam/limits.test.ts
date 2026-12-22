// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as timer } from './timer/route';
import { POST as grade } from './grade/route';
import { examDurationSeconds } from '@/features/exam/constants/fullExamLimits';
import { gradeExamAnswers } from '@/features/exam/services/examGradingServer';
import { GradingSourceUnavailableError } from '@/features/exam/services/gradingErrors';
import { getAuthUserFromRequest, hasApiAccess, isDemoOnlyAccess } from '@/utils/apiAuth';
import { awardActivityXpServer } from '@/services/exam/activityXpServer';

vi.mock('@/utils/apiAuth', () => ({
  getAuthUserFromRequest: vi.fn(),
  hasApiAccess: vi.fn(),
  isDemoOnlyAccess: vi.fn(),
}));
vi.mock('@/utils/rateLimit', () => ({ checkRateLimit: async () => ({ allowed: true }), getClientIp: () => 'local' }));
vi.mock('@/services/exam/activityXpServer', () => ({ awardActivityXpServer: vi.fn() }));
vi.mock('@/features/exam/services/examGradingServer', () => ({ gradeExamAnswers: vi.fn() }));
vi.mock('@/features/exam/utils/examTimerToken', () => ({ signExamTimer: () => 'test' }));

function post(body: object) {
  return new NextRequest('http://localhost/api/exam', { method: 'POST', body: JSON.stringify(body) });
}

function answers(count: number) {
  return Object.fromEntries(Array.from({ length: count }, (_, i) => [`q${i}`, 'a']));
}

describe('exam API limits', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(hasApiAccess).mockReturnValue(true);
    vi.mocked(isDemoOnlyAccess).mockReturnValue(true);
    vi.mocked(gradeExamAnswers).mockImplementation(async (values) =>
      Object.keys(values).map((questionId) => ({
        questionId,
        text: 'Test',
        options: [],
        userAnswer: 'a',
        correctAnswer: 'a',
        explanation: 'test',
        correct: true,
      }))
    );
  });

  it('supports 278 full exam questions within the existing four-hour timer cap', async () => {
    const durationSec = examDurationSeconds(278, 2);
    expect(durationSec).toBe(4 * 60 * 60);
    expect(examDurationSeconds(10, 2)).toBe(1200);
    const response = await timer(post({ questionCount: 278, attemptType: 'full-exam', durationSec }));
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.endsAt - payload.startedAt).toBe(durationSec * 1000);
    expect(payload.questionCount).toBe(278);
  });

  it.each([
    { questionCount: 279, attemptType: 'full-exam' },
    { questionCount: 201, attemptType: 'practice' },
    { questionCount: 278, attemptType: 'full-exam', durationSec: 14401 },
    { questionCount: 0, attemptType: 'full-exam' },
  ])('rejects invalid timer input %o', async (body) => {
    expect((await timer(post(body))).status).toBe(400);
  });

  it('grades 278 demo answers without exposing keys or awarding XP', async () => {
    const response = await grade(post({ answers: answers(278) }));
    expect(response.status).toBe(200);
    const { results } = await response.json();
    expect(results).toHaveLength(278);
    expect(results[0]).not.toHaveProperty('correctAnswer');
    expect(results[0]).not.toHaveProperty('explanation');
    expect(awardActivityXpServer).not.toHaveBeenCalled();
  });

  it('rejects oversized or malformed submissions before grading', async () => {
    expect((await grade(post({ answers: answers(279) }))).status).toBe(400);
    expect(
      (await grade(post({ answers: answers(201), awardActivity: { attemptType: 'practice', attemptId: 1 } }))).status
    ).toBe(400);
    expect((await grade(post({ answers: { q: '123456789' } }))).status).toBe(400);
    expect(gradeExamAnswers).not.toHaveBeenCalled();
  });

  it('keeps both routes behind the access check', async () => {
    vi.mocked(hasApiAccess).mockReturnValue(false);
    expect((await timer(post({ questionCount: 278, attemptType: 'full-exam' }))).status).toBe(401);
    expect((await grade(post({ answers: answers(278) }))).status).toBe(401);
    expect(gradeExamAnswers).not.toHaveBeenCalled();
  });

  it('does not award XP without a signed timer or grade when the question bank is unreadable', async () => {
    vi.mocked(isDemoOnlyAccess).mockReturnValue(false);
    vi.mocked(getAuthUserFromRequest).mockResolvedValue({ id: 'user' } as NonNullable<
      Awaited<ReturnType<typeof getAuthUserFromRequest>>
    >);
    const body = { answers: answers(278), awardActivity: { attemptType: 'full-exam', attemptId: 1 } };
    const response = await grade(post(body));
    expect((await response.json()).activityXp.skippedReason).toBe('missing_timer_token');
    vi.mocked(gradeExamAnswers).mockRejectedValueOnce(new GradingSourceUnavailableError(new Error('timeout')));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect((await grade(post(body))).status).toBe(503);
    } finally {
      warn.mockRestore();
    }
    expect(awardActivityXpServer).not.toHaveBeenCalled();
  });

  it('grades the remaining answers when some questions were unpublished during the attempt', async () => {
    vi.mocked(gradeExamAnswers).mockImplementationOnce(async (values) =>
      Object.keys(values)
        .slice(1)
        .map((questionId) => ({
          questionId,
          text: 'Test',
          options: [],
          userAnswer: 'a',
          correctAnswer: 'a',
          correct: true,
        }))
    );
    const response = await grade(post({ answers: answers(10) }));
    expect(response.status).toBe(200);
    expect((await response.json()).results).toHaveLength(9);
  });

  it('returns a clear conflict instead of a retry when no submitted question is still published', async () => {
    vi.mocked(gradeExamAnswers).mockResolvedValueOnce([]);
    const response = await grade(post({ answers: answers(10) }));
    expect(response.status).toBe(409);
    expect((await response.json()).error).not.toMatch(/Reintenta/);
  });
});
