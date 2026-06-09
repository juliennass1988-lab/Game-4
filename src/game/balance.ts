import type { BalanceDepth, GadgetDef, KitDef } from './types.js';

export const DEPTHS = 4;
export const START_HEARTS = 3;
export const START_OXYGEN = 80;
export const START_PULSES = 5;
export const BASE_PULSE_RADIUS = 3;
export const BASE_SIGHT_RADIUS = 1;
export const SAVE_KEY = 'echo_mine_save_v1';

export const DEPTH_BALANCE: Record<number, BalanceDepth> = {
  1: { width: 11, height: 11, crystals: 8, required: 5, wallRate: 0.16, unstable: 0, hunters: 1, fastHunters: 0 },
  2: { width: 12, height: 12, crystals: 9, required: 6, wallRate: 0.18, unstable: 8, hunters: 2, fastHunters: 0 },
  3: { width: 13, height: 13, crystals: 10, required: 7, wallRate: 0.21, unstable: 13, hunters: 2, fastHunters: 2 },
  4: { width: 13, height: 13, crystals: 11, required: 8, wallRate: 0.23, unstable: 18, hunters: 3, fastHunters: 1 }
};

export const GADGETS: GadgetDef[] = [
  { id: 'softBoots', name: 'Gedämpfte Stiefel', description: 'Der erste Echo-Pulse jeder Tiefe erzeugt keinen Noise.' },
  { id: 'wideSonar', name: 'Breiter Sonar', description: 'Echo-Pulse decken einen zusätzlichen Radius auf.' },
  { id: 'spareTank', name: 'Reserveflasche', description: '+15 Sauerstoff am Anfang jeder Tiefe.' },
  { id: 'crystalCompass', name: 'Kristallkompass', description: 'Zeigt die Richtung zum nächsten verbleibenden Kristall.' },
  { id: 'flare', name: 'Notlicht', description: '+1 Sicht-Radius, aber -1 Pulse-Ladung pro Tiefe.' },
  { id: 'decoyStone', name: 'Ablenkstein', description: 'Einmal pro Tiefe einen Geräuschpunkt auf ein sichtbares Feld setzen.' },
  { id: 'armorJacket', name: 'Panzerjacke', description: 'Ignoriert den ersten Schaden pro Run.' },
  { id: 'quietGrip', name: 'Leiser Griff', description: 'Nach dem Sammeln eines Kristalls bewegen sich Jäger nicht.' }
];

export const KITS: KitDef[] = [
  { id: 'oldLamp', name: 'Alte Lampe', cost: 35, description: 'Start-Sicht +1 für die erste Tiefe.' },
  { id: 'doubleBattery', name: 'Doppelakku', cost: 50, description: '+1 Pulse-Ladung pro Tiefe.' },
  { id: 'climbingHarness', name: 'Klettergurt', cost: 65, description: 'Einmal pro Run durch eine Wand brechen.' },
  { id: 'silentSole', name: 'Schweigsame Sohle', cost: 85, description: 'Noise wächst maximal auf 4 statt 6.' }
];
