"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  LayoutGrid,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  APPRECIATION_LEVELS,
  PROJECT_CONFIRMED_META,
  getAppreciationMeta,
} from "@/lib/constants/domains";
import {
  DIMENSION_LABELS,
  METRIC_LABELS,
  computePivotTable,
  type EnrichedInternship,
  type PivotCell,
  type PivotFilters,
} from "@/lib/analytics/pivotEngine";
import { PivotChartSvg } from "@/components/PivotChartSvg";
import { StarRating } from "@/components/StarRating";
import type {
  ChartViewMode,
  Domain,
  PivotDimension,
  PivotMetric,
  ProjectConfirmed,
  Trainee,
} from "@/types/crm";

interface PivotChartsViewProps {
  enriched: EnrichedInternship[];
  domains: Domain[];
  trainees: Trainee[];
  onOpenTrainee: (traineeId: string) => void;
}

const PRESETS: Array<{
  label: string;
  rowDim: PivotDimension;
  colDim: PivotDimension;
  metric: PivotMetric;
}> = [
  {
    label: "Domaine × Appréciation",
    rowDim: "domain",
    colDim: "appreciation",
    metric: "count",
  },
  {
    label: "Domaine × Projet",
    rowDim: "domain",
    colDim: "projetConfirme",
    metric: "count",
  },
  {
    label: "Domaine × Promo",
    rowDim: "domain",
    colDim: "promotion",
    metric: "count",
  },
  {
    label: "Mois × Domaine",
    rowDim: "periode",
    colDim: "domain",
    metric: "count",
  },
  {
    label: "Conseiller × Avis",
    rowDim: "referent",
    colDim: "appreciation",
    metric: "percent_row",
  },
];

const CHART_MODES: Array<{ id: ChartViewMode; label: string }> = [
  { id: "grouped_by_row", label: "Par ligne" },
  { id: "grouped_by_col", label: "Par colonne" },
  { id: "stacked_count", label: "Empilé" },
  { id: "combined_bars", label: "Combinaisons" },
];

