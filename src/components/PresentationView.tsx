"use client";

import { ArrowRight, Star } from "lucide-react";
import { getAppreciationMeta } from "@/lib/constants/domains";
import type {
  DomainPerformance,
  EnrichedInternship,
  GlobalSummary,
} from "@/lib/analytics/pivotEngine";

interface PresentationViewProps {
  summary: GlobalSummary;
  rankings: DomainPerformance[];
  enriched: EnrichedInternship[];
  onInspectDomain: (domainId: string) => void;
  onOpenTrainee: (traineeId: string) => void;
  onGoToPivot: () => void;
}

export function PresentationView({
  summary,
  rankings,
  enriched,
  onInspectDomain,
  onOpenTrainee,
  onGoToPivot,
}: PresentationViewProps) {
  const activeRankings = rankings.filter((r) => r.totalStages > 0);
  const topThree = activeRankings.slice(0, 3);
  const maxDomainStages = Math.max(
    1,
    ...activeRankings.map((r) => r.totalStages),
  );

  const highlightQuotes = enriched
    .filter(
      (e) =>
        (e.internship.appreciation === "adore" ||
          e.internship.appreciation === "aime") &&
        e.internship.commentaireStagiaire.trim().length > 10,
    )
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* 4 clean, airy KPIs */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="print-break-inside-avoid rounded-2xl bg-white p-5 border border-[#EDE6DE]">
          <div className="text-xs font-medium text-slate-500">
            Stagiaires suivis
          </div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-[#1E1B18]">
            {summary.totalTrainees}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {summary.traineesWithStages} avec stage · {summary.traineesWithoutStages} en attente
          </div>
        </div>

        <div className="print-break-inside-avoid rounded-2xl bg-white p-5 border border-[#EDE6DE]">
          <div className="text-xs font-medium text-slate-500">
            Stages réalisés
          </div>
          <div className="mt-2 text-3xl font-extrabold tracking-tight text-[#1E1B18]">
            {summary.totalInternships}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Répartis sur {summary.activeDomainsCount} secteurs
          </div>
        </div>

        <div className="print-break-inside-avoid rounded-2xl bg-white p-5 border border-[#EDE6DE]">
          <div className="text-xs font-medium text-slate-500">
            Satisfaction globale
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-[#E85C2A]">
              {summary.positiveRate}%
            </span>
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {summary.avgNote.toFixed(1)}/5
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Stages notés « A aimé » ou « A adoré »
          </div>
        </div>

        <div className="print-break-inside-avoid rounded-2xl bg-white p-5 border border-[#EDE6DE]">
          <div className="text-xs font-medium text-slate-500">
            Projets confirmés
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold tracking-tight text-[#1E1B18]">
              {summary.confirmedProjectsCount}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              ({summary.confirmedProjectsRate}%)
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Pistes métier validées
          </div>
        </div>
      </section>

      {/* Podium Top 3 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1E1B18]">
              Ce qui plaît le plus aux stagiaires
            </h2>
            <p className="text-xs text-slate-500">
              Top 3 des secteurs selon l&apos;appréciation et la note moyenne
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToPivot}
            className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#E85C2A] hover:text-[#CF4B1B] cursor-pointer"
          >
            Tableau croisé
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {topThree.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E5DDD4] bg-white py-10 text-center text-sm text-slate-500">
            Ajoutez des stages pour voir apparaître le classement des domaines.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {topThree.map((item, idx) => (
              <button
                key={item.domain.id}
                type="button"
                onClick={() => onInspectDomain(item.domain.id)}
                className="print-break-inside-avoid text-left rounded-2xl bg-white p-5 border border-[#EDE6DE] transition hover:border-[#FDBA74] hover:shadow-sm cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#E85C2A]">
                  <span>#{idx + 1}</span>
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.domain.color }}
                  />
                </div>
                <h3 className="mt-2 text-base font-bold text-[#1E1B18]">
                  {item.domain.name}
                </h3>
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="text-2xl font-extrabold text-emerald-700">
                    {item.positiveRate}%
                  </span>
                  <span className="text-xs text-slate-500">
                    positif · {item.avgNote.toFixed(1)}/5 · {item.totalStages} stages
                  </span>
                </div>
                {item.topSousMetiers.length > 0 && (
                  <p className="mt-2.5 text-xs text-slate-500 truncate">
                    {item.topSousMetiers.slice(0, 2).map((s) => s.name).join(" · ")}
                  </p>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Clean Domain Comparison + Quotes */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Lightweight Domain Table */}
        <div className="print-break-inside-avoid rounded-2xl bg-white p-6 border border-[#EDE6DE] lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1E1B18]">
              Vue par grand domaine
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#15803D]" /> A adoré
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#2563EB]" /> A aimé
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#D97706]" /> Mitigé
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> Pas aimé
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {activeRankings.map((item) => {
              const barWidthPct = Math.max(
                10,
                Math.round((item.totalStages / maxDomainStages) * 100),
              );
              const adorePct = (item.adoreCount / item.totalStages) * 100;
              const aimePct = (item.aimeCount / item.totalStages) * 100;
              const mitigePct = (item.mitigeCount / item.totalStages) * 100;
              const pasAimePct = (item.pasAimeCount / item.totalStages) * 100;

              return (
                <button
                  key={item.domain.id}
                  type="button"
                  onClick={() => onInspectDomain(item.domain.id)}
                  className="w-full py-2.5 text-left hover:bg-slate-50/70 rounded-lg px-2 -mx-2 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                    <span className="font-semibold text-[#1E1B18] truncate">
                      {item.domain.name}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">
                      <strong className="text-emerald-700">{item.positiveRate}%</strong> ·{" "}
                      {item.avgNote.toFixed(1)}★ · {item.totalStages} stages
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      style={{ width: `${barWidthPct}%` }}
                      className="flex h-full rounded-full overflow-hidden"
                    >
                      {adorePct > 0 && (
                        <div style={{ width: `${adorePct}%` }} className="bg-[#15803D]" />
                      )}
                      {aimePct > 0 && (
                        <div style={{ width: `${aimePct}%` }} className="bg-[#2563EB]" />
                      )}
                      {mitigePct > 0 && (
                        <div style={{ width: `${mitigePct}%` }} className="bg-[#D97706]" />
                      )}
                      {pasAimePct > 0 && (
                        <div style={{ width: `${pasAimePct}%` }} className="bg-[#DC2626]" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Minimalist Trainee Quotes */}
        <div className="print-break-inside-avoid rounded-2xl bg-white p-6 border border-[#EDE6DE] lg:col-span-5">
          <h2 className="text-base font-bold text-[#1E1B18] mb-4">
            Retours de stagiaires
          </h2>
          <div className="space-y-4">
            {highlightQuotes.map(({ internship, trainee, domain }) => {
              const app = getAppreciationMeta(internship.appreciation);
              return (
                <button
                  key={internship.id}
                  type="button"
                  onClick={() => trainee && onOpenTrainee(trainee.id)}
                  className="w-full text-left border-l-2 pl-3.5 py-0.5 hover:bg-[#FFF9F5] rounded-r-lg transition cursor-pointer"
                  style={{ borderColor: domain?.color ?? "#E85C2A" }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#1E1B18]">
                      {trainee ? `${trainee.prenom} ${trainee.nom}` : "Stagiaire"}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {domain?.name} · {app.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 italic line-clamp-2">
                    « {internship.commentaireStagiaire} »
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
