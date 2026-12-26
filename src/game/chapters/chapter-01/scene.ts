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

type InteractionId = Chapter01Action | 'parent' | 'crush' | 'other' | 'friend-final';
type Target = { id: InteractionId; label: string; mesh: Mesh; available: (progress: Chapter01Progress) => boolean };
export type Chapter01Scene = { dispose: () => void; sync: (progress: Chapter01Progress) => void; setMovementLocked: (locked: boolean) => void };

export function startChapter01Scene(canvas: HTMLCanvasElement, settings: Settings, progress: Chapter01Progress, onPrompt: (value: string) => void, onInteract: (id: InteractionId) => void, onError: (value: string) => void): Chapter01Scene {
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
  let controlsLocked = false;
  const debug = import.meta.env.DEV || new URLSearchParams(window.location.search).has('debug');
  let lastDiagnostics = 0;
  let actors: { pieces: Mesh[]; bases: Vector3[]; phase: number; walk: boolean }[] = [];
  let fans: Mesh[] = [];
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
    box('cupboard', { width: 1.2, height: 2.2, depth: 0.6 }, [-3.1, 1.1, 2], wood, true);
    const exit = box('home-door', { width: 1.1, height: 2.3, depth: 0.15 }, [1, 1.15, 3.8], wood);
    target('leave-home', 'Leave for school', exit, p => p.mission === 'M04');
    const body = box('parent-body', { width: 0.82, height: 1.15, depth: 0.45 }, [0.4, 0.95, 0.5], cloth);
    sphere('parent-head', 0.62, [0.4, 1.82, 0.5], skin);
    target('parent', 'Talk to parent', body, p => p.mission === 'M03');
  };
  const buildSchool = () => {
    const clay = mat('school-clay', new Color3(0.69, 0.52, 0.38));
    const cream = mat('school-cream', new Color3(0.88, 0.79, 0.61));
    const red = mat('school-red', new Color3(0.66, 0.27, 0.2));
    const blue = mat('school-blue', new Color3(0.23, 0.42, 0.62));
    const green = mat('school-green', new Color3(0.32, 0.55, 0.4));
    const gold = mat('school-gold', new Color3(0.89, 0.66, 0.27));
    const dark = mat('school-dark', new Color3(0.2, 0.25, 0.23));
    const wood = mat('school-wood', new Color3(0.48, 0.32, 0.2));
    const glass = mat('school-glass', new Color3(0.6, 0.78, 0.82));
    const skinA = mat('skin-a', new Color3(0.67, 0.43, 0.28));
    const skinB = mat('skin-b', new Color3(0.47, 0.28, 0.18));
    const skinC = mat('skin-c', new Color3(0.77, 0.54, 0.37));
    const floor = CreateGround('school-ground', { width: 24, height: 27 }, scene);
    floor.material = clay; floor.checkCollisions = true; roomMeshes.push(floor);
    box('courtyard-paving', { width: 14, height: 0.04, depth: 9 }, [0, 0.02, -6.5], cream);
    for (const z of [-11, -9.5, -8, -6.5, -5, -3.5]) box('courtyard-path-tile', { width: 3.6, height: 0.04, depth: 1.15 }, [0, 0.06, z], clay);
    for (const x of [-8, 8]) { box('courtyard-bench', { width: 2.5, height: 0.18, depth: 0.65 }, [x, 0.55, -9], wood, true); box('bench-back', { width: 2.5, height: 0.75, depth: 0.15 }, [x, 0.98, -9.3], blue); }
    box('school-entrance-left', { width: 8, height: 3.4, depth: 0.3 }, [-8, 1.7, -13.25], red, true);
    box('school-entrance-right', { width: 8, height: 3.4, depth: 0.3 }, [8, 1.7, -13.25], red, true);
    box('entrance-lintel', { width: 8, height: 0.6, depth: 0.45 }, [0, 3.1, -13.25], gold);
    box('entrance-gate', { width: 7.6, height: 1.9, depth: 0.12 }, [0, 0.95, -13.25], dark, true);
    for (const x of [-3, -2, -1, 0, 1, 2, 3]) box('gate-trim', { width: 0.09, height: 1.9, depth: 0.13 }, [x, 0.95, -13.32], gold);
    box('school-back-wall', { width: 24, height: 3.5, depth: 0.3 }, [0, 1.75, 13.25], cream, true);
    box('school-east-wall', { width: 0.3, height: 3.5, depth: 27 }, [12, 1.75, 0], cream, true);
    box('school-west-wall', { width: 0.3, height: 3.5, depth: 27 }, [-12, 1.75, 0], cream, true);
    box('courtyard-planter-left', { width: 2.3, height: 0.45, depth: 1.5 }, [-8.7, 0.23, -5], red, true);
    box('courtyard-planter-right', { width: 2.3, height: 0.45, depth: 1.5 }, [8.7, 0.23, -5], red, true);
    sphere('planter-leaves-left', 1.25, [-8.7, 1.05, -5], green);
    sphere('planter-leaves-right', 1.25, [8.7, 1.05, -5], green);
    for (const x of [-9, -3, 3, 9]) {
      box('corridor-column', { width: 0.35, height: 3.2, depth: 0.35 }, [x, 1.6, 0.3], cream, true);
      box('corridor-banner', { width: 0.55, height: 1.15, depth: 0.06 }, [x, 2.35, 0.05], x < 0 ? red : blue);
    }
    box('corridor-canopy', { width: 23, height: 0.2, depth: 2.5 }, [0, 3.35, 0.5], red);
    box('classroom-floor', { width: 11, height: 0.05, depth: 10 }, [5.5, 0.03, 6], cream);
    box('classroom-back', { width: 11, height: 3.3, depth: 0.2 }, [5.5, 1.65, 11], cream, true);
    box('classroom-side', { width: 0.2, height: 3.3, depth: 10 }, [11, 1.65, 6], cream, true);
    box('blackboard', { width: 4.2, height: 1.4, depth: 0.1 }, [5.7, 1.95, 10.85], dark);
    box('chalk-tray', { width: 4.4, height: 0.08, depth: 0.22 }, [5.7, 1.2, 10.7], wood);
    for (const x of [2, 4.5, 7]) for (const z of [4, 6.5]) {
      box('student-desk', { width: 1.2, height: 0.1, depth: 0.75 }, [x, 0.8, z], wood, true);
      box('student-chair', { width: 0.65, height: 0.45, depth: 0.65 }, [x, 0.25, z - 0.75], blue, true);
      box('desk-notebook', { width: 0.42, height: 0.04, depth: 0.45 }, [x, 0.88, z], cream);
    }
    const desk = box('player-desk-marker', { width: 0.38, height: 0.08, depth: 0.32 }, [2, 0.92, 4], gold);
    target('desk', 'Sit at your desk', desk, p => p.mission === 'M07' && p.teacherSpoken && !p.seated && p.quizAnswers.length === 0);
    target('stand', 'Stand up after class', desk, p => p.mission === 'M07' && p.quizAnswers.length === 3);
    for (const x of [1.2, 9.6]) {
      box('classroom-window-frame', { width: 1.35, height: 1.2, depth: 0.1 }, [x, 2.25, 10.73], wood);
      box('classroom-window-pane', { width: 1.15, height: 1.0, depth: 0.11 }, [x, 2.25, 10.67], glass);
    }
    for (const x of [3.2, 7.6]) {
      box('ceiling-fan-stem', { width: 0.08, height: 0.5, depth: 0.08 }, [x, 3.05, 6.5], dark);
      sphere('ceiling-fan-hub', 0.2, [x, 2.8, 6.5], dark);
      fans.push(box('ceiling-fan-blade', { width: 1.8, height: 0.04, depth: 0.18 }, [x, 2.8, 6.5], wood));
    }
    box('canteen-floor', { width: 9.5, height: 0.05, depth: 9 }, [-6.7, 0.03, 6.3], gold);
    box('canteen-back', { width: 9.5, height: 3.2, depth: 0.2 }, [-6.7, 1.6, 11], cream, true);
    box('canteen-counter', { width: 5, height: 1.05, depth: 0.7 }, [-7.2, 0.53, 5], wood, true);
    box('canteen-awning', { width: 5.2, height: 0.2, depth: 1.2 }, [-7.2, 2.65, 5], red);
    for (const x of [-9, -7.6, -6.2, -4.8]) sphere('canteen-bowl', 0.34, [x, 1.15, 5], gold);
    const canteen = box('canteen-tray', { width: 0.58, height: 0.06, depth: 0.38 }, [-7.2, 1.13, 4.55], blue);
    target('canteen', 'Get lunch at the canteen', canteen, p => p.mission === 'M09' && !p.canteenVisited);
    const board = box('noticeboard', { width: 1.65, height: 1.45, depth: 0.12 }, [-2, 1.7, 0.2], wood);
    box('notice-yellow', { width: 0.5, height: 0.65, depth: 0.02 }, [-2.38, 1.85, 0.12], gold);
    box('notice-blue', { width: 0.55, height: 0.62, depth: 0.02 }, [-1.68, 1.62, 0.12], glass);
    target('noticeboard', 'Read the school noticeboard', board, p => p.mission === 'M09' && !p.optionalTalks.includes('noticeboard'));
    const actor = (name: string, x: number, z: number, shirt: StandardMaterial, skin: StandardMaterial, hair: StandardMaterial, hairstyle: 'short' | 'long' | 'side', walk = false) => {
      const pieces: Mesh[] = [];
      pieces.push(box(name + '-body', { width: 0.62, height: 0.86, depth: 0.37 }, [x, 1.16, z], shirt, true));
      pieces.push(sphere(name + '-head', 0.48, [x, 1.87, z], skin));
      pieces.push(box(name + '-hair', { width: 0.49, height: hairstyle === 'long' ? 0.43 : 0.22, depth: 0.5 }, [x, hairstyle === 'long' ? 1.92 : 2.12, z + 0.02], hair));
      if (hairstyle === 'side') pieces.push(box(name + '-side-hair', { width: 0.18, height: 0.38, depth: 0.42 }, [x - 0.27, 1.88, z], hair));
      if (hairstyle === 'long') pieces.push(box(name + '-long-hair', { width: 0.52, height: 0.65, depth: 0.19 }, [x, 1.68, z + 0.23], hair));
      for (const dx of [-0.42, 0.42]) pieces.push(box(name + '-arm', { width: 0.17, height: 0.72, depth: 0.19 }, [x + dx, 1.16, z], skin));
      for (const dx of [-0.18, 0.18]) pieces.push(box(name + '-leg', { width: 0.19, height: 0.7, depth: 0.23 }, [x + dx, 0.37, z], dark));
      for (const dx of [-0.12, 0.12]) pieces.push(sphere(name + '-eye', 0.055, [x + dx, 1.91, z - 0.22], dark));
      const phase = actors.length * 1.7;
      actors.push({ pieces, bases: pieces.map(piece => piece.position.clone()), phase, walk });
      return pieces[0];
    };
    const friend = actor('best-friend', 0, -4.6, blue, skinB, dark, 'short');
    target('friend-intro', 'Talk to your best friend', friend, p => p.mission === 'M05');
    target('optional-friend', 'Chat with your friend', friend, p => p.mission === 'M09' && !p.canteenVisited && !p.optionalTalks.includes('friend'));
    target('friend-lunch', 'Meet your friend', friend, p => p.mission === 'M09' && p.canteenVisited);
    target('friend-final', 'Tell your friend your decision', friend, p => p.mission === 'M10');
    const crush = actor('crush', 5, 0.9, green, skinC, wood, 'long');
    target('crush', 'Talk to your crush', crush, p => p.mission === 'M06');
    target('optional-crush', 'Talk to your crush', crush, p => p.mission === 'M09' && !p.optionalTalks.includes('crush'));
    const teacher = actor('teacher', 5.5, 8.6, red, skinA, dark, 'side');
    target('teacher', 'Speak to the teacher', teacher, p => p.mission === 'M07' && !p.teacherSpoken);
    const other = actor('other-girl', -4.2, 1.8, gold, skinB, dark, 'side');
    target('other', 'Talk outside class', other, p => p.mission === 'M08');
    target('optional-other', 'Chat after class', other, p => p.mission === 'M09' && !p.optionalTalks.includes('other'));
    actor('love-interest', 7.6, -1.2, cream, skinA, wood, 'short', true);
    actor('student-one', -7.4, -7.2, blue, skinC, dark, 'long', true);
    actor('student-two', 8.2, -6.7, green, skinA, wood, 'short', true);
    actor('canteen-worker', -8, 6.2, red, skinB, dark, 'side');
  };
  const build = () => {
    targets = []; actors = []; fans = [];
    for (const mesh of roomMeshes) mesh.dispose();
    for (const material of roomMaterials) material.dispose();
    roomMeshes = []; roomMaterials = [];
    if (environment === 'bedroom') buildBedroom(); else if (environment === 'home') buildHome(); else buildSchool();
    const spawn: [number, number, number, number] = environment !== 'school' ? [0, -3, 0, 1] :
      current.mission === 'M06' ? [5, -2.3, 5, 1] :
      current.mission === 'M07' ? (current.teacherSpoken ? [2, 2, 2, 4] : [8, 5.5, 5.5, 8.6]) :
      current.mission === 'M08' ? [-4.2, -1.4, -4.2, 2] :
      current.mission === 'M09' ? (current.canteenVisited ? [0, -7.5, 0, -4.6] : [-7.2, 2, -7.2, 5]) :
      current.mission === 'M10' || current.mission === 'COMPLETE' ? [0, -7.5, 0, -4.6] :
      [0, -9.5, 0, -4];
    camera.position.copyFromFloats(spawn[0], 1.8, spawn[1]);
    camera.setTarget(new Vector3(spawn[2], 1.5, spawn[3]));
    onPrompt(''); lastPrompt = '';
  };
  build();
  const nearest = (): Target | undefined => {
    const forward = camera.getForwardRay().direction;
    let found: Target | undefined;
    let distance = 3.6;
    for (const candidate of targets) {
      if (!candidate.available(current)) continue;
      const towards = candidate.mesh.getAbsolutePosition().subtract(camera.position);
      const length = towards.length();
      if (length < distance && (Math.hypot(towards.x, towards.z) < 2.2 || Vector3.Dot(forward, towards.normalize()) > 0.3)) { distance = length; found = candidate; }
    }
    return found;
  };
  const keydown = (event: KeyboardEvent) => {
    if (event.code !== 'KeyE' || event.repeat) return;
    const picked = nearest();
    if (!picked) return;
    if (['parent', 'friend-intro', 'crush', 'teacher', 'other', 'friend-lunch', 'friend-final', 'optional-friend', 'optional-crush', 'optional-other'].includes(picked.id)) {
      const center = picked.mesh.getAbsolutePosition();
      const away = new Vector3(camera.position.x - center.x, 0, camera.position.z - center.z);
      if (away.length() > 0.01 && away.length() < 1.7) {
        away.normalize();
        camera.position.x = center.x + away.x * 1.7;
        camera.position.z = center.z + away.z * 1.7;
      }
      camera.setTarget(new Vector3(center.x, 1.7, center.z));
    }
    onInteract(picked.id);
  };
  const lock = () => { if (document.pointerLockElement !== canvas) void canvas.requestPointerLock().catch(() => {}); };
  const resize = () => engine.resize();
  canvas.addEventListener('click', lock);
  window.addEventListener('keydown', keydown);
  window.addEventListener('resize', resize);
  engine.runRenderLoop(() => {
    try {
      const time = performance.now() * 0.001;
      for (const actor of actors) actor.pieces.forEach((piece, i) => { piece.position.y = actor.bases[i].y + Math.sin(time * 1.8 + actor.phase) * 0.025; if (actor.walk) piece.position.x = actor.bases[i].x + Math.sin(time * 0.65 + actor.phase) * 0.32; });
      for (const fan of fans) fan.rotation.y = time * 2;
      scene.render();
      if (debug && time - lastDiagnostics > 0.25) {
        lastDiagnostics = time;
        canvas.dataset.camera = [camera.position.x, camera.position.y, camera.position.z].map(value => value.toFixed(2)).join(',');
        canvas.dataset.fps = engine.getFps().toFixed(1);
        canvas.dataset.meshes = String(scene.meshes.length);
        canvas.dataset.ready = String(scene.isReady());
      }
      const prompt = nearest()?.label ?? '';
      if (prompt !== lastPrompt) { lastPrompt = prompt; onPrompt(prompt); }
    } catch (error) { onError(error instanceof Error ? error.message : String(error)); engine.stopRenderLoop(); }
  });
  return {
    sync: next => { current = next; if (environment !== next.environment) { environment = next.environment; build(); } },
    setMovementLocked: locked => { if (controlsLocked === locked) return; controlsLocked = locked; if (locked) camera.detachControl(); else camera.attachControl(canvas, true); },
    dispose: () => { canvas.removeEventListener('click', lock); window.removeEventListener('keydown', keydown); window.removeEventListener('resize', resize); if (document.pointerLockElement === canvas) document.exitPointerLock(); engine.stopRenderLoop(); scene.dispose(); engine.dispose(); },
  };
}
