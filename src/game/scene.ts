import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import '@babylonjs/core/Collisions/collisionCoordinator';
import { playerHeight, roomSize, wallCenter, wallHeight, wallThickness } from './config';

export function startScene(canvas: HTMLCanvasElement, status: (message: string) => void): () => void {
  let engine: Engine | undefined;
  let scene: Scene | undefined;
  const resize = () => engine?.resize();
  const lock = () => { if (document.pointerLockElement !== canvas) void canvas.requestPointerLock(); };
  try {
    engine = new Engine(canvas, true);
    scene = new Scene(engine);
    scene.collisionsEnabled = true;
    scene.gravity = new Vector3(0, -0.2, 0);
    const camera = new FreeCamera('player', new Vector3(0, playerHeight, -6), scene);
    camera.setTarget(new Vector3(0, playerHeight, 0));
    camera.attachControl(canvas, true);
    camera.keysUp = [87]; camera.keysDown = [83]; camera.keysLeft = [65]; camera.keysRight = [68];
    camera.applyGravity = true;
    camera.checkCollisions = true;
    camera.ellipsoid = new Vector3(0.45, 0.9, 0.45);
    camera.ellipsoidOffset = new Vector3(0, -0.9, 0);
    new HemisphericLight('light', new Vector3(0, 1, 0), scene);
    const floor = CreateGround('floor', { width: roomSize, height: roomSize }, scene);
    floor.checkCollisions = true;
    const obstacle = CreateBox('obstacle', { size: 2 }, scene);
    obstacle.position = new Vector3(0, 1, 2);
    obstacle.checkCollisions = true;
    const center = wallCenter(roomSize, wallThickness);
    for (const [name, x, z, width, depth] of [
      ['north', 0, center, roomSize, wallThickness],
      ['south', 0, -center, roomSize, wallThickness],
      ['east', center, 0, wallThickness, roomSize],
      ['west', -center, 0, wallThickness, roomSize],
    ] as const) {
      const wall = CreateBox(name, { width, height: wallHeight, depth }, scene);
      wall.position = new Vector3(x, wallHeight / 2, z);
      wall.checkCollisions = true;
    }
    const activeScene = scene;
    engine.runRenderLoop(() => activeScene.render());
    canvas.addEventListener('click', lock);
    window.addEventListener('resize', resize);
    status('Click to look · WASD to move · Esc to release mouse');
    return () => { canvas.removeEventListener('click', lock); window.removeEventListener('resize', resize); if (document.pointerLockElement === canvas) document.exitPointerLock(); scene?.dispose(); engine?.dispose(); };
  } catch (error) {
    scene?.dispose(); engine?.dispose();
    status(`Unable to start the scene: ${error instanceof Error ? error.message : 'unknown error'}`);
    return () => {};
  }
}
