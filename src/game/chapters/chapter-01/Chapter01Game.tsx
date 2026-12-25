import { useEffect, useRef, useState } from 'react';
import type { Profile, Save, Settings } from '../../../app/data';
import { advanceChapter01, initialChapter01Progress, objectiveFor, stageAMissions, type Chapter01Progress } from './progress';
import type { Chapter01Scene } from './scene';
import type { GameAudio } from '../../../audio/gameAudio';

export function Chapter01Game({ save, settings, audio, onMenu, onSettings, onPlaytime, onProgress }: {
  save: Save; settings: Settings; audio: GameAudio; onMenu: () => void; onSettings: () => void;
  onPlaytime: (seconds: number) => void; onProgress: (progress: Chapter01Progress) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Chapter01Scene | null>(null);
  const [progress, setProgress] = useState<Chapter01Progress>(save.chapter01 ?? initialChapter01Progress);
  const progressRef = useRef(progress);
  const blocked = useRef(false);
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState('Preparing the morning…');
  const [paused, setPaused] = useState(false);
  const [dialogue, setDialogue] = useState(false);
  const [notification, setNotification] = useState('');
  blocked.current = paused || dialogue;
  const commit = (next: Chapter01Progress) => {
    if (next === progressRef.current) return;
    const previous = progressRef.current;
    progressRef.current = next;
    setProgress(next);
    scene.current?.sync(next);
    onProgress(next);
    if (next.mission !== previous.mission) {
      setNotification(next.mission === 'M04' ? 'Stage A complete · The journey continues soon' : `${next.mission} · ${stageAMissions.find(item => item.id === next.mission)?.title ?? 'New objective'}`);
      window.setTimeout(() => setNotification(''), 4200);
    }
  };
  const interact = (id: 'alarm' | 'bag' | 'uniform' | 'door' | 'parent' | 'parent-packed' | 'parent-almost') => {
    if (blocked.current) return;
    if (id === 'parent') { blocked.current = true; setDialogue(true); document.exitPointerLock?.(); return; }
    commit(advanceChapter01(progressRef.current, id));
  };
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    import('./scene').then(({ startChapter01Scene }) => {
      if (cancelled) return;
      try { scene.current = startChapter01Scene(element, settings, progressRef.current, setPrompt, interact, message => setStatus(`Rendering error: ${message}`)); setStatus('WASD to move · Mouse to look · E to interact'); }
      catch (error) { setStatus(`Scene failed: ${error instanceof Error ? error.message : String(error)}`); }
    }).catch(error => { if (!cancelled) setStatus(`Scene failed: ${error instanceof Error ? error.message : String(error)}`); });
    return () => { cancelled = true; scene.current?.dispose(); scene.current = null; };
  }, [settings]);
  useEffect(() => { scene.current?.setMovementLocked(paused || dialogue); }, [paused, dialogue]);
  useEffect(() => {
    const canvasElement = canvas.current;
    const startRoomAudio = () => {
      audio.play('morning');
      if (!progressRef.current.alarmOff) audio.play('alarm');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!blocked.current && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) audio.play('footsteps');
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) audio.stop('footsteps');
    };
    canvasElement?.addEventListener('click', startRoomAudio);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => { canvasElement?.removeEventListener('click', startRoomAudio); window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); audio.stop('footsteps'); audio.stop('alarm'); audio.stop('morning'); };
  }, [audio]);
  useEffect(() => { if (progress.alarmOff) audio.stop('alarm'); }, [audio, progress.alarmOff]);
  useEffect(() => { if (paused || dialogue) audio.stop('footsteps'); }, [audio, paused, dialogue]);
  useEffect(() => {
    let heldLock = false;
    const pointerChange = () => {
      if (document.pointerLockElement === canvas.current) heldLock = true;
      else if (heldLock) { heldLock = false; if (!blocked.current) setPaused(true); }
    };
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !dialogue) { setPaused(true); document.exitPointerLock?.(); } };
    document.addEventListener('pointerlockchange', pointerChange);
    window.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('pointerlockchange', pointerChange); window.removeEventListener('keydown', keydown); };
  }, [dialogue]);
  useEffect(() => { if (paused || dialogue) return; const timer = window.setInterval(() => onPlaytime(1), 1000); return () => clearInterval(timer); }, [paused, dialogue, onPlaytime]);
  const choose = (choice: 'parent-packed' | 'parent-almost') => { commit(advanceChapter01(progressRef.current, choice)); setDialogue(false); };
  const speaker = (profile: Profile) => profile.player;
  return <main className="game-screen chapter-game"><canvas ref={canvas} aria-label="Bellbound Chapter 01 scene" /><div className="chapter-hud"><p className="eyebrow">Chapter 01 · An Ordinary Morning</p><strong>{progress.mission === 'M04' ? 'Morning complete' : stageAMissions.find(item => item.id === progress.mission)?.title}</strong><p>{objectiveFor(progress)}</p><small role="status">{status}</small><button onClick={() => { document.exitPointerLock?.(); setPaused(true); }}>Pause</button></div><div className="crosshair" aria-hidden="true">+</div>{prompt && !paused && !dialogue && <div className="interaction-prompt">E · {prompt}</div>}{notification && <div className="chapter-notification" role="status">{notification}</div>}{dialogue && <div className="dialogue-panel" aria-label="Parent conversation"><p className="eyebrow">Parent</p><p>You're going to be late again. Have you packed everything, {speaker(save.profile)}?</p><button onClick={() => choose('parent-packed')}>Everything's ready. I promise.</button><button onClick={() => choose('parent-almost')}>Almost. I just need one more minute.</button></div>}{paused && <div className="modal-backdrop"><section className="modal" aria-label="Paused"><p className="eyebrow">A quiet moment</p><h2>Paused</h2><button onClick={() => setPaused(false)}>Resume</button><button onClick={onSettings}>Settings</button><button onClick={onMenu}>Return to Main Menu</button></section></div>}</main>;
}
