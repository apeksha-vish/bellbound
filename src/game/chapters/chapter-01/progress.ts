import { z } from 'zod';

export const chapter01ProgressSchema = z.object({
  mission: z.enum(['M01', 'M02', 'M03', 'M04']),
  environment: z.enum(['bedroom', 'home']),
  alarmOff: z.boolean(), bagCollected: z.boolean(), uniformReady: z.boolean(), parentSpoken: z.boolean(),
  parentChoice: z.enum(['packed', 'almost']).nullable(),
});
export type Chapter01Progress = z.infer<typeof chapter01ProgressSchema>;
export const initialChapter01Progress: Chapter01Progress = { mission: 'M01', environment: 'bedroom', alarmOff: false, bagCollected: false, uniformReady: false, parentSpoken: false, parentChoice: null };

export const stageAMissions = [
  { id: 'M01', title: 'Wake Up', objective: 'Turn off the alarm clock.' },
  { id: 'M02', title: 'Get Ready', objective: 'Collect your schoolbag and get ready for school.' },
  { id: 'M03', title: 'Good Morning', objective: 'Talk with your parent before leaving.' },
] as const;

export type Chapter01Action = 'alarm' | 'bag' | 'uniform' | 'door' | 'parent-packed' | 'parent-almost';
export function advanceChapter01(progress: Chapter01Progress, action: Chapter01Action): Chapter01Progress {
  if (progress.mission === 'M01' && action === 'alarm') return { ...progress, alarmOff: true, mission: 'M02' };
  if (progress.mission === 'M02') {
    if (action === 'bag') return { ...progress, bagCollected: true };
    if (action === 'uniform') return { ...progress, uniformReady: true };
    if (action === 'door' && progress.bagCollected && progress.uniformReady) return { ...progress, environment: 'home', mission: 'M03' };
  }
  if (progress.mission === 'M03' && (action === 'parent-packed' || action === 'parent-almost')) return { ...progress, parentSpoken: true, parentChoice: action === 'parent-packed' ? 'packed' : 'almost', mission: 'M04' };
  return progress;
}
export function objectiveFor(progress: Chapter01Progress): string {
  if (progress.mission === 'M01') return stageAMissions[0].objective;
  if (progress.mission === 'M02') {
    if (!progress.bagCollected) return 'Pick up your schoolbag.';
    if (!progress.uniformReady) return 'Get your uniform ready.';
    return 'Leave the bedroom.';
  }
  if (progress.mission === 'M03') return stageAMissions[2].objective;
  return 'Stage A complete. School day continues in the next development stage.';
}
