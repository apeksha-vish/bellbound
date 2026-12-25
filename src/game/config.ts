export const roomSize = 20;
export const wallHeight = 4;
export const playerHeight = 1.8;
export const wallThickness = 0.5;
export const playerWalkSpeed = 0.3;
export const playerWalkSpeedMin = 0.1;
export const playerWalkSpeedMax = 0.6;

export function wallCenter(size: number, thickness: number): number {
  if (size <= thickness || thickness <= 0) throw new RangeError('Invalid wall dimensions');
  return size / 2 - thickness / 2;
}
