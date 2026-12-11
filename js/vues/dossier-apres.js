// Onglets de la fin du dossier : Livraison et pose, puis Après-vente (garanties, service,
// entretien, clôture avec la boucle estimé contre réel).

window.ServiceApresVente = (function () {
  const R = window.Regles;

  // Trouve la garantie qui couvre une demande, d'après les mots de la description.
  function garantieApplicable(dossier, ouvertureId, description) {
    const garanties = R.garanties(dossier);
    const ouverture = dossier.ouvertures.find(function (o) { return o.id === ouvertureId; }) || dossier.ouvertures[0];
    const texte = description.toLowerCase();
    let element = "Installation (posée par Delisle)";
    if (/crémone|cremone|poignée|paumelle|serrure|loquet|balance|spirale|force|ferme mal/.test(texte)) element = "Quincaillerie";
    if (/buée|condensation|thermos|unité scellée|vitre|fissur/.test(texte)) element = "Unités scellées (thermos)";
    const trouvee = garanties.find(function (g) {
      const bonFabricant = element.startsWith("Installation") || g.document === `Garantie ${ouverture.fabricant}`;
      return g.element === element && bonFabricant;
    });
    return { element: element, garantie: trouvee || null, ouverture: ouverture };
  }

  return { garantieApplicable };
})();

