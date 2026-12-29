import { BotUnit, MapId, SimulatorConfig } from '../types/simulator';

export const PACKAGE_ID = 'com.devglory.simulator';
export const STORAGE_KEY = 'dev_glory_simulator_state_v1';
export const LOCKED_ADMIN_NAME = 'dev ff';
export const LOCKED_BOT_BIO = 'Dev Glory';
export const MAX_BOTS = 20;
export const DEFAULT_ACTIVE_BOTS = 4;
export const MATCHES_PER_HOUR = 10; // 10 matches per hourly batch (1k each when rate is 10k/hr)
export const FAST_MODE_MULTIPLIER = 60; // 1 real minute = 1 simulated hour

export const ASSETS = {
  appLogo: '/assets/aistudio/images_46128002.jpeg',
  dashboardHero: '/src/assets/images/ff_dashboard_hero_1798528629343.jpg',
  guildCrest: '/assets/aistudio/images_46128002.jpeg',
  maps: {
    [MapId.BERMUDA]: '/src/assets/images/ff_map_bermuda_1798528630126.jpg',
    [MapId.PURGATORY]: '/src/assets/images/ff_map_purgatory_1798528629738.jpg',
    [MapId.KALAHARI]: '/src/assets/images/ff_map_kalahari_1798528630669.jpg',
    [MapId.ALPINE]: '/src/assets/images/ff_map_alpine_1798528629333.jpg',
  } as Record<MapId, string>,
};

export interface MapMeta {
  id: MapId;
  image: string;
  terrain: string;
  landmarks: string[];
  accentColor: string;
}

export const MAP_ORDER: MapId[] = [
  MapId.BERMUDA,
  MapId.PURGATORY,
  MapId.KALAHARI,
  MapId.ALPINE,
];

export const MAP_CATALOG: Record<MapId, MapMeta> = {
  [MapId.BERMUDA]: {
    id: MapId.BERMUDA,
    image: ASSETS.maps[MapId.BERMUDA],
    terrain: 'Coastal Island',
    landmarks: ['Clock Tower', 'Peak', 'Factory', 'Bimasakti Strip', 'Mill'],
    accentColor: '#F59E0B',
  },
  [MapId.PURGATORY]: {
    id: MapId.PURGATORY,
    image: ASSETS.maps[MapId.PURGATORY],
    terrain: 'River Valley',
    landmarks: ['Brasilia', 'Marbleworks', 'Forge', 'Fields', 'Crossroads'],
    accentColor: '#FB923C',
  },
  [MapId.KALAHARI]: {
    id: MapId.KALAHARI,
    image: ASSETS.maps[MapId.KALAHARI],
    terrain: 'Desert Canyon',
    landmarks: ['Refinery', 'Mammoth', 'Confinement', 'Bayfront', 'Foundry'],
    accentColor: '#FBBF24',
  },
  [MapId.ALPINE]: {
    id: MapId.ALPINE,
    image: ASSETS.maps[MapId.ALPINE],
    terrain: 'Snow Outpost',
    landmarks: ['Snowfall', 'Militia', 'Fusion', 'Sunside', 'Railroad'],
    accentColor: '#38BDF8',
  },
};

export const SQUAD_ROLES = [
  { role: 'Leader / Rusher', fallbackTag: 'dev ff' },
  { role: 'Sniper', fallbackTag: 'DG·Vortex' },
  { role: 'Flanker', fallbackTag: 'DG·Blaze' },
  { role: 'Support', fallbackTag: 'DG·Cipher' },
];

export const DEFAULT_CONFIG: SimulatorConfig = {
  guildUid: '3048291750',
  guildName: 'Dev Glory',
  adminName: LOCKED_ADMIN_NAME,
  defaultBotBio: LOCKED_BOT_BIO,
  startingGlory: 40000,
  targetCap: 50000,
  gloryPerHour: 10000,
  pacingMode: 'FAST' as SimulatorConfig['pacingMode'],
  selectedMapMode: 'AUTO',
};

const BOT_CALLSIGNS = [
  'DG-Bot-01',
  'DG-Bot-02',
  'DG-Bot-03',
  'DG-Bot-04',
  'DG-Bot-05',
  'DG-Bot-06',
  'DG-Bot-07',
  'DG-Bot-08',
  'DG-Bot-09',
  'DG-Bot-10',
  'DG-Bot-11',
  'DG-Bot-12',
  'DG-Bot-13',
  'DG-Bot-14',
  'DG-Bot-15',
  'DG-Bot-16',
  'DG-Bot-17',
  'DG-Bot-18',
  'DG-Bot-19',
  'DG-Bot-20',
];

export function generateBotUid(index: number): string {
  return String(7104002010 + index * 137);
}

export function createInitialBots(count = DEFAULT_ACTIVE_BOTS): BotUnit[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `bot-${i + 1}`,
    name: BOT_CALLSIGNS[i] ?? `DG-Bot-${String(i + 1).padStart(2, '0')}`,
    bio: LOCKED_BOT_BIO,
    uid: generateBotUid(i + 1),
    preferredMap: MAP_ORDER[i % MAP_ORDER.length],
    active: true,
    eliminations: 0,
    matchesPlayed: 0,
  }));
}

export function createNextBot(existingCount: number): BotUnit {
  const idx = existingCount + 1;
  return {
    id: `bot-${Date.now()}-${idx}`,
    name: BOT_CALLSIGNS[existingCount] ?? `DG-Bot-${String(idx).padStart(2, '0')}`,
    bio: LOCKED_BOT_BIO,
    uid: generateBotUid(idx + Math.floor(Math.random() * 50)),
    preferredMap: MAP_ORDER[existingCount % MAP_ORDER.length],
    active: true,
    eliminations: 0,
    matchesPlayed: 0,
  };
}
