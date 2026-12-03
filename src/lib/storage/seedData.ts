import { DEFAULT_DOMAINS } from "@/lib/constants/domains";
import type {
  AppreciationLevel,
  CrmDatabase,
  Internship,
  ProjectConfirmed,
  Trainee,
} from "@/types/crm";

export const CURRENT_SEED_VERSION = 2;

export function createEmptyDatabase(): CrmDatabase {
  return {
    version: 1,
    seedVersion: CURRENT_SEED_VERSION,
    updatedAt: new Date().toISOString(),
    isDemoData: false,
    domains: DEFAULT_DOMAINS.map((d) => ({ ...d })),
    trainees: [],
    internships: [],
  };
}

interface SubTradeTemplate {
  domainId: string;
  sousMetier: string;
  entreprise: string;
  positiveQuotes: string[];
  mixedQuotes: string[];
  negativeQuotes: string[];
}

const DOMAIN_SCENARIOS: Record<string, SubTradeTemplate[]> = {
  "dom-commerce": [
    {
      domainId: "dom-commerce",
      sousMetier: "Conseiller(ère) de vente prêt-à-porter",
      entreprise: "Boutique Horizon Mode",
      positiveQuotes: [
        "Très bon contact avec la clientèle, j'ai adoré préparer la vitrine et conseiller sur les tailles.",
        "Équipe bienveillante, autonomie rapide en caisse et mise en rayon.",
      ],
      mixedQuotes: [
        "Accueil client agréable, mais périodes creuses un peu longues.",
      ],
      negativeQuotes: [
        "Station debout prolongée difficile et objectifs de vente stressants.",
      ],
    },
    {
      domainId: "dom-commerce",
      sousMetier: "Vendeur(se) spécialisé(e) sport",
      entreprise: "SportAvenue",
      positiveQuotes: [
        "Ambiance dynamique, j'ai adoré conseiller sur les chaussures de running.",
        "Très formateur sur l'argumentaire produit, possible CDD à la clé.",
      ],
      mixedQuotes: ["Intéressant sur le conseil, moins attiré par le réassort."],
      negativeQuotes: ["Rythme du samedi trop intense pour moi."],
    },
    {
      domainId: "dom-commerce",
      sousMetier: "Employé(e) libre-service alimentaire",
      entreprise: "Halles Bio & Proxi",
      positiveQuotes: [
        "Super relation de proximité avec les habitants du quartier et gestion des arrivages.",
      ],
      mixedQuotes: [
        "Mise en rayon correcte mais j'aimerais davantage de conseil client.",
      ],
      negativeQuotes: ["Trop répétitif en réserve et horaires d'ouverture tôt le matin."],
    },
    {
      domainId: "dom-commerce",
      sousMetier: "Conseiller(ère) multimédia / téléphonie",
      entreprise: "MobilePoint",
      positiveQuotes: [
        "J'ai adoré expliquer les forfaits et paramétrer les téléphones avec les clients.",
      ],
      mixedQuotes: ["Technique intéressante mais un peu de pression commerciale."],
      negativeQuotes: ["Difficile de gérer les clients mécontents au SAV."],
    },
  ],
  "dom-btp": [
    {
      domainId: "dom-btp",
      sousMetier: "Aide électricien(ne) bâtiment",
      entreprise: "Élec & Bâtiment Services",
      positiveQuotes: [
        "Travail concret sur chantier neuf, j'ai appris le tirage de câbles et les raccordements.",
        "Chef d'équipe pédagogue, bonne ambiance et fierté de voir le résultat.",
      ],
      mixedQuotes: ["Métier précis qui me plaît, déplacements parfois longs le matin."],
      negativeQuotes: ["Chantiers trop froids l'hiver et rythme très matinal."],
    },
    {
      domainId: "dom-btp",
      sousMetier: "Peintre en bâtiment / finitions",
      entreprise: "DécoRénov BTP",
      positiveQuotes: [
        "J'ai beaucoup aimé préparer les murs et voir les pièces transformées en fin de journée.",
      ],
      mixedQuotes: ["Ponçage poussiéreux mais la pose finale est satisfaisante."],
      negativeQuotes: ["Odeurs de peinture et travail en hauteur sur échafaudage difficile."],
    },
    {
      domainId: "dom-btp",
      sousMetier: "Plombier chauffagiste",
      entreprise: "ThermoConfort",
      positiveQuotes: [
        "Dépannages variés chez les particuliers, métier très utile et technique.",
      ],
      mixedQuotes: ["Bon accueil, demande beaucoup de rigueur sur les soudures."],
      negativeQuotes: ["Interventions parfois inconfortables sous éviers et espaces réduits."],
    },
    {
      domainId: "dom-btp",
      sousMetier: "Maçon / gros œuvre",
      entreprise: "Constructa Sud",
      positiveQuotes: ["Esprit d'équipe solide, j'aime le travail physique en plein air."],
      mixedQuotes: ["Intéressant sur le coffrage mais très exigeant physiquement."],
      negativeQuotes: ["Port de charges trop lourd et conditions météo fatigantes."],
    },
  ],
  "dom-petite-enfance": [
    {
      domainId: "dom-petite-enfance",
      sousMetier: "Accompagnant(e) en micro-crèche",
      entreprise: "Micro-crèche Les Petits Pas",
      positiveQuotes: [
        "Révélation ! J'ai adoré animer les ateliers d'éveil et accompagner les repas.",
        "Équipe très à l'écoute, cela confirme mon projet de CAP AEPE.",
      ],
      mixedQuotes: ["Contact superbe avec les tout-petits mais niveau sonore élevé."],
      negativeQuotes: ["Beaucoup d'entretien et de ménage, moins d'activités que prévu."],
    },
    {
      domainId: "dom-petite-enfance",
      sousMetier: "Stagiaire ATSEM",
      entreprise: "École Maternelle Jean Jaurès",
      positiveQuotes: [
        "Très belle complémentarité avec l'enseignante, ateliers bricolage géniaux.",
      ],
      mixedQuotes: ["Classe chargée mais très enrichissant sur la gestion de groupe."],
      negativeQuotes: ["Fatigue liée au bruit constant dans la cour et à la cantine."],
    },
    {
      domainId: "dom-petite-enfance",
      sousMetier: "Animateur(trice) périscolaire",
      entreprise: "Centre Socio-Culturel Éveil",
      positiveQuotes: [
        "Super accueil, j'ai pu proposer un grand jeu sportif aux enfants et préparer mon BAFA.",
      ],
      mixedQuotes: ["Ambiance sympa, horaires coupés entre midi et soir."],
      negativeQuotes: ["Difficile de tenir l'autorité face aux groupes de 9-10 ans."],
    },
  ],
  "dom-restauration": [
    {
      domainId: "dom-restauration",
      sousMetier: "Commis de cuisine",
      entreprise: "Bistrot du Marché",
      positiveQuotes: [
        "J'ai adoré la préparation des entrées fraîches et le dressage des assiettes.",
      ],
      mixedQuotes: [
        "La cuisine me plaît beaucoup, mais les coupures midi/soir sont contraignantes.",
      ],
      negativeQuotes: [
        "Pression trop forte pendant le service et horaires tardifs le week-end.",
      ],
    },
    {
      domainId: "dom-restauration",
      sousMetier: "Serveur(se) en brasserie",
      entreprise: "Brasserie La Place",
      positiveQuotes: ["Contact chaleureux avec les habitués et rythme vivant."],
      mixedQuotes: ["Sympa en terrasse mais service du midi très speed."],
      negativeQuotes: ["Trop de stress au coup de feu et mal aux jambes en fin de service."],
    },
    {
      domainId: "dom-restauration",
      sousMetier: "Aide boulanger-pâtissier",
      entreprise: "Maison Fournil",
      positiveQuotes: [
        "Découverte passionnante du façonnage et de la viennoiserie artisanale.",
      ],
      mixedQuotes: ["Métier passionnant mais réveil à 4h du matin difficile à tenir."],
      negativeQuotes: ["Horaires de nuit incompatibles avec mes transports."],
    },
  ],
  "dom-logistique": [
    {
      domainId: "dom-logistique",
      sousMetier: "Préparateur(trice) de commandes",
      entreprise: "Plateforme Logisud",
      positiveQuotes: [
        "Travail carré avec scan vocal, j'aime l'autonomie et atteindre mes objectifs.",
      ],
      mixedQuotes: ["Cadence soutenue mais équipe d'entrepôt sympathique."],
      negativeQuotes: [
        "Tâches très répétitives en chambre froide, envie de changer de secteur.",
      ],
    },
    {
      domainId: "dom-logistique",
      sousMetier: "Agent de quai / magasinier",
      entreprise: "TransExpress",
      positiveQuotes: [
        "Initiation au CACES et gestion des expéditions très intéressantes.",
      ],
      mixedQuotes: ["Bon esprit d'équipe, beaucoup de manutention manuelle."],
      negativeQuotes: ["Port de palettes lourdes et horaires en 2x8 fatigants."],
    },
    {
      domainId: "dom-logistique",
      sousMetier: "Chauffeur-livreur VL",
      entreprise: "ColiVille Express",
      positiveQuotes: [
        "J'ai adoré l'autonomie sur la tournée et le contact rapide avec les clients.",
      ],
      mixedQuotes: ["Conduite agréable mais circulation difficile en centre-ville."],
      negativeQuotes: ["Pression sur les délais de livraison et stationnement compliqué."],
    },
  ],
  "dom-sante-social": [
    {
      domainId: "dom-sante-social",
      sousMetier: "Agent de soins / accompagnement EHPAD",
      entreprise: "Résidence Les Tilleuls",
      positiveQuotes: [
        "Lien humain très fort avec les résidents, cela confirme mon envie de préparer le DEAS.",
      ],
      mixedQuotes: ["Équipe bienveillante, charge émotionnelle parfois importante."],
      negativeQuotes: ["Rythme des toilettes trop rapide et manque de personnel."],
    },
    {
      domainId: "dom-sante-social",
      sousMetier: "Secrétaire médical(e) stagiaire",
      entreprise: "Cabinet Médical des Aurores",
      positiveQuotes: [
        "Accueil rassurant des patients et gestion de planning : j'ai trouvé ma voie.",
      ],
      mixedQuotes: ["Tâches administratives claires, standard téléphonique dense."],
      negativeQuotes: ["Journées assises devant l'écran trop statiques pour moi."],
    },
    {
      domainId: "dom-sante-social",
      sousMetier: "Auxiliaire de vie à domicile",
      entreprise: "Aide & Lien Social",
      positiveQuotes: [
        "Sentiment d'être vraiment utile au quotidien auprès des personnes âgées.",
      ],
      mixedQuotes: ["Bons moments relationnels, trajets nombreux entre interventions."],
      negativeQuotes: ["Solitude sur les déplacements sans permis B."],
    },
  ],
  "dom-numerique": [
    {
      domainId: "dom-numerique",
      sousMetier: "Technicien(ne) support informatique",
      entreprise: "Atelier IT Solidaire",
      positiveQuotes: [
        "Reconditionnement de PC et dépannage utilisateur : exactement le métier que je veux faire !",
      ],
      mixedQuotes: ["Très intéressant sur le matériel, documentation un peu technique."],
      negativeQuotes: ["Trop de saisie de tickets répétitifs."],
    },
    {
      domainId: "dom-numerique",
      sousMetier: "Chargé(e) de communication digitale",
      entreprise: "Association MédiaLocal",
      positiveQuotes: [
        "Création de visuels, montage vidéo court et gestion des réseaux : passionnant.",
      ],
      mixedQuotes: ["Créatif et stimulant, demande beaucoup de rigueur éditoriale."],
      negativeQuotes: ["Je préfère les métiers manuels au travail sur ordinateur."],
    },
    {
      domainId: "dom-numerique",
      sousMetier: "Assistant(e) intégration web",
      entreprise: "Studio WebCité",
      positiveQuotes: [
        "Découverte du HTML/CSS et mise à jour de sites vitrines avec un tuteur top.",
      ],
      mixedQuotes: ["Logique intéressante mais demande encore pas mal de pratique."],
      negativeQuotes: ["Rester concentré sur du code toute la journée ne me convient pas."],
    },
  ],
  "dom-industrie": [
    {
      domainId: "dom-industrie",
      sousMetier: "Aide mécanicien(ne) automobile",
      entreprise: "Garage Central Auto",
      positiveQuotes: [
        "Vidanges, freinage, montage pneus et valise diag : j'ai beaucoup appris.",
      ],
      mixedQuotes: ["Bon atelier, gestes techniques exigeants à maîtriser."],
      negativeQuotes: ["Atelier froid et odeur d'huile difficile à supporter."],
    },
    {
      domainId: "dom-industrie",
      sousMetier: "Agent de maintenance industrielle",
      entreprise: "MécaProd Atelier",
      positiveQuotes: [
        "Dépannage préventif des machines et soudure : super polyvalence.",
      ],
      mixedQuotes: ["Intéressant techniquement mais environnement bruyant."],
      negativeQuotes: ["Bruit constant des lignes de production."],
    },
  ],
  "dom-espaces-verts": [
    {
      domainId: "dom-espaces-verts",
      sousMetier: "Ouvrier(ère) paysagiste",
      entreprise: "Verdure & Jardins",
      positiveQuotes: [
        "Travailler dehors, taille des arbustes et création de massifs : j'ai adoré.",
      ],
      mixedQuotes: ["Agréable en équipe, désherbage parfois long."],
      negativeQuotes: ["Pluie toute la semaine et travail physique intense."],
    },
    {
      domainId: "dom-espaces-verts",
      sousMetier: "Agent d'entretien parcs municipaux",
      entreprise: "Service Espaces Verts Ville",
      positiveQuotes: [
        "Fier d'embellir les parcs du quartier, conduite de tondeuse autoportée géniale.",
      ],
      mixedQuotes: ["Horaires confortables, tâches parfois routinières."],
      negativeQuotes: ["Allergies au pollen très gênantes sur le terrain."],
    },
  ],
  "dom-administration": [
    {
      domainId: "dom-administration",
      sousMetier: "Agent d'accueil & secrétariat",
      entreprise: "Mairie Annexe & Maison des Services",
      positiveQuotes: [
        "Accueil des usagers, classement et aide aux démarches numériques : très gratifiant.",
      ],
      mixedQuotes: ["Calme et structuré, mais je préfère un poste plus actif."],
      negativeQuotes: ["Trop de paperasse et manque de mouvement."],
    },
    {
      domainId: "dom-administration",
      sousMetier: "Assistant(e) administratif(ve)",
      entreprise: "Cabinet GestionPlus",
      positiveQuotes: [
        "Saisie de factures, relances clients et maîtrise d'Excel : super expérience.",
      ],
      mixedQuotes: ["Équipe sérieuse mais rythme très calme."],
      negativeQuotes: ["Ennui devant les tableurs toute la journée."],
    },
  ],
  "dom-esthetique": [
    {
      domainId: "dom-esthetique",
      sousMetier: "Apprenti(e) coiffeur(se)",
      entreprise: "Salon L'Atelier",
      positiveQuotes: [
        "Accueil, bacs à shampooing et mise en beauté : excellente ambiance au salon.",
      ],
      mixedQuotes: ["Créatif et convivial, station debout fatigante en fin de semaine."],
      negativeQuotes: ["Samedi obligatoire toute la journée et beaucoup de balayage au sol."],
    },
    {
      domainId: "dom-esthetique",
      sousMetier: "Stagiaire conseil beauté / parfumerie",
      entreprise: "Institut Éclat",
      positiveQuotes: [
        "Conseil soin et maquillage auprès des clientes : j'ai adoré l'univers.",
      ],
      mixedQuotes: ["Intéressant mais peu de pratique soins durant le stage."],
      negativeQuotes: ["Trop axé sur le nettoyage des cabines."],
    },
  ],
};

