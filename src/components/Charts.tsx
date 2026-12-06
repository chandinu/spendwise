import React, { useState } from 'react';
import { CurrencyCode, NumberLocaleOption } from '../types/finance';
import { CategoryBreakdownItem, MonthlyComparisonPoint } from '../utils/ledger';
import { formatMoney, formatMonthLabel } from '../utils/money';

interface CashFlowBarChartProps {
  data: MonthlyComparisonPoint[];
  currency: CurrencyCode;
  locale: NumberLocaleOption;
  height?: number;
}

export const CashFlowBarChart: React.FC<CashFlowBarChartProps> = ({
  data,
  currency,
  locale,
  height = 240,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No monthly cash flow records available yet.
      </div>
    );
  }

  const maxVal = Math.max(
    100,
    ...data.flatMap((d) => [d.incomeCents, d.expenseCents])
  );

  const width = 640;
  const padLeft = 64;
  const padRight = 18;
  const padTop = 16;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = plotW / data.length;
  const barW = Math.min(22, Math.max(10, groupW * 0.28));

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Monthly income and expenses comparison chart"
      >
        {/* Horizontal gridlines */}
        {ticks.map((t) => {
          const y = padTop + plotH * (1 - t);
          const val = Math.round(maxVal * t);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-white/[0.06]"
                strokeDasharray={t === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono-num"
              >
                {val === 0
                  ? '0'
                  : formatMoney(val, currency, locale, { compact: true }).replace(
                      `${currency} `,
                      ''
                    )}
              </text>
            </g>
          );
        })}

        {/* Bars & Labels */}
        {data.map((d, i) => {
          const cx = padLeft + groupW * i + groupW / 2;
          const incH = (d.incomeCents / maxVal) * plotH;
          const expH = (d.expenseCents / maxVal) * plotH;
          const isHovered = hoveredIdx === i;

          return (
            <g
              key={d.monthKey}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <rect
                  x={padLeft + groupW * i + 4}
                  y={padTop}
                  width={groupW - 8}
                  height={plotH}
                  rx={6}
                  className="fill-slate-900/[0.04] dark:fill-white/[0.04]"
                />
              )}
              <rect
                x={cx - barW - 2}
                y={padTop + plotH - incH}
                width={barW}
                height={Math.max(2, incH)}
                rx={3}
                className="fill-emerald-500 transition-opacity duration-150"
                opacity={hoveredIdx !== null && !isHovered ? 0.55 : 0.95}
              />
              <rect
                x={cx + 2}
                y={padTop + plotH - expH}
                width={barW}
                height={Math.max(2, expH)}
                rx={3}
                className="fill-slate-400 dark:fill-slate-500 transition-opacity duration-150"
                opacity={hoveredIdx !== null && !isHovered ? 0.55 : 0.85}
              />
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[11px]"
              >
                {formatMonthLabel(d.monthKey).split(' ')[0]}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Interactive Tooltip Bar */}
      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#1e2330] border border-slate-200 dark:border-white/[0.08] text-xs">
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {formatMonthLabel(data[hoveredIdx].monthKey)}
          </span>
          <div className="flex flex-wrap items-center gap-4 font-mono-num">
            <span className="text-emerald-600 dark:text-emerald-400">
              Income: {formatMoney(data[hoveredIdx].incomeCents, currency, locale)}
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              Expenses: {formatMoney(data[hoveredIdx].expenseCents, currency, locale)}
            </span>
            <span
              className={
                data[hoveredIdx].netCashFlowCents >= 0
                  ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                  : 'text-rose-500 font-medium'
              }
            >
              Net:{' '}
              {formatMoney(data[hoveredIdx].netCashFlowCents, currency, locale, {
                showSign: true,
              })}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  currency: CurrencyCode;
  locale: NumberLocaleOption;
  centerLabel: string;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  items,
  currency,
  locale,
  centerLabel,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const totalCents = items.reduce((s, i) => s + i.amountCents, 0);

  if (items.length === 0 || totalCents === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
        No category activity in this period.
      </div>
    );
  }

  const radius = 56;
  const strokeWidth = 16;
  const circumference = 2 * Math.PI * radius;
  let offsetAccumulator = 0;

  const activeItem = activeId ? items.find((i) => i.categoryId === activeId) : null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-200 dark:text-white/[0.06]"
          />
          {items.map((item) => {
            const fraction = item.amountCents / totalCents;
            const dashLength = fraction * circumference;
            const dashOffset = -offsetAccumulator;
            offsetAccumulator += dashLength;
            const isSelected = activeId === item.categoryId;

            return (
              <circle
                key={item.categoryId}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={isSelected ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${Math.max(1, dashLength - 1.5)} ${circumference}`}
                strokeDashoffset={dashOffset}
                opacity={activeId && !isSelected ? 0.4 : 1}
                className="transition-all duration-150 cursor-pointer"
                onMouseEnter={() => setActiveId(item.categoryId)}
                onMouseLeave={() => setActiveId(null)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[100px]">
            {activeItem ? activeItem.categoryName : centerLabel}
          </span>
          <span className="text-xs font-semibold font-mono-num text-slate-900 dark:text-slate-100 mt-0.5">
            {formatMoney(
              activeItem ? activeItem.amountCents : totalCents,
              currency,
              locale,
              { compact: true }
            )}
          </span>
          {activeItem && (
            <span className="text-[11px] font-mono-num text-emerald-500">
              {activeItem.percent}%
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {items.slice(0, 6).map((item) => (
          <div
            key={item.categoryId}
            onMouseEnter={() => setActiveId(item.categoryId)}
            onMouseLeave={() => setActiveId(null)}
            className="flex items-center justify-between gap-3 text-xs py-1 rounded transition-colors cursor-default"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-slate-700 dark:text-slate-200 font-medium">
                {item.categoryName}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0 font-mono-num">
              <span className="text-slate-500 dark:text-slate-400">{item.percent}%</span>
              <span className="text-slate-900 dark:text-slate-100 font-medium w-28 text-right">
                {formatMoney(item.amountCents, currency, locale)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface BalanceTrendLineChartProps {
  data: MonthlyComparisonPoint[];
  currency: CurrencyCode;
  locale: NumberLocaleOption;
}

export const BalanceTrendLineChart: React.FC<BalanceTrendLineChartProps> = ({
  data,
  currency,
  locale,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No historical balance trend yet.
      </div>
    );
  }

  const width = 640;
  const height = 210;
  const padLeft = 68;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const vals = data.map((d) => d.endingBalanceCents);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const span = Math.max(100, maxVal - minVal);
  const yMin = minVal - span * 0.12;
  const yMax = maxVal + span * 0.12;
  const ySpan = Math.max(100, yMax - yMin);

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (data.length - 1)) * plotW;
    const y = padTop + plotH - ((d.endingBalanceCents - yMin) / ySpan) * plotH;
    return { x, y, d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${padTop + plotH} L ${points[0].x.toFixed(1)} ${padTop + plotH} Z`
      : '';

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="swBalanceFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.5, 1].map((t) => {
          const y = padTop + plotH * (1 - t);
          const val = Math.round(yMin + ySpan * t);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-white/[0.06]"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono-num"
              >
                {formatMoney(val, currency, locale, { compact: true }).replace(
                  `${currency} `,
                  ''
                )}
              </text>
            </g>
          );
        })}

        {points.length > 1 && <path d={areaPath} fill="url(#swBalanceFill)" />}
        <path
          d={linePath}
          fill="none"
          stroke="#10b981"
          strokeWidth={2.25}
          strokeLinejoin="round"
        />

        {points.map((p, idx) => (
          <g
            key={p.d.monthKey}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 5 : 3.2}
              className="fill-emerald-500 stroke-white dark:stroke-[#181c26]"
              strokeWidth={2}
            />
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[11px]"
            >
              {formatMonthLabel(p.d.monthKey).split(' ')[0]}
            </text>
          </g>
        ))}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mt-2 flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#1e2330] border border-slate-200 dark:border-white/[0.08] text-xs">
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {formatMonthLabel(data[hoveredIdx].monthKey)} Closing Net Worth
          </span>
          <span className="font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">
            {formatMoney(data[hoveredIdx].endingBalanceCents, currency, locale)}
          </span>
        </div>
      )}
    </div>
  );
};
