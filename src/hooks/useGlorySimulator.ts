import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_CONFIG,
  FAST_MODE_MULTIPLIER,
  LOCKED_ADMIN_NAME,
  LOCKED_BOT_BIO,
  MAP_CATALOG,
  MAP_ORDER,
  MATCHES_PER_HOUR,
  MAX_BOTS,
  SQUAD_ROLES,
  STORAGE_KEY,
  createInitialBots,
  createNextBot,
} from '../constants/maps';
import {
  BotUnit,
  CombatantSnapshot,
  LiveCombatState,
  LogCategory,
  LogEntry,
  MapId,
  PacingMode,
  SimulationStatus,
  SimulatorConfig,
  SimulatorState,
} from '../types/simulator';
import {
  buildClipboardSummary,
  buildCsvReport,
  formatCompactGlory,
  formatNumber,
  triggerCsvDownload,
} from '../utils/formatters';

const MAX_LOG_ENTRIES = 120;
const TICK_INTERVAL_MS = 250;
const SECONDS_PER_HOUR = 3600;
const MATCH_SIM_DURATION_SECONDS = SECONDS_PER_HOUR / MATCHES_PER_HOUR; // 360s sim = 6s real in FAST mode

function resolveMapForMatch(
  selectedMapMode: 'AUTO' | MapId,
  matchNumber: number
): MapId {
  if (selectedMapMode !== 'AUTO') {
    return selectedMapMode;
  }
  return MAP_ORDER[(Math.max(1, matchNumber) - 1) % MAP_ORDER.length];
}

function pickLandmark(map: MapId, seed: number): string {
  const landmarks = MAP_CATALOG[map].landmarks;
  return landmarks[Math.abs(seed) % landmarks.length];
}

function buildSquadSnapshot(progress: number, seed: number): CombatantSnapshot[] {
  return SQUAD_ROLES.map((slot, index) => {
    const name = index === 0 ? LOCKED_ADMIN_NAME : slot.fallbackTag;
    const damageWave = Math.floor(((progress * 0.45 + seed * 11 + index * 19) % 35));
    const hp = index === 0 ? Math.max(48, 100 - Math.floor(damageWave * 0.6)) : Math.max(32, 100 - damageWave);
    const eliminations =
      progress < 25 ? 0 : Math.min(4, Math.floor((progress + index * 13 + seed * 3) / 38));
    return {
      id: `squad-${index}`,
      name,
      role: slot.role,
      hp,
      eliminations,
      alive: true,
    };
  });
}

function buildBotsSnapshot(
  bots: BotUnit[],
  matchNumber: number,
  progress: number
): CombatantSnapshot[] {
  const activeBots = bots.filter((b) => b.active);
  const pool = activeBots.length > 0 ? activeBots : bots.slice(0, 4);
  const selected: BotUnit[] = [];
  if (pool.length > 0) {
    const offset = ((matchNumber - 1) * 4) % pool.length;
    for (let i = 0; i < Math.min(4, pool.length); i++) {
      selected.push(pool[(offset + i) % pool.length]);
    }
  }

  return selected.map((bot, idx) => {
    const knockThreshold = 32 + idx * 20;
    const knocked = progress >= knockThreshold;
    const hp = knocked ? 0 : Math.max(12, Math.round(100 - ((progress / knockThreshold) * 88)));
    return {
      id: bot.id,
      name: bot.name,
      role: `Bio: ${LOCKED_BOT_BIO}`,
      hp,
      eliminations: progress > 40 && idx === 0 ? 1 : 0,
      alive: !knocked,
    };
  });
}

function enforceLockedIdentity(state: SimulatorState): SimulatorState {
  const bots = state.bots.map((bot) =>
    bot.bio === LOCKED_BOT_BIO ? bot : { ...bot, bio: LOCKED_BOT_BIO }
  );
  const config: SimulatorConfig = {
    ...state.config,
    adminName: LOCKED_ADMIN_NAME,
    defaultBotBio: LOCKED_BOT_BIO,
  };
  const liveCombat: LiveCombatState = {
    ...state.liveCombat,
    squad: state.liveCombat.squad.map((member, index) =>
      index === 0 ? { ...member, name: LOCKED_ADMIN_NAME } : member
    ),
    bots: state.liveCombat.bots.map((bot) => ({
      ...bot,
      role: `Bio: ${LOCKED_BOT_BIO}`,
    })),
  };

  return {
    ...state,
    config,
    bots,
    liveCombat,
  };
}

