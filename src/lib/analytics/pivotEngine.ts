import {
  APPRECIATION_LEVELS,
  PROJECT_CONFIRMED_META,
  getAppreciationMeta,
} from "@/lib/constants/domains";
import type {
  AppreciationLevel,
  Domain,
  Internship,
  PivotDimension,
  PivotMetric,
  ProjectConfirmed,
  Trainee,
} from "@/types/crm";

export interface EnrichedInternship {
  internship: Internship;
  trainee: Trainee | undefined;
  domain: Domain | undefined;
  periodeLabel: string;
}

export interface GlobalSummary {
  totalTrainees: number;
  traineesWithStages: number;
  traineesWithoutStages: number;
  totalInternships: number;
  positiveCount: number;
  adoreCount: number;
  aimeCount: number;
  mitigeCount: number;
  pasAimeCount: number;
  positiveRate: number; // 0..100
  avgNote: number; // 0..5
  confirmedProjectsCount: number;
  confirmedProjectsRate: number; // 0..100
  activeDomainsCount: number;
}

export interface DomainPerformance {
  domain: Domain;
  totalStages: number;
  uniqueTrainees: number;
  adoreCount: number;
  aimeCount: number;
  mitigeCount: number;
  pasAimeCount: number;
  positiveCount: number;
  positiveRate: number; // 0..100
  avgNote: number; // 0..5
  satisfactionScore: number; // weighted 0..100
  confirmedCount: number;
  topSousMetiers: Array<{ name: string; count: number }>;
  internships: EnrichedInternship[];
}

export interface PivotFilters {
  domainId: string; // "all" or specific id
  appreciation: string; // "all" or level
  promotion: string; // "all" or promotion string
  projetConfirme: string; // "all" or ProjectConfirmed
  referent: string; // "all" or referent string
}

export interface PivotCell {
  rawCount: number;
  uniqueTrainees: number;
  avgNote: number;
  positiveRate: number;
  displayValue: number;
  formattedValue: string;
  items: EnrichedInternship[];
}

export interface PivotResult {
  rowKeys: Array<{ key: string; label: string; color?: string }>;
  colKeys: Array<{ key: string; label: string; color?: string }>;
  cells: Record<string, Record<string, PivotCell>>;
  rowTotals: Record<string, PivotCell>;
  colTotals: Record<string, PivotCell>;
  grandTotal: PivotCell;
  filteredItems: EnrichedInternship[];
}

export const DIMENSION_LABELS: Record<PivotDimension, string> = {
  domain: "Grand domaine",
  appreciation: "Appréciation",
  projetConfirme: "Projet confirmé",
  promotion: "Promotion / Cohorte",
  referent: "Conseiller référent",
  periode: "Mois du stage",
  note: "Note (/5)",
};

export const METRIC_LABELS: Record<PivotMetric, string> = {
  count: "Nombre de stages",
  percent_row: "% sur la ligne",
  percent_total: "% du total",
  avg_note: "Note moyenne (/5)",
  positive_rate: "Taux positif (% Aimé/Adoré)",
};

const MONTH_NAMES_FR = [
  "Janv.",
  "Févr.",
  "Mars",
  "Avr.",
  "Mai",
  "Juin",
  "Juil.",
  "Août",
  "Sept.",
  "Oct.",
  "Nov.",
  "Déc.",
];

export function formatPeriodeFromDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 7) return "Non daté";
  const year = dateStr.slice(0, 4);
  const monthIdx = Number.parseInt(dateStr.slice(5, 7), 10) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return "Non daté";
  }
  return `${MONTH_NAMES_FR[monthIdx]} ${year}`;
}

export function enrichInternships(
  internships: Internship[],
  trainees: Trainee[],
  domains: Domain[],
): EnrichedInternship[] {
  const traineeMap = new Map(trainees.map((t) => [t.id, t]));
  const domainMap = new Map(domains.map((d) => [d.id, d]));

  return internships.map((internship) => ({
    internship,
    trainee: traineeMap.get(internship.traineeId),
    domain: domainMap.get(internship.domainId),
    periodeLabel: formatPeriodeFromDate(internship.dateDebut),
  }));
}

