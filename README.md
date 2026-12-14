# CRM E2C — Suivi des stages & réseau d'entreprises partenaires

Application web monopage (aucun build nécessaire) destinée aux formateurs et chargés de
relations entreprises d'une École de la Deuxième Chance.

## Lancer l'application

Ouvrir simplement `index.html` dans un navigateur (connexion Internet requise pour les
bibliothèques CDN : Tailwind CSS, Chart.js, Leaflet/OpenStreetMap, Lucide Icons).

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html` | Structure des 4 vues (dashboard, explorateur, carte, gestion) |
| `css/style.css` | Styles complémentaires (cartes, badges, marqueurs carte…) |
| `js/data.js` | Génération déterministe des données : **257 stagiaires** (dont les 20 jeunes du fichier Excel), leurs stages (1 à 3) et les entreprises partenaires avec coordonnées GPS France |
| `js/app.js` | Logique : KPIs, graphiques Chart.js avec drill-down, recherche/filtres, drawer détail, carte Leaflet avec clusters, formulaire d'ajout, import CSV/JSON, export CSV |
| `exemple-import-20-stagiaires.json` / `.csv` | Fichier d'exemple des 20 stagiaires (à importer via la vue « Gestion & import ») |

## Vues

1. **Tableau de bord** — KPIs (stagiaires, stages, entreprises, taux satisfaction/embauche),
   graphique en barres des stages par domaine (cliquer = drill-down vers l'explorateur filtré),
   donut des statuts, courbe des placements mensuels 2025.
2. **Stagiaires & domaines** — recherche instantanée + filtres combinables, fiches cliquables :
   drawer avec historique des stages, fiche maître de stage (copier l'email, appeler) et mini-carte.
3. **Carte des entreprises** — Leaflet + clusters, marqueurs colorés par domaine, filtre par
   domaine, infobulle avec coordonnées du maître de stage et stagiaires accueillis.
4. **Gestion & import** — ajout manuel stagiaire + stage, import CSV/JSON (ex. les 20 jeunes),
   export CSV des données filtrées.

## Format d'import

- **JSON** : tableau de stagiaires, chacun avec un sous-tableau `stages` (voir l'exemple).
- **CSV** (séparateur `;`, guillemets autour des champs) : une ligne par stage, en-têtes
  `nom, prenom, age, referent, statut, email, tel, adresse, domaine, poste, dateDebut, dateFin,
  evaluation, entreprise, adresseEntreprise, ville, cp, maitreNom, maitreFonction, maitreTel, maitreEmail`.

Les en-têtes sont tolérants (accents, variantes « Téléphone fictif », « Adresse postale fictive »…),
et le domaine peut être saisi librement (« BTP », « Santé & Social »…).
