import { useEffect, useRef, useState } from 'react';
import { chapters, createSave, defaultProfile, isChapterAvailable, profileSchema, readSave, readSettings, SAVE_KEY, type Profile, type Save, type Settings, writeSave, writeSettings } from './app/data';
import { Chapter01Game } from './game/chapters/chapter-01/Chapter01Game';
import type { Chapter01Progress } from './game/chapters/chapter-01/progress';
import { GameAudio, type AudioCue } from './audio/gameAudio';
import { CharacterPreview } from './game/CharacterPreview';

type Screen = 'menu' | 'setup' | 'chapters' | 'settings' | 'credits' | 'intro' | 'game' | 'sandbox' | 'character-preview';

function Game({ settings, onMenu, onSettings, onPlaytime }: { settings: Settings; onMenu: () => void; onSettings: () => void; onPlaytime: (seconds: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('Loading scene…');
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import('./game/scene').then(({ startScene }) => {
      if (!cancelled) dispose = startScene(element, setStatus, settings);
    }).catch((error: unknown) => {
      if (!cancelled) setStatus(`Unable to start the scene: ${error instanceof Error ? error.message : 'unknown error'}`);
    });
    return () => { cancelled = true; dispose?.(); };
  }, [settings]);
  useEffect(() => {
    let heldLock = false;
    const pointerChange = () => {
      if (document.pointerLockElement === canvas.current) heldLock = true;
      else if (heldLock) { heldLock = false; setPaused(true); }
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setPaused(true); if (document.pointerLockElement) document.exitPointerLock(); }
    };
    window.addEventListener('keydown', keydown);
    document.addEventListener('pointerlockchange', pointerChange);
    return () => { window.removeEventListener('keydown', keydown); document.removeEventListener('pointerlockchange', pointerChange); };
  }, []);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => onPlaytime(1), 1000);
    return () => window.clearInterval(timer);
  }, [paused, onPlaytime]);
  return <main className="game-screen"><canvas ref={canvas} aria-label="Bellbound engine test scene" /><div className="game-hud"><strong>Bellbound · Development sandbox</strong><p role="status">{status}</p><button onClick={() => { document.exitPointerLock?.(); setPaused(true); }}>Pause</button></div>{paused && <div className="modal-backdrop"><section className="modal" aria-label="Paused"><p className="eyebrow">A quiet moment</p><h2>Paused</h2><button onClick={() => setPaused(false)}>Resume</button><button onClick={onSettings}>Settings</button><button onClick={onMenu}>Return to Main Menu</button></section></div>}</main>;
}

