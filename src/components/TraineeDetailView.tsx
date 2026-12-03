"use client";

import { useMemo, useState } from "react";
import {
  Briefcase,
  Edit3,
  Heart,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import {
  PROJECT_CONFIRMED_META,
  getAppreciationMeta,
} from "@/lib/constants/domains";
import { StarRating } from "@/components/StarRating";
import type { Domain, Internship, Trainee } from "@/types/crm";

interface TraineeDetailViewProps {
  trainees: Trainee[];
  internships: Internship[];
  domains: Domain[];
  selectedTraineeId: string | null;
  onSelectTrainee: (id: string) => void;
  onSaveTrainee: (
    data: Omit<Trainee, "id" | "createdAt" | "updatedAt">,
    existingId?: string,
  ) => Trainee;
  onDeleteTrainee: (traineeId: string) => void;
  onOpenAddInternship: (traineeId: string) => void;
  onOpenEditInternship: (internship: Internship) => void;
  onDeleteInternship: (internshipId: string) => void;
}

export function TraineeDetailView({
  trainees,
  internships,
  domains,
  selectedTraineeId,
  onSelectTrainee,
  onSaveTrainee,
  onDeleteTrainee,
  onOpenAddInternship,
  onOpenEditInternship,
  onDeleteInternship,
}: TraineeDetailViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [promoFilter, setPromoFilter] = useState("all");
  const [stageStatusFilter, setStageStatusFilter] = useState<
    "all" | "with_stages" | "without_stages" | "confirmed"
  >("all");

  const [traineeModalOpen, setTraineeModalOpen] = useState(false);
  const [editingTrainee, setEditingTrainee] = useState<Trainee | null>(null);

  const [formNom, setFormNom] = useState("");
  const [formPrenom, setFormPrenom] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formTelephone, setFormTelephone] = useState("");
  const [formAdresse, setFormAdresse] = useState("");
  const [formPromotion, setFormPromotion] = useState("Promo Automne 2026");
  const [formReferent, setFormReferent] = useState("Claire Martin");
  const [formNotes, setFormNotes] = useState("");

  const domainMap = useMemo(
    () => new Map(domains.map((d) => [d.id, d])),
    [domains],
  );

  const internshipsByTrainee = useMemo(() => {
    const map = new Map<string, Internship[]>();
    for (const s of internships) {
      const list = map.get(s.traineeId) ?? [];
      list.push(s);
      map.set(s.traineeId, list);
    }
    for (const [k, list] of map.entries()) {
      map.set(
        k,
        [...list].sort((a, b) => b.dateDebut.localeCompare(a.dateDebut)),
      );
    }
    return map;
  }, [internships]);

  const promotions = useMemo(
    () =>
      Array.from(
        new Set(trainees.map((t) => t.promotion.trim() || "Sans promotion")),
      ).sort((a, b) => a.localeCompare(b, "fr")),
    [trainees],
  );

  const filteredTrainees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trainees
      .filter((t) => {
        const stages = internshipsByTrainee.get(t.id) ?? [];
        if (
          promoFilter !== "all" &&
          (t.promotion.trim() || "Sans promotion") !== promoFilter
        ) {
          return false;
        }
        if (stageStatusFilter === "with_stages" && stages.length === 0) {
          return false;
        }
        if (stageStatusFilter === "without_stages" && stages.length > 0) {
          return false;
        }
        if (
          stageStatusFilter === "confirmed" &&
          !stages.some((s) => s.projetConfirme === "oui")
        ) {
          return false;
        }
        if (!q) return true;
        const stageText = stages
          .map((s) => {
            const dName = domainMap.get(s.domainId)?.name ?? "";
            return `${dName} ${s.sousMetier} ${s.entreprise}`;
          })
          .join(" ")
          .toLowerCase();
        return (
          `${t.nom} ${t.prenom}`.toLowerCase().includes(q) ||
          `${t.prenom} ${t.nom}`.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          t.referent.toLowerCase().includes(q) ||
          stageText.includes(q)
        );
      })
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  }, [
    trainees,
    searchQuery,
    promoFilter,
    stageStatusFilter,
    internshipsByTrainee,
    domainMap,
  ]);

  const activeTrainee =
    trainees.find((t) => t.id === selectedTraineeId) ??
    filteredTrainees[0] ??
    null;

  const activeStages = useMemo(
    () =>
      activeTrainee ? internshipsByTrainee.get(activeTrainee.id) ?? [] : [],
    [activeTrainee, internshipsByTrainee],
  );

  const personalHighlights = useMemo(() => {
    if (activeStages.length === 0) return null;
    const sorted = [...activeStages].sort((a, b) => {
      const wa = getAppreciationMeta(a.appreciation).weight;
      const wb = getAppreciationMeta(b.appreciation).weight;
      if (wb !== wa) return wb - wa;
      return b.note - a.note;
    });
    const best = sorted[0];
    const bestDomain = domainMap.get(best.domainId);
    const avgNote =
      Math.round(
        (activeStages.reduce((sum, s) => sum + s.note, 0) /
          activeStages.length) *
          10,
      ) / 10;
    const confirmed = activeStages.filter((s) => s.projetConfirme === "oui");
    return { best, bestDomain, avgNote, confirmed };
  }, [activeStages, domainMap]);

  function openNewTraineeModal() {
    setEditingTrainee(null);
    setFormNom("");
    setFormPrenom("");
    setFormEmail("");
    setFormTelephone("");
    setFormAdresse("");
    setFormPromotion("Promo Automne 2026");
    setFormReferent("Claire Martin");
    setFormNotes("");
    setTraineeModalOpen(true);
  }

  function openEditTraineeModal(t: Trainee) {
    setEditingTrainee(t);
    setFormNom(t.nom);
    setFormPrenom(t.prenom);
    setFormEmail(t.email);
    setFormTelephone(t.telephone);
    setFormAdresse(t.adresse);
    setFormPromotion(t.promotion);
    setFormReferent(t.referent);
    setFormNotes(t.notesGenerales ?? "");
    setTraineeModalOpen(true);
  }

  function handleSaveTraineeForm(e: React.FormEvent) {
    e.preventDefault();
    if (!formNom.trim() || !formPrenom.trim()) return;
    const saved = onSaveTrainee(
      {
        nom: formNom.trim(),
        prenom: formPrenom.trim(),
        email: formEmail.trim(),
        telephone: formTelephone.trim(),
        adresse: formAdresse.trim(),
        promotion: formPromotion.trim() || "Sans promotion",
        referent: formReferent.trim() || "Non assigné",
        notesGenerales: formNotes.trim() || undefined,
      },
      editingTrainee?.id,
    );
    onSelectTrainee(saved.id);
    setTraineeModalOpen(false);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Directory */}
      <aside className="rounded-2xl border border-slate-200/70 bg-white p-4 lg:col-span-4 flex flex-col max-h-[calc(100vh-150px)]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-bold text-[#16243E]">
            Stagiaires ({filteredTrainees.length})
          </h2>
          <button
            type="button"
            onClick={openNewTraineeModal}
            className="inline-flex items-center gap-1 rounded-lg bg-[#16243E] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#24385D] cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Nouveau
          </button>
        </div>

        <div className="space-y-2 mb-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher nom, métier, domaine…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-2 text-xs focus:border-blue-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={promoFilter}
              onChange={(e) => setPromoFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-xs"
            >
              <option value="all">Toutes promos</option>
              {promotions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={stageStatusFilter}
              onChange={(e) =>
                setStageStatusFilter(
                  e.target.value as typeof stageStatusFilter,
                )
              }
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-xs"
            >
              <option value="all">Tous statuts</option>
              <option value="with_stages">Avec stage(s)</option>
              <option value="without_stages">Sans stage</option>
              <option value="confirmed">Projet confirmé</option>
            </select>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 pr-1">
          {filteredTrainees.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              Aucun stagiaire trouvé.
            </p>
          ) : (
            filteredTrainees.map((t) => {
              const stages = internshipsByTrainee.get(t.id) ?? [];
              const selected = activeTrainee?.id === t.id;
              const hasConfirmed = stages.some(
                (s) => s.projetConfirme === "oui",
              );

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTrainee(t.id)}
                  className={`w-full rounded-xl px-3 py-2.5 text-left transition cursor-pointer my-0.5 ${
                    selected
                      ? "bg-blue-50/80 ring-1 ring-blue-300"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#16243E] truncate">
                      {t.nom.toUpperCase()} {t.prenom}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        stages.length > 0
                          ? hasConfirmed
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                          : "text-slate-400"
                      }`}
                    >
                      {stages.length} stage{stages.length > 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate">{t.promotion}</span>
                    {stages[0] && (
                      <span className="truncate ml-2 text-slate-500">
                        {domainMap.get(stages[0].domainId)?.name}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Profile & Stages */}
      <section className="lg:col-span-8 space-y-5">
        {!activeTrainee ? (
          <div className="rounded-2xl border border-slate-200/70 bg-white p-12 text-center text-sm text-slate-500">
            Sélectionnez un stagiaire ou importez votre feuille UP2C.
          </div>
        ) : (
          <>
            {/* Clean Profile Card */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#16243E] text-base font-extrabold text-white">
                    {activeTrainee.prenom.slice(0, 1).toUpperCase()}
                    {activeTrainee.nom.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-[#16243E]">
                        {activeTrainee.prenom} {activeTrainee.nom.toUpperCase()}
                      </h2>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {activeTrainee.promotion}
                      </span>
                      <span className="text-xs text-slate-400">
                        · Réf. {activeTrainee.referent}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        {activeTrainee.email || "—"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {activeTrainee.telephone || "—"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {activeTrainee.adresse || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditTraineeModal(activeTrainee)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Supprimer la fiche de ${activeTrainee.prenom} ${activeTrainee.nom} ?`,
                        )
                      ) {
                        onDeleteTrainee(activeTrainee.id);
                      }
                    }}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    title="Supprimer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {activeTrainee.notesGenerales && (
                <p className="mt-3 text-xs text-slate-600 bg-slate-50 rounded-xl px-3.5 py-2">
                  {activeTrainee.notesGenerales}
                </p>
              )}

              {/* Slim single-row synthesis */}
              {personalHighlights && (
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <Heart className="h-3.5 w-3.5" />
                    Préféré : {personalHighlights.bestDomain?.name}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    Moyenne : <StarRating value={personalHighlights.avgNote} showValue />
                  </span>
                  <span className="text-slate-600">
                    Orientation :{" "}
                    <strong className="text-[#16243E]">
                      {personalHighlights.confirmed.length > 0
                        ? domainMap.get(
                            personalHighlights.confirmed[0].domainId,
                          )?.name
                        : "En exploration"}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {/* Clean Stages List */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="text-sm font-bold text-[#16243E]">
                  Parcours de stages ({activeStages.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenAddInternship(activeTrainee.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter un stage
                </button>
              </div>

              {activeStages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
                  <Briefcase className="mx-auto h-7 w-7 text-slate-300 mb-2" />
                  <p className="text-xs text-slate-500">
                    Aucun stage enregistré pour {activeTrainee.prenom}.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeStages.map((s) => {
                    const dom = domainMap.get(s.domainId);
                    const app = getAppreciationMeta(s.appreciation);
                    const proj = PROJECT_CONFIRMED_META[s.projetConfirme];

                    return (
                      <div key={s.id} className="py-4 first:pt-1 last:pb-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{
                                  backgroundColor: dom?.color ?? "#64748B",
                                }}
                              />
                              <span className="font-semibold text-slate-600">
                                {dom?.name ?? "Autre"}
                              </span>
                              <span className="text-slate-300">·</span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${app.bgClass} ${app.textClass}`}
                              >
                                {app.label}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${proj.badgeClass}`}
                              >
                                {proj.shortLabel}
                              </span>
                            </div>

                            <h4 className="text-sm font-bold text-[#16243E]">
                              {s.sousMetier}
                            </h4>
                            <p className="text-xs text-slate-500">
                              {s.entreprise} · {s.dateDebut} → {s.dateFin}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <StarRating value={s.note} showValue />
                            <button
                              type="button"
                              onClick={() => onOpenEditInternship(s)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                              title="Modifier"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm("Supprimer ce stage ?")) {
                                  onDeleteInternship(s.id);
                                }
                              }}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {s.commentaireStagiaire && (
                          <p className="mt-2 text-xs text-slate-600 italic">
                            « {s.commentaireStagiaire} »
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      {/* Trainee Create/Edit Modal */}
      {traineeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-[#16243E]">
                {editingTrainee ? "Modifier la fiche" : "Ajouter un stagiaire"}
              </h3>
              <button
                type="button"
                onClick={() => setTraineeModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTraineeForm} className="p-6 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nom *
                  </label>
                  <input
                    required
                    type="text"
                    value={formNom}
                    onChange={(e) => setFormNom(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prénom *
                  </label>
                  <input
                    required
                    type="text"
                    value={formPrenom}
                    onChange={(e) => setFormPrenom(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="text"
                    value={formTelephone}
                    onChange={(e) => setFormTelephone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Adresse postale
                </label>
                <input
                  type="text"
                  value={formAdresse}
                  onChange={(e) => setFormAdresse(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Promotion
                  </label>
                  <input
                    type="text"
                    value={formPromotion}
                    onChange={(e) => setFormPromotion(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Référent
                  </label>
                  <input
                    type="text"
                    value={formReferent}
                    onChange={(e) => setFormReferent(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes de suivi
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTraineeModalOpen(false)}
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