// First 20 trainees keep the exact UP2C data provided by the user
const BASE_20_UP2C: Array<{
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  adresse: string;
}> = [
  { nom: "Aubert", prenom: "Lina", email: "lina.aubert@example.com", telephone: "00 00 00 00 01", adresse: "10 rue des Lucioles, 00000 Val-des-Lucioles" },
  { nom: "Benali", prenom: "Yanis", email: "yanis.benali@example.com", telephone: "00 00 00 00 02", adresse: "11 allée des Nuages, 00000 Mont-des-Nuages" },
  { nom: "Caron", prenom: "Maëlle", email: "maelle.caron@example.com", telephone: "00 00 00 00 03", adresse: "12 avenue des Aurores, 00000 Bois-des-Aurores" },
  { nom: "Delmas", prenom: "Noam", email: "noam.delmas@example.com", telephone: "00 00 00 00 04", adresse: "13 impasse des Comètes, 00000 Pré-des-Comètes" },
  { nom: "Diallo", prenom: "Aïcha", email: "aicha.diallo@example.com", telephone: "00 00 00 00 05", adresse: "14 rue des Lucioles, 00000 Val-des-Lucioles" },
  { nom: "Dumas", prenom: "Émile", email: "emile.dumas@example.com", telephone: "00 00 00 00 06", adresse: "15 allée des Nuages, 00000 Mont-des-Nuages" },
  { nom: "Fernandes", prenom: "Inès", email: "ines.fernandes@example.com", telephone: "00 00 00 00 07", adresse: "16 avenue des Aurores, 00000 Bois-des-Aurores" },
  { nom: "Garnier", prenom: "Sofiane", email: "sofiane.garnier@example.com", telephone: "00 00 00 00 08", adresse: "17 impasse des Comètes, 00000 Pré-des-Comètes" },
  { nom: "Girard", prenom: "Leïla", email: "leila.girard@example.com", telephone: "00 00 00 00 09", adresse: "18 rue des Lucioles, 00000 Val-des-Lucioles" },
  { nom: "Henry", prenom: "Mathis", email: "mathis.henry@example.com", telephone: "00 00 00 00 10", adresse: "19 allée des Nuages, 00000 Mont-des-Nuages" },
  { nom: "Kouamé", prenom: "Nora", email: "nora.kouame@example.com", telephone: "00 00 00 00 11", adresse: "20 avenue des Aurores, 00000 Bois-des-Aurores" },
  { nom: "Laurent", prenom: "Ilyes", email: "ilyes.laurent@example.com", telephone: "00 00 00 00 12", adresse: "21 impasse des Comètes, 00000 Pré-des-Comètes" },
  { nom: "Moreau", prenom: "Salomé", email: "salome.moreau@example.com", telephone: "00 00 00 00 13", adresse: "22 rue des Lucioles, 00000 Val-des-Lucioles" },
  { nom: "Nguyen", prenom: "Jade", email: "jade.nguyen@example.com", telephone: "00 00 00 00 14", adresse: "23 allée des Nuages, 00000 Mont-des-Nuages" },
  { nom: "Perrin", prenom: "Nolan", email: "nolan.perrin@example.com", telephone: "00 00 00 00 15", adresse: "24 avenue des Aurores, 00000 Bois-des-Aurores" },
  { nom: "Ribeiro", prenom: "Tiago", email: "tiago.ribeiro@example.com", telephone: "00 00 00 00 16", adresse: "25 impasse des Comètes, 00000 Pré-des-Comètes" },
  { nom: "Robin", prenom: "Louna", email: "louna.robin@example.com", telephone: "00 00 00 00 17", adresse: "26 rue des Lucioles, 00000 Val-des-Lucioles" },
  { nom: "Sarr", prenom: "Maya", email: "maya.sarr@example.com", telephone: "00 00 00 00 18", adresse: "27 allée des Nuages, 00000 Mont-des-Nuages" },
  { nom: "Simon", prenom: "Axel", email: "axel.simon@example.com", telephone: "00 00 00 00 19", adresse: "28 avenue des Aurores, 00000 Bois-des-Aurores" },
  { nom: "Vasseur", prenom: "Naël", email: "nael.vasseur@example.com", telephone: "00 00 00 00 20", adresse: "29 impasse des Comètes, 00000 Pré-des-Comètes" },
];

