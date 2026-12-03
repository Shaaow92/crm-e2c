"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  buildImportPreview,
  downloadUp2cTemplate,
  parseUp2cFile,
  parseUp2cPastedText,
  SAMPLE_UP2C_CSV,
  UP2C_TARGET_FIELD_LABELS,
  type ParsedSpreadsheet,
} from "@/lib/excel/up2cExcelService";
import type { ColumnMapping, Trainee, Up2cFieldKey } from "@/types/crm";

interface Up2cImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingTrainees: Trainee[];
  onConfirmImport: (params: {
    newTrainees: Array<Omit<Trainee, "id" | "createdAt" | "updatedAt">>;
    updates: Array<{
      existingId: string;
      incoming: Omit<Trainee, "id" | "createdAt" | "updatedAt">;
    }>;
    updateDuplicates: boolean;
  }) => void;
}

const TARGET_FIELDS: Up2cFieldKey[] = [
  "nom",
  "prenom",
  "email",
  "telephone",
  "adresse",
  "promotion",
  "referent",
  "dateEntree",
  "ignore",
];

export function Up2cImportModal({
  isOpen,
  onClose,
  existingTrainees,
  onConfirmImport,
}: Up2cImportModalProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedSpreadsheet | null>(null);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [defaultPromotion, setDefaultPromotion] = useState("Promo Automne 2026");
  const [defaultReferent, setDefaultReferent] = useState("Claire Martin");
  const [updateDuplicates, setUpdateDuplicates] = useState(true);
  const [pasteMode, setPasteMode] = useState(false);
  const [pastedText, setPastedText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const preview = useMemo(() => {
    if (!parsed) return null;
    return buildImportPreview(
      parsed.rows,
      mappings,
      existingTrainees,
      defaultPromotion,
      defaultReferent,
    );
  }, [parsed, mappings, existingTrainees, defaultPromotion, defaultReferent]);

  const hasNomAndPrenom = useMemo(() => {
    const selected = new Set(mappings.map((m) => m.targetField));
    return selected.has("nom") && selected.has("prenom");
  }, [mappings]);

  if (!isOpen) return null;

  async function handleFileSelect(file: File, sheetName?: string) {
    setErrorMsg(null);
    try {
      const result = await parseUp2cFile(file, sheetName);
      if (result.headers.length === 0) {
        setErrorMsg("La feuille sélectionnée semble vide ou sans en-têtes.");
        return;
      }
      setSourceFile(file);
      setParsed(result);
      setMappings(result.suggestedMappings);
      setPasteMode(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Erreur de lecture du fichier : ${err.message}`
          : "Impossible de lire ce fichier Excel/CSV.",
      );
    }
  }

  function handleParseText(rawText: string) {
    setErrorMsg(null);
    if (!rawText.trim()) {
      setErrorMsg("Collez d'abord des lignes CSV ou Excel avec l'en-tête.");
      return;
    }
    try {
      const result = parseUp2cPastedText(rawText);
      if (result.headers.length === 0 || result.rows.length === 0) {
        setErrorMsg("Aucune donnée détectée dans le texte collé.");
        return;
      }
      setSourceFile(null);
      setParsed(result);
      setMappings(result.suggestedMappings);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Format texte non reconnu.",
      );
    }
  }

  function handleLoadSample() {
    setPastedText(SAMPLE_UP2C_CSV);
    handleParseText(SAMPLE_UP2C_CSV);
  }

  function handleMappingChange(header: string, nextField: Up2cFieldKey) {
    setMappings((prev) =>
      prev.map((m) => {
        if (m.sourceHeader === header) {
          return { ...m, targetField: nextField };
        }
        // Prevent duplicate target assignment except "ignore"
        if (nextField !== "ignore" && m.targetField === nextField) {
          return { ...m, targetField: "ignore" };
        }
        return m;
      }),
    );
  }

  function handleConfirm() {
    if (!preview || !hasNomAndPrenom) return;
    onConfirmImport({
      newTrainees: preview.newTrainees,
      updates: preview.duplicateUpdates.map((d) => ({
        existingId: d.existing.id,
        incoming: d.incoming,
      })),
      updateDuplicates,
    });
    handleResetAndClose();
  }

  function handleResetAndClose() {
    setParsed(null);
    setSourceFile(null);
    setMappings([]);
    setErrorMsg(null);
    setPasteMode(false);
    setPastedText("");
    onClose();
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EDE6DE] bg-[#FAF8F5] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E85C2A] text-white">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1E1B18]">
                Importer une feuille stagiaires UP2C
              </h2>
              <p className="text-xs text-slate-500">
                Formats acceptés : Excel (.xlsx, .xls), CSV ou copier-coller direct
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Quick toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadUp2cTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-emerald-700" />
                Télécharger modèle UP2C (.xlsx)
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FED7AA] bg-[#FFF4EE] px-3 py-1.5 text-xs font-semibold text-[#C9471A] hover:bg-[#FFEDD5] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Tester avec les 20 stagiaires d&apos;exemple
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPasteMode((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-indigo-600" />
              {pasteMode ? "Importer un fichier" : "Coller du texte CSV"}
            </button>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Upload / Paste Area */}
          {!parsed && !pasteMode && (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) void handleFileSelect(dropped);
              }}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition cursor-pointer ${
                isDragging
                  ? "border-[#E85C2A] bg-[#FFF4EE]"
                  : "border-[#E5DDD4] bg-[#FAF8F5] hover:border-[#E85C2A] hover:bg-[#FFF9F5]"
              }`}
            >
              <Upload className="h-10 w-10 text-[#E85C2A] mb-3" />
              <p className="text-sm font-semibold text-[#1E1B18]">
                Glissez-déposez votre export Excel UP2C ici
              </p>
              <p className="mt-1 text-xs text-slate-500">
                ou cliquez pour parcourir (.xlsx, .xls, .csv)
              </p>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileSelect(file);
                }}
              />
            </label>
          )}

          {pasteMode && !parsed && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Collez vos lignes CSV / tableau Excel (avec la ligne d&apos;en-tête)
              </label>
              <textarea
                rows={8}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Nom,Prénom,Adresse e-mail,Téléphone,Adresse postale..."
                className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs focus:border-blue-500 focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleParseText(pastedText)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E85C2A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#CF4B1B] cursor-pointer"
                >
                  Analyser les colonnes
                </button>
              </div>
            </div>
          )}

          {/* Parsed Configuration & Mapping */}
          {parsed && preview && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FED7AA] bg-[#FFF4EE] px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-[#1E1B18]">
                    {parsed.fileName}
                  </p>
                  <p className="text-xs text-slate-600">
                    {parsed.rows.length} ligne(s) détectée(s) · {parsed.headers.length} colonne(s)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {parsed.sheetNames.length > 1 && sourceFile && (
                    <select
                      value={parsed.selectedSheet}
                      onChange={(e) => void handleFileSelect(sourceFile, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                    >
                      {parsed.sheetNames.map((name) => (
                        <option key={name} value={name}>
                          Feuille : {name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setParsed(null);
                      setSourceFile(null);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Changer de fichier
                  </button>
                </div>
              </div>

              {/* Column Mapping */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  1. Association des colonnes détectées
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {mappings.map((m) => (
                    <div
                      key={m.sourceHeader}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                    >
                      <div className="text-[11px] font-medium text-slate-500 truncate">
                        Colonne fichier :
                      </div>
                      <div className="text-xs font-bold text-[#1E1B18] truncate mb-2">
                        {m.sourceHeader}
                      </div>
                      <select
                        value={m.targetField}
                        onChange={(e) =>
                          handleMappingChange(
                            m.sourceHeader,
                            e.target.value as Up2cFieldKey,
                          )
                        }
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                          m.targetField === "ignore"
                            ? "border-slate-200 bg-white text-slate-500"
                            : "border-[#FDBA74] bg-white text-[#C9471A]"
                        }`}
                      >
                        {TARGET_FIELDS.map((field) => (
                          <option key={field} value={field}>
                            {UP2C_TARGET_FIELD_LABELS[field]}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                {!hasNomAndPrenom && (
                  <p className="mt-2 text-xs font-semibold text-red-600">
                    Veuillez associer au minimum les champs « Nom * » et « Prénom * ».
                  </p>
                )}
              </div>

              {/* Default values + duplicate policy */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#EDE6DE] bg-[#FAF8F5] p-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Promotion par défaut (si absente)
                  </label>
                  <input
                    type="text"
                    value={defaultPromotion}
                    onChange={(e) => setDefaultPromotion(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Référent par défaut (si absent)
                  </label>
                  <input
                    type="text"
                    value={defaultReferent}
                    onChange={(e) => setDefaultReferent(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <label className="flex items-start gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={updateDuplicates}
                      onChange={(e) => setUpdateDuplicates(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-blue-600"
                    />
                    <span>
                      Mettre à jour les coordonnées des doublons (conserve leurs stages)
                    </span>
                  </label>
                </div>
              </div>

              {/* Summary badges */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <div className="text-xs font-medium text-emerald-700">
                    Nouveaux stagiaires
                  </div>
                  <div className="mt-0.5 text-xl font-extrabold text-emerald-900">
                    {preview.newTrainees.length}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                  <div className="text-xs font-medium text-amber-800">
                    Doublons existants
                  </div>
                  <div className="mt-0.5 text-xl font-extrabold text-amber-900">
                    {preview.duplicateUpdates.length}
                  </div>
                  <div className="text-[11px] text-amber-700">
                    {updateDuplicates ? "Seront mis à jour" : "Seront ignorés"}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-medium text-slate-600">
                    Lignes ignorées
                  </div>
                  <div className="mt-0.5 text-xl font-extrabold text-slate-800">
                    {preview.skippedInvalid.length}
                  </div>
                </div>
              </div>

              {/* Preview Table */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Aperçu (5 premières lignes)
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        {parsed.headers.map((h) => (
                          <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsed.rows.slice(0, 5).map((row, idx) => (
                        <tr key={idx}>
                          {parsed.headers.map((h) => (
                            <td key={h} className="px-3 py-2 text-slate-700 whitespace-nowrap">
                              {row[h] || "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <span className="text-xs text-slate-500">
            Les stages déjà enregistrés dans le CRM ne sont jamais supprimés lors d&apos;un import.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetAndClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={
                !preview ||
                !hasNomAndPrenom ||
                (preview.newTrainees.length === 0 &&
                  (!updateDuplicates || preview.duplicateUpdates.length === 0))
              }
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E85C2A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#CF4B1B] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              Importer dans le CRM
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
