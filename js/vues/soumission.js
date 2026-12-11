// Soumission imprimable, ligne par ligne, tirée de la même estimation que le dossier.
// « Télécharger le PDF » ouvre l'impression du navigateur (choisir « Enregistrer en PDF »).

window.Vues.soumission = function (parametres) {
  const O = window.Outils;
  const R = window.Regles;
  const etat = window.Stockage.charger();
  const dossier = window.Stockage.dossier(parametres[0]);
  const estimation = dossier.estimationApprouvee || R.calculerEstimation(dossier, etat.base);
  const vieillie = !dossier.estimationApprouvee && R.prixVieilli(etat.base);

  let groupe = "";
  const lignes = estimation.lignes.map(function (l) {
    let entete = "";
    if (l.groupe !== groupe) {
      groupe = l.groupe;
      entete = `<tr class="groupe"><td colspan="2">${O.html(l.groupe)}</td></tr>`;
    }
    return entete + `<tr><td>${O.html(l.libelle)}<br><small class="texte-doux">${O.html(l.detail)}</small></td><td class="nombre">${O.argentPrecis(l.montant)}</td></tr>`;
  }).join("");

  const html = `
    <div class="barre-impression">
      <a class="bouton" href="#/dossier/${dossier.id}/estimation">Retour au dossier</a>
      <button class="bouton principal" type="button" data-imprimer>Télécharger le PDF</button>
    </div>
    <article class="document">
      <div class="document-tete">
        <img src="img/logo-delisle.svg" alt="Menuiserie Delisle inc.">
        <div style="text-align:right">
          <h1>Soumission</h1>
          <div>${dossier.id}</div>
          <div>${O.date(O.maintenant())}</div>
          <div class="texte-doux">Valide 30 jours</div>
        </div>
      </div>
      <div class="deux" style="margin-bottom:18px">
        <div><strong>Pour</strong><br>${O.html(dossier.client.nom)}<br>${O.html(dossier.client.adresse)}<br>${O.html(dossier.client.ville)}<br>${O.html(dossier.client.telephone)}</div>
        <div><strong>Projet</strong><br>${dossier.ouvertures.map(function (o) {
          const d = R.dimensions(dossier, o);
          return `${o.unites} x ${R.TYPES[o.type].nom}, ${O.pouces(d.largeur)} x ${O.pouces(d.hauteur)}, ${etat.base.essences[o.essence].nom}`;
        }).join("<br>")}<br>${dossier.batiment === "patrimonial" ? "Bâtiment patrimonial" + (dossier.repliqueIdentique ? ", réplique identique" : "") : ""}<br>Cotes : ${estimation.sourceMesures === "relevé" ? "relevé de mesures à domicile" : "approximatives, à confirmer au relevé"}</div>
      </div>
      ${vieillie ? `<div class="alerte" style="margin-bottom:16px"><strong>Prix à vérifier avant l'envoi</strong><p>La base de prix date du ${O.date(etat.base.dateMaj)}.</p></div>` : ""}
      <table class="tableau">
        <thead><tr><th>Description</th><th class="nombre">Montant</th></tr></thead>
        <tbody>${lignes}</tbody>
        <tfoot>
          <tr><td>Sous-total</td><td class="nombre">${O.argentPrecis(estimation.sousTotal)}</td></tr>
          <tr><td>TPS (5 %)</td><td class="nombre">${O.argentPrecis(estimation.tps)}</td></tr>
          <tr><td>TVQ (9,975 %)</td><td class="nombre">${O.argentPrecis(estimation.tvq)}</td></tr>
          <tr><td><strong>Total</strong></td><td class="nombre"><strong>${O.argentPrecis(estimation.total)}</strong></td></tr>
          <tr><td>Dépôt à l'approbation du dessin (${Math.round(R.PART_DEPOT * 100)} %)</td><td class="nombre">${O.argentPrecis(estimation.depot)}</td></tr>
        </tfoot>
      </table>
      <p style="margin-top:18px">Conseil, mesure à domicile, fabrication, livraison, installation et service après-vente, sans intermédiaire.</p>
      <p class="fictif">Document fictif produit par un prototype indépendant créé par TDIA, sans lien avec les systèmes de Menuiserie Delisle. Prix, client et projet fictifs.</p>
    </article>`;

  return {
    titre: `Soumission ${dossier.id}`, sansCoque: true, html: html,
    apres: function (racine) {
      racine.querySelector("[data-imprimer]").addEventListener("click", function () { window.print(); });
    },
  };
};