export function computeGlobalSummary(
  trainees: Trainee[],
  internships: Internship[],
): GlobalSummary {
  const traineeIdsWithStages = new Set(internships.map((i) => i.traineeId));
  const totalInternships = internships.length;

  let adoreCount = 0;
  let aimeCount = 0;
  let mitigeCount = 0;
  let pasAimeCount = 0;
  let noteSum = 0;
  let confirmedProjectsCount = 0;
  const activeDomainIds = new Set<string>();

  for (const item of internships) {
    activeDomainIds.add(item.domainId);
    noteSum += item.note;
    if (item.projetConfirme === "oui") confirmedProjectsCount += 1;
    if (item.appreciation === "adore") adoreCount += 1;
    else if (item.appreciation === "aime") aimeCount += 1;
    else if (item.appreciation === "mitige") mitigeCount += 1;
    else pasAimeCount += 1;
  }

  const positiveCount = adoreCount + aimeCount;
  return {
    totalTrainees: trainees.length,
    traineesWithStages: traineeIdsWithStages.size,
    traineesWithoutStages: Math.max(0, trainees.length - traineeIdsWithStages.size),
    totalInternships,
    positiveCount,
    adoreCount,
    aimeCount,
    mitigeCount,
    pasAimeCount,
    positiveRate:
      totalInternships > 0
        ? Math.round((positiveCount / totalInternships) * 100)
        : 0,
    avgNote:
      totalInternships > 0
        ? Math.round((noteSum / totalInternships) * 10) / 10
        : 0,
    confirmedProjectsCount,
    confirmedProjectsRate:
      totalInternships > 0
        ? Math.round((confirmedProjectsCount / totalInternships) * 100)
        : 0,
    activeDomainsCount: activeDomainIds.size,
  };
}

