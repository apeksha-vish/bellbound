import { useEffect, useRef, useState } from 'react';
import { Engine, Scene, FreeCamera, Vector3, HemisphericLight, MeshBuilder } from '@babylonjs/core';

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('Loading scene…');
  useEffect(() => {
    if (!canvas.current) return;
    let engine: Engine | undefined;
    let scene: Scene | undefined;
    const resize = () => engine?.resize();
    try {
      engine = new Engine(canvas.current, true);
      scene = new Scene(engine);
      scene.collisionsEnabled = true;
      scene.gravity = new Vector3(0, -0.15, 0);
      const camera = new FreeCamera('player', new Vector3(0, 2, -6), scene);
      camera.setTarget(new Vector3(0, 2, 0));
      camera.attachControl(canvas.current, true);
      camera.keysUp = [87]; camera.keysDown = [83]; camera.keysLeft = [65]; camera.keysRight = [68];
      camera.applyGravity = true; camera.checkCollisions = true; camera.ellipsoid = new Vector3(0.5, 1, 0.5);
      new HemisphericLight('light', new Vector3(0, 1, 0), scene);
      const floor = MeshBuilder.CreateGround('floor', { width: 20, height: 20 }, scene);
      floor.checkCollisions = true;
      const box = MeshBuilder.CreateBox('box', { size: 2 }, scene);
      box.position = new Vector3(0, 1, 2); box.checkCollisions = true;
      const activeScene = scene;
      engine.runRenderLoop(() => activeScene.render());
      window.addEventListener('resize', resize);
      setStatus('Click and drag to look · WASD to move');
    } catch (error) {
      setStatus(`Unable to start the scene: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
    return () => { window.removeEventListener('resize', resize); scene?.dispose(); engine?.dispose(); };
  }, []);
  return <main><canvas ref={canvas} aria-label="Bellbound engine test scene" /><div className="overlay"><strong>Bellbound</strong><p role="status">{status}</p></div></main>;
}
