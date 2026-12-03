"use client";

import { useState } from "react";
import { Plus, Save, X } from "lucide-react";
import {
  APPRECIATION_LEVELS,
  DOMAIN_COLOR_PALETTE,
  PROJECT_CONFIRMED_META,
} from "@/lib/constants/domains";
import { StarRating } from "@/components/StarRating";
import type {
  AppreciationLevel,
  Domain,
  Internship,
  ProjectConfirmed,
  Trainee,
} from "@/types/crm";

interface InternshipModalProps {
  onClose: () => void;
  trainees: Trainee[];
  domains: Domain[];
  defaultTraineeId?: string;
  editingInternship?: Internship | null;
  onSave: (
    data: Omit<Internship, "id" | "createdAt" | "updatedAt">,
    existingId?: string,
  ) => void;
  onQuickCreateDomain: (name: string, color: string) => Domain;
}

export function InternshipModal({
  onClose,
  trainees,
  domains,
  defaultTraineeId,
  editingInternship,
  onSave,
  onQuickCreateDomain,
}: InternshipModalProps) {
  const today = new Date().toISOString().slice(0, 10);

  const [traineeId, setTraineeId] = useState(
    () => editingInternship?.traineeId ?? defaultTraineeId ?? trainees[0]?.id ?? "",
  );
  const [domainId, setDomainId] = useState(
    () => editingInternship?.domainId ?? domains[0]?.id ?? "",
  );
  const [sousMetier, setSousMetier] = useState(
    () => editingInternship?.sousMetier ?? "",
  );
  const [entreprise, setEntreprise] = useState(
    () => editingInternship?.entreprise ?? "",
  );
  const [dateDebut, setDateDebut] = useState(
    () => editingInternship?.dateDebut ?? today,
  );
  const [dateFin, setDateFin] = useState(
    () => editingInternship?.dateFin ?? today,
  );
  const [appreciation, setAppreciation] = useState<AppreciationLevel>(
    () => editingInternship?.appreciation ?? "aime",
  );
  const [note, setNote] = useState(() => editingInternship?.note ?? 4);
  const [projetConfirme, setProjetConfirme] = useState<ProjectConfirmed>(
    () => editingInternship?.projetConfirme ?? "a_confirmer",
  );
  const [commentaireStagiaire, setCommentaireStagiaire] = useState(
    () => editingInternship?.commentaireStagiaire ?? "",
  );
  const [commentaireTuteur, setCommentaireTuteur] = useState(
    () => editingInternship?.commentaireTuteur ?? "",
  );

  const [creatingDomain, setCreatingDomain] = useState(false);
  const [newDomainName, setNewDomainName] = useState("");
  const [newDomainColor, setNewDomainColor] = useState(DOMAIN_COLOR_PALETTE[0]);

  function handleAppreciationSelect(level: AppreciationLevel) {
    setAppreciation(level);
    // Helpful default stars when changing appreciation (user can still adjust)
    if (level === "adore") setNote(5);
    else if (level === "aime") setNote(4);
    else if (level === "mitige") setNote(3);
    else setNote(2);
  }

  function handleAddQuickDomain() {
    const trimmed = newDomainName.trim();
    if (!trimmed) return;
    const created = onQuickCreateDomain(trimmed, newDomainColor);
    setDomainId(created.id);
    setNewDomainName("");
    setCreatingDomain(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!traineeId || !domainId) return;
    onSave(
      {
        traineeId,
        domainId,
        sousMetier: sousMetier.trim() || "Stage découverte",
        entreprise: entreprise.trim() || "Entreprise partenaire",
        dateDebut,
        dateFin,
        appreciation,
        note,
        projetConfirme,
        commentaireStagiaire: commentaireStagiaire.trim(),
        commentaireTuteur: commentaireTuteur.trim() || undefined,
      },
      editingInternship?.id,
    );
    onClose();
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EDE6DE] bg-[#FAF8F5] px-6 py-4">
          <h2 className="text-base font-bold text-[#1E1B18]">
            {editingInternship ? "Modifier le stage" : "Enregistrer un nouveau stage"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stagiaire *
              </label>
              <select
                required
                value={traineeId}
                onChange={(e) => setTraineeId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {trainees.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nom.toUpperCase()} {t.prenom} ({t.promotion})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Grand domaine *
                </label>
                <button
                  type="button"
                  onClick={() => setCreatingDomain((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E85C2A] hover:underline cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Nouveau domaine
                </button>
              </div>
              <select
                required
                value={domainId}
                onChange={(e) => setDomainId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {creatingDomain && (
            <div className="rounded-xl border border-[#FED7AA] bg-[#FFF4EE] p-3 space-y-2">
              <div className="text-xs font-bold text-[#9A3412]">
                Créer rapidement un nouveau grand domaine
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newDomainName}
                  onChange={(e) => setNewDomainName(e.target.value)}
                  placeholder="Ex : Culture & Spectacle"
                  className="flex-1 min-w-[180px] rounded-lg border border-[#FED7AA] bg-white px-3 py-1.5 text-xs"
                />
                <div className="flex items-center gap-1">
                  {DOMAIN_COLOR_PALETTE.slice(0, 6).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewDomainColor(c)}
                      style={{ backgroundColor: c }}
                      className={`h-5 w-5 rounded-full cursor-pointer ${
                        newDomainColor === c ? "ring-2 ring-offset-1 ring-slate-800" : ""
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAddQuickDomain}
                  className="rounded-lg bg-[#E85C2A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#CF4B1B] cursor-pointer"
                >
                  Ajouter
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sous-métier / Poste précis
              </label>
              <input
                type="text"
                value={sousMetier}
                onChange={(e) => setSousMetier(e.target.value)}
                placeholder="Ex : Vendeur prêt-à-porter, Auxiliaire crèche..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Entreprise / Structure d&apos;accueil
              </label>
              <input
                type="text"
                value={entreprise}
                onChange={(e) => setEntreprise(e.target.value)}
                placeholder="Ex : Boutique Horizon, Crèche Les Petits Pas..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date de début
              </label>
              <input
                type="date"
                value={dateDebut}
                onChange={(e) => setDateDebut(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date de fin
              </label>
              <input
                type="date"
                value={dateFin}
                onChange={(e) => setDateFin(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Appreciation */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Ressenti du stagiaire (ce qui lui a plu)
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {APPRECIATION_LEVELS.map((level) => {
                const selected = appreciation === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => handleAppreciationSelect(level.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
                      selected
                        ? `${level.bgClass} ${level.textClass} border-current ring-2 ring-current/20`
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {level.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Note sur 5 étoiles
              </label>
              <StarRating value={note} onChange={setNote} size="lg" showValue />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Projet professionnel confirmé ?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(PROJECT_CONFIRMED_META) as ProjectConfirmed[]).map(
                  (key) => {
                    const meta = PROJECT_CONFIRMED_META[key];
                    const selected = projetConfirme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setProjetConfirme(key)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          selected
                            ? `${meta.badgeClass} ring-1 ring-current`
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {meta.shortLabel}
                      </button>
                    );
                  },
                )}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Retour du stagiaire (ce qu&apos;il a aimé / moins aimé)
            </label>
            <textarea
              rows={2}
              value={commentaireStagiaire}
              onChange={(e) => setCommentaireStagiaire(e.target.value)}
              placeholder="Ex : Très bon accueil, envie de préparer un CAP dans ce métier..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Avis du tuteur / entreprise (optionnel)
            </label>
            <input
              type="text"
              value={commentaireTuteur}
              onChange={(e) => setCommentaireTuteur(e.target.value)}
              placeholder="Ex : Stagiaire ponctuel et impliqué"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E85C2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#CF4B1B] cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Enregistrer le stage
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
