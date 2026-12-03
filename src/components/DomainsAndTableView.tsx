"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  DOMAIN_COLOR_PALETTE,
  PROJECT_CONFIRMED_META,
  getAppreciationMeta,
} from "@/lib/constants/domains";
import type {
  DomainPerformance,
  EnrichedInternship,
} from "@/lib/analytics/pivotEngine";
import { StarRating } from "@/components/StarRating";
import type { Domain } from "@/types/crm";

interface DomainsAndTableViewProps {
  rankings: DomainPerformance[];
  enriched: EnrichedInternship[];
  domains: Domain[];
  focusedDomainId: string | null;
  onFocusDomain: (domainId: string | null) => void;
  onOpenTrainee: (traineeId: string) => void;
  onSaveDomain: (
    data: { name: string; color: string; description?: string },
    existingId?: string,
  ) => void;
  onDeleteDomain: (domainId: string) => void;
}

const PAGE_SIZE = 25;

export function DomainsAndTableView({
  rankings,
  enriched,
  domains,
  focusedDomainId,
  onFocusDomain,
  onOpenTrainee,
  onSaveDomain,
  onDeleteDomain,
}: DomainsAndTableViewProps) {
  const [subTab, setSubTab] = useState<"domains" | "raw_table">("domains");
  const [searchTable, setSearchTable] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [domainModalOpen, setDomainModalOpen] = useState(false);
  const [editingDomain, setEditingDomain] = useState<Domain | null>(null);
  const [domName, setDomName] = useState("");
  const [domColor, setDomColor] = useState(DOMAIN_COLOR_PALETTE[0]);
  const [domDesc, setDomDesc] = useState("");

  const focusedPerf = useMemo(
    () => rankings.find((r) => r.domain.id === focusedDomainId) ?? null,
    [rankings, focusedDomainId],
  );

  const filteredRows = useMemo(() => {
    const q = searchTable.trim().toLowerCase();
    return enriched
      .filter((item) => {
        if (
          domainFilter !== "all" &&
          item.internship.domainId !== domainFilter
        ) {
          return false;
        }
        if (!q) return true;
        const traineeName = item.trainee
          ? `${item.trainee.nom} ${item.trainee.prenom}`.toLowerCase()
          : "";
        return (
          traineeName.includes(q) ||
          (item.domain?.name ?? "").toLowerCase().includes(q) ||
          item.internship.sousMetier.toLowerCase().includes(q) ||
          item.internship.entreprise.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        b.internship.dateDebut.localeCompare(a.internship.dateDebut),
      );
  }, [enriched, searchTable, domainFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredRows.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  function openNewDomainModal() {
    setEditingDomain(null);
    setDomName("");
    setDomColor(
      DOMAIN_COLOR_PALETTE[domains.length % DOMAIN_COLOR_PALETTE.length],
    );
    setDomDesc("");
    setDomainModalOpen(true);
  }

  function openEditDomainModal(domain: Domain) {
    setEditingDomain(domain);
    setDomName(domain.name);
    setDomColor(domain.color);
    setDomDesc(domain.description ?? "");
    setDomainModalOpen(true);
  }

  function handleSaveDomainForm(e: React.FormEvent) {
    e.preventDefault();
    if (!domName.trim()) return;
    onSaveDomain(
      {
        name: domName.trim(),
        color: domColor,
        description: domDesc.trim() || undefined,
      },
      editingDomain?.id,
    );
    setDomainModalOpen(false);
  }

  return (
    <div className="space-y-5">
      {/* Clean Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl bg-white border border-slate-200/80 p-1">
          <button
            type="button"
            onClick={() => setSubTab("domains")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              subTab === "domains"
                ? "bg-[#16243E] text-white"
                : "text-slate-600 hover:text-[#16243E]"
            }`}
          >
            Grands domaines ({domains.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("raw_table")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              subTab === "raw_table"
                ? "bg-[#16243E] text-white"
                : "text-slate-600 hover:text-[#16243E]"
            }`}
          >
            Liste des stages ({enriched.length})
          </button>
        </div>

        <button
          type="button"
          onClick={openNewDomainModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#16243E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#24385D] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Nouveau domaine
        </button>
      </div>

      {/* Sub-tab 1: Clean Domains Grid */}
      {subTab === "domains" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rankings.map((perf) => (
            <div
              key={perf.domain.id}
              onClick={() => onFocusDomain(perf.domain.id)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/70 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm cursor-pointer"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: perf.domain.color }}
                    />
                    <h3 className="text-sm font-bold text-[#16243E] group-hover:text-blue-700">
                      {perf.domain.name}
                    </h3>
                  </div>

                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEditDomainModal(perf.domain)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      title="Modifier"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {perf.totalStages === 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Supprimer "${perf.domain.name}" ?`,
                            )
                          ) {
                            onDeleteDomain(perf.domain.id);
                          }
                        }}
                        className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-emerald-700">
                    {perf.totalStages > 0 ? `${perf.positiveRate}%` : "—"}
                  </span>
                  <span className="text-xs text-slate-500">
                    {perf.totalStages} stages ·{" "}
                    {perf.totalStages > 0 ? `${perf.avgNote.toFixed(1)}★` : "—"}
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${perf.totalStages > 0 ? perf.positiveRate : 0}%`,
                      backgroundColor: perf.domain.color,
                    }}
                  />
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>{perf.uniqueTrainees} stagiaire(s)</span>
                <span className="font-semibold text-blue-600">Détail →</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sub-tab 2: Paginated Clean Flat Table */}
      {subTab === "raw_table" && (
        <div className="rounded-2xl border border-slate-200/70 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchTable}
                onChange={(e) => {
                  setSearchTable(e.target.value);
                  setPage(1);
                }}
                placeholder="Filtrer par stagiaire, métier, entreprise…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-2 text-xs"
              />
            </div>
            <select
              value={domainFilter}
              onChange={(e) => {
                setDomainFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium"
            >
              <option value="all">Tous les domaines</option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">Stagiaire</th>
                  <th className="px-3 py-2.5 font-semibold">Promotion</th>
                  <th className="px-3 py-2.5 font-semibold">Grand Domaine</th>
                  <th className="px-3 py-2.5 font-semibold">Sous-métier</th>
                  <th className="px-3 py-2.5 font-semibold">Entreprise</th>
                  <th className="px-3 py-2.5 font-semibold">Appréciation</th>
                  <th className="px-3 py-2.5 font-semibold">Note</th>
                  <th className="pl-3 py-2.5 font-semibold">Projet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pagedRows.map(({ internship, trainee, domain }) => {
                  const app = getAppreciationMeta(internship.appreciation);
                  const proj =
                    PROJECT_CONFIRMED_META[internship.projetConfirme];
                  return (
                    <tr
                      key={internship.id}
                      onClick={() => trainee && onOpenTrainee(trainee.id)}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-2.5 pr-3 font-bold text-[#16243E] whitespace-nowrap">
                        {trainee
                          ? `${trainee.nom.toUpperCase()} ${trainee.prenom}`
                          : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                        {trainee?.promotion ?? "—"}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: domain?.color ?? "#64748B",
                            }}
                          />
                          {domain?.name ?? "Autre"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        {internship.sousMetier}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">
                        {internship.entreprise}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${app.bgClass} ${app.textClass}`}
                        >
                          {app.label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <StarRating value={internship.note} />
                      </td>
                      <td className="pl-3 py-2.5 whitespace-nowrap">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${proj.badgeClass}`}
                        >
                          {proj.shortLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>
                Page {safePage} sur {totalPages} ({filteredRows.length} stages)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Focused Domain Modal */}
      {focusedPerf && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: focusedPerf.domain.color }}
                />
                <div>
                  <h3 className="text-base font-bold text-[#16243E]">
                    {focusedPerf.domain.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {focusedPerf.totalStages} stage(s) · {focusedPerf.positiveRate}% positif · {focusedPerf.avgNote.toFixed(1)}/5
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onFocusDomain(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-6">
              {focusedPerf.internships.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Aucun stage dans ce domaine pour le moment.
                </p>
              ) : (
                focusedPerf.internships.map(({ internship, trainee }) => {
                  const app = getAppreciationMeta(internship.appreciation);
                  return (
                    <div
                      key={internship.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div className="space-y-1 flex-1 min-w-[220px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#16243E]">
                            {trainee
                              ? `${trainee.prenom} ${trainee.nom.toUpperCase()}`
                              : "Stagiaire"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${app.bgClass} ${app.textClass}`}
                          >
                            {app.label}
                          </span>
                          <StarRating value={internship.note} showValue />
                        </div>
                        <p className="text-xs text-slate-600">
                          {internship.sousMetier} · {internship.entreprise}
                        </p>
                        {internship.commentaireStagiaire && (
                          <p className="text-xs italic text-slate-500">
                            « {internship.commentaireStagiaire} »
                          </p>
                        )}
                      </div>
                      {trainee && (
                        <button
                          type="button"
                          onClick={() => {
                            onFocusDomain(null);
                            onOpenTrainee(trainee.id);
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 cursor-pointer"
                        >
                          Fiche →
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Domain Create/Edit Modal */}
      {domainModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-[#16243E]">
                {editingDomain ? "Modifier le domaine" : "Nouveau grand domaine"}
              </h3>
              <button
                type="button"
                onClick={() => setDomainModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveDomainForm} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom du domaine *
                </label>
                <input
                  required
                  type="text"
                  value={domName}
                  onChange={(e) => setDomName(e.target.value)}
                  placeholder="Ex : Culture / Événementiel"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Couleur associée
                </label>
                <div className="flex flex-wrap gap-2">
                  {DOMAIN_COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDomColor(c)}
                      style={{ backgroundColor: c }}
                      className={`h-7 w-7 rounded-full cursor-pointer ${
                        domColor === c
                          ? "ring-2 ring-offset-2 ring-[#16243E]"
                          : ""
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={domDesc}
                  onChange={(e) => setDomDesc(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDomainModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
