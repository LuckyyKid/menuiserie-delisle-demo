// Production : tableau vivant (statut par étape, charge de l'atelier, poses par territoire),
// l'atelier (ordres maison et commandes Lepage) et la livraison et pose.

window.Vues.production = function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const etat = window.Stockage.charger();
  const dossiers = etat.dossiers;
  const charge = R.chargeAtelier(dossiers);
  const pourcent = Math.round(charge.semaines * 100);
  const colonnes = ["demande-recue", "releve-fait", "dessin-a-approuver", "pret-a-produire", "en-fabrication", "en-commande", "pose-planifiee"];
  const actifs = dossiers.filter(function (d) { return colonnes.includes(d.statut); });

  const parTerritoire = R.TERRITOIRES.map(function (t) {
    const nombre = dossiers.filter(function (d) { return d.pose && !d.pose.installeeLe && d.client.territoire === t; }).length;
    const aVenir = dossiers.filter(function (d) { return !d.pose && d.client.territoire === t && R.rangStatut(d.statut) >= R.rangStatut("pret-a-produire") && d.statut !== "close" && d.statut !== "installee"; }).length;
    return { territoire: t, planifiees: nombre, aPlanifier: aVenir };
  });
  const maxTerritoire = Math.max(1, ...parTerritoire.map(function (t) { return t.planifiees + t.aPlanifier; }));

  const html = `
    ${C.entete({
      nom: "Tableau de production",
      phrase: `${actifs.length} dossiers en cours, atelier chargé à ${pourcent} % d'une semaine.`,
      complement: "Le tableau se met à jour avec chaque action du bureau, de l'atelier et de la pose.",
      actions: `<a class="bouton principal" href="#/atelier">Ouvrir l'atelier</a>`,
    })}
    <section class="carte verre" style="margin-bottom:14px">
      <div class="colonnes">${colonnes.map(function (cle) {
        const ici = actifs.filter(function (d) { return d.statut === cle; });
        return `<div class="colonne verre"><h3>${R.nomStatut(cle)} <span>${ici.length}</span></h3>
          ${ici.map(function (d) {
            return `<a class="fiche-mini" href="#/dossier/${d.id}"><strong>${O.html(d.client.nom)}</strong><small>${d.id}</small><small>${O.html(C.resumeOuvertures(d, etat.base))}</small><small>${O.html(d.client.territoire)}</small></a>`;
          }).join("") || `<small class="texte-doux">Aucun</small>`}
        </div>`;
      }).join("")}</div>
    </section>
    <div class="grille">
      <section class="carte avant c5">
        <h2>Charge de l'atelier</h2>
        <span class="chiffre">${Math.round(charge.heures)} h</span>
        <div class="jauge"><i style="width:${Math.min(100, pourcent)}%"></i></div>
        <small>${pourcent} % de ${charge.capacite} h par semaine : bons de travail restants et dossiers prêts à produire, fabrication maison seulement.</small>
      </section>
      <section class="carte verre c7">
        <h2>Poses par territoire</h2>
        <p class="sous">Planifiées et à planifier (produits prêts ou en route).</p>
        <div class="barres">${parTerritoire.map(function (t) {
          const total = t.planifiees + t.aPlanifier;
          return `<div class="barre-ligne"><span>${t.territoire}</span><div class="jauge"><i style="width:${(total / maxTerritoire) * 100}%"></i></div><b>${total}</b></div>
            <small class="texte-doux" style="margin-top:-8px">${t.planifiees} planifiée${t.planifiees > 1 ? "s" : ""}, ${t.aPlanifier} à planifier</small>`;
        }).join("")}</div>
      </section>
    </div>`;
  return { titre: "Production", chemin: "Production / Tableau", html: html };
};

window.Vues.atelier = function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const A = window.Actions;
  const etat = window.Stockage.charger();
  const maison = etat.dossiers.filter(function (d) { return d.production && d.production.filiere === "maison" && !d.production.terminee; });
  const lepage = etat.dossiers.filter(function (d) { return d.production && d.production.filiere === "lepage" && !d.production.bonCommande.recuLe; });
  const prets = etat.dossiers.filter(function (d) { return d.statut === "pret-a-produire"; });

  const html = `
    ${C.entete({
      nom: "Atelier",
      phrase: `${maison.length} ordre${maison.length > 1 ? "s" : ""} en fabrication, ${lepage.length} commande${lepage.length > 1 ? "s" : ""} chez Lepage, ${prets.length} prêt${prets.length > 1 ? "s" : ""} à produire.`,
      complement: "Deux filières, même dossier, même suivi. Le logiciel prépare les listes et les bons ; il ne pilote aucune machine.",
    })}
    ${prets.length ? `<section class="carte verre phare" style="margin-bottom:14px"><h2>Prêts à produire</h2>
      ${prets.map(function (d) {
        return `<div class="rang"><div class="quoi"><strong>${O.html(d.client.nom)}, ${d.id}</strong><small>${O.html(C.resumeOuvertures(d, etat.base))}, version ${R.versionCourante(d).no} verrouillée, ${d.filiere === "lepage" ? "bon de commande Lepage" : "fabrication maison"}</small></div>
          <button class="bouton petit" type="button" data-convertir="${d.id}">Convertir</button></div>`;
      }).join("")}</section>` : ""}
    <div class="grille">
      <section class="carte verre c8">
        <h2>Bons de travail en cours</h2>
        ${maison.length === 0 ? `<p class="texte-doux">Aucun ordre en fabrication.</p>` : maison.map(function (d) {
          const p = d.production;
          const prochain = p.bonsTravail.find(function (b) { return !b.faitLe; });
          const faits = p.bonsTravail.filter(function (b) { return b.faitLe; }).length;
          return `<div class="rang" style="align-items:flex-start"><div class="quoi"><a href="#/dossier/${d.id}/production"><strong>${p.no}, ${O.html(d.client.nom)}</strong></a>
            <small>${O.html(C.resumeOuvertures(d, etat.base))}, version ${p.versionDessin}, ${faits} étapes sur ${p.bonsTravail.length}, fin prévue le ${O.date(p.finPrevue)}</small>
            <div class="jauge" style="margin-top:8px;max-width:320px"><i style="width:${(faits / p.bonsTravail.length) * 100}%"></i></div></div>
            ${prochain ? `<button class="bouton petit" type="button" data-bon="${d.id}|${prochain.no}">${O.html(prochain.nom)} : fait</button>` : ""}</div>`;
        }).join("")}
      </section>
      <section class="carte verre c4">
        <h2>Commandes Lepage Millwork</h2>
        ${lepage.length === 0 ? `<p class="texte-doux">Aucune commande en attente.</p>` : lepage.map(function (d) {
          const b = d.production.bonCommande;
          return `<div class="rang"><a class="quoi" href="#/dossier/${d.id}/production"><strong>${d.production.no}, ${O.html(d.client.nom)}</strong><small>${b.lignes.reduce(function (s, l) { return s + l.quantite; }, 0)} unités, arrivée prévue le ${O.date(b.livraisonPrevue)}</small></a>${b.confirmationLe ? C.etat("confirmée", "ok") : C.etat("à confirmer", "surveiller")}</div>`;
        }).join("")}
      </section>
    </div>`;

  function apres(racine) {
    racine.querySelectorAll("[data-convertir]").forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        A.convertirEnProduction(bouton.dataset.convertir);
        C.notifier("Ordre de production créé.");
        window.App.rafraichir();
      });
    });
    racine.querySelectorAll("[data-bon]").forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        const morceaux = bouton.dataset.bon.split("|");
        A.marquerBonFait(morceaux[0], Number(morceaux[1]), "Atelier");
        window.App.rafraichir();
      });
    });
  }

  return { titre: "Atelier", chemin: "Production / Atelier", html: html, apres: apres };
};

window.Vues.pose = function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const etat = window.Stockage.charger();
  const planifiees = etat.dossiers.filter(function (d) { return d.pose && !d.pose.installeeLe; })
    .sort(function (a, b) { return a.pose.posePrevue < b.pose.posePrevue ? -1 : 1; });
  const aPlanifier = etat.dossiers.filter(function (d) { return !d.pose && d.production && d.production.terminee; });
  const enAttente = etat.dossiers.filter(function (d) { return !d.pose && d.production && !d.production.terminee; });
  const installees = etat.dossiers.filter(function (d) { return d.pose && d.pose.installeeLe; });

  function lignePose(d) {
    const verification = R.verifierPose(d);
    const p = d.pose;
    let inspection = C.etat("après la livraison", "");
    if (p.livraisonFaiteLe && !p.inspection24h) inspection = C.etat("inspection des 24 h à faire", "surveiller");
    if (p.inspection24h) inspection = C.etat(`inspection faite le ${O.dateHeure(p.inspection24h.faiteLe)}`, p.inspection24h.horsDelai ? "probleme" : "ok");
    return `<div class="rang" style="align-items:flex-start">
      <div class="quoi"><a href="#/dossier/${d.id}/pose"><strong>${O.html(d.client.nom)}, ${O.html(d.client.ville)}</strong></a>
        <small>${d.id}, ${O.html(C.resumeOuvertures(d, etat.base))}. Livraison ${p.livraisonFaiteLe ? "faite le " + O.dateHeure(p.livraisonFaiteLe) : "le " + O.dateHeure(p.livraisonPrevue)}. Pose le ${O.dateHeure(p.posePrevue)}, ${O.html(p.equipe)}.</small>
        <div style="margin-top:6px;display:flex;gap:14px;flex-wrap:wrap">${inspection}${verification.permis ? C.etat(`version ${p.versionDessin} approuvée`, "ok") : C.etat(verification.raison, "probleme")}</div></div>
      <a class="bouton petit" href="#/dossier/${d.id}/pose">Ouvrir</a></div>`;
  }

  const html = `
    ${C.entete({
      nom: "Livraison et pose",
      phrase: `${planifiees.length} pose${planifiees.length > 1 ? "s" : ""} planifiée${planifiees.length > 1 ? "s" : ""}, ${aPlanifier.length} à planifier.`,
      complement: "Aucune pose n'est permise sur une version remplacée du dessin. L'inspection des 24 h suivant la livraison est horodatée.",
    })}
    <div class="grille">
      <section class="carte verre c8">
        <h2>Poses planifiées</h2>
        ${planifiees.length ? planifiees.map(lignePose).join("") : `<p class="texte-doux">Aucune pose planifiée.</p>`}
      </section>
      <div class="pile c4">
        <section class="carte verre">
          <h2>À planifier</h2>
          ${aPlanifier.length ? aPlanifier.map(function (d) { return `<div class="rang"><a class="quoi" href="#/dossier/${d.id}/pose"><strong>${O.html(d.client.nom)}</strong><small>${d.id}, prêt depuis le ${O.date(d.production.terminee)}</small></a></div>`; }).join("") : `<p class="texte-doux">Rien de prêt à poser.</p>`}
          ${enAttente.map(function (d) { return `<div class="rang"><div class="quoi"><strong>${O.html(d.client.nom)}</strong><small>${d.id}, ${d.production.filiere === "lepage" ? "en commande chez Lepage" : "en fabrication"}</small></div></div>`; }).join("")}
        </section>
        <section class="carte verre">
          <h2>Installées</h2>
          ${installees.map(function (d) { return `<div class="rang"><a class="quoi" href="#/dossier/${d.id}/apres-vente"><strong>${O.html(d.client.nom)}</strong><small>${d.id}, le ${O.date(d.pose.installeeLe)}</small></a></div>`; }).join("")}
        </section>
      </div>
    </div>`;
  return { titre: "Livraison et pose", chemin: "Production / Livraison et pose", html: html };
};
