export enum SimulationStatus {
  PAUSED = 'PAUSED',
  RUNNING = 'RUNNING',
  TARGET_REACHED = 'TARGET_REACHED',
}

export enum PacingMode {
  FAST = 'FAST', // 1 real minute = 1 simulated hour (60x speed)
  REALTIME = 'REALTIME', // 1 real hour = 1 simulated hour (1x speed)
}

export enum MapId {
  BERMUDA = 'Bermuda',
  PURGATORY = 'Purgatory',
  KALAHARI = 'Kalahari',
  ALPINE = 'Alpine',
}

export enum LogCategory {
  MATCH = 'MATCH',
  BATCH = 'BATCH',
  SYSTEM = 'SYSTEM',
}

export type ActiveTab = 'dashboard' | 'manager' | 'arena';

export interface BotUnit {
  id: string;
  name: string;
  bio: string;
  uid: string;
  preferredMap: MapId;
  active: boolean;
  eliminations: number;
  matchesPlayed: number;
}

export interface LogEntry {
  id: string;
  timestamp: string; // ISO string
  simHoursElapsed: number;
  category: LogCategory;
  message: string;
  gloryDelta?: number;
  currentGlory: number;
  map?: MapId;
}

export interface CombatantSnapshot {
  id: string;
  name: string;
  role: string;
  hp: number; // 0-100
  eliminations: number;
  alive: boolean;
}

export interface LiveCombatState {
  map: MapId;
  landmark: string;
  phase: 'Drop Zone' | 'Mid-Game Skirmish' | 'Final Zone' | 'Match Complete';
  matchProgress: number; // 0-100 within current match cycle
  matchNumber: number;
  squad: CombatantSnapshot[];
  bots: CombatantSnapshot[];
  lastEventText: string;
}

export interface SimulatorConfig {
  guildUid: string;
  guildName: string;
  adminName: string;
  defaultBotBio: string;
  startingGlory: number;
  targetCap: number;
  gloryPerHour: number;
  pacingMode: PacingMode;
  selectedMapMode: 'AUTO' | MapId;
}

export interface SimulatorState {
  config: SimulatorConfig;
  status: SimulationStatus;
  currentGlory: number;
  elapsedSimSeconds: number; // simulated seconds elapsed since reset
  elapsedRealSeconds: number; // actual wall-clock seconds run since reset
  completedMatches: number;
  completedBatches: number;
  bots: BotUnit[];
  logs: LogEntry[];
  liveCombat: LiveCombatState;
  lastSavedAt: string;
  autoOffNoticeDismissed: boolean;
}
