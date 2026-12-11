// Espace client : le client suit son projet, voit le rendu de sa fenêtre dans la photo de sa façade,
// approuve une version précise de son dessin et paie son dépôt au même endroit,
// approuve un change order, puis demande un service après la pose.
// Aucun login dans la démo : l'adresse du dossier suffit.

window.Vues.clients = function () {
  const O = window.Outils;
  const C = window.Composants;
  const etat = window.Stockage.charger();
  const html = `
    ${C.entete({
      nom: "Espaces clients",
      phrase: `${etat.dossiers.length} clients suivent leur dossier en ligne.`,
      complement: "Chaque client a son espace : suivi, rendu, approbation du dessin, dépôt, change order et service après-vente. Aucun mot de passe dans la démo.",
    })}
    <section class="carte verre">
      ${etat.dossiers.map(function (d) {
        return `<div class="rang">
          <div class="quoi"><strong>${O.html(d.client.nom)}</strong><small>${d.id}, ${O.html(d.client.ville)}</small></div>
          ${C.statut(d)}
          <a class="bouton petit" href="#/client/${d.id}">Ouvrir son espace</a>
        </div>`;
      }).join("")}
    </section>`;
  return { titre: "Espaces clients", chemin: "Client / Espaces clients", html: html };
};

window.Vues.client = function (parametres) {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const S = window.Stockage;
  const A = window.Actions;
  const etat = S.charger();
  const base = etat.base;
  const dossier = S.dossier(parametres[0]);
  const courante = R.versionCourante(dossier);
  const coEnAttente = A.changeOrderEnAttente(dossier);
  const aApprouver = courante && !courante.approbation && !coEnAttente;
  const prenom = dossier.client.nom.split(" ")[0];
  const estimation = dossier.estimationApprouvee || (dossier.releve ? R.calculerEstimation(dossier, base) : null);
  const installee = dossier.pose && dossier.pose.installeeLe;

  const etapeActuelle = R.etapesClient(dossier).find(function (e) { return !e.fait; });
  const phrase = installee
    ? `Bonjour ${O.html(prenom)}, vos ouvertures sont installées.`
    : `Bonjour ${O.html(prenom)}, votre projet est à l'étape « ${O.html(etapeActuelle ? etapeActuelle.nom.toLowerCase() : "installée")} ».`;

  const ouverture = dossier.ouvertures[0];
  const dims = R.dimensions(dossier, ouverture);

  // Ce que le client approuve : la version, et ce qu'elle fixe
  const recap = `<dl class="recap">
    <dt>Version du dessin</dt><dd>${courante ? `Version ${courante.no}` : ""}</dd>
    <dt>Cotes</dt><dd>${dossier.ouvertures.map(function (o) { const d = R.dimensions(dossier, o); return `${o.unites} x ${R.TYPES[o.type].court} de ${O.pouces(d.largeur)} x ${O.pouces(d.hauteur)}`; }).join(" ; ")}</dd>
    <dt>Essence</dt><dd>${dossier.ouvertures.map(function (o) { return base.essences[o.essence].nom; }).join(", ")}</dd>
    <dt>Quincaillerie</dt><dd>${dossier.ouvertures.map(function (o) { return base.quincailleries[o.quincaillerie].nom; }).join(", ")}</dd>
    <dt>Sens d'ouverture</dt><dd>${dossier.ouvertures.map(function (o) { return O.html(o.sens || "à préciser"); }).join(", ")}</dd>
    <dt>Finition</dt><dd>${window.Rendu.FINITIONS[dossier.rendu ? dossier.rendu.finition : ouverture.finition].nom}</dd>
    ${estimation ? `<dt>Prix total</dt><dd>${O.argentPrecis(R.prixCourant(dossier, base))} taxes incluses</dd>` : ""}
  </dl>`;

  let blocAction = "";
  if (aApprouver) {
    blocAction = `<section class="carte verre c5" id="approbation">
      <h2>Approuver la version ${courante.no} et payer le dépôt</h2>
      <p class="sous">Une fois approuvée, cette version est verrouillée et part en fabrication. Toute modification ensuite devient un change order.</p>
      ${recap}
      <form data-approuver>
        <label class="case"><input type="checkbox" name="accord" required><span>J'approuve la version ${courante.no} de mon dessin : cotes, essence, quincaillerie et sens d'ouverture.</span></label>
        <div class="champs espace-haut" style="grid-template-columns:1fr 1fr">
          <label class="champ large"><span>Carte (paiement simulé)</span><input class="saisie" name="carte" value="4242 4242 4242 4242" inputmode="numeric"></label>
          <label class="champ"><span>Expiration</span><input class="saisie" name="expiration" value="12/29"></label>
          <label class="champ"><span>Code</span><input class="saisie" name="code" value="123" inputmode="numeric"></label>
        </div>
        <p class="erreur" data-erreur hidden></p>
        <button class="bouton principal espace-haut" type="submit" style="width:100%">Approuver et payer ${O.argent(R.calculerEstimation(dossier, base).depot)}</button>
        <p class="sous espace-haut">Aucune transaction réelle : la démo simule le paiement.</p>
      </form>
    </section>`;
  } else if (coEnAttente) {
    blocAction = `<section class="carte verre c5" id="approbation">
      <h2>Modification à approuver : ${coEnAttente.no}</h2>
      <p class="sous">${O.html(coEnAttente.description)}</p>
      <dl class="recap">
        <dt>Prix</dt><dd>${coEnAttente.prixDelta >= 0 ? "+" : ""}${O.argentPrecis(coEnAttente.prixDelta)} taxes incluses</dd>
        <dt>Délai</dt><dd>${coEnAttente.delaiJours >= 0 ? "+" : ""}${coEnAttente.delaiJours} jours</dd>
        <dt>Nouveau prix total</dt><dd>${O.argentPrecis(R.prixCourant(dossier, base) + coEnAttente.prixDelta)}</dd>
        <dt>Nouvelle version</dt><dd>Version ${coEnAttente.versionDessin}</dd>
      </dl>
      <button class="bouton principal" type="button" data-change-order style="width:100%">Approuver la modification</button>
    </section>`;
  } else if (courante && courante.approbation) {
    blocAction = `<section class="carte verre c5" id="approbation">
      <h2>Version ${courante.no} approuvée</h2>
      <p class="sous">Le ${O.dateHeure(courante.approbation.le)}. Elle est verrouillée.</p>
      ${recap}
      ${dossier.depot ? `<div class="succes">Dépôt de ${O.argentPrecis(dossier.depot.montant)} payé le ${O.date(dossier.depot.payeLe)}. ${O.html(dossier.depot.moyen)}.</div>` : ""}
    </section>`;
  } else {
    blocAction = `<section class="carte verre c5" id="approbation">
      <h2>Votre dessin d'atelier</h2>
      <p class="sous">${dossier.releve ? "Notre équipe prépare votre dessin à partir du relevé. Vous pourrez l'approuver ici." : "Après le relevé de mesures chez vous, nous préparons votre dessin d'atelier."}</p>
      ${estimation ? `<p>Estimation actuelle : <strong>${O.argent(estimation.total)}</strong> taxes incluses. <a href="#/soumission/${dossier.id}">Voir la soumission</a></p>` : ""}
    </section>`;
  }

  // Dates à venir
  const dates = [];
  if (dossier.production && dossier.production.finPrevue && !dossier.production.terminee) dates.push(["Fin de fabrication prévue", O.date(dossier.production.finPrevue)]);
  if (dossier.production && dossier.production.bonCommande && !dossier.production.bonCommande.recuLe) dates.push(["Arrivée de Lepage Millwork prévue", O.date(dossier.production.bonCommande.livraisonPrevue)]);
  if (dossier.pose && !dossier.pose.livraisonFaiteLe) dates.push(["Livraison", O.dateHeure(dossier.pose.livraisonPrevue)]);
  if (dossier.pose && !dossier.pose.installeeLe) dates.push(["Pose", `${O.dateHeure(dossier.pose.posePrevue)}, ${O.html(dossier.pose.equipe)}`]);

  const garanties = R.garanties(dossier);
  const rappels = R.rappelsEntretien(dossier).filter(function (r) { return !r.etat.startsWith("envoyé"); }).slice(0, 3);

  const html = `
    <header class="client-haut">
      <img src="img/logo-delisle.svg" alt="Menuiserie Delisle inc.">
      <div class="a-droite">Espace client de ${O.html(dossier.client.nom)}<br><strong>${dossier.id}</strong> <a href="#/dossier/${dossier.id}">vue du bureau</a></div>
    </header>
    <main class="client-page">
      ${C.entete({ nom: "Votre projet", phrase: phrase, complement: `${O.html(C.resumeOuvertures(dossier, base))}, ${O.html(dossier.client.adresse)}, ${O.html(dossier.client.ville)}.` })}
      <section class="carte verre" style="margin-bottom:14px">${C.etapes(dossier)}
        ${dates.length ? `<dl class="recap espace-haut" style="margin:14px 0 0">${dates.map(function (d) { return `<dt>${d[0]}</dt><dd>${d[1]}</dd>`; }).join("")}</dl>` : ""}
      </section>

      <div class="grille">
        ${dossier.rendu ? `<section class="carte verre c7">
          <h2>Votre ${R.TYPES[ouverture.type].court} chez vous</h2>
          <p class="sous">Rendu indicatif posé dans la photo de votre façade, selon l'essence, le carrelage, la quincaillerie et la finition de votre dossier.</p>
          <div data-rendu></div>
          <div class="choix espace-haut" data-finitions>${Object.keys(window.Rendu.FINITIONS).map(function (cle) {
            const f = window.Rendu.FINITIONS[cle];
            const couleur = f.couleur || base.essences[ouverture.essence].couleur;
            const choisie = dossier.rendu.finition === cle;
            return `<button type="button" class="${choisie ? "actif" : ""}" data-finition="${cle}" ${aApprouver ? "" : "disabled"} aria-pressed="${choisie}"><i style="background:${couleur}"></i>${f.nom}</button>`;
          }).join("")}</div>
          ${aApprouver ? "" : `<p class="sous espace-haut">La finition est fixée par la version approuvée.</p>`}
        </section>` : `<section class="carte verre c7"><h2>Votre projet</h2><p class="sous">Envoyez-nous une photo de votre façade pour voir le rendu de vos ouvertures chez vous.</p></section>`}
        ${blocAction}
      </div>

      ${courante ? `<section class="carte verre" style="margin-bottom:14px">
        <h2>Dessin d'atelier, version ${courante.no}</h2>
        <p class="sous">${courante.approbation ? "Version approuvée et verrouillée." : "Cliquez sur le dessin pour poser une question ou demander une correction à un endroit précis."}</p>
        <div data-visionneuse></div>
      </section>` : ""}

      ${installee ? `<div class="grille">
        <section class="carte verre c7">
          <h2>Vos garanties</h2>
          ${garanties.map(function (g) {
            return `<div class="rang"><div class="quoi"><strong>${O.html(g.element)}</strong><small>${O.html(g.document)}, ${O.html(g.produits)}, jusqu'au ${O.date(g.fin)}</small></div>${g.active ? C.etat("en vigueur", "ok") : C.etat("expirée", "probleme")}</div>`;
          }).join("")}
          <h2 class="espace-haut">Prochain entretien</h2>
          ${rappels.map(function (r) { return `<div class="rang"><div class="quoi"><strong>${O.html(r.nom)}, ${O.date(r.quand)}</strong><small>${O.html(r.quoi)}</small></div></div>`; }).join("")}
        </section>
        <section class="carte verre c5">
          <h2>Demander un service</h2>
          <p class="sous">Votre produit, votre dessin et les photos de pose sont déjà joints à la demande.</p>
          <form data-service class="champs" style="grid-template-columns:1fr">
            <label class="champ"><span>Produit</span><select class="saisie" name="ouverture">${dossier.ouvertures.map(function (o) { return `<option value="${o.id}">${o.unites} x ${R.TYPES[o.type].court}</option>`; }).join("")}</select></label>
            <label class="champ"><span>Que se passe-t-il ?</span><textarea class="saisie" name="description" rows="3" required></textarea></label>
            <button class="bouton" type="submit">Envoyer la demande</button>
          </form>
          ${(dossier.apresVente || []).map(function (s) { return `<div class="rang"><div class="quoi"><strong>${s.no}</strong><small>${O.html(s.description)}</small></div>${C.etat(s.statut + (s.visiteLe ? " le " + O.date(s.visiteLe) : ""), s.statut === "réglée" ? "ok" : "surveiller")}</div>`; }).join("")}
        </section>
      </div>` : ""}
    </main>
    <p class="client-mention">Prototype indépendant créé par TDIA. Aucune connexion aux systèmes de Menuiserie Delisle. Données fictives, paiements simulés.</p>`;

  function apres(racine) {
    const zoneRendu = racine.querySelector("[data-rendu]");
    if (zoneRendu) {
      window.Rendu.monter(zoneRendu, {
        photo: dossier.rendu.photo, coins: dossier.rendu.coins, modifiable: false,
        dessin: window.Rendu.fenetreSvg(ouverture, dims, base, dossier.rendu.finition),
      });
    }
    racine.querySelectorAll("[data-finition]").forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        S.modifierDossier(dossier.id, null, function (d) {
          d.rendu.finition = bouton.dataset.finition;
          d.ouvertures.forEach(function (o) { o.finition = bouton.dataset.finition; });
        });
        window.App.rafraichir();
      });
    });

    const zoneVision = racine.querySelector("[data-visionneuse]");
    if (zoneVision) {
      window.Visionneuse.monter(zoneVision, {
        version: courante, peutAnnoter: !courante.approbation, auteur: `${dossier.client.nom} (client)`,
        surAnnotation: function (annotation) {
          S.modifierDossier(dossier.id, `Annotation du client sur la version ${courante.no}.`, function (d) {
            R.versionCourante(d).annotations.push(annotation);
          });
          window.App.rafraichir();
        },
      });
    }

    const approuver = racine.querySelector("[data-approuver]");
    if (approuver) approuver.addEventListener("submit", function (e) {
      e.preventDefault();
      const erreur = racine.querySelector("[data-erreur]");
      if (!approuver.accord.checked) {
        erreur.hidden = false;
        erreur.textContent = "Cochez la case pour approuver la version.";
        return;
      }
      const chiffres = approuver.carte.value.replace(/\D/g, "");
      try {
        A.approuverEtPayer(dossier.id, courante.no, `Carte se terminant par ${chiffres.slice(-4)} (paiement simulé)`);
      } catch (erreurAction) {
        erreur.hidden = false;
        erreur.textContent = erreurAction.message;
        return;
      }
      C.notifier("Merci ! Votre dessin est approuvé et votre dépôt est payé.");
      window.App.rafraichir();
    });

    const boutonCo = racine.querySelector("[data-change-order]");
    if (boutonCo) boutonCo.addEventListener("click", function () {
      A.approuverChangeOrder(dossier.id);
      C.notifier("Modification approuvée. Le prix et le délai sont ajustés.");
      window.App.rafraichir();
    });

    const service = racine.querySelector("[data-service]");
    if (service) service.addEventListener("submit", function (e) {
      e.preventDefault();
      A.ouvrirService(dossier.id, { par: `${dossier.client.nom}, dans son espace client`, ouvertureId: service.ouverture.value, description: service.description.value.trim() });
      C.notifier("Demande envoyée. Elle est rattachée à votre dossier.");
      window.App.rafraichir();
    });
  }

  return { titre: `Espace client ${dossier.id}`, sansCoque: true, html: html, apres: apres };
};