function createInitialLiveCombat(config: SimulatorConfig, bots: BotUnit[]): LiveCombatState {
  const map = resolveMapForMatch(config.selectedMapMode, 1);
  return {
    map,
    landmark: pickLandmark(map, 1),
    phase: 'Drop Zone',
    matchProgress: 0,
    matchNumber: 1,
    squad: buildSquadSnapshot(0, 1),
    bots: buildBotsSnapshot(bots, 1, 0),
    lastEventText: `Squad ${LOCKED_ADMIN_NAME} staged for deployment in ${map}`,
  };
}

function createDefaultState(): SimulatorState {
  const bots = createInitialBots(4);
  const now = new Date().toISOString();
  const config: SimulatorConfig = {
    ...DEFAULT_CONFIG,
    adminName: LOCKED_ADMIN_NAME,
    defaultBotBio: LOCKED_BOT_BIO,
    pacingMode: PacingMode.FAST,
  };
  return enforceLockedIdentity({
    config,
    status: SimulationStatus.PAUSED,
    currentGlory: config.startingGlory,
    elapsedSimSeconds: 0,
    elapsedRealSeconds: 0,
    completedMatches: 0,
    completedBatches: 0,
    bots,
    logs: [
      {
        id: `log-init-${Date.now()}`,
        timestamp: now,
        simHoursElapsed: 0,
        category: LogCategory.SYSTEM,
        message: `Simulator ready · ${formatNumber(config.startingGlory)} → ${formatNumber(config.targetCap)} Glory (${formatNumber(config.gloryPerHour)}/hr)`,
        currentGlory: config.startingGlory,
      },
    ],
    liveCombat: createInitialLiveCombat(config, bots),
    lastSavedAt: now,
    autoOffNoticeDismissed: false,
  });
}

function loadStateFromStorage(): SimulatorState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<SimulatorState>;
    if (!parsed || !parsed.config || !Array.isArray(parsed.bots)) {
      return createDefaultState();
    }
    const base = createDefaultState();
    const mergedConfig: SimulatorConfig = {
      ...base.config,
      ...parsed.config,
      adminName: LOCKED_ADMIN_NAME,
      defaultBotBio: LOCKED_BOT_BIO,
      pacingMode:
        parsed.config.pacingMode === PacingMode.REALTIME
          ? PacingMode.REALTIME
          : PacingMode.FAST,
    };
    const safeStatus =
      parsed.status === SimulationStatus.RUNNING
        ? SimulationStatus.PAUSED // Safer on fresh reload: stay paused until resumed
        : parsed.status === SimulationStatus.TARGET_REACHED
          ? SimulationStatus.TARGET_REACHED
          : SimulationStatus.PAUSED;

    const mergedBots = parsed.bots
      .slice(0, MAX_BOTS)
      .map((bot) => ({ ...bot, bio: LOCKED_BOT_BIO }));
    return enforceLockedIdentity({
      ...base,
      ...parsed,
      config: mergedConfig,
      status: safeStatus,
      bots: mergedBots.length > 0 ? mergedBots : base.bots,
      logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, MAX_LOG_ENTRIES) : base.logs,
      liveCombat: parsed.liveCombat ?? createInitialLiveCombat(mergedConfig, mergedBots),
    });
  } catch {
    return createDefaultState();
  }
}

function makeLogEntry(
  category: LogCategory,
  message: string,
  currentGlory: number,
  elapsedSimSeconds: number,
  extra?: { gloryDelta?: number; map?: MapId }
): LogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    simHoursElapsed: elapsedSimSeconds / SECONDS_PER_HOUR,
    category,
    message,
    currentGlory,
    gloryDelta: extra?.gloryDelta,
    map: extra?.map,
  };
}

function determinePhase(progress: number): LiveCombatState['phase'] {
  if (progress >= 96) return 'Match Complete';
  if (progress >= 68) return 'Final Zone';
  if (progress >= 28) return 'Mid-Game Skirmish';
  return 'Drop Zone';
}

