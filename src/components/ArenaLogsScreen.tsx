import { useMemo, useState } from 'react';
import {
  ClipboardCopy,
  Crosshair,
  Download,
  FastForward,
  MapPin,
  Shield,
  StepForward,
  Trash2,
} from 'lucide-react';
import { MAP_CATALOG, MAP_ORDER, MATCHES_PER_HOUR } from '../constants/maps';
import {
  LogCategory,
  MapId,
  SimulationStatus,
  SimulatorConfig,
  SimulatorState,
} from '../types/simulator';
import {
  formatClockTime,
  formatCompactGlory,
  formatNumber,
} from '../utils/formatters';
import { TacticalImage } from './TacticalImage';

interface ArenaLogsScreenProps {
  state: SimulatorState;
  onUpdateConfig: (patch: Partial<SimulatorConfig>) => void;
  onQuickMatch: () => void;
  onQuickHourBatch: () => void;
  onClearLogs: () => void;
  onExportCsv: () => void;
  onCopySummary: () => void;
}

type LogFilter = 'ALL' | LogCategory;

export function ArenaLogsScreen({
  state,
  onUpdateConfig,
  onQuickMatch,
  onQuickHourBatch,
  onClearLogs,
  onExportCsv,
  onCopySummary,
}: ArenaLogsScreenProps) {
  const { config, liveCombat, logs, status } = state;
  const [logFilter, setLogFilter] = useState<LogFilter>('ALL');

  const isRunning = status === SimulationStatus.RUNNING;
  const isReached = status === SimulationStatus.TARGET_REACHED;
  const mapInfo = MAP_CATALOG[liveCombat.map];
  const matchDelta = config.gloryPerHour / MATCHES_PER_HOUR;

  const filteredLogs = useMemo(() => {
    if (logFilter === 'ALL') return logs;
    return logs.filter((entry) => entry.category === logFilter);
  }, [logs, logFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Live Arena & Logs
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Real-time feed of 1 squad ({config.adminName || 'dev ff'}) vs 4 active bots rotating across Bermuda, Purgatory, Kalahari, and Alpine.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onQuickMatch}
            disabled={isReached}
            className="min-h-[42px] px-3.5 rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <StepForward className="h-3.5 w-3.5" />
            +1 Match (+{formatCompactGlory(matchDelta)})
          </button>
          <button
            type="button"
            onClick={onQuickHourBatch}
            disabled={isReached}
            className="min-h-[42px] px-3.5 rounded-xl border border-white/[0.1] bg-[#131720] text-slate-200 hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <FastForward className="h-3.5 w-3.5 text-amber-400" />
            +1h Batch
          </button>
        </div>
      </div>

      {/* Active Map Banner + Live Match Progress */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131720]">
        <div className="absolute inset-0">
          <TacticalImage
            src={mapInfo.image}
            alt={`${liveCombat.map} battle map`}
            className="h-full w-full object-cover object-center opacity-55 transition-opacity duration-300"
            fallbackLabel={liveCombat.map}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1118] via-[#0D1118]/78 to-[#0D1118]/45" />
        </div>

        <div className="relative z-10 p-5 sm:p-6 space-y-5">
          {/* Map Meta & Selector */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                  <MapPin className="h-3.5 w-3.5" />
                  {liveCombat.map}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>{liveCombat.landmark}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Match #{liveCombat.matchNumber}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-slate-400">{mapInfo.terrain}</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {liveCombat.phase}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">{liveCombat.lastEventText}</p>
            </div>

            {/* Map Mode Selector Buttons */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0D11]/85 border border-white/[0.08] overflow-x-auto max-w-full">
              {(['AUTO', ...MAP_ORDER] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateConfig({ selectedMapMode: m })}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    config.selectedMapMode === m
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m === 'AUTO' ? 'Auto Rotate' : m}
                </button>
              ))}
            </div>
          </div>

          {/* Match Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>{isRunning ? 'Live Match Progress' : isReached ? 'Session Complete' : 'Match Staged'}</span>
              <span className="font-mono tabular-nums">{Math.round(liveCombat.matchProgress)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.1]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-600 to-amber-400 transition-transform duration-200 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0.01, liveCombat.matchProgress / 100)})`,
                }}
              />
            </div>
          </div>

          {/* Live Combat Feed Grid: 1 Squad vs 4 Bots */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Squad Side */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0D11]/80 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white inline-flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-amber-400" />
                  Squad 1 · {config.adminName || 'dev ff'}
                </span>
                <span className="font-mono tabular-nums text-emerald-400">4 / 4 Alive</span>
              </div>

              <div className="space-y-2.5">
                {liveCombat.squad.map((unit) => (
                  <div key={unit.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-100 truncate">
                        {unit.name}
                        <span className="text-slate-500 font-normal ml-2">{unit.role}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-300 shrink-0 ml-2">
                        {unit.eliminations} K · {unit.hp} HP
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-transform duration-300 origin-left"
                        style={{ transform: `scaleX(${unit.hp / 100})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bots Side */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0D11]/80 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white inline-flex items-center gap-1.5">
                  <Crosshair className="h-3.5 w-3.5 text-rose-400" />
                  Bots · {config.defaultBotBio || 'Dev Glory'}
                </span>
                <span className="font-mono tabular-nums text-amber-400">
                  {liveCombat.bots.filter((b) => b.alive).length} / {liveCombat.bots.length} Standing
                </span>
              </div>

              <div className="space-y-2.5">
                {liveCombat.bots.map((bot) => (
                  <div key={bot.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-medium truncate ${
                          bot.alive ? 'text-slate-200' : 'text-slate-500 line-through'
                        }`}
                      >
                        {bot.name}
                      </span>
                      <span
                        className={`font-mono tabular-nums shrink-0 ml-2 ${
                          bot.alive ? 'text-slate-400' : 'text-rose-400'
                        }`}
                      >
                        {bot.alive ? `${bot.hp} HP` : 'Eliminated'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className={`h-full rounded-full transition-transform duration-300 origin-left ${
                          bot.alive ? 'bg-amber-500/85' : 'bg-rose-500/40'
                        }`}
                        style={{ transform: `scaleX(${bot.hp / 100})` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Log History Section */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#131720] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-display text-xl font-bold text-white">Log History</h2>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0D11] border border-white/[0.06]">
              {(
                [
                  { id: 'ALL', label: 'All' },
                  { id: LogCategory.MATCH, label: 'Matches' },
                  { id: LogCategory.BATCH, label: 'Batches' },
                  { id: LogCategory.SYSTEM, label: 'System' },
                ] as { id: LogFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLogFilter(tab.id)}
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    logFilter === tab.id
                      ? 'bg-[#1E2532] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={onExportCsv}
              className="min-h-[38px] px-3 rounded-lg border border-white/[0.09] bg-[#0B0D11] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={onCopySummary}
              className="min-h-[38px] px-3 rounded-lg border border-white/[0.09] bg-[#0B0D11] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              Copy
            </button>
            <button
              type="button"
              onClick={onClearLogs}
              className="min-h-[38px] px-3 rounded-lg border border-white/[0.09] bg-[#0B0D11] text-xs font-medium text-slate-400 hover:text-rose-400 hover:border-rose-500/35 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No log entries match this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06] max-h-[380px] overflow-y-auto pr-1">
            {filteredLogs.map((entry) => (
              <div
                key={entry.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <span className="font-mono tabular-nums text-xs text-slate-500 shrink-0 w-[64px]">
                    {formatClockTime(entry.timestamp)}
                  </span>
                  <span
                    className={`text-xs font-medium shrink-0 w-[62px] ${
                      entry.category === LogCategory.MATCH
                        ? 'text-emerald-400'
                        : entry.category === LogCategory.BATCH
                          ? 'text-amber-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {entry.category === LogCategory.MATCH
                      ? 'Match'
                      : entry.category === LogCategory.BATCH
                        ? 'Batch'
                        : 'System'}
                  </span>
                  <p className="text-sm text-slate-200 leading-snug break-words">
                    {entry.message}
                  </p>
                </div>

                <span className="font-mono tabular-nums text-xs text-slate-400 shrink-0 pl-[138px] sm:pl-0">
                  {formatNumber(entry.currentGlory)} Glory
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
