// Après-vente : toutes les demandes de service, avec la garantie trouvée par le dossier,
// et les rappels d'entretien générés depuis les dossiers installés.

window.Vues["apres-vente"] = function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const A = window.Actions;
  const etat = window.Stockage.charger();
  const services = [];
  etat.dossiers.forEach(function (d) {
    (d.apresVente || []).forEach(function (s) { services.push({ service: s, dossier: d }); });
  });
  services.sort(function (a, b) { return a.service.ouverteLe < b.service.ouverteLe ? 1 : -1; });
  const ouvertes = services.filter(function (x) { return x.service.statut !== "réglée"; });
  const installes = etat.dossiers.filter(function (d) { return d.pose && d.pose.installeeLe; });

  const html = `
    ${C.entete({
      nom: "Service et garanties",
      phrase: `${ouvertes.length} demande${ouvertes.length > 1 ? "s" : ""} de service ouverte${ouvertes.length > 1 ? "s" : ""}, garantie trouvée par le dossier.`,
      complement: "Un seul endroit au lieu d'un formulaire séparé : la demande part du dossier livré, avec le produit, le dessin approuvé et les photos de pose. Garanties Delisle, Lepage ou Abritek selon le produit.",
    })}
    <div class="grille">
      <section class="carte verre c8">
        <h2>Demandes de service</h2>
        ${services.length === 0 ? `<p class="texte-doux">Aucune demande.</p>` : services.map(function (x) {
          const s = x.service;
          const d = x.dossier;
          const applicable = window.ServiceApresVente.garantieApplicable(d, s.ouvertureId, s.description);
          const couverture = applicable.garantie
            ? (applicable.garantie.active ? C.etat(`couvert : ${applicable.element}, ${applicable.garantie.document.toLowerCase()} jusqu'au ${O.date(applicable.garantie.fin)}`, "ok") : C.etat(`${applicable.element} : garantie expirée`, "probleme"))
            : C.etat("garantie à vérifier", "surveiller");
          return `<div class="rang" style="align-items:flex-start"><div class="quoi">
              <strong>${s.no} : ${O.html(s.description)}</strong>
              <small><a href="#/dossier/${d.id}/apres-vente">${d.id}</a>, ${O.html(d.client.nom)}, ${O.html(d.client.ville)}. Produit : ${applicable.ouverture.unites} x ${R.TYPES[applicable.ouverture.type].court} (${O.html(applicable.ouverture.fabricant)}), posé le ${O.date(d.pose.installeeLe)}. Ouverte le ${O.dateHeure(s.ouverteLe)} par ${O.html(s.par)}.</small>
              <div style="margin-top:6px">${couverture}</div></div>
            <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">
              ${C.etat(s.statut + (s.visiteLe ? " le " + O.dateHeure(s.visiteLe) : ""), s.statut === "réglée" ? "ok" : "surveiller")}
              ${s.statut === "à planifier" ? `<button class="bouton petit" type="button" data-visite="${d.id}|${s.no}">Planifier la visite</button>` : ""}
              ${s.statut === "visite planifiée" ? `<button class="bouton petit" type="button" data-regler="${d.id}|${s.no}">Marquer réglée</button>` : ""}
            </div></div>`;
        }).join("")}
      </section>
      <section class="carte verre c4">
        <h2>Durées appliquées</h2>
        <p class="sous">Calculées à partir de la date de pose.</p>
        <div class="rang"><div class="quoi"><strong>Unités scellées</strong><small>10 ans</small></div></div>
        <div class="rang"><div class="quoi"><strong>Quincaillerie</strong><small>1 an</small></div></div>
        <div class="rang"><div class="quoi"><strong>Installation</strong><small>5 ans si posée par Delisle</small></div></div>
        <p class="sous espace-haut">${installes.length} dossier${installes.length > 1 ? "s" : ""} installé${installes.length > 1 ? "s" : ""} dans la démo.</p>
      </section>
    </div>`;

  function apres(racine) {
    racine.querySelectorAll("[data-visite]").forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        const m = bouton.dataset.visite.split("|");
        A.planifierVisiteService(m[0], m[1], O.decalerJours(4, 13));
        window.App.rafraichir();
      });
    });
    racine.querySelectorAll("[data-regler]").forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        const m = bouton.dataset.regler.split("|");
        A.reglerService(m[0], m[1]);
        window.App.rafraichir();
      });
    });
  }

  return { titre: "Service et garanties", chemin: "Après-vente / Service et garanties", html: html, apres: apres };
};

window.Vues.entretien = function () {
  const O = window.Outils;
  const C = window.Composants;
  const R = window.Regles;
  const A = window.Actions;
  const etat = window.Stockage.charger();
  const rappels = [];
  etat.dossiers.forEach(function (d) {
    R.rappelsEntretien(d).forEach(function (r) { rappels.push({ rappel: r, dossier: d }); });
  });
  rappels.sort(function (a, b) { return a.rappel.quand < b.rappel.quand ? -1 : 1; });
  const aVenir = rappels.filter(function (x) { return !x.rappel.etat.startsWith("envoyé"); });

  const html = `
    ${C.entete({
      nom: "Entretien",
      phrase: `${aVenir.length} rappels d'entretien générés depuis les dossiers installés.`,
      complement: "Finition au printemps et à l'automne, inspection annuelle à la date de pose. Rien n'est saisi à la main.",
    })}
    <section class="carte verre">
      ${rappels.length === 0 ? `<p class="vide">Aucun dossier installé.</p>` : rappels.map(function (x) {
        const r = x.rappel;
        const genre = r.etat === "en retard" ? "probleme" : (r.etat === "à envoyer" ? "surveiller" : (r.etat.startsWith("envoyé") ? "ok" : ""));
        return `<div class="rang"><div class="quoi"><strong>${O.html(r.nom)}, ${O.date(r.quand)}</strong><small><a href="#/dossier/${x.dossier.id}/apres-vente">${x.dossier.id}</a>, ${O.html(x.dossier.client.nom)} : ${O.html(r.quoi)}</small></div>
          ${C.etat(r.etat, genre)}
          ${r.etat.startsWith("envoyé") ? "" : `<button class="bouton petit" type="button" data-envoyer="${x.dossier.id}|${r.cle}|${O.html(r.nom)}">Envoyer maintenant</button>`}</div>`;
      }).join("")}
    </section>`;

  function apres(racine) {
    racine.querySelectorAll("[data-envoyer]").forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        const m = bouton.dataset.envoyer.split("|");
        A.envoyerRappel(m[0], m[1], m[2]);
        C.notifier("Rappel envoyé au client (simulé).");
        window.App.rafraichir();
      });
    });
  }

  return { titre: "Entretien", chemin: "Après-vente / Entretien", html: html, apres: apres };
};
