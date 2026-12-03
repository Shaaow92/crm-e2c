import * as XLSX from "xlsx";
import { getAppreciationMeta, PROJECT_CONFIRMED_META } from "@/lib/constants/domains";
import type { DomainPerformance } from "@/lib/analytics/pivotEngine";
import type {
  ColumnMapping,
  Domain,
  Internship,
  Trainee,
  Up2cFieldKey,
} from "@/types/crm";

export interface ParsedSpreadsheet {
  fileName: string;
  sheetNames: string[];
  selectedSheet: string;
  headers: string[];
  rows: Record<string, string>[];
  suggestedMappings: ColumnMapping[];
}

export interface ImportPreviewSummary {
  newTrainees: Array<Omit<Trainee, "id" | "createdAt" | "updatedAt">>;
  duplicateUpdates: Array<{
    existing: Trainee;
    incoming: Omit<Trainee, "id" | "createdAt" | "updatedAt">;
    matchedBy: "email" | "name";
  }>;
  skippedInvalid: Array<{ rowNumber: number; reason: string }>;
}

export const UP2C_TARGET_FIELD_LABELS: Record<Up2cFieldKey, string> = {
  nom: "Nom *",
  prenom: "Prénom *",
  email: "Adresse e-mail",
  telephone: "Téléphone",
  adresse: "Adresse postale",
  promotion: "Promotion / Cohorte",
  referent: "Conseiller référent",
  dateEntree: "Date d'entrée",
  ignore: "Ignorer cette colonne",
};

