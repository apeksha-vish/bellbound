import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import '@babylonjs/core/Culling/ray';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import '@babylonjs/core/Collisions/collisionCoordinator';
import type { Settings } from '../../../app/data';
import type { Chapter01Progress } from './progress';
import type { Chapter01Action } from './progress';

type Target = { id: Chapter01Action | 'parent'; label: string; mesh: Mesh; available: (progress: Chapter01Progress) => boolean };
export type Chapter01Scene = { dispose: () => void; sync: (progress: Chapter01Progress) => void; setMovementLocked: (locked: boolean) => void };

export function startChapter01Scene(canvas: HTMLCanvasElement, settings: Settings, progress: Chapter01Progress, onPrompt: (value: string) => void, onInteract: (id: Chapter01Action | 'parent') => void, onError: (value: string) => void): Chapter01Scene {
  const engine = new Engine(canvas, true);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.76, 0.83, 0.88, 1);
  scene.ambientColor = new Color3(0.64, 0.59, 0.49);
  scene.gravity = new Vector3(0, -0.18, 0);
  scene.collisionsEnabled = true;
  const camera = new FreeCamera('chapter01-player', new Vector3(0, 1.8, -3), scene);
  camera.setTarget(new Vector3(0, 1.5, 1));
  camera.fov = settings.fov * Math.PI / 180;
  camera.speed = settings.walkSpeed;
  camera.minZ = 0.05;
  camera.maxZ = 70;
  camera.checkCollisions = true;
  camera.applyGravity = true;
  camera.ellipsoid = new Vector3(0.38, 0.85, 0.38);
  camera.ellipsoidOffset = new Vector3(0, -0.85, 0);
  camera.keysUp = [87]; camera.keysDown = [83]; camera.keysLeft = [65]; camera.keysRight = [68];
  camera.attachControl(canvas, true);
  const mouse = camera.inputs.attached.mouse as { angularSensibility?: number } | undefined;
  if (mouse) mouse.angularSensibility = 1 / settings.mouseSensitivity;
  scene.activeCamera = camera;
  const ambient = new HemisphericLight('morning-ambient', new Vector3(0, 1, 0), scene);
  ambient.intensity = 1.05;
  const sunlight = new DirectionalLight('morning-sun', new Vector3(-0.7, -1, 0.4), scene);
  sunlight.intensity = 0.65;
  let current = progress;
  let environment = progress.environment;
  let targets: Target[] = [];
  let roomMeshes: Mesh[] = [];
  let roomMaterials: StandardMaterial[] = [];
  let lastPrompt = '';
  const mat = (name: string, color: Color3) => {
    const value = new StandardMaterial(name, scene);
    value.diffuseColor = color;
    value.ambientColor = color.scale(0.3);
    roomMaterials.push(value);
    return value;
  };
  const box = (name: string, size: { width: number; height: number; depth: number }, xyz: [number, number, number], material: StandardMaterial, collide = false): Mesh => {
    const mesh = CreateBox(name, size, scene);
    mesh.position = new Vector3(...xyz);
    mesh.material = material;
    mesh.checkCollisions = collide;
    roomMeshes.push(mesh);
    return mesh;
  };
  const sphere = (name: string, diameter: number, xyz: [number, number, number], material: StandardMaterial): Mesh => {
    const mesh = CreateSphere(name, { diameter, segments: 8 }, scene);
    mesh.position = new Vector3(...xyz);
    mesh.material = material;
    roomMeshes.push(mesh);
    return mesh;
  };
  const target = (id: Target['id'], label: string, mesh: Mesh, available: Target['available']) => targets.push({ id, label, mesh, available });
  const shell = (wall: StandardMaterial, floorMat: StandardMaterial) => {
    const floor = CreateGround('floor', { width: 8, height: 8 }, scene);
    floor.checkCollisions = true; floor.material = floorMat; roomMeshes.push(floor);
    box('north-wall', { width: 8, height: 3.5, depth: 0.25 }, [0, 1.75, 4], wall, true);
    box('south-wall', { width: 8, height: 3.5, depth: 0.25 }, [0, 1.75, -4], wall, true);
    box('east-wall', { width: 0.25, height: 3.5, depth: 8 }, [4, 1.75, 0], wall, true);
    box('west-wall', { width: 0.25, height: 3.5, depth: 8 }, [-4, 1.75, 0], wall, true);
  };
  const buildBedroom = () => {
    const wall = mat('cream-plaster', new Color3(0.88, 0.78, 0.62));
    const wood = mat('warm-wood', new Color3(0.44, 0.26, 0.17));
    const linen = mat('soft-blue-linen', new Color3(0.45, 0.61, 0.7));
    const amber = mat('morning-amber', new Color3(0.92, 0.55, 0.18));
    const book = mat('book-cover', new Color3(0.54, 0.22, 0.24));
    const glass = mat('window-sky', new Color3(0.72, 0.84, 0.86));
    shell(wall, mat('bedroom-floor', new Color3(0.58, 0.45, 0.32)));
    box('bed-base', { width: 2, height: 0.35, depth: 3 }, [-2.55, 0.35, -1], wood, true);
    box('mattress', { width: 1.9, height: 0.25, depth: 2.8 }, [-2.55, 0.65, -1], linen);
    box('pillow', { width: 1.2, height: 0.16, depth: 0.5 }, [-2.55, 0.86, -2], wall);
    box('study-desk', { width: 1.8, height: 0.14, depth: 0.8 }, [2.4, 0.9, -1], wood, true);
    box('desk-leg-left', { width: 0.1, height: 0.9, depth: 0.1 }, [1.7, 0.45, -1], wood);
    box('desk-leg-right', { width: 0.1, height: 0.9, depth: 0.1 }, [3.1, 0.45, -1], wood);
    box('chair', { width: 0.75, height: 0.45, depth: 0.7 }, [2.3, 0.45, -2], wood, true);
    box('chair-back', { width: 0.75, height: 0.9, depth: 0.12 }, [2.3, 0.9, -2.3], wood);
    box('wardrobe', { width: 1.25, height: 2.45, depth: 0.7 }, [3.15, 1.22, 2], wood, true);
    box('window-frame', { width: 1.9, height: 1.45, depth: 0.1 }, [-1.2, 2.05, 3.85], wood);
    box('window-pane', { width: 1.68, height: 1.22, depth: 0.12 }, [-1.2, 2.05, 3.78], glass);
    box('book-one', { width: 0.45, height: 0.09, depth: 0.6 }, [2.5, 1.03, -1], book);
    box('book-two', { width: 0.38, height: 0.08, depth: 0.55 }, [2.5, 1.12, -1], linen);
    const clock = box('alarm-clock', { width: 0.42, height: 0.38, depth: 0.2 }, [-1.1, 0.93, -2.3], amber);
    target('alarm', 'Turn off alarm', clock, p => p.mission === 'M01');
    const bag = box('schoolbag', { width: 0.58, height: 0.65, depth: 0.3 }, [1.15, 0.45, 0], book);
    target('bag', 'Pick up schoolbag', bag, p => p.mission === 'M02' && !p.bagCollected);
    const uniform = box('school-uniform', { width: 0.62, height: 0.85, depth: 0.1 }, [3.13, 1.5, 1.6], linen);
    target('uniform', 'Get ready for school', uniform, p => p.mission === 'M02' && !p.uniformReady);
    const door = box('bedroom-door', { width: 1.05, height: 2.35, depth: 0.15 }, [0.8, 1.17, 3.8], wood);
    target('door', 'Leave bedroom', door, p => p.mission === 'M02' && p.bagCollected && p.uniformReady);
  };
  const buildHome = () => {
    const wall = mat('home-wall', new Color3(0.87, 0.77, 0.61));
    const wood = mat('home-wood', new Color3(0.45, 0.26, 0.16));
    const cloth = mat('parent-clothes', new Color3(0.48, 0.59, 0.51));
    const skin = mat('warm-skin', new Color3(0.65, 0.42, 0.28));
    shell(wall, mat('home-floor', new Color3(0.65, 0.49, 0.35)));
    box('dining-table', { width: 2.2, height: 0.17, depth: 1.1 }, [-2, 0.85, 0.4], wood, true);
    box('cupboard', { width: 1.2, height: 2.2, depth: 0.6 }, [3, 1.1, 1.6], wood, true);
    box('home-door', { width: 1.1, height: 2.3, depth: 0.15 }, [1, 1.15, 3.8], wood);
    const body = box('parent-body', { width: 0.82, height: 1.15, depth: 0.45 }, [0.4, 0.95, 0.5], cloth);
    sphere('parent-head', 0.62, [0.4, 1.82, 0.5], skin);
    target('parent', 'Talk to parent', body, p => p.mission === 'M03');
  };
  const build = () => {
    targets = [];
    for (const mesh of roomMeshes) mesh.dispose();
    for (const material of roomMaterials) material.dispose();
    roomMeshes = []; roomMaterials = [];
    if (environment === 'bedroom') buildBedroom(); else buildHome();
    camera.position.copyFromFloats(0, 1.8, -3);
    camera.setTarget(new Vector3(0, 1.5, 1));
    onPrompt(''); lastPrompt = '';
  };
  build();
  const nearest = (): Target | undefined => {
    const forward = camera.getForwardRay().direction;
    let found: Target | undefined;
    let distance = 3.2;
    for (const candidate of targets) {
      if (!candidate.available(current)) continue;
      const towards = candidate.mesh.getAbsolutePosition().subtract(camera.position);
      const length = towards.length();
      if (length < distance && Vector3.Dot(forward, towards.normalize()) > 0.45) { distance = length; found = candidate; }
    }
    return found;
  };
  const keydown = (event: KeyboardEvent) => { if (event.code === 'KeyE' && !event.repeat) { const picked = nearest(); if (picked) onInteract(picked.id); } };
  const lock = () => { if (document.pointerLockElement !== canvas) void canvas.requestPointerLock().catch(() => {}); };
  const resize = () => engine.resize();
  canvas.addEventListener('click', lock);
  window.addEventListener('keydown', keydown);
  window.addEventListener('resize', resize);
  engine.runRenderLoop(() => {
    try {
      scene.render();
      const prompt = nearest()?.label ?? '';
      if (prompt !== lastPrompt) { lastPrompt = prompt; onPrompt(prompt); }
    } catch (error) { onError(error instanceof Error ? error.message : String(error)); engine.stopRenderLoop(); }
  });
  return {
    sync: next => { current = next; if (environment !== next.environment) { environment = next.environment; build(); } },
    setMovementLocked: locked => { if (locked) camera.detachControl(); else camera.attachControl(canvas, true); },
    dispose: () => { canvas.removeEventListener('click', lock); window.removeEventListener('keydown', keydown); window.removeEventListener('resize', resize); if (document.pointerLockElement === canvas) document.exitPointerLock(); engine.stopRenderLoop(); scene.dispose(); engine.dispose(); },
  };
}
