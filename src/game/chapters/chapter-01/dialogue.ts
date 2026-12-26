import type { Profile } from '../../../app/data';
import type { Chapter01Action, Chapter01Progress } from './progress';

export type Speaker = keyof Profile | 'Parent' | 'Teacher' | 'Canteen Worker' | 'Narrator';
export type DialogueLine = { speaker: Speaker; text: string };
export type Conversation = {
  title: string;
  lines: DialogueLine[];
  choices?: { label: string; action: Chapter01Action }[];
  onComplete?: Chapter01Action;
};

export const classroomQuiz = [
  { question: 'What carries rain from the sea to the land?', options: ['The water cycle', 'The school bus', 'The moon'], correct: 0, feedback: 'Water evaporates, gathers in clouds, then falls as rain.' },
  { question: 'Which fraction is one half?', options: ['1/4', '2/4', '3/4'], correct: 1, feedback: 'Two of four equal parts make one half.' },
  { question: 'What should we do when a classmate needs help?', options: ['Ignore them', 'Laugh at them', 'Offer help'], correct: 2, feedback: 'A small kindness can change someone\'s day.' },
] as const;

export function speakerName(speaker: Speaker, profile: Profile): string {
  return speaker in profile ? profile[speaker as keyof Profile] : speaker;
}
export function dialogueText(text: string, profile: Profile): string {
  return text.replace(/\{(player|crush|otherGirl|bestFriend|crushLoveInterest)\}/g, (_, key: keyof Profile) => profile[key]);
}

export function conversationFor(id: string, progress: Chapter01Progress): Conversation | null {
  if (id === 'parent' && progress.mission === 'M03') return {
    title: 'Before the first bell',
    lines: [
      { speaker: 'Parent', text: 'You are going to be late again, {player}. Have you packed everything?' },
      { speaker: 'player', text: 'The bag is here. I just need to get out the door.' },
      { speaker: 'Parent', text: 'Take your breakfast. And try to enjoy an ordinary day for once.' },
    ],
    choices: [
      { label: 'Everything is ready. I promise.', action: 'parent-packed' },
      { label: 'Almost. One more minute.', action: 'parent-almost' },
    ],
  };
  if (id === 'friend-intro' && progress.mission === 'M05') return {
    title: 'An old joke',
    lines: [
      { speaker: 'bestFriend', text: 'There you are! I was about to tell the gatekeeper you had joined a traveling circus.' },
      { speaker: 'player', text: 'You would miss me after one day.' },
      { speaker: 'bestFriend', text: 'Only because nobody else laughs at my terrible jokes. Come on, class starts soon.' },
      { speaker: 'bestFriend', text: 'Oh, and {crush} is by the classroom. Try saying hello without forgetting your own name.' },
    ], onComplete: 'friend-intro',
  };
  if (id === 'crush' && progress.mission === 'M06') return {
    title: 'Before class',
    lines: [
      { speaker: 'crush', text: 'Morning, {player}. Did you finish the history notes?' },
      { speaker: 'player', text: 'Most of them. My handwriting gave up before I did.' },
      { speaker: 'crush', text: 'Then we can compare notes after class. I can actually read mine.' },
    ],
    choices: [
      { label: 'I would like that. Really.', action: 'crush-honest' },
      { label: 'A heroic rescue for my handwriting.', action: 'crush-joke' },
    ],
  };
  if (id === 'teacher' && progress.mission === 'M07') return {
    title: 'First period',
    lines: [
      { speaker: 'Teacher', text: 'Good morning. Take your seats, everyone.' },
      { speaker: 'Teacher', text: 'Three quick questions before the bell. Think before you answer; getting it wrong is how we learn.' },
    ], onComplete: 'teacher',
  };
  if (id === 'other' && progress.mission === 'M08') return {
    title: 'Outside the classroom',
    lines: [
      { speaker: 'otherGirl', text: 'Well, look who survived three whole questions.' },
      { speaker: 'player', text: 'You counted?' },
      { speaker: 'otherGirl', text: 'Someone had to make sure you did not fall asleep. I saved you a place in the lunch line, by the way.' },
    ],
    choices: [
      { label: 'You are impossible, you know that?', action: 'other-tease' },
      { label: 'Thanks. That was thoughtful of you.', action: 'other-kind' },
    ],
  };
  if (id === 'canteen' && progress.mission === 'M09') return {
    title: 'Lunch break',
    lines: [
      { speaker: 'Canteen Worker', text: 'Fresh lunch today. Take a plate and leave some room for the next person.' },
      { speaker: 'player', text: 'Thanks. It smells great.' },
    ], onComplete: 'canteen',
  };
  if (id === 'friend-lunch' && progress.mission === 'M09' && progress.canteenVisited) return {
    title: 'A quiet corner',
    lines: [
      { speaker: 'bestFriend', text: 'You have been looking at your lunch like it might answer a question.' },
      { speaker: 'player', text: 'I have something to tell you. After lunch, meet me by the courtyard.' },
      { speaker: 'bestFriend', text: 'That sounds serious. I will be there.' },
    ], onComplete: 'friend-lunch',
  };
  if (id === 'friend-final' && progress.mission === 'M10') return {
    title: 'A secret decision',
    lines: [
      { speaker: 'bestFriend', text: 'All right. What is going on?' },
      { speaker: 'player', text: 'I think I am going to tell {crush} how I feel.' },
      { speaker: 'bestFriend', text: 'Then say it in your own words. You can write them first if that helps.' },
      { speaker: 'player', text: 'A letter might be easier to start. I want to be honest, even if my voice shakes.' },
      { speaker: 'bestFriend', text: 'I will bring a pen. You bring the courage.' },
    ],
    choices: [
      { label: 'I will write the letter tonight.', action: 'final-letter' },
      { label: 'I will speak to her when I am ready.', action: 'final-speak' },
    ],
  };
  if (progress.mission === 'M09' && id === 'optional-friend') return {
    title: 'Lunch break',
    lines: [
      { speaker: 'bestFriend', text: 'The canteen is open. Hurry before the good snacks disappear.' },
      { speaker: 'player', text: 'Save me one?' },
      { speaker: 'bestFriend', text: 'No promises.' },
    ], onComplete: 'optional-friend',
  };
  if (progress.mission === 'M09' && id === 'optional-crush') return {
    title: 'By the corridor',
    lines: [
      { speaker: 'crush', text: 'Thanks for the notes earlier. {crushLoveInterest} is helping me with the science display after school.' },
      { speaker: 'player', text: 'That sounds like a lot of work.' },
      { speaker: 'crush', text: 'It is, but we will manage. See you tomorrow.' },
    ], onComplete: 'optional-crush',
  };
  if (progress.mission === 'M09' && id === 'optional-other') return {
    title: 'A familiar tease',
    lines: [
      { speaker: 'otherGirl', text: 'I kept my promise. There is still a place in line.' },
      { speaker: 'player', text: 'You are going to mention this forever, are you not?' },
      { speaker: 'otherGirl', text: 'Only until you remember to say thank you.' },
    ], onComplete: 'optional-other',
  };
  if (progress.mission === 'M09' && id === 'noticeboard') return {
    title: 'School noticeboard',
    lines: [{ speaker: 'Narrator', text: 'A faded timetable, a science display announcement, and a reminder to return library books.' }],
    onComplete: 'noticeboard',
  };
  return null;
}
