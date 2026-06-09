import { Sfx } from './audio/sfx.js';
import { KITS } from './game/balance.js';
import { Rng } from './game/rng.js';
import { addGadgetAndDescend, act, echoPulse, rewardCores, setDecoy, startRun, tickFx } from './game/run.js';
import { selectKit, loadSave, resetSave, storeSave, unlockKit } from './game/save.js';
import type { Direction, GameApp, KitId, Point } from './game/types.js';
import { render } from './game/render.js';
import * as Screens from './ui/screens.js';

const root = document.querySelector<HTMLDivElement>('#app')!;
const rng = new Rng();
const sfx = new Sfx();
const app: GameApp = { screen: 'boot', save: loadSave(), run: null, muted: localStorage.getItem('echo_mine_muted') === '1', tutorialSeen: localStorage.getItem('echo_mine_tutorial') === '1' };
sfx.setMuted(app.muted);
let last = performance.now(); let touchStart: Point | null = null; let claimed = false;

function draw(): void {
  root.innerHTML = Screens.shell(); const screen = document.querySelector<HTMLElement>('#screen')!;
  if (app.screen === 'menu') screen.innerHTML = Screens.menu(app.save);
  if (app.screen === 'tutorial') screen.innerHTML = Screens.tutorial();
  if (app.screen === 'playing' && app.run) screen.innerHTML = Screens.game(app.run, app.muted);
  if (app.screen === 'gadgetChoice' && app.run) screen.innerHTML = Screens.gadgetChoice(app.run);
  if (app.screen === 'paused') screen.innerHTML = Screens.pause();
  if (app.screen === 'runOver') screen.innerHTML = Screens.runOver(app);
  bind(); paint();
}
function paint(): void { const canvas = document.querySelector<HTMLCanvasElement>('#mine'); if (canvas && app.run) render(canvas, app.run); }
function loop(now: number): void { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (app.run) tickFx(app.run, dt); paint(); requestAnimationFrame(loop); }
function start(): void { claimed = false; app.run = startRun(app.save, rng); app.screen = app.tutorialSeen ? 'playing' : 'tutorial'; if (!app.tutorialSeen) { app.tutorialSeen = true; localStorage.setItem('echo_mine_tutorial', '1'); } draw(); }
function move(dir: Direction | null): void {
  if (app.screen !== 'playing' || !app.run) return;
  const beforeHearts = app.run.hearts; const beforeCrystals = app.run.totalCrystals;
  app.screen = act(app.run, dir, rng);
  if (app.run.hearts < beforeHearts) sfx.damage();
  if (app.run.totalCrystals > beforeCrystals) sfx.crystal();
  if (app.screen === 'runOver' && app.run.won) sfx.exit();
  draw();
}
function doEcho(): void { if (!app.run || app.screen !== 'playing') return; echoPulse(app.run); sfx.echo(); draw(); }
function claimRun(): void {
  if (!app.run || claimed) return; claimed = true;
  const cores = rewardCores(app.run);
  app.save = { ...app.save, totalCores: app.save.totalCores + cores, runsPlayed: app.save.runsPlayed + 1, bestDepth: Math.max(app.save.bestDepth, app.run.completedDepths), bestCrystals: Math.max(app.save.bestCrystals, app.run.totalCrystals) };
  storeSave(app.save); app.run = null; app.screen = 'menu'; draw();
}
function bind(): void {
  document.querySelectorAll<HTMLElement>('[data-action]').forEach(el => el.addEventListener('click', () => action(el.dataset.action!)));
  document.querySelectorAll<HTMLElement>('[data-move]').forEach(el => el.addEventListener('click', () => { const [x, y] = el.dataset.move!.split(',').map(Number); move({ x, y }); }));
  document.querySelectorAll<HTMLElement>('[data-gadget]').forEach(el => el.addEventListener('click', () => { const id = Screens.parseGadget(el.dataset.gadget ?? null); if (id && app.run) { app.run = addGadgetAndDescend(app.run, id, app.save.selectedKit, rng); app.screen = 'playing'; draw(); } }));
  document.querySelectorAll<HTMLElement>('[data-kit]').forEach(el => el.addEventListener('click', () => kit(el.dataset.kit as KitId | 'none')));
  const canvas = document.querySelector<HTMLCanvasElement>('#mine');
  canvas?.addEventListener('click', ev => canvasClick(canvas, ev));
  canvas?.addEventListener('touchstart', ev => { const t = ev.touches[0]; touchStart = { x: t.clientX, y: t.clientY }; }, { passive: true });
  canvas?.addEventListener('touchend', ev => { if (!touchStart) return; const t = ev.changedTouches[0]; const dx = t.clientX - touchStart.x, dy = t.clientY - touchStart.y; touchStart = null; if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) move(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) }); }, { passive: true });
}
function canvasClick(canvas: HTMLCanvasElement, ev: MouseEvent): void {
  if (!app.run) return; const rect = canvas.getBoundingClientRect(); const size = Math.min(rect.width, rect.height); const tile = size / Math.max(app.run.map.width, app.run.map.height); const ox = (rect.width - app.run.map.width * tile) / 2; const oy = (rect.height - app.run.map.height * tile) / 2;
  const p = { x: Math.floor((ev.clientX - rect.left - ox) / tile), y: Math.floor((ev.clientY - rect.top - oy) / tile) };
  if (app.run.pendingDecoy) { if (setDecoy(app.run, p)) sfx.echo(); draw(); return; }
  const dx = p.x - app.run.player.x, dy = p.y - app.run.player.y; if (Math.abs(dx) + Math.abs(dy) === 1) move({ x: dx, y: dy });
}
function action(name: string): void {
  if (name === 'start') start();
  if (name === 'tutorial') { app.screen = 'tutorial'; draw(); }
  if (name === 'menu') { app.run = null; app.screen = 'menu'; draw(); }
  if (name === 'reset' && confirm('Save wirklich zurücksetzen?')) { app.save = resetSave(); draw(); }
  if (name === 'echo') doEcho();
  if (name === 'wait') move(null);
  if (name === 'pause') { app.screen = 'paused'; draw(); }
  if (name === 'resume') { app.screen = 'playing'; draw(); }
  if (name === 'claim') claimRun();
  if (name === 'mute') { app.muted = !app.muted; localStorage.setItem('echo_mine_muted', app.muted ? '1' : '0'); sfx.setMuted(app.muted); draw(); }
  if (name === 'decoy' && app.run) { app.run.pendingDecoy = true; app.run.message = 'Tippe ein bereits entdecktes Feld für den Ablenkstein.'; draw(); }
}
function kit(id: KitId | 'none'): void {
  if (id === 'none') app.save = selectKit(app.save, null);
  else { const def = KITS.find(k => k.id === id)!; app.save = app.save.unlockedKits.includes(id) ? selectKit(app.save, id) : unlockKit(app.save, id, def.cost); }
  draw();
}
window.addEventListener('keydown', ev => {
  const map: Record<string, Direction> = { ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 } };
  if (map[ev.key]) { ev.preventDefault(); move(map[ev.key]); }
  if (ev.key === 'e' || ev.key === 'E') doEcho(); if (ev.code === 'Space') { ev.preventDefault(); move(null); } if (ev.key === 'p' || ev.key === 'P') { app.screen = app.screen === 'paused' ? 'playing' : 'paused'; draw(); }
});
app.screen = 'menu'; draw(); requestAnimationFrame(loop);
