import { PacingMode, SimulatorState } from '../types/simulator';
import {
  FAST_MODE_MULTIPLIER,
  LOCKED_ADMIN_NAME,
  LOCKED_BOT_BIO,
  PACKAGE_ID,
} from '../constants/maps';

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

export function formatCompactGlory(value: number): string {
  if (value >= 1000 && value % 1000 === 0) {
    return `${value / 1000}k`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return formatNumber(value);
}

export function formatSimDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours >= 100) {
    return `${hours.toLocaleString('en-US')}h`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

export function formatEtaHours(remainingGlory: number, gloryPerHour: number): string {
  if (remainingGlory <= 0) return 'Reached';
  if (gloryPerHour <= 0) return '—';
  const hours = remainingGlory / gloryPerHour;
  if (hours >= 100) {
    return `~${Math.ceil(hours).toLocaleString('en-US')}h`;
  }
  if (hours >= 1) {
    const whole = Math.floor(hours);
    const mins = Math.round((hours - whole) * 60);
    return mins > 0 ? `~${whole}h ${mins}m` : `~${whole}h`;
  }
  const mins = Math.max(1, Math.round(hours * 60));
  return `~${mins}m`;
}

export function formatRealEta(
  remainingGlory: number,
  gloryPerHour: number,
  pacingMode: PacingMode
): string {
  if (remainingGlory <= 0) return 'Stopped';
  if (gloryPerHour <= 0) return '—';
  const simSeconds = (remainingGlory / gloryPerHour) * 3600;
  const realSeconds =
    pacingMode === PacingMode.FAST ? simSeconds / FAST_MODE_MULTIPLIER : simSeconds;
  return formatSimDuration(realSeconds);
}

export function formatClockTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return '--:--:--';
  }
}

export function buildCsvReport(state: SimulatorState): string {
  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines: string[] = [
    'Section,Field,Value',
    `Summary,App Name,${escapeCsv('Dev Glory')}`,
    `Summary,Package ID,${escapeCsv(PACKAGE_ID)}`,
    `Summary,Guild UID,${escapeCsv(state.config.guildUid)}`,
    `Summary,Admin,${escapeCsv(LOCKED_ADMIN_NAME)}`,
    `Summary,Bot Bio,${escapeCsv(LOCKED_BOT_BIO)}`,
    `Summary,Status,${escapeCsv(state.status)}`,
    `Summary,Current Glory,${Math.round(state.currentGlory)}`,
    `Summary,Starting Glory,${state.config.startingGlory}`,
    `Summary,Target Cap,${state.config.targetCap}`,
    `Summary,Rate (Glory/hr),${state.config.gloryPerHour}`,
    `Summary,Pacing Mode,${state.config.pacingMode}`,
    `Summary,Active Bots,${state.bots.filter((b) => b.active).length}`,
    `Summary,Total Bots,${state.bots.length}`,
    `Summary,Matches Completed,${state.completedMatches}`,
    `Summary,Sim Time Elapsed,${escapeCsv(formatSimDuration(state.elapsedSimSeconds))}`,
    '',
    'Timestamp,Category,Map,Glory Delta,Current Glory,Message',
  ];

  for (const entry of state.logs) {
    lines.push(
      [
        escapeCsv(entry.timestamp),
        escapeCsv(entry.category),
        escapeCsv(entry.map ?? ''),
        entry.gloryDelta !== undefined ? Math.round(entry.gloryDelta) : '',
        Math.round(entry.currentGlory),
        escapeCsv(entry.message),
      ].join(',')
    );
  }

  return lines.join('\n');
}

export function buildClipboardSummary(state: SimulatorState): string {
  const activeBots = state.bots.filter((b) => b.active).length;
  const pct =
    state.config.targetCap > state.config.startingGlory
      ? Math.min(
          100,
          Math.max(
            0,
            ((state.currentGlory - state.config.startingGlory) /
              (state.config.targetCap - state.config.startingGlory)) *
              100
          )
        )
      : state.currentGlory >= state.config.targetCap
        ? 100
        : 0;

  return [
    `Dev Glory — Guild Glory Summary`,
    `Package: ${PACKAGE_ID}`,
    `Guild UID: ${state.config.guildUid || 'Not set'}`,
    `Admin: ${LOCKED_ADMIN_NAME} (1 Squad)`,
    `Bots: ${activeBots} Active / ${state.bots.length} Total (Bio: ${LOCKED_BOT_BIO})`,
    `Status: ${state.status === 'TARGET_REACHED' ? 'TARGET REACHED (STOPPED)' : state.status}`,
    `Current Glory: ${formatNumber(state.currentGlory)} / ${formatNumber(state.config.targetCap)} (${pct.toFixed(1)}%)`,
    `Rate: ${formatNumber(state.config.gloryPerHour)} Glory / hour`,
    `Pacing: ${state.config.pacingMode === PacingMode.FAST ? 'Fast Simulated (1 min = 1 hr)' : 'Real-Time'}`,
    `Matches Completed: ${state.completedMatches}`,
    `Time Elapsed (Sim): ${formatSimDuration(state.elapsedSimSeconds)}`,
  ].join('\n');
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
