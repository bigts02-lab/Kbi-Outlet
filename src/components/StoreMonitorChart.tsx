import React, { useMemo, useState } from 'react';
import type {
  ActivityEvent,
  CurrencyCode,
  CustomPurchaseRequest,
  Order,
  ReturnRequest,
} from '../types/store';
import { buildStoreAnalyticsSeries, formatPrice } from '../utils/storeLogic';

interface StoreMonitorChartProps {
  events: ActivityEvent[];
  orders: Order[];
  returns: ReturnRequest[];
  customRequests: CustomPurchaseRequest[];
  currency: CurrencyCode;
}

type MetricKey =
  | 'purchases'
  | 'cancellations'
  | 'returns'
  | 'customRequests'
  | 'cartAdds'
  | 'visits';

const METRICS: Array<{
  key: MetricKey;
  label: string;
  color: string;
}> = [
  { key: 'purchases', label: 'Purchases', color: '#111113' },
  { key: 'cartAdds', label: 'Add to Cart', color: '#D4B475' },
  { key: 'visits', label: 'Site Visits', color: '#78716C' },
  { key: 'cancellations', label: 'Cancelled Orders', color: '#9E2A2B' },
  { key: 'returns', label: 'Returns', color: '#C2410C' },
  { key: 'customRequests', label: 'Custom Requests', color: '#1D4ED8' },
];

export const StoreMonitorChart: React.FC<StoreMonitorChartProps> = ({
  events,
  orders,
  returns,
  customRequests,
  currency,
}) => {
  const [days, setDays] = useState<7 | 14>(7);
  const [activeMetrics, setActiveMetrics] = useState<MetricKey[]>([
    'purchases',
    'cartAdds',
    'visits',
    'cancellations',
    'returns',
    'customRequests',
  ]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(
    () => buildStoreAnalyticsSeries(events, orders, returns, customRequests, days),
    [events, orders, returns, customRequests, days],
  );

  const toggleMetric = (key: MetricKey) => {
    setActiveMetrics((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const maxVal = useMemo(() => {
    let peak = 1;
    for (const day of series) {
      for (const m of activeMetrics) {
        if (day[m] > peak) peak = day[m];
      }
    }
    return peak;
  }, [series, activeMetrics]);

  const activeDay = hoveredIdx !== null ? series[hoveredIdx] : series[series.length - 1];

  const chartHeight = 220;
  const chartWidth = 760;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 32;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;
  const groupW = plotW / Math.max(1, series.length);

  return (
    <div className="border border-[#E5E0D8] bg-white p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#EFECE6] pb-4 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-[#78716C] uppercase">
            Live Operations Monitor
          </p>
          <h2 className="font-display mt-0.5 text-2xl font-semibold text-[#111113]">
            Purchases, Cart Adds, Cancellations, Returns &amp; Custom Requests
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDays(7)}
            className={`px-3 py-1.5 text-xs font-semibold ${
              days === 7 ? 'bg-[#111113] text-[#F8F7F4]' : 'bg-[#EFECE6] text-[#57534E]'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => setDays(14)}
            className={`px-3 py-1.5 text-xs font-semibold ${
              days === 14 ? 'bg-[#111113] text-[#F8F7F4]' : 'bg-[#EFECE6] text-[#57534E]'
            }`}
          >
            Last 14 Days
          </button>
        </div>
      </div>

      {/* Series Filter Bar */}
      <div className="mt-4 flex flex-wrap gap-2">
        {METRICS.map((m) => {
          const on = activeMetrics.includes(m.key);
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => toggleMetric(m.key)}
              aria-pressed={on}
              className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs font-medium transition-colors ${
                on
                  ? 'border-[#111113] bg-[#FAF9F7] text-[#111113]'
                  : 'border-[#E5E0D8] bg-white text-[#A8A29E]'
              }`}
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0"
                style={{ backgroundColor: on ? m.color : '#D6CFC3' }}
              />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Interactive Grouped Bar Chart */}
      <div className="mt-5 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto min-w-[540px] w-full"
          role="img"
          aria-label="KBI Outlet daily store operations monitor chart"
        >
          {/* Horizontal grid lines */}
          {Array.from(
            new Set([0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxVal * r))),
          ).map((tick) => {
            const ratio = maxVal > 0 ? tick / maxVal : 0;
            const y = padTop + plotH * (1 - ratio);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={chartWidth - padRight}
                  y1={y}
                  y2={y}
                  stroke="#EFECE6"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#78716C"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {series.map((day, dayIdx) => {
            const groupX = padLeft + dayIdx * groupW;
            const visibleList = METRICS.filter((m) => activeMetrics.includes(m.key));
            const barPad = 6;
            const innerW = Math.max(10, groupW - barPad * 2);
            const barW = Math.max(3, Math.min(12, innerW / Math.max(1, visibleList.length) - 1.5));
            const totalBarsW = visibleList.length * (barW + 1.5);
            const startX = groupX + (groupW - totalBarsW) / 2;
            const isActiveDay = hoveredIdx === dayIdx;

            return (
              <g
                key={day.dateKey}
                onMouseEnter={() => setHoveredIdx(dayIdx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={groupX + 2}
                  y={padTop}
                  width={Math.max(0, groupW - 4)}
                  height={plotH}
                  fill={isActiveDay ? 'rgba(212, 180, 117, 0.14)' : 'transparent'}
                />

                {visibleList.map((metric, mIdx) => {
                  const val = day[metric.key];
                  const barH = val > 0 ? Math.max(3, (val / maxVal) * plotH) : 1.5;
                  const bx = startX + mIdx * (barW + 1.5);
                  const by = padTop + plotH - barH;
                  return (
                    <rect
                      key={metric.key}
                      x={bx}
                      y={by}
                      width={barW}
                      height={barH}
                      fill={val > 0 ? metric.color : '#E5E0D8'}
                    />
                  );
                })}

                <text
                  x={groupX + groupW / 2}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isActiveDay ? '700' : '500'}
                  fill={isActiveDay ? '#111113' : '#78716C'}
                >
                  {day.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected / Latest Day Telemetry Strip */}
      {activeDay && (
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EFECE6] pt-4 text-xs sm:grid-cols-4 lg:grid-cols-7">
          <div>
            <p className="text-[#78716C]">Day Selected</p>
            <p className="mt-0.5 font-semibold text-[#111113]">{activeDay.label}</p>
          </div>
          <div>
            <p className="text-[#78716C]">Revenue</p>
            <p className="tabular-nums mt-0.5 font-semibold text-[#111113]">
              {formatPrice(activeDay.revenue, currency)}
            </p>
          </div>
          <div>
            <p className="text-[#78716C]">Purchases</p>
            <p className="tabular-nums mt-0.5 font-semibold text-[#111113]">
              {activeDay.purchases}
            </p>
          </div>
          <div>
            <p className="text-[#78716C]">Cart Adds</p>
            <p className="tabular-nums mt-0.5 font-semibold text-[#111113]">
              {activeDay.cartAdds}
            </p>
          </div>
          <div>
            <p className="text-[#78716C]">Cancelled</p>
            <p className="tabular-nums mt-0.5 font-semibold text-[#9E2A2B]">
              {activeDay.cancellations}
            </p>
          </div>
          <div>
            <p className="text-[#78716C]">Returns</p>
            <p className="tabular-nums mt-0.5 font-semibold text-[#C2410C]">
              {activeDay.returns}
            </p>
          </div>
          <div>
            <p className="text-[#78716C]">Custom Req</p>
            <p className="tabular-nums mt-0.5 font-semibold text-[#1D4ED8]">
              {activeDay.customRequests}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