export function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [settingsFrom, setSettingsFrom] = useState<'menu' | 'game' | 'sandbox'>('menu');
  const [save, setSave] = useState<Save | null>(() => readSave(localStorage));
  const [settings, setSettings] = useState<Settings>(() => readSettings(localStorage));
  const [profile, setProfile] = useState<Profile>(() => save?.profile ?? defaultProfile);
  const [errors, setErrors] = useState<Partial<Record<keyof Profile, string>>>({});
  const [notice, setNotice] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const audio = useRef<GameAudio | null>(null);
  if (!audio.current) audio.current = new GameAudio(settings);
  const [availableAudio, setAvailableAudio] = useState<Set<AudioCue>>(new Set());
  const [menuMusicPlaying, setMenuMusicPlaying] = useState(false);
  useEffect(() => { let active = true; void audio.current!.probe().then(available => { if (active) setAvailableAudio(available); }); return () => { active = false; audio.current?.dispose(); }; }, []);
  useEffect(() => { audio.current?.setSettings(settings); }, [settings]);
  useEffect(() => { if (screen !== 'menu') { audio.current?.stop('menu'); setMenuMusicPlaying(false); } }, [screen]);
  useEffect(() => { const timer = window.setTimeout(() => setRevealed(true), 180); return () => clearTimeout(timer); }, []);
  useEffect(() => { document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion); return () => document.documentElement.classList.remove('reduced-motion'); }, [settings.reducedMotion]);
  const changeSettings = (next: Settings) => {
    try { writeSettings(localStorage, next); setSettings(next); setNotice('Settings saved locally.'); } catch { setNotice('Settings could not be saved in this browser.'); }
  };
  const updatePlaytime = (seconds: number) => setSave(current => {
    if (!current) return current;
    const next = { ...current, playtimeSeconds: current.playtimeSeconds + seconds, lastPlayedAt: new Date().toISOString() };
    try { writeSave(localStorage, next); } catch { /* Keep in-memory progress for this session. */ }
    return next;
  });
  const updateChapterProgress = (progress: Chapter01Progress) => setSave(current => {
    if (!current) return current;
    const next = { ...current, chapter01: progress, completedChapters: progress.mission === 'COMPLETE' ? Array.from(new Set([...current.completedChapters, 1])) : current.completedChapters, checkpoint: `chapter-01-${progress.mission}`, lastPlayedAt: new Date().toISOString() };
    try { writeSave(localStorage, next); } catch { /* Preserve in-memory progress until storage is available. */ }
    return next;
  });
  const startNew = () => {
    const checked = profileSchema.safeParse(profile);
    if (!checked.success) {
      const fields = checked.error.flatten().fieldErrors;
      setErrors(Object.fromEntries(Object.entries(fields).map(([key, messages]) => [key, messages?.[0]])));
      return;
    }
    if (save && !window.confirm('Replace your existing story progress?')) return;
    try {
      const next = createSave(checked.data);
      writeSave(localStorage, next);
      setSave(next); setProfile(next.profile); setErrors({}); setNotice(''); setScreen('intro');
    } catch { setNotice('Your story could not be saved. Check browser storage and try again.'); }
  };
  const restartChapter01 = () => {
    if (!save || !window.confirm('Replay Chapter 01 from the beginning? Your current Chapter 01 progress will be replaced.')) return;
    const next = createSave(save.profile);
    try { writeSave(localStorage, next); setSave(next); setScreen('intro'); }
    catch { setNotice('Could not restart Chapter 01 because browser storage is unavailable.'); }
  };
  const clearProgress = () => {
    if (!save || !window.confirm('Clear your saved story progress? This cannot be undone.')) return;
    try { localStorage.removeItem(SAVE_KEY); setSave(null); setNotice('Story progress cleared.'); } catch { setNotice('Could not clear story progress.'); }
  };
  const openSettings = (from: 'menu' | 'game' | 'sandbox') => { setSettingsFrom(from); document.exitPointerLock?.(); setNotice(''); setScreen('settings'); };
  const menu = () => { document.exitPointerLock?.(); setScreen('menu'); };
  return <div className={`app-shell ${revealed ? 'revealed' : ''}`}>
    {screen !== 'game' && <div className="school-backdrop" aria-hidden="true"><div className="sun"/><div className="hallway"><i/><i/><i/><i/></div></div>}
    {screen === 'menu' && <main className="menu-page"><div className="menu-content"><p className="eyebrow">A story of the moments that stay</p><h1>BELLBOUND</h1><p className="tagline">One day. Two hearts. A lifetime of memories.</p><nav aria-label="Main menu"><button onClick={() => { setProfile(save?.profile ?? defaultProfile); setScreen('setup'); }}>New Story</button><button disabled={!save} onClick={() => save && setScreen('intro')}>Continue</button><button onClick={() => setScreen('chapters')}>Chapter Selection</button><button onClick={() => openSettings('menu')}>Settings</button><button onClick={() => setScreen('credits')}>Credits</button></nav><button className="menu-audio-control" disabled={!availableAudio.has('menu')} onClick={() => { if (menuMusicPlaying) audio.current?.stop('menu'); else audio.current?.play('menu'); setMenuMusicPlaying(!menuMusicPlaying); }}>{!availableAudio.has('menu') ? 'Music unavailable' : menuMusicPlaying ? 'Pause music' : 'Play music'}</button><p className="menu-note">{save ? `Welcome back, ${save.profile.player}.` : 'Your story is waiting.'}</p></div><span className="version">v0.1.0 - Chapter 01</span></main>}
    {screen === 'setup' && <main className="panel-page"><section className="story-panel"><button className="back" onClick={menu}>← Back</button><p className="eyebrow">Before the first bell</p><h2>Make this story yours.</h2><p className="supporting">Choose the names you want to carry through Bellbound.</p><div className="field-grid">{([['player', 'Your name'], ['crush', "Your crush’s name"], ['otherGirl', 'The other girl’s name'], ...(advanced ? [['bestFriend', "Best friend’s name"], ['crushLoveInterest', "Crush’s love interest"]] : [])] as [keyof Profile, string][]).map(([id, label]) => <label key={id}>{label}<input value={profile[id]} maxLength={40} autoComplete="off" onChange={event => { setProfile({ ...profile, [id]: event.target.value }); setErrors({ ...errors, [id]: undefined }); }} aria-invalid={!!errors[id]} />{errors[id] && <small className="error">{errors[id]}</small>}</label>)}</div><button className="text-button" onClick={() => setAdvanced(!advanced)}>{advanced ? 'Hide' : 'Show'} advanced customization</button><div className="actions"><button className="secondary" onClick={() => { setProfile(defaultProfile); setErrors({}); }}>Reset defaults</button><button className="primary" onClick={startNew}>Begin Story →</button></div>{notice && <p role="status">{notice}</p>}</section></main>}
    {screen === 'intro' && <main className="panel-page"><section className="story-panel intro"><p className="eyebrow">Chapter 01</p><h2>An Ordinary Morning</h2><p className="supporting">The alarm is ringing. Morning is waiting. Your story begins at home and continues through an ordinary day at school.</p><div className="actions"><button className="secondary" onClick={menu}>Main Menu</button><button className="primary" onClick={() => setScreen('game')}>Enter Chapter 01 →</button></div></section></main>}
    {screen === 'chapters' && <main className="panel-page"><section className="story-panel wide"><button className="back" onClick={menu}>← Back</button><p className="eyebrow">The story ahead</p><h2>Chapters</h2><p className="supporting">Chapter 01 is playable. Later chapters are coming soon.</p><ol className="chapter-list">{chapters.map((title, index) => <li key={title}><span>{index === 0 ? <button className="chapter-entry" onClick={() => { if (save) setScreen('intro'); else { setProfile(defaultProfile); setScreen('setup'); } }}>{String(index + 1).padStart(2, '0')} - {title}</button> : String(index + 1).padStart(2, '0') + ' - ' + title}</span><span>{isChapterAvailable(index + 1) ? 'Available' : 'Coming soon'}</span></li>)}</ol></section></main>}
    {screen === 'settings' && <main className="panel-page"><section className="story-panel wide"><button className="back" onClick={() => setScreen(settingsFrom)}>← Back</button><p className="eyebrow">Your experience</p><h2>Settings</h2><div className="settings-grid">{([['masterVolume', 'Master volume'], ['musicVolume', 'Music volume'], ['effectsVolume', 'Sound effects volume']] as const).map(([key, label]) => <label key={key}>{label} <span className="pending">Audio clips unavailable</span><input type="range" min="0" max="100" value={settings[key]} onChange={event => changeSettings({ ...settings, [key]: Number(event.target.value) })} />{settings[key]}%</label>)}<label>Mouse sensitivity<input type="range" min="0.000025" max="0.0008" step="0.000025" value={settings.mouseSensitivity} onChange={event => changeSettings({ ...settings, mouseSensitivity: Number(event.target.value) })} />{settings.mouseSensitivity.toFixed(6)}</label><label>Walking speed<input type="range" min="0.1" max="0.6" step="0.05" value={settings.walkSpeed} onChange={event => changeSettings({ ...settings, walkSpeed: Number(event.target.value) })} />{settings.walkSpeed.toFixed(2)}</label><label>Field of view<input type="range" min="60" max="100" value={settings.fov} onChange={event => changeSettings({ ...settings, fov: Number(event.target.value) })} />{settings.fov}°</label><label>Graphics quality <span className="pending">Preset reserved for future scenes</span><select value={settings.graphicsQuality} onChange={event => changeSettings({ ...settings, graphicsQuality: event.target.value as Settings['graphicsQuality'] })}><option value="low">Low</option><option value="high">High</option></select></label><label className="check"><input type="checkbox" checked={settings.subtitles} onChange={event => changeSettings({ ...settings, subtitles: event.target.checked })} /> Subtitles</label><label className="check"><input type="checkbox" checked={settings.reducedMotion} onChange={event => changeSettings({ ...settings, reducedMotion: event.target.checked })} /> Reduced motion</label><button className="secondary" onClick={() => { if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.(); else void document.exitFullscreen?.(); }}>Toggle fullscreen</button></div>{save && <button className="danger" onClick={clearProgress}>Clear story progress</button>}{notice && <p role="status">{notice}</p>}</section></main>}
    {screen === 'credits' && <main className="panel-page"><section className="story-panel"><button className="back" onClick={menu}>← Back</button><p className="eyebrow">The people behind the story</p><h2>Credits</h2><p className="supporting">Bellbound is in development. Chapter 01 uses procedural low-poly environments and characters. The character preview uses a Quaternius model supplied by the project owner (CC0).</p><button className="secondary" onClick={() => setScreen('character-preview')}>Preview animated character</button><button className="secondary" onClick={() => setScreen('sandbox')}>Open engine test scene</button></section></main>}
    {screen === 'character-preview' && <CharacterPreview onBack={() => setScreen('credits')} />}
    {screen === 'game' && save && <Chapter01Game save={save} settings={settings} audio={audio.current} onMenu={menu} onSettings={() => openSettings('game')} onPlaytime={updatePlaytime} onProgress={updateChapterProgress} onRestart={restartChapter01} />}
    {screen === 'sandbox' && <Game settings={settings} onMenu={menu} onSettings={() => openSettings('sandbox')} onPlaytime={updatePlaytime} />}
  </div>;
}