function advanceStateBySimDelta(
  prev: SimulatorState,
  simDeltaSeconds: number,
  realDeltaSeconds: number
): SimulatorState {
  if (prev.status === SimulationStatus.TARGET_REACHED) return prev;
  if (prev.currentGlory >= prev.config.targetCap) {
    return {
      ...prev,
      currentGlory: prev.config.targetCap,
      status: SimulationStatus.TARGET_REACHED,
      autoOffNoticeDismissed: false,
      lastSavedAt: new Date().toISOString(),
    };
  }

  const ratePerSecond = Math.max(0, prev.config.gloryPerHour) / SECONDS_PER_HOUR;
  const rawGloryGain = ratePerSecond * simDeltaSeconds;
  const tentativeGlory = prev.currentGlory + rawGloryGain;
  const reachedTarget = tentativeGlory >= prev.config.targetCap;
  const nextGlory = reachedTarget ? prev.config.targetCap : tentativeGlory;

  // Compute exact sim time elapsed so we freeze cleanly at the moment target hits
  const effectiveSimDelta =
    reachedTarget && ratePerSecond > 0
      ? Math.min(simDeltaSeconds, (prev.config.targetCap - prev.currentGlory) / ratePerSecond)
      : simDeltaSeconds;

  const nextElapsedSim = prev.elapsedSimSeconds + effectiveSimDelta;
  const nextElapsedReal = prev.elapsedRealSeconds + realDeltaSeconds;

  const prevMatchCount = Math.floor(prev.elapsedSimSeconds / MATCH_SIM_DURATION_SECONDS);
  const nextMatchCount = reachedTarget
    ? Math.max(prev.completedMatches + 1, Math.ceil(nextElapsedSim / MATCH_SIM_DURATION_SECONDS))
    : Math.floor(nextElapsedSim / MATCH_SIM_DURATION_SECONDS);

  const prevBatchCount = Math.floor(prev.elapsedSimSeconds / SECONDS_PER_HOUR);
  const nextBatchCount = Math.floor(nextElapsedSim / SECONDS_PER_HOUR);

  const matchGloryStep = prev.config.gloryPerHour / MATCHES_PER_HOUR;
  const newLogs: LogEntry[] = [];
  let updatedBots = prev.bots;
  let lastMap = prev.liveCombat.map;
  let lastLandmark = prev.liveCombat.landmark;

  const matchesToEmit = Math.min(10, Math.max(0, nextMatchCount - prevMatchCount));
  if (matchesToEmit > 0) {
    const activeIds = new Set(
      prev.liveCombat.bots.map((b) => b.id)
    );
    updatedBots = prev.bots.map((bot) =>
      activeIds.has(bot.id)
        ? {
            ...bot,
            matchesPlayed: bot.matchesPlayed + matchesToEmit,
            eliminations: bot.eliminations + (Math.random() > 0.65 ? 1 : 0),
          }
        : bot
    );

    for (let i = 1; i <= matchesToEmit; i++) {
      const mNum = prevMatchCount + i;
      const mMap = resolveMapForMatch(prev.config.selectedMapMode, mNum);
      lastMap = mMap;
      lastLandmark = pickLandmark(mMap, mNum);
      const isFinalMatch = reachedTarget && i === matchesToEmit;
      const approxGloryAtMatch = isFinalMatch
        ? prev.config.targetCap
        : Math.min(prev.config.targetCap, prev.currentGlory + (rawGloryGain * i) / matchesToEmit);

      newLogs.push(
        makeLogEntry(
          LogCategory.MATCH,
          `Match completed +${formatCompactGlory(matchGloryStep)} Glory | Current: ${formatNumber(approxGloryAtMatch)} · ${mMap}`,
          approxGloryAtMatch,
          nextElapsedSim,
          { gloryDelta: matchGloryStep, map: mMap }
        )
      );
    }
  }

  if (nextBatchCount > prevBatchCount) {
    const batchesDiff = nextBatchCount - prevBatchCount;
    for (let b = 1; b <= Math.min(5, batchesDiff); b++) {
      const batchIndex = prevBatchCount + b;
      newLogs.push(
        makeLogEntry(
          LogCategory.BATCH,
          `Hour ${batchIndex} batch completed (+${formatNumber(prev.config.gloryPerHour)} Glory/hr pace)`,
          nextGlory,
          nextElapsedSim,
          { gloryDelta: prev.config.gloryPerHour }
        )
      );
    }
  }

  if (reachedTarget) {
    newLogs.push(
      makeLogEntry(
        LogCategory.SYSTEM,
        `Auto-Stop triggered at ${formatNumber(prev.config.targetCap)} Glory`,
        prev.config.targetCap,
        nextElapsedSim
      )
    );
  }

  const activeMatchNumber = reachedTarget ? Math.max(1, nextMatchCount) : nextMatchCount + 1;
  const activeMap = resolveMapForMatch(prev.config.selectedMapMode, activeMatchNumber);
  const progressInMatch = reachedTarget
    ? 100
    : ((nextElapsedSim % MATCH_SIM_DURATION_SECONDS) / MATCH_SIM_DURATION_SECONDS) * 100;
  const phase = reachedTarget ? 'Match Complete' : determinePhase(progressInMatch);
  const landmark = matchesToEmit > 0 && !reachedTarget ? pickLandmark(activeMap, activeMatchNumber) : prev.liveCombat.map === activeMap ? prev.liveCombat.landmark : pickLandmark(activeMap, activeMatchNumber);

  const squadSnap = buildSquadSnapshot(progressInMatch, activeMatchNumber);
  const botsSnap = buildBotsSnapshot(updatedBots, activeMatchNumber, progressInMatch);
  const eliminatedCount = botsSnap.filter((b) => !b.alive).length;

  let eventText = prev.liveCombat.lastEventText;
  if (reachedTarget) {
    eventText = `Target Reached (${formatNumber(prev.config.targetCap)} Glory) — Simulation Stopped`;
  } else if (phase === 'Drop Zone') {
    eventText = `${LOCKED_ADMIN_NAME} squad landing at ${landmark} (${activeMap})`;
  } else if (phase === 'Mid-Game Skirmish') {
    eventText = `${LOCKED_ADMIN_NAME} engaging bots near ${landmark} · ${eliminatedCount}/4 knocked`;
  } else if (phase === 'Final Zone') {
    eventText = `Final safe zone closing at ${landmark} · ${eliminatedCount}/4 bots eliminated`;
  } else {
    eventText = `Booyah! Securing +${formatCompactGlory(matchGloryStep)} Glory in ${lastMap}`;
  }

  const combinedLogs = newLogs.length > 0
    ? [...newLogs.reverse(), ...prev.logs].slice(0, MAX_LOG_ENTRIES)
    : prev.logs;

  return {
    ...prev,
    status: reachedTarget ? SimulationStatus.TARGET_REACHED : prev.status,
    currentGlory: nextGlory,
    elapsedSimSeconds: nextElapsedSim,
    elapsedRealSeconds: nextElapsedReal,
    completedMatches: nextMatchCount,
    completedBatches: Math.max(prev.completedBatches, nextBatchCount),
    bots: updatedBots,
    logs: combinedLogs,
    liveCombat: {
      map: reachedTarget ? lastMap : activeMap,
      landmark: reachedTarget ? lastLandmark : landmark,
      phase,
      matchProgress: progressInMatch,
      matchNumber: activeMatchNumber,
      squad: squadSnap,
      bots: botsSnap,
      lastEventText: eventText,
    },
    lastSavedAt: new Date().toISOString(),
    autoOffNoticeDismissed: reachedTarget ? false : prev.autoOffNoticeDismissed,
  };
}