const EXTRA_FIRST_NAMES = [
  "Camille", "Théo", "Sarah", "Mehdi", "Chloé", "Enzo", "Manon", "Rayan",
  "Zoé", "Bilal", "Océane", "Lucas", "Kenza", "Tom", "Amira", "Raphaël",
  "Clara", "Adam", "Léa", "Samy", "Emma", "Nassim", "Alicia", "Gabriel",
  "Yasmine", "Hugo", "Romane", "Imran", "Eva", "Baptiste", "Sirine", "Léo",
  "Mélissa", "Ibrahim", "Anaïs", "Malo", "Hanaé", "Kylian", "Nawel", "Arthur",
  "Célia", "Amine", "Juliette", "Matéo", "Dounia",
];

const EXTRA_LAST_NAMES = [
  "Martin", "Bernard", "Petit", "Durand", "Leroy", "Morel", "Fournier", "Girard",
  "Bonnet", "Dupont", "Lambert", "Fontaine", "Rousseau", "Vincent", "Muller",
  "Lefevre", "Faure", "Andre", "Mercier", "Blanc", "Guerin", "Boyer",
  "Garnier", "Chevalier", "Francois", "Legrand", "Gauthier", "Garcia", "Perrin",
  "Clement", "Morin", "Nicolas", "Roussel", "Mathieu", "Gautier", "Masson",
  "Marchand", "Duval", "Denis", "Dumont", "Marie", "Lemaire", "Noel", "Meyer",
  "Meunier", "Brun", "Blanchard", "Giraud", "Joly", "Riviere", "Lucas", "Brunet",
  "Gaillard", "Barbier", "Arnaud", "Martinez", "Gerard", "Roche", "Renard",
  "Schmitt", "Roy", "Leroux", "Colin", "Vidal", "Caron", "Picard", "Roger",
  "Fabre", "Aubert", "Lemoine", "Bourgeois", "Renaud", "Dufour", "Blondel",
  "Poirier", "Guillaume", "Olivier", "Benoit", "Boucher", "Huet", "Charpentier",
  "Berger", "Prevost", "Philippe", "Leclerc", "Perez", "Besson", "Charles",
  "Moulin", "Moussa",
];

