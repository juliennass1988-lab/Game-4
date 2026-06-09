import { DEPTH_BALANCE } from './balance.js';
import { Rng } from './rng.js';
import type { BalanceDepth, Cell, MineMap, Point } from './types.js';

const dirs: Point[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
export const key = (p: Point) => `${p.x},${p.y}`;
export const idx = (map: Pick<MineMap, 'width'>, p: Point) => p.y * map.width + p.x;
export const inBounds = (map: Pick<MineMap, 'width' | 'height'>, p: Point) => p.x >= 0 && p.y >= 0 && p.x < map.width && p.y < map.height;
export const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
export const manhattan = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const isWalkable = (map: MineMap, p: Point) => inBounds(map, p) && map.cells[idx(map, p)].tile !== 'wall';
export const neighbors = (map: MineMap, p: Point) => dirs.map(d => ({ x: p.x + d.x, y: p.y + d.y })).filter(n => inBounds(map, n));

export function bfs(map: MineMap, start: Point, passWalls = false): Map<string, Point | null> {
  const came = new Map<string, Point | null>(); const queue = [start]; came.set(key(start), null);
  for (let qi = 0; qi < queue.length; qi++) {
    const p = queue[qi];
    for (const n of neighbors(map, p)) {
      if (!passWalls && !isWalkable(map, n)) continue;
      if (!came.has(key(n))) { came.set(key(n), p); queue.push(n); }
    }
  }
  return came;
}

function farthestReachable(map: MineMap, start: Point): Point {
  const came = bfs(map, start); let best = start; let bestD = -1;
  for (const k of came.keys()) { const [x, y] = k.split(',').map(Number); const p = { x, y }; const d = manhattan(start, p) + y; if (d > bestD) { bestD = d; best = p; } }
  return best;
}

export function createMap(depth: number, rng: Rng): MineMap {
  const b: BalanceDepth = DEPTH_BALANCE[depth];
  for (let attempt = 0; attempt < 200; attempt++) {
    const start = { x: 1, y: b.height - 2 };
    const cells: Cell[] = Array.from({ length: b.width * b.height }, () => ({ tile: 'floor', crystal: false }));
    const map: MineMap = { width: b.width, height: b.height, cells, start, exit: { x: b.width - 2, y: 1 } };
    for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) {
      const p = { x, y }; const border = x === 0 || y === 0 || x === b.width - 1 || y === b.height - 1;
      if (border || (!same(p, start) && manhattan(p, start) > 2 && rng.chance(b.wallRate))) cells[idx(map, p)].tile = 'wall';
    }
    map.exit = farthestReachable(map, start); cells[idx(map, map.exit)].tile = 'exit';
    const reachable = [...bfs(map, start).keys()].map(k => { const [x, y] = k.split(',').map(Number); return { x, y }; }).filter(p => !same(p, start) && !same(p, map.exit));
    if (reachable.length < b.crystals + b.unstable + 15) continue;
    for (const p of rng.shuffle(reachable).slice(0, b.unstable)) cells[idx(map, p)].tile = 'unstable';
    const crystalSpots = rng.shuffle(reachable.filter(p => manhattan(p, start) > 2)).slice(0, b.crystals);
    for (const p of crystalSpots) cells[idx(map, p)].crystal = true;
    if (bfs(map, start).has(key(map.exit))) return map;
  }
  throw new Error('Could not generate solvable Echo Mine map');
}

export function randomOpenFarFrom(map: MineMap, rng: Rng, from: Point, minDistance: number): Point {
  const spots = map.cells.map((c, i) => ({ c, p: { x: i % map.width, y: Math.floor(i / map.width) } })).filter(s => s.c.tile !== 'wall' && manhattan(s.p, from) >= minDistance && !same(s.p, map.exit));
  return rng.pick(spots.length ? spots : [{ p: map.exit, c: map.cells[idx(map, map.exit)] }]).p;
}
