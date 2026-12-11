// Règles du métier : statuts, estimation, analyse des demandes, versions de dessin,
// production, garanties, entretien et boucle estimé contre réel.
// Aucune de ces fonctions ne touche à l'écran ni au stockage : elles reçoivent des données
// et rendent un résultat. Utilisé par les vues (js/vues/*.js).

window.Regles = (function () {
  const O = window.Outils;

  // ---------- Réglages ----------
  const JOURS_AVANT_PRIX_VIEILLI = 120;   // au-delà, la base de prix est signalée
  const TAUX_TPS = 0.05;
  const TAUX_TVQ = 0.09975;
  const PART_DEPOT = 0.3;                 // dépôt demandé à l'approbation
  const CAPACITE_ATELIER_HEURES = 420;    // heures de fabrication par semaine (12 artisans environ)
  const DELAI_FABRICATION_JOURS = { maison: 35, lepage: 28 };

  // Statuts nommés, dans l'ordre du parcours. « en-commande » remplace « en-fabrication » pour Lepage.
  const STATUTS = [
    { cle: "demande-recue", nom: "demande reçue" },
    { cle: "releve-fait", nom: "relevé fait" },
    { cle: "dessin-a-approuver", nom: "dessin à approuver" },
    { cle: "pret-a-produire", nom: "prêt à produire" },
    { cle: "en-fabrication", nom: "en fabrication" },
    { cle: "en-commande", nom: "en commande chez Lepage" },
    { cle: "pose-planifiee", nom: "pose planifiée" },
    { cle: "installee", nom: "installée" },
    { cle: "close", nom: "dossier clos" },
  ];

  const TYPES = {
    cremone: { nom: "Fenêtre à battants (crémone)", court: "crémone", heuresFab: 9, heuresPose: 3, partVitree: 0.72, facteurBois: 1.9, lepageCode: "LPM-BAT" },
    guillotine: { nom: "Guillotine", court: "guillotine", heuresFab: 12, heuresPose: 3.5, partVitree: 0.7, facteurBois: 2.1, lepageCode: "LPM-GUI" },
    pliante: { nom: "Fenêtre pliante", court: "pliante", heuresFab: 16, heuresPose: 4.5, partVitree: 0.7, facteurBois: 2.4, lepageCode: "LPM-PLI" },
    architecturale: { nom: "Fenêtre architecturale", court: "architecturale", heuresFab: 22, heuresPose: 5, partVitree: 0.75, facteurBois: 2.6, lepageCode: "LPM-ARC" },
    "porte-entree": { nom: "Porte d'entrée", court: "porte d'entrée", heuresFab: 26, heuresPose: 7, partVitree: 0.3, facteurBois: 3.4, lepageCode: "LPM-PEN" },
    jumelle: { nom: "Porte jumelle", court: "porte jumelle", heuresFab: 34, heuresPose: 9, partVitree: 0.35, facteurBois: 3.8, lepageCode: "LPM-JUM" },
    balcon: { nom: "Porte de balcon", court: "porte de balcon", heuresFab: 20, heuresPose: 6, partVitree: 0.55, facteurBois: 3, lepageCode: "LPM-BAL" },
    patio: { nom: "Porte patio", court: "porte patio", heuresFab: 24, heuresPose: 7, partVitree: 0.8, facteurBois: 3, lepageCode: "LPM-PAT" },
  };

  const FACTEUR_CADRE = { "4½ po": 1, "6 po": 1.3 };
  const TERRITOIRES = ["Québec", "Montréal", "Charlevoix"];

  // Villes reconnues dans les demandes, et leur territoire de pose.
  const VILLES = [
    ["île d'orléans", "Saint-Jean-de-l'Île-d'Orléans", "Québec"],
    ["sillery", "Québec (Sillery)", "Québec"],
    ["limoilou", "Québec (Limoilou)", "Québec"],
    ["lévis", "Lévis", "Québec"],
    ["levis", "Lévis", "Québec"],
    ["québec", "Québec", "Québec"],
    ["quebec", "Québec", "Québec"],
    ["montréal", "Montréal", "Montréal"],
    ["montreal", "Montréal", "Montréal"],
    ["outremont", "Montréal (Outremont)", "Montréal"],
    ["baie-saint-paul", "Baie-Saint-Paul", "Charlevoix"],
    ["la malbaie", "La Malbaie", "Charlevoix"],
    ["charlevoix", "Charlevoix", "Charlevoix"],
  ];

  function nomStatut(cle) {
    const statut = STATUTS.find(function (s) { return s.cle === cle; });
    return statut ? statut.nom : cle;
  }

  function rangStatut(cle) {
    return STATUTS.findIndex(function (s) { return s.cle === cle; });
  }

  // ---------- Base de prix ----------

  function ageBasePrix(base) {
    return O.joursEntre(base.dateMaj, O.maintenant());
  }

  function prixVieilli(base) {
    return ageBasePrix(base) > JOURS_AVANT_PRIX_VIEILLI;
  }

  // ---------- Mesures d'une ouverture ----------

  // Rend les dimensions à utiliser : celles du relevé si elles existent, sinon les approximatives.
  function dimensions(dossier, ouverture) {
    const mesure = dossier.releve && dossier.releve.mesures
      ? dossier.releve.mesures.find(function (m) { return m.ouvertureId === ouverture.id; })
      : null;
    if (mesure && mesure.largeur && mesure.hauteur) {
      return { largeur: mesure.largeur, hauteur: mesure.hauteur, source: "relevé", mesure: mesure };
    }
    return { largeur: ouverture.largeurApprox, hauteur: ouverture.hauteurApprox, source: "approximatives", mesure: null };
  }

  // ---------- Estimation ----------

  function calculerEstimation(dossier, base) {
    const lignes = [];
    let heuresFabrication = 0;
    let heuresPose = 0;
    let materiaux = 0;
    let toutesReleve = true;
    const patrimonial = dossier.batiment === "patrimonial";

    dossier.ouvertures.forEach(function (ouverture) {
      const type = TYPES[ouverture.type];
      const dims = dimensions(dossier, ouverture);
      if (dims.source !== "relevé") toutesReleve = false;

      const largeurPo = O.enPouces(dims.largeur);
      const hauteurPo = O.enPouces(dims.hauteur);
      const surfacePi2 = (largeurPo * hauteurPo) / 144;
      const perimetrePi = (2 * (largeurPo + hauteurPo)) / 12;
      const unites = ouverture.unites;
      const titre = `${unites} x ${type.court}, ${O.pouces(dims.largeur)} x ${O.pouces(dims.hauteur)}`;

      // Produit revendu (Lepage Millwork ou autre fabricant) : prix du fournisseur, quincaillerie comprise.
      const revendu = dossier.filiere === "lepage" || ouverture.fabricant !== "Delisle";
      if (revendu) {
        const prixUnitaire = base.lepage.prixBase[ouverture.type] + surfacePi2 * base.lepage.prixPi2;
        const montant = prixUnitaire * unites;
        lignes.push({ groupe: titre, libelle: `Produit ${ouverture.fabricant}, quincaillerie comprise`, detail: `${unites} x ${O.argent(prixUnitaire)}`, montant: montant });
        materiaux += montant;
      } else {
        const essence = base.essences[ouverture.essence];
        const piedsPlanche = perimetrePi * FACTEUR_CADRE[ouverture.cadre] * type.facteurBois;
        const bois = piedsPlanche * essence.prixPP * unites;
        lignes.push({ groupe: titre, libelle: `Bois : ${essence.nom}`, detail: `${piedsPlanche.toFixed(1)} pi-pl x ${unites} x ${O.argentPrecis(essence.prixPP)}`, montant: bois });

        const vitrage = base.vitrages[ouverture.vitrage];
        const surfaceVitree = surfacePi2 * type.partVitree;
        const verre = surfaceVitree * vitrage.prixPi2 * unites;
        lignes.push({ groupe: titre, libelle: `Vitrage : ${vitrage.nom}`, detail: `${surfaceVitree.toFixed(1)} pi² x ${unites} x ${O.argentPrecis(vitrage.prixPi2)}`, montant: verre });

        const quincaillerie = base.quincailleries[ouverture.quincaillerie];
        const quinc = quincaillerie.prix * unites;
        lignes.push({ groupe: titre, libelle: `Quincaillerie : ${quincaillerie.nom}`, detail: `${unites} x ${O.argent(quincaillerie.prix)}`, montant: quinc });

        const heuresParUnite = base.heuresFabrication[ouverture.type] * (patrimonial ? base.facteurPatrimonial : 1);
        const heures = heuresParUnite * unites;
        lignes.push({ groupe: titre, libelle: "Fabrication en atelier", detail: `${heures.toFixed(1)} h x ${O.argent(base.tauxAtelier)}`, montant: heures * base.tauxAtelier });

        heuresFabrication += heures;
        materiaux += bois + verre + quinc;
      }

      const heuresPoseOuverture = base.heuresPose[ouverture.type] * unites;
      lignes.push({ groupe: titre, libelle: "Pose", detail: `${heuresPoseOuverture.toFixed(1)} h x ${O.argent(base.tauxPose)}`, montant: heuresPoseOuverture * base.tauxPose });
      heuresPose += heuresPoseOuverture;
    });

    // Lignes communes au dossier
    const communes = "Pour tout le dossier";
    if (patrimonial && dossier.repliqueIdentique && dossier.filiere !== "lepage") {
      lignes.push({ groupe: communes, libelle: "Couteaux de profil pour réplique identique", detail: "1 profil d'origine", montant: base.couteauxReplique });
    }
    const fileurs = compterFileurs(dossier);
    if (fileurs > 0) {
      lignes.push({ groupe: communes, libelle: "Fileurs de compensation (cadrage à corriger)", detail: `${fileurs} x ${O.argent(base.prixFileur)}`, montant: fileurs * base.prixFileur });
    }
    lignes.push({ groupe: communes, libelle: `Livraison, territoire ${dossier.client.territoire}`, detail: "", montant: base.livraison[dossier.client.territoire] });

    let sousTotal = 0;
    lignes.forEach(function (ligne) { sousTotal += ligne.montant; });
    const tps = sousTotal * TAUX_TPS;
    const tvq = sousTotal * TAUX_TVQ;
    const total = sousTotal + tps + tvq;

    return {
      lignes: lignes,
      sousTotal: sousTotal,
      tps: tps,
      tvq: tvq,
      total: total,
      depot: total * PART_DEPOT,
      heuresFabrication: heuresFabrication,
      heuresPose: heuresPose,
      materiaux: materiaux,
      sourceMesures: toutesReleve ? "relevé" : "approximatives",
      datePrix: base.dateMaj,
    };
  }

  function compterFileurs(dossier) {
    if (!dossier.releve || !dossier.releve.mesures) return 0;
    let total = 0;
    dossier.releve.mesures.forEach(function (mesure) {
      if (mesure.cadrage === "à corriger") {
        const ouverture = dossier.ouvertures.find(function (o) { return o.id === mesure.ouvertureId; });
        total += ouverture ? ouverture.unites : 1;
      }
    });
    return total;
  }

  // Prix courant du dossier : estimation approuvée plus les change orders approuvés.
  function prixCourant(dossier, base) {
    const depart = dossier.estimationApprouvee ? dossier.estimationApprouvee.total : calculerEstimation(dossier, base).total;
    let ajustements = 0;
    (dossier.changeOrders || []).forEach(function (co) {
      if (co.approuveLe) ajustements += co.prixDelta;
    });
    return depart + ajustements;
  }

  // Dossiers qui se ressemblent : même type d'ouverture, puis même essence ou même bâtiment.
  function dossiersSemblables(dossier, tous) {
    const types = dossier.ouvertures.map(function (o) { return o.type; });
    const essences = dossier.ouvertures.map(function (o) { return o.essence; });
    const resultats = [];
    tous.forEach(function (autre) {
      if (autre.id === dossier.id || !autre.estimationApprouvee) return;
      let points = 0;
      autre.ouvertures.forEach(function (o) {
        if (types.includes(o.type)) points += 2;
        if (essences.includes(o.essence)) points += 1;
      });
      if (autre.batiment === dossier.batiment) points += 1;
      if (points >= 2) resultats.push({ dossier: autre, points: points });
    });
    resultats.sort(function (a, b) { return b.points - a.points; });
    return resultats.slice(0, 3);
  }

  // ---------- Analyse automatique d'une demande entrante ----------

  const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12 };

  const MOTS_TYPES = [
    ["porte patio", "patio"], ["porte-patio", "patio"], ["patio", "patio"],
    ["porte de balcon", "balcon"], ["balcon", "balcon"],
    ["porte jumelle", "jumelle"], ["portes jumelles", "jumelle"], ["double porte", "jumelle"],
    ["porte d'entrée", "porte-entree"], ["porte d’entrée", "porte-entree"], ["porte avant", "porte-entree"],
    ["guillotine", "guillotine"],
    ["pliante", "pliante"],
    ["architecturale", "architecturale"], ["cintrée", "architecturale"], ["en arche", "architecturale"],
    ["crémone", "cremone"], ["à battant", "cremone"], ["battants", "cremone"], ["s'ouvrent vers l'intérieur", "cremone"],
  ];

  function analyserDemande(courriel) {
    const texte = (courriel.objet + "\n" + courriel.corps);
    const bas = texte.toLowerCase();
    const trouve = {};

    const telephone = texte.match(/\(?(\d{3})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})/);
    if (telephone) trouve.telephone = `${telephone[1]} ${telephone[2]}-${telephone[3]}`;

    const adresseCourriel = courriel.de.match(/[\w.+-]+@[\w.-]+\.\w+/);
    if (adresseCourriel) trouve.courriel = adresseCourriel[0];

    const nom = courriel.de.replace(/<.*>/, "").trim();
    if (nom && !nom.includes("@")) trouve.nom = nom;

    const adresse = texte.match(/\b\d{1,5},?\s+(rue|avenue|av\.|chemin|ch\.|boulevard|boul\.|rang|route|côte)\s+[^\n,.]+/i);
    if (adresse) trouve.adresse = adresse[0].trim();

    for (const [mot, ville, territoire] of VILLES) {
      if (bas.includes(mot)) {
        trouve.ville = ville;
        trouve.territoire = territoire;
        break;
      }
    }

    for (const [mot, type] of MOTS_TYPES) {
      if (bas.includes(mot)) {
        trouve.type = type;
        break;
      }
    }

    const quantite = bas.match(/\b(\d{1,2}|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze)\s+(fenêtres?|portes?|unités?|guillotines?|crémones?)/);
    if (quantite) {
      const mot = quantite[1];
      trouve.unites = NOMBRES[mot] || Number(mot);
    }

    const dimensions = texte.match(/(\d{2,3}(?:[ -]\d{1,2}\/\d{1,2})?)\s*(?:po|pouces|")?\s*(?:x|par)\s*(\d{2,3}(?:[ -]\d{1,2}\/\d{1,2})?)/i);
    if (dimensions) {
      trouve.largeur = O.lireSeiziemes(dimensions[1]);
      trouve.hauteur = O.lireSeiziemes(dimensions[2]);
    }

    if (/c[èe]dre/.test(bas)) trouve.essence = "cedre";
    else if (/acajou/.test(bas)) trouve.essence = "acajou";
    else if (/\bpin\b/.test(bas)) trouve.essence = "pin";

    if (/patrimon|ancestral|centenaire|classée|cité|18\d\d|19[0-3]\d/.test(bas)) trouve.batiment = "patrimonial";
    else if (/neuve|neuf|construction/.test(bas)) trouve.batiment = "neuf";

    if (/identique|réplique|comme l'original|comme les anciennes|garder les petits carreaux/.test(bas)) trouve.repliqueIdentique = true;

    const echeance = bas.match(/(avant l'hiver|avant noël|au printemps|cet été|cet automne|d'ici (?:la fin de )?\w+|en (?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre))/);
    if (echeance) trouve.echeance = echeance[1];

    const manquants = [];
    [["type", "type d'ouverture"], ["unites", "nombre d'unités"], ["largeur", "dimensions"], ["essence", "essence"], ["telephone", "téléphone"], ["adresse", "adresse"]].forEach(function (paire) {
      if (trouve[paire[0]] === undefined) manquants.push(paire[1]);
    });

    return { trouve: trouve, manquants: manquants };
  }

  // Classe une pièce jointe selon son nom.
  function classerPiece(nom) {
    const bas = nom.toLowerCase();
    if (/croquis|sketch|dessin/.test(bas)) return "croquis";
    if (/plan|\.pdf$|\.dwg$/.test(bas)) return "plan";
    return "photo";
  }

  function prochainNumero(dossiers) {
    const annee = new Date().getFullYear();
    let plusGrand = 0;
    dossiers.forEach(function (d) {
      const morceaux = d.id.split("-");
      if (Number(morceaux[1]) === annee) plusGrand = Math.max(plusGrand, Number(morceaux[2]));
    });
    return `OUV-${annee}-${String(plusGrand + 1).padStart(3, "0")}`;
  }

  // Résumé envoyé par texto au propriétaire.
  function texteSms(dossier) {
    const ouverture = dossier.ouvertures[0];
    const morceaux = [];
    if (ouverture) {
      let quoi = `${ouverture.unites} x ${TYPES[ouverture.type].court}`;
      if (ouverture.largeurApprox) quoi += ` env. ${O.pouces(ouverture.largeurApprox)} x ${O.pouces(ouverture.hauteurApprox)}`;
      morceaux.push(quoi);
      if (ouverture.essence) morceaux.push(ouverture.essence === "cedre" ? "cèdre" : ouverture.essence);
    }
    if (dossier.batiment === "patrimonial") morceaux.push("patrimonial");
    const pieces = dossier.demande.pieces;
    const croquis = pieces.filter(function (p) { return p.type === "croquis"; }).length;
    const photos = pieces.filter(function (p) { return p.type === "photo"; }).length;
    const plans = pieces.filter(function (p) { return p.type === "plan"; }).length;
    const jointes = [];
    if (croquis) jointes.push(`${croquis} croquis`);
    if (photos) jointes.push(`${photos} photo${photos > 1 ? "s" : ""}`);
    if (plans) jointes.push(`${plans} plan${plans > 1 ? "s" : ""}`);
    const ville = dossier.client.ville ? ` (${dossier.client.ville})` : "";
    let sms = `Delisle : nouvelle demande ${dossier.id}, ${dossier.client.nom}${ville}. ${morceaux.join(", ")}.`;
    if (jointes.length) sms += ` Reçu : ${jointes.join(", ")}.`;
    if (dossier.client.telephone) sms += ` Rappeler au ${dossier.client.telephone}.`;
    return sms;
  }

  // ---------- Dessins d'atelier et versions ----------

  // La version courante est la plus récente qui n'est pas remplacée. Une seule à la fois.
  function versionCourante(dossier) {
    const courantes = (dossier.dessins || []).filter(function (v) { return v.statut !== "remplacée"; });
    return courantes.length ? courantes[courantes.length - 1] : null;
  }

  function versionApprouvee(dossier) {
    const courante = versionCourante(dossier);
    if (courante && courante.approbation) return courante;
    return null;
  }

  // Une pose n'est permise que sur la version courante, approuvée et verrouillée.
  function verifierPose(dossier) {
    const courante = versionCourante(dossier);
    if (!courante || !courante.approbation) {
      return { permis: false, raison: "Aucune version approuvée : la pose attend l'approbation du client." };
    }
    if (dossier.production && dossier.production.versionDessin !== courante.no) {
      return { permis: false, raison: `L'ordre de production vise la version ${dossier.production.versionDessin}, remplacée par la version ${courante.no}.` };
    }
    return { permis: true, raison: `Pose sur la version ${courante.no}, approuvée et verrouillée.` };
  }

  // ---------- Production ----------

  const ETAPES_ATELIER = [
    { nom: "Débitage", part: 0.12 },
    { nom: "Usinage des profils", part: 0.2 },
    { nom: "Assemblage", part: 0.26 },
    { nom: "Vitrage", part: 0.1 },
    { nom: "Ponçage et finition", part: 0.2 },
    { nom: "Quincaillerie", part: 0.07 },
    { nom: "Contrôle qualité", part: 0.05 },
  ];

  // Liste de débitage : pièces de bois par ouverture, longueurs finies tirées du relevé.
  function listeDebitage(dossier) {
    const pieces = [];
    const SURLONGUEUR = 16; // 1 po de plus pour la coupe, en seizièmes
    dossier.ouvertures.forEach(function (ouverture) {
      const dims = dimensions(dossier, ouverture);
      const L = dims.largeur;
      const H = dims.hauteur;
      const n = ouverture.unites;
      const essence = ouverture.essence;
      const section = ouverture.cadre === "6 po" ? "1 1/16 x 6" : "1 1/16 x 4 1/2";
      const quoi = TYPES[ouverture.type].court;

      pieces.push({ ouverture: quoi, piece: "Montant de cadre", section: section, longueur: H + SURLONGUEUR, quantite: 2 * n, essence: essence });
      pieces.push({ ouverture: quoi, piece: "Tête de cadre", section: section, longueur: L + SURLONGUEUR, quantite: n, essence: essence });
      pieces.push({ ouverture: quoi, piece: "Appui (avec cornes)", section: "1 3/4 x " + (ouverture.cadre === "6 po" ? "7" : "5 1/2"), longueur: L + 64, quantite: n, essence: essence });

      if (ouverture.type === "guillotine") {
        pieces.push({ ouverture: quoi, piece: "Montant de châssis", section: "1 3/8 x 2", longueur: Math.round(H / 2) + 24, quantite: 4 * n, essence: essence });
        pieces.push({ ouverture: quoi, piece: "Traverse de châssis", section: "1 3/8 x 2 1/2", longueur: L - 40, quantite: 4 * n, essence: essence });
        pieces.push({ ouverture: quoi, piece: "Petit bois", section: "7/8 x 1 3/8", longueur: L - 64, quantite: 4 * n, essence: essence });
      } else if (ouverture.type === "jumelle" || ouverture.type === "porte-entree" || ouverture.type === "balcon" || ouverture.type === "patio") {
        const vantaux = ouverture.type === "jumelle" ? 2 : 1;
        pieces.push({ ouverture: quoi, piece: "Montant de porte", section: "1 3/4 x 4 1/2", longueur: H - 32 + SURLONGUEUR, quantite: 2 * vantaux * n, essence: essence });
        pieces.push({ ouverture: quoi, piece: "Traverse haute et milieu", section: "1 3/4 x 4 1/2", longueur: Math.round(L / vantaux) - 120, quantite: 2 * vantaux * n, essence: essence });
        pieces.push({ ouverture: quoi, piece: "Traverse basse", section: "1 3/4 x 8", longueur: Math.round(L / vantaux) - 120, quantite: vantaux * n, essence: essence });
        pieces.push({ ouverture: quoi, piece: "Panneau embrevé", section: "3/4 x 10", longueur: Math.round(H * 0.28), quantite: vantaux * n, essence: essence });
      } else {
        pieces.push({ ouverture: quoi, piece: "Montant de vantail", section: "1 3/8 x 2 1/4", longueur: H - 34 + SURLONGUEUR, quantite: 4 * n, essence: essence });
        pieces.push({ ouverture: quoi, piece: "Traverse de vantail", section: "1 3/8 x 2 1/4", longueur: Math.round(L / 2) - 20, quantite: 4 * n, essence: essence });
        pieces.push({ ouverture: quoi, piece: "Petit bois", section: "7/8 x 1 3/8", longueur: H - 72, quantite: 2 * n, essence: essence });
      }
    });
    return pieces;
  }

  function bonsDeTravail(dossier, estimation) {
    return ETAPES_ATELIER.map(function (etape, i) {
      return { no: i + 1, nom: etape.nom, heuresPrevues: Math.round(estimation.heuresFabrication * etape.part * 2) / 2, faitLe: null, par: "" };
    });
  }

  function bonDeCommandeLepage(dossier, base) {
    const lignes = dossier.ouvertures.map(function (ouverture) {
      const dims = dimensions(dossier, ouverture);
      const surfacePi2 = (O.enPouces(dims.largeur) * O.enPouces(dims.hauteur)) / 144;
      const prixFournisseur = (base.lepage.prixBase[ouverture.type] + surfacePi2 * base.lepage.prixPi2) * base.lepage.partFournisseur;
      return {
        code: TYPES[ouverture.type].lepageCode + "-" + (ouverture.cadre === "6 po" ? "6" : "45"),
        description: TYPES[ouverture.type].nom,
        quantite: ouverture.unites,
        largeur: dims.largeur,
        hauteur: dims.hauteur,
        essence: base.essences[ouverture.essence].nom,
        vitrage: base.vitrages[ouverture.vitrage].nom,
        quincaillerie: base.quincailleries[ouverture.quincaillerie].nom,
        sens: ouverture.sens,
        carrelage: ouverture.carrelage || "aucun",
        prixUnitaire: prixFournisseur,
      };
    });
    return lignes;
  }

  // Charge de l'atelier : heures prévues des dossiers prêts à produire ou en fabrication, moins les étapes faites.
  function chargeAtelier(dossiers) {
    let heures = 0;
    dossiers.forEach(function (d) {
      if (d.filiere !== "maison") return;
      if (d.statut === "pret-a-produire" && d.estimationApprouvee) heures += d.estimationApprouvee.heuresFabrication;
      if (d.statut === "en-fabrication" && d.production) {
        d.production.bonsTravail.forEach(function (bon) {
          if (!bon.faitLe) heures += bon.heuresPrevues;
        });
      }
    });
    return { heures: heures, capacite: CAPACITE_ATELIER_HEURES, semaines: heures / CAPACITE_ATELIER_HEURES };
  }

  // ---------- Suivi du client ----------

  function etapesClient(dossier) {
    const rang = rangStatut(dossier.statut);
    const lepage = dossier.filiere === "lepage";
    const livree = dossier.pose && dossier.pose.livraisonFaiteLe;
    return [
      { nom: "Demande reçue", fait: true },
      { nom: "Relevé fait", fait: rang >= rangStatut("releve-fait") },
      { nom: "Dessin à approuver", fait: rang >= rangStatut("pret-a-produire") },
      { nom: lepage ? "En commande chez Lepage" : "En fabrication", fait: rang >= rangStatut("pose-planifiee") },
      { nom: "Livraison", fait: Boolean(livree) },
      { nom: "Pose planifiée", fait: rang >= rangStatut("pose-planifiee") },
      { nom: "Installée", fait: rang >= rangStatut("installee") },
    ];
  }

  // ---------- Après-vente ----------

  function garanties(dossier) {
    if (!dossier.pose || !dossier.pose.installeeLe) return [];
    const debut = dossier.pose.installeeLe;
    const aujourdhui = O.maintenant();
    const fabricants = [];
    dossier.ouvertures.forEach(function (o) {
      if (!fabricants.includes(o.fabricant)) fabricants.push(o.fabricant);
    });
    const liste = [];
    fabricants.forEach(function (fabricant) {
      const produits = dossier.ouvertures.filter(function (o) { return o.fabricant === fabricant; })
        .map(function (o) { return `${o.unites} x ${TYPES[o.type].court}`; }).join(", ");
      [["Unités scellées (thermos)", 10], ["Quincaillerie", 1]].forEach(function (paire) {
        const fin = O.ajouterAnnees(debut, paire[1]);
        liste.push({ document: `Garantie ${fabricant}`, produits: produits, element: paire[0], duree: paire[1], debut: debut, fin: fin, active: fin > aujourdhui });
      });
    });
    if (dossier.pose.parDelisle) {
      const fin = O.ajouterAnnees(debut, 5);
      liste.push({ document: "Garantie Delisle", produits: "Toute la pose", element: "Installation (posée par Delisle)", duree: 5, debut: debut, fin: fin, active: fin > aujourdhui });
    }
    return liste;
  }

  // Rappels d'entretien sur deux ans : finition au printemps et à l'automne, inspection annuelle.
  function rappelsEntretien(dossier) {
    if (!dossier.pose || !dossier.pose.installeeLe) return [];
    const installee = new Date(dossier.pose.installeeLe);
    const rappels = [];
    for (let annee = installee.getFullYear(); annee <= installee.getFullYear() + 2; annee++) {
      [[4, 15, "Finition du printemps", "Laver, vérifier la peinture ou la teinture du côté sud, retoucher les appuis."],
        [8, 20, "Finition de l'automne", "Vérifier les coupe-froid et le calfeutrage avant l'hiver, lubrifier la quincaillerie."]].forEach(function (r) {
        const quand = new Date(annee, r[0], r[1], 9).toISOString();
        if (quand > dossier.pose.installeeLe) rappels.push({ cle: `${r[2]}-${annee}`, nom: r[2], quand: quand, quoi: r[3] });
      });
      if (annee > installee.getFullYear()) {
        const anniversaire = new Date(installee);
        anniversaire.setFullYear(annee);
        rappels.push({ cle: `Inspection-${annee}`, nom: "Inspection annuelle", quand: anniversaire.toISOString(), quoi: "Ouvrir et fermer chaque unité, vérifier les unités scellées (buée) et les appuis." });
      }
    }
    rappels.sort(function (a, b) { return a.quand < b.quand ? -1 : 1; });
    const envoyes = (dossier.entretien && dossier.entretien.envoyes) || {};
    const aujourdhui = O.maintenant();
    rappels.forEach(function (r) {
      const dans = O.joursEntre(aujourdhui, r.quand);
      if (envoyes[r.cle]) r.etat = "envoyé le " + O.date(envoyes[r.cle]);
      else if (dans < 0) r.etat = "en retard";
      else if (dans <= 21) r.etat = "à envoyer";
      else r.etat = "à venir";
    });
    return rappels;
  }

  // ---------- Boucle estimé contre réel ----------

  function comparerEstimeReel(dossier) {
    const estime = dossier.estimationApprouvee;
    const reel = dossier.cloture && dossier.cloture.reel;
    if (!estime || !reel) return null;
    function ligne(nom, e, r, unite) {
      const ecart = e === 0 ? 0 : ((r - e) / e) * 100;
      return { nom: nom, estime: e, reel: r, ecart: ecart, unite: unite };
    }
    return [
      ligne("Heures de fabrication", estime.heuresFabrication, reel.heuresFabrication, "h"),
      ligne("Heures de pose", estime.heuresPose, reel.heuresPose, "h"),
      ligne("Matériaux", estime.materiaux, reel.materiaux, "$"),
    ];
  }

  // Corrige la base de prix à partir de l'écart : les heures du type d'ouverture suivent le réel.
  function corrigerBase(base, dossier) {
    const comparaison = comparerEstimeReel(dossier);
    const nouvelle = JSON.parse(JSON.stringify(base));
    const changements = [];
    const facteurFab = comparaison[0].reel / comparaison[0].estime;
    const facteurPose = comparaison[1].reel / comparaison[1].estime;
    const types = [];
    dossier.ouvertures.forEach(function (o) { if (!types.includes(o.type)) types.push(o.type); });
    types.forEach(function (type) {
      const avantFab = nouvelle.heuresFabrication[type];
      const apresFab = Math.round(avantFab * facteurFab * 2) / 2;
      nouvelle.heuresFabrication[type] = apresFab;
      changements.push(`Fabrication ${TYPES[type].court} : ${avantFab} h à ${apresFab} h par unité`);
      const avantPose = nouvelle.heuresPose[type];
      const apresPose = Math.round(avantPose * facteurPose * 2) / 2;
      nouvelle.heuresPose[type] = apresPose;
      changements.push(`Pose ${TYPES[type].court} : ${avantPose} h à ${apresPose} h par unité`);
    });
    nouvelle.dateMaj = O.maintenant();
    nouvelle.historique = (nouvelle.historique || []).concat([{ le: nouvelle.dateMaj, source: dossier.id, changements: changements }]);
    return nouvelle;
  }

  return {
    STATUTS, TYPES, TERRITOIRES, PART_DEPOT, DELAI_FABRICATION_JOURS, JOURS_AVANT_PRIX_VIEILLI,
    nomStatut, rangStatut, ageBasePrix, prixVieilli, dimensions, calculerEstimation, prixCourant,
    dossiersSemblables, analyserDemande, classerPiece, prochainNumero, texteSms, versionCourante,
    versionApprouvee, verifierPose, listeDebitage, bonsDeTravail, bonDeCommandeLepage, chargeAtelier,
    etapesClient, garanties, rappelsEntretien, comparerEstimeReel, corrigerBase,
  };
})();