const STREETS = [
  "rue des Lilas",
  "avenue Jean Jaurès",
  "allée des Tilleuls",
  "impasse Pasteur",
  "boulevard Victor Hugo",
  "rue de la République",
  "chemin des Écoles",
  "place Carnot",
];

const CITIES = [
  "Val-des-Lucioles",
  "Mont-des-Nuages",
  "Bois-des-Aurores",
  "Pré-des-Comètes",
  "Saint-Clair",
];

const PROMOTIONS = [
  "Promo Hiver 2026",
  "Promo Printemps 2026",
  "Promo Été 2026",
  "Promo Automne 2026",
];

const REFERENTS = [
  "Claire Martin",
  "Karim Haddad",
  "Sophie Bernard",
  "Lucas Moreau",
];

// Pathway archetypes: some coherent (same/adjacent sector), some exploratory pivots (contradictory/reoriented)
interface StageSpec {
  domainId: string;
  appreciation: AppreciationLevel;
  note: number;
  projetConfirme: ProjectConfirmed;
  subIndexOffset?: number;
}

const PATHWAY_ARCHETYPES: StageSpec[][] = [
  // Coherent Commerce
  [
    { domainId: "dom-commerce", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 0 },
    { domainId: "dom-commerce", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 1 },
  ],
  [
    { domainId: "dom-commerce", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 2 },
    { domainId: "dom-administration", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 0 },
  ],
  // Coherent Petite Enfance
  [
    { domainId: "dom-petite-enfance", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 0 },
    { domainId: "dom-petite-enfance", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 1 },
  ],
  [
    { domainId: "dom-petite-enfance", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 2 },
    { domainId: "dom-sante-social", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 1 },
  ],
  // Coherent BTP
  [
    { domainId: "dom-btp", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 0 },
    { domainId: "dom-btp", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 2 },
  ],
  [
    { domainId: "dom-btp", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 1 },
    { domainId: "dom-espaces-verts", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 0 },
  ],
  // Pivot: Logistique -> Numérique (réorientation réussie)
  [
    { domainId: "dom-logistique", appreciation: "pas_aime", note: 2, projetConfirme: "non", subIndexOffset: 1 },
    { domainId: "dom-numerique", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 0 },
  ],
  // Pivot: Restauration -> Commerce (horaires)
  [
    { domainId: "dom-restauration", appreciation: "mitige", note: 3, projetConfirme: "non", subIndexOffset: 0 },
    { domainId: "dom-commerce", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 0 },
  ],
  // Pivot: BTP gros oeuvre -> Commerce téléphonie (3 stages!)
  [
    { domainId: "dom-btp", appreciation: "pas_aime", note: 2, projetConfirme: "non", subIndexOffset: 3 },
    { domainId: "dom-logistique", appreciation: "mitige", note: 3, projetConfirme: "non", subIndexOffset: 0 },
    { domainId: "dom-commerce", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 3 },
  ],
  // Coherent Santé / Social (3 stages)
  [
    { domainId: "dom-sante-social", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 2 },
    { domainId: "dom-sante-social", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 0 },
  ],
  // Coherent Numérique
  [
    { domainId: "dom-numerique", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 1 },
    { domainId: "dom-numerique", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 2 },
  ],
  // Incoherent / multi-exploration sans projet confirmé encore
  [
    { domainId: "dom-esthetique", appreciation: "mitige", note: 3, projetConfirme: "non", subIndexOffset: 0 },
    { domainId: "dom-commerce", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 1 },
    { domainId: "dom-petite-enfance", appreciation: "pas_aime", note: 2, projetConfirme: "non", subIndexOffset: 2 },
  ],
  // Coherent Industrie + Logistique
  [
    { domainId: "dom-industrie", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 0 },
    { domainId: "dom-industrie", appreciation: "aime", note: 4, projetConfirme: "oui", subIndexOffset: 1 },
  ],
  // Coherent Espaces verts
  [
    { domainId: "dom-espaces-verts", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 0 },
    { domainId: "dom-espaces-verts", appreciation: "aime", note: 4, projetConfirme: "oui", subIndexOffset: 1 },
  ],
  // Pivot: Restauration -> Santé / Social
  [
    { domainId: "dom-restauration", appreciation: "pas_aime", note: 2, projetConfirme: "non", subIndexOffset: 1 },
    { domainId: "dom-sante-social", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 1 },
  ],
  // Coherent Esthétique
  [
    { domainId: "dom-esthetique", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 0 },
    { domainId: "dom-esthetique", appreciation: "aime", note: 4, projetConfirme: "oui", subIndexOffset: 1 },
  ],
  // Coherent Administration
  [
    { domainId: "dom-administration", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 0 },
    { domainId: "dom-administration", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 1 },
  ],
  // Passionné Restauration (montre que certains adorent!)
  [
    { domainId: "dom-restauration", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 2 },
    { domainId: "dom-restauration", appreciation: "aime", note: 4, projetConfirme: "oui", subIndexOffset: 0 },
  ],
  // Single stage exploration
  [
    { domainId: "dom-logistique", appreciation: "aime", note: 4, projetConfirme: "oui", subIndexOffset: 2 },
  ],
  // 3-stage mixed exploration (Administration -> Numérique -> Commerce)
  [
    { domainId: "dom-administration", appreciation: "mitige", note: 3, projetConfirme: "non", subIndexOffset: 1 },
    { domainId: "dom-numerique", appreciation: "aime", note: 4, projetConfirme: "a_confirmer", subIndexOffset: 1 },
    { domainId: "dom-commerce", appreciation: "adore", note: 5, projetConfirme: "oui", subIndexOffset: 0 },
  ],
];

