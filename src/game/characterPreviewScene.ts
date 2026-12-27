import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { SceneLoader } from '@babylonjs/core/Loading/sceneLoader';
import type { AnimationGroup } from '@babylonjs/core/Animations/animationGroup';

export type CharacterPreviewHandle = { play: (clip: string) => void; dispose: () => void };

export function startCharacterPreview(
  canvas: HTMLCanvasElement,
  file: File | null,
  onStatus: (message: string) => void,
  onReady: (clips: string[], initial: string | undefined) => void,
): CharacterPreviewHandle {
  const engine = new Engine(canvas, true);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.73, 0.82, 0.88, 1);
  scene.ambientColor = new Color3(0.55, 0.55, 0.55);
  const camera = new ArcRotateCamera('preview-camera', Math.PI / 2, Math.PI / 2.25, 4.3, new Vector3(0, 1, 0), scene);
  camera.lowerRadiusLimit = 2.3;
  camera.upperRadiusLimit = 8;
  camera.attachControl(canvas, true);
  scene.activeCamera = camera;
  const ambient = new HemisphericLight('preview-ambient', new Vector3(0, 1, 0), scene);
  ambient.intensity = 1.15;
  const keyLight = new DirectionalLight('preview-key', new Vector3(-0.5, -1, 0.7), scene);
  keyLight.intensity = 0.55;
  const floor = CreateGround('preview-floor', { width: 8, height: 8 }, scene);
  const floorMaterial = new StandardMaterial('preview-floor-material', scene);
  floorMaterial.diffuseColor = new Color3(0.76, 0.72, 0.65);
  floor.material = floorMaterial;
  let disposed = false;
  let groups: AnimationGroup[] = [];
  let active: AnimationGroup | undefined;
  const resize = () => engine.resize();
  window.addEventListener('resize', resize);
  engine.runRenderLoop(() => {
    if (disposed) return;
    try { scene.render(); }
    catch (error) { onStatus('Render error: ' + (error instanceof Error ? error.message : String(error))); engine.stopRenderLoop(); }
  });
  onStatus(`Loading ${file?.name ?? 'Male_Shirt.glb'}...`);
  void (async () => {
    await import('@babylonjs/loaders/glTF');
    if (disposed) return;
    const result = file
      ? await SceneLoader.ImportMeshAsync('', '', file, scene, undefined, '.glb')
      : await SceneLoader.ImportMeshAsync('', '/assets/chapter-01/models/', 'Male_Shirt.glb', scene);
    if (disposed) return;
    groups = result.animationGroups;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const mesh of result.meshes) {
      if (mesh.getTotalVertices() === 0) continue;
      mesh.computeWorldMatrix(true);
      const bounds = mesh.getBoundingInfo().boundingBox;
      minY = Math.min(minY, bounds.minimumWorld.y);
      maxY = Math.max(maxY, bounds.maximumWorld.y);
    }
    if (Number.isFinite(minY) && maxY > minY) {
      const scale = 1.8 / (maxY - minY);
      const root = result.meshes[0];
      root.scaling.scaleInPlace(scale);
      root.position.y -= minY * scale;
    }
    for (const group of groups) group.stop();
    active = groups.find(group => group.name === 'Man_Idle') ?? groups[0];
    active?.start(true);
    onReady(groups.map(group => group.name), active?.name);
    onStatus(groups.length ? 'Model ready. Drag to rotate, scroll to zoom, or choose an animation.' : 'Model ready. This GLB has no animation clips.');
  })().catch(error => { if (!disposed) onStatus('Model failed: ' + (error instanceof Error ? error.message : String(error))); });
  return {
    play: clip => {
      const next = groups.find(group => group.name === clip);
      if (!next || disposed) return;
      active?.stop();
      active = next;
      next.start(true);
      onStatus(clip.replace('Man_', '') + ' animation playing.');
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      window.removeEventListener('resize', resize);
      engine.stopRenderLoop();
      camera.detachControl();
      scene.dispose();
      engine.dispose();
    },
  };
}