(function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const S = window.Stockage;
  const A = window.Actions;

  // Valeur par défaut d'un champ date et heure, au format attendu par le navigateur.
  function pourChampDate(iso) {
    const d = new Date(iso);
    const deux = function (n) { return String(n).padStart(2, "0"); };
    return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}T${deux(d.getHours())}:${deux(d.getMinutes())}`;
  }

  // ---------- Onglet Livraison et pose ----------
  window.Onglets.pose = function (dossier) {
    const verification = R.verifierPose(dossier);
    const production = dossier.production;
    const pose = dossier.pose;

    if (!pose) {
      const prete = production && production.terminee;
      return {
        html: `<div class="grille"><section class="carte verre c8">
          <h2>Planifier la livraison et la pose</h2>
          <p class="sous">${verification.permis ? C.etat(verification.raison, "ok") : C.etat(verification.raison, "probleme")}</p>
          ${prete && verification.permis ? `<form data-planifier class="champs">
            <label class="champ"><span>Livraison</span><input class="saisie" type="datetime-local" name="livraison" required value="${pourChampDate(O.decalerJours(3, 8))}"></label>
            <label class="champ"><span>Pose</span><input class="saisie" type="datetime-local" name="pose" required value="${pourChampDate(O.decalerJours(5, 7, 30))}"></label>
            <label class="champ"><span>Équipe</span><select class="saisie" name="equipe"><option>Équipe de pose 1</option><option>Équipe de pose 2</option><option>Équipe Charlevoix</option></select></label>
            <div class="large"><button class="bouton" type="submit">Planifier</button></div>
          </form>` : `<p class="texte-doux">${prete ? "" : "La fabrication ou la commande Lepage doit être terminée avant de planifier."}</p>`}
        </section>
        <section class="carte verre c4"><h2>Territoire</h2><p class="sous">${O.html(dossier.client.territoire)} : ${O.html(dossier.client.ville)}.</p><a class="bouton" href="#/pose">Voir toutes les poses</a></section></div>`,
        apres: function (racine) {
          const formulaire = racine.querySelector("[data-planifier]");
          if (!formulaire) return;
          formulaire.addEventListener("submit", function (e) {
            e.preventDefault();
            try {
              A.planifierPose(dossier.id, {
                livraison: new Date(formulaire.livraison.value).toISOString(),
                pose: new Date(formulaire.pose.value).toISOString(),
                equipe: formulaire.equipe.value,
              });
            } catch (erreur) {
              C.notifier(erreur.message);
              return;
            }
            C.notifier("Livraison et pose planifiées.");
            window.App.rafraichir();
          });
        },
      };
    }

    const inspection = pose.inspection24h;
    let delaiInspection = "";
    if (inspection && pose.livraisonFaiteLe) {
      const heures = (new Date(inspection.faiteLe) - new Date(pose.livraisonFaiteLe)) / 3600000;
      delaiInspection = `${Math.floor(heures)} h ${String(Math.round((heures % 1) * 60)).padStart(2, "0")} après la livraison`;
    }

    const html = `<div class="grille">
      <section class="carte verre c8">
        <div class="carte-tete"><h2>Livraison et pose</h2><div class="a-droite">${verification.permis ? C.etat(verification.raison, "ok") : C.etat(verification.raison, "probleme")}</div></div>
        <div class="rang"><div class="quoi"><strong>Livraison</strong><small>Prévue le ${O.dateHeure(pose.livraisonPrevue)}${pose.livraisonFaiteLe ? `, faite le ${O.dateHeure(pose.livraisonFaiteLe)}` : ""}</small></div>
          ${pose.livraisonFaiteLe ? C.etat("livrée", "ok") : `<button class="bouton petit" type="button" data-livrer>Livraison faite</button>`}</div>
        <div class="rang"><div class="quoi"><strong>Inspection des 24 h</strong><small>${inspection ? `Consignée le ${O.dateHeure(inspection.faiteLe)} par ${O.html(inspection.par)}, ${delaiInspection}. ${O.html(inspection.constat)}` : (pose.livraisonFaiteLe ? "À faire dans les 24 heures suivant la livraison." : "Après la livraison.")}</small></div>
          ${inspection ? C.etat(inspection.horsDelai ? "hors délai" : "dans le délai", inspection.horsDelai ? "probleme" : "ok") : (pose.livraisonFaiteLe ? `<button class="bouton petit" type="button" data-inspection>Consigner</button>` : "")}</div>
        <div class="rang"><div class="quoi"><strong>Pose</strong><small>${O.html(pose.equipe)}, le ${O.dateHeure(pose.posePrevue)}, sur la version ${pose.versionDessin} du dessin${pose.installeeLe ? `. Installée le ${O.dateHeure(pose.installeeLe)}` : ""}</small></div>
          ${pose.installeeLe ? C.etat("installée", "ok") : `<button class="bouton petit" type="button" data-installer ${inspection && verification.permis ? "" : "disabled"}>Pose terminée</button>`}</div>
        ${pose.photosPose && pose.photosPose.length ? `<div class="miniatures espace-haut">${pose.photosPose.map(function (p) { return `<img src="${O.html(p)}" alt="Photo de pose">`; }).join("")}</div>` : ""}
      </section>
      <section class="carte verre c4">
        <h2>Règle de version</h2>
        <p class="sous">Une seule version courante est visible de tous. La pose est refusée si l'ordre de production ou la pose vise une version remplacée.</p>
        <dl class="recap" style="grid-template-columns:1fr auto">
          <dt>Version courante</dt><dd>${R.versionCourante(dossier) ? R.versionCourante(dossier).no : ""}</dd>
          <dt>Version produite</dt><dd>${production ? production.versionDessin : ""}</dd>
          <dt>Version à poser</dt><dd>${pose.versionDessin}</dd>
        </dl>
      </section>
    </div>`;

    function apres(racine) {
      const livrer = racine.querySelector("[data-livrer]");
      if (livrer) livrer.addEventListener("click", function () { A.livrer(dossier.id); window.App.rafraichir(); });

      const boutonInspection = racine.querySelector("[data-inspection]");
      if (boutonInspection) boutonInspection.addEventListener("click", async function () {
        const valeurs = await C.modale("Inspection des 24 h", `<div class="champs" style="grid-template-columns:1fr">
          <label class="champ"><span>Faite par</span><input class="saisie" name="par" required value="Julie Roy"></label>
          <label class="champ"><span>Constat</span><textarea class="saisie" name="constat" rows="3" required>Livraison conforme, aucun dommage. Unités scellées intactes.</textarea></label>
          <p class="sous">L'heure est notée automatiquement.</p></div>`, "Consigner l'inspection");
        if (!valeurs) return;
        A.consignerInspection(dossier.id, { par: valeurs.par, constat: valeurs.constat });
        window.App.rafraichir();
      });

      const boutonInstaller = racine.querySelector("[data-installer]");
      if (boutonInstaller) boutonInstaller.addEventListener("click", async function () {
        const ok = await C.modale("Pose terminée", `<p>La pose sur la version ${pose.versionDessin} est terminée. Les garanties commencent aujourd'hui et les rappels d'entretien seront générés.</p>
          <label class="champ"><span>Photos de pose (facultatif)</span><input class="saisie" type="file" name="photos" accept="image/*" multiple style="padding-top:8px"></label>`, "Confirmer la pose");
        if (!ok) return;
        try {
          A.installer(dossier.id, []);
        } catch (erreur) {
          C.notifier(erreur.message);
          return;
        }
        C.notifier("Installée. Garanties et entretien générés.");
        window.App.rafraichir();
      });
    }

    return { html: html, apres: apres };
  };

  // ---------- Onglet Après-vente ----------
  window.Onglets["apres-vente"] = function (dossier, etat) {
    if (!dossier.pose || !dossier.pose.installeeLe) {
      return { html: `<section class="carte verre vide"><h2>L'après-vente commence à la pose.</h2><p>Une fois le produit installé, ce dossier calcule les garanties, ouvre les demandes de service et prépare les rappels d'entretien, sans rien ressaisir.</p></section>` };
    }
    const garanties = R.garanties(dossier);
    const rappels = R.rappelsEntretien(dossier);
    const comparaison = R.comparerEstimeReel(dossier);
    const services = dossier.apresVente || [];
    const approuvee = R.versionApprouvee(dossier);

    const html = `
      <div class="grille">
        <section class="carte verre c8">
          <div class="carte-tete"><h2>Garanties calculées par le dossier</h2><div class="a-droite">${C.etat(`depuis la pose du ${O.date(dossier.pose.installeeLe)}`, "ok")}</div></div>
          <p class="sous">Le document de garantie vient du fabricant de chaque produit : plus besoin de chercher parmi trois PDF.</p>
          <div class="defile"><table class="tableau">
            <thead><tr><th>Document</th><th>Élément</th><th>Produits</th><th class="nombre">Durée</th><th>Jusqu'au</th><th>État</th></tr></thead>
            <tbody>${garanties.map(function (g) {
              return `<tr><td>${O.html(g.document)}</td><td>${O.html(g.element)}</td><td>${O.html(g.produits)}</td><td class="nombre">${g.duree} an${g.duree > 1 ? "s" : ""}</td><td>${O.date(g.fin)}</td><td>${g.active ? C.etat("en vigueur", "ok") : C.etat("expirée", "probleme")}</td></tr>`;
            }).join("")}</tbody>
          </table></div>
        </section>
        <section class="carte verre c4">
          <h2>Demander un service</h2>
          <p class="sous">Le produit, le dessin approuvé (version ${approuvee ? approuvee.no : ""}) et les photos de pose sont rattachés tout seuls.</p>
          <form data-service class="champs" style="grid-template-columns:1fr">
            <label class="champ"><span>Produit concerné</span><select class="saisie" name="ouverture">${dossier.ouvertures.map(function (o) {
              return `<option value="${o.id}">${o.unites} x ${R.TYPES[o.type].court} (${O.html(o.fabricant)})</option>`;
            }).join("")}</select></label>
            <label class="champ"><span>Le problème</span><textarea class="saisie" name="description" rows="3" required placeholder="Ex. : de la buée entre les vitres du salon."></textarea></label>
            <button class="bouton" type="submit">Ouvrir la demande</button>
          </form>
        </section>
      </div>

      <div class="grille">
        <section class="carte verre c6">
          <h2>Demandes de service</h2>
          ${services.length === 0 ? `<p class="texte-doux">Aucune demande pour ce dossier.</p>` : services.map(function (s) {
            const applicable = window.ServiceApresVente.garantieApplicable(dossier, s.ouvertureId, s.description);
            const couverture = applicable.garantie
              ? (applicable.garantie.active ? C.etat(`couvert : ${applicable.element}, ${applicable.garantie.document.toLowerCase()} jusqu'au ${O.date(applicable.garantie.fin)}`, "ok") : C.etat(`${applicable.element} : garantie expirée`, "probleme"))
              : C.etat("garantie à vérifier", "surveiller");
            return `<div class="rang" style="align-items:flex-start"><div class="quoi"><strong>${s.no} : ${O.html(s.description)}</strong>
              <small>Ouverte le ${O.dateHeure(s.ouverteLe)} par ${O.html(s.par)}. Produit : ${applicable.ouverture.unites} x ${R.TYPES[applicable.ouverture.type].court}, ${O.html(applicable.ouverture.fabricant)}. Dessin approuvé : <a href="#/dossier/${dossier.id}/dessins">version ${approuvee ? approuvee.no : ""}</a>. ${dossier.pose.photosPose.length} photo${dossier.pose.photosPose.length > 1 ? "s" : ""} de pose.</small>
              <div style="margin-top:6px">${couverture}</div></div>
              ${C.etat(s.statut + (s.visiteLe ? ` le ${O.date(s.visiteLe)}` : ""), s.statut === "réglée" ? "ok" : "surveiller")}</div>`;
          }).join("")}
        </section>
        <section class="carte verre c6">
          <h2>Entretien suivi</h2>
          <p class="sous">Rappels générés depuis la date de pose, l'essence et la finition.</p>
          ${rappels.slice(0, 5).map(function (r) {
            const genre = r.etat === "en retard" ? "probleme" : (r.etat === "à envoyer" ? "surveiller" : (r.etat.startsWith("envoyé") ? "ok" : ""));
            return `<div class="rang"><div class="quoi"><strong>${O.html(r.nom)}, ${O.date(r.quand)}</strong><small>${O.html(r.quoi)}</small></div>${C.etat(r.etat, genre)}</div>`;
          }).join("")}
          <a class="bouton espace-haut" href="#/entretien">Tous les rappels</a>
        </section>
      </div>

      <section class="carte verre" style="margin-bottom:14px">
        <div class="carte-tete"><h2>Clôture : estimé contre réel</h2>
          <div class="a-droite">${dossier.cloture ? C.etat(`clos le ${O.date(dossier.cloture.le)}`, "ok") : C.etat("à clore", "surveiller")}</div></div>
        ${comparaison ? `
          <div class="defile"><table class="tableau">
            <thead><tr><th>Poste</th><th class="nombre">Soumission</th><th class="nombre">Réel</th><th class="nombre">Écart</th></tr></thead>
            <tbody>${comparaison.map(function (c) {
              const format = function (v) { return c.unite === "$" ? O.argent(v) : v.toFixed(1) + " h"; };
              const genre = Math.abs(c.ecart) >= 10 ? "probleme" : (Math.abs(c.ecart) >= 5 ? "surveiller" : "ok");
              return `<tr><td>${c.nom}</td><td class="nombre">${format(c.estime)}</td><td class="nombre">${format(c.reel)}</td><td class="nombre">${C.etat(O.pourcent(c.ecart), genre)}</td></tr>`;
            }).join("")}</tbody>
          </table></div>
          ${dossier.cloture.note ? `<p class="sous espace-haut">Note de l'atelier : ${O.html(dossier.cloture.note)}</p>` : ""}
          ${dossier.cloture.baseCorrigeeLe
            ? `<div class="succes espace-haut">Base de prix corrigée le ${O.date(dossier.cloture.baseCorrigeeLe)}. <a href="#/prix">Voir la base de prix</a></div>`
            : `<button class="bouton espace-haut" type="button" data-corriger>Corriger la base de prix avec cet écart</button>`}
        ` : `<form data-cloture class="champs">
            <label class="champ"><span>Heures de fabrication réelles</span><input class="saisie" name="fab" type="number" step="0.5" required value="${dossier.estimationApprouvee ? dossier.estimationApprouvee.heuresFabrication.toFixed(1) : ""}"></label>
            <label class="champ"><span>Heures de pose réelles</span><input class="saisie" name="pose" type="number" step="0.5" required value="${dossier.estimationApprouvee ? dossier.estimationApprouvee.heuresPose.toFixed(1) : ""}"></label>
            <label class="champ"><span>Matériaux réels ($)</span><input class="saisie" name="materiaux" type="number" step="1" required value="${dossier.estimationApprouvee ? Math.round(dossier.estimationApprouvee.materiaux) : ""}"></label>
            <label class="champ large"><span>Note</span><input class="saisie" name="note" placeholder="Ce qui a pris plus ou moins de temps que prévu"></label>
            <div class="large"><button class="bouton" type="submit">Clore le dossier</button></div>
          </form>`}
      </section>`;

    function apres(racine) {
      const formulaireService = racine.querySelector("[data-service]");
      formulaireService.addEventListener("submit", function (e) {
        e.preventDefault();
        A.ouvrirService(dossier.id, { par: "le bureau", ouvertureId: formulaireService.ouverture.value, description: formulaireService.description.value.trim() });
        C.notifier("Demande de service ouverte et rattachée au dossier.");
        window.App.rafraichir();
      });

      const cloture = racine.querySelector("[data-cloture]");
      if (cloture) cloture.addEventListener("submit", function (e) {
        e.preventDefault();
        A.cloturer(dossier.id, { heuresFabrication: Number(cloture.fab.value), heuresPose: Number(cloture.pose.value), materiaux: Number(cloture.materiaux.value) }, cloture.note.value);
        C.notifier("Dossier clos. L'écart est calculé.");
        window.App.rafraichir();
      });

      const corriger = racine.querySelector("[data-corriger]");
      if (corriger) corriger.addEventListener("click", async function () {
        const ok = await C.modale("Corriger la base de prix ?", "<p>Les heures de fabrication et de pose par unité, pour les types d'ouverture de ce dossier, suivront le réel. La base de prix sera datée d'aujourd'hui.</p>", "Corriger");
        if (!ok) return;
        A.corrigerBasePrix(dossier.id);
        C.notifier("Base de prix corrigée et datée d'aujourd'hui.");
        window.App.rafraichir();
      });
    }

    return { html: html, apres: apres };
  };
})();
