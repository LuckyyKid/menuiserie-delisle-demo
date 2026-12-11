// Données fictives de la démo. Aucun client, aucun projet et aucun prix ne sont réels.
// creerDonneesDemo() est appelée par stockage.js au premier lancement et à la réinitialisation.
// Les dates sont calculées à partir d'aujourd'hui pour que la démo reste à jour.

window.creerDonneesDemo = function () {
  const O = window.Outils;
  const R = window.Regles;
  const jour = O.decalerJours;
  const po = function (texte) { return O.lireSeiziemes(texte); };

  // ---------- Base de prix (fictive, datée) ----------
  const base = {
    dateMaj: jour(-221, 8),
    tauxAtelier: 78,
    tauxPose: 74,
    facteurPatrimonial: 1.25,
    couteauxReplique: 420,
    prixFileur: 38,
    livraison: { "Québec": 180, "Montréal": 560, "Charlevoix": 390 },
    essences: {
      pin: { nom: "Pin blanc", prixPP: 6.4, couleur: "#d9b47f" },
      cedre: { nom: "Cèdre jaune", prixPP: 9.8, couleur: "#c99358" },
      acajou: { nom: "Acajou", prixPP: 18.5, couleur: "#7b3626" },
    },
    vitrages: {
      thermos: { nom: "Thermos double low-E argon", prixPi2: 34 },
      triple: { nom: "Thermos triple low-E", prixPi2: 52 },
      etire: { nom: "Thermos verre étiré (aspect ancien)", prixPi2: 78 },
      trempe: { nom: "Thermos trempé", prixPi2: 46 },
    },
    quincailleries: {
      cremoneNoire: { nom: "Crémone et paumelles, fini noir", prix: 148 },
      cremoneLaiton: { nom: "Crémone et paumelles, laiton", prix: 265 },
      spirale: { nom: "Balances à spirale, loquet laiton vieilli", prix: 122 },
      porteNoir: { nom: "Paumelles à roulement, serrure multipoint, fini noir", prix: 560 },
      porteLaiton: { nom: "Paumelles à roulement, serrure multipoint, laiton poli", prix: 790 },
    },
    heuresFabrication: {},
    heuresPose: {},
    lepage: {
      prixBase: { cremone: 690, guillotine: 820, pliante: 1150, architecturale: 1480, "porte-entree": 2350, jumelle: 3900, balcon: 1900, patio: 2600 },
      prixPi2: 41,
      partFournisseur: 0.78,
    },
    historique: [],
  };
  Object.keys(R.TYPES).forEach(function (type) {
    base.heuresFabrication[type] = R.TYPES[type].heuresFab;
    base.heuresPose[type] = R.TYPES[type].heuresPose;
  });

  // Copie figée de l'estimation au moment de l'approbation.
  function figer(dossier) {
    dossier.estimationApprouvee = R.calculerEstimation(dossier, base);
    return dossier;
  }

  function versionApprouvee(no, fichier, publieLe, approuveLe, recap) {
    return {
      no: no, fichier: fichier, publieLe: publieLe, par: "Marc Tremblay", statut: "verrouillée", annotations: [],
      approbation: { le: approuveLe, par: "le client, dans son espace", recap: recap },
    };
  }

  // ---------- Dossier 1 : complet en cours (demande, dossier auto, texto, relevé, estimation) ----------
  const courriel118 = {
    id: "C-1",
    boite: "soumission@",
    de: "Geneviève Lacasse <g.lacasse@exemple.ca>",
    recuLe: jour(-2, 7, 42),
    objet: "Soumission fenêtres maison ancestrale, Île d'Orléans",
    corps: "Bonjour,\n\nNous aimerions remplacer 4 fenêtres à battants sur la façade de notre maison de 1846, au 1417, chemin Royal, Île d'Orléans. Elles s'ouvrent vers l'intérieur, environ 35 1/2 x 60 chacune. On voudrait du pin et garder les petits carreaux comme l'original. Le cadre est pourri en bas à gauche.\n\nCroquis et photos en pièce jointe. Idéalement avant l'hiver prochain.\n\nVous pouvez me joindre au 418 555-0142.\n\nMerci !\nGeneviève Lacasse",
    pieces: [
      { id: "P-1", nom: "croquis-fenetres.jpg", type: "croquis", src: "img/demo/croquis-ouv-118.jpg" },
      { id: "P-2", nom: "facade-maison.jpg", type: "photo", src: "img/demo/facade-pierre-ouv-118.jpg" },
      { id: "P-3", nom: "fenetre-gauche.jpg", type: "photo", src: "img/demo/detail-fenetre-ouv-118.jpg" },
    ],
    traite: { le: jour(-2, 7, 43), dossierId: "OUV-2026-118" },
  };

  const d118 = {
    id: "OUV-2026-118",
    creeLe: jour(-2, 7, 43),
    statut: "releve-fait",
    filiere: "maison",
    batiment: "patrimonial",
    repliqueIdentique: true,
    echeance: "avant l'hiver prochain",
    client: { nom: "Geneviève Lacasse", telephone: "418 555-0142", courriel: "g.lacasse@exemple.ca", adresse: "1417, chemin Royal", ville: "Saint-Jean-de-l'Île-d'Orléans", territoire: "Québec" },
    ouvertures: [
      { id: "o1", type: "cremone", unites: 4, largeurApprox: po("35 1/2"), hauteurApprox: po("60"), essence: "pin", vitrage: "etire", quincaillerie: "cremoneNoire", cadre: "4½ po", sens: "Ouvrant vers l'intérieur, deux vantaux", carrelage: "2 x 3 par vantail", finition: "peint-blanc", fabricant: "Delisle" },
    ],
    demande: { courrielId: "C-1", source: "soumission@", recuLe: courriel118.recuLe, pieces: courriel118.pieces, analyse: null, sms: null },
    releve: {
      faitLe: jour(-1, 10, 35),
      par: "Marc Tremblay",
      mesures: [
        {
          ouvertureId: "o1", largeur: po("35 7/16"), hauteur: po("59 13/16"), profondeurMur: po("18"),
          equerre: "Hors équerre de 3/16 po sur la diagonale (unité 2)", cadrage: "à corriger",
          notesPatrimoniales: "Petits bois de 7/8 po, profil à doucine. Verre ancien ondulé sur 5 carreaux sur 6. Appui pourri sur les unités 1 et 2, côté ouest.",
          photos: ["img/demo/detail-fenetre-ouv-118.jpg"],
        },
      ],
    },
    dessins: [],
    changeOrders: [],
    rendu: { photo: "img/demo/facade-pierre-ouv-118.jpg", coins: [[67.6, 9.4], [92.9, 9.6], [92.6, 49.5], [67.8, 49.2]], finition: "peint-blanc" },
    historique: [
      { le: jour(-2, 7, 43), quoi: "Dossier créé automatiquement depuis soumission@ (croquis et 2 photos rattachés)." },
      { le: jour(-2, 7, 43), quoi: "Texto de résumé envoyé au propriétaire." },
      { le: jour(-2, 11, 20), quoi: "Relevé à domicile planifié." },
      { le: jour(-1, 10, 35), quoi: "Relevé de mesures consigné par Marc Tremblay." },
    ],
  };
  d118.demande.analyse = R.analyserDemande(courriel118);
  d118.demande.sms = { texte: R.texteSms(d118), envoyeLe: jour(-2, 7, 43), a: "Pascal Jalbert, propriétaire" };

  // ---------- Dossier 2 : patrimonial approuvé (rendu, annotations, dépôt, version verrouillée) ----------
  const d097 = {
    id: "OUV-2026-097",
    creeLe: jour(-41, 14),
    statut: "pret-a-produire",
    filiere: "maison",
    batiment: "patrimonial",
    repliqueIdentique: true,
    echeance: "printemps",
    client: { nom: "Hélène Bourget", telephone: "418 555-0177", courriel: "h.bourget@exemple.ca", adresse: "28, rue Sainte-Famille", ville: "Québec (Vieux-Québec)", territoire: "Québec" },
    ouvertures: [
      { id: "o1", type: "guillotine", unites: 2, largeurApprox: po("34 1/2"), hauteurApprox: po("64"), essence: "cedre", vitrage: "etire", quincaillerie: "spirale", cadre: "4½ po", sens: "Châssis du bas montant, châssis du haut fixe", carrelage: "6 sur 6", finition: "peint-blanc", fabricant: "Delisle" },
    ],
    demande: { source: "formulaire", recuLe: jour(-41, 14), pieces: [{ id: "P-4", nom: "facade.jpg", type: "photo", src: "img/demo/facade-brique-ouv-097.jpg" }], analyse: null, sms: { texte: "Delisle : nouvelle demande OUV-2026-097, Hélène Bourget (Québec (Vieux-Québec)). 2 x guillotine, patrimonial. Reçu : 1 photo. Rappeler au 418 555-0177.", envoyeLe: jour(-41, 14, 1), a: "Pascal Jalbert, propriétaire" } },
    releve: {
      faitLe: jour(-34, 9, 15),
      par: "Marc Tremblay",
      mesures: [
        { ouvertureId: "o1", largeur: po("34 7/16"), hauteur: po("63 7/8"), profondeurMur: po("16 1/2"), equerre: "D'équerre", cadrage: "à corriger", notesPatrimoniales: "Maison dans l'arrondissement historique : réplique identique exigée. Petits bois de 7/8 po. Appui en pente de 14 degrés à reproduire.", photos: [] },
      ],
    },
    dessins: [
      {
        no: 1, fichier: "dessins/ouv-2026-097-v1.svg", publieLe: jour(-27, 15), par: "Marc Tremblay", statut: "remplacée", approbation: null,
        annotations: [
          { id: "A-1", x: 30, y: 38, texte: "Les petits bois d'origine font 7/8 po, pas 1 1/8 po.", auteur: "Hélène Bourget (cliente)", le: jour(-25, 20, 12) },
          { id: "A-2", x: 78, y: 18, texte: "Le comité du patrimoine demande du cèdre jaune plutôt que du pin.", auteur: "Sylvie Gagnon (bureau)", le: jour(-24, 10, 4) },
        ],
      },
      versionApprouvee(2, "dessins/ouv-2026-097-v2.svg", jour(-15, 11), jour(-12, 19, 48), {
        cotes: "34 7/16 po x 63 7/8 po (relevé)", essence: "Cèdre jaune", quincaillerie: "Balances à spirale, loquet laiton vieilli", sens: "Châssis du bas montant, châssis du haut fixe",
      }),
    ],
    depot: null,
    changeOrders: [],
    rendu: { photo: "img/demo/facade-brique-ouv-097.jpg", coins: [[53.2, 12.6], [87.6, 12.6], [87.6, 61.7], [53.2, 61.7]], finition: "peint-blanc", approuveLe: jour(-12, 19, 46) },
    historique: [
      { le: jour(-41, 14), quoi: "Dossier créé automatiquement depuis le formulaire du site." },
      { le: jour(-34, 9, 15), quoi: "Relevé de mesures consigné par Marc Tremblay." },
      { le: jour(-27, 15), quoi: "Dessin d'atelier version 1 publié." },
      { le: jour(-25, 20, 12), quoi: "Annotation de la cliente sur la version 1." },
      { le: jour(-15, 11), quoi: "Version 2 publiée, la version 1 est remplacée." },
      { le: jour(-12, 19, 46), quoi: "Rendu sur la photo de façade approuvé par la cliente." },
      { le: jour(-12, 19, 48), quoi: "Version 2 approuvée par la cliente et verrouillée." },
      { le: jour(-12, 19, 51), quoi: "Dépôt payé en ligne. Dossier prêt à produire." },
    ],
  };
  figer(d097);
  d097.depot = { montant: d097.estimationApprouvee.depot, payeLe: jour(-12, 19, 51), moyen: "Carte se terminant par 4242 (paiement simulé)" };

  // ---------- Dossier 3 : produit Lepage Millwork, en commande ----------
  const d104 = {
    id: "OUV-2026-104",
    creeLe: jour(-48, 10),
    statut: "en-commande",
    filiere: "lepage",
    batiment: "neuf",
    repliqueIdentique: false,
    echeance: "janvier",
    client: { nom: "Karim Benali", telephone: "514 555-0163", courriel: "k.benali@exemple.ca", adresse: "1188, avenue Fictive", ville: "Montréal (Outremont)", territoire: "Montréal" },
    ouvertures: [
      { id: "o1", type: "cremone", unites: 6, largeurApprox: po("32"), hauteurApprox: po("60"), essence: "pin", vitrage: "thermos", quincaillerie: "cremoneNoire", cadre: "4½ po", sens: "Ouvrant vers l'extérieur, paumelles à gauche et à droite", carrelage: "2 x 3 par vantail", finition: "peint-noir", fabricant: "Lepage Millwork" },
    ],
    demande: { source: "info@", recuLe: jour(-48, 10), pieces: [{ id: "P-5", nom: "facade-plex.jpg", type: "photo", src: "img/demo/facade-brique-jaune-ouv-104.jpg" }], analyse: null, sms: { texte: "Delisle : nouvelle demande OUV-2026-104, Karim Benali (Montréal (Outremont)). 6 x crémone, pin. Reçu : 1 photo. Rappeler au 514 555-0163.", envoyeLe: jour(-48, 10, 1), a: "Pascal Jalbert, propriétaire" } },
    releve: {
      faitLe: jour(-40, 13),
      par: "Marc Tremblay",
      mesures: [{ ouvertureId: "o1", largeur: po("31 3/4"), hauteur: po("59 1/2"), profondeurMur: po("12"), equerre: "D'équerre", cadrage: "bon", notesPatrimoniales: "", photos: [] }],
    },
    dessins: [
      versionApprouvee(1, "dessins/ouv-2026-104-v1.svg", jour(-33, 16), jour(-30, 12, 5), {
        cotes: "31 3/4 po x 59 1/2 po (relevé)", essence: "Pin, intérieur prêt à peindre", quincaillerie: "Crémone et paumelles, fini noir", sens: "Ouvrant vers l'extérieur",
      }),
    ],
    changeOrders: [],
    historique: [
      { le: jour(-48, 10), quoi: "Dossier créé automatiquement depuis info@." },
      { le: jour(-40, 13), quoi: "Relevé de mesures consigné." },
      { le: jour(-33, 16), quoi: "Dessin d'atelier version 1 publié." },
      { le: jour(-30, 12, 5), quoi: "Version 1 approuvée et verrouillée. Dépôt payé." },
      { le: jour(-29, 9), quoi: "Bon de commande BC-2026-061 envoyé à Lepage Millwork." },
      { le: jour(-27, 14), quoi: "Confirmation reçue de Lepage Millwork." },
    ],
  };
  figer(d104);
  d104.depot = { montant: d104.estimationApprouvee.depot, payeLe: jour(-30, 12, 9), moyen: "Virement Interac (paiement simulé)" };
  d104.production = {
    filiere: "lepage", no: "BC-2026-061", creeLe: jour(-29, 9), versionDessin: 1,
    bonCommande: { fournisseur: "Lepage Millwork", lignes: R.bonDeCommandeLepage(d104, base), envoyeLe: jour(-29, 9), confirmationLe: jour(-27, 14), noConfirmation: "LPM-88412 (fictif)", livraisonPrevue: jour(6, 8), recuLe: null },
  };

  // ---------- Dossier 4 : change order après approbation, en fabrication ----------
  const d089 = {
    id: "OUV-2026-089",
    creeLe: jour(-63, 9),
    statut: "en-fabrication",
    filiere: "maison",
    batiment: "neuf",
    repliqueIdentique: false,
    echeance: "février",
    client: { nom: "Louis-Philippe Ménard", telephone: "418 555-0119", courriel: "lp.menard@exemple.ca", adresse: "77, rue Fictive", ville: "Baie-Saint-Paul", territoire: "Charlevoix" },
    ouvertures: [
      { id: "o1", type: "jumelle", unites: 1, largeurApprox: po("58"), hauteurApprox: po("96"), essence: "acajou", vitrage: "trempe", quincaillerie: "porteNoir", cadre: "6 po", sens: "Ouvrant vers l'intérieur, imposte fixe", carrelage: "imposte à 3 carreaux", finition: "naturel", fabricant: "Delisle" },
    ],
    demande: { source: "formulaire", recuLe: jour(-63, 9), pieces: [], analyse: null, sms: { texte: "Delisle : nouvelle demande OUV-2026-089, Louis-Philippe Ménard (Baie-Saint-Paul). 1 x porte jumelle, acajou. Rappeler au 418 555-0119.", envoyeLe: jour(-63, 9, 1), a: "Pascal Jalbert, propriétaire" } },
    releve: {
      faitLe: jour(-58, 10),
      par: "Marc Tremblay",
      mesures: [{ ouvertureId: "o1", largeur: po("58 1/4"), hauteur: po("96 1/2"), profondeurMur: po("8 1/4"), equerre: "D'équerre", cadrage: "bon", notesPatrimoniales: "", photos: [] }],
    },
    dessins: [
      {
        no: 1, fichier: "dessins/ouv-2026-089-v1.svg", publieLe: jour(-52, 14), par: "Marc Tremblay", statut: "remplacée", annotations: [],
        approbation: { le: jour(-49, 18, 30), par: "le client, dans son espace", recap: { cotes: "58 1/4 po x 96 1/2 po (relevé)", essence: "Acajou", quincaillerie: "Paumelles à roulement, serrure multipoint, fini noir", sens: "Ouvrant vers l'intérieur" } },
      },
      versionApprouvee(2, "dessins/ouv-2026-089-v2.svg", jour(-20, 10), jour(-18, 21, 2), {
        cotes: "58 1/4 po x 96 1/2 po (relevé)", essence: "Acajou", quincaillerie: "Paumelles à roulement, serrure multipoint, laiton poli", sens: "Ouvrant vers l'intérieur",
      }),
    ],
    historique: [
      { le: jour(-63, 9), quoi: "Dossier créé automatiquement depuis le formulaire du site." },
      { le: jour(-58, 10), quoi: "Relevé de mesures consigné." },
      { le: jour(-49, 18, 30), quoi: "Version 1 approuvée et verrouillée. Dépôt payé." },
      { le: jour(-47, 8), quoi: "Ordre de production OP-2026-044 créé sur la version 1." },
      { le: jour(-21, 16), quoi: "Le client demande des poignées laiton et une imposte à 4 carreaux : change order CO-1 ouvert." },
      { le: jour(-20, 10), quoi: "Version 2 publiée avec le change order, la version 1 est remplacée." },
      { le: jour(-18, 21, 2), quoi: "Change order CO-1 approuvé par le client : +534 $, +6 jours. Version 2 verrouillée." },
      { le: jour(-18, 21, 3), quoi: "Ordre de production mis à jour sur la version 2." },
    ],
  };
  figer(d089);
  d089.depot = { montant: d089.estimationApprouvee.depot, payeLe: jour(-49, 18, 34), moyen: "Carte se terminant par 1881 (paiement simulé)" };
  d089.changeOrders = [
    {
      no: "CO-1", creeLe: jour(-21, 16), description: "Poignées et paumelles en laiton poli au lieu du fini noir ; imposte à 4 carreaux au lieu de 3.",
      prixDelta: (790 - 560 + 3 * 78) * 1.14975, delaiJours: 6, versionDessin: 2, approuveLe: jour(-18, 21, 2),
    },
  ];
  // Après le change order, la quincaillerie du dossier suit la version 2.
  d089.ouvertures[0].quincaillerie = "porteLaiton";
  d089.ouvertures[0].carrelage = "imposte à 4 carreaux";
  d089.production = {
    filiere: "maison", no: "OP-2026-044", creeLe: jour(-47, 8), versionDessin: 2,
    listeDebitage: R.listeDebitage(d089),
    bonsTravail: R.bonsDeTravail(d089, d089.estimationApprouvee),
    finPrevue: jour(9, 16),
  };
  d089.production.bonsTravail[0].faitLe = jour(-40, 15); d089.production.bonsTravail[0].par = "Atelier, poste 1";
  d089.production.bonsTravail[1].faitLe = jour(-31, 15); d089.production.bonsTravail[1].par = "Atelier, poste 3";
  d089.production.bonsTravail[2].faitLe = jour(-6, 15); d089.production.bonsTravail[2].par = "Atelier, poste 2";

  // ---------- Dossier 5 : en pose (livraison faite, inspection des 24 h horodatée, pose demain) ----------
  const d071 = {
    id: "OUV-2026-071",
    creeLe: jour(-96, 13),
    statut: "pose-planifiee",
    filiere: "maison",
    batiment: "neuf",
    repliqueIdentique: false,
    echeance: "décembre",
    client: { nom: "Sophie Arsenault", telephone: "418 555-0188", courriel: "s.arsenault@exemple.ca", adresse: "2250, chemin Fictif", ville: "Québec (Sillery)", territoire: "Québec" },
    ouvertures: [
      { id: "o1", type: "guillotine", unites: 5, largeurApprox: po("30 1/2"), hauteurApprox: po("58"), essence: "pin", vitrage: "thermos", quincaillerie: "spirale", cadre: "4½ po", sens: "Châssis du bas montant", carrelage: "2 sur 2", finition: "peint-blanc", fabricant: "Delisle" },
    ],
    demande: { source: "soumission@", recuLe: jour(-96, 13), pieces: [], analyse: null, sms: { texte: "Delisle : nouvelle demande OUV-2026-071, Sophie Arsenault (Québec (Sillery)). 5 x guillotine, pin. Rappeler au 418 555-0188.", envoyeLe: jour(-96, 13, 1), a: "Pascal Jalbert, propriétaire" } },
    releve: {
      faitLe: jour(-90, 9),
      par: "Marc Tremblay",
      mesures: [{ ouvertureId: "o1", largeur: po("30 1/2"), hauteur: po("58 1/16"), profondeurMur: po("10"), equerre: "D'équerre", cadrage: "bon", notesPatrimoniales: "", photos: [] }],
    },
    dessins: [
      versionApprouvee(1, "dessins/ouv-2026-071-v1.svg", jour(-82, 14), jour(-78, 20, 10), {
        cotes: "30 1/2 po x 58 1/16 po (relevé)", essence: "Pin blanc", quincaillerie: "Balances à spirale, loquet laiton vieilli", sens: "Châssis du bas montant",
      }),
    ],
    changeOrders: [],
    historique: [
      { le: jour(-96, 13), quoi: "Dossier créé automatiquement depuis soumission@." },
      { le: jour(-78, 20, 10), quoi: "Version 1 approuvée et verrouillée. Dépôt payé." },
      { le: jour(-76, 8), quoi: "Ordre de production OP-2026-031 créé." },
      { le: jour(-9, 16), quoi: "Fabrication terminée, contrôle qualité fait." },
      { le: jour(-5, 10), quoi: "Livraison et pose planifiées." },
      { le: jour(-1, 8, 10), quoi: "Livraison faite chez la cliente." },
      { le: jour(-1, 14, 25), quoi: "Inspection des 24 h consignée par Julie Roy." },
    ],
  };
  figer(d071);
  d071.depot = { montant: d071.estimationApprouvee.depot, payeLe: jour(-78, 20, 14), moyen: "Carte se terminant par 0077 (paiement simulé)" };
  d071.production = {
    filiere: "maison", no: "OP-2026-031", creeLe: jour(-76, 8), versionDessin: 1,
    listeDebitage: R.listeDebitage(d071),
    bonsTravail: R.bonsDeTravail(d071, d071.estimationApprouvee).map(function (bon, i) { bon.faitLe = jour(-60 + i * 7, 15); bon.par = "Atelier"; return bon; }),
    terminee: jour(-9, 16),
  };
  d071.pose = {
    livraisonPrevue: jour(-1, 8), livraisonFaiteLe: jour(-1, 8, 10),
    inspection24h: { faiteLe: jour(-1, 14, 25), par: "Julie Roy", constat: "Aucun dommage au transport. Une égratignure sur l'appui de l'unité 3, retouchée sur place. Unités scellées intactes." },
    posePrevue: jour(1, 7, 30), equipe: "Équipe de pose 2", parDelisle: true, versionDessin: 1, installeeLe: null, photosPose: [],
  };

  // ---------- Dossier 6 : clos (estimé contre réel, garantie, après-vente, entretien) ----------
  const d052 = {
    id: "OUV-2026-052",
    creeLe: jour(-190, 11),
    statut: "close",
    filiere: "maison",
    batiment: "neuf",
    repliqueIdentique: false,
    echeance: "automne",
    client: { nom: "Denis Côté", telephone: "418 555-0131", courriel: "d.cote@exemple.ca", adresse: "315, rang Fictif", ville: "La Malbaie", territoire: "Charlevoix" },
    ouvertures: [
      { id: "o1", type: "cremone", unites: 3, largeurApprox: po("28"), hauteurApprox: po("48"), essence: "cedre", vitrage: "thermos", quincaillerie: "cremoneNoire", cadre: "4½ po", sens: "Ouvrant vers l'intérieur", carrelage: "2 x 3 par vantail", finition: "naturel", fabricant: "Delisle" },
      { id: "o2", type: "patio", unites: 1, largeurApprox: po("72"), hauteurApprox: po("80"), essence: "pin", vitrage: "thermos", quincaillerie: "porteNoir", cadre: "6 po", sens: "Coulissante, vantail mobile à droite", carrelage: "aucun", finition: "peint-blanc", fabricant: "Abritek" },
    ],
    demande: { source: "formulaire", recuLe: jour(-190, 11), pieces: [{ id: "P-6", nom: "fenetre-actuelle.jpg", type: "photo", src: "img/demo/fenetre-clin-ouv-2026-052.jpg" }], analyse: null, sms: { texte: "Delisle : nouvelle demande OUV-2026-052, Denis Côté (La Malbaie). 3 x crémone, cèdre. Reçu : 1 photo. Rappeler au 418 555-0131.", envoyeLe: jour(-190, 11, 1), a: "Pascal Jalbert, propriétaire" } },
    releve: {
      faitLe: jour(-180, 10),
      par: "Marc Tremblay",
      mesures: [
        { ouvertureId: "o1", largeur: po("28 1/4"), hauteur: po("47 1/2"), profondeurMur: po("9"), equerre: "D'équerre", cadrage: "bon", notesPatrimoniales: "", photos: [] },
        { ouvertureId: "o2", largeur: po("71 15/16"), hauteur: po("80 1/8"), profondeurMur: po("9"), equerre: "D'équerre", cadrage: "bon", notesPatrimoniales: "", photos: [] },
      ],
    },
    dessins: [
      versionApprouvee(1, "dessins/ouv-2026-052-v1.svg", jour(-170, 14), jour(-166, 19), {
        cotes: "28 1/4 po x 47 1/2 po (relevé), porte patio 71 15/16 po x 80 1/8 po", essence: "Cèdre jaune ; porte patio Abritek", quincaillerie: "Crémone et paumelles, fini noir", sens: "Ouvrant vers l'intérieur",
      }),
    ],
    changeOrders: [],
    historique: [
      { le: jour(-190, 11), quoi: "Dossier créé automatiquement depuis le formulaire du site." },
      { le: jour(-166, 19), quoi: "Version 1 approuvée et verrouillée. Dépôt payé." },
      { le: jour(-60, 8), quoi: "Livraison faite, inspection des 24 h consignée." },
      { le: jour(-58, 16), quoi: "Pose terminée par Delisle. Garanties en vigueur." },
      { le: jour(-20, 11), quoi: "Dossier clos : heures et matériaux réels saisis." },
      { le: jour(-6, 18, 40), quoi: "Demande de service SAV-2026-019 ouverte par le client." },
    ],
  };
  figer(d052);
  d052.depot = { montant: d052.estimationApprouvee.depot, payeLe: jour(-166, 19, 5), moyen: "Carte se terminant par 3131 (paiement simulé)" };
  d052.production = { filiere: "maison", no: "OP-2026-018", creeLe: jour(-160, 8), versionDessin: 1, listeDebitage: R.listeDebitage(d052), bonsTravail: R.bonsDeTravail(d052, d052.estimationApprouvee).map(function (bon) { bon.faitLe = jour(-80, 15); bon.par = "Atelier"; return bon; }), terminee: jour(-70, 16) };
  d052.pose = {
    livraisonPrevue: jour(-60, 8), livraisonFaiteLe: jour(-60, 8, 20),
    inspection24h: { faiteLe: jour(-60, 13, 5), par: "Julie Roy", constat: "Livraison conforme, aucun dommage." },
    posePrevue: jour(-58, 7, 30), equipe: "Équipe de pose 1", parDelisle: true, versionDessin: 1, installeeLe: jour(-58, 16), photosPose: ["img/demo/fenetre-clin-ouv-2026-052.jpg"],
  };
  d052.cloture = {
    le: jour(-20, 11),
    reel: {
      heuresFabrication: Math.round(d052.estimationApprouvee.heuresFabrication * 1.16 * 2) / 2,
      heuresPose: Math.round(d052.estimationApprouvee.heuresPose * 0.94 * 2) / 2,
      materiaux: Math.round(d052.estimationApprouvee.materiaux * 1.07),
    },
    note: "Le cèdre a demandé plus de ponçage que prévu ; la pose s'est faite en une journée.",
    baseCorrigeeLe: null,
  };
  d052.apresVente = [
    {
      no: "SAV-2026-019", ouverteLe: jour(-6, 18, 40), par: "Denis Côté, dans son espace client",
      ouvertureId: "o1", description: "La crémone de la fenêtre de la cuisine force à la fermeture depuis le gel.",
      photos: [], statut: "visite planifiée", visiteLe: jour(3, 13),
    },
  ];
  d052.entretien = { envoyes: {} };

  // ---------- Demandes qui arriveront pendant la démo (boîte de réception simulée) ----------
  const aRecevoir = [
    {
      id: "C-2", boite: "formulaire", de: "Martine Fortier <m.fortier@exemple.ca>",
      objet: "Formulaire du site : porte d'entrée",
      corps: "Nous voulons remplacer la porte d'entrée de notre maison centenaire (1912), 45, rue Fictive, La Malbaie. Porte en bois avec vitrail, environ 36 x 80. En acajou si possible, avec la même quincaillerie laiton. Échéance : au printemps.\nTéléphone : 418 555-0154",
      pieces: [{ id: "P-7", nom: "photo-porte.jpg", type: "photo", src: "img/demo/photo-porte-demande.jpg" }],
    },
    {
      id: "C-3", boite: "info@", de: "Olivier Nadeau <o.nadeau@exemple.ca>",
      objet: "Fenêtres pliantes pour un chalet neuf",
      corps: "Bonjour, avez-vous des fenêtres pliantes en acajou pour un chalet neuf à Baie-Saint-Paul ? 3 fenêtres d'environ 72 x 48. Le plan est en pièce jointe. Adresse du terrain : 9, chemin Fictif.\nMerci, Olivier (418 555-0126)",
      pieces: [{ id: "P-8", nom: "plan-chalet.svg", type: "plan", src: "img/demo/plan-chalet-demande.svg" }],
    },
  ];

  return {
    version: 3,
    base: base,
    dossiers: [d118, d097, d104, d089, d071, d052],
    boite: [courriel118],
    aRecevoir: aRecevoir,
    reglages: { traitementAutomatique: true, telephoneProprietaire: "418 555-0100" },
  };
};
