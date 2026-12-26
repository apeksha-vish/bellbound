import { useEffect, useRef, useState } from 'react';
import type { Save, Settings } from '../../../app/data';
import type { GameAudio } from '../../../audio/gameAudio';
import { advanceChapter01, answerChapter01Quiz, chapter01Missions, initialChapter01Progress, objectiveFor, type Chapter01Action, type Chapter01Progress } from './progress';
import { classroomQuiz, conversationFor, dialogueText, speakerName, type Conversation } from './dialogue';
import type { Chapter01Scene } from './scene';

type InteractionId = Chapter01Action | 'parent' | 'crush' | 'other' | 'friend-final';

export function Chapter01Game({ save, settings, audio, onMenu, onSettings, onPlaytime, onProgress, onRestart }: {
  save: Save; settings: Settings; audio: GameAudio; onMenu: () => void; onSettings: () => void;
  onPlaytime: (seconds: number) => void; onProgress: (progress: Chapter01Progress) => void; onRestart: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Chapter01Scene | null>(null);
  const [progress, setProgress] = useState<Chapter01Progress>(save.chapter01 ?? initialChapter01Progress);
  const progressRef = useRef(progress);
  const blocked = useRef(false);
  const notificationTimer = useRef<number | null>(null);
  const arrivalTimer = useRef<number | null>(null);
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('Preparing the morning…');
  const [paused, setPaused] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [quizOpen, setQuizOpen] = useState(progress.mission === 'M07' && progress.seated && progress.quizAnswers.length < 3);
  const [quizFeedback, setQuizFeedback] = useState('');
  const [cinematic, setCinematic] = useState<'arrival' | null>(null);
  const [arrivalLeaving, setArrivalLeaving] = useState(false);
  const [notification, setNotification] = useState('');
  const showDiagnostics = import.meta.env.DEV || new URLSearchParams(window.location.search).has('debug');
  const [diagnostics, setDiagnostics] = useState('');
  const complete = progress.mission === 'COMPLETE';
  blocked.current = paused || conversation !== null || quizOpen || cinematic !== null || complete;

  const commit = (next: Chapter01Progress) => {
    if (next === progressRef.current) return;
    const previous = progressRef.current;
    progressRef.current = next;
    setProgress(next);
    scene.current?.sync(next);
    onProgress(next);
    if (next.mission !== previous.mission) {
      setNotification(next.mission + ' · ' + (chapter01Missions.find(item => item.id === next.mission)?.title ?? 'New objective'));
      if (notificationTimer.current !== null) window.clearTimeout(notificationTimer.current);
      notificationTimer.current = window.setTimeout(() => setNotification(''), 4200);
    }
  };
  const openConversation = (id: string) => {
    const next = conversationFor(id, progressRef.current);
    if (!next) return;
    blocked.current = true;
    setConversation(next);
    setLineIndex(0);
    document.exitPointerLock?.();
  };
  const interact = (id: InteractionId) => {
    if (blocked.current) return;
    if (['parent', 'friend-intro', 'crush', 'teacher', 'other', 'canteen', 'friend-lunch', 'friend-final', 'optional-friend', 'optional-crush', 'optional-other', 'noticeboard'].includes(id)) {
      openConversation(id);
      return;
    }
    if (id === 'leave-home') {
      blocked.current = true;
      document.exitPointerLock?.();
      setCinematic('arrival');
      commit(advanceChapter01(progressRef.current, id));
      return;
    }
    const next = advanceChapter01(progressRef.current, id as Chapter01Action);
    const changed = next !== progressRef.current;
    commit(next);
    if (id === 'desk' && changed && next.seated) {
      blocked.current = true;
      document.exitPointerLock?.();
      setQuizOpen(true);
    }
  };
  const finishConversation = (action?: Chapter01Action) => {
    if (action) commit(advanceChapter01(progressRef.current, action));
    setConversation(null);
    setLineIndex(0);
  };
  const answerQuiz = (answer: number) => {
    const index = progressRef.current.quizAnswers.length;
    if (quizFeedback || index >= classroomQuiz.length) return;
    commit(answerChapter01Quiz(progressRef.current, answer));
    const question = classroomQuiz[index];
    setQuizFeedback((answer === question.correct ? 'Correct. ' : 'Good try. ') + question.feedback);
  };

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    import('./scene').then(({ startChapter01Scene }) => {
      if (cancelled) return;
      try {
        scene.current = startChapter01Scene(element, settings, progressRef.current, setPrompt, interact, message => setStatus('Rendering error: ' + message));
        scene.current.setMovementLocked(blocked.current);
        setStatus('WASD to move · Mouse to look · E to interact');
      } catch (error) { setStatus('Scene failed: ' + (error instanceof Error ? error.message : String(error))); }
    }).catch(error => { if (!cancelled) setStatus('Scene failed: ' + (error instanceof Error ? error.message : String(error))); });
    return () => { cancelled = true; if (notificationTimer.current !== null) window.clearTimeout(notificationTimer.current); if (arrivalTimer.current !== null) window.clearTimeout(arrivalTimer.current); scene.current?.dispose(); scene.current = null; };
  }, [settings]);
  useEffect(() => { scene.current?.setMovementLocked(blocked.current); }, [paused, conversation, quizOpen, cinematic, complete]);
  useEffect(() => {
    const element = canvas.current;
    const playRoom = () => { if (progressRef.current.environment !== 'school') audio.play('morning'); if (!progressRef.current.alarmOff) audio.play('alarm'); };
    const down = (event: KeyboardEvent) => { if (!blocked.current && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) audio.play('footsteps'); };
    const up = (event: KeyboardEvent) => { if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) audio.stop('footsteps'); };
    element?.addEventListener('click', playRoom);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { element?.removeEventListener('click', playRoom); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); audio.stop('footsteps'); audio.stop('alarm'); audio.stop('morning'); };
  }, [audio]);
  useEffect(() => { if (progress.alarmOff) audio.stop('alarm'); if (progress.environment === 'school') audio.stop('morning'); }, [audio, progress.alarmOff, progress.environment]);
  useEffect(() => { if (blocked.current) audio.stop('footsteps'); }, [audio, paused, conversation, quizOpen, cinematic, complete]);
  useEffect(() => {
    let heldLock = false;
    const pointerChange = () => {
      if (document.pointerLockElement === canvas.current) heldLock = true;
      else if (heldLock) { heldLock = false; if (!blocked.current) setPaused(true); }
    };
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !conversation && !quizOpen && !cinematic && !complete) { setPaused(true); document.exitPointerLock?.(); } };
    document.addEventListener('pointerlockchange', pointerChange);
    window.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('pointerlockchange', pointerChange); window.removeEventListener('keydown', keydown); };
  }, [conversation, quizOpen, cinematic, complete]);
  useEffect(() => { if (blocked.current) return; const timer = window.setInterval(() => onPlaytime(1), 1000); return () => clearInterval(timer); }, [paused, conversation, quizOpen, cinematic, complete, onPlaytime]);

  useEffect(() => {
    if (!showDiagnostics) return;
    const timer = window.setInterval(() => {
      const element = canvas.current;
      if (element) setDiagnostics('FPS ' + (element.dataset.fps ?? '-') + ' | XYZ ' + (element.dataset.camera ?? '-') + ' | Meshes ' + (element.dataset.meshes ?? '-') + ' | Ready ' + (element.dataset.ready ?? '-') + ' | Pointer ' + (document.pointerLockElement === element ? 'locked' : 'free') + (status.startsWith('Rendering error') ? ' | ' + status : ''));
    }, 300);
    return () => clearInterval(timer);
  }, [showDiagnostics, status]);
  const mission = chapter01Missions.find(item => item.id === progress.mission);
  const line = conversation?.lines[lineIndex];
  const atLastLine = !!conversation && lineIndex === conversation.lines.length - 1;
  const quizIndex = progress.quizAnswers.length;
  return <main className="game-screen chapter-game">
    <canvas ref={canvas} aria-label="Bellbound Chapter 01 scene" />
    <div className="chapter-hud">
      <p className="eyebrow">Chapter 01 · An Ordinary Morning</p>
      <strong>{mission?.title}</strong>
      <p>{objectiveFor(progress)}</p>
      <small role="status">{status}</small>
      <button onClick={() => { document.exitPointerLock?.(); setPaused(true); }}>Pause</button>
    </div>
    {showDiagnostics && <output className="chapter-debug">{diagnostics}</output>}
    {!blocked.current && <div className="crosshair" aria-hidden="true">+</div>}
    {prompt && !blocked.current && <div className="interaction-prompt">E · {prompt}</div>}
    {notification && !complete && <div className="chapter-notification" role="status">{notification}</div>}
    {conversation && line && <section className="dialogue-panel" aria-label={conversation.title}>
      <p className="eyebrow">{conversation.title}</p>
      <strong>{speakerName(line.speaker, save.profile)}</strong>
      <p>{dialogueText(line.text, save.profile)}</p>
      {!atLastLine && <button onClick={() => setLineIndex(lineIndex + 1)}>Continue</button>}
      {atLastLine && conversation.choices?.map(choice => <button key={choice.action} onClick={() => finishConversation(choice.action)}>{choice.label}</button>)}
      {atLastLine && !conversation.choices && <button onClick={() => finishConversation(conversation.onComplete)}>Continue</button>}
    </section>}
    {quizOpen && <section className="dialogue-panel" aria-label="Classroom quiz">
      <p className="eyebrow">First period · Question {Math.min(quizIndex + (quizFeedback ? 0 : 1), 3)} of 3</p>
      {quizFeedback ? <><p>{quizFeedback}</p><button onClick={() => { setQuizFeedback(''); if (progressRef.current.quizAnswers.length === 3) setQuizOpen(false); }}>{quizIndex === 3 ? 'Finish class' : 'Next question'}</button></> :
      quizIndex < 3 ? <><strong>{classroomQuiz[quizIndex].question}</strong>{classroomQuiz[quizIndex].options.map((option, index) => <button key={option} onClick={() => answerQuiz(index)}>{option}</button>)}</> :
      <button onClick={() => setQuizOpen(false)}>Finish class</button>}
    </section>}
    {cinematic === 'arrival' && <div className={"chapter-cinematic" + (arrivalLeaving ? " leaving" : "")} aria-label="School arrival"><p className="eyebrow">Bellbound · Chapter 01</p><h2>Another School Day</h2><p>The courtyard is full of familiar voices. Somewhere inside, the first bell is about to ring.</p><button onClick={() => { setArrivalLeaving(true); arrivalTimer.current = window.setTimeout(() => { setCinematic(null); setArrivalLeaving(false); }, settings.reducedMotion ? 0 : 450); }}>Enter school</button></div>}
    {complete && <div className="chapter-cinematic" aria-label="Chapter complete"><p className="eyebrow">The bell rings again</p><h2>Chapter 01 Complete</h2><p>{save.profile.player} has made a quiet decision. Tomorrow, the words will matter.</p><p>Chapter 02 · The Unsent Letter · Coming soon</p><button onClick={onMenu}>Main Menu</button><button onClick={onRestart}>Replay Chapter 01</button></div>}
    {paused && !complete && <div className="modal-backdrop"><section className="modal" aria-label="Paused"><p className="eyebrow">A quiet moment</p><h2>Paused</h2><button onClick={() => setPaused(false)}>Resume</button><button onClick={onSettings}>Settings</button><button onClick={onMenu}>Return to Main Menu</button></section></div>}
  </main>;
}
