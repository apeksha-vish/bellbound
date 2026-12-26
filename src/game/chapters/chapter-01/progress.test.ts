import { describe, expect, it } from 'vitest';
import { advanceChapter01, answerChapter01Quiz, chapter01ProgressSchema, initialChapter01Progress, objectiveFor } from './progress';

describe('Chapter 01 progression', () => {
  it('requires the alarm, bag and uniform before leaving the bedroom', () => {
    expect(advanceChapter01(initialChapter01Progress, 'bag')).toBe(initialChapter01Progress);
    const awake = advanceChapter01(initialChapter01Progress, 'alarm');
    expect(awake.mission).toBe('M02');

    const bag = advanceChapter01(awake, 'bag');
    expect(advanceChapter01(bag, 'door')).toBe(bag);
    const ready = advanceChapter01(bag, 'uniform');
    expect(objectiveFor(ready)).toBe('Leave the bedroom.');
    expect(advanceChapter01(ready, 'door')).toMatchObject({ environment: 'home', mission: 'M03' });
  });

  it('has a reachable, gated route through all ten missions and completion', () => {
    let p = initialChapter01Progress;
    p = advanceChapter01(p, 'alarm'); expect(p.mission).toBe('M02');
    p = advanceChapter01(p, 'bag');
    p = advanceChapter01(p, 'uniform');
    p = advanceChapter01(p, 'door'); expect(p.mission).toBe('M03');
    p = advanceChapter01(p, 'parent-almost'); expect(p).toMatchObject({ mission: 'M04', parentChoice: 'almost' });
    p = advanceChapter01(p, 'leave-home'); expect(p).toMatchObject({ mission: 'M05', environment: 'school' });
    p = advanceChapter01(p, 'friend-intro'); expect(p.mission).toBe('M06');
    p = advanceChapter01(p, 'crush-honest'); expect(p).toMatchObject({ mission: 'M07', crushChoice: 'honest' });
    expect(advanceChapter01(p, 'desk')).toBe(p);
    p = advanceChapter01(p, 'teacher');
    p = advanceChapter01(p, 'desk');
    expect(advanceChapter01(p, 'stand')).toBe(p);
    p = answerChapter01Quiz(p, 0);
    p = answerChapter01Quiz(p, 1);
    p = answerChapter01Quiz(p, 2);
    expect(p.quizAnswers).toEqual([0, 1, 2]);
    p = advanceChapter01(p, 'stand'); expect(p.mission).toBe('M08');
    p = advanceChapter01(p, 'other-kind'); expect(p).toMatchObject({ mission: 'M09', otherChoice: 'kind' });
    expect(advanceChapter01(p, 'friend-lunch')).toBe(p);
    p = advanceChapter01(p, 'canteen');
    p = advanceChapter01(p, 'optional-crush');
    expect(advanceChapter01(p, 'optional-crush')).toBe(p);
    p = advanceChapter01(p, 'friend-lunch'); expect(p.mission).toBe('M10');
    p = advanceChapter01(p, 'final-letter');
    expect(p).toMatchObject({ mission: 'COMPLETE', finalChoice: 'letter', relationships: { friend: 2, crush: 2, other: 2 } });
    expect(objectiveFor(p)).toContain('Chapter 02');
    expect(chapter01ProgressSchema.parse(p)).toEqual(p);
  });

  it('migrates the old Stage A save and preserves its checkpoint', () => {
    const old = {
      mission: 'M04', environment: 'home', alarmOff: true, bagCollected: true, uniformReady: true,
      parentSpoken: true, parentChoice: 'packed',
    };
    const restored = chapter01ProgressSchema.parse(old);
    expect(restored).toMatchObject({ ...old, quizAnswers: [], crushChoice: null, canteenVisited: false });
    expect(advanceChapter01(restored, 'leave-home').mission).toBe('M05');
  });

  it('accepts alternate dialogue decisions and records quiz attempts', () => {
    let p = initialChapter01Progress;
    for (const action of ['alarm', 'bag', 'uniform', 'door', 'parent-packed', 'leave-home', 'friend-intro', 'crush-joke', 'teacher', 'desk'] as const) p = advanceChapter01(p, action);
    expect(p).toMatchObject({ mission: 'M07', crushChoice: 'joke', parentChoice: 'packed' });
    expect(answerChapter01Quiz(p, 3)).toBe(p);
    for (const answer of [2, 2, 2]) p = answerChapter01Quiz(p, answer);
    expect(p.quizAnswers).toEqual([2, 2, 2]);
    expect(answerChapter01Quiz(p, 0)).toBe(p);
    p = advanceChapter01(p, 'stand');
    p = advanceChapter01(p, 'other-tease');
    p = advanceChapter01(p, 'canteen');
    p = advanceChapter01(p, 'friend-lunch');
    p = advanceChapter01(p, 'final-speak');
    expect(p).toMatchObject({ mission: 'COMPLETE', otherChoice: 'tease', finalChoice: 'speak' });
  });
});
