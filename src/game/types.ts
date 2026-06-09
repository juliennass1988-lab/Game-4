export type GameScreen = 'boot' | 'menu' | 'tutorial' | 'playing' | 'gadgetChoice' | 'paused' | 'runOver';
export type Tile = 'floor' | 'wall' | 'unstable' | 'exit';
export type Direction = { x: number; y: number };
export type Point = { x: number; y: number };
export type GadgetId = 'softBoots' | 'wideSonar' | 'spareTank' | 'crystalCompass' | 'flare' | 'decoyStone' | 'armorJacket' | 'quietGrip';
export type KitId = 'oldLamp' | 'doubleBattery' | 'climbingHarness' | 'silentSole';

export interface GadgetDef { id: GadgetId; name: string; description: string; }
export interface KitDef { id: KitId; name: string; cost: number; description: string; }
export interface SaveData { totalCores: number; bestDepth: number; bestCrystals: number; runsPlayed: number; unlockedKits: KitId[]; selectedKit: KitId | null; }
export interface Cell { tile: Tile; crystal: boolean; }
export interface MineMap { width: number; height: number; cells: Cell[]; start: Point; exit: Point; }
export interface FogState { discovered: boolean[]; visible: boolean[]; }
export interface Hunter { id: number; pos: Point; spawn: Point; fast: boolean; stunned: number; movedLastTurn: boolean; alerted: boolean; }
export interface BalanceDepth { width: number; height: number; crystals: number; required: number; wallRate: number; unstable: number; hunters: number; fastHunters: number; }
export interface PulseFx { x: number; y: number; age: number; max: number; }
export interface FloatingText { text: string; x: number; y: number; age: number; tone: 'good' | 'bad' | 'info'; }
export interface RunState {
  depth: number; completedDepths: number; won: boolean; lost: boolean; lossReason: string;
  hearts: number; oxygen: number; pulses: number; noise: number; maxNoise: number;
  player: Point; map: MineMap; fog: FogState; hunters: Hunter[]; lastNoise: Point | null;
  crystals: number; totalCrystals: number; requiredCrystals: number; turn: number;
  gadgets: GadgetId[]; gadgetChoices: GadgetId[]; usedDepthGadgets: Record<string, boolean>; usedRunGadgets: Record<string, boolean>;
  pulseRadius: number; sightRadius: number; basePulses: number; decoyAvailable: boolean; wallBreakAvailable: boolean;
  pendingDecoy: boolean; pulseFx: PulseFx[]; floaters: FloatingText[]; message: string;
}
export interface GameApp { screen: GameScreen; save: SaveData; run: RunState | null; muted: boolean; tutorialSeen: boolean; }
