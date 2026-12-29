import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  StepForward,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { ASSETS, MATCHES_PER_HOUR } from '../constants/maps';
import {
  ActiveTab,
  PacingMode,
  SimulationStatus,
  SimulatorConfig,
  SimulatorState,
} from '../types/simulator';
import {
  formatCompactGlory,
  formatClockTime,
  formatEtaHours,
  formatNumber,
  formatRealEta,
  formatSimDuration,
} from '../utils/formatters';
import { TacticalImage } from './TacticalImage';
import { BrandLogo } from './BrandLogo';

interface DashboardScreenProps {
  state: SimulatorState;
  metrics: {
    overallProgressPct: number;
    sessionProgressPct: number;
    remainingGlory: number;
    activeBotsCount: number;
    totalBotsCount: number;
  };
  onToggleRunning: () => void;
  onReset: () => void;
  onSetPacingMode: (mode: PacingMode) => void;
  onUpdateConfig: (patch: Partial<SimulatorConfig>) => void;
  onQuickMatch: () => void;
  onQuickHourBatch: () => void;
  onExportCsv: () => void;
  onCopySummary: () => void;
  onNavigate: (tab: ActiveTab) => void;
}

export function DashboardScreen({
  state,
  metrics,
  onToggleRunning,
  onReset,
  onSetPacingMode,
  onUpdateConfig,
  onQuickMatch,
  onQuickHourBatch,
  onExportCsv,
  onCopySummary,
  onNavigate,
}: DashboardScreenProps) {
  const { config, status, currentGlory, elapsedSimSeconds, completedMatches, logs } = state;
  const isRunning = status === SimulationStatus.RUNNING;
  const isReached = status === SimulationStatus.TARGET_REACHED;
  const matchDelta = config.gloryPerHour / MATCHES_PER_HOUR;

  const statusMeta = isReached
    ? { label: 'Target Reached', textClass: 'text-amber-400', Icon: CheckCircle2 }
    : isRunning
      ? { label: 'Running (On)', textClass: 'text-emerald-400', Icon: Play }
      : { label: 'Paused (Off)', textClass: 'text-slate-400', Icon: Pause };

  const recentLogs = logs.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Hero Banner with Single Focal Glory Counter */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131720]">
        <div className="absolute inset-0">
          <TacticalImage
            src={ASSETS.dashboardHero}
            alt="Tactical squad overlooking battleground at dusk"
            className="h-full w-full object-cover object-center opacity-55"
            fallbackLabel="dev Glory"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F131B] via-[#0F131B]/82 to-[#0F131B]/55" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F131B]/95 via-[#0F131B]/70 to-transparent" />
        </div>

        <div className="relative z-10 p-5 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center gap-4">
                <BrandLogo
                  sizeClass="h-16 w-16 sm:h-[76px] sm:w-[76px]"
                  showBarText={true}
                  alt="Dev Glory logo"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium">
                    <span className={`inline-flex items-center gap-1.5 ${statusMeta.textClass}`}>
                      <statusMeta.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {statusMeta.label}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-300">
                      UID {config.guildUid || 'Unset'}
                    </span>
                    <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
                    <span className="text-slate-400 hidden sm:inline">Offline Mode</span>
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
                    {config.guildName || 'Dev Glory'}
                  </h1>
                </div>
              </div>

              {/* Focal Glory Counter */}
              <div className="pt-1">
                <p className="text-xs font-medium text-slate-400 mb-1">Current Glory</p>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono tabular-nums text-4xl sm:text-5xl lg:text-[54px] font-semibold leading-none tracking-tight text-white">
                    {formatNumber(currentGlory)}
                  </span>
                  <span className="font-mono tabular-nums text-lg sm:text-2xl text-slate-400">
                    / {formatNumber(config.targetCap)}
                  </span>
                  <span className="font-mono tabular-nums text-sm font-medium text-amber-400">
                    {metrics.overallProgressPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Action Cluster on Hero */}
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 lg:min-w-[230px]">
              <button
                type="button"
                onClick={isReached ? onReset : onToggleRunning}
                className={`min-h-[48px] px-5 py-2.5 rounded-xl font-medium text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  isReached
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : isRunning
                      ? 'bg-[#1E2532] text-white border border-white/15 hover:bg-[#273041]'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                }`}
              >
                {isReached ? (
                  <>
                    <RotateCcw className="h-4 w-4 shrink-0" />
                    Reset to {formatNumber(config.startingGlory)}
                  </>
                ) : isRunning ? (
                  <>
                    <Pause className="h-4 w-4 shrink-0" />
                    Stop Simulation
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 shrink-0 fill-current" />
                    Start Simulation
                  </>
                )}
              </button>

              {!isReached && (
                <button
                  type="button"
                  onClick={onReset}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/[0.06] border border-white/[0.09] text-slate-200 hover:bg-white/[0.1] text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  Reset to {formatNumber(config.startingGlory)}
                </button>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-6 space-y-2.5">
            <div className="h-3 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-600 via-amber-500 to-amber-300 transition-transform duration-300 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0.005, metrics.overallProgressPct / 100)})`,
                }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-mono tabular-nums text-amber-300">
                  {formatNumber(config.gloryPerHour)} Glory / hour
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>Squad: 1 ({config.adminName || 'dev ff'})</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>
                  Bots: {metrics.activeBotsCount} ({config.defaultBotBio || 'Dev Glory'})
                </span>
              </div>
              <span className="font-mono tabular-nums text-slate-400">
                Start {formatNumber(config.startingGlory)} → Cap {formatNumber(config.targetCap)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#131720] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Time Elapsed</p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-white">
            {formatSimDuration(elapsedSimSeconds)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Simulated cycle time
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#131720] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">
            ETA to {formatCompactGlory(config.targetCap)}
          </p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-amber-400">
            {formatEtaHours(metrics.remainingGlory, config.gloryPerHour)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {config.pacingMode === PacingMode.FAST
              ? `Real wait: ${formatRealEta(metrics.remainingGlory, config.gloryPerHour, PacingMode.FAST)}`
              : 'At real-time pace'}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#131720] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Matches Completed</p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-white">
            {formatNumber(completedMatches)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            +{formatCompactGlory(matchDelta)} Glory / match
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#131720] p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-400">Remaining Glory</p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-white">
            {formatNumber(metrics.remainingGlory)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isReached ? 'Auto-OFF triggered' : 'Auto-OFF at target cap'}
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace: Controls + Activity Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Simulation Controls Panel */}
        <section className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#131720] p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Simulation Controls</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Switch pacing speed, hourly Glory rate, or run instant match cycles.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              Auto-OFF Enabled
            </span>
          </div>

          {/* Pacing Mode Toggle */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300 block">
              Pacing Mode
            </label>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#0B0D11] p-1 border border-white/[0.06]">
              <button
                type="button"
                onClick={() => onSetPacingMode(PacingMode.FAST)}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  config.pacingMode === PacingMode.FAST
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FastForward className="h-3.5 w-3.5 shrink-0" />
                Fast (1m = 1h)
              </button>
              <button
                type="button"
                onClick={() => onSetPacingMode(PacingMode.REALTIME)}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  config.pacingMode === PacingMode.REALTIME
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                Real-Time
              </button>
            </div>
          </div>

          {/* Rate Preset Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-300">
                Glory Rate per Hour
              </label>
              <span className="font-mono tabular-nums text-xs text-slate-500">
                Current: {formatNumber(config.gloryPerHour)} / hr
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateConfig({ gloryPerHour: 10000 })}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium font-mono tabular-nums whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  config.gloryPerHour === 10000
                    ? 'border-amber-500/60 bg-amber-500/12 text-amber-300'
                    : 'border-white/[0.08] bg-[#0B0D11] text-slate-300 hover:border-white/20'
                }`}
              >
                10,000 / hour (1k match)
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ gloryPerHour: 10 })}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium font-mono tabular-nums whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  config.gloryPerHour === 10
                    ? 'border-amber-500/60 bg-amber-500/12 text-amber-300'
                    : 'border-white/[0.08] bg-[#0B0D11] text-slate-300 hover:border-white/20'
                }`}
              >
                10 / hour (~1,000h ETA)
              </button>
            </div>
          </div>

          {/* Instant Cycle Triggers */}
          <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
            <p className="text-xs font-medium text-slate-400">Manual Cycle Step</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onQuickMatch}
                disabled={isReached}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-white/[0.09] bg-[#1A1F2B] text-slate-100 hover:bg-[#222938] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <StepForward className="h-4 w-4 text-amber-400 shrink-0" />
                Run +1 Match (+{formatCompactGlory(matchDelta)})
              </button>
              <button
                type="button"
                onClick={onQuickHourBatch}
                disabled={isReached}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-white/[0.09] bg-[#1A1F2B] text-slate-100 hover:bg-[#222938] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <FastForward className="h-4 w-4 text-amber-400 shrink-0" />
                Run +1h Batch (+{formatCompactGlory(config.gloryPerHour)})
              </button>
            </div>
          </div>

          {/* Export Summary Row */}
          <div className="pt-4 border-t border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onExportCsv}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-white/[0.09] bg-[#0B0D11] text-slate-200 hover:bg-white/[0.05] text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <Download className="h-4 w-4 text-slate-400 shrink-0" />
              Export Summary (CSV)
            </button>
            <button
              type="button"
              onClick={onCopySummary}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-white/[0.09] bg-[#0B0D11] text-slate-200 hover:bg-white/[0.05] text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <ClipboardCopy className="h-4 w-4 text-slate-400 shrink-0" />
              Copy to Clipboard
            </button>
          </div>
        </section>

        {/* Right Column: Recent Activity & Arena Quick Link */}
        <section className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#131720] p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Recent Match Logs</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Active map: {state.liveCombat.map} · {state.liveCombat.landmark}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('arena')}
              className="min-h-[40px] px-2.5 text-xs font-medium text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Open Arena
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-white/[0.06] flex-1">
            {recentLogs.map((entry) => (
              <div key={entry.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-medium ${
                      entry.category === 'MATCH'
                        ? 'text-emerald-400'
                        : entry.category === 'BATCH'
                          ? 'text-amber-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {entry.category === 'MATCH'
                      ? 'Match'
                      : entry.category === 'BATCH'
                        ? 'Hourly Batch'
                        : 'System'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {formatClockTime(entry.timestamp)}
                  </span>
                </div>
                <p className="text-sm text-slate-200 leading-snug">{entry.message}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              Guild setup: {metrics.totalBotsCount} / 20 bots
            </span>
            <button
              type="button"
              onClick={() => onNavigate('manager')}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-white/[0.09] bg-[#0B0D11] text-xs font-medium text-slate-200 hover:bg-white/[0.06] whitespace-nowrap transition-colors"
            >
              Manage Bots & UID
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
