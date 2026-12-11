# Menuiserie Delisle : démo du dossier d'ouverture

Prototype indépendant créé par TDIA. Aucune connexion aux systèmes de Menuiserie Delisle inc. Toutes les données (clients, projets, prix) sont fictives.

Principe : « la soumission qui ne se ressaisit pas ». Un seul dossier d'ouverture suit le projet de la demande à l'après-vente : la demande arrive avec son croquis et ses photos, le relevé alimente le dessin et le prix, le client approuve une version précise et paie son dépôt au même endroit, le dossier suit la fabrication maison ou la commande Lepage, la livraison et la pose, puis l'après-vente retrouve tout seul le produit, sa garantie et son entretien.

## Lancer la démo

Site statique : HTML, CSS et JavaScript simples, sans compilation ni dépendance.

```bash
python -m http.server 8000
```

Puis ouvrir http://localhost:8000. Rien n'est envoyé nulle part : tout est gardé dans le navigateur (localStorage). Le lien « Réinitialiser la démo », dans le menu, remet les six dossiers fictifs à leur état de départ.

## Déployer sur Vercel

Importer le dépôt, preset **Other**, aucune commande de build, dossier de sortie : la racine. `vercel.json` ajoute `noindex` pour que la démo ne soit pas indexée.

## Les écrans

| Espace | Écran | Adresse |
|---|---|---|
| Bureau | Accueil (à faire maintenant, charge de l'atelier) | `#/accueil` |
| Bureau | Demandes entrantes, traitement automatique, texto | `#/demandes` |
| Bureau | Dossiers d'ouverture | `#/dossiers` |
| Bureau | Fiche dossier : Demande, Relevé, Estimation, Dessins, Production, Livraison et pose, Après-vente | `#/dossier/OUV-2026-118/estimation` |
| Bureau | Base de prix datée | `#/prix` |
| Mesureur (téléphone) | Relevé de mesures | `#/releve/OUV-2026-118` |
| Production | Tableau de production | `#/production` |
| Production | Atelier | `#/atelier` |
| Production | Livraison et pose | `#/pose` |
| Après-vente | Service et garanties | `#/apres-vente` |
| Après-vente | Entretien | `#/entretien` |
| Client | Espace client (suivi, rendu, approbation, dépôt, change order, service) | `#/client/OUV-2026-097` |
| Document | Soumission imprimable en PDF | `#/soumission/OUV-2026-118` |

## Les six dossiers fictifs

| Dossier | Ce qu'il montre |
|---|---|
| OUV-2026-118 | Dossier complet en cours : courriel avec croquis et photos, dossier créé seul, texto, relevé, estimation. On peut le mener jusqu'à la clôture. |
| OUV-2026-097 | Patrimonial : rendu dans la photo de façade, dessin annoté, version 2 approuvée et verrouillée, dépôt payé. |
| OUV-2026-104 | Lepage Millwork : même parcours, bon de commande fournisseur, suivi commun. |
| OUV-2026-089 | Change order CO-1 après approbation : prix et délai ajustés, ordre de production mis à jour. |
| OUV-2026-071 | En pose : livraison faite, inspection des 24 h horodatée, pose demain. |
| OUV-2026-052 | Clos : estimé contre réel, garanties Delisle et Abritek, demande de service, rappels d'entretien. |

Deux autres demandes fictives arrivent avec le bouton « Recevoir la prochaine demande ».

## Où trouver quoi

| Fichier | Rôle |
|---|---|
| `index.html` | Charge les styles et les scripts, dans l'ordre |
| `css/app.css` | Tout le style ; couleurs de la marque en haut du fichier |
| `js/outils.js` | Dates, argent, mesures au 1/16 po (gardées en seizièmes, nombres entiers) |
| `js/regles.js` | Règles du métier : statuts, estimation, analyse des demandes, versions, débitage, garanties, entretien, estimé contre réel. Réglages en haut. |
| `js/donnees-demo.js` | Base de prix et dossiers fictifs |
| `js/stockage.js` | Lecture et écriture dans le navigateur |
| `js/actions.js` | Actions qui font avancer un dossier, avec leurs vérifications |
| `js/composants.js` | Morceaux d'interface communs (statut, en-tête, fenêtre modale) |
| `js/rendu.js` | Rendu de l'ouverture posé en perspective dans la photo du client |
| `js/visionneuse.js` | Visionneuse et annotation des dessins d'atelier (aucun outil de dessin) |
| `js/app.js` | Lit l'adresse et affiche la bonne vue dans la coque |
| `js/vues/*.js` | Un fichier par écran ; la fiche dossier est en trois fichiers (`dossier-avant`, `dossier-milieu`, `dossier-apres`) |
| `dessins/*.svg` | Dessins d'atelier fictifs, comme exportés de l'outil de dessin de l'équipe |
| `img/logo-delisle.svg` | Logo officiel, tel quel |
| `img/demo/` | Croquis fictif et photos de façade |
| `outils/generer-pieces-demo.py` | Refait le croquis, les photos réduites et les dessins fictifs |

Trajet d'une action typique : clic sur « Approuver et payer » dans l'espace client, puis `js/vues/client.js`, puis `Actions.approuverEtPayer` (`js/actions.js`), qui vérifie la version, fige l'estimation (`Regles.calculerEstimation`), verrouille la version et passe le dossier à « prêt à produire », puis `Stockage.modifierDossier` enregistre et note l'historique.

## Limites voulues de la démo

- Aucun login, aucun envoi réel : le texto, les courriels et le paiement du dépôt sont simulés.
- Le logiciel prépare la liste de débitage, les bons de travail et le bon de commande ; il ne pilote aucune machine et ne remplace pas l'outil de dessin.
- Les prix, les heures et les prix Lepage sont fictifs. Abritek apparaît comme fabricant de la porte patio d'un dossier fictif.
- Le stockage du navigateur est limité (environ 5 Mo) : les photos ajoutées sont réduites avant d'être gardées.

## Crédits

Photos de façade : Wikimedia Commons, domaine public (CC0) : « 23, rue Saint-Flavien, Quebec City », « Brick house in Quebec City », « House facade in Île d'Orléans », « Window on a Quebec City building ». Les adresses et les clients rattachés à ces photos dans la démo sont fictifs.
Polices : Geist et Geist Mono (Google Fonts).
