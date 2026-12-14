/* ============================================================================
   data.js — Jeu de données de démonstration du CRM E2C
   - 257 stagiaires (dont les 20 jeunes du fichier Excel « Liste_20_jeunes »)
   - Leurs stages (1 à 3 par jeune) répartis sur 8 domaines de métiers
   - Les entreprises partenaires avec adresse postale et coordonnées GPS
   - Générateur pseudo-aléatoire déterministe (même données à chaque chargement)
   ============================================================================ */
window.E2C_DATA = (function () {
  'use strict';

  /* ---------- PRNG déterministe (mulberry32) ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(20251214);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const int = (min, max) => min + Math.floor(rand() * (max - min + 1));
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '');
  const tel = () => '0' + int(6, 7) + ' ' + int(10, 99) + ' ' + int(10, 99) + ' ' + int(10, 99) + ' ' + int(10, 99);

  /* ---------- Domaines de métiers ---------- */
  const DOMAINES = [
    { id: 'btp', nom: 'BTP', couleur: '#f59e0b',
      postes: ['Maçon', 'Coffreur', 'Plombier', 'Électricien', 'Peintre en bâtiment', 'Conducteur d’engins', 'Carreleur', 'Menuisier poseur', 'Couvreur', 'Chef de chantier junior'],
      fonctions: ['Chef de chantier', 'Conducteur de travaux', 'Responsable d’équipe', 'Gérant de l’entreprise'] },
    { id: 'sante', nom: 'Santé & Social', couleur: '#ef4444',
      postes: ['Aide-soignant', 'Auxiliaire de vie sociale', 'Agent de service hospitalier', 'Accompagnant éducatif et social', 'Secrétaire médical', 'Aide à domicile', 'Agent d’entretien en EHPAD', 'Médiateur social'],
      fonctions: ['Directeur d’établissement', 'Cadre de santé', 'Infirmier référent', 'Responsable de secteur'] },
    { id: 'numerique', nom: 'Numérique & IT', couleur: '#6366f1',
      postes: ['Développeur web junior', 'Technicien support informatique', 'Community manager', 'Monteur-câbleur réseau', 'Data analyst junior', 'Développeur mobile', 'Webdesigner', 'Testeur QA'],
      fonctions: ['Lead développeur', 'Responsable IT', 'Chef de projet digital', 'Administrateur systèmes'] },
    { id: 'commerce', nom: 'Commerce & Vente', couleur: '#10b981',
      postes: ['Vendeur / vendeuse', 'Conseiller de vente', 'Hôte / hôtesse de caisse', 'Employé de rayon', 'Vendeur en boulangerie', 'Commercial sédentaire', 'Responsable de rayon adjoint'],
      fonctions: ['Responsable de magasin', 'Chef de rayon', 'Directeur commercial', 'Responsable de boutique'] },
    { id: 'hotellerie', nom: 'Hôtellerie-Restauration', couleur: '#f97316',
      postes: ['Serveur / serveuse', 'Commis de cuisine', 'Cuisinier', 'Réceptionniste d’hôtel', 'Barman / barmaid', 'Plongeur', 'Employé de traiteur', 'Agent d’entretien hôtelier'],
      fonctions: ['Chef de cuisine', 'Maître d’hôtel', 'Gérant', 'Second de cuisine'] },
    { id: 'logistique', nom: 'Logistique & Transport', couleur: '#0ea5e9',
      postes: ['Préparateur de commandes', 'Cariste', 'Agent logistique', 'Chauffeur livreur', 'Magasinier', 'Conducteur routier', 'Agent de quai'],
      fonctions: ['Responsable logistique', 'Chef d’équipe entrepôt', 'Responsable transport', 'Chef de quai'] },
    { id: 'administration', nom: 'Administration & Accueil', couleur: '#8b5cf6',
      postes: ['Agent d’accueil', 'Secrétaire administratif', 'Assistant de direction', 'Employé administratif', 'Standardiste', 'Chargé d’accueil téléphonique', 'Agent d’archivage'],
      fonctions: ['Responsable administratif', 'Directeur d’agence', 'Chef de service', 'Coordinateur'] },
    { id: 'industrie', nom: 'Industrie & Mécanique', couleur: '#64748b',
      postes: ['Opérateur de production', 'Mécanicien industriel', 'Soudeur', 'Usineur', 'Agent de maintenance', 'Contrôleur qualité', 'Cariste en usine', 'Peintre industriel'],
      fonctions: ['Chef d’atelier', 'Responsable de production', 'Responsable maintenance', 'Conducteur de ligne'] },
  ];
  const domaineById = (id) => DOMAINES.find((d) => d.id === id);
  /* poids de popularité des domaines (somme = 1) */
  const POIDS_DOMAINES = { btp: .16, sante: .15, numerique: .14, commerce: .15, hotellerie: .12, logistique: .12, administration: .08, industrie: .08 };
  function domaineAleatoire() {
    let r = rand(), acc = 0;
    for (const d of DOMAINES) { acc += POIDS_DOMAINES[d.id] || 0; if (r <= acc) return d.id; }
    return 'commerce';
  }

  /* ---------- Villes françaises avec coordonnées GPS réelles ---------- */
  const VILLES = [
    { nom: 'Paris', cp: '75011', lat: 48.8566, lng: 2.3522 },
    { nom: 'Lyon', cp: '69007', lat: 45.7640, lng: 4.8357 },
    { nom: 'Marseille', cp: '13006', lat: 43.2965, lng: 5.3698 },
    { nom: 'Toulouse', cp: '31000', lat: 43.6047, lng: 1.4442 },
    { nom: 'Bordeaux', cp: '33000', lat: 44.8378, lng: -0.5792 },
    { nom: 'Lille', cp: '59000', lat: 50.6292, lng: 3.0573 },
    { nom: 'Nantes', cp: '44000', lat: 47.2184, lng: -1.5536 },
    { nom: 'Strasbourg', cp: '67000', lat: 48.5734, lng: 7.7521 },
    { nom: 'Montpellier', cp: '34000', lat: 43.6108, lng: 3.8767 },
    { nom: 'Rennes', cp: '35000', lat: 48.1173, lng: -1.6778 },
    { nom: 'Grenoble', cp: '38000', lat: 45.1885, lng: 5.7245 },
    { nom: 'Dijon', cp: '21000', lat: 47.3220, lng: 5.0415 },
    { nom: 'Angers', cp: '49000', lat: 47.4784, lng: -0.5632 },
    { nom: 'Nîmes', cp: '30000', lat: 43.8367, lng: 4.3601 },
    { nom: 'Clermont-Ferrand', cp: '63000', lat: 45.7772, lng: 3.0870 },
    { nom: 'Metz', cp: '57000', lat: 49.1193, lng: 6.1757 },
    { nom: 'Nancy', cp: '54000', lat: 48.6921, lng: 6.1844 },
    { nom: 'Reims', cp: '51100', lat: 49.2583, lng: 4.0317 },
    { nom: 'Caen', cp: '14000', lat: 49.1829, lng: -0.3707 },
    { nom: 'Rouen', cp: '76000', lat: 49.4432, lng: 1.0993 },
    { nom: 'Le Havre', cp: '76600', lat: 49.4944, lng: 0.1079 },
    { nom: 'Toulon', cp: '83000', lat: 43.1242, lng: 5.9280 },
    { nom: 'Nice', cp: '06000', lat: 43.7102, lng: 7.2620 },
    { nom: 'Aix-en-Provence', cp: '13100', lat: 43.5297, lng: 5.4474 },
    { nom: 'Brest', cp: '29200', lat: 48.3904, lng: -4.4861 },
    { nom: 'Tours', cp: '37000', lat: 47.3941, lng: 0.6848 },
    { nom: 'Amiens', cp: '80000', lat: 49.8942, lng: 2.2957 },
    { nom: 'Limoges', cp: '87000', lat: 45.8336, lng: 1.2611 },
    { nom: 'Perpignan', cp: '66000', lat: 42.6887, lng: 2.8948 },
    { nom: 'Besançon', cp: '25000', lat: 47.2378, lng: 6.0161 },
    { nom: 'Orléans', cp: '45000', lat: 47.9029, lng: 1.9099 },
    { nom: 'Mulhouse', cp: '68100', lat: 47.7508, lng: 7.3360 },
    { nom: 'Saint-Denis', cp: '93200', lat: 48.9362, lng: 2.3572 },
    { nom: 'Montreuil', cp: '93100', lat: 48.8637, lng: 2.4485 },
    { nom: 'Argenteuil', cp: '95100', lat: 48.9472, lng: 2.2466 },
    { nom: 'Boulogne-Billancourt', cp: '92100', lat: 48.8355, lng: 2.2454 },
    { nom: 'Saint-Étienne', cp: '42000', lat: 45.4397, lng: 4.3872 },
    { nom: 'Valenciennes', cp: '59300', lat: 50.3592, lng: 3.5195 },
  ];

  const RUES = ['rue des Lilas', 'avenue Jean Jaurès', 'boulevard de la Liberté', 'rue Victor Hugo', 'place de la Mairie', 'rue du Commerce', 'avenue de la République', 'rue des Écoles', 'impasse des Fleurs', 'rue Pasteur', 'boulevard Voltaire', 'rue de la Gare', 'avenue du Général de Gaulle', 'rue des Roses', 'place du Marché', 'rue Nationale', 'quai des Bateliers', 'rue de Bretagne', 'avenue Foch', 'rue Gambetta', 'chemin des Vignes', 'rue du Stade', 'allée des Tilleuls', 'rue des Acacias'];

  const PRENOMS = ['Lucas', 'Emma', 'Louis', 'Chloé', 'Hugo', 'Léa', 'Gabriel', 'Manon', 'Raphaël', 'Camille', 'Jules', 'Sarah', 'Adam', 'Inès', 'Tom', 'Jade', 'Léo', 'Zoé', 'Nathan', 'Lina', 'Arthur', 'Juliette', 'Ethan', 'Alice', 'Noah', 'Anna', 'Théo', 'Louise', 'Mathis', 'Romane', 'Enzo', 'Ambre', 'Eva', 'Nolan', 'Maya', 'Axel', 'Louna', 'Tiago', 'Nora', 'Yanis', 'Maëlle', 'Noam', 'Aïcha', 'Émile', 'Sofiane', 'Leïla', 'Ilyes', 'Salomé', 'Kylian', 'Manon', 'Dylan', 'Océane', 'Enzo', 'Lily', 'Timeo', 'Agathe', 'Sacha', 'Jade', 'Marius', 'Capucine', 'Noé', 'Lola', 'Victor', 'Alice', 'Baptiste', 'Lina', 'Gaspard', 'Rose', 'Côme', 'Léonie', 'Aaron', 'Nina', 'Maël', 'Alba'];
  const NOMS = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefèvre', 'Michel', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel', 'Girard', 'André', 'Mercier', 'Dupont', 'Lambert', 'Bonnet', 'Fontaine', 'Rousseau', 'Blanchard', 'Guérin', 'Muller', 'Henry', 'Roussel', 'Nicolas', 'Perrin', 'Morin', 'Mathieu', 'Clément', 'Gauthier', 'Dumont', 'Lopez', 'Chevalier', 'Robin', 'Masson', 'Sanchez', 'Rolland', 'Legrand', 'Aubert', 'Benali', 'Caron', 'Delmas', 'Diallo', 'Dumas', 'Fernandes', 'Garnier', 'Kouamé', 'Nguyen', 'Ribeiro', 'Sarr', 'Vasseur', 'Castel', 'Barbier', 'Colin', 'Marchand', 'Vidal', 'Faure', 'Rivière', 'Lacroix', 'Pichon', 'Gros', 'Aubry', 'Lemoine', 'Renard', 'Bouchet', 'Carpentier', 'Lemaire', 'Noël', 'Olivier', 'Roche'];

  const REFERENTS = ['Mme Benkhalifa', 'M. Durand', 'Mme Lambert', 'M. Petit', 'Mme Roux', 'M. Morel', 'Mme Girard', 'M. Fontaine', 'Mme Lefèvre', 'M. Marchand', 'Mme Diallo', 'M. Caron'];

  const STATUTS = ['En stage', 'Stage terminé', 'En recherche'];
  const EVALUATIONS = ['Positif', 'À suivre', 'Embauche à la clé'];

  /* Les 20 jeunes du fichier Excel « Liste_20_jeunes_fictifs.xlsx » */
  const JEUNES_FICHIER = [
    { nom: 'Aubert', prenom: 'Lina', email: 'lina.aubert@example.com', tel: '00 00 00 00 01', adresse: '10 rue des Lucioles, 00000 Val-des-Lucioles' },
    { nom: 'Benali', prenom: 'Yanis', email: 'yanis.benali@example.com', tel: '00 00 00 00 02', adresse: '11 allée des Nuages, 00000 Mont-des-Nuages' },
    { nom: 'Caron', prenom: 'Maëlle', email: 'maelle.caron@example.com', tel: '00 00 00 00 03', adresse: '12 avenue des Aurores, 00000 Bois-des-Aurores' },
    { nom: 'Delmas', prenom: 'Noam', email: 'noam.delmas@example.com', tel: '00 00 00 00 04', adresse: '13 impasse des Comètes, 00000 Pré-des-Comètes' },
    { nom: 'Diallo', prenom: 'Aïcha', email: 'aicha.diallo@example.com', tel: '00 00 00 00 05', adresse: '14 rue des Lucioles, 00000 Val-des-Lucioles' },
    { nom: 'Dumas', prenom: 'Émile', email: 'emile.dumas@example.com', tel: '00 00 00 00 06', adresse: '15 allée des Nuages, 00000 Mont-des-Nuages' },
    { nom: 'Fernandes', prenom: 'Inès', email: 'ines.fernandes@example.com', tel: '00 00 00 00 07', adresse: '16 avenue des Aurores, 00000 Bois-des-Aurores' },
    { nom: 'Garnier', prenom: 'Sofiane', email: 'sofiane.garnier@example.com', tel: '00 00 00 00 08', adresse: '17 impasse des Comètes, 00000 Pré-des-Comètes' },
    { nom: 'Girard', prenom: 'Leïla', email: 'leila.girard@example.com', tel: '00 00 00 00 09', adresse: '18 rue des Lucioles, 00000 Val-des-Lucioles' },
    { nom: 'Henry', prenom: 'Mathis', email: 'mathis.henry@example.com', tel: '00 00 00 00 10', adresse: '19 allée des Nuages, 00000 Mont-des-Nuages' },
    { nom: 'Kouamé', prenom: 'Nora', email: 'nora.kouame@example.com', tel: '00 00 00 00 11', adresse: '20 avenue des Aurores, 00000 Bois-des-Aurores' },
    { nom: 'Laurent', prenom: 'Ilyes', email: 'ilyes.laurent@example.com', tel: '00 00 00 00 12', adresse: '21 impasse des Comètes, 00000 Pré-des-Comètes' },
    { nom: 'Moreau', prenom: 'Salomé', email: 'salome.moreau@example.com', tel: '00 00 00 00 13', adresse: '22 rue des Lucioles, 00000 Val-des-Lucioles' },
    { nom: 'Nguyen', prenom: 'Jade', email: 'jade.nguyen@example.com', tel: '00 00 00 00 14', adresse: '23 allée des Nuages, 00000 Mont-des-Nuages' },
    { nom: 'Perrin', prenom: 'Nolan', email: 'nolan.perrin@example.com', tel: '00 00 00 00 15', adresse: '24 avenue des Aurores, 00000 Bois-des-Aurores' },
    { nom: 'Ribeiro', prenom: 'Tiago', email: 'tiago.ribeiro@example.com', tel: '00 00 00 00 16', adresse: '25 impasse des Comètes, 00000 Pré-des-Comètes' },
    { nom: 'Robin', prenom: 'Louna', email: 'louna.robin@example.com', tel: '00 00 00 00 17', adresse: '26 rue des Lucioles, 00000 Val-des-Lucioles' },
    { nom: 'Sarr', prenom: 'Maya', email: 'maya.sarr@example.com', tel: '00 00 00 00 18', adresse: '27 allée des Nuages, 00000 Mont-des-Nuages' },
    { nom: 'Simon', prenom: 'Axel', email: 'axel.simon@example.com', tel: '00 00 00 00 19', adresse: '28 avenue des Aurores, 00000 Bois-des-Aurores' },
    { nom: 'Vasseur', prenom: 'Naël', email: 'nael.vasseur@example.com', tel: '00 00 00 00 20', adresse: '29 impasse des Comètes, 00000 Pré-des-Comètes' },
  ];

  /* ---------- Modèles de noms d'entreprises par domaine ---------- */
  const MODELES_ENTREPRISES = {
    btp: ['Maçonnerie {L}', 'BTP {V}', 'Construction {L} & Fils', 'Rénovation {V}', 'Électricité {L}', 'Plomberie-Chauffage {L}', '{V} Bâtiment'],
    sante: ['EHPAD {V}', 'Clinique {V}', 'Pharmacie {L}', 'Cabinet d’infirmiers de {V}', 'Aide à domicile {V}', 'Laboratoire d’analyses {V}', 'Association médico-sociale {V}'],
    numerique: ['ESN {V} Digital', 'Agence web {V}', '{V} Tech Solutions', 'Services informatiques {V}', 'Atelier réparation informatique {V}', 'Studio {L} Digital'],
    commerce: ['Supermarché {V}', 'Boulangerie {L}', 'Boutique {V}', 'Magasin de vêtements {V}', 'Grande surface {V}', 'Fleuriste {L}', 'Primeur {V}'],
    hotellerie: ['Restaurant {L}', 'Hôtel {V}', 'Brasserie {V}', 'Traiteur {L}', 'Café de {V}', 'Pizzeria {L}', 'Crêperie {V}'],
    logistique: ['Entrepôt logistique {V}', 'Transport {L}', 'Société de transport {V}', 'Plateforme logistique {V}', 'Messagerie {L}', 'Transports {V} Express'],
    administration: ['Mairie de {V}', 'Préfecture — service de {V}', 'CAF de {V}', 'France Travail {V}', 'Cabinet comptable {L}', 'Association {V}', 'Mairie annexe {V}'],
    industrie: ['Usine {V}', 'Atelier mécanique {L}', 'Chaudronnerie {V}', 'Industries {V}', 'Maintenance industrielle {L}', 'Mécanique générale {V}'],
  };

  /* ---------- Helpers dates ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addWeeks = (d, w) => { const x = new Date(d); x.setDate(x.getDate() + 7 * w); return x; };

  /* ---------- Génération des entreprises (20 par domaine) ---------- */
  const entreprises = [];
  let entCounter = 0;
  const nomsUtilises = new Set();
  for (const d of DOMAINES) {
    for (let i = 0; i < 20; i++) {
      const ville = pick(VILLES);
      let nom;
      do {
        nom = pick(MODELES_ENTREPRISES[d.id]).replace('{V}', ville.nom).replace('{L}', pick(NOMS));
      } while (nomsUtilises.has(nom.toLowerCase()));
      nomsUtilises.add(nom.toLowerCase());
      const prenomM = pick(PRENOMS), nomM = pick(NOMS);
      entCounter++;
      entreprises.push({
        id: 'ENT' + String(entCounter).padStart(3, '0'),
        nom,
        domaine: d.id,
        adresse: int(1, 99) + ' ' + pick(RUES) + ', ' + ville.cp + ' ' + ville.nom,
        ville: ville.nom, cp: ville.cp,
        lat: +(ville.lat + (rand() - 0.5) * 0.02).toFixed(5),
        lng: +(ville.lng + (rand() - 0.5) * 0.02).toFixed(5),
        maitre: {
          nom: prenomM + ' ' + nomM,
          fonction: pick(d.fonctions),
          tel: tel(),
          email: slug(prenomM) + '.' + slug(nomM) + '@' + slug(nom) + '.fr',
        },
      });
    }
  }

  /* ---------- Génération des stagiaires ---------- */
  const stagiaires = [];
  let stgCounter = 0, stageCounter = 0;

  function creerStagiaire(nom, prenom, opts) {
    stgCounter++;
    const ville = pick(VILLES);
    return {
      id: 'STG' + String(stgCounter).padStart(3, '0'),
      nom, prenom,
      age: opts.age || int(16, 25),
      referent: opts.referent || pick(REFERENTS),
      email: opts.email || (slug(prenom) + '.' + slug(nom) + '@example.com'),
      tel: opts.tel || tel(),
      adresse: opts.adresse || (int(1, 99) + ' ' + pick(RUES) + ', ' + ville.cp + ' ' + ville.nom),
      source: opts.source || 'demo',
      stages: [],
    };
  }

  function ajouterStage(stg, domaineId, startDate) {
    const d = domaineById(domaineId);
    const semaines = int(4, 16);
    const fin = addWeeks(startDate, semaines);
    const r = rand();
    const evaluation = r < 0.58 ? 'Positif' : (r < 0.85 ? 'À suivre' : 'Embauche à la clé');
    const pool = entreprises.filter((e) => e.domaine === domaineId);
    const ent = pick(pool);
    stageCounter++;
    stg.stages.push({
      id: 'STG-' + stg.id + '-' + stageCounter,
      domaine: domaineId,
      poste: pick(d.postes),
      dateDebut: iso(startDate),
      dateFin: iso(fin),
      evaluation,
      entrepriseId: ent.id,
    });
    return fin;
  }

  function genererStages(stg) {
    const r = rand();
    const nb = r < 0.50 ? 1 : (r < 0.82 ? 2 : 3); // 1 à 3 stages
    let cursor = new Date(2024, 8, 1 + int(0, 75)); // départ entre sept. et mi-nov. 2024
    const domainesChoisis = shuffle(DOMAINES.map((d) => d.id));
    for (let k = 0; k < nb; k++) {
      if (cursor > new Date(2025, 10, 15)) cursor = new Date(2025, 8, 1 + int(0, 45)); // rebascule sept.-oct. 2025
      const fin = ajouterStage(stg, domainesChoisis[k % domainesChoisis.length] || domaineAleatoire(), cursor);
      cursor = addWeeks(fin, int(0, 6));
    }
    stg.stages.sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));
  }

  /* 1) Les 20 jeunes du fichier Excel (marqués comme issus du fichier exemple) */
  for (const j of JEUNES_FICHIER) {
    const s = creerStagiaire(j.nom, j.prenom, { email: j.email, tel: j.tel, adresse: j.adresse, source: 'Fichier exemple (20 jeunes)' });
    genererStages(s);
    stagiaires.push(s);
  }
  /* 2) 237 stagiaires générés pour atteindre exactement 257 */
  const combos = shuffle(NOMS.flatMap((n) => PRENOMS.map((p) => [p, n])));
  for (let i = 0; i < 237; i++) {
    const [p, n] = combos[i % combos.length];
    const s = creerStagiaire(n, p, {});
    genererStages(s);
    stagiaires.push(s);
  }

  /* ---------- Équilibrage : aucun mois de 2025 à 0, statuts toujours mixtes ---------- */
  (function equilibrer() {
    const parMois = new Array(12).fill(0);
    const liste2025 = [];
    stagiaires.forEach((s) => s.stages.forEach((st) => {
      if (st.dateDebut.slice(0, 4) === '2025') {
        parMois[Number(st.dateDebut.slice(5, 7)) - 1]++;
        liste2025.push(st);
      }
    }));
    /* Rééquilibre selon une courbe en dents de scie : chaque mois reste bien au-dessus de 0 */
    const pattern = [12, 6, 14, 5, 11, 7, 13, 6, 10, 8, 5, 9]; // objectifs relatifs (somme 102)
    const total2025 = liste2025.length;
    const cibles = pattern.map((p) => Math.max(5, Math.round((total2025 * p) / 102)));
    let garde = 0;
    while (garde++ < 600) {
      const surplus = [], deficit = [];
      for (let m = 0; m < 12; m++) {
        if (parMois[m] > cibles[m]) surplus.push(m);
        if (parMois[m] < cibles[m]) deficit.push(m);
      }
      if (!surplus.length || !deficit.length) break;
      const from = surplus[int(0, surplus.length - 1)];
      const to = deficit[int(0, deficit.length - 1)];
      const candidats = liste2025.filter((st) => Number(st.dateDebut.slice(5, 7)) - 1 === from);
      if (!candidats.length) break;
      const st = candidats[int(0, candidats.length - 1)];
      st.dateDebut = '2025-' + pad(to + 1) + '-' + pad(int(1, 28));
      if (st.dateFin <= st.dateDebut) st.dateFin = iso(addWeeks(new Date(st.dateDebut + 'T12:00:00'), int(4, 16)));
      parMois[from]--; parMois[to]++;
    }
    stagiaires.forEach((s) => s.stages.sort((a, b) => a.dateDebut.localeCompare(b.dateDebut)));
    /* Statuts forcés sur un échantillon : le donut ne doit jamais afficher 100 % d'un statut */
    const ordre = shuffle(stagiaires.map((s) => s.id));
    const mapId = Object.fromEntries(stagiaires.map((s) => [s.id, s]));
    ordre.forEach((id, i) => {
      const s = mapId[id];
      if (i < 60) s.statutForce = 'En stage';
      else if (i < 105) s.statutForce = 'En recherche';
    });
  })();

  /* ---------- Échantillon d'import : les 20 jeunes au format JSON/CSV ---------- */
  function echantillonImport() {
    const domainesCycle = DOMAINES.map((d) => d.id);
    return JEUNES_FICHIER.map((j, i) => {
      const d = domaineById(domainesCycle[i % domainesCycle.length]);
      const ent = entreprises.find((e) => e.domaine === d.id && !e._pris) || entreprises.find((e) => e.domaine === d.id);
      if (ent) ent._pris = true;
      const debut = new Date(2025, int(0, 10), int(1, 27));
      return {
        nom: j.nom, prenom: j.prenom, age: int(16, 25), referent: pick(REFERENTS),
        statut: pick(STATUTS), email: j.email, tel: j.tel, adresse: j.adresse,
        stages: [{
          domaine: d.nom, poste: pick(d.postes), dateDebut: iso(debut), dateFin: iso(addWeeks(debut, int(4, 12))),
          evaluation: pick(EVALUATIONS),
          entreprise: ent.nom, adresseEntreprise: ent.adresse, ville: ent.ville, cp: ent.cp,
          maitreNom: ent.maitre.nom, maitreFonction: ent.maitre.fonction, maitreTel: ent.maitre.tel, maitreEmail: ent.maitre.email,
        }],
      };
    });
  }
  const sampleImport = echantillonImport();

  return {
    DOMAINES, VILLES, REFERENTS, STATUTS, EVALUATIONS,
    domaineById, slug,
    stagiaires, entreprises, sampleImport,
    TOTAL_STAGIAIRES: stagiaires.length, // 257
  };
})();