export function PivotChartsView({
  enriched,
  domains,
  trainees,
  onOpenTrainee,
}: PivotChartsViewProps) {
  const [rowDim, setRowDim] = useState<PivotDimension>("domain");
  const [colDim, setColDim] = useState<PivotDimension>("appreciation");
  const [metric, setMetric] = useState<PivotMetric>("count");
  const [showControls, setShowControls] = useState(false);

  // Default to clean single chart; user can toggle 4-view grid in 1 click
  const [layoutMode, setLayoutMode] = useState<"single" | "grid4">("single");
  const [singleChartMode, setSingleChartMode] =
    useState<ChartViewMode>("grouped_by_row");

  const [filters, setFilters] = useState<PivotFilters>({
    domainId: "all",
    appreciation: "all",
    promotion: "all",
    projetConfirme: "all",
    referent: "all",
  });

  const [drillDown, setDrillDown] = useState<{
    title: string;
    items: EnrichedInternship[];
  } | null>(null);

  const promotions = useMemo(
    () =>
      Array.from(
        new Set(trainees.map((t) => t.promotion.trim() || "Sans promotion")),
      ).sort((a, b) => a.localeCompare(b, "fr")),
    [trainees],
  );

  const referents = useMemo(
    () =>
      Array.from(
        new Set(trainees.map((t) => t.referent.trim() || "Non assigné")),
      ).sort((a, b) => a.localeCompare(b, "fr")),
    [trainees],
  );

  const pivot = useMemo(
    () => computePivotTable(enriched, rowDim, colDim, metric, filters),
    [enriched, rowDim, colDim, metric, filters],
  );

  const activeFiltersCount = Object.values(filters).filter(
    (v) => v !== "all",
  ).length;

  function getCellIntensityClass(cell: PivotCell): string {
    if (cell.rawCount === 0) return "text-slate-300";
    if (metric === "positive_rate" || metric === "avg_note") {
      const score = metric === "avg_note" ? cell.avgNote * 20 : cell.positiveRate;
      if (score >= 80) return "bg-emerald-50/70 text-emerald-800 font-semibold";
      if (score >= 60) return "bg-[#FFF4EE] text-[#C9471A] font-semibold";
      if (score >= 40) return "bg-amber-50/70 text-amber-900 font-medium";
      return "bg-rose-50/70 text-rose-800 font-medium";
    }
    const ratio =
      pivot.grandTotal.rawCount > 0
        ? cell.rawCount / pivot.grandTotal.rawCount
        : 0;
    if (ratio >= 0.08) return "bg-[#FFEDD5] text-[#9A3412] font-bold";
    if (ratio >= 0.03) return "bg-[#FFF7ED] text-[#C9471A] font-semibold";
    return "text-slate-700 font-medium";
  }

  function resetFilters() {
    setFilters({
      domainId: "all",
      appreciation: "all",
      promotion: "all",
      projetConfirme: "all",
      referent: "all",
    });
  }

  return (
    <div className="space-y-6">
      {/* Slim Top Toolbar */}
      <div className="no-print space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((preset) => {
              const active =
                preset.rowDim === rowDim &&
                preset.colDim === colDim &&
                preset.metric === metric;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setRowDim(preset.rowDim);
                    setColDim(preset.colDim);
                    setMetric(preset.metric);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#E85C2A] text-white"
                      : "bg-white border border-[#EDE6DE] text-[#575049] hover:text-[#1E1B18]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              showControls || activeFiltersCount > 0
                ? "border-[#FDBA74] bg-[#FFF4EE] text-[#C9471A]"
                : "border-[#EDE6DE] bg-white text-[#575049] hover:text-[#1E1B18]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Axes & Filtres
            {activeFiltersCount > 0 && (
              <span className="rounded-full bg-[#E85C2A] px-1.5 py-0.5 text-[10px] text-white">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>

        {/* Collapsible Axes & Filters Drawer */}
        {showControls && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Lignes
                </label>
                <select
                  value={rowDim}
                  onChange={(e) => setRowDim(e.target.value as PivotDimension)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold"
                >
                  {(Object.keys(DIMENSION_LABELS) as PivotDimension[]).map((k) => (
                    <option key={k} value={k}>
                      {DIMENSION_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-center sm:col-span-1">
                <button
                  type="button"
                  onClick={() => {
                    setRowDim(colDim);
                    setColDim(rowDim);
                  }}
                  title="Inverser lignes et colonnes"
                  className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Colonnes
                </label>
                <select
                  value={colDim}
                  onChange={(e) => setColDim(e.target.value as PivotDimension)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold"
                >
                  {(Object.keys(DIMENSION_LABELS) as PivotDimension[]).map((k) => (
                    <option key={k} value={k}>
                      {DIMENSION_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Valeur affichée
                </label>
                <select
                  value={metric}
                  onChange={(e) => setMetric(e.target.value as PivotMetric)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold"
                >
                  {(Object.keys(METRIC_LABELS) as PivotMetric[]).map((k) => (
                    <option key={k} value={k}>
                      {METRIC_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <select
                value={filters.domainId}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, domainId: e.target.value }))
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <option value="all">Tous domaines</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={filters.appreciation}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, appreciation: e.target.value }))
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <option value="all">Toutes appréciations</option>
                {APPRECIATION_LEVELS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>

              <select
                value={filters.promotion}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, promotion: e.target.value }))
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <option value="all">Toutes promotions</option>
                {promotions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                value={filters.referent}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, referent: e.target.value }))
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <option value="all">Tous référents</option>
                {referents.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                value={filters.projetConfirme}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, projetConfirme: e.target.value }))
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <option value="all">Tous statuts projet</option>
                {(Object.keys(PROJECT_CONFIRMED_META) as ProjectConfirmed[]).map(
                  (k) => (
                    <option key={k} value={k}>
                      {PROJECT_CONFIRMED_META[k].label}
                    </option>
                  ),
                )}
              </select>

              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#E85C2A] hover:underline ml-1 cursor-pointer"
                >
                  Effacer filtres
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Clean Pivot Table */}
      <div className="print-break-inside-avoid rounded-2xl border border-[#EDE6DE] bg-white p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#1E1B18]">
              {DIMENSION_LABELS[rowDim]} × {DIMENSION_LABELS[colDim]}
            </h3>
            <p className="text-xs text-slate-400">
              {METRIC_LABELS[metric]} · {pivot.filteredItems.length} stages · cliquez une case pour voir les fiches
            </p>
          </div>
        </div>

        {pivot.rowKeys.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
            Aucun stage ne correspond aux filtres actifs.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 text-left font-semibold">
                    {DIMENSION_LABELS[rowDim]}
                  </th>
                  {pivot.colKeys.map((c) => (
                    <th
                      key={c.key}
                      className="px-3 py-2.5 text-center font-semibold whitespace-nowrap"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {c.color && (
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                        )}
                        {c.label}
                      </span>
                    </th>
                  ))}
                  <th className="pl-3 py-2.5 text-center font-bold text-[#1E1B18]">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pivot.rowKeys.map((r) => {
                  const rowTotal = pivot.rowTotals[r.key];
                  return (
                    <tr key={r.key} className="hover:bg-[#FAF8F5]">
                      <td className="py-2.5 pr-4 font-semibold text-[#1E1B18] whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          {r.color && (
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: r.color }}
                            />
                          )}
                          {r.label}
                        </span>
                      </td>
                      {pivot.colKeys.map((c) => {
                        const cell = pivot.cells[r.key]?.[c.key];
                        const clickable = (cell?.rawCount ?? 0) > 0;
                        return (
                          <td
                            key={c.key}
                            onClick={() => {
                              if (clickable && cell) {
                                setDrillDown({
                                  title: `${r.label} × ${c.label}`,
                                  items: cell.items,
                                });
                              }
                            }}
                            className={`px-3 py-2.5 text-center font-mono rounded-md transition ${
                              cell ? getCellIntensityClass(cell) : ""
                            } ${
                              clickable
                                ? "cursor-pointer hover:ring-1 hover:ring-[#E85C2A]"
                                : ""
                            }`}
                          >
                            {cell?.formattedValue ?? "—"}
                          </td>
                        );
                      })}
                      <td
                        onClick={() => {
                          if (rowTotal && rowTotal.rawCount > 0) {
                            setDrillDown({
                              title: `${r.label} (Total)`,
                              items: rowTotal.items,
                            });
                          }
                        }}
                        className="pl-3 py-2.5 text-center font-mono font-bold text-[#1E1B18] cursor-pointer hover:text-[#E85C2A]"
                      >
                        {rowTotal?.formattedValue ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 font-bold text-[#1E1B18]">
                  <td className="py-2.5 pr-4">Total</td>
                  {pivot.colKeys.map((c) => {
                    const colTotal = pivot.colTotals[c.key];
                    return (
                      <td
                        key={c.key}
                        onClick={() => {
                          if (colTotal && colTotal.rawCount > 0) {
                            setDrillDown({
                              title: `${c.label} (Total)`,
                              items: colTotal.items,
                            });
                          }
                        }}
                        className="px-3 py-2.5 text-center font-mono cursor-pointer hover:text-[#E85C2A]"
                      >
                        {colTotal?.formattedValue ?? "—"}
                      </td>
                    );
                  })}
                  <td className="pl-3 py-2.5 text-center font-mono">
                    {pivot.grandTotal.formattedValue}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Charts Section: Clean 1-chart default + 1-click 4-view grid */}
      <div className="space-y-3">
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-white border border-slate-200/80 p-1">
            {CHART_MODES.map((m) => {
              const active = layoutMode === "single" && singleChartMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setLayoutMode("single");
                    setSingleChartMode(m.id);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#E85C2A] text-white"
                      : "text-[#575049] hover:text-[#1E1B18]"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              setLayoutMode((m) => (m === "grid4" ? "single" : "grid4"))
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              layoutMode === "grid4"
                ? "border-[#FDBA74] bg-[#FFF4EE] text-[#C9471A]"
                : "border-[#EDE6DE] bg-white text-[#575049] hover:text-[#1E1B18]"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {layoutMode === "grid4" ? "Revenir à 1 graphique" : "Comparer les 4 vues"}
          </button>
        </div>

        {layoutMode === "grid4" ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <PivotChartSvg
              pivot={pivot}
              mode="grouped_by_row"
              metric={metric}
              title={`1. Par ${DIMENSION_LABELS[rowDim]}`}
              compact
            />
            <PivotChartSvg
              pivot={pivot}
              mode="grouped_by_col"
              metric={metric}
              title={`2. Par ${DIMENSION_LABELS[colDim]}`}
              compact
            />
            <PivotChartSvg
              pivot={pivot}
              mode="stacked_count"
              metric={metric}
              title={`3. Cumul empilé (${DIMENSION_LABELS[rowDim]})`}
              compact
            />
            <PivotChartSvg
              pivot={pivot}
              mode="combined_bars"
              metric={metric}
              title="4. Toutes combinaisons"
              compact
            />
          </div>
        ) : (
          <PivotChartSvg
            pivot={pivot}
            mode={singleChartMode}
            metric={metric}
            title={`${DIMENSION_LABELS[rowDim]} × ${DIMENSION_LABELS[colDim]} (${METRIC_LABELS[metric]})`}
          />
        )}
      </div>

      {/* Drill-down Drawer */}
      {drillDown && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h4 className="text-sm font-bold text-[#1E1B18]">
                  {drillDown.title}
                </h4>
                <p className="text-xs text-slate-500">
                  {drillDown.items.length} stage(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrillDown(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-4">
              {drillDown.items.map(({ internship, trainee, domain }) => {
                const app = getAppreciationMeta(internship.appreciation);
                return (
                  <div
                    key={internship.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="space-y-1 min-w-[220px] flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-sm font-bold text-[#16243E]">
                          {trainee
                            ? `${trainee.nom.toUpperCase()} ${trainee.prenom}`
                            : "Stagiaire"}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold" style={{ color: domain?.color }}>
                          {domain?.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${app.bgClass} ${app.textClass}`}
                        >
                          {app.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {internship.sousMetier} — {internship.entreprise}
                      </p>
                      {internship.commentaireStagiaire && (
                        <p className="text-xs italic text-slate-500">
                          « {internship.commentaireStagiaire} »
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <StarRating value={internship.note} showValue />
                      {trainee && (
                        <button
                          type="button"
                          onClick={() => {
                            setDrillDown(null);
                            onOpenTrainee(trainee.id);
                          }}
                          className="rounded-lg border border-[#EDE6DE] px-2.5 py-1.5 text-xs font-semibold text-[#E85C2A] hover:bg-[#FFF4EE] cursor-pointer"
                        >
                          Fiche →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
