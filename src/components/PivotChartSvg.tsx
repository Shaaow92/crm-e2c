"use client";

import { useState } from "react";
import type { PivotResult } from "@/lib/analytics/pivotEngine";
import type { ChartViewMode, PivotMetric } from "@/types/crm";

const CHART_SERIES_PALETTE = [
  "#E85C2A",
  "#15803D",
  "#2563EB",
  "#D97706",
  "#DB2777",
  "#7C3AED",
  "#0F766E",
  "#4F46E5",
  "#0284C7",
  "#BE185D",
  "#475569",
];

interface PivotChartSvgProps {
  pivot: PivotResult;
  mode: ChartViewMode;
  metric: PivotMetric;
  title: string;
  compact?: boolean;
}

function getSeriesColor(
  keyColor: string | undefined,
  index: number,
): string {
  return keyColor || CHART_SERIES_PALETTE[index % CHART_SERIES_PALETTE.length];
}

function truncateLabel(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}

export function PivotChartSvg({
  pivot,
  mode,
  metric,
  title,
  compact = false,
}: PivotChartSvgProps) {
  const [hoveredInfo, setHoveredInfo] = useState<{
    label: string;
    value: string;
    count: number;
  } | null>(null);

  const { rowKeys, colKeys, cells } = pivot;

  if (rowKeys.length === 0 || colKeys.length === 0) {
    return (
      <div className="flex h-60 flex-col items-center justify-center rounded-2xl border border-slate-200/70 bg-slate-50/50 p-4 text-xs text-slate-500">
        Aucune donnée correspondant aux filtres sélectionnés.
      </div>
    );
  }

  const isPercentMetric =
    metric === "percent_row" ||
    metric === "percent_total" ||
    metric === "positive_rate";

  const xCategoryCount =
    mode === "grouped_by_row" || mode === "stacked_count"
      ? rowKeys.length
      : mode === "grouped_by_col"
        ? colKeys.length
        : 0;
  const tiltLabels = xCategoryCount > 5;

  const width = compact ? 620 : 880;
  const height = compact ? (tiltLabels ? 275 : 245) : tiltLabels ? 330 : 290;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 18;
  const padBottom =
    mode === "combined_bars" ? 28 : tiltLabels ? 82 : 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  function computeRawMax(): number {
    if (mode === "stacked_count") {
      if (isPercentMetric && metric === "percent_row") return 100;
      let maxRowSum = 0;
      for (const r of rowKeys) {
        let sum = 0;
        for (const c of colKeys) {
          sum += cells[r.key]?.[c.key]?.displayValue ?? 0;
        }
        if (sum > maxRowSum) maxRowSum = sum;
      }
      return Math.max(1, maxRowSum);
    }

    if (metric === "avg_note") return 5;
    if (isPercentMetric) return 100;

    let maxVal = 0;
    for (const r of rowKeys) {
      for (const c of colKeys) {
        const val = cells[r.key]?.[c.key]?.displayValue ?? 0;
        if (val > maxVal) maxVal = val;
      }
    }
    return Math.max(1, maxVal);
  }

  const rawMax = computeRawMax();

  const { maxY, yTicks } = (() => {
    if (metric === "count") {
      const intMax = Math.ceil(rawMax);
      const step =
        intMax <= 5
          ? 1
          : intMax <= 12
            ? 2
            : intMax <= 25
              ? 5
              : Math.ceil(intMax / 5 / 5) * 5;
      const top = Math.max(step, Math.ceil(intMax / step) * step);
      const ticks: Array<{ val: number; label: string; y: number }> = [];
      for (let v = 0; v <= top; v += step) {
        ticks.push({
          val: v,
          label: String(v),
          y: padTop + plotH - (v / top) * plotH,
        });
      }
      return { maxY: top, yTicks: ticks };
    }

    const ratios =
      metric === "avg_note"
        ? [0, 0.2, 0.4, 0.6, 0.8, 1]
        : [0, 0.25, 0.5, 0.75, 1];
    const ticks = ratios.map((ratio) => {
      const val = rawMax * ratio;
      return {
        val,
        label:
          metric === "avg_note"
            ? val.toFixed(1)
            : isPercentMetric
              ? `${Math.round(val)}%`
              : String(Math.round(val * 10) / 10),
        y: padTop + plotH - ratio * plotH,
      };
    });
    return { maxY: rawMax, yTicks: ticks };
  })();

  function renderXAxisLabel(centerX: number, labelText: string) {
    const labelY = padTop + plotH + 14;
    if (tiltLabels) {
      return (
        <text
          x={centerX}
          y={labelY}
          textAnchor="end"
          transform={`rotate(-30, ${centerX}, ${labelY})`}
          className="fill-slate-600 text-[10px] font-medium"
        >
          {truncateLabel(labelText, 18)}
        </text>
      );
    }
    return (
      <text
        x={centerX}
        y={labelY + 2}
        textAnchor="middle"
        className="fill-slate-600 text-[10.5px] font-medium"
      >
        {truncateLabel(labelText, 18)}
      </text>
    );
  }

  const combinedPairs: Array<{
    id: string;
    label: string;
    color: string;
    val: number;
    formatted: string;
    rawCount: number;
  }> = [];

  if (mode === "combined_bars") {
    let idx = 0;
    for (const r of rowKeys) {
      for (const c of colKeys) {
        const cell = cells[r.key]?.[c.key];
        if (cell && cell.rawCount > 0) {
          combinedPairs.push({
            id: `${r.key}-${c.key}`,
            label: `${r.label} · ${c.label}`,
            color: CHART_SERIES_PALETTE[idx % CHART_SERIES_PALETTE.length],
            val: cell.displayValue,
            formatted: cell.formattedValue,
            rawCount: cell.rawCount,
          });
        }
        idx += 1;
      }
    }
  }

  const legendItems =
    mode === "grouped_by_col"
      ? rowKeys.map((r, i) => ({
          key: r.key,
          label: r.label,
          color: getSeriesColor(r.color, i),
        }))
      : mode === "combined_bars"
        ? [...combinedPairs]
            .sort((a, b) => b.val - a.val)
            .slice(0, 8)
            .map((p) => ({
              key: p.id,
              label: `${p.label} (${p.formatted})`,
              color: p.color,
            }))
        : colKeys.map((c, i) => ({
            key: c.key,
            label: c.label,
            color: getSeriesColor(c.color, i),
          }));

  return (
    <div className="print-break-inside-avoid flex flex-col rounded-2xl border border-[#EDE6DE] bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-[#1E1B18]">{title}</h4>
        {hoveredInfo ? (
          <span className="rounded-lg bg-[#E85C2A] px-2.5 py-1 text-[11px] font-medium text-white">
            {hoveredInfo.label} · <strong>{hoveredInfo.value}</strong> ({hoveredInfo.count} stage
            {hoveredInfo.count > 1 ? "s" : ""})
          </span>
        ) : (
          <span className="text-[11px] text-slate-400">
            Survolez une barre pour le détail
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={title}
      >
        {yTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={t.y}
              y2={t.y}
              stroke={i === 0 ? "#E2E8F0" : "#F1F5F9"}
              strokeWidth={1}
            />
            <text
              x={padLeft - 8}
              y={t.y + 3}
              textAnchor="end"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {t.label}
            </text>
          </g>
        ))}

        {(mode === "grouped_by_row" || mode === "grouped_by_col") && (() => {
          const outerList = mode === "grouped_by_row" ? rowKeys : colKeys;
          const innerList = mode === "grouped_by_row" ? colKeys : rowKeys;
          const groupW = plotW / outerList.length;
          const usableGroupW = Math.min(groupW * 0.76, 150);
          const barGap = 3;
          const barW = Math.max(
            5,
            (usableGroupW - barGap * (innerList.length - 1)) / innerList.length,
          );

          return outerList.map((outer, oIdx) => {
            const groupCenterX = padLeft + groupW * oIdx + groupW / 2;
            const totalBarsW =
              barW * innerList.length + barGap * (innerList.length - 1);
            const startX = groupCenterX - totalBarsW / 2;

            return (
              <g key={outer.key}>
                {innerList.map((inner, iIdx) => {
                  const cell =
                    mode === "grouped_by_row"
                      ? cells[outer.key]?.[inner.key]
                      : cells[inner.key]?.[outer.key];
                  const val = cell?.displayValue ?? 0;
                  const barH = Math.max(val > 0 ? 3 : 0, (val / maxY) * plotH);
                  const x = startX + iIdx * (barW + barGap);
                  const y = padTop + plotH - barH;
                  const color = getSeriesColor(inner.color, iIdx);

                  return (
                    <g key={inner.key}>
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={barH}
                        rx={3}
                        fill={color}
                        className="transition-opacity hover:opacity-80 cursor-pointer"
                        onMouseEnter={() =>
                          setHoveredInfo({
                            label: `${outer.label} · ${inner.label}`,
                            value: cell?.formattedValue ?? "0",
                            count: cell?.rawCount ?? 0,
                          })
                        }
                        onMouseLeave={() => setHoveredInfo(null)}
                      />
                      {barH > 14 && barW >= 22 && (
                        <text
                          x={x + barW / 2}
                          y={y - 4}
                          textAnchor="middle"
                          className="fill-slate-500 text-[9.5px] font-semibold"
                        >
                          {cell?.formattedValue}
                        </text>
                      )}
                    </g>
                  );
                })}
                {renderXAxisLabel(groupCenterX, outer.label)}
              </g>
            );
          });
        })()}

        {mode === "stacked_count" &&
          rowKeys.map((r, rIdx) => {
            const groupW = plotW / rowKeys.length;
            const barW = Math.min(42, groupW * 0.56);
            const x = padLeft + groupW * rIdx + (groupW - barW) / 2;
            let currentBottomY = padTop + plotH;

            return (
              <g key={r.key}>
                {colKeys.map((c, cIdx) => {
                  const cell = cells[r.key]?.[c.key];
                  const val = cell?.displayValue ?? 0;
                  const segH = (val / maxY) * plotH;
                  const y = currentBottomY - segH;
                  currentBottomY = y;
                  const color = getSeriesColor(c.color, cIdx);
                  if (segH <= 0) return null;

                  return (
                    <rect
                      key={c.key}
                      x={x}
                      y={y}
                      width={barW}
                      height={segH}
                      fill={color}
                      stroke="#ffffff"
                      strokeWidth={1}
                      className="transition-opacity hover:opacity-85 cursor-pointer"
                      onMouseEnter={() =>
                        setHoveredInfo({
                          label: `${r.label} · ${c.label}`,
                          value: cell?.formattedValue ?? "0",
                          count: cell?.rawCount ?? 0,
                        })
                      }
                      onMouseLeave={() => setHoveredInfo(null)}
                    />
                  );
                })}
                {renderXAxisLabel(x + barW / 2, r.label)}
              </g>
            );
          })}

        {mode === "combined_bars" &&
          combinedPairs.map((pair, idx) => {
            const slotW = plotW / Math.max(1, combinedPairs.length);
            const barW = Math.min(30, Math.max(6, slotW * 0.68));
            const x = padLeft + slotW * idx + (slotW - barW) / 2;
            const barH = Math.max(
              pair.val > 0 ? 3 : 0,
              (pair.val / maxY) * plotH,
            );
            const y = padTop + plotH - barH;

            return (
              <g key={pair.id}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={3}
                  fill={pair.color}
                  className="transition-opacity hover:opacity-80 cursor-pointer"
                  onMouseEnter={() =>
                    setHoveredInfo({
                      label: pair.label,
                      value: pair.formatted,
                      count: pair.rawCount,
                    })
                  }
                  onMouseLeave={() => setHoveredInfo(null)}
                />
                {barH > 12 && barW >= 18 && (
                  <text
                    x={x + barW / 2}
                    y={y - 4}
                    textAnchor="middle"
                    className="fill-slate-500 text-[9px] font-semibold"
                  >
                    {pair.formatted}
                  </text>
                )}
              </g>
            );
          })}
      </svg>

      {/* Clean Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-2.5">
        {mode === "combined_bars" && (
          <span className="text-[11px] font-semibold text-slate-400">
            Principales combinaisons :
          </span>
        )}
        {legendItems.map((item) => (
          <div
            key={item.key}
            className="inline-flex items-center gap-1.5 text-[11px] text-slate-600"
          >
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <span>{truncateLabel(item.label, 28)}</span>
          </div>
        ))}
        {mode === "combined_bars" && combinedPairs.length > 8 && (
          <span className="text-[11px] text-slate-400">
            +{combinedPairs.length - 8} autres (survolez les barres)
          </span>
        )}
      </div>
    </div>
  );
}
