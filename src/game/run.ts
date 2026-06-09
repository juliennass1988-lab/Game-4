import { BASE_PULSE_RADIUS, BASE_SIGHT_RADIUS, DEPTHS, GADGETS, START_HEARTS, START_OXYGEN, START_PULSES } from './balance.js';
import { moveHunters, spawnHunters } from './enemies.js';
import { createFog, pulseReveal, reveal } from './fog.js';
import { createMap, idx, inBounds, isWalkable, manhattan, same } from './map.js';
import { Rng } from './rng.js';
import type { Direction, GadgetId, KitId, Point, RunState, SaveData } from './types.js';

export function startRun(save: SaveData, rng: Rng): RunState { return makeDepth(1, save.selectedKit, [], 0, START_HEARTS, {}, save.selectedKit === 'climbingHarness', rng); }

function has(run: RunState, g: GadgetId): boolean { return run.gadgets.includes(g); }
function makeDepth(depth: number, kit: KitId | null, gadgets: GadgetId[], totalCrystals: number, hearts: number, usedRunGadgets: Record<string, boolean>, wallBreakAvailable: boolean, rng: Rng): RunState {
  const map = createMap(depth, rng); const fog = createFog(map);
  const pulseRadius = BASE_PULSE_RADIUS + (gadgets.includes('wideSonar') ? 1 : 0);
  const sightRadius = BASE_SIGHT_RADIUS + (gadgets.includes('flare') ? 1 : 0) + (kit === 'oldLamp' && depth === 1 ? 1 : 0);
  const basePulses = START_PULSES + (kit === 'doubleBattery' ? 1 : 0) - (gadgets.includes('flare') ? 1 : 0);
  const oxygen = START_OXYGEN + (gadgets.includes('spareTank') ? 15 : 0);
  const run: RunState = { depth, completedDepths: depth - 1, won: false, lost: false, lossReason: '', hearts, oxygen, pulses: Math.max(1, basePulses), noise: 0, maxNoise: kit === 'silentSole' ? 4 : 6, player: { ...map.start }, map, fog, hunters: spawnHunters(map, depth, rng), lastNoise: null, crystals: 0, totalCrystals, requiredCrystals: 4 + depth, turn: 0, gadgets, gadgetChoices: [], usedDepthGadgets: {}, usedRunGadgets: { ...usedRunGadgets }, pulseRadius, sightRadius, basePulses, decoyAvailable: gadgets.includes('decoyStone'), wallBreakAvailable, pendingDecoy: false, pulseFx: [], floaters: [], message: `Tiefe ${depth}: Sammle Kristalle und finde die Leiter.` };
  reveal(map, fog, run.player, sightRadius); return run;
}

export function chooseNextGadgets(run: RunState, rng: Rng): void {
  const pool = GADGETS.map(g => g.id).filter(id => !run.gadgets.includes(id));
  run.gadgetChoices = rng.shuffle(pool).slice(0, 3);
}
export function addGadgetAndDescend(run: RunState, gadget: GadgetId, kit: KitId | null, rng: Rng): RunState {
  return makeDepth(run.depth + 1, kit, [...run.gadgets, gadget], run.totalCrystals, run.hearts, run.usedRunGadgets, run.wallBreakAvailable, rng);
}

export function echoPulse(run: RunState): void {
  if (run.pulses <= 0 || run.lost) { run.message = 'Keine Echo-Ladung übrig.'; return; }
  run.pulses--; pulseReveal(run.map, run.fog, run.player, run.pulseRadius); reveal(run.map, run.fog, run.player, run.sightRadius);
  run.lastNoise = { ...run.player }; run.pulseFx.push({ x: run.player.x, y: run.player.y, age: 0, max: run.pulseRadius });
  const free = has(run, 'softBoots') && !run.usedDepthGadgets.softBoots; run.usedDepthGadgets.softBoots = true;
  if (!free) run.noise = Math.min(run.maxNoise, run.noise + 1);
  run.message = free ? 'Gedämpfter Echo-Pulse: kein Noise.' : 'Echo breitet sich aus. Etwas hat es gehört.';
}

export function setDecoy(run: RunState, target: Point): boolean {
  if (!has(run, 'decoyStone') || !run.decoyAvailable || !run.fog.discovered[idx(run.map, target)]) return false;
  run.decoyAvailable = false; run.pendingDecoy = false; run.lastNoise = { ...target }; run.noise = Math.min(run.maxNoise, run.noise + 1); run.pulseFx.push({ x: target.x, y: target.y, age: 0, max: 2 }); run.message = 'Ablenkstein wirft ein Echo in die Dunkelheit.'; return true;
}

