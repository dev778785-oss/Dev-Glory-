import { useState } from 'react';
import {
  CheckCircle2,
  LayoutDashboard,
  Pause,
  Play,
  RotateCcw,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { ActiveTab, SimulationStatus } from './types/simulator';
import { useGlorySimulator } from './hooks/useGlorySimulator';
import { BrandLogo } from './components/BrandLogo';
import { DashboardScreen } from './components/DashboardScreen';
import { GuildManagerScreen } from './components/GuildManagerScreen';
import { ArenaLogsScreen } from './components/ArenaLogsScreen';
import { formatNumber } from './utils/formatters';

const NAV_ITEMS: { id: ActiveTab; label: string; shortLabel: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', Icon: LayoutDashboard },
  { id: 'manager', label: 'Guild Manager', shortLabel: 'Manager', Icon: Users },
  { id: 'arena', label: 'Live Arena', shortLabel: 'Arena', Icon: Swords },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const sim = useGlorySimulator();
  const { state, metrics, toastMessage } = sim;

  const isRunning = state.status === SimulationStatus.RUNNING;
  const isReached = state.status === SimulationStatus.TARGET_REACHED;

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F1F5F9] flex flex-col">
      {/* Desktop 3-Zone Top Bar / Compact Mobile Top Bar */}
      <header className="sticky top-0 z-30 h-[56px] md:h-[64px] border-b border-white/[0.08] bg-[#0B0D11]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 md:gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="inline-flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md"
          >
            <BrandLogo sizeClass="h-8 w-8 md:h-9 md:w-9" showBarText={false} className="rounded-lg" />
            Dev Glory
          </button>

          {/* Zone 2: Clean single-line text nav (desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm ${
                    active
                      ? 'text-white border-amber-500'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={isReached ? sim.resetToStarting : sim.toggleRunning}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isReached
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : isRunning
                    ? 'bg-[#1D2432] text-white border border-white/15 hover:bg-[#273042]'
                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              }`}
            >
              {isReached ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </>
              ) : isRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content Canvas */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5 pb-24 md:py-8 space-y-5">
        {/* Auto-OFF Target Reached Notification Banner */}
        {isReached && !state.autoOffNoticeDismissed && (
          <div
            role="status"
            aria-live="polite"
            className="animate-banner-in rounded-xl border border-amber-500/45 bg-amber-500/12 px-4 py-3.5 flex items-start sm:items-center justify-between gap-3"
          >
            <div className="flex items-start sm:items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <p className="text-sm font-semibold text-amber-200">
                  Target Reached ({formatNumber(state.config.targetCap)} Glory) - Stopped
                </p>
                <p className="text-xs text-amber-100/75 mt-0.5">
                  Auto-OFF froze the simulation and timer cleanly. Export your summary or reset to run another cycle.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={sim.dismissAutoOffNotice}
              aria-label="Dismiss target reached banner"
              className="min-h-[36px] min-w-[36px] rounded-lg text-amber-200/80 hover:text-white hover:bg-white/10 inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardScreen
            state={state}
            metrics={metrics}
            onToggleRunning={sim.toggleRunning}
            onReset={sim.resetToStarting}
            onSetPacingMode={sim.setPacingMode}
            onUpdateConfig={sim.updateConfig}
            onQuickMatch={sim.simulateQuickMatch}
            onQuickHourBatch={sim.simulateQuickHourBatch}
            onExportCsv={sim.exportCsv}
            onCopySummary={sim.copySummary}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'manager' && (
          <GuildManagerScreen
            state={state}
            metrics={metrics}
            onUpdateConfig={sim.updateConfig}
            onAddBot={sim.addBot}
            onRemoveBot={sim.removeBot}
            onToggleBotActive={sim.toggleBotActive}
            onUpdateBot={sim.updateBot}
            onResetBots={sim.resetBotsToDefault}
          />
        )}

        {activeTab === 'arena' && (
          <ArenaLogsScreen
            state={state}
            onUpdateConfig={sim.updateConfig}
            onQuickMatch={sim.simulateQuickMatch}
            onQuickHourBatch={sim.simulateQuickHourBatch}
            onClearLogs={sim.clearLogs}
            onExportCsv={sim.exportCsv}
            onCopySummary={sim.copySummary}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-white/[0.06] py-5">
        <div className="mx-auto max-w-6xl px-6 flex items-center justify-between text-xs text-slate-500">
          <span>Dev Glory · com.devglory.simulator</span>
          <span>Offline Local Simulation · Saved automatically</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#0B0D11]/92 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus-visible:outline-none ${
                  active ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <item.Icon className="h-5 w-5" aria-hidden="true" />
                <span className="whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Subtle Floating Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl border border-white/[0.12] bg-[#181E29] px-4 py-2.5 text-xs font-medium text-white shadow-xl shadow-black/40 whitespace-nowrap animate-banner-in"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
