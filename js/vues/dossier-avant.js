// Onglets du début du dossier : Demande (entrée structurée), Relevé, Estimation.

(function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const S = window.Stockage;

  function options(liste, choisi) {
    return liste.map(function (o) {
      return `<option value="${O.html(o[0])}" ${o[0] === choisi ? "selected" : ""}>${O.html(o[1])}</option>`;
    }).join("");
  }

  // ---------- Onglet Demande ----------
  window.Onglets.demande = function (dossier, etat) {
    const base = etat.base;
    const verrouille = Boolean(dossier.estimationApprouvee);
    const desactive = verrouille ? "disabled" : "";
    const types = Object.keys(R.TYPES).map(function (k) { return [k, R.TYPES[k].nom]; });
    const essences = Object.keys(base.essences).map(function (k) { return [k, base.essences[k].nom]; });
    const vitrages = Object.keys(base.vitrages).map(function (k) { return [k, base.vitrages[k].nom]; });
    const quinc = Object.keys(base.quincailleries).map(function (k) { return [k, base.quincailleries[k].nom]; });
    const finitions = Object.keys(window.Rendu.FINITIONS).map(function (k) { return [k, window.Rendu.FINITIONS[k].nom]; });
    const courriel = dossier.demande.courrielId ? etat.boite.find(function (c) { return c.id === dossier.demande.courrielId; }) : null;

    function blocOuverture(o, i) {
      return `<fieldset class="carte verre" style="margin:0 0 14px;border-radius:18px" data-ouverture="${o.id}">
        <legend class="mono" style="padding:0 6px">Ouverture ${i + 1}</legend>
        <div class="champs">
          <label class="champ"><span>Type d'ouverture</span><select class="saisie" name="type" ${desactive}>${options(types, o.type)}</select></label>
          <label class="champ"><span>Nombre d'unités</span><input class="saisie" name="unites" type="number" min="1" value="${o.unites}" ${desactive}></label>
          <label class="champ"><span>Largeur approximative</span><input class="saisie" name="largeur" value="${O.pouces(o.largeurApprox).replace(" po", "")}" ${desactive}><small>En pouces, fractions au 1/16 permises</small></label>
          <label class="champ"><span>Hauteur approximative</span><input class="saisie" name="hauteur" value="${O.pouces(o.hauteurApprox).replace(" po", "")}" ${desactive}></label>
          <label class="champ"><span>Essence</span><select class="saisie" name="essence" ${desactive}>${options(essences, o.essence)}</select></label>
          <label class="champ"><span>Vitrage</span><select class="saisie" name="vitrage" ${desactive}>${options(vitrages, o.vitrage)}</select></label>
          <label class="champ"><span>Quincaillerie</span><select class="saisie" name="quincaillerie" ${desactive}>${options(quinc, o.quincaillerie)}</select></label>
          <label class="champ"><span>Cadre</span><select class="saisie" name="cadre" ${desactive}>${options([["4½ po", "Cadre 4½ po"], ["6 po", "Cadre 6 po"]], o.cadre)}</select></label>
          <label class="champ"><span>Sens d'ouverture</span><input class="saisie" name="sens" value="${O.html(o.sens)}" ${desactive} placeholder="Ex. : vers l'intérieur"></label>
          <label class="champ"><span>Carrelage</span><input class="saisie" name="carrelage" value="${O.html(o.carrelage)}" ${desactive} placeholder="Ex. : 6 sur 6"></label>
          <label class="champ"><span>Finition</span><select class="saisie" name="finition" ${desactive}>${options(finitions, o.finition)}</select></label>
          <label class="champ"><span>Fabricant</span><select class="saisie" name="fabricant" ${desactive}>${options([["Delisle", "Delisle (fabrication maison)"], ["Lepage Millwork", "Lepage Millwork"], ["Abritek", "Abritek"]], o.fabricant)}</select></label>
        </div>
      </fieldset>`;
    }

    const html = `
      <div class="grille">
        <section class="carte verre c7">
          <div class="carte-tete"><h2>Entrée structurée d'ouverture</h2>
            <div class="a-droite">${verrouille ? C.etat("verrouillée par l'approbation", "ok") : (dossier.aConfirmer && dossier.aConfirmer.length ? C.etat(`${dossier.aConfirmer.length} à confirmer`, "surveiller") : C.etat("confirmée", "ok"))}</div></div>
          ${verrouille
            ? `<div class="info" style="margin-bottom:14px">La version ${R.versionCourante(dossier).no} du dessin est approuvée : ces champs sont verrouillés. Une modification passe par un <a href="#/dossier/${dossier.id}/dessins">change order</a>, avec prix et délai ajustés.</div>`
            : (dossier.aConfirmer && dossier.aConfirmer.length ? `<div class="alerte" style="margin-bottom:14px"><strong>${dossier.aConfirmer.length} renseignement${dossier.aConfirmer.length > 1 ? "s" : ""} à confirmer avec le client</strong><p>${O.html(dossier.aConfirmer.join(", "))}. Le reste vient de la demande, sans ressaisie.</p></div>` : "")}
          <form data-structure>
            ${dossier.ouvertures.map(blocOuverture).join("")}
            <div class="champs">
              <label class="champ"><span>Bâtiment</span><select class="saisie" name="batiment" ${desactive}>${options([["patrimonial", "Patrimonial"], ["neuf", "Neuf ou rénové"]], dossier.batiment)}</select></label>
              <label class="champ"><span>Filière</span><select class="saisie" name="filiere" ${desactive}>${options([["maison", "Fabrication maison"], ["lepage", "Produit Lepage Millwork"]], dossier.filiere)}</select></label>
              <label class="champ"><span>Échéance souhaitée</span><input class="saisie" name="echeance" value="${O.html(dossier.echeance)}" ${desactive}></label>
              <label class="case" style="align-self:end;padding-bottom:10px"><input type="checkbox" name="replique" ${dossier.repliqueIdentique ? "checked" : ""} ${desactive}><span>Réplique identique</span></label>
            </div>
            ${verrouille ? "" : `<div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap"><button class="bouton" type="submit">Enregistrer et confirmer</button><button class="bouton" type="button" data-ajouter>Ajouter une ouverture</button></div>`}
          </form>
        </section>
        <div class="pile c5">
          <section class="carte verre">
            <h2>Client</h2>
            <dl class="recap" style="grid-template-columns:110px 1fr">
              <dt>Nom</dt><dd>${O.html(dossier.client.nom)}</dd>
              <dt>Téléphone</dt><dd>${O.html(dossier.client.telephone) || "à confirmer"}</dd>
              <dt>Courriel</dt><dd>${O.html(dossier.client.courriel) || "à confirmer"}</dd>
              <dt>Adresse</dt><dd>${O.html(dossier.client.adresse) || "à confirmer"}, ${O.html(dossier.client.ville)}</dd>
              <dt>Territoire</dt><dd>${O.html(dossier.client.territoire)}</dd>
            </dl>
          </section>
          <section class="carte verre">
            <h2>Demande d'origine</h2>
            <p class="sous">Reçue par ${O.html(dossier.demande.source)} le ${O.dateHeure(dossier.demande.recuLe)}. Les pièces jointes sont rattachées au dossier.</p>
            ${courriel ? `<div class="courriel"><div class="courriel-tete">Objet : <strong>${O.html(courriel.objet)}</strong></div><pre>${O.html(courriel.corps)}</pre></div>` : ""}
            ${C.pieces(dossier.demande.pieces)}
          </section>
          <section class="carte verre">
            <h2>Texto au propriétaire</h2>
            ${C.telephoneSms(dossier.demande.sms)}
          </section>
        </div>
      </div>`;

    function apres(racine) {
      const formulaire = racine.querySelector("[data-structure]");
      if (verrouille) return;

      function lireOuvertures() {
        const lues = [];
        formulaire.querySelectorAll("[data-ouverture]").forEach(function (bloc) {
          const champ = function (nom) { return bloc.querySelector(`[name=${nom}]`).value; };
          const largeur = O.lireSeiziemes(champ("largeur"));
          const hauteur = O.lireSeiziemes(champ("hauteur"));
          if (!largeur || !hauteur) throw new Error("Dimension illisible : écrivez par exemple 35 7/16.");
          lues.push({
            id: bloc.dataset.ouverture, type: champ("type"), unites: Math.max(1, Number(champ("unites")) || 1),
            largeurApprox: largeur, hauteurApprox: hauteur, essence: champ("essence"), vitrage: champ("vitrage"),
            quincaillerie: champ("quincaillerie"), cadre: champ("cadre"), sens: champ("sens"), carrelage: champ("carrelage"),
            finition: champ("finition"), fabricant: champ("fabricant"),
          });
        });
        return lues;
      }

      formulaire.addEventListener("submit", function (evenement) {
        evenement.preventDefault();
        let ouvertures;
        try {
          ouvertures = lireOuvertures();
        } catch (erreur) {
          C.notifier(erreur.message);
          return;
        }
        S.modifierDossier(dossier.id, "Entrée structurée d'ouverture confirmée par le bureau.", function (d) {
          d.ouvertures = ouvertures;
          d.batiment = formulaire.querySelector("[name=batiment]").value;
          d.filiere = formulaire.querySelector("[name=filiere]").value;
          d.echeance = formulaire.querySelector("[name=echeance]").value;
          d.repliqueIdentique = formulaire.querySelector("[name=replique]").checked;
          d.aConfirmer = [];
        });
        C.notifier("Dossier enregistré. L'estimation suit ces valeurs.");
        window.App.rafraichir();
      });

      formulaire.querySelector("[data-ajouter]").addEventListener("click", function () {
        S.modifierDossier(dossier.id, "Ouverture ajoutée au dossier.", function (d) {
          const modele = d.ouvertures[d.ouvertures.length - 1];
          const copie = JSON.parse(JSON.stringify(modele));
          copie.id = O.identifiant("o");
          copie.unites = 1;
          d.ouvertures.push(copie);
        });
        window.App.rafraichir();
      });
    }

    return { html: html, apres: apres };
  };

  // ---------- Onglet Relevé ----------
  window.Onglets.releve = function (dossier, etat) {
    if (!dossier.releve) {
      return {
        html: `<section class="carte verre vide">
          <h2>Le relevé de mesures n'est pas encore fait.</h2>
          <p>Il se fait sur place, au téléphone : mesures au 1/16 po, photos, état du cadrage, notes patrimoniales. Il remplit ensuite le dessin, l'estimation et la commande.</p>
          <a class="bouton" href="#/releve/${dossier.id}">Ouvrir le relevé mobile</a>
        </section>`,
      };
    }
    const releve = dossier.releve;
    const html = `
      <div class="grille">
        <section class="carte verre c8">
          <div class="carte-tete"><h2>Relevé de mesures</h2><div class="a-droite">${C.etat(`fait le ${O.dateHeure(releve.faitLe)} par ${releve.par}`, "ok")}</div></div>
          <div class="defile"><table class="tableau">
            <thead><tr><th>Ouverture</th><th>Demande (approx.)</th><th>Relevé</th><th class="nombre">Écart</th><th>Mur</th></tr></thead>
            <tbody>${dossier.ouvertures.map(function (o) {
              const m = releve.mesures.find(function (x) { return x.ouvertureId === o.id; });
              if (!m) return `<tr><td>${o.unites} x ${R.TYPES[o.type].court}</td><td>${O.pouces(o.largeurApprox)} x ${O.pouces(o.hauteurApprox)}</td><td colspan="3" style="color:var(--probleme)">pas encore mesurée</td></tr>`;
              const ecartL = (m.largeur - o.largeurApprox) / 16;
              const ecartH = (m.hauteur - o.hauteurApprox) / 16;
              return `<tr>
                <td>${o.unites} x ${R.TYPES[o.type].court}</td>
                <td>${O.pouces(o.largeurApprox)} x ${O.pouces(o.hauteurApprox)}</td>
                <td><strong>${O.pouces(m.largeur)} x ${O.pouces(m.hauteur)}</strong></td>
                <td class="nombre">${ecartL.toFixed(2)} po, ${ecartH.toFixed(2)} po</td>
                <td>${m.profondeurMur ? O.pouces(m.profondeurMur) : ""}</td>
              </tr>`;
            }).join("")}</tbody></table></div>
          ${releve.mesures.map(function (m) {
            const o = dossier.ouvertures.find(function (x) { return x.id === m.ouvertureId; });
            return `<div class="espace-haut">
              <dl class="recap">
                <dt>Ouverture</dt><dd>${o ? o.unites + " x " + R.TYPES[o.type].court : ""}</dd>
                <dt>Équerre</dt><dd>${O.html(m.equerre)}</dd>
                <dt>État du cadrage</dt><dd>${m.cadrage === "à corriger" ? C.etat("à corriger : fileurs de compensation ajoutés à l'estimation", "surveiller") : C.etat(m.cadrage, "ok")}</dd>
                <dt>Notes patrimoniales</dt><dd>${O.html(m.notesPatrimoniales) || "Aucune"}</dd>
              </dl>
              ${m.photos && m.photos.length ? `<div class="miniatures">${m.photos.map(function (p) { return `<a href="${O.html(p)}" target="_blank" rel="noopener"><img src="${O.html(p)}" alt="Photo du relevé"></a>`; }).join("")}</div>` : ""}
            </div>`;
          }).join("")}
        </section>
        <section class="carte verre c4">
          <h2>Ce que le relevé alimente</h2>
          <p class="sous">Les cotes ne sont saisies qu'une fois, ici.</p>
          <div class="rang"><div class="quoi"><strong>Estimation</strong><small>Bois, vitrage et fileurs calculés sur les cotes du relevé.</small></div><a class="bouton petit" href="#/dossier/${dossier.id}/estimation">Voir</a></div>
          <div class="rang"><div class="quoi"><strong>Dessin d'atelier</strong><small>Les cotes approuvées par le client sont celles du relevé.</small></div><a class="bouton petit" href="#/dossier/${dossier.id}/dessins">Voir</a></div>
          <div class="rang"><div class="quoi"><strong>${dossier.filiere === "lepage" ? "Bon de commande Lepage" : "Liste de débitage"}</strong><small>Longueurs et dimensions tirées du relevé.</small></div><a class="bouton petit" href="#/dossier/${dossier.id}/production">Voir</a></div>
          <a class="bouton espace-haut" href="#/releve/${dossier.id}">${dossier.estimationApprouvee ? "Consulter le relevé mobile" : "Reprendre le relevé"}</a>
        </section>
      </div>`;
    return { html: html };
  };

  // ---------- Onglet Estimation ----------
  window.Onglets.estimation = function (dossier, etat) {
    const base = etat.base;
    const figee = Boolean(dossier.estimationApprouvee);
    const estimation = figee ? dossier.estimationApprouvee : R.calculerEstimation(dossier, base);
    const semblables = R.dossiersSemblables(dossier, etat.dossiers);
    const vieillie = R.prixVieilli(base);
    const coApprouves = (dossier.changeOrders || []).filter(function (co) { return co.approuveLe; });

    let groupeCourant = "";
    const lignes = estimation.lignes.map(function (l) {
      let entete = "";
      if (l.groupe !== groupeCourant) {
        groupeCourant = l.groupe;
        entete = `<tr class="groupe"><td colspan="3">${O.html(l.groupe)}</td></tr>`;
      }
      return entete + `<tr><td>${O.html(l.libelle)}</td><td class="texte-doux">${O.html(l.detail)}</td><td class="nombre">${O.argentPrecis(l.montant)}</td></tr>`;
    }).join("");

    const html = `
      ${vieillie && !figee ? `<div class="alerte" style="margin-bottom:14px"><strong>Prix vieillis : la base date du ${O.date(base.dateMaj)}, il y a ${R.ageBasePrix(base)} jours.</strong><p>Au-delà de ${R.JOURS_AVANT_PRIX_VIEILLI} jours, vérifiez les prix du bois et du vitrage avant d'envoyer la soumission. <a href="#/prix">Ouvrir la base de prix</a></p></div>` : ""}
      ${estimation.sourceMesures !== "relevé" && !figee ? `<div class="info" style="margin-bottom:14px">Estimation sur les dimensions approximatives de la demande. Elle se recalcule toute seule quand le relevé est consigné.</div>` : ""}
      <div class="grille">
        <section class="carte verre c8">
          <div class="carte-tete"><h2>Estimation ligne par ligne</h2>
            <div class="a-droite">${figee ? C.etat(`figée à l'approbation, prix du ${O.date(estimation.datePrix)}`, "ok") : C.etat(`mesures : ${estimation.sourceMesures}, prix du ${O.date(estimation.datePrix)}`, vieillie ? "surveiller" : "ok")}
            <a class="bouton petit" href="#/soumission/${dossier.id}">Soumission PDF</a></div></div>
          <div class="defile"><table class="tableau">
            <thead><tr><th>Ligne</th><th>Calcul</th><th class="nombre">Montant</th></tr></thead>
            <tbody>${lignes}</tbody>
            <tfoot>
              <tr><td colspan="2">Sous-total</td><td class="nombre">${O.argentPrecis(estimation.sousTotal)}</td></tr>
              <tr><td colspan="2" class="texte-doux">TPS (5 %)</td><td class="nombre">${O.argentPrecis(estimation.tps)}</td></tr>
              <tr><td colspan="2" class="texte-doux">TVQ (9,975 %)</td><td class="nombre">${O.argentPrecis(estimation.tvq)}</td></tr>
              <tr><td colspan="2"><strong>Total de la soumission</strong></td><td class="nombre"><strong>${O.argentPrecis(estimation.total)}</strong></td></tr>
              ${coApprouves.map(function (co) { return `<tr><td colspan="2">${co.no} approuvé le ${O.date(co.approuveLe)}</td><td class="nombre">+ ${O.argentPrecis(co.prixDelta)}</td></tr>`; }).join("")}
              ${coApprouves.length ? `<tr><td colspan="2"><strong>Prix courant du dossier</strong></td><td class="nombre"><strong>${O.argentPrecis(R.prixCourant(dossier, base))}</strong></td></tr>` : ""}
            </tfoot>
          </table></div>
        </section>
        <div class="pile c4">
          <section class="carte avant">
            <h2>Dépôt à l'approbation</h2>
            <span class="chiffre">${O.argent(estimation.depot)}</span>
            <small>${Math.round(R.PART_DEPOT * 100)} % du total. ${dossier.depot ? `Payé le ${O.date(dossier.depot.payeLe)}.` : "Payé en ligne par le client quand il approuve son dessin."}</small>
          </section>
          <section class="carte verre">
            <h2>Heures prévues</h2>
            <dl class="recap" style="grid-template-columns:1fr auto">
              <dt>Fabrication en atelier</dt><dd>${estimation.heuresFabrication.toFixed(1)} h</dd>
              <dt>Pose</dt><dd>${estimation.heuresPose.toFixed(1)} h</dd>
              <dt>Matériaux</dt><dd>${O.argent(estimation.materiaux)}</dd>
            </dl>
            <p class="sous" style="margin:0">Ces chiffres serviront à la boucle estimé contre réel à la clôture.</p>
          </section>
          <section class="carte verre">
            <h2>Dossiers semblables</h2>
            <p class="sous">Même type d'ouverture, essence ou bâtiment.</p>
            ${semblables.length === 0 ? `<p class="texte-doux">Aucun dossier approuvé ne ressemble à celui-ci.</p>` : semblables.map(function (s) {
              const ecart = R.comparerEstimeReel(s.dossier);
              return `<div class="rang"><a class="quoi" href="#/dossier/${s.dossier.id}/estimation"><strong>${s.dossier.id}</strong><small>${O.html(C.resumeOuvertures(s.dossier, base))}, ${O.argent(s.dossier.estimationApprouvee.total)}${ecart ? `, fabrication réelle ${O.pourcent(ecart[0].ecart)}` : ""}</small></a></div>`;
            }).join("")}
          </section>
        </div>
      </div>`;
    return { html: html };
  };
})();
