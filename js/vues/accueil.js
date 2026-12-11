// Accueil du bureau : ce qu'il faut faire maintenant, la charge de l'atelier, les dossiers récents.

window.Vues.accueil = function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const etat = window.Stockage.charger();
  const dossiers = etat.dossiers;
  const base = etat.base;

  // Ce qui attend une action, du plus pressé au moins pressé
  const aFaire = [];
  dossiers.forEach(function (d) {
    const lien = `#/dossier/${d.id}`;
    if (d.statut === "demande-recue") aFaire.push({ quoi: `Planifier le relevé de ${d.client.nom}`, detail: `${d.id}, reçu le ${O.date(d.creeLe)}`, lien: `#/releve/${d.id}`, action: "Faire le relevé" });
    if (d.statut === "releve-fait" && !R.versionCourante(d)) aFaire.push({ quoi: `Envoyer la soumission de ${d.client.nom}`, detail: `${d.id}, relevé fait le ${O.date(d.releve.faitLe)}, estimation prête`, lien: `${lien}/estimation`, action: "Voir l'estimation" });
    if (d.statut === "dessin-a-approuver") aFaire.push({ quoi: `${d.client.nom} doit approuver son dessin`, detail: `${d.id}, version ${R.versionCourante(d).no} publiée le ${O.date(R.versionCourante(d).publieLe)}`, lien: `${lien}/dessins`, action: "Voir le dessin" });
    if (d.statut === "pret-a-produire") aFaire.push({ quoi: `Lancer la production de ${d.client.nom}`, detail: `${d.id}, version ${R.versionCourante(d).no} verrouillée, dépôt payé`, lien: `${lien}/production`, action: "Convertir" });
    if (d.pose && d.pose.livraisonFaiteLe && !d.pose.inspection24h) aFaire.push({ quoi: `Inspection des 24 h chez ${d.client.nom}`, detail: `Livré le ${O.dateHeure(d.pose.livraisonFaiteLe)}`, lien: `#/pose`, action: "Consigner" });
    if (d.statut === "pose-planifiee" && d.pose && O.joursEntre(O.maintenant(), d.pose.posePrevue) <= 1) aFaire.push({ quoi: `Pose chez ${d.client.nom} ${O.joursEntre(O.maintenant(), d.pose.posePrevue) === 0 ? "aujourd'hui" : "demain"}`, detail: `${d.pose.equipe}, ${O.dateHeure(d.pose.posePrevue)}`, lien: `#/pose`, action: "Voir la pose" });
    (d.apresVente || []).forEach(function (s) {
      if (s.statut !== "réglée") aFaire.push({ quoi: `Service ${s.no} : ${s.description}`, detail: `${d.client.nom}, ${s.statut}`, lien: `#/apres-vente`, action: "Ouvrir" });
    });
  });
  if (R.prixVieilli(base)) {
    aFaire.push({ quoi: "La base de prix a vieilli", detail: `Dernière mise à jour le ${O.date(base.dateMaj)}, il y a ${R.ageBasePrix(base)} jours`, lien: "#/prix", action: "Revoir les prix", probleme: true });
  }

  const ouverts = dossiers.filter(function (d) { return d.statut !== "close"; });
  const enProduction = dossiers.filter(function (d) { return d.statut === "en-fabrication" || d.statut === "en-commande"; });
  const chezLepage = enProduction.filter(function (d) { return d.statut === "en-commande"; }).length;
  const posesProchaines = dossiers.filter(function (d) { return d.pose && !d.pose.installeeLe && O.joursEntre(O.maintenant(), d.pose.posePrevue) <= 14; });
  let services = 0;
  dossiers.forEach(function (d) { services += (d.apresVente || []).filter(function (s) { return s.statut !== "réglée"; }).length; });

  const charge = R.chargeAtelier(dossiers);
  const pourcentCharge = Math.round(charge.semaines * 100);

  let valeur = 0;
  let approuves = 0;
  ouverts.forEach(function (d) {
    if (d.estimationApprouvee) {
      valeur += R.prixCourant(d, base);
      approuves++;
    }
  });

  // Activité récente : les dernières lignes d'historique, tous dossiers confondus
  const activite = [];
  dossiers.forEach(function (d) {
    d.historique.forEach(function (h) { activite.push({ le: h.le, quoi: h.quoi, dossier: d }); });
  });
  activite.sort(function (a, b) { return a.le < b.le ? 1 : -1; });

  const recents = ouverts.slice().sort(function (a, b) { return a.creeLe < b.creeLe ? 1 : -1; });

  const complement = R.prixVieilli(base)
    ? `${enProduction.length} en production et ${posesProchaines.length} pose à venir. <span class="alerte-texte">La base de prix a ${R.ageBasePrix(base)} jours.</span>`
    : `${enProduction.length} en production et ${posesProchaines.length} pose à venir.`;

  const html = `
    ${C.entete({
      nom: "Accueil",
      phrase: `${ouverts.length} dossiers ouverts, dont ${aFaire.length} actions qui attendent le bureau.`,
      complement: complement,
      actions: `<a class="bouton principal" href="#/demandes">Ouvrir les demandes entrantes</a>`,
    })}

    <div class="grille">
      <section class="carte verre phare c7">
        <h2>À faire maintenant</h2>
        <p class="phrase">${aFaire.length ? O.html(aFaire[0].quoi) + "." : "Rien n'attend le bureau."}</p>
        ${aFaire.slice(0, 5).map(function (a) {
          return `<div class="rang">
            <div class="quoi"><strong class="${a.probleme ? "alerte-texte" : ""}" style="${a.probleme ? "color:var(--probleme)" : ""}">${O.html(a.quoi)}</strong><small>${O.html(a.detail)}</small></div>
            <a class="bouton petit" href="${a.lien}">${a.action}</a>
          </div>`;
        }).join("")}
      </section>
      <div class="pile c5">
        <section class="carte avant">
          <h2>Charge de l'atelier</h2>
          <span class="chiffre">${Math.round(charge.heures)} h</span>
          <div class="jauge" aria-label="Charge de l'atelier"><i style="width:${Math.min(100, pourcentCharge)}%"></i></div>
          <small>${pourcentCharge} % d'une semaine de ${charge.capacite} h, prêt à produire et en fabrication.</small>
        </section>
        <section class="carte verre">
          <h2>Valeur des dossiers approuvés</h2>
          <span class="chiffre">${O.argent(valeur)}</span>
          <small>${approuves} dossiers en cours, change orders compris, taxes incluses.</small>
        </section>
      </div>
    </div>

    <div class="grille">
      <section class="tuile verre c3"><span class="nom">Dossiers ouverts</span><span class="chiffre">${ouverts.length}</span><small>sur ${dossiers.length} dans la démo</small></section>
      <section class="tuile verre c3"><span class="nom">En production</span><span class="chiffre">${enProduction.length}</span><small>dont ${chezLepage} en commande chez Lepage</small></section>
      <section class="tuile verre c3"><span class="nom">Poses à venir</span><span class="chiffre">${posesProchaines.length}</span><small>dans les 14 prochains jours</small></section>
      <section class="tuile verre c3"><span class="nom">Service après-vente</span><span class="chiffre">${services}</span><small>demande${services > 1 ? "s" : ""} ouverte${services > 1 ? "s" : ""}, garantie vérifiée</small></section>
    </div>

    <div class="grille">
      <section class="carte verre c8">
        <div class="carte-tete"><h2>Dossiers en cours</h2><div class="a-droite"><a class="bouton petit" href="#/dossiers">Tous les dossiers</a></div></div>
        ${recents.map(function (d) {
          return `<div class="rang">
            <a class="quoi" href="#/dossier/${d.id}"><strong>${O.html(d.client.nom)}</strong><small>${d.id}, ${O.html(C.resumeOuvertures(d, base))}, ${O.html(d.client.ville)}</small></a>
            ${C.statut(d)}
          </div>`;
        }).join("")}
      </section>
      <section class="carte verre c4">
        <h2>Activité récente</h2>
        <p class="sous">Tous dossiers confondus.</p>
        ${activite.slice(0, 6).map(function (a) {
          return `<div class="rang"><div class="quoi"><strong style="font-weight:400">${O.html(a.quoi)}</strong><small><a href="#/dossier/${a.dossier.id}">${a.dossier.id}</a>, ${O.dateHeure(a.le)}</small></div></div>`;
        }).join("")}
      </section>
    </div>`;

  return { titre: "Accueil", chemin: "Bureau / Accueil", html: html };
};
