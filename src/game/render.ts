import { hasGadget, nearestCrystalDirection } from './run.js';
import { idx, manhattan, same } from './map.js';
import type { RunState } from './types.js';

export function render(canvas: HTMLCanvasElement, run: RunState): void {
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const dpr = Math.max(1, Math.min(2, devicePixelRatio || 1));
  const css = Math.floor(Math.min(canvas.clientWidth || 360, canvas.clientHeight || 360));
  if (canvas.width !== css * dpr || canvas.height !== css * dpr) { canvas.width = css * dpr; canvas.height = css * dpr; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, css, css);
  const tile = css / Math.max(run.map.width, run.map.height); const ox = (css - run.map.width * tile) / 2; const oy = (css - run.map.height * tile) / 2;
  ctx.fillStyle = '#050711'; ctx.fillRect(0, 0, css, css);
  for (let y = 0; y < run.map.height; y++) for (let x = 0; x < run.map.width; x++) {
    const p = { x, y }; const i = idx(run.map, p); const cell = run.map.cells[i]; const px = ox + x * tile; const py = oy + y * tile;
    if (!run.fog.discovered[i]) { ctx.fillStyle = '#070914'; ctx.fillRect(px, py, tile + 1, tile + 1); continue; }
    const visible = run.fog.visible[i]; ctx.globalAlpha = visible ? 1 : 0.42;
    ctx.fillStyle = cell.tile === 'wall' ? '#253042' : cell.tile === 'unstable' ? '#4b2d38' : '#131927'; ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
    ctx.strokeStyle = '#263247'; ctx.strokeRect(px + 1, py + 1, tile - 2, tile - 2);
    if (cell.tile === 'exit') drawLadder(ctx, px, py, tile);
    if (cell.crystal) drawCrystal(ctx, px + tile / 2, py + tile / 2, tile * 0.26);
    if (run.lastNoise && same(run.lastNoise, p)) drawNoise(ctx, px + tile / 2, py + tile / 2, tile);
    ctx.globalAlpha = 1;
  }
  for (const h of run.hunters) if (run.fog.discovered[idx(run.map, h.pos)] || manhattan(h.pos, run.player) <= run.sightRadius) drawHunter(ctx, ox + h.pos.x * tile, oy + h.pos.y * tile, tile, h.fast);
  drawPlayer(ctx, ox + run.player.x * tile, oy + run.player.y * tile, tile);
  for (const fx of run.pulseFx) { ctx.globalAlpha = Math.max(0, 1 - fx.age / 0.55); ctx.strokeStyle = '#63e6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox + (fx.x + 0.5) * tile, oy + (fx.y + 0.5) * tile, tile * (0.4 + fx.age * fx.max * 1.7), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
  for (const f of run.floaters) { ctx.globalAlpha = 1 - f.age; ctx.fillStyle = f.tone === 'good' ? '#8cffc1' : f.tone === 'bad' ? '#ff7b7b' : '#f7e27e'; ctx.font = `700 ${Math.max(12, tile * 0.3)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(f.text, ox + (f.x + 0.5) * tile, oy + (f.y + 0.35 - f.age * 0.4) * tile); ctx.globalAlpha = 1; }
  if (hasGadget(run, 'crystalCompass')) { ctx.fillStyle = '#f7e27e'; ctx.font = '700 14px system-ui'; ctx.textAlign = 'left'; ctx.fillText(`Kompass: ${nearestCrystalDirection(run)}`, 10, css - 12); }
}
function drawCrystal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void { ctx.fillStyle = '#8df7ff'; ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.8, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.8, cy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#e8fdff'; ctx.stroke(); }
function drawHunter(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, fast: boolean): void { ctx.fillStyle = fast ? '#ff5a7a' : '#d44764'; ctx.beginPath(); ctx.ellipse(x + t / 2, y + t / 2, t * 0.34, t * 0.22, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff4c2'; ctx.beginPath(); ctx.arc(x + t * 0.4, y + t * 0.48, t * 0.055, 0, Math.PI * 2); ctx.arc(x + t * 0.6, y + t * 0.48, t * 0.055, 0, Math.PI * 2); ctx.fill(); }
function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void { ctx.fillStyle = '#6df0a8'; ctx.beginPath(); ctx.arc(x + t / 2, y + t / 2, t * 0.28, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#eafff4'; ctx.stroke(); }
function drawLadder(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void { ctx.strokeStyle = '#d9a765'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + t * 0.35, y + t * 0.2); ctx.lineTo(x + t * 0.35, y + t * 0.8); ctx.moveTo(x + t * 0.65, y + t * 0.2); ctx.lineTo(x + t * 0.65, y + t * 0.8); for (let i = 0; i < 3; i++) { const yy = y + t * (0.3 + i * 0.2); ctx.moveTo(x + t * 0.32, yy); ctx.lineTo(x + t * 0.68, yy); } ctx.stroke(); }
function drawNoise(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number): void { ctx.strokeStyle = '#63e6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, t * 0.22, 0, Math.PI * 2); ctx.stroke(); }