export function act(run: RunState, dir: Direction | null, rng: Rng): 'playing' | 'gadgetChoice' | 'runOver' {
  if (run.lost || run.won) return 'runOver';
  let collected = false;
  if (dir) {
    const next = { x: run.player.x + dir.x, y: run.player.y + dir.y };
    if (!inBounds(run.map, next)) return 'playing';
    const cell = run.map.cells[idx(run.map, next)];
    if (cell.tile === 'wall') {
      if (run.wallBreakAvailable) { run.wallBreakAvailable = false; cell.tile = 'floor'; run.message = 'Klettergurt: Wand durchbrochen.'; }
      else { run.message = 'Felswand. Suche einen anderen Weg.'; return 'playing'; }
    }
    run.player = next;
  } else run.message = 'Du wartest und lauschst.';
  run.turn++; run.oxygen--;
  const cell = run.map.cells[idx(run.map, run.player)];
  if (cell.tile === 'unstable' && rng.chance(0.5)) { run.oxygen--; addText(run, '-O₂', run.player, 'bad'); }
  if (cell.crystal) { cell.crystal = false; run.crystals++; run.totalCrystals++; collected = true; addText(run, '+Kristall', run.player, 'good'); run.message = has(run, 'quietGrip') ? 'Leiser Griff: Kristall ohne Zuglärm geborgen.' : 'Kristall geborgen.'; if (has(run, 'quietGrip')) { run.oxygen++; run.turn = Math.max(0, run.turn - 1); } }
  reveal(run.map, run.fog, run.player, run.sightRadius);
  if (cell.tile === 'exit') {
    if (run.crystals >= run.requiredCrystals) {
      run.completedDepths = run.depth;
      if (run.depth >= DEPTHS) { run.won = true; return 'runOver'; }
      chooseNextGadgets(run, rng); return 'gadgetChoice';
    } else run.message = `Leiter gefunden. Noch ${run.requiredCrystals - run.crystals} Kristalle nötig.`;
  }
  if (!(collected && has(run, 'quietGrip'))) { if (moveHunters(run, rng)) addText(run, '!', run.player, 'bad'); }
  resolveHunterContact(run);
  if (run.hearts <= 0) { run.lost = true; run.lossReason = 'Keine Herzen mehr.'; return 'runOver'; }
  if (run.oxygen <= 0) { run.lost = true; run.lossReason = 'Der Sauerstoff ist aufgebraucht.'; return 'runOver'; }
  return 'playing';
}

function resolveHunterContact(run: RunState): void {
  for (const h of run.hunters) if (same(h.pos, run.player)) {
    if (has(run, 'armorJacket') && !run.usedRunGadgets.armorJacket) { run.usedRunGadgets.armorJacket = true; run.message = 'Panzerjacke fängt den ersten Treffer ab.'; }
    else { run.hearts--; run.message = 'Ein Jäger streift dich. -1 Herz.'; addText(run, '-Herz', run.player, 'bad'); }
    const dx = Math.sign(h.spawn.x - h.pos.x), dy = Math.sign(h.spawn.y - h.pos.y);
    for (let i = 0; i < 2; i++) { const back = { x: h.pos.x + dx, y: h.pos.y + dy }; if (isWalkable(run.map, back)) h.pos = back; }
    h.stunned = 1;
  }
}
function addText(run: RunState, text: string, p: Point, tone: 'good' | 'bad' | 'info'): void { run.floaters.push({ text, x: p.x, y: p.y, age: 0, tone }); }
export function tickFx(run: RunState, dt: number): void { run.pulseFx.forEach(f => f.age += dt); run.floaters.forEach(f => f.age += dt); run.pulseFx = run.pulseFx.filter(f => f.age < 0.55); run.floaters = run.floaters.filter(f => f.age < 1); }
export function nearestCrystalDirection(run: RunState): string {
  const crystals = run.map.cells.map((c, i) => ({ c, p: { x: i % run.map.width, y: Math.floor(i / run.map.width) } })).filter(s => s.c.crystal);
  if (!crystals.length) return 'keine Kristalle'; crystals.sort((a, b) => manhattan(run.player, a.p) - manhattan(run.player, b.p));
  const p = crystals[0].p; const dx = p.x - run.player.x, dy = p.y - run.player.y; return `${dy < 0 ? 'N' : dy > 0 ? 'S' : ''}${dx < 0 ? 'W' : dx > 0 ? 'O' : ''}`;
}
export function rewardCores(run: RunState): number { return run.totalCrystals + 5 * run.completedDepths + (run.won ? 20 : 0); }
export function hasGadget(run: RunState, id: GadgetId): boolean { return has(run, id); }
