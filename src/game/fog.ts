import { idx, inBounds, manhattan } from './map.js';
import type { FogState, MineMap, Point } from './types.js';

export function createFog(map: MineMap): FogState { return { discovered: Array(map.cells.length).fill(false), visible: Array(map.cells.length).fill(false) }; }
export function reveal(map: MineMap, fog: FogState, center: Point, radius: number): void {
  fog.visible.fill(false);
  for (let y = center.y - radius; y <= center.y + radius; y++) for (let x = center.x - radius; x <= center.x + radius; x++) {
    const p = { x, y };
    if (inBounds(map, p) && manhattan(center, p) <= radius) { fog.visible[idx(map, p)] = true; fog.discovered[idx(map, p)] = true; }
  }
}
export function pulseReveal(map: MineMap, fog: FogState, center: Point, radius: number): void {
  for (let y = center.y - radius; y <= center.y + radius; y++) for (let x = center.x - radius; x <= center.x + radius; x++) {
    const p = { x, y };
    if (inBounds(map, p) && manhattan(center, p) <= radius) fog.discovered[idx(map, p)] = true;
  }
}