export function computeDomainRankings(
  domains: Domain[],
  enriched: EnrichedInternship[],
): DomainPerformance[] {
  const byDomain = new Map<string, EnrichedInternship[]>();
  for (const d of domains) {
    byDomain.set(d.id, []);
  }
  for (const item of enriched) {
    const list = byDomain.get(item.internship.domainId) ?? [];
    list.push(item);
    byDomain.set(item.internship.domainId, list);
  }

  const results: DomainPerformance[] = domains.map((domain) => {
    const list = byDomain.get(domain.id) ?? [];
    const totalStages = list.length;
    const uniqueTrainees = new Set(list.map((i) => i.internship.traineeId)).size;

    let adoreCount = 0;
    let aimeCount = 0;
    let mitigeCount = 0;
    let pasAimeCount = 0;
    let noteSum = 0;
    let weightSum = 0;
    let confirmedCount = 0;
    const subTradeCounts = new Map<string, number>();

    for (const entry of list) {
      const s = entry.internship;
      noteSum += s.note;
      weightSum += getAppreciationMeta(s.appreciation).weight;
      if (s.projetConfirme === "oui") confirmedCount += 1;
      if (s.appreciation === "adore") adoreCount += 1;
      else if (s.appreciation === "aime") aimeCount += 1;
      else if (s.appreciation === "mitige") mitigeCount += 1;
      else pasAimeCount += 1;

      const sub = s.sousMetier.trim();
      if (sub) {
        subTradeCounts.set(sub, (subTradeCounts.get(sub) ?? 0) + 1);
      }
    }

    const positiveCount = adoreCount + aimeCount;
    const topSousMetiers = Array.from(subTradeCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    return {
      domain,
      totalStages,
      uniqueTrainees,
      adoreCount,
      aimeCount,
      mitigeCount,
      pasAimeCount,
      positiveCount,
      positiveRate:
        totalStages > 0 ? Math.round((positiveCount / totalStages) * 100) : 0,
      avgNote:
        totalStages > 0 ? Math.round((noteSum / totalStages) * 10) / 10 : 0,
      satisfactionScore:
        totalStages > 0 ? Math.round(weightSum / totalStages) : 0,
      confirmedCount,
      topSousMetiers,
      internships: list,
    };
  });

  // Sort by: domains with stages first, then satisfactionScore + positiveRate + volume
  return results.sort((a, b) => {
    if (a.totalStages === 0 && b.totalStages > 0) return 1;
    if (b.totalStages === 0 && a.totalStages > 0) return -1;
    if (b.satisfactionScore !== a.satisfactionScore) {
      return b.satisfactionScore - a.satisfactionScore;
    }
    if (b.avgNote !== a.avgNote) return b.avgNote - a.avgNote;
    return b.totalStages - a.totalStages;
  });
}

function getDimensionValue(
  entry: EnrichedInternship,
  dimension: PivotDimension,
): { key: string; label: string; sortOrder: string | number; color?: string } {
  const s = entry.internship;
  switch (dimension) {
    case "domain": {
      const name = entry.domain?.name ?? "Autre domaine";
      return {
        key: s.domainId,
        label: name,
        sortOrder: name,
        color: entry.domain?.color ?? "#64748B",
      };
    }
    case "appreciation": {
      const meta = getAppreciationMeta(s.appreciation);
      const orderIdx = APPRECIATION_LEVELS.findIndex(
        (a) => a.id === s.appreciation,
      );
      return {
        key: s.appreciation,
        label: meta.label,
        sortOrder: orderIdx >= 0 ? orderIdx : 99,
        color: meta.color,
      };
    }
    case "projetConfirme": {
      const meta = PROJECT_CONFIRMED_META[s.projetConfirme];
      const orderMap: Record<ProjectConfirmed, number> = {
        oui: 0,
        a_confirmer: 1,
        non: 2,
      };
      return {
        key: s.projetConfirme,
        label: meta.shortLabel,
        sortOrder: orderMap[s.projetConfirme],
        color: meta.color,
      };
    }
    case "promotion": {
      const promo = entry.trainee?.promotion?.trim() || "Sans promotion";
      return { key: promo, label: promo, sortOrder: promo };
    }
    case "referent": {
      const ref = entry.trainee?.referent?.trim() || "Non assigné";
      return { key: ref, label: ref, sortOrder: ref };
    }
    case "periode": {
      const isoMonth =
        s.dateDebut && s.dateDebut.length >= 7 ? s.dateDebut.slice(0, 7) : "0000-00";
      return {
        key: isoMonth,
        label: entry.periodeLabel,
        sortOrder: isoMonth,
      };
    }
    case "note": {
      const n = Math.min(5, Math.max(1, Math.round(s.note)));
      return {
        key: String(n),
        label: `${n} ★`,
        sortOrder: 6 - n,
      };
    }
  }
}

function buildPivotCell(
  items: EnrichedInternship[],
  metric: PivotMetric,
  rowTotalCount: number,
  grandTotalCount: number,
): PivotCell {
  const rawCount = items.length;
  const uniqueTrainees = new Set(items.map((i) => i.internship.traineeId)).size;
  const avgNote =
    rawCount > 0
      ? Math.round(
          (items.reduce((sum, i) => sum + i.internship.note, 0) / rawCount) * 10,
        ) / 10
      : 0;
  const positiveCount = items.filter((i) =>
    getAppreciationMeta(i.internship.appreciation).isPositive,
  ).length;
  const positiveRate =
    rawCount > 0 ? Math.round((positiveCount / rawCount) * 100) : 0;

  let displayValue = rawCount;
  let formattedValue = rawCount > 0 ? String(rawCount) : "—";

  if (metric === "percent_row") {
    displayValue =
      rowTotalCount > 0 ? Math.round((rawCount / rowTotalCount) * 100) : 0;
    formattedValue = rawCount > 0 ? `${displayValue}%` : "—";
  } else if (metric === "percent_total") {
    displayValue =
      grandTotalCount > 0 ? Math.round((rawCount / grandTotalCount) * 100) : 0;
    formattedValue = rawCount > 0 ? `${displayValue}%` : "—";
  } else if (metric === "avg_note") {
    displayValue = avgNote;
    formattedValue = rawCount > 0 ? `${avgNote.toFixed(1)}` : "—";
  } else if (metric === "positive_rate") {
    displayValue = positiveRate;
    formattedValue = rawCount > 0 ? `${positiveRate}%` : "—";
  }

  return {
    rawCount,
    uniqueTrainees,
    avgNote,
    positiveRate,
    displayValue,
    formattedValue,
    items,
  };
}

export function computePivotTable(
  enriched: EnrichedInternship[],
  rowDim: PivotDimension,
  colDim: PivotDimension,
  metric: PivotMetric,
  filters: PivotFilters,
): PivotResult {
  const filteredItems = enriched.filter((entry) => {
    const s = entry.internship;
    if (filters.domainId !== "all" && s.domainId !== filters.domainId) {
      return false;
    }
    if (
      filters.appreciation !== "all" &&
      s.appreciation !== (filters.appreciation as AppreciationLevel)
    ) {
      return false;
    }
    if (
      filters.projetConfirme !== "all" &&
      s.projetConfirme !== (filters.projetConfirme as ProjectConfirmed)
    ) {
      return false;
    }
    if (
      filters.promotion !== "all" &&
      (entry.trainee?.promotion?.trim() || "Sans promotion") !== filters.promotion
    ) {
      return false;
    }
    if (
      filters.referent !== "all" &&
      (entry.trainee?.referent?.trim() || "Non assigné") !== filters.referent
    ) {
      return false;
    }
    return true;
  });

  const rowKeyMap = new Map<
    string,
    { key: string; label: string; sortOrder: string | number; color?: string }
  >();
  const colKeyMap = new Map<
    string,
    { key: string; label: string; sortOrder: string | number; color?: string }
  >();

  const buckets = new Map<string, EnrichedInternship[]>();
  const rowItemsMap = new Map<string, EnrichedInternship[]>();
  const colItemsMap = new Map<string, EnrichedInternship[]>();

  for (const entry of filteredItems) {
    const r = getDimensionValue(entry, rowDim);
    const c = getDimensionValue(entry, colDim);

    if (!rowKeyMap.has(r.key)) rowKeyMap.set(r.key, r);
    if (!colKeyMap.has(c.key)) colKeyMap.set(c.key, c);

    const bucketKey = `${r.key}__${c.key}`;
    const bList = buckets.get(bucketKey) ?? [];
    bList.push(entry);
    buckets.set(bucketKey, bList);

    const rList = rowItemsMap.get(r.key) ?? [];
    rList.push(entry);
    rowItemsMap.set(r.key, rList);

    const cList = colItemsMap.get(c.key) ?? [];
    cList.push(entry);
    colItemsMap.set(c.key, cList);
  }

  const sortDimEntries = (
    a: { sortOrder: string | number; label: string },
    b: { sortOrder: string | number; label: string },
  ) => {
    if (typeof a.sortOrder === "number" && typeof b.sortOrder === "number") {
      return a.sortOrder - b.sortOrder;
    }
    return String(a.sortOrder).localeCompare(String(b.sortOrder), "fr");
  };

  const rowKeys = Array.from(rowKeyMap.values())
    .sort(sortDimEntries)
    .map(({ key, label, color }) => ({ key, label, color }));
  const colKeys = Array.from(colKeyMap.values())
    .sort(sortDimEntries)
    .map(({ key, label, color }) => ({ key, label, color }));

  const grandCount = filteredItems.length;
  const cells: Record<string, Record<string, PivotCell>> = {};
  const rowTotals: Record<string, PivotCell> = {};
  const colTotals: Record<string, PivotCell> = {};

  for (const r of rowKeys) {
    const rItems = rowItemsMap.get(r.key) ?? [];
    rowTotals[r.key] = buildPivotCell(rItems, metric, rItems.length, grandCount);
    cells[r.key] = {};
    for (const c of colKeys) {
      const cellItems = buckets.get(`${r.key}__${c.key}`) ?? [];
      cells[r.key][c.key] = buildPivotCell(
        cellItems,
        metric,
        rItems.length,
        grandCount,
      );
    }
  }

  for (const c of colKeys) {
    const cItems = colItemsMap.get(c.key) ?? [];
    colTotals[c.key] = buildPivotCell(
      cItems,
      metric,
      grandCount,
      grandCount,
    );
  }

  const grandTotal = buildPivotCell(
    filteredItems,
    metric,
    grandCount,
    grandCount,
  );

  return {
    rowKeys,
    colKeys,
    cells,
    rowTotals,
    colTotals,
    grandTotal,
    filteredItems,
  };
}
