'use client';

import { useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import type { Reading, TimeInterval } from '@/lib/types';
import type { Theme } from '@/hooks/useTheme';
import { getAggregatedReadings, type RemoteSeries } from '@/lib/aggregates';
import IntervalSelector from './IntervalSelector';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

interface DebitChartProps {
  readings: Reading[];
  latestReading?: Reading | null;
  remoteSeries?: RemoteSeries;
  theme?: Theme;
  interval?: TimeInterval;
  onIntervalChange?: (interval: TimeInterval) => void;
}

export default function DebitChart({
  readings,
  latestReading,
  remoteSeries,
  theme = 'dark',
  interval,
  onIntervalChange,
}: DebitChartProps) {
  const isDark = theme === 'dark';
  const [localInterval, setLocalInterval] = useState<TimeInterval>('second');
  const [volumeUnit, setVolumeUnit] = useState<'L' | 'mL'>('L');
  const activeInterval = interval !== undefined ? interval : localInterval;

  const handleIntervalChange = (val: TimeInterval) => {
    setLocalInterval(val);
    onIntervalChange?.(val);
  };

  const { labels, readings: displayReadings } = useMemo(() => {
    const latest = latestReading || (readings.length > 0 ? readings[readings.length - 1] : null);
    return getAggregatedReadings(activeInterval, readings, latest, remoteSeries);
  }, [activeInterval, readings, latestReading, remoteSeries]);

  const chartData = useMemo(() => {
    const isMl = volumeUnit === 'mL';
    return {
      labels,
      datasets: [
        {
          label: isMl ? 'Debit Air (mL/s)' : 'Debit Air (L/min)',
          data: displayReadings.map((r) => {
            const d = r.Debit ?? 0;
            return isMl ? Number(((d * 1000) / 60).toFixed(1)) : d;
          }),
          borderColor: isDark ? '#38bdf8' : '#0284c7',
          backgroundColor: isDark ? '#38bdf815' : '#0284c710',
          borderWidth: 1.75,
          pointRadius: displayReadings.length > 25 ? 0 : 3,
          tension: 0.15,
          yAxisID: 'y',
        },
        {
          label: isMl ? 'Total Akumulasi Volume (mL)' : 'Total Akumulasi Volume (L)',
          data: displayReadings.map((r) => {
            const td = r.TotalDebit ?? 0;
            return isMl ? Number(td.toFixed(1)) : Number((td / 1000).toFixed(3));
          }),
          borderColor: isDark ? '#c084fc' : '#7c3aed',
          backgroundColor: isDark ? '#c084fc15' : '#7c3aed10',
          borderWidth: 1.75,
          pointRadius: displayReadings.length > 25 ? 0 : 3,
          tension: 0.15,
          yAxisID: 'y1',
        },
      ],
    };
  }, [displayReadings, labels, isDark, volumeUnit]);

  const latest = latestReading || readings[readings.length - 1];

  const intervalBadgeText =
    activeInterval === 'second'
      ? 'PER DETIK (FIREBASE LIVE)'
      : activeInterval === 'minute'
      ? 'PER MENIT (30m LIVE)'
      : activeInterval === 'hour'
      ? 'PER JAM (FIREBASE LIVE)'
      : 'PER HARI (FIREBASE LIVE)';

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: activeInterval === 'second' ? 0 : 250 },
      interaction: { mode: 'index' as const, intersect: false },
      plugins: {
        legend: {
          position: 'top' as const,
          labels: {
            color: isDark ? '#94a3b8' : '#475569',
            usePointStyle: true,
            pointStyle: 'circle' as const,
            padding: 10,
            font: { size: 10, family: 'monospace' },
            boxWidth: 8,
          },
        },
        tooltip: {
          backgroundColor: isDark ? '#0f172a' : '#ffffff',
          titleColor: isDark ? '#f1f5f9' : '#0f172a',
          bodyColor: isDark ? '#cbd5e1' : '#334155',
          borderColor: isDark ? '#334155' : '#cbd5e1',
          borderWidth: 1,
          padding: 8,
          titleFont: { family: 'monospace', size: 11 },
          bodyFont: { family: 'monospace', size: 11 },
          callbacks: {
            label: (ctx: { datasetIndex: number; dataIndex: number }) => {
              const r = displayReadings[ctx.dataIndex];
              if (!r) return '';
              if (ctx.datasetIndex === 0) {
                const lMin = (r.Debit ?? 0).toFixed(2);
                const mlSec = (((r.Debit ?? 0) * 1000) / 60).toFixed(1);
                return `Debit Air: ${lMin} L/min (${mlSec} mL/s)`;
              }
              const ml = (r.TotalDebit ?? 0).toFixed(1);
              const l = ((r.TotalDebit ?? 0) / 1000).toFixed(2);
              return `Total Volume: ${l} L (${ml} mL)`;
            },
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: '#64748b',
            maxRotation: 0,
            font: { size: 9, family: 'monospace' },
            maxTicksLimit: activeInterval === 'hour' ? 8 : activeInterval === 'day' ? 6 : 6,
          },
          grid: {
            color: isDark ? '#33415525' : '#e2e8f0',
            lineWidth: 0.5,
          },
        },
        y: {
          type: 'linear' as const,
          position: 'left' as const,
          title: {
            display: true,
            text: volumeUnit === 'mL' ? 'Debit (mL/s)' : 'Debit (L/min)',
            color: isDark ? '#38bdf8' : '#0284c7',
            font: { size: 9, family: 'monospace' },
          },
          ticks: { color: '#64748b', font: { size: 9, family: 'monospace' } },
          grid: {
            color: isDark ? '#33415535' : '#e2e8f0',
            lineWidth: 0.5,
          },
        },
        y1: {
          type: 'linear' as const,
          position: 'right' as const,
          title: {
            display: true,
            text: volumeUnit === 'mL' ? 'Total (mL)' : 'Total (L)',
            color: isDark ? '#c084fc' : '#7c3aed',
            font: { size: 9, family: 'monospace' },
          },
          ticks: { color: '#64748b', font: { size: 9, family: 'monospace' } },
          grid: { drawOnChartArea: false },
        },
      },
    }),
    [isDark, activeInterval, volumeUnit, displayReadings]
  );

  return (
    <div className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg p-3 sm:p-4 shadow-xs dark:shadow-none transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-2 sm:mb-3 pb-2.5 border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <h3 className="font-semibold text-xs sm:text-sm font-mono tracking-tight uppercase text-slate-900 dark:text-slate-100">
            Laju Aliran Irigasi & Akumulasi Volume
          </h3>
          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 font-semibold">
            {intervalBadgeText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {/* Toggle satuan grafik: L vs mL */}
          <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950/60 p-0.5 text-[10px] font-mono">
            <button
              type="button"
              onClick={() => setVolumeUnit('L')}
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                volumeUnit === 'L'
                  ? 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Liter (L)
            </button>
            <button
              type="button"
              onClick={() => setVolumeUnit('mL')}
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                volumeUnit === 'mL'
                  ? 'bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Mililiter (mL)
            </button>
          </div>

          {/* Selector Interval: Detik, Menit, Jam, Hari */}
          <IntervalSelector value={activeInterval} onChange={handleIntervalChange} />

          {latest && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/80">
                Debit: {latest.Debit !== undefined ? latest.Debit.toFixed(1) : '0.0'} L/min (
                {latest.Debit !== undefined ? ((latest.Debit * 1000) / 60).toFixed(1) : '0.0'} mL/s)
              </span>
              <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/80">
                Total: {latest.TotalDebit !== undefined ? (latest.TotalDebit / 1000).toFixed(2) : '0.00'} L
              </span>
              <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/80">
                Mililiter: {latest.TotalDebit !== undefined ? latest.TotalDebit.toFixed(1) : '0.0'} mL
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="h-[210px] sm:h-[240px] md:h-[270px]">
        {displayReadings.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-400 dark:text-slate-500 font-mono text-xs">
            Menunggu data telemetri...
          </div>
        ) : (
          <Line data={chartData} options={options} />
        )}
      </div>
    </div>
  );
}
