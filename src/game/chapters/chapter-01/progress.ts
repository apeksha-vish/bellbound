import { z } from 'zod';

export const missionIds = ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'COMPLETE'] as const;
export type MissionId = typeof missionIds[number];

export const chapter01ProgressSchema = z.object({
  mission: z.enum(missionIds),
  environment: z.enum(['bedroom', 'home', 'school']),
  alarmOff: z.boolean(), bagCollected: z.boolean(), uniformReady: z.boolean(), parentSpoken: z.boolean(),
  parentChoice: z.enum(['packed', 'almost']).nullable(),
  crushChoice: z.enum(['honest', 'joke']).nullable().default(null),
  otherChoice: z.enum(['tease', 'kind']).nullable().default(null),
  finalChoice: z.enum(['letter', 'speak']).nullable().default(null),
  teacherSpoken: z.boolean().default(false),
  seated: z.boolean().default(false),
  quizAnswers: z.array(z.number().int().min(0).max(2)).max(3).default([]),
  canteenVisited: z.boolean().default(false),
  optionalTalks: z.array(z.enum(['friend', 'crush', 'other', 'noticeboard'])).default([]),
  relationships: z.object({ friend: z.number().int(), crush: z.number().int(), other: z.number().int() }).default({ friend: 0, crush: 0, other: 0 }),
});
export type Chapter01Progress = z.infer<typeof chapter01ProgressSchema>;
export const initialChapter01Progress: Chapter01Progress = {
  mission: 'M01', environment: 'bedroom', alarmOff: false, bagCollected: false, uniformReady: false,
  parentSpoken: false, parentChoice: null, crushChoice: null, otherChoice: null, finalChoice: null,
  teacherSpoken: false, seated: false, quizAnswers: [], canteenVisited: false, optionalTalks: [],
  relationships: { friend: 0, crush: 0, other: 0 },
};

export const chapter01Missions: { id: MissionId; title: string; objective: string }[] = [
  { id: 'M01', title: 'Wake Up', objective: 'Turn off the alarm clock.' },
  { id: 'M02', title: 'Get Ready', objective: 'Collect your schoolbag and get ready for school.' },
  { id: 'M03', title: 'Good Morning', objective: 'Talk with your parent before leaving.' },
  { id: 'M04', title: 'Another School Day', objective: 'Leave home and head to school.' },
  { id: 'M05', title: 'Meet Your Friend', objective: 'Find your best friend in the courtyard.' },
  { id: 'M06', title: 'The Girl You Like', objective: 'Talk to your crush near the classroom.' },
  { id: 'M07', title: 'First Period', objective: 'Speak with the teacher and take your seat.' },
  { id: 'M08', title: 'The Annoying Girl', objective: 'Talk to the girl waiting outside class.' },
  { id: 'M09', title: 'Lunch Break', objective: 'Visit the canteen, then meet your friend.' },
  { id: 'M10', title: 'A Secret Decision', objective: 'Tell your friend what you have decided.' },
  { id: 'COMPLETE', title: 'Chapter Complete', objective: 'Chapter 02 is coming soon.' },
];

export type Chapter01Action = 'alarm' | 'bag' | 'uniform' | 'door' | 'parent-packed' | 'parent-almost' |
  'leave-home' | 'friend-intro' | 'crush-honest' | 'crush-joke' | 'teacher' | 'desk' | 'stand' |
  'other-tease' | 'other-kind' | 'canteen' | 'friend-lunch' | 'final-letter' | 'final-speak' |
  'optional-friend' | 'optional-crush' | 'optional-other' | 'noticeboard';

