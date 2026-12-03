import type {
  AppreciationLevel,
  Domain,
  ProjectConfirmed,
} from "@/types/crm";

export const DOMAIN_COLOR_PALETTE = [
  "#1D4ED8",
  "#D97706",
  "#DB2777",
  "#EA580C",
  "#0F766E",
  "#7C3AED",
  "#2563EB",
  "#475569",
  "#15803D",
  "#0284C7",
  "#BE185D",
  "#9333EA",
];

export const DEFAULT_DOMAINS: Domain[] = [
  {
    id: "dom-commerce",
    name: "Commerce / Vente",
    color: "#2563EB",
    description: "Vente en magasin, grande distribution, accueil client, caisse, e-commerce",
    isDefault: true,
  },
  {
    id: "dom-btp",
    name: "BTP / Construction",
    color: "#D97706",
    description: "Maçonnerie, électricité, plomberie, peinture, second œuvre, gros œuvre",
    isDefault: true,
  },
  {
    id: "dom-petite-enfance",
    name: "Petite enfance / Animation",
    color: "#DB2777",
    description: "Crèche, école maternelle, périscolaire, centre de loisirs",
    isDefault: true,
  },
  {
    id: "dom-restauration",
    name: "Restauration / Hôtellerie",
    color: "#EA580C",
    description: "Cuisine, service en salle, boulangerie-pâtisserie, hôtellerie",
    isDefault: true,
  },
  {
    id: "dom-logistique",
    name: "Logistique / Transport",
    color: "#0F766E",
    description: "Préparation de commandes, magasinage, conduite, livraison",
    isDefault: true,
  },
  {
    id: "dom-sante-social",
    name: "Santé / Social / Aide à la personne",
    color: "#7C3AED",
    description: "EHPAD, aide à domicile, accompagnement éducatif, secrétariat médical",
    isDefault: true,
  },
  {
    id: "dom-numerique",
    name: "Numérique / Informatique",
    color: "#0284C7",
    description: "Support IT, développement web, communication digitale, graphisme",
    isDefault: true,
  },
  {
    id: "dom-industrie",
    name: "Industrie / Maintenance",
    color: "#475569",
    description: "Maintenance industrielle, usinage, mécanique auto, électrotechnique",
    isDefault: true,
  },
  {
    id: "dom-espaces-verts",
    name: "Espaces verts / Environnement",
    color: "#15803D",
    description: "Paysagisme, horticulture, entretien des parcs, maraîchage",
    isDefault: true,
  },
  {
    id: "dom-administration",
    name: "Administration / Accueil",
    color: "#4F46E5",
    description: "Secrétariat, gestion administrative, ressources humaines, comptabilité",
    isDefault: true,
  },
  {
    id: "dom-esthetique",
    name: "Esthétique / Bien-être",
    color: "#BE185D",
    description: "Coiffure, esthétique, soins corporels, optique",
    isDefault: true,
  },
];

export interface AppreciationMeta {
  id: AppreciationLevel;
  label: string;
  shortLabel: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  weight: number; // 0..100 satisfaction score
  isPositive: boolean;
}

export const APPRECIATION_LEVELS: AppreciationMeta[] = [
  {
    id: "adore",
    label: "A adoré",
    shortLabel: "A adoré",
    color: "#15803D",
    bgClass: "bg-emerald-50",
    textClass: "text-emerald-800",
    borderClass: "border-emerald-200",
    weight: 100,
    isPositive: true,
  },
  {
    id: "aime",
    label: "A aimé",
    shortLabel: "A aimé",
    color: "#2563EB",
    bgClass: "bg-blue-50",
    textClass: "text-blue-800",
    borderClass: "border-blue-200",
    weight: 75,
    isPositive: true,
  },
  {
    id: "mitige",
    label: "Mitigé",
    shortLabel: "Mitigé",
    color: "#D97706",
    bgClass: "bg-amber-50",
    textClass: "text-amber-800",
    borderClass: "border-amber-200",
    weight: 40,
    isPositive: false,
  },
  {
    id: "pas_aime",
    label: "N'a pas aimé",
    shortLabel: "Pas aimé",
    color: "#DC2626",
    bgClass: "bg-red-50",
    textClass: "text-red-800",
    borderClass: "border-red-200",
    weight: 0,
    isPositive: false,
  },
];

export function getAppreciationMeta(level: AppreciationLevel): AppreciationMeta {
  return (
    APPRECIATION_LEVELS.find((a) => a.id === level) ?? APPRECIATION_LEVELS[1]
  );
}

export const PROJECT_CONFIRMED_META: Record<
  ProjectConfirmed,
  { label: string; shortLabel: string; color: string; badgeClass: string }
> = {
  oui: {
    label: "Projet confirmé",
    shortLabel: "Confirmé",
    color: "#15803D",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  a_confirmer: {
    label: "À approfondir",
    shortLabel: "À approfondir",
    color: "#D97706",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  non: {
    label: "Piste écartée",
    shortLabel: "Écartée",
    color: "#DC2626",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
  },
};