export function normalizeKey(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

export function guessUp2cField(header: string): Up2cFieldKey {
  const norm = normalizeKey(header);
  if (!norm) return "ignore";

  if (norm === "nom" || norm === "nom de famille" || norm === "last name" || norm.startsWith("nom stagiaire")) {
    return "nom";
  }
  if (norm === "prenom" || norm === "first name" || norm.startsWith("prenom")) {
    return "prenom";
  }
  if (norm.includes("mail") || norm.includes("courriel")) {
    return "email";
  }
  if (norm.includes("tel") || norm.includes("portable") || norm.includes("mobile") || norm.includes("phone")) {
    return "telephone";
  }
  if (norm.includes("adresse") || norm.includes("rue") || norm.includes("postal") || norm.includes("ville")) {
    return "adresse";
  }
  if (norm.includes("promo") || norm.includes("cohorte") || norm.includes("groupe") || norm.includes("session")) {
    return "promotion";
  }
  if (norm.includes("referent") || norm.includes("conseiller") || norm.includes("formateur") || norm.includes("tuteur")) {
    return "referent";
  }
  if (norm.includes("entree") || norm.includes("inscription") || norm.includes("date")) {
    return "dateEntree";
  }
  return "ignore";
}

function extractSheetData(
  workbook: XLSX.WorkBook,
  sheetName: string,
): { headers: string[]; rows: Record<string, string>[] } {
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) {
    return { headers: [], rows: [] };
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  // Find first non-empty row as header
  const headerIndex = matrix.findIndex(
    (row) => Array.isArray(row) && row.some((cell) => String(cell ?? "").trim() !== ""),
  );
  if (headerIndex === -1) {
    return { headers: [], rows: [] };
  }

  const rawHeaderRow = matrix[headerIndex] as unknown[];
  const headers: string[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < rawHeaderRow.length; i++) {
    const base = String(rawHeaderRow[i] ?? "").trim() || `Colonne ${i + 1}`;
    let unique = base;
    let suffix = 2;
    while (usedNames.has(unique)) {
      unique = `${base} (${suffix})`;
      suffix += 1;
    }
    usedNames.add(unique);
    headers.push(unique);
  }

  const rows: Record<string, string>[] = [];
  for (let r = headerIndex + 1; r < matrix.length; r++) {
    const line = matrix[r] as unknown[];
    if (!Array.isArray(line)) continue;
    const obj: Record<string, string> = {};
    let hasAnyValue = false;
    for (let c = 0; c < headers.length; c++) {
      const val = String(line[c] ?? "").trim();
      if (val !== "") hasAnyValue = true;
      obj[headers[c]] = val;
    }
    if (hasAnyValue) {
      rows.push(obj);
    }
  }

  return { headers, rows };
}

function buildSuggestedMappings(headers: string[]): ColumnMapping[] {
  const usedTargets = new Set<Up2cFieldKey>();
  return headers.map((header) => {
    const guessed = guessUp2cField(header);
    if (guessed !== "ignore" && !usedTargets.has(guessed)) {
      usedTargets.add(guessed);
      return { sourceHeader: header, targetField: guessed };
    }
    return { sourceHeader: header, targetField: "ignore" };
  });
}

function decodeCsvBuffer(buffer: ArrayBuffer): string {
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
  if (utf8.includes("\uFFFD")) {
    return new TextDecoder("windows-1252", { fatal: false }).decode(buffer);
  }
  return utf8.replace(/^\uFEFF/, "");
}

export async function parseUp2cFile(
  file: File,
  requestedSheet?: string,
): Promise<ParsedSpreadsheet> {
  const lower = file.name.toLowerCase();
  const buffer = await file.arrayBuffer();

  const workbook = lower.endsWith(".csv") || lower.endsWith(".txt")
    ? XLSX.read(decodeCsvBuffer(buffer), { type: "string", FS: detectCsvDelimiter(decodeCsvBuffer(buffer)) })
    : XLSX.read(buffer, { type: "array" });

  const sheetNames = workbook.SheetNames;
  const selectedSheet =
    requestedSheet && sheetNames.includes(requestedSheet)
      ? requestedSheet
      : sheetNames[0] ?? "";

  const { headers, rows } = extractSheetData(workbook, selectedSheet);
  return {
    fileName: file.name,
    sheetNames,
    selectedSheet,
    headers,
    rows,
    suggestedMappings: buildSuggestedMappings(headers),
  };
}

function detectCsvDelimiter(csvText: string): string {
  const firstLine = csvText.split(/\r?\n/).find((l) => l.trim().length > 0) ?? "";
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const tabs = (firstLine.match(/\t/g) ?? []).length;
  if (semicolons > commas && semicolons >= tabs) return ";";
  if (tabs > commas && tabs > semicolons) return "\t";
  return ",";
}

export function parseUp2cPastedText(text: string): ParsedSpreadsheet {
  const cleaned = text.trim();
  const delimiter = detectCsvDelimiter(cleaned);
  const workbook = XLSX.read(cleaned, { type: "string", FS: delimiter });
  const sheetNames = workbook.SheetNames;
  const selectedSheet = sheetNames[0] ?? "";
  const { headers, rows } = extractSheetData(workbook, selectedSheet);
  return {
    fileName: "Copie-collée UP2C",
    sheetNames,
    selectedSheet,
    headers,
    rows,
    suggestedMappings: buildSuggestedMappings(headers),
  };
}

export function buildImportPreview(
  rows: Record<string, string>[],
  mappings: ColumnMapping[],
  existingTrainees: Trainee[],
  defaultPromotion: string,
  defaultReferent: string,
): ImportPreviewSummary {
  const fieldToHeader = new Map<Up2cFieldKey, string>();
  for (const m of mappings) {
    if (m.targetField !== "ignore") {
      fieldToHeader.set(m.targetField, m.sourceHeader);
    }
  }

  const byEmail = new Map<string, Trainee>();
  const byName = new Map<string, Trainee>();
  for (const t of existingTrainees) {
    const em = normalizeKey(t.email);
    if (em) byEmail.set(em, t);
    const full = `${normalizeKey(t.nom)}|${normalizeKey(t.prenom)}`;
    if (full !== "|") byName.set(full, t);
  }

  const seenEmailsInBatch = new Set<string>();
  const seenNamesInBatch = new Set<string>();

  const newTrainees: ImportPreviewSummary["newTrainees"] = [];
  const duplicateUpdates: ImportPreviewSummary["duplicateUpdates"] = [];
  const skippedInvalid: ImportPreviewSummary["skippedInvalid"] = [];

  rows.forEach((row, index) => {
    const getVal = (field: Up2cFieldKey) => {
      const h = fieldToHeader.get(field);
      return h ? (row[h] ?? "").trim() : "";
    };

    const nom = getVal("nom");
    const prenom = getVal("prenom");

    if (!nom || !prenom) {
      skippedInvalid.push({
        rowNumber: index + 2,
        reason: "Nom ou Prénom manquant",
      });
      return;
    }

    const email = getVal("email");
    const telephone = getVal("telephone");
    const adresse = getVal("adresse");
    const promotion = getVal("promotion") || defaultPromotion.trim() || "Import UP2C";
    const referent = getVal("referent") || defaultReferent.trim() || "À assigner";
    const dateEntree = getVal("dateEntree") || undefined;

    const incoming: Omit<Trainee, "id" | "createdAt" | "updatedAt"> = {
      nom,
      prenom,
      email,
      telephone,
      adresse,
      promotion,
      referent,
      dateEntree,
    };

    const normEmail = normalizeKey(email);
    const normFull = `${normalizeKey(nom)}|${normalizeKey(prenom)}`;

    const existingByEmail = normEmail ? byEmail.get(normEmail) : undefined;
    const existingByName = byName.get(normFull);

    if (existingByEmail || existingByName) {
      duplicateUpdates.push({
        existing: (existingByEmail ?? existingByName)!,
        incoming,
        matchedBy: existingByEmail ? "email" : "name",
      });
      return;
    }

    if ((normEmail && seenEmailsInBatch.has(normEmail)) || seenNamesInBatch.has(normFull)) {
      skippedInvalid.push({
        rowNumber: index + 2,
        reason: "Doublon interne dans le fichier importé",
      });
      return;
    }

    if (normEmail) seenEmailsInBatch.add(normEmail);
    seenNamesInBatch.add(normFull);
    newTrainees.push(incoming);
  });

  return { newTrainees, duplicateUpdates, skippedInvalid };
}

export const SAMPLE_UP2C_CSV = `Nom,Prénom,Adresse e-mail,Téléphone fictif,Adresse postale fictive
Aubert,Lina,lina.aubert@example.com,00 00 00 00 01,"10 rue des Lucioles, 00000 Val-des-Lucioles"
Benali,Yanis,yanis.benali@example.com,00 00 00 00 02,"11 allée des Nuages, 00000 Mont-des-Nuages"
Caron,Maëlle,maelle.caron@example.com,00 00 00 00 03,"12 avenue des Aurores, 00000 Bois-des-Aurores"
Delmas,Noam,noam.delmas@example.com,00 00 00 00 04,"13 impasse des Comètes, 00000 Pré-des-Comètes"
Diallo,Aïcha,aicha.diallo@example.com,00 00 00 00 05,"14 rue des Lucioles, 00000 Val-des-Lucioles"
Dumas,Émile,emile.dumas@example.com,00 00 00 00 06,"15 allée des Nuages, 00000 Mont-des-Nuages"
Fernandes,Inès,ines.fernandes@example.com,00 00 00 00 07,"16 avenue des Aurores, 00000 Bois-des-Aurores"
Garnier,Sofiane,sofiane.garnier@example.com,00 00 00 00 08,"17 impasse des Comètes, 00000 Pré-des-Comètes"
Girard,Leïla,leila.girard@example.com,00 00 00 00 09,"18 rue des Lucioles, 00000 Val-des-Lucioles"
Henry,Mathis,mathis.henry@example.com,00 00 00 00 10,"19 allée des Nuages, 00000 Mont-des-Nuages"
Kouamé,Nora,nora.kouame@example.com,00 00 00 00 11,"20 avenue des Aurores, 00000 Bois-des-Aurores"
Laurent,Ilyes,ilyes.laurent@example.com,00 00 00 00 12,"21 impasse des Comètes, 00000 Pré-des-Comètes"
Moreau,Salomé,salome.moreau@example.com,00 00 00 00 13,"22 rue des Lucioles, 00000 Val-des-Lucioles"
Nguyen,Jade,jade.nguyen@example.com,00 00 00 00 14,"23 allée des Nuages, 00000 Mont-des-Nuages"
Perrin,Nolan,nolan.perrin@example.com,00 00 00 00 15,"24 avenue des Aurores, 00000 Bois-des-Aurores"
Ribeiro,Tiago,tiago.ribeiro@example.com,00 00 00 00 16,"25 impasse des Comètes, 00000 Pré-des-Comètes"
Robin,Louna,louna.robin@example.com,00 00 00 00 17,"26 rue des Lucioles, 00000 Val-des-Lucioles"
Sarr,Maya,maya.sarr@example.com,00 00 00 00 18,"27 allée des Nuages, 00000 Mont-des-Nuages"
Simon,Axel,axel.simon@example.com,00 00 00 00 19,"28 avenue des Aurores, 00000 Bois-des-Aurores"
Vasseur,Naël,nael.vasseur@example.com,00 00 00 00 20,"29 impasse des Comètes, 00000 Pré-des-Comètes"`;

export function downloadUp2cTemplate(): void {
  const parsed = parseUp2cPastedText(SAMPLE_UP2C_CSV);
  const sheet = XLSX.utils.json_to_sheet(parsed.rows);
  sheet["!cols"] = [
    { wch: 16 },
    { wch: 16 },
    { wch: 28 },
    { wch: 18 },
    { wch: 42 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "Stagiaires_UP2C");
  XLSX.writeFile(wb, "modele-import-up2c-e2c.xlsx");
}

export function exportCrmWorkbook(
  trainees: Trainee[],
  internships: Internship[],
  domains: Domain[],
  rankings: DomainPerformance[],
): void {
  const traineeMap = new Map(trainees.map((t) => [t.id, t]));
  const domainMap = new Map(domains.map((d) => [d.id, d]));

  const summaryRows = rankings.map((r, idx) => ({
    Rang: r.totalStages > 0 ? idx + 1 : "-",
    "Grand Domaine": r.domain.name,
    "Nombre de stages": r.totalStages,
    "Stagiaires distincts": r.uniqueTrainees,
    "A adoré": r.adoreCount,
    "A aimé": r.aimeCount,
    Mitigé: r.mitigeCount,
    "N'a pas aimé": r.pasAimeCount,
    "Taux positif (%)": r.totalStages > 0 ? `${r.positiveRate}%` : "-",
    "Note moyenne (/5)": r.totalStages > 0 ? r.avgNote : "-",
    "Projets confirmés": r.confirmedCount,
    "Sous-métiers principaux": r.topSousMetiers.map((m) => m.name).join(", "),
  }));

  const detailRows = internships.map((s) => {
    const tr = traineeMap.get(s.traineeId);
    const dom = domainMap.get(s.domainId);
    return {
      Nom: tr?.nom ?? "",
      Prénom: tr?.prenom ?? "",
      Promotion: tr?.promotion ?? "",
      Référent: tr?.referent ?? "",
      "Grand Domaine": dom?.name ?? "",
      "Sous-métier": s.sousMetier,
      Entreprise: s.entreprise,
      "Date début": s.dateDebut,
      "Date fin": s.dateFin,
      Appréciation: getAppreciationMeta(s.appreciation).label,
      "Note (/5)": s.note,
      "Projet confirmé": PROJECT_CONFIRMED_META[s.projetConfirme].label,
      "Commentaire stagiaire": s.commentaireStagiaire,
      "Commentaire tuteur": s.commentaireTuteur ?? "",
    };
  });

  const stageCounts = new Map<string, number>();
  for (const s of internships) {
    stageCounts.set(s.traineeId, (stageCounts.get(s.traineeId) ?? 0) + 1);
  }

  const traineeRows = trainees.map((t) => ({
    Nom: t.nom,
    Prénom: t.prenom,
    "Adresse e-mail": t.email,
    Téléphone: t.telephone,
    "Adresse postale": t.adresse,
    Promotion: t.promotion,
    Référent: t.referent,
    "Nb de stages": stageCounts.get(t.id) ?? 0,
  }));

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary["!cols"] = [
    { wch: 6 },
    { wch: 28 },
    { wch: 16 },
    { wch: 18 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 12 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 34 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, "Synthese_Domaines");

  const wsDetails = XLSX.utils.json_to_sheet(detailRows);
  wsDetails["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 20 },
    { wch: 16 },
    { wch: 26 },
    { wch: 26 },
    { wch: 24 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 10 },
    { wch: 16 },
    { wch: 40 },
    { wch: 30 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetails, "Detail_Stages");

  const wsTrainees = XLSX.utils.json_to_sheet(traineeRows);
  wsTrainees["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 26 },
    { wch: 16 },
    { wch: 36 },
    { wch: 20 },
    { wch: 16 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTrainees, "Stagiaires_UP2C");

  const datePart = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `bilan-stages-e2c-${datePart}.xlsx`);
}
