"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Printer, X } from "lucide-react";
import { getAppreciationMeta } from "@/lib/constants/domains";
import {
  computePivotTable,
  type DomainPerformance,
  type EnrichedInternship,
  type GlobalSummary,
} from "@/lib/analytics/pivotEngine";
import { LOGO_SRC } from "@/lib/constants/assets";
import { PivotChartSvg } from "@/components/PivotChartSvg";

interface PdfReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: GlobalSummary;
  rankings: DomainPerformance[];
  enriched: EnrichedInternship[];
}

export function PdfReportModal({
  isOpen,
  onClose,
  summary,
  rankings,
  enriched,
}: PdfReportModalProps) {
  const [title, setTitle] = useState("Bilan des Stages & Domaines Appréciés — E2C");
  const [subtitle, setSubtitle] = useState(
    "Synthèse pédagogique issue du suivi UP2C",
  );
  const [includeGlobal, setIncludeGlobal] = useState(true);
  const [includePivotCharts, setIncludePivotCharts] = useState(true);
  const [includeDetails, setIncludeDetails] = useState(true);

  const pivot = useMemo(
    () =>
      computePivotTable(enriched, "domain", "appreciation", "count", {
        domainId: "all",
        appreciation: "all",
        promotion: "all",
        projetConfirme: "all",
        referent: "all",
      }),
    [enriched],
  );

  if (!isOpen) return null;

  const activeRankings = rankings.filter((r) => r.totalStages > 0);
  const generatedDate = new Date().toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/60 backdrop-blur-xs print:static print:bg-white print:p-0">
      {/* Modal Control Bar (hidden on print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-sm font-extrabold text-[#1E1B18]">
            Aperçu du rapport PDF / Impression
          </h2>
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeGlobal}
              onChange={(e) => setIncludeGlobal(e.target.checked)}
            />
            Vue Globale & Podium
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includePivotCharts}
              onChange={(e) => setIncludePivotCharts(e.target.checked)}
            />
            Croisé Dynamique & Graphiques
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeDetails}
              onChange={(e) => setIncludeDetails(e.target.checked)}
            />
            Détail par stagiaire
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#E85C2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#CF4B1B] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Enregistrer en PDF / Imprimer
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Printable Sheet Container */}
      <div className="flex-1 overflow-y-auto p-6 print:overflow-visible print:p-0">
        <div className="mx-auto max-w-5xl rounded-2xl bg-white p-8 shadow-xl print:max-w-none print:rounded-none print:p-0 print:shadow-none space-y-6">
          {/* Editable Title (inputs hidden on print, static text shown on print) */}
          <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Titre du rapport PDF
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                Sous-titre / Contexte
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* Report Header with Official E2C Logo */}
          <div className="flex items-center justify-between border-b-2 border-[#E85C2A] pb-4 gap-4">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#EDE6DE] bg-white">
                <Image
                  src={LOGO_SRC}
                  alt="Logo E2C Hauts-de-Seine"
                  width={64}
                  height={64}
                  unoptimized
                  className="h-full w-full scale-115 object-contain"
                />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#E85C2A]">
                  École de la Deuxième Chance · Hauts-de-Seine
                </div>
                <h1 className="mt-0.5 text-2xl font-extrabold text-[#1E1B18]">
                  {title}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
              </div>
            </div>
            <div className="text-right text-xs text-slate-500 shrink-0">
              Édité le {generatedDate}
            </div>
          </div>

          {/* Section 1: Global KPIs + Domain Ranking */}
          {includeGlobal && (
            <div className="space-y-5">
              <div className="grid grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Stagiaires suivis
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-[#16243E]">
                    {summary.totalTrainees}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {summary.traineesWithStages} avec stage(s)
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Stages réalisés
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-[#16243E]">
                    {summary.totalInternships}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {summary.activeDomainsCount} domaines testés
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-emerald-700">
                    Avis positifs
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-emerald-800">
                    {summary.positiveRate}%
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    Note moyenne : {summary.avgNote.toFixed(1)}/5
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-[11px] font-bold uppercase text-slate-500">
                    Projets confirmés
                  </div>
                  <div className="mt-1 text-2xl font-extrabold text-[#16243E]">
                    {summary.confirmedProjectsCount}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {summary.confirmedProjectsRate}% des stages
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#16243E] mb-2">
                  Classement : ce qui plaît le plus par grand domaine
                </h3>
                <table className="w-full border-collapse text-xs border border-[#EDE6DE]">
                  <thead className="bg-[#FFF4EE] text-[#1E1B18]">
                    <tr>
                      <th className="border border-slate-200 px-3 py-2 text-left">
                        Rang
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-left">
                        Grand domaine
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-center">
                        Stages
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-center">
                        A adoré
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-center">
                        A aimé
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-center">
                        Mitigé / Pas aimé
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-center">
                        Taux positif
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-center">
                        Note moy.
                      </th>
                      <th className="border border-slate-200 px-3 py-2 text-center">
                        Projets confirmés
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeRankings.map((r, idx) => (
                      <tr key={r.domain.id}>
                        <td className="border border-slate-200 px-3 py-1.5 font-bold">
                          #{idx + 1}
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 font-bold text-[#16243E]">
                          {r.domain.name}
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 text-center font-mono">
                          {r.totalStages}
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 text-center font-mono text-emerald-700 font-semibold">
                          {r.adoreCount}
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 text-center font-mono text-blue-700 font-semibold">
                          {r.aimeCount}
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 text-center font-mono text-amber-700">
                          {r.mitigeCount + r.pasAimeCount}
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 text-center font-mono font-bold">
                          {r.positiveRate}%
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 text-center font-mono">
                          {r.avgNote.toFixed(1)}/5
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 text-center font-mono">
                          {r.confirmedCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Section 2: Pivot Charts */}
          {includePivotCharts && pivot.rowKeys.length > 0 && (
            <div className="print-page-break space-y-4">
              <h3 className="text-sm font-extrabold text-[#16243E]">
                Vues graphiques : Domaine × Appréciation
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <PivotChartSvg
                  pivot={pivot}
                  mode="grouped_by_row"
                  metric="count"
                  title="Répartition par Grand Domaine"
                  compact
                />
                <PivotChartSvg
                  pivot={pivot}
                  mode="stacked_count"
                  metric="count"
                  title="Cumul des appréciations par Domaine"
                  compact
                />
              </div>
            </div>
          )}

          {/* Section 3: Individual Stage Rows */}
          {includeDetails && enriched.length > 0 && (
            <div className="print-page-break space-y-3">
              <h3 className="text-sm font-extrabold text-[#16243E]">
                Détail individuel des stages ({enriched.length})
              </h3>
              <table className="w-full border-collapse text-[11px] border border-[#EDE6DE]">
                <thead className="bg-[#FFF4EE] text-[#1E1B18]">
                  <tr>
                    <th className="border border-slate-200 px-2.5 py-1.5 text-left">
                      Stagiaire
                    </th>
                    <th className="border border-slate-200 px-2.5 py-1.5 text-left">
                      Domaine
                    </th>
                    <th className="border border-slate-200 px-2.5 py-1.5 text-left">
                      Sous-métier & Entreprise
                    </th>
                    <th className="border border-slate-200 px-2.5 py-1.5 text-center">
                      Appréciation
                    </th>
                    <th className="border border-slate-200 px-2.5 py-1.5 text-center">
                      Note
                    </th>
                    <th className="border border-slate-200 px-2.5 py-1.5 text-left">
                      Retour stagiaire
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {enriched.map(({ internship, trainee, domain }) => (
                    <tr key={internship.id}>
                      <td className="border border-slate-200 px-2.5 py-1.5 font-semibold whitespace-nowrap">
                        {trainee
                          ? `${trainee.nom.toUpperCase()} ${trainee.prenom}`
                          : "—"}
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5 whitespace-nowrap">
                        {domain?.name ?? "Autre"}
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5">
                        <strong>{internship.sousMetier}</strong> ·{" "}
                        {internship.entreprise}
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5 text-center whitespace-nowrap">
                        {getAppreciationMeta(internship.appreciation).label}
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5 text-center font-mono">
                        {internship.note}/5
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5 text-slate-600">
                        {internship.commentaireStagiaire || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