const MONTHS_2026 = [
  "2026-02",
  "2026-03",
  "2026-04",
  "2026-05",
  "2026-06",
  "2026-07",
  "2026-09",
  "2026-10",
  "2026-11",
];

function slugifyEmailPart(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function pickQuote(
  template: SubTradeTemplate,
  appreciation: AppreciationLevel,
  index: number,
): string {
  if (appreciation === "adore" || appreciation === "aime") {
    return template.positiveQuotes[index % template.positiveQuotes.length] ?? "";
  }
  if (appreciation === "mitige") {
    return template.mixedQuotes[index % template.mixedQuotes.length] ?? "";
  }
  return template.negativeQuotes[index % template.negativeQuotes.length] ?? "";
}

export function createSeedDatabase(): CrmDatabase {
  const now = "2026-12-01T10:00:00.000Z";
  const trainees: Trainee[] = [];
  const internships: Internship[] = [];

  const totalTrainees = 110;

  for (let i = 0; i < totalTrainees; i++) {
    const promo = PROMOTIONS[i % PROMOTIONS.length];
    const referent = REFERENTS[(i * 3 + Math.floor(i / 4)) % REFERENTS.length];
    const id = `tr-${String(i + 1).padStart(3, "0")}`;

    let nom: string;
    let prenom: string;
    let email: string;
    let telephone: string;
    let adresse: string;

    if (i < BASE_20_UP2C.length) {
      const base = BASE_20_UP2C[i];
      nom = base.nom;
      prenom = base.prenom;
      email = base.email;
      telephone = base.telephone;
      adresse = base.adresse;
    } else {
      const idx = i - BASE_20_UP2C.length;
      prenom = EXTRA_FIRST_NAMES[idx % EXTRA_FIRST_NAMES.length];
      nom = EXTRA_LAST_NAMES[idx % EXTRA_LAST_NAMES.length];
      const num = i + 1;
      email = `${slugifyEmailPart(prenom)}.${slugifyEmailPart(nom)}${idx >= 45 ? num : ""}@example.com`;
      telephone = `00 00 00 ${String(Math.floor(num / 100)).padStart(2, "0")} ${String(num % 100).padStart(2, "0")}`;
      adresse = `${10 + (num % 85)} ${STREETS[num % STREETS.length]}, 00000 ${CITIES[num % CITIES.length]}`;
    }

    const entryMonth =
      promo === "Promo Hiver 2026"
        ? "2026-01-12"
        : promo === "Promo Printemps 2026"
          ? "2026-04-06"
          : promo === "Promo Été 2026"
            ? "2026-06-15"
            : "2026-09-07";

    trainees.push({
      id,
      nom,
      prenom,
      email,
      telephone,
      adresse,
      promotion: promo,
      referent,
      dateEntree: entryMonth,
      createdAt: now,
      updatedAt: now,
    });

    // Leave ~10 trainees in Promo Automne without stages yet for realism
    if (i % 11 === 10) {
      continue;
    }

    const archetype = PATHWAY_ARCHETYPES[i % PATHWAY_ARCHETYPES.length];
    const promoStartMonthIdx =
      promo === "Promo Hiver 2026"
        ? 0
        : promo === "Promo Printemps 2026"
          ? 2
          : promo === "Promo Été 2026"
            ? 4
            : 6;

    archetype.forEach((spec, sIdx) => {
      const templates = DOMAIN_SCENARIOS[spec.domainId] ?? [];
      if (templates.length === 0) return;

      const template =
        templates[((spec.subIndexOffset ?? 0) + i) % templates.length];

      const monthIndex = Math.min(
        MONTHS_2026.length - 1,
        promoStartMonthIdx + sIdx,
      );
      const monthPrefix = MONTHS_2026[monthIndex];
      const startDay = 3 + ((i * 5 + sIdx * 7) % 12);
      const endDay = startDay + 11;
      const dateDebut = `${monthPrefix}-${String(startDay).padStart(2, "0")}`;
      const dateFin = `${monthPrefix}-${String(endDay).padStart(2, "0")}`;

      internships.push({
        id: `st-${String(internships.length + 1).padStart(3, "0")}`,
        traineeId: id,
        domainId: spec.domainId,
        sousMetier: template.sousMetier,
        entreprise: template.entreprise,
        dateDebut,
        dateFin,
        appreciation: spec.appreciation,
        note: spec.note,
        projetConfirme: spec.projetConfirme,
        commentaireStagiaire: pickQuote(template, spec.appreciation, i + sIdx),
        commentaireTuteur:
          spec.appreciation === "adore"
            ? "Stagiaire très impliqué(e), excellente posture professionnelle."
            : spec.appreciation === "aime"
              ? "Bon comportement et bonne intégration dans l'équipe."
              : undefined,
        createdAt: now,
        updatedAt: now,
      });
    });
  }

  return {
    version: 1,
    seedVersion: CURRENT_SEED_VERSION,
    updatedAt: now,
    isDemoData: true,
    domains: DEFAULT_DOMAINS.map((d) => ({ ...d })),
    trainees,
    internships,
  };
}
