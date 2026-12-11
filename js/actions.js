// Actions qui font avancer un dossier : publier un dessin, approuver, payer le dépôt,
// ouvrir un change order, convertir en production, livrer, poser, clore, ouvrir un service.
// Chaque action vérifie d'abord qu'elle est permise, modifie le dossier, l'enregistre
// et ajoute une ligne à son historique. Utilisé par les vues.

window.Actions = (function () {
  const O = window.Outils;
  const R = window.Regles;
  const S = window.Stockage;

  function base() {
    return S.charger().base;
  }

  // Publie une nouvelle version du dessin d'atelier (fichier venu de l'outil de dessin de l'équipe).
  // Avant l'approbation seulement ; après, il faut passer par un change order.
  function publierVersion(id, fichier, par) {
    const dossier = S.dossier(id);
    if (!dossier.releve) throw new Error("Le relevé doit être fait avant de publier un dessin : les cotes viennent du relevé.");
    if (R.versionApprouvee(dossier)) throw new Error("Une version est déjà approuvée : ouvrez un change order.");
    if (changeOrderEnAttente(dossier)) throw new Error("Un change order attend l'approbation du client : aucune autre version avant sa réponse.");
    const courante = R.versionCourante(dossier);
    const no = dossier.dessins.length + 1;
    return S.modifierDossier(id, `Dessin d'atelier version ${no} publié${courante ? `, la version ${courante.no} est remplacée` : ""}.`, function (d) {
      if (courante) courante.statut = "remplacée";
      d.dessins.push({ no: no, fichier: fichier, publieLe: O.maintenant(), par: par, statut: "à approuver", annotations: [], approbation: null });
      d.statut = "dessin-a-approuver";
    });
  }

  // Le client approuve une version précise et paie son dépôt : la version est verrouillée,
  // l'estimation est figée et le dossier passe à « prêt à produire ».
  function approuverEtPayer(id, noVersion, moyen) {
    const dossier = S.dossier(id);
    const courante = R.versionCourante(dossier);
    if (!courante || courante.no !== noVersion) throw new Error(`La version ${noVersion} n'est plus la version courante.`);
    if (courante.approbation) throw new Error(`La version ${noVersion} est déjà approuvée.`);
    const estimation = R.calculerEstimation(dossier, base());
    const o = dossier.ouvertures[0];
    const dims = R.dimensions(dossier, o);
    return S.modifierDossier(id, `Version ${noVersion} approuvée par le client et verrouillée. Dépôt de ${O.argent(estimation.depot)} payé en ligne. Dossier prêt à produire.`, function (d) {
      const version = R.versionCourante(d);
      version.statut = "verrouillée";
      version.approbation = {
        le: O.maintenant(), par: "le client, dans son espace",
        recap: {
          cotes: `${O.pouces(dims.largeur)} x ${O.pouces(dims.hauteur)} (${dims.source})`,
          essence: d.ouvertures.map(function (x) { return base().essences[x.essence].nom; }).join(", "),
          quincaillerie: d.ouvertures.map(function (x) { return base().quincailleries[x.quincaillerie].nom; }).join(", "),
          sens: d.ouvertures.map(function (x) { return x.sens || "à préciser"; }).join(", "),
        },
      };
      d.estimationApprouvee = estimation;
      d.depot = { montant: estimation.depot, payeLe: O.maintenant(), moyen: moyen };
      d.statut = "pret-a-produire";
      if (d.rendu) d.rendu.approuveLe = O.maintenant();
    });
  }

  // Après l'approbation, toute modification devient un change order : nouvelle version,
  // prix et délai ajustés, à approuver par le client. La version approuvée est remplacée.
  function ouvrirChangeOrder(id, details) {
    const dossier = S.dossier(id);
    const approuvee = R.versionApprouvee(dossier);
    if (!approuvee) throw new Error("Aucune version approuvée : modifiez simplement le dossier et publiez un nouveau dessin.");
    const numero = `CO-${(dossier.changeOrders || []).length + 1}`;
    const no = dossier.dessins.length + 1;
    return S.modifierDossier(id, `Change order ${numero} ouvert : ${details.description} La version ${approuvee.no} est remplacée par la version ${no}, à approuver.`, function (d) {
      R.versionCourante(d).statut = "remplacée";
      d.dessins.push({ no: no, fichier: details.fichier, publieLe: O.maintenant(), par: details.par, statut: "à approuver", annotations: [], approbation: null });
      d.changeOrders = d.changeOrders || [];
      d.changeOrders.push({
        no: numero, creeLe: O.maintenant(), description: details.description,
        prixDelta: details.prixAvantTaxes * 1.14975, delaiJours: details.delaiJours, versionDessin: no, approuveLe: null,
      });
    });
  }

  function changeOrderEnAttente(dossier) {
    return (dossier.changeOrders || []).find(function (co) { return !co.approuveLe; }) || null;
  }

  function approuverChangeOrder(id) {
    const dossier = S.dossier(id);
    const co = changeOrderEnAttente(dossier);
    if (!co) throw new Error("Aucun change order en attente.");
    return S.modifierDossier(id, `Change order ${co.no} approuvé par le client : ${co.prixDelta >= 0 ? "+" : ""}${O.argent(co.prixDelta)}, ${co.delaiJours >= 0 ? "+" : ""}${co.delaiJours} jours. Version ${co.versionDessin} verrouillée.`, function (d) {
      const enCours = changeOrderEnAttente(d);
      enCours.approuveLe = O.maintenant();
      const version = R.versionCourante(d);
      version.statut = "verrouillée";
      version.approbation = { le: O.maintenant(), par: "le client, dans son espace", recap: { cotes: "inchangées", essence: "selon le change order", quincaillerie: "selon le change order", sens: "inchangé" } };
      if (d.production) {
        d.production.versionDessin = version.no;
        if (d.production.finPrevue) d.production.finPrevue = O.ajouterJours(d.production.finPrevue, enCours.delaiJours);
        if (d.production.bonCommande) d.production.bonCommande.livraisonPrevue = O.ajouterJours(d.production.bonCommande.livraisonPrevue, enCours.delaiJours);
        d.historique.push({ le: O.maintenant(), quoi: `Ordre de production ${d.production.no} mis à jour sur la version ${version.no}.` });
      }
      if (d.pose && d.pose.posePrevue) {
        d.pose.posePrevue = O.ajouterJours(d.pose.posePrevue, enCours.delaiJours);
        d.pose.versionDessin = version.no;
      }
    });
  }

  // Conversion en ordre de production : liste de débitage et bons de travail (maison)
  // ou bon de commande structuré (Lepage). Le logiciel prépare, il ne pilote aucune machine.
  function convertirEnProduction(id) {
    const dossier = S.dossier(id);
    if (dossier.statut !== "pret-a-produire") throw new Error("Le dossier doit être « prêt à produire » : version approuvée et dépôt payé.");
    const version = R.versionApprouvee(dossier);
    const etat = S.charger();
    const annee = new Date().getFullYear();
    let compteur = 0;
    etat.dossiers.forEach(function (d) { if (d.production) compteur++; });

    if (dossier.filiere === "lepage") {
      const no = `BC-${annee}-${String(60 + compteur).padStart(3, "0")}`;
      return S.modifierDossier(id, `Bon de commande ${no} préparé et envoyé à Lepage Millwork (version ${version.no}).`, function (d) {
        d.production = {
          filiere: "lepage", no: no, creeLe: O.maintenant(), versionDessin: version.no,
          bonCommande: { fournisseur: "Lepage Millwork", lignes: R.bonDeCommandeLepage(d, base()), envoyeLe: O.maintenant(), confirmationLe: null, noConfirmation: "", livraisonPrevue: O.ajouterJours(O.maintenant(), R.DELAI_FABRICATION_JOURS.lepage), recuLe: null },
        };
        d.statut = "en-commande";
      });
    }
    const no = `OP-${annee}-${String(40 + compteur).padStart(3, "0")}`;
    return S.modifierDossier(id, `Ordre de production ${no} créé sur la version ${version.no} : liste de débitage et ${7} bons de travail.`, function (d) {
      d.production = {
        filiere: "maison", no: no, creeLe: O.maintenant(), versionDessin: version.no,
        listeDebitage: R.listeDebitage(d),
        bonsTravail: R.bonsDeTravail(d, d.estimationApprouvee),
        finPrevue: O.ajouterJours(O.maintenant(), R.DELAI_FABRICATION_JOURS.maison),
      };
      d.statut = "en-fabrication";
    });
  }

  function marquerBonFait(id, noBon, par) {
    return S.modifierDossier(id, null, function (d) {
      const bon = d.production.bonsTravail.find(function (b) { return b.no === noBon; });
      bon.faitLe = O.maintenant();
      bon.par = par;
      d.historique.push({ le: bon.faitLe, quoi: `Bon de travail « ${bon.nom} » terminé.` });
      const restants = d.production.bonsTravail.filter(function (b) { return !b.faitLe; }).length;
      if (restants === 0) {
        d.production.terminee = O.maintenant();
        d.historique.push({ le: d.production.terminee, quoi: "Fabrication terminée, contrôle qualité fait. Prêt pour la livraison." });
      }
    });
  }

  function consignerConfirmationLepage(id, noConfirmation) {
    return S.modifierDossier(id, `Confirmation de Lepage Millwork consignée (${noConfirmation}).`, function (d) {
      d.production.bonCommande.confirmationLe = O.maintenant();
      d.production.bonCommande.noConfirmation = noConfirmation;
    });
  }

  function recevoirLepage(id) {
    return S.modifierDossier(id, "Produits Lepage Millwork reçus en entrepôt, vérifiés contre le bon de commande.", function (d) {
      d.production.bonCommande.recuLe = O.maintenant();
      d.production.terminee = O.maintenant();
    });
  }

  // La pose ne se planifie que sur la version courante, approuvée, et une fois la production prête.
  function planifierPose(id, details) {
    const dossier = S.dossier(id);
    const verification = R.verifierPose(dossier);
    if (!verification.permis) throw new Error(verification.raison);
    if (!dossier.production || !dossier.production.terminee) throw new Error("La fabrication ou la commande n'est pas terminée.");
    return S.modifierDossier(id, `Livraison planifiée le ${O.dateHeure(details.livraison)} et pose le ${O.dateHeure(details.pose)} (${details.equipe}), sur la version ${R.versionCourante(dossier).no}.`, function (d) {
      d.pose = {
        livraisonPrevue: details.livraison, livraisonFaiteLe: null, inspection24h: null,
        posePrevue: details.pose, equipe: details.equipe, parDelisle: true, versionDessin: R.versionCourante(d).no, installeeLe: null, photosPose: [],
      };
      d.statut = "pose-planifiee";
    });
  }

  function livrer(id) {
    return S.modifierDossier(id, "Livraison faite chez le client. L'inspection des 24 h commence.", function (d) {
      d.pose.livraisonFaiteLe = O.maintenant();
    });
  }

  // L'inspection doit être faite dans les 24 heures suivant la livraison ; l'heure est notée.
  function consignerInspection(id, details) {
    const dossier = S.dossier(id);
    const heures = (new Date() - new Date(dossier.pose.livraisonFaiteLe)) / 3600000;
    const dansLeDelai = heures <= 24;
    return S.modifierDossier(id, `Inspection des 24 h consignée par ${details.par}${dansLeDelai ? "" : ", hors délai"}.`, function (d) {
      d.pose.inspection24h = { faiteLe: O.maintenant(), par: details.par, constat: details.constat, horsDelai: !dansLeDelai };
    });
  }

  function installer(id, photos) {
    const dossier = S.dossier(id);
    const verification = R.verifierPose(dossier);
    if (!verification.permis) throw new Error(verification.raison);
    return S.modifierDossier(id, `Pose terminée par Delisle sur la version ${dossier.pose.versionDessin}. Garanties en vigueur, rappels d'entretien générés.`, function (d) {
      d.pose.installeeLe = O.maintenant();
      d.pose.photosPose = (d.pose.photosPose || []).concat(photos);
      d.statut = "installee";
      d.entretien = { envoyes: {} };
    });
  }

  function cloturer(id, reel, note) {
    return S.modifierDossier(id, "Dossier clos : heures et matériaux réels saisis, écart calculé.", function (d) {
      d.cloture = { le: O.maintenant(), reel: reel, note: note, baseCorrigeeLe: null };
      d.statut = "close";
    });
  }

  function corrigerBasePrix(id) {
    const etat = S.charger();
    const dossier = S.dossier(id);
    etat.base = R.corrigerBase(etat.base, dossier);
    dossier.cloture.baseCorrigeeLe = O.maintenant();
    dossier.historique.push({ le: O.maintenant(), quoi: "Base de prix corrigée à partir de l'écart estimé contre réel." });
    S.enregistrer();
  }

  // Demande de service : rattachée au dossier, la garantie applicable est trouvée toute seule.
  function ouvrirService(id, details) {
    const dossier = S.dossier(id);
    const annee = new Date().getFullYear();
    const etat = S.charger();
    let total = 0;
    etat.dossiers.forEach(function (d) { total += (d.apresVente || []).length; });
    const no = `SAV-${annee}-${String(18 + total).padStart(3, "0")}`;
    return S.modifierDossier(id, `Demande de service ${no} ouverte ${details.par}.`, function (d) {
      d.apresVente = d.apresVente || [];
      d.apresVente.push({ no: no, ouverteLe: O.maintenant(), par: details.par, ouvertureId: details.ouvertureId, description: details.description, photos: details.photos || [], statut: "à planifier", visiteLe: null });
    });
  }

  function planifierVisiteService(id, no, quand) {
    return S.modifierDossier(id, `Visite de service ${no} planifiée le ${O.dateHeure(quand)}.`, function (d) {
      const service = d.apresVente.find(function (s) { return s.no === no; });
      service.visiteLe = quand;
      service.statut = "visite planifiée";
    });
  }

  function reglerService(id, no) {
    return S.modifierDossier(id, `Demande de service ${no} réglée.`, function (d) {
      d.apresVente.find(function (s) { return s.no === no; }).statut = "réglée";
    });
  }

  function envoyerRappel(id, cle, nom) {
    return S.modifierDossier(id, `Rappel « ${nom} » envoyé au client.`, function (d) {
      d.entretien = d.entretien || { envoyes: {} };
      d.entretien.envoyes[cle] = O.maintenant();
    });
  }

  return {
    publierVersion, approuverEtPayer, ouvrirChangeOrder, changeOrderEnAttente, approuverChangeOrder,
    convertirEnProduction, marquerBonFait, consignerConfirmationLepage, recevoirLepage, planifierPose,
    livrer, consignerInspection, installer, cloturer, corrigerBasePrix, ouvrirService, planifierVisiteService,
    reglerService, envoyerRappel,
  };
})();
