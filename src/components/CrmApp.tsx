"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import {
  computeDomainRankings,
  computeGlobalSummary,
  enrichInternships,
} from "@/lib/analytics/pivotEngine";
import {
  downloadDatabaseJson,
  fetchCrmDatabase,
  resetCrmDatabase,
  saveCrmDatabase,
} from "@/lib/storage/crmClient";
import { exportCrmWorkbook } from "@/lib/excel/up2cExcelService";
import { AppHeader } from "@/components/AppHeader";
import { PresentationView } from "@/components/PresentationView";
import { PivotChartsView } from "@/components/PivotChartsView";
import { TraineeDetailView } from "@/components/TraineeDetailView";
import { DomainsAndTableView } from "@/components/DomainsAndTableView";
import { Up2cImportModal } from "@/components/Up2cImportModal";
import { InternshipModal } from "@/components/InternshipModal";
import { PdfReportModal } from "@/components/PdfReportModal";
import type {
  AppView,
  CrmDatabase,
  Domain,
  Internship,
  Trainee,
} from "@/types/crm";

interface ToastMessage {
  id: string;
  text: string;
  kind: "success" | "error";
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function CrmApp() {
  const [db, setDb] = useState<CrmDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [activeView, setActiveView] = useState<AppView>("presentation");
  const [selectedTraineeId, setSelectedTraineeId] = useState<string | null>(
    null,
  );
  const [focusedDomainId, setFocusedDomainId] = useState<string | null>(null);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [internshipModalOpen, setInternshipModalOpen] = useState(false);
  const [internshipModalTraineeId, setInternshipModalTraineeId] = useState<
    string | undefined
  >(undefined);
  const [editingInternship, setEditingInternship] = useState<Internship | null>(
    null,
  );

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (text: string, kind: "success" | "error" = "success") => {
      const id = makeId("toast");
      setToasts((prev) => [...prev, { id, text, kind }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    fetchCrmDatabase()
      .then((loaded) => {
        if (!cancelled) {
          setDb(loaded);
          if (loaded.trainees.length > 0) {
            setSelectedTraineeId(loaded.trainees[0].id);
          }
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
          pushToast("Erreur lors du chargement des données locales.", "error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  const persistDb = useCallback(
    async (nextDb: CrmDatabase, successMessage?: string) => {
      setDb(nextDb);
      setIsSaving(true);
      try {
        const saved = await saveCrmDatabase(nextDb);
        setDb(saved);
        if (successMessage) pushToast(successMessage, "success");
      } catch {
        pushToast(
          "Impossible d'écrire dans le fichier local data/crm-db.json.",
          "error",
        );
      } finally {
        setIsSaving(false);
      }
    },
    [pushToast],
  );

  const enriched = useMemo(() => {
    if (!db) return [];
    return enrichInternships(db.internships, db.trainees, db.domains);
  }, [db]);

  const summary = useMemo(() => {
    if (!db) {
      return computeGlobalSummary([], []);
    }
    return computeGlobalSummary(db.trainees, db.internships);
  }, [db]);

  const rankings = useMemo(() => {
    if (!db) return [];
    return computeDomainRankings(db.domains, enriched);
  }, [db, enriched]);

  if (loading || !db) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5]">
        <div className="rounded-2xl border border-[#EDE6DE] bg-white px-8 py-6 text-center shadow-xs">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#E85C2A] border-t-transparent mb-3" />
          <p className="text-sm font-semibold text-[#1E1B18]">
            Chargement du CRM E2C...
          </p>
        </div>
      </div>
    );
  }

  function handleConfirmImport(params: {
    newTrainees: Array<Omit<Trainee, "id" | "createdAt" | "updatedAt">>;
    updates: Array<{
      existingId: string;
      incoming: Omit<Trainee, "id" | "createdAt" | "updatedAt">;
    }>;
    updateDuplicates: boolean;
  }) {
    if (!db) return;
    const now = new Date().toISOString();

    const created: Trainee[] = params.newTrainees.map((t) => ({
      ...t,
      id: makeId("tr"),
      createdAt: now,
      updatedAt: now,
    }));

    const updateMap = new Map(
      params.updates.map((u) => [u.existingId, u.incoming]),
    );

    const nextTrainees = db.trainees.map((existing) => {
      if (!params.updateDuplicates) return existing;
      const incoming = updateMap.get(existing.id);
      if (!incoming) return existing;
      return {
        ...existing,
        nom: incoming.nom || existing.nom,
        prenom: incoming.prenom || existing.prenom,
        email: incoming.email || existing.email,
        telephone: incoming.telephone || existing.telephone,
        adresse: incoming.adresse || existing.adresse,
        promotion: incoming.promotion || existing.promotion,
        referent: incoming.referent || existing.referent,
        dateEntree: incoming.dateEntree ?? existing.dateEntree,
        updatedAt: now,
      };
    });

    const combined = [...nextTrainees, ...created];
    const nextDb: CrmDatabase = {
      ...db,
      isDemoData: false,
      trainees: combined,
    };

    const updatedCount = params.updateDuplicates ? params.updates.length : 0;
    void persistDb(
      nextDb,
      `Import UP2C terminé : ${created.length} ajouté(s), ${updatedCount} mis à jour.`,
    );
    if (created[0]) {
      setSelectedTraineeId(created[0].id);
    }
  }

  function handleSaveTrainee(
    data: Omit<Trainee, "id" | "createdAt" | "updatedAt">,
    existingId?: string,
  ): Trainee {
    const now = new Date().toISOString();
    if (!db) {
      return { ...data, id: makeId("tr"), createdAt: now, updatedAt: now };
    }

    if (existingId) {
      let updatedTrainee: Trainee | null = null;
      const nextTrainees = db.trainees.map((t) => {
        if (t.id === existingId) {
          updatedTrainee = { ...t, ...data, updatedAt: now };
          return updatedTrainee;
        }
        return t;
      });
      void persistDb(
        { ...db, isDemoData: false, trainees: nextTrainees },
        "Fiche stagiaire mise à jour.",
      );
      return (
        updatedTrainee ?? {
          ...data,
          id: existingId,
          createdAt: now,
          updatedAt: now,
        }
      );
    }

    const created: Trainee = {
      ...data,
      id: makeId("tr"),
      createdAt: now,
      updatedAt: now,
    };
    void persistDb(
      { ...db, isDemoData: false, trainees: [created, ...db.trainees] },
      `Stagiaire ${created.prenom} ${created.nom} ajouté.`,
    );
    return created;
  }

  function handleDeleteTrainee(traineeId: string) {
    if (!db) return;
    const nextTrainees = db.trainees.filter((t) => t.id !== traineeId);
    const nextInternships = db.internships.filter(
      (s) => s.traineeId !== traineeId,
    );
    void persistDb(
      {
        ...db,
        isDemoData: false,
        trainees: nextTrainees,
        internships: nextInternships,
      },
      "Stagiaire et ses stages supprimés.",
    );
    if (selectedTraineeId === traineeId) {
      setSelectedTraineeId(nextTrainees[0]?.id ?? null);
    }
  }

  function handleSaveInternship(
    data: Omit<Internship, "id" | "createdAt" | "updatedAt">,
    existingId?: string,
  ) {
    if (!db) return;
    const now = new Date().toISOString();
    if (existingId) {
      const nextInternships = db.internships.map((s) =>
        s.id === existingId ? { ...s, ...data, updatedAt: now } : s,
      );
      void persistDb(
        { ...db, isDemoData: false, internships: nextInternships },
        "Stage mis à jour.",
      );
      return;
    }

    const created: Internship = {
      ...data,
      id: makeId("st"),
      createdAt: now,
      updatedAt: now,
    };
    void persistDb(
      { ...db, isDemoData: false, internships: [created, ...db.internships] },
      "Stage enregistré avec succès.",
    );
  }

  function handleDeleteInternship(internshipId: string) {
    if (!db) return;
    const nextInternships = db.internships.filter((s) => s.id !== internshipId);
    void persistDb(
      { ...db, isDemoData: false, internships: nextInternships },
      "Stage supprimé.",
    );
  }

  function handleQuickCreateDomain(name: string, color: string): Domain {
    const newDom: Domain = {
      id: makeId("dom"),
      name,
      color,
      isDefault: false,
    };
    if (db) {
      void persistDb(
        { ...db, domains: [...db.domains, newDom] },
        `Domaine "${name}" ajouté.`,
      );
    }
    return newDom;
  }

  function handleSaveDomain(
    data: { name: string; color: string; description?: string },
    existingId?: string,
  ) {
    if (!db) return;
    if (existingId) {
      const nextDomains = db.domains.map((d) =>
        d.id === existingId ? { ...d, ...data } : d,
      );
      void persistDb({ ...db, domains: nextDomains }, "Domaine mis à jour.");
      return;
    }
    const created: Domain = {
      id: makeId("dom"),
      ...data,
      isDefault: false,
    };
    void persistDb(
      { ...db, domains: [...db.domains, created] },
      `Domaine "${created.name}" créé.`,
    );
  }

  function handleDeleteDomain(domainId: string) {
    if (!db) return;
    const nextDomains = db.domains.filter((d) => d.id !== domainId);
    void persistDb({ ...db, domains: nextDomains }, "Domaine supprimé.");
  }

  async function handleResetDemo() {
    if (
      !window.confirm(
        "Recharger les 110 stagiaires et stages d'exemple ? Cela remplacera les données actuelles.",
      )
    ) {
      return;
    }
    setIsSaving(true);
    try {
      const next = await resetCrmDatabase("reset_demo");
      setDb(next);
      setSelectedTraineeId(next.trainees[0]?.id ?? null);
      pushToast("Jeu d'essai UP2C rechargé.");
    } catch {
      pushToast("Erreur lors de la réinitialisation.", "error");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleClearAll() {
    if (
      !window.confirm(
        "Vider tous les stagiaires et stages pour repartir à zéro avec votre fichier UP2C ?",
      )
    ) {
      return;
    }
    setIsSaving(true);
    try {
      const next = await resetCrmDatabase("clear_all");
      setDb(next);
      setSelectedTraineeId(null);
      pushToast("Base vidée. Vous pouvez maintenant importer votre fichier UP2C.");
    } catch {
      pushToast("Erreur lors du nettoyage.", "error");
    } finally {
      setIsSaving(false);
    }
  }

  function openTraineeProfile(traineeId: string) {
    setSelectedTraineeId(traineeId);
    setActiveView("trainees");
  }

  function openDomainInspector(domainId: string) {
    setFocusedDomainId(domainId);
    setActiveView("domains");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <AppHeader
        activeView={activeView}
        onSelectView={setActiveView}
        totalTrainees={db.trainees.length}
        totalInternships={db.internships.length}
        isDemoData={db.isDemoData}
        isSaving={isSaving}
        onOpenImport={() => setImportModalOpen(true)}
        onOpenPdfModal={() => setPdfModalOpen(true)}
        onExportExcel={() => {
          exportCrmWorkbook(db.trainees, db.internships, db.domains, rankings);
          pushToast("Export Excel (.xlsx) téléchargé.");
        }}
        onDownloadBackupJson={() => {
          downloadDatabaseJson(db);
          pushToast("Sauvegarde JSON téléchargée.");
        }}
        onResetDemo={() => void handleResetDemo()}
        onClearAll={() => void handleClearAll()}
      />

      <main
        className={`flex-1 mx-auto w-full max-w-[1360px] px-4 py-7 sm:px-6 ${
          pdfModalOpen ? "no-print" : ""
        }`}
      >
        {activeView === "presentation" && (
          <PresentationView
            summary={summary}
            rankings={rankings}
            enriched={enriched}
            onInspectDomain={openDomainInspector}
            onOpenTrainee={openTraineeProfile}
            onGoToPivot={() => setActiveView("pivot")}
          />
        )}

        {activeView === "pivot" && (
          <PivotChartsView
            enriched={enriched}
            domains={db.domains}
            trainees={db.trainees}
            onOpenTrainee={openTraineeProfile}
          />
        )}

        {activeView === "trainees" && (
          <TraineeDetailView
            trainees={db.trainees}
            internships={db.internships}
            domains={db.domains}
            selectedTraineeId={selectedTraineeId}
            onSelectTrainee={setSelectedTraineeId}
            onSaveTrainee={handleSaveTrainee}
            onDeleteTrainee={handleDeleteTrainee}
            onOpenAddInternship={(traineeId) => {
              setEditingInternship(null);
              setInternshipModalTraineeId(traineeId);
              setInternshipModalOpen(true);
            }}
            onOpenEditInternship={(internship) => {
              setEditingInternship(internship);
              setInternshipModalTraineeId(internship.traineeId);
              setInternshipModalOpen(true);
            }}
            onDeleteInternship={handleDeleteInternship}
          />
        )}

        {activeView === "domains" && (
          <DomainsAndTableView
            rankings={rankings}
            enriched={enriched}
            domains={db.domains}
            focusedDomainId={focusedDomainId}
            onFocusDomain={setFocusedDomainId}
            onOpenTrainee={openTraineeProfile}
            onSaveDomain={handleSaveDomain}
            onDeleteDomain={handleDeleteDomain}
          />
        )}
      </main>

      <Up2cImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        existingTrainees={db.trainees}
        onConfirmImport={handleConfirmImport}
      />

      {internshipModalOpen && (
        <InternshipModal
          key={`${editingInternship?.id ?? "new"}-${internshipModalTraineeId ?? "none"}`}
          onClose={() => setInternshipModalOpen(false)}
          trainees={db.trainees}
          domains={db.domains}
          defaultTraineeId={internshipModalTraineeId}
          editingInternship={editingInternship}
          onSave={handleSaveInternship}
          onQuickCreateDomain={handleQuickCreateDomain}
        />
      )}

      <PdfReportModal
        isOpen={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        summary={summary}
        rankings={rankings}
        enriched={enriched}
      />

      {/* Toast stack */}
      <div className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-lg ${
              t.kind === "error"
                ? "border-red-200 bg-red-50 text-red-800"
                : "border-[#EDE6DE] bg-white text-[#1E1B18]"
            }`}
          >
            {t.kind === "error" ? (
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
