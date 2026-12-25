import { describe, expect, it } from 'vitest';
import { advanceChapter01, initialChapter01Progress, objectiveFor } from './progress';

describe('Chapter 01 Stage A progression', () => {
  it('requires the alarm before getting ready', () => {
    expect(advanceChapter01(initialChapter01Progress, 'bag')).toBe(initialChapter01Progress);
    const awake = advanceChapter01(initialChapter01Progress, 'alarm');
    expect(awake.mission).toBe('M02');
    expect(objectiveFor(awake)).toBe('Pick up your schoolbag.');
  });
  it('requires bag and uniform before leaving the bedroom', () => {
    const awake = advanceChapter01(initialChapter01Progress, 'alarm');
    const bag = advanceChapter01(awake, 'bag');
    expect(advanceChapter01(bag, 'door')).toBe(bag);
    const ready = advanceChapter01(bag, 'uniform');
    expect(objectiveFor(ready)).toBe('Leave the bedroom.');
    const home = advanceChapter01(ready, 'door');
    expect(home.environment).toBe('home');
    expect(home.mission).toBe('M03');
  });
  it('records the parent response and stops at the Stage A boundary', () => {
    const home = advanceChapter01(advanceChapter01(advanceChapter01(advanceChapter01(initialChapter01Progress, 'alarm'), 'bag'), 'uniform'), 'door');
    const complete = advanceChapter01(home, 'parent-almost');
    expect(complete).toMatchObject({ mission: 'M04', parentSpoken: true, parentChoice: 'almost' });
    expect(advanceChapter01(complete, 'alarm')).toBe(complete);
  });
});
