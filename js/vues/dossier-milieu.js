// Onglets du milieu du dossier : Dessins (versions, annotations, rendu, change orders) et Production.

(function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const S = window.Stockage;
  const A = window.Actions;

  // Fichier d'exemple livré avec la démo pour un dossier qui n'a pas encore de dessin.
  const DESSINS_EXEMPLE = { "OUV-2026-118": "dessins/ouv-2026-118-v1.svg" };

  // ---------- Onglet Dessins ----------
  window.Onglets.dessins = function (dossier, etat, suite) {
    const courante = R.versionCourante(dossier);
    const noAffiche = suite[0] ? Number(suite[0]) : (courante ? courante.no : null);
    const affichee = dossier.dessins.find(function (v) { return v.no === noAffiche; });
    const approuvee = R.versionApprouvee(dossier);
    const coEnAttente = A.changeOrderEnAttente(dossier);
    const exemple = DESSINS_EXEMPLE[dossier.id] && dossier.dessins.length === 0 ? DESSINS_EXEMPLE[dossier.id] : null;

    const ETAT_VERSION = { "remplacée": "probleme", "à approuver": "surveiller", "verrouillée": "ok" };

    const versions = dossier.dessins.map(function (v) {
      return `<a class="pastille ${v.no === noAffiche ? "actif" : ""}" href="#/dossier/${dossier.id}/dessins/${v.no}">Version ${v.no} <span>${v.statut}</span></a>`;
    }).join("");

    const publication = coEnAttente
      ? `<section class="carte verre">
          <h2>En attente du client</h2>
          <p class="sous">Le change order ${coEnAttente.no} et sa version ${coEnAttente.versionDessin} attendent l'approbation du client. Aucune autre version ne peut être publiée avant sa réponse.</p>
          <a class="bouton" href="#/client/${dossier.id}">Voir ce que le client approuve</a>
        </section>`
      : approuvee
      ? `<section class="carte verre">
          <h2>Modifier après l'approbation</h2>
          <p class="sous">La version ${approuvee.no} est verrouillée. Toute modification devient un change order : nouvelle version, prix et délai ajustés, approuvés par le client.</p>
          <button class="bouton" type="button" data-change-order>Ouvrir un change order</button>
        </section>`
      : `<section class="carte verre">
          <h2>Publier une version</h2>
          <p class="sous">Le fichier vient de l'outil de dessin de l'équipe (image, SVG ou PDF exporté en image). ${courante ? `La version ${courante.no} sera remplacée.` : ""}</p>
          ${dossier.releve ? `
            <label class="champ"><span>Fichier du dessin d'atelier</span><input class="saisie" type="file" accept="image/*,.svg" data-fichier style="padding-top:8px"></label>
            ${exemple ? `<button class="bouton espace-haut" type="button" data-exemple>Publier le fichier reçu de l'équipe de dessin</button>` : ""}
          ` : `<p class="texte-doux">Le relevé doit être fait d'abord : les cotes du dessin viennent du relevé.</p>`}
        </section>`;

    const html = `
      ${coEnAttente ? `<div class="alerte" style="margin-bottom:14px"><strong>Change order ${coEnAttente.no} en attente du client</strong><p>${O.html(coEnAttente.description)} Prix ${O.argent(coEnAttente.prixDelta)} taxes incluses, délai ${coEnAttente.delaiJours >= 0 ? "+" : ""}${coEnAttente.delaiJours} jours. Aucune pose n'est permise tant que la version ${coEnAttente.versionDessin} n'est pas approuvée.</p></div>` : ""}
      <div class="grille">
        <section class="carte verre c8">
          <div class="carte-tete"><h2>Dessin d'atelier</h2><div class="pastilles a-droite">${versions}</div></div>
          ${affichee ? `<p class="sous">Version ${affichee.no}, publiée le ${O.dateHeure(affichee.publieLe)} par ${O.html(affichee.par)}. &nbsp;${C.etat(affichee.statut, ETAT_VERSION[affichee.statut])}${courante && affichee.no !== courante.no ? ` La version courante est la ${courante.no}.` : ""}</p><div data-visionneuse></div>`
            : `<p class="vide">Aucun dessin publié. Le dessin se fait dans l'outil habituel de l'équipe ; on publie ici le fichier, que tout le monde consulte et annote.</p>`}
        </section>
        <div class="pile c4">
          ${publication}
          ${approuvee ? `<section class="carte verre">
            <h2>Version approuvée</h2>
            <p class="sous">Version ${approuvee.no}, le ${O.dateHeure(approuvee.approbation.le)}, par ${O.html(approuvee.approbation.par)}.</p>
            <dl class="recap" style="grid-template-columns:110px 1fr">
              <dt>Cotes</dt><dd>${O.html(approuvee.approbation.recap.cotes)}</dd>
              <dt>Essence</dt><dd>${O.html(approuvee.approbation.recap.essence)}</dd>
              <dt>Quincaillerie</dt><dd>${O.html(approuvee.approbation.recap.quincaillerie)}</dd>
              <dt>Sens</dt><dd>${O.html(approuvee.approbation.recap.sens)}</dd>
              <dt>Dépôt</dt><dd>${dossier.depot ? `${O.argent(dossier.depot.montant)} payé le ${O.date(dossier.depot.payeLe)}` : "non payé"}</dd>
            </dl>
          </section>` : ""}
          ${(dossier.changeOrders || []).length ? `<section class="carte verre">
            <h2>Change orders</h2>
            ${dossier.changeOrders.map(function (co) {
              return `<div class="rang"><div class="quoi"><strong>${co.no} : ${co.prixDelta >= 0 ? "+" : ""}${O.argent(co.prixDelta)}, ${co.delaiJours >= 0 ? "+" : ""}${co.delaiJours} jours</strong><small>${O.html(co.description)} Version ${co.versionDessin}.</small></div>${co.approuveLe ? C.etat("approuvé", "ok") : C.etat("en attente", "surveiller")}</div>`;
            }).join("")}
          </section>` : ""}
        </div>
      </div>
      ${dossier.rendu ? `<div class="grille">
        <section class="carte verre c8">
          <div class="carte-tete"><h2>Rendu posé dans la photo du client</h2><div class="a-droite">${dossier.rendu.approuveLe ? C.etat(`vu et approuvé par le client le ${O.date(dossier.rendu.approuveLe)}`, "ok") : C.etat("visible dans l'espace client", "")}</div></div>
          <p class="sous">Déplacez les quatre coins sur l'ouverture de la photo. Le dessin suit l'essence, la finition, le carrelage et la quincaillerie du dossier.</p>
          <div data-rendu></div>
        </section>
        <section class="carte verre c4">
          <h2>Ce que le client voit</h2>
          <p class="sous">Dans son espace, il choisit la finition, compare avec la photo d'origine et approuve avant la fabrication.</p>
          <a class="bouton" href="#/client/${dossier.id}">Ouvrir l'espace client</a>
        </section>
      </div>` : ""}`;

    function apres(racine) {
      const zoneVision = racine.querySelector("[data-visionneuse]");
      if (zoneVision && affichee) {
        window.Visionneuse.monter(zoneVision, {
          version: affichee, peutAnnoter: true, auteur: "Sylvie Gagnon (bureau)",
          surAnnotation: function (annotation) {
            S.modifierDossier(dossier.id, `Annotation ajoutée sur la version ${affichee.no}.`, function (d) {
              d.dessins.find(function (v) { return v.no === affichee.no; }).annotations.push(annotation);
            });
            window.App.rafraichir();
          },
        });
      }

      const zoneRendu = racine.querySelector("[data-rendu]");
      if (zoneRendu) {
        const ouverture = dossier.ouvertures[0];
        window.Rendu.monter(zoneRendu, {
          photo: dossier.rendu.photo, coins: dossier.rendu.coins, modifiable: true,
          dessin: window.Rendu.fenetreSvg(ouverture, R.dimensions(dossier, ouverture), etat.base, dossier.rendu.finition),
          surCoins: function (coins) {
            S.modifierDossier(dossier.id, null, function (d) { d.rendu.coins = coins.map(function (c) { return [Math.round(c[0] * 10) / 10, Math.round(c[1] * 10) / 10]; }); });
          },
        });
      }

      function publier(fichier) {
        try {
          A.publierVersion(dossier.id, fichier, "Marc Tremblay");
        } catch (erreur) {
          C.notifier(erreur.message);
          return;
        }
        C.notifier("Version publiée. Le client peut l'approuver dans son espace.");
        window.App.aller(`dossier/${dossier.id}/dessins`);
        window.App.rafraichir();
      }
      const champFichier = racine.querySelector("[data-fichier]");
      if (champFichier) {
        champFichier.addEventListener("change", async function () {
          if (!champFichier.files[0]) return;
          publier(await O.lireImageReduite(champFichier.files[0], 1800));
        });
      }
      const boutonExemple = racine.querySelector("[data-exemple]");
      if (boutonExemple) boutonExemple.addEventListener("click", function () { publier(exemple); });

      const boutonCo = racine.querySelector("[data-change-order]");
      if (boutonCo) {
        boutonCo.addEventListener("click", async function () {
          const valeurs = await C.modale("Ouvrir un change order", `
            <p class="sous">La version ${approuvee.no} sera remplacée. Le client approuve la nouvelle version avec son prix et son délai.</p>
            <div class="champs" style="grid-template-columns:1fr 1fr">
              <label class="champ large"><span>Modification demandée</span><textarea class="saisie" name="description" rows="2" required placeholder="Ex. : quincaillerie laiton au lieu du fini noir."></textarea></label>
              <label class="champ"><span>Prix avant taxes ($)</span><input class="saisie" name="prix" type="number" step="1" required value="250"></label>
              <label class="champ"><span>Délai ajouté (jours)</span><input class="saisie" name="delai" type="number" step="1" required value="3"></label>
            </div>
            <p class="sous" style="margin-top:12px">Le fichier de la nouvelle version vient de l'équipe de dessin. Pour la démo, la version courante est republiée avec la mention du change order.</p>`, "Ouvrir le change order");
          if (!valeurs) return;
          try {
            A.ouvrirChangeOrder(dossier.id, {
              description: valeurs.description.trim().replace(/\.?$/, "."), prixAvantTaxes: Number(valeurs.prix), delaiJours: Number(valeurs.delai),
              fichier: approuvee.fichier, par: "Marc Tremblay",
            });
          } catch (erreur) {
            C.notifier(erreur.message);
            return;
          }
          C.notifier("Change order ouvert. Le client doit l'approuver dans son espace.");
          window.App.aller(`dossier/${dossier.id}/dessins`);
          window.App.rafraichir();
        });
      }
    }

    return { html: html, apres: apres };
  };

  // ---------- Onglet Production ----------
  window.Onglets.production = function (dossier, etat) {
    const production = dossier.production;
    const avantProduction = R.rangStatut(dossier.statut) < R.rangStatut("pret-a-produire");

    if (!production) {
      const pret = dossier.statut === "pret-a-produire";
      return {
        html: `<section class="carte verre vide">
          <h2>${pret ? "Prêt à produire." : "La production n'est pas commencée."}</h2>
          <p>${pret
            ? (dossier.filiere === "lepage"
              ? "La conversion prépare un bon de commande structuré pour Lepage Millwork, tiré du relevé et de la version approuvée."
              : "La conversion prépare la liste de débitage et les bons de travail de l'atelier, tirés du relevé et de la version approuvée.")
            : (avantProduction ? "Il faut une version du dessin approuvée par le client et le dépôt payé." : "")}</p>
          ${pret ? `<button class="bouton" type="button" data-convertir>Convertir en ordre de production</button>` : ""}
        </section>`,
        apres: function (racine) {
          const bouton = racine.querySelector("[data-convertir]");
          if (!bouton) return;
          bouton.addEventListener("click", function () {
            try {
              A.convertirEnProduction(dossier.id);
            } catch (erreur) {
              C.notifier(erreur.message);
              return;
            }
            C.notifier("Ordre de production créé.");
            window.App.rafraichir();
          });
        },
      };
    }

    const courante = R.versionCourante(dossier);
    const decalage = courante && production.versionDessin !== courante.no;
    const enTete = `<div class="carte-tete"><h2>${production.filiere === "lepage" ? "Bon de commande" : "Ordre de production"} ${production.no}</h2>
      <div class="a-droite">${decalage ? C.etat(`vise la version ${production.versionDessin}, remplacée`, "probleme") : C.etat(`version ${production.versionDessin} approuvée`, "ok")}</div></div>
      <p class="sous">Créé le ${O.dateHeure(production.creeLe)}. Le logiciel prépare les documents ; il ne pilote aucune machine.</p>`;

    if (production.filiere === "lepage") {
      const bon = production.bonCommande;
      const total = bon.lignes.reduce(function (somme, l) { return somme + l.prixUnitaire * l.quantite; }, 0);
      return {
        html: `<div class="grille">
          <section class="carte verre c8">
            ${enTete}
            <div class="defile"><table class="tableau">
              <thead><tr><th>Code</th><th>Produit</th><th class="nombre">Qté</th><th>Dimensions (relevé)</th><th>Options</th><th class="nombre">Prix fournisseur</th></tr></thead>
              <tbody>${bon.lignes.map(function (l) {
                return `<tr><td class="mono">${O.html(l.code)}</td><td>${O.html(l.description)}</td><td class="nombre">${l.quantite}</td>
                  <td>${O.pouces(l.largeur)} x ${O.pouces(l.hauteur)}</td>
                  <td>${O.html(l.essence)} ; ${O.html(l.vitrage)} ; ${O.html(l.quincaillerie)} ; sens : ${O.html(l.sens)} ; carrelage : ${O.html(l.carrelage)}</td>
                  <td class="nombre">${O.argentPrecis(l.prixUnitaire)}</td></tr>`;
              }).join("")}</tbody>
              <tfoot><tr><td colspan="5">Total fournisseur avant taxes (prix fictifs)</td><td class="nombre">${O.argentPrecis(total)}</td></tr></tfoot>
            </table></div>
          </section>
          <section class="carte verre c4">
            <h2>Suivi de la commande</h2>
            <div class="rang"><div class="quoi"><strong>Envoyé à Lepage Millwork</strong><small>${O.dateHeure(bon.envoyeLe)}</small></div>${C.etat("fait", "ok")}</div>
            <div class="rang"><div class="quoi"><strong>Confirmation du fournisseur</strong><small>${bon.confirmationLe ? `${O.html(bon.noConfirmation)}, ${O.dateHeure(bon.confirmationLe)}` : "en attente"}</small></div>${bon.confirmationLe ? C.etat("reçue", "ok") : `<button class="bouton petit" type="button" data-confirmation>Consigner</button>`}</div>
            <div class="rang"><div class="quoi"><strong>Livraison prévue à l'entrepôt</strong><small>${O.date(bon.livraisonPrevue)}</small></div></div>
            <div class="rang"><div class="quoi"><strong>Reçu et vérifié</strong><small>${bon.recuLe ? O.dateHeure(bon.recuLe) : "pas encore"}</small></div>${bon.recuLe ? C.etat("reçu", "ok") : `<button class="bouton petit" type="button" data-recu ${bon.confirmationLe ? "" : "disabled"}>Marquer reçu</button>`}</div>
            <p class="sous espace-haut">Même dossier, même suivi que la fabrication maison : le client voit « en commande chez Lepage ».</p>
          </section>
        </div>`,
        apres: function (racine) {
          const confirmation = racine.querySelector("[data-confirmation]");
          if (confirmation) confirmation.addEventListener("click", async function () {
            const valeurs = await C.modale("Confirmation de Lepage Millwork", `<label class="champ"><span>Numéro de confirmation</span><input class="saisie" name="no" required value="LPM-${Math.floor(80000 + Math.random() * 9999)} (fictif)"></label>`, "Consigner");
            if (!valeurs) return;
            A.consignerConfirmationLepage(dossier.id, valeurs.no);
            window.App.rafraichir();
          });
          const recu = racine.querySelector("[data-recu]");
          if (recu) recu.addEventListener("click", function () {
            A.recevoirLepage(dossier.id);
            C.notifier("Commande reçue. La pose peut être planifiée.");
            window.App.rafraichir();
          });
        },
      };
    }

    const faites = production.bonsTravail.filter(function (b) { return b.faitLe; }).length;
    return {
      html: `<div class="grille">
        <section class="carte verre c7">
          ${enTete}
          <h3 style="font-size:15px;margin:6px 0 8px">Liste de débitage</h3>
          <div class="defile"><table class="tableau">
            <thead><tr><th>Ouverture</th><th>Pièce</th><th>Section (po)</th><th>Longueur</th><th class="nombre">Qté</th><th>Essence</th></tr></thead>
            <tbody>${production.listeDebitage.map(function (p) {
              return `<tr><td>${O.html(p.ouverture)}</td><td>${O.html(p.piece)}</td><td class="mono">${O.html(p.section)}</td><td>${O.pouces(p.longueur)}</td><td class="nombre">${p.quantite}</td><td>${O.html(etat.base.essences[p.essence].nom)}</td></tr>`;
            }).join("")}</tbody>
          </table></div>
          <p class="sous espace-haut">Longueurs tirées du relevé, avec 1 po de surlongueur pour la coupe.</p>
        </section>
        <section class="carte verre c5">
          <h2>Bons de travail</h2>
          <p class="sous">${faites} sur ${production.bonsTravail.length} terminés${production.finPrevue ? `, fin prévue le ${O.date(production.finPrevue)}` : ""}.</p>
          ${production.bonsTravail.map(function (b) {
            return `<div class="rang"><div class="quoi"><strong>${b.no}. ${O.html(b.nom)}</strong><small>${b.heuresPrevues} h prévues${b.faitLe ? `, fait le ${O.date(b.faitLe)} (${O.html(b.par)})` : ""}</small></div>
              ${b.faitLe ? C.etat("fait", "ok") : `<button class="bouton petit" type="button" data-bon="${b.no}">Marquer fait</button>`}</div>`;
          }).join("")}
          ${production.terminee ? `<div class="succes espace-haut">Fabrication terminée le ${O.date(production.terminee)}. <a href="#/pose">Planifier la livraison et la pose</a></div>` : ""}
        </section>
      </div>`,
      apres: function (racine) {
        racine.querySelectorAll("[data-bon]").forEach(function (bouton) {
          bouton.addEventListener("click", function () {
            A.marquerBonFait(dossier.id, Number(bouton.dataset.bon), "Atelier");
            window.App.rafraichir();
          });
        });
      },
    };
  };
})();
