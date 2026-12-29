import { useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Lock,
  Plus,
  Power,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import {
  LOCKED_ADMIN_NAME,
  LOCKED_BOT_BIO,
  MAX_BOTS,
  SQUAD_ROLES,
} from '../constants/maps';
import { BotUnit, SimulatorConfig, SimulatorState } from '../types/simulator';
import { formatNumber } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';

interface GuildManagerScreenProps {
  state: SimulatorState;
  metrics: {
    activeBotsCount: number;
    totalBotsCount: number;
  };
  onUpdateConfig: (patch: Partial<SimulatorConfig>) => void;
  onAddBot: () => void;
  onRemoveBot: (id: string) => void;
  onToggleBotActive: (id: string) => void;
  onUpdateBot: (id: string, patch: Partial<BotUnit>) => void;
  onResetBots: () => void;
}

export function GuildManagerScreen({
  state,
  metrics,
  onUpdateConfig,
  onAddBot,
  onRemoveBot,
  onToggleBotActive,
  onUpdateBot,
  onResetBots,
}: GuildManagerScreenProps) {
  const { config, bots } = state;
  const [uidCopied, setUidCopied] = useState(false);

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(config.guildUid);
      setUidCopied(true);
      window.setTimeout(() => setUidCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Bot & Guild Manager
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Configure target Guild UID, squad admin, Glory limits, and up to {MAX_BOTS} simulation bots.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-400">
          {metrics.activeBotsCount} active · {metrics.totalBotsCount} / {MAX_BOTS} total bots
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Guild & Cap Configuration */}
        <section className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#131720] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3.5">
            <BrandLogo
              sizeClass="h-14 w-14"
              showBarText={true}
              alt="Dev Glory guild logo"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-white">Guild Settings</h2>
              <p className="text-xs text-slate-400">Stored offline on this device</p>
            </div>
          </div>

          {/* Guild UID */}
          <div className="space-y-1.5">
            <label htmlFor="guild-uid-input" className="text-xs font-medium text-slate-300 block">
              Target Guild UID
            </label>
            <div className="flex items-center gap-2">
              <input
                id="guild-uid-input"
                type="text"
                inputMode="numeric"
                value={config.guildUid}
                onChange={(e) =>
                  onUpdateConfig({ guildUid: e.target.value.replace(/[^0-9]/g, '').slice(0, 16) })
                }
                placeholder="Enter Guild UID"
                className="flex-1 min-h-[44px] rounded-xl border border-white/[0.1] bg-[#0B0D11] px-3.5 text-sm font-mono tabular-nums text-white placeholder:text-slate-600 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={handleCopyUid}
                aria-label="Copy Guild UID"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-white/[0.1] bg-[#0B0D11] text-slate-300 hover:text-white hover:bg-white/[0.06] inline-flex items-center justify-center transition-colors"
              >
                {uidCopied ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <ClipboardCopy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Guild Name & Admin */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="guild-name-input" className="text-xs font-medium text-slate-300 block">
                Guild Name
              </label>
              <input
                id="guild-name-input"
                type="text"
                value={config.guildName}
                onChange={(e) => onUpdateConfig({ guildName: e.target.value.slice(0, 28) })}
                placeholder="Dev Glory"
                className="w-full min-h-[44px] rounded-xl border border-white/[0.1] bg-[#0B0D11] px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="admin-name-input" className="text-xs font-medium text-slate-300">
                  Admin Name (Squad Lead)
                </label>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Locked
                </span>
              </div>
              <input
                id="admin-name-input"
                type="text"
                value={LOCKED_ADMIN_NAME}
                readOnly
                disabled
                aria-readonly="true"
                className="w-full min-h-[44px] rounded-xl border border-white/[0.06] bg-[#0B0D11]/60 px-3.5 text-sm text-slate-300 cursor-not-allowed opacity-85 select-none"
              />
            </div>
          </div>

          {/* Starting Glory & Target Cap */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.06]">
            <div className="space-y-1.5">
              <label htmlFor="start-glory-input" className="text-xs font-medium text-slate-300 block">
                Starting Glory
              </label>
              <input
                id="start-glory-input"
                type="number"
                min={0}
                step={1000}
                value={config.startingGlory}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  onUpdateConfig({ startingGlory: val });
                }}
                className="w-full min-h-[44px] rounded-xl border border-white/[0.1] bg-[#0B0D11] px-3.5 text-sm font-mono tabular-nums text-white focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="target-cap-input" className="text-xs font-medium text-slate-300 block">
                Target Cap (Auto-OFF)
              </label>
              <input
                id="target-cap-input"
                type="number"
                min={config.startingGlory + 100}
                step={1000}
                value={config.targetCap}
                onChange={(e) => {
                  const val = Math.max(100, Number(e.target.value) || 50000);
                  onUpdateConfig({ targetCap: val });
                }}
                className="w-full min-h-[44px] rounded-xl border border-white/[0.1] bg-[#0B0D11] px-3.5 text-sm font-mono tabular-nums text-amber-300 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Hourly Rate Custom Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="glory-rate-input" className="text-xs font-medium text-slate-300">
                Glory Rate (per 1 Hour)
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {formatNumber(config.gloryPerHour)}/hr
              </span>
            </div>
            <input
              id="glory-rate-input"
              type="number"
              min={1}
              step={100}
              value={config.gloryPerHour}
              onChange={(e) => {
                const val = Math.max(1, Number(e.target.value) || 1);
                onUpdateConfig({ gloryPerHour: val });
              }}
              className="w-full min-h-[44px] rounded-xl border border-white/[0.1] bg-[#0B0D11] px-3.5 text-sm font-mono tabular-nums text-white focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {[10, 1000, 10000, 20000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onUpdateConfig({ gloryPerHour: preset })}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-mono tabular-nums border transition-colors ${
                    config.gloryPerHour === preset
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                      : 'border-white/[0.08] bg-[#0B0D11] text-slate-400 hover:text-white'
                  }`}
                >
                  {formatNumber(preset)}/h
                </button>
              ))}
            </div>
          </div>

          {/* Squad Preview */}
          <div className="pt-4 border-t border-white/[0.06] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300 inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-amber-400" />
                Active Squad (1)
              </span>
              <span className="text-slate-500">4 players</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SQUAD_ROLES.map((slot, i) => (
                <div
                  key={slot.role}
                  className="rounded-xl bg-[#0B0D11] border border-white/[0.06] px-3 py-2"
                >
                  <p className="text-sm font-medium text-white truncate">
                    {i === 0 ? LOCKED_ADMIN_NAME : slot.fallbackTag}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{slot.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bot Manager Panel */}
        <section className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#131720] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Bot Roster</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Active bots rotate into the 4-bot opponent lobby each match. Max {MAX_BOTS} bots in guild.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onResetBots}
                className="min-h-[40px] px-3 rounded-xl border border-white/[0.09] bg-[#0B0D11] text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Default 4
              </button>
              <button
                type="button"
                onClick={onAddBot}
                disabled={bots.length >= MAX_BOTS}
                className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Bot ({bots.length}/{MAX_BOTS})
              </button>
            </div>
          </div>

          {/* Locked Global Bot Bio */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0B0D11]/70 border border-white/[0.06]">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <label htmlFor="locked-bot-bio-input" className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
                Bot Bio
              </label>
              <input
                id="locked-bot-bio-input"
                type="text"
                value={LOCKED_BOT_BIO}
                readOnly
                disabled
                aria-readonly="true"
                className="flex-1 min-w-0 min-h-[36px] rounded-lg border border-white/[0.05] bg-[#131720]/70 px-3 text-sm text-amber-300/90 cursor-not-allowed opacity-85 select-none"
              />
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 whitespace-nowrap shrink-0">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Fixed for all bots
            </span>
          </div>

          {/* Capacity Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Guild Bot Capacity</span>
              <span className="font-mono tabular-nums text-slate-200">
                {bots.length} / {MAX_BOTS}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full bg-amber-500 transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${Math.max(0.02, bots.length / MAX_BOTS)})` }}
              />
            </div>
          </div>

          {/* Bot Rows */}
          <div className="divide-y divide-white/[0.06] max-h-[460px] overflow-y-auto pr-1">
            {bots.map((bot) => (
              <div
                key={bot.id}
                className="py-3.5 first:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center font-mono text-xs font-semibold shrink-0 border ${
                      bot.active
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
                        : 'border-white/[0.08] bg-[#0B0D11] text-slate-500'
                    }`}
                  >
                    {bot.name.slice(-2)}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <input
                        type="text"
                        value={bot.name}
                        onChange={(e) => onUpdateBot(bot.id, { name: e.target.value.slice(0, 20) })}
                        aria-label={`Bot name for ${bot.name}`}
                        className="bg-transparent text-sm font-semibold text-white focus:outline-none focus:underline max-w-[140px]"
                      />
                      <span className="text-slate-600 text-xs" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-500">
                        UID {bot.uid}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                      <span>Bio:</span>
                      <span className="text-amber-300/90 select-none" aria-label={`Fixed bio ${LOCKED_BOT_BIO}`}>
                        {LOCKED_BOT_BIO}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span>{bot.preferredMap}</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{bot.matchesPlayed} matches</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => onToggleBotActive(bot.id)}
                    className={`min-h-[40px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      bot.active
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        : 'border-white/[0.08] bg-[#0B0D11] text-slate-400 hover:text-white'
                    }`}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {bot.active ? 'Active' : 'Standby'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBot(bot.id)}
                    disabled={bots.length <= 1}
                    aria-label={`Remove ${bot.name}`}
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-white/[0.08] bg-[#0B0D11] text-slate-400 hover:text-rose-400 hover:border-rose-500/40 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