export function useGlorySimulator() {
  const [state, setState] = useState<SimulatorState>(() => loadStateFromStorage());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Persist to localStorage whenever state updates (always enforcing locked identity fields)
  useEffect(() => {
    try {
      const sanitized = enforceLockedIdentity(state);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore quota errors in restricted webviews
    }
  }, [state]);

  // Simulation loop
  useEffect(() => {
    if (state.status !== SimulationStatus.RUNNING) {
      return;
    }

    const timerId = window.setInterval(() => {
      setState((prev) => {
        if (prev.status !== SimulationStatus.RUNNING) return prev;
        const realDelta = TICK_INTERVAL_MS / 1000;
        const simDelta =
          prev.config.pacingMode === PacingMode.FAST
            ? realDelta * FAST_MODE_MULTIPLIER
            : realDelta;
        return advanceStateBySimDelta(prev, simDelta, realDelta);
      });
    }, TICK_INTERVAL_MS);

    return () => window.clearInterval(timerId);
  }, [state.status]);

  const toggleRunning = useCallback(() => {
    setState((prev) => {
      if (prev.status === SimulationStatus.RUNNING) {
        return {
          ...prev,
          status: SimulationStatus.PAUSED,
          logs: [
            makeLogEntry(
              LogCategory.SYSTEM,
              `Simulation paused at ${formatNumber(prev.currentGlory)} Glory`,
              prev.currentGlory,
              prev.elapsedSimSeconds
            ),
            ...prev.logs,
          ].slice(0, MAX_LOG_ENTRIES),
          lastSavedAt: new Date().toISOString(),
        };
      }

      if (prev.currentGlory >= prev.config.targetCap) {
        return {
          ...prev,
          status: SimulationStatus.TARGET_REACHED,
          autoOffNoticeDismissed: false,
          lastSavedAt: new Date().toISOString(),
        };
      }

      const activeBotsCount = prev.bots.filter((b) => b.active).length;
      if (activeBotsCount === 0) {
        showToast('Activate at least 1 bot in Guild Manager before starting');
        return prev;
      }

      return {
        ...prev,
        status: SimulationStatus.RUNNING,
        autoOffNoticeDismissed: false,
        logs: [
          makeLogEntry(
            LogCategory.SYSTEM,
            `Simulation started (${prev.config.pacingMode === PacingMode.FAST ? 'Fast 1 min = 1 hr' : 'Real-Time'} · ${formatNumber(prev.config.gloryPerHour)}/hr)`,
            prev.currentGlory,
            prev.elapsedSimSeconds,
            { map: prev.liveCombat.map }
          ),
          ...prev.logs,
        ].slice(0, MAX_LOG_ENTRIES),
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, [showToast]);

  const resetToStarting = useCallback(() => {
    setState((prev) => {
      const resetGlory = prev.config.startingGlory;
      const lockedConfig: SimulatorConfig = {
        ...prev.config,
        adminName: LOCKED_ADMIN_NAME,
        defaultBotBio: LOCKED_BOT_BIO,
      };
      const lockedBots = prev.bots.map((bot) => ({ ...bot, bio: LOCKED_BOT_BIO }));
      const combat = createInitialLiveCombat(lockedConfig, lockedBots);
      return enforceLockedIdentity({
        ...prev,
        config: lockedConfig,
        bots: lockedBots,
        status: SimulationStatus.PAUSED,
        currentGlory: resetGlory,
        elapsedSimSeconds: 0,
        elapsedRealSeconds: 0,
        completedMatches: 0,
        completedBatches: 0,
        logs: [
          makeLogEntry(
            LogCategory.SYSTEM,
            `Reset to ${formatNumber(resetGlory)} Glory · Target Cap: ${formatNumber(lockedConfig.targetCap)}`,
            resetGlory,
            0
          ),
        ],
        liveCombat: combat,
        autoOffNoticeDismissed: false,
        lastSavedAt: new Date().toISOString(),
      });
    });
    showToast('Reset to starting Glory');
  }, [showToast]);

  const simulateQuickMatch = useCallback(() => {
    setState((prev) => {
      if (prev.status === SimulationStatus.TARGET_REACHED || prev.currentGlory >= prev.config.targetCap) {
        showToast(`Target already reached (${formatNumber(prev.config.targetCap)} Glory)`);
        return prev;
      }
      const next = advanceStateBySimDelta(prev, MATCH_SIM_DURATION_SECONDS, 6);
      return next;
    });
  }, [showToast]);

  const simulateQuickHourBatch = useCallback(() => {
    setState((prev) => {
      if (prev.status === SimulationStatus.TARGET_REACHED || prev.currentGlory >= prev.config.targetCap) {
        showToast(`Target already reached (${formatNumber(prev.config.targetCap)} Glory)`);
        return prev;
      }
      const next = advanceStateBySimDelta(prev, SECONDS_PER_HOUR, 60);
      return next;
    });
  }, [showToast]);

  const updateConfig = useCallback((patch: Partial<SimulatorConfig>) => {
    setState((prev) => {
      const nextConfig: SimulatorConfig = {
        ...prev.config,
        ...patch,
        adminName: LOCKED_ADMIN_NAME,
        defaultBotBio: LOCKED_BOT_BIO,
      };
      let nextGlory = prev.currentGlory;
      let nextStatus = prev.status;

      // Keep starting glory bounded sensibly
      if (nextConfig.startingGlory < 0) nextConfig.startingGlory = 0;
      if (nextConfig.targetCap <= nextConfig.startingGlory) {
        nextConfig.targetCap = nextConfig.startingGlory + 1000;
      }
      if (nextConfig.gloryPerHour < 1) nextConfig.gloryPerHour = 1;

      // If startingGlory changed while untouched at 0 elapsed, sync currentGlory
      if (
        patch.startingGlory !== undefined &&
        prev.elapsedSimSeconds === 0 &&
        prev.status !== SimulationStatus.RUNNING
      ) {
        nextGlory = nextConfig.startingGlory;
      }

      if (nextGlory >= nextConfig.targetCap) {
        nextGlory = nextConfig.targetCap;
        nextStatus = SimulationStatus.TARGET_REACHED;
      } else if (nextStatus === SimulationStatus.TARGET_REACHED && patch.targetCap !== undefined) {
        nextStatus = SimulationStatus.PAUSED;
      }

      const nextMap =
        patch.selectedMapMode !== undefined
          ? resolveMapForMatch(nextConfig.selectedMapMode, prev.liveCombat.matchNumber)
          : prev.liveCombat.map;

      return enforceLockedIdentity({
        ...prev,
        config: nextConfig,
        currentGlory: nextGlory,
        status: nextStatus,
        liveCombat: {
          ...prev.liveCombat,
          map: nextMap,
          landmark:
            patch.selectedMapMode !== undefined
              ? pickLandmark(nextMap, prev.liveCombat.matchNumber)
              : prev.liveCombat.landmark,
          squad: buildSquadSnapshot(
            prev.liveCombat.matchProgress,
            prev.liveCombat.matchNumber
          ),
        },
        lastSavedAt: new Date().toISOString(),
      });
    });
  }, []);

  const setPacingMode = useCallback(
    (mode: PacingMode) => {
      updateConfig({ pacingMode: mode });
      showToast(mode === PacingMode.FAST ? 'Fast Mode: 1 min = 1 hour' : 'Real-Time pacing enabled');
    },
    [updateConfig, showToast]
  );

  const addBot = useCallback(() => {
    setState((prev) => {
      if (prev.bots.length >= MAX_BOTS) {
        showToast(`Guild bot limit reached (${MAX_BOTS} max)`);
        return prev;
      }
      const bot = createNextBot(prev.bots.length);
      const nextBots = [...prev.bots, bot];
      return enforceLockedIdentity({
        ...prev,
        bots: nextBots,
        logs: [
          makeLogEntry(
            LogCategory.SYSTEM,
            `Added ${bot.name} (Bio: ${LOCKED_BOT_BIO}) · ${nextBots.length}/${MAX_BOTS} bots`,
            prev.currentGlory,
            prev.elapsedSimSeconds
          ),
          ...prev.logs,
        ].slice(0, MAX_LOG_ENTRIES),
        lastSavedAt: new Date().toISOString(),
      });
    });
  }, [showToast]);

  const removeBot = useCallback((id: string) => {
    setState((prev) => {
      if (prev.bots.length <= 1) {
        showToast('Keep at least 1 bot in guild');
        return prev;
      }
      const nextBots = prev.bots.filter((b) => b.id !== id);
      return enforceLockedIdentity({
        ...prev,
        bots: nextBots,
        liveCombat: {
          ...prev.liveCombat,
          bots: buildBotsSnapshot(nextBots, prev.liveCombat.matchNumber, prev.liveCombat.matchProgress),
        },
        lastSavedAt: new Date().toISOString(),
      });
    });
  }, [showToast]);

  const toggleBotActive = useCallback((id: string) => {
    setState((prev) => {
      const nextBots = prev.bots.map((b) => (b.id === id ? { ...b, active: !b.active } : b));
      return enforceLockedIdentity({
        ...prev,
        bots: nextBots,
        liveCombat: {
          ...prev.liveCombat,
          bots: buildBotsSnapshot(nextBots, prev.liveCombat.matchNumber, prev.liveCombat.matchProgress),
        },
        lastSavedAt: new Date().toISOString(),
      });
    });
  }, []);

  const updateBot = useCallback((id: string, patch: Partial<BotUnit>) => {
    setState((prev) => {
      const nextBots = prev.bots.map((b) =>
        b.id === id ? { ...b, ...patch, bio: LOCKED_BOT_BIO } : b
      );
      return enforceLockedIdentity({
        ...prev,
        bots: nextBots,
        lastSavedAt: new Date().toISOString(),
      });
    });
  }, []);

  const resetBotsToDefault = useCallback(() => {
    setState((prev) => {
      const fresh = createInitialBots(4);
      return enforceLockedIdentity({
        ...prev,
        bots: fresh,
        liveCombat: {
          ...prev.liveCombat,
          bots: buildBotsSnapshot(fresh, prev.liveCombat.matchNumber, prev.liveCombat.matchProgress),
        },
        lastSavedAt: new Date().toISOString(),
      });
    });
    showToast('Bots reset to 4 active defaults');
  }, [showToast]);

  const clearLogs = useCallback(() => {
    setState((prev) => ({
      ...prev,
      logs: [
        makeLogEntry(
          LogCategory.SYSTEM,
          `Log history cleared · Current: ${formatNumber(prev.currentGlory)} Glory`,
          prev.currentGlory,
          prev.elapsedSimSeconds
        ),
      ],
      lastSavedAt: new Date().toISOString(),
    }));
    showToast('Logs cleared');
  }, [showToast]);

  const dismissAutoOffNotice = useCallback(() => {
    setState((prev) => ({ ...prev, autoOffNoticeDismissed: true }));
  }, []);

  const exportCsv = useCallback(() => {
    const csv = buildCsvReport(state);
    const filename = `dev-glory-${state.config.guildUid || 'guild'}-${Math.round(state.currentGlory)}.csv`;
    triggerCsvDownload(filename, csv);
    showToast('CSV summary exported');
  }, [state, showToast]);

  const copySummary = useCallback(async () => {
    const text = buildClipboardSummary(state);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Summary copied to clipboard');
    } catch {
      // Fallback textarea copy
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      showToast('Summary copied to clipboard');
    }
  }, [state, showToast]);

  const metrics = useMemo(() => {
    const totalGoalSpan = Math.max(0, state.config.targetCap);
    const overallProgressPct =
      totalGoalSpan > 0 ? Math.min(100, Math.max(0, (state.currentGlory / totalGoalSpan) * 100)) : 100;

    const sessionSpan = Math.max(1, state.config.targetCap - state.config.startingGlory);
    const sessionProgressPct = Math.min(
      100,
      Math.max(0, ((state.currentGlory - state.config.startingGlory) / sessionSpan) * 100)
    );

    const remainingGlory = Math.max(0, state.config.targetCap - state.currentGlory);
    const activeBotsCount = state.bots.filter((b) => b.active).length;

    return {
      overallProgressPct,
      sessionProgressPct,
      remainingGlory,
      activeBotsCount,
      totalBotsCount: state.bots.length,
    };
  }, [state]);

  return {
    state,
    metrics,
    toastMessage,
    toggleRunning,
    resetToStarting,
    simulateQuickMatch,
    simulateQuickHourBatch,
    updateConfig,
    setPacingMode,
    addBot,
    removeBot,
    toggleBotActive,
    updateBot,
    resetBotsToDefault,
    clearLogs,
    dismissAutoOffNotice,
    exportCsv,
    copySummary,
  };
}
