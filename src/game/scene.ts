import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import '@babylonjs/core/Collisions/collisionCoordinator';
import { playerHeight, roomSize, wallCenter, wallHeight, wallThickness } from './config';
import type { Settings } from '../app/data';

export function startScene(canvas: HTMLCanvasElement, status: (message: string) => void, settings: Settings): () => void {
  let engine: Engine | undefined;
  let scene: Scene | undefined;
  let diagnostics: HTMLDivElement | undefined;
  const resize = () => engine?.resize();
  const lock = () => { if (document.pointerLockElement !== canvas) void canvas.requestPointerLock().catch((error: unknown) => status(`Pointer lock unavailable: ${String(error)}`)); };
  try {
    engine = new Engine(canvas, true);
    scene = new Scene(engine);
    scene.clearColor = new Color4(0.72, 0.82, 0.92, 1);
    scene.ambientColor = new Color3(0.55, 0.55, 0.55);
    scene.collisionsEnabled = true;
    scene.gravity = new Vector3(0, -0.2, 0);
    const camera = new FreeCamera('player', new Vector3(0, playerHeight, -6), scene);
    camera.setTarget(new Vector3(0, playerHeight, 0));
    camera.minZ = 0.05;
    camera.maxZ = 100;
    camera.fov = settings.fov * Math.PI / 180;
    camera.speed = settings.walkSpeed;
    scene.activeCamera = camera;
    camera.attachControl(canvas, true);
    const mouse = camera.inputs.attached.mouse as { angularSensibility?: number } | undefined;
    if (mouse) mouse.angularSensibility = 1 / settings.mouseSensitivity;
    camera.keysUp = [87]; camera.keysDown = [83]; camera.keysLeft = [65]; camera.keysRight = [68];
    camera.applyGravity = true;
    camera.checkCollisions = true;
    camera.ellipsoid = new Vector3(0.45, 0.9, 0.45);
    camera.ellipsoidOffset = new Vector3(0, -0.9, 0);
    const light = new HemisphericLight('light', new Vector3(0, 1, 0), scene);
    light.intensity = 1.2;
    const material = (name: string, color: Color3) => {
      const value = new StandardMaterial(name, scene);
      value.diffuseColor = color;
      value.ambientColor = color.scale(0.3);
      return value;
    };
    const floor = CreateGround('floor', { width: roomSize, height: roomSize }, scene);
    floor.checkCollisions = true;
    floor.material = material('light-grey-floor', new Color3(0.76, 0.78, 0.8));
    const redCube = CreateBox('red-cube', { size: 1.5 }, scene);
    redCube.position = new Vector3(-2.5, 0.75, 1);
    redCube.material = material('red', new Color3(0.88, 0.12, 0.12));
    redCube.checkCollisions = true;
    const greenSphere = CreateSphere('green-sphere', { diameter: 1.5 }, scene);
    greenSphere.position = new Vector3(0, 0.75, 1);
    greenSphere.material = material('green', new Color3(0.1, 0.72, 0.24));
    greenSphere.checkCollisions = true;
    const blueBox = CreateBox('blue-box', { size: 1.5 }, scene);
    blueBox.position = new Vector3(2.5, 0.75, 1);
    blueBox.material = material('blue', new Color3(0.12, 0.32, 0.9));
    blueBox.checkCollisions = true;
    const center = wallCenter(roomSize, wallThickness);
    const wallColors = [
      new Color3(0.89, 0.75, 0.57), new Color3(0.65, 0.77, 0.88),
      new Color3(0.77, 0.69, 0.85), new Color3(0.72, 0.83, 0.69),
    ];
    let wallIndex = 0;
    for (const [name, x, z, width, depth] of [
      ['north', 0, center, roomSize, wallThickness],
      ['south', 0, -center, roomSize, wallThickness],
      ['east', center, 0, wallThickness, roomSize],
      ['west', -center, 0, wallThickness, roomSize],
    ] as const) {
      const wall = CreateBox(name, { width, height: wallHeight, depth }, scene);
      wall.position = new Vector3(x, wallHeight / 2, z);
      wall.checkCollisions = true;
      wall.material = material(`${name}-material`, wallColors[wallIndex++]);
    }
    const activeScene = scene;
    if (import.meta.env.DEV) {
      diagnostics = document.createElement('div');
      diagnostics.style.cssText = 'position:absolute;right:1rem;top:1rem;z-index:2;padding:.6rem;color:white;background:#111c;font:12px monospace;white-space:pre;pointer-events:none';
      diagnostics.setAttribute('data-testid', 'scene-diagnostics');
      canvas.parentElement?.appendChild(diagnostics);
    }
    let renderError = '';
    engine.runRenderLoop(() => {
      try {
        activeScene.render();
        if (diagnostics) diagnostics.textContent = `FPS: ${engine!.getFps().toFixed(0)}\nCamera: ${camera.position.x.toFixed(2)}, ${camera.position.y.toFixed(2)}, ${camera.position.z.toFixed(2)}\nMeshes: ${activeScene.meshes.length}\nReady: ${activeScene.isReady()}\nPointer lock: ${document.pointerLockElement === canvas}\nError: ${renderError || 'none'}`;
      } catch (error) {
        renderError = error instanceof Error ? error.message : String(error);
        status(`Rendering error: ${renderError}`);
        engine?.stopRenderLoop();
      }
    });
    canvas.addEventListener('click', lock);
    window.addEventListener('resize', resize);
    status('Click to look · WASD to move · Esc to release mouse');
    return () => { canvas.removeEventListener('click', lock); window.removeEventListener('resize', resize); if (document.pointerLockElement === canvas) document.exitPointerLock(); diagnostics?.remove(); engine?.stopRenderLoop(); scene?.dispose(); engine?.dispose(); };
  } catch (error) {
    diagnostics?.remove();
    scene?.dispose(); engine?.dispose();
    status(`Unable to start the scene: ${error instanceof Error ? error.message : 'unknown error'}`);
    return () => {};
  }
}
