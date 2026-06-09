import { DEPTH_BALANCE } from './balance.js';
import { idx, isWalkable, manhattan, neighbors, randomOpenFarFrom, same } from './map.js';
import { Rng } from './rng.js';
import type { Hunter, MineMap, Point, RunState } from './types.js';

export function spawnHunters(map: MineMap, depth: number, rng: Rng): Hunter[] {
  const b = DEPTH_BALANCE[depth]; const hunters: Hunter[] = [];
  for (let i = 0; i < b.hunters; i++) {
    const pos = randomOpenFarFrom(map, rng, map.start, 5);
    hunters.push({ id: i, pos: { ...pos }, spawn: { ...pos }, fast: i < b.fastHunters, stunned: 0, movedLastTurn: false, alerted: false });
  }
  return hunters;
}

function stepToward(map: MineMap, from: Point, target: Point, occupied: Point[]): Point {
  const options = neighbors(map, from).filter(p => isWalkable(map, p) && !occupied.some(o => same(o, p)));
  options.sort((a, b) => manhattan(a, target) - manhattan(b, target));
  return options[0] ?? from;
}

export function moveHunters(run: RunState, rng: Rng): boolean {
  let sawPlayer = false;
  for (const h of run.hunters) {
    if (h.stunned > 0) { h.stunned--; continue; }
    if (run.depth === 1 && h.movedLastTurn) { h.movedLastTurn = false; continue; }
    const visiblePlayer = manhattan(h.pos, run.player) <= 4 && lineOpen(run.map, h.pos, run.player);
    const target = visiblePlayer ? run.player : run.lastNoise;
    if (visiblePlayer && !h.alerted) sawPlayer = true;
    h.alerted = visiblePlayer;
    let next = h.pos;
    const occupied = run.hunters.filter(o => o.id !== h.id).map(o => o.pos);
    if (target) next = stepToward(run.map, h.pos, target, occupied);
    else {
      const opts = neighbors(run.map, h.pos).filter(p => isWalkable(run.map, p) && !occupied.some(o => same(o, p)));
      next = opts.length ? rng.pick(opts) : h.pos;
    }
    h.pos = next; h.movedLastTurn = true;
  }
  return sawPlayer;
}

export function lineOpen(map: MineMap, a: Point, b: Point): boolean {
  if (a.x !== b.x && a.y !== b.y) return manhattan(a, b) <= 2;
  const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y); let p = { x: a.x, y: a.y };
  while (!same(p, b)) { p = { x: p.x + dx, y: p.y + dy }; if (map.cells[idx(map, p)].tile === 'wall') return false; }
  return true;
}
