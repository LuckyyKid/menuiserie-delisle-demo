// Fiche d'un dossier d'ouverture : en-tête, étapes du suivi, puis un onglet par moment du parcours.
// Les onglets eux-mêmes sont dans dossier-avant.js, dossier-milieu.js et dossier-apres.js (window.Onglets).

window.Onglets = window.Onglets || {};

window.Vues.dossier = function (parametres) {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const etat = window.Stockage.charger();
  const dossier = window.Stockage.dossier(parametres[0]);

  const ONGLET_PAR_STATUT = {
    "demande-recue": "demande", "releve-fait": "estimation", "dessin-a-approuver": "dessins", "pret-a-produire": "production",
    "en-fabrication": "production", "en-commande": "production", "pose-planifiee": "pose", "installee": "apres-vente", "close": "apres-vente",
  };
  const onglet = parametres[1] || ONGLET_PAR_STATUT[dossier.statut];

  // État de chaque onglet en quelques mots
  const courante = R.versionCourante(dossier);
  const production = dossier.production;
  let etatProduction = "pas commencée";
  if (production && production.filiere === "lepage") etatProduction = production.bonCommande.recuLe ? "reçue de Lepage" : `${production.no} envoyé`;
  if (production && production.filiere === "maison") {
    const faites = production.bonsTravail.filter(function (b) { return b.faitLe; }).length;
    etatProduction = `${faites} étapes sur ${production.bonsTravail.length}`;
  }
  let etatPose = "à planifier";
  if (dossier.pose) etatPose = dossier.pose.installeeLe ? "installée" : (dossier.pose.livraisonFaiteLe ? "livrée, pose à venir" : "planifiée");

  const onglets = [
    ["demande", "Demande", dossier.aConfirmer && dossier.aConfirmer.length ? `${dossier.aConfirmer.length} à confirmer` : `par ${dossier.demande.source}`],
    ["releve", "Relevé", dossier.releve ? `fait le ${O.date(dossier.releve.faitLe)}` : "à faire"],
    ["estimation", "Estimation", dossier.estimationApprouvee ? "approuvée" : (dossier.releve ? "tirée du relevé" : "approximative")],
    ["dessins", "Dessins", courante ? `version ${courante.no}, ${courante.approbation ? "verrouillée" : "à approuver"}` : "aucun dessin"],
    ["production", "Production", etatProduction],
    ["pose", "Livraison et pose", etatPose],
    ["apres-vente", "Après-vente", dossier.pose && dossier.pose.installeeLe ? "garanties en vigueur" : "après la pose"],
  ];

  const contenu = window.Onglets[onglet] ? window.Onglets[onglet](dossier, etat, parametres.slice(2)) : { html: `<p class="vide">Onglet inconnu.</p>` };

  // Prochaine action du dossier : le seul bouton plein de la page
  const PROCHAINE = {
    "demande-recue": [`#/releve/${dossier.id}`, "Faire le relevé de mesures"],
    "releve-fait": [`#/dossier/${dossier.id}/dessins`, "Publier le dessin d'atelier"],
    "dessin-a-approuver": [`#/client/${dossier.id}`, "Voir ce que le client approuve"],
    "pret-a-produire": [`#/dossier/${dossier.id}/production`, "Convertir en ordre de production"],
    "en-fabrication": ["#/atelier", "Suivre à l'atelier"],
    "en-commande": [`#/dossier/${dossier.id}/production`, "Suivre la commande Lepage"],
    "pose-planifiee": ["#/pose", "Voir la pose"],
    "installee": [`#/dossier/${dossier.id}/apres-vente`, "Clore le dossier"],
    "close": [`#/dossier/${dossier.id}/apres-vente`, "Voir l'après-vente"],
  };
  const prochaine = PROCHAINE[dossier.statut];
  const echeance = dossier.echeance ? `, échéance souhaitée : ${O.html(dossier.echeance)}` : "";
  const patrimonial = dossier.batiment === "patrimonial" ? `bâtiment patrimonial${dossier.repliqueIdentique ? ", réplique identique" : ""}` : "bâtiment neuf ou rénové";

  const html = `
    ${C.entete({
      nom: `${dossier.id}, ${dossier.filiere === "lepage" ? "produit Lepage Millwork" : "fabrication maison"}`,
      phrase: `${O.html(dossier.client.nom)}, ${O.html(C.resumeOuvertures(dossier, etat.base))} : ${O.html(R.nomStatut(dossier.statut))}.`,
      complement: `${O.html(dossier.client.adresse)}${dossier.client.adresse ? ", " : ""}${O.html(dossier.client.ville)}, territoire ${O.html(dossier.client.territoire)}, ${patrimonial}${echeance}.`,
      actions: `<a class="bouton" href="#/client/${dossier.id}">Espace client</a><a class="bouton principal" href="${prochaine[0]}">${prochaine[1]}</a>`,
    })}
    <section class="carte verre" style="margin-bottom:14px">${C.etapes(dossier)}</section>
    <nav class="onglets verre" aria-label="Parties du dossier">
      ${onglets.map(function (o) {
        return `<a class="${o[0] === onglet ? "actif" : ""}" href="#/dossier/${dossier.id}/${o[0]}">${o[1]}<small>${O.html(o[2])}</small></a>`;
      }).join("")}
    </nav>
    ${contenu.html}`;

  return {
    titre: dossier.id,
    chemin: `<a href="#/dossiers">Dossiers</a> / ${dossier.id}`,
    menu: "dossiers",
    html: html,
    apres: contenu.apres,
  };
};