export function advanceChapter01(progress: Chapter01Progress, action: Chapter01Action): Chapter01Progress {
  if (progress.mission === 'M01' && action === 'alarm') return { ...progress, alarmOff: true, mission: 'M02' };
  if (progress.mission === 'M02') {
    if (action === 'bag' && !progress.bagCollected) return { ...progress, bagCollected: true };
    if (action === 'uniform' && !progress.uniformReady) return { ...progress, uniformReady: true };
    if (action === 'door' && progress.bagCollected && progress.uniformReady) return { ...progress, environment: 'home', mission: 'M03' };
  }
  if (progress.mission === 'M03' && (action === 'parent-packed' || action === 'parent-almost')) return { ...progress, parentSpoken: true, parentChoice: action === 'parent-packed' ? 'packed' : 'almost', mission: 'M04' };
  if (progress.mission === 'M04' && action === 'leave-home') return { ...progress, environment: 'school', mission: 'M05' };
  if (progress.mission === 'M05' && action === 'friend-intro') return { ...progress, mission: 'M06', relationships: { ...progress.relationships, friend: progress.relationships.friend + 1 } };
  if (progress.mission === 'M06' && (action === 'crush-honest' || action === 'crush-joke')) return { ...progress, mission: 'M07', crushChoice: action === 'crush-honest' ? 'honest' : 'joke', relationships: { ...progress.relationships, crush: progress.relationships.crush + (action === 'crush-honest' ? 2 : 1) } };
  if (progress.mission === 'M07') {
    if (action === 'teacher' && !progress.teacherSpoken) return { ...progress, teacherSpoken: true };
    if (action === 'desk' && progress.teacherSpoken && !progress.seated) return { ...progress, seated: true };
    if (action === 'stand' && progress.quizAnswers.length === 3) return { ...progress, seated: false, mission: 'M08' };
  }
  if (progress.mission === 'M08' && (action === 'other-tease' || action === 'other-kind')) return { ...progress, mission: 'M09', otherChoice: action === 'other-tease' ? 'tease' : 'kind', relationships: { ...progress.relationships, other: progress.relationships.other + (action === 'other-kind' ? 2 : 1) } };
  if (progress.mission === 'M09') {
    if (action === 'canteen' && !progress.canteenVisited) return { ...progress, canteenVisited: true };
    if (action === 'friend-lunch' && progress.canteenVisited) return { ...progress, mission: 'M10' };
    const optional = { 'optional-friend': 'friend', 'optional-crush': 'crush', 'optional-other': 'other', noticeboard: 'noticeboard' } as const;
    if (action in optional) {
      const id = optional[action as keyof typeof optional];
      if (!progress.optionalTalks.includes(id)) return { ...progress, optionalTalks: [...progress.optionalTalks, id] };
    }
  }
  if (progress.mission === 'M10' && (action === 'final-letter' || action === 'final-speak')) return { ...progress, mission: 'COMPLETE', finalChoice: action === 'final-letter' ? 'letter' : 'speak', relationships: { ...progress.relationships, friend: progress.relationships.friend + 1 } };
  return progress;
}

export function answerChapter01Quiz(progress: Chapter01Progress, answer: number): Chapter01Progress {
  if (progress.mission !== 'M07' || !progress.seated || progress.quizAnswers.length >= 3 || !Number.isInteger(answer) || answer < 0 || answer > 2) return progress;
  return { ...progress, quizAnswers: [...progress.quizAnswers, answer] };
}

export function objectiveFor(progress: Chapter01Progress): string {

  if (progress.mission === 'M02') {
    if (!progress.bagCollected) return 'Pick up your schoolbag.';
    if (!progress.uniformReady) return 'Get your uniform ready.';
    return 'Leave the bedroom.';
  }
  if (progress.mission === 'M07') {
    if (!progress.teacherSpoken) return 'Talk to your class teacher.';
    if (!progress.seated && progress.quizAnswers.length === 0) return 'Sit at your desk.';
    if (progress.quizAnswers.length < 3) return 'Answer classroom question ' + (progress.quizAnswers.length + 1) + ' of 3.';
    return 'Stand up and leave class.';
  }
  if (progress.mission === 'M09' && progress.canteenVisited) return 'Meet your friend after lunch. You can explore first.';
  return chapter01Missions.find(item => item.id === progress.mission)?.objective ?? '';
}
