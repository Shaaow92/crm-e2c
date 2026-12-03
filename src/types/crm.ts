export type AppreciationLevel = "adore" | "aime" | "mitige" | "pas_aime";

export type ProjectConfirmed = "oui" | "a_confirmer" | "non";

export interface Domain {
  id: string;
  name: string;
  color: string;
  description?: string;
  isDefault?: boolean;
}

export interface Trainee {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  adresse: string;
  promotion: string;
  referent: string;
  dateEntree?: string;
  notesGenerales?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Internship {
  id: string;
  traineeId: string;
  domainId: string;
  sousMetier: string;
  entreprise: string;
  dateDebut: string;
  dateFin: string;
  appreciation: AppreciationLevel;
  note: number; // 1 to 5
  projetConfirme: ProjectConfirmed;
  commentaireStagiaire: string;
  commentaireTuteur?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrmDatabase {
  version: number;
  seedVersion?: number;
  updatedAt: string;
  isDemoData: boolean;
  domains: Domain[];
  trainees: Trainee[];
  internships: Internship[];
}

export type PivotDimension =
  | "domain"
  | "appreciation"
  | "projetConfirme"
  | "promotion"
  | "referent"
  | "periode"
  | "note";

export type PivotMetric =
  | "count"
  | "percent_total"
  | "percent_row"
  | "avg_note"
  | "positive_rate";

export type ChartViewMode =
  | "grouped_by_row"
  | "grouped_by_col"
  | "stacked_count"
  | "combined_bars";

export type AppView =
  | "presentation"
  | "pivot"
  | "trainees"
  | "domains";

export type Up2cFieldKey =
  | "nom"
  | "prenom"
  | "email"
  | "telephone"
  | "adresse"
  | "promotion"
  | "referent"
  | "dateEntree"
  | "ignore";

export interface ColumnMapping {
  sourceHeader: string;
  targetField: Up2cFieldKey;
}
