import { useEffect, useRef, useState } from 'react';


export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('Loading scene…');
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import('./game/scene').then(({ startScene }) => {
      if (!cancelled) dispose = startScene(element, setStatus);
    }).catch((error: unknown) => {
      if (!cancelled) setStatus(`Unable to start the scene: ${error instanceof Error ? error.message : 'unknown error'}`);
    });
    return () => { cancelled = true; dispose?.(); };
  }, []);
  return <main><canvas ref={canvas} aria-label="Bellbound engine test scene" /><div className="overlay"><strong>Bellbound</strong><p role="status">{status}</p></div></main>;
}
