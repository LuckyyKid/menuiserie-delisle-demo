// Demandes entrantes : formulaire du site, soumission@ et info@.
// Chaque demande est lue, analysée, ses pièces jointes rattachées à un dossier d'ouverture
// créé tout seul, puis un texto de résumé part au propriétaire.

window.Traitement = (function () {
  const O = window.Outils;
  const R = window.Regles;
  const S = window.Stockage;

  // Valeurs par défaut quand la demande ne dit rien (marquées « à confirmer » dans le dossier).
  const QUINCAILLERIE_PAR_TYPE = { guillotine: "spirale", "porte-entree": "porteNoir", jumelle: "porteNoir", balcon: "porteNoir", patio: "porteNoir" };

  // Crée le dossier d'ouverture à partir d'un courriel. Rend le dossier créé.
  function traiter(courriel) {
    const etat = S.charger();
    const analyse = R.analyserDemande(courriel);
    const t = analyse.trouve;
    const type = t.type || "cremone";
    const aConfirmer = analyse.manquants.slice();
    if (!t.batiment) aConfirmer.push("bâtiment patrimonial ou neuf");

    const id = R.prochainNumero(etat.dossiers);
    const maintenant = O.maintenant();
    const dossier = {
      id: id,
      creeLe: maintenant,
      statut: "demande-recue",
      filiere: /lepage/i.test(courriel.corps) ? "lepage" : "maison",
      batiment: t.batiment || "neuf",
      repliqueIdentique: Boolean(t.repliqueIdentique),
      echeance: t.echeance || "",
      client: {
        nom: t.nom || "Client à identifier",
        telephone: t.telephone || "",
        courriel: t.courriel || "",
        adresse: t.adresse || "",
        ville: t.ville || "",
        territoire: t.territoire || "Québec",
      },
      ouvertures: [{
        id: "o1", type: type, unites: t.unites || 1,
        largeurApprox: t.largeur || O.lireSeiziemes("36"), hauteurApprox: t.hauteur || O.lireSeiziemes("60"),
        essence: t.essence || "pin", vitrage: "thermos", quincaillerie: QUINCAILLERIE_PAR_TYPE[type] || "cremoneNoire",
        cadre: "4½ po", sens: "", carrelage: "", finition: "peint-blanc", fabricant: /lepage/i.test(courriel.corps) ? "Lepage Millwork" : "Delisle",
      }],
      aConfirmer: aConfirmer,
      demande: { courrielId: courriel.id, source: courriel.boite, recuLe: courriel.recuLe, pieces: courriel.pieces, analyse: analyse, sms: null },
      releve: null,
      dessins: [],
      changeOrders: [],
      historique: [{ le: maintenant, quoi: `Dossier créé automatiquement depuis ${courriel.boite} (${courriel.pieces.length} pièce${courriel.pieces.length > 1 ? "s" : ""} jointe${courriel.pieces.length > 1 ? "s" : ""} rattachée${courriel.pieces.length > 1 ? "s" : ""}).` }],
    };
    const photoFacade = courriel.pieces.find(function (p) { return p.type === "photo"; });
    if (photoFacade) dossier.rendu = { photo: photoFacade.src, coins: [[30, 25], [70, 25], [70, 75], [30, 75]], finition: "peint-blanc" };

    dossier.demande.sms = { texte: R.texteSms(dossier), envoyeLe: maintenant, a: "Pascal Jalbert, propriétaire" };
    dossier.historique.push({ le: maintenant, quoi: "Texto de résumé envoyé au propriétaire." });
    etat.dossiers.push(dossier);
    courriel.traite = { le: maintenant, dossierId: id };
    S.enregistrer();
    return dossier;
  }

  return { traiter };
})();

window.Vues.demandes = function (parametres) {
  const O = window.Outils;
  const C = window.Composants;
  const S = window.Stockage;
  const etat = S.charger();
  const boite = etat.boite.slice().sort(function (a, b) { return a.recuLe < b.recuLe ? 1 : -1; });
  const filtre = parametres[1] || "toutes";
  const choisi = boite.find(function (c) { return c.id === parametres[0]; }) || boite[0];
  const enAttente = boite.filter(function (c) { return !c.traite; });
  const BOITES = [["toutes", "Toutes"], ["formulaire", "Formulaire du site"], ["soumission@", "soumission@"], ["info@", "info@"]];

  function etapes(courriel, nombreFaites) {
    const dossier = courriel.traite ? etat.dossiers.find(function (d) { return d.id === courriel.traite.dossierId; }) : null;
    const analyse = dossier ? dossier.demande.analyse : window.Regles.analyserDemande(courriel);
    const t = analyse.trouve;
    const lignes = [
      { titre: `Reçue dans ${courriel.boite}`, detail: O.dateHeure(courriel.recuLe) },
      {
        titre: "Lue et analysée",
        detail: `${Object.keys(t).length} renseignements trouvés` + (analyse.manquants.length ? `, à confirmer : ${analyse.manquants.join(", ")}` : ", rien à confirmer"),
      },
      { titre: `${courriel.pieces.length} pièce${courriel.pieces.length > 1 ? "s" : ""} jointe${courriel.pieces.length > 1 ? "s" : ""} classée${courriel.pieces.length > 1 ? "s" : ""} et rattachée${courriel.pieces.length > 1 ? "s" : ""}`, detail: courriel.pieces.map(function (p) { return `${p.type} : ${p.nom}`; }).join(", ") || "Aucune pièce jointe" },
      { titre: dossier ? `Dossier ${dossier.id} créé, statut « demande reçue »` : "Dossier d'ouverture à créer", detail: dossier ? `<a href="#/dossier/${dossier.id}">Ouvrir le dossier</a>` : "" },
      { titre: "Texto de résumé envoyé au propriétaire", detail: dossier ? O.dateHeure(dossier.demande.sms.envoyeLe) : "" },
    ];
    return `<ol class="traitement">${lignes.map(function (l, i) {
      return `<li class="${i < nombreFaites ? "fait" : ""}"><span class="numero">${i + 1}</span><div>${O.html(l.titre)}<small>${l.detail}</small></div></li>`;
    }).join("")}</ol>`;
  }

  function analyseHtml(courriel) {
    const dossier = courriel.traite ? etat.dossiers.find(function (d) { return d.id === courriel.traite.dossierId; }) : null;
    if (!dossier) return "";
    const t = dossier.demande.analyse.trouve;
    const R = window.Regles;
    const lignes = [
      ["Client", t.nom], ["Téléphone", t.telephone], ["Adresse", t.adresse], ["Ville", t.ville ? `${t.ville} (territoire ${t.territoire})` : ""],
      ["Type d'ouverture", t.type ? R.TYPES[t.type].nom : ""], ["Unités", t.unites], ["Dimensions", t.largeur ? `${O.pouces(t.largeur)} x ${O.pouces(t.hauteur)} (approx.)` : ""],
      ["Essence", t.essence ? etat.base.essences[t.essence].nom : ""], ["Bâtiment", t.batiment || ""], ["Réplique identique", t.repliqueIdentique ? "demandée" : ""], ["Échéance", t.echeance || ""],
    ];
    return `<dl class="analyse">${lignes.map(function (l) {
      const valeur = l[1] === undefined || l[1] === "" ? `<span style="color:var(--probleme)">à confirmer</span>` : O.html(l[1]);
      return `<dt>${l[0]}</dt><dd>${valeur}</dd>`;
    }).join("")}</dl>`;
  }

  const liste = boite.filter(function (c) { return filtre === "toutes" || c.boite === filtre; });
  const dossierChoisi = choisi && choisi.traite ? etat.dossiers.find(function (d) { return d.id === choisi.traite.dossierId; }) : null;

  const html = `
    ${C.entete({
      nom: "Demandes entrantes",
      phrase: `${boite.length} demande${boite.length > 1 ? "s" : ""} reçue${boite.length > 1 ? "s" : ""}, ${boite.length - enAttente.length} transformée${boite.length - enAttente.length > 1 ? "s" : ""} en dossier sans ressaisie.`,
      complement: etat.aRecevoir.length ? `${etat.aRecevoir.length} demande${etat.aRecevoir.length > 1 ? "s" : ""} fictive${etat.aRecevoir.length > 1 ? "s" : ""} prête${etat.aRecevoir.length > 1 ? "s" : ""} à arriver pour la démonstration. Le formulaire du site, soumission@ et info@ arrivent au même endroit.` : "Toutes les demandes fictives sont arrivées. Écrivez-en une vous-même plus bas.",
      actions: etat.aRecevoir.length ? `<button class="bouton principal" type="button" data-recevoir>Recevoir la prochaine demande</button>` : "",
    })}

    <div class="grille">
      <section class="carte verre phare c7" data-carte-traitement>
        ${choisi ? `
          <div class="carte-tete"><h2>Traitement de la demande</h2>
            <div class="a-droite">${C.etat(choisi.traite ? "traitée automatiquement" : "en attente", choisi.traite ? "ok" : "surveiller")}</div></div>
          <div class="courriel">
            <div class="courriel-tete">De <strong>${O.html(choisi.de)}</strong>, dans ${O.html(choisi.boite)}, ${O.dateHeure(choisi.recuLe)}<br>Objet : <strong>${O.html(choisi.objet)}</strong></div>
            <pre>${O.html(choisi.corps)}</pre>
            ${C.pieces(choisi.pieces)}
          </div>
          <div class="espace-haut" data-etapes>${etapes(choisi, choisi.traite ? 5 : 1)}</div>
          ${choisi.traite ? "" : `<button class="bouton espace-haut" type="button" data-traiter="${choisi.id}">Traiter maintenant</button>`}
        ` : `<p class="vide">Aucune demande reçue.</p>`}
      </section>
      <div class="pile c5">
        <section class="carte verre">
          <h2>Ce que le logiciel a compris</h2>
          <p class="sous">Les champs du dossier sont remplis à partir de la demande. Ce qui manque est marqué « à confirmer ».</p>
          ${choisi && choisi.traite ? analyseHtml(choisi) : `<p class="texte-doux">La demande n'est pas encore traitée.</p>`}
        </section>
        <section class="carte verre">
          <h2>Texto au propriétaire</h2>
          <p class="sous">Envoyé dès que le dossier est créé.</p>
          ${dossierChoisi ? C.telephoneSms(dossierChoisi.demande.sms) : `<p class="texte-doux">Aucun texto pour l'instant.</p>`}
        </section>
      </div>
    </div>

    <div class="grille">
      <section class="carte verre c8">
        <div class="carte-tete"><h2>Boîte de réception commune</h2>
          <div class="pastilles a-droite">${BOITES.map(function (b) {
            const nombre = b[0] === "toutes" ? boite.length : boite.filter(function (c) { return c.boite === b[0]; }).length;
            return `<a class="pastille ${filtre === b[0] ? "actif" : ""}" href="#/demandes/${choisi ? choisi.id : "-"}/${encodeURIComponent(b[0])}">${b[1]} <span>${nombre}</span></a>`;
          }).join("")}</div>
        </div>
        ${liste.length === 0 ? `<p class="vide">Aucune demande dans cette boîte.</p>` : liste.map(function (c) {
          return `<div class="rang">
            <a class="quoi" href="#/demandes/${c.id}/${encodeURIComponent(filtre)}"><strong>${O.html(c.objet)}</strong><small>${O.html(c.de)}, ${O.html(c.boite)}, ${O.dateHeure(c.recuLe)}, ${c.pieces.length} pièce${c.pieces.length > 1 ? "s" : ""}</small></a>
            ${c.traite ? `<a class="etat ok" href="#/dossier/${c.traite.dossierId}"><i></i>${c.traite.dossierId}</a>` : C.etat("à traiter", "surveiller")}
          </div>`;
        }).join("")}
      </section>
      <section class="carte verre c4">
        <h2>Essayer avec votre demande</h2>
        <p class="sous">Écrivez une demande comme un client. Elle passe par le même traitement.</p>
        <form data-essai class="champs" style="grid-template-columns:1fr">
          <label class="champ"><span>Arrive par</span>
            <select class="saisie" name="boite"><option value="formulaire">Formulaire du site</option><option value="soumission@">soumission@</option><option value="info@">info@</option></select></label>
          <label class="champ"><span>De</span><input class="saisie" name="de" required value="Jeanne Exemple <j.exemple@exemple.ca>"></label>
          <label class="champ"><span>Objet</span><input class="saisie" name="objet" required value="Deux guillotines pour mon duplex"></label>
          <label class="champ"><span>Message</span><textarea class="saisie" name="corps" rows="5" required>Bonjour, j'aimerais remplacer 2 fenêtres guillotine d'environ 30 x 56 dans mon duplex de 1925, 12, rue Fictive, Québec. En cèdre si possible. Mon numéro : 418 555-0199.</textarea></label>
          <label class="champ"><span>Pièces jointes (photos, croquis, plans)</span><input class="saisie" type="file" name="pieces" multiple accept="image/*,.svg" style="padding-top:8px"></label>
          <button class="bouton" type="submit">Envoyer la demande d'essai</button>
        </form>
      </section>
    </div>`;

  function apres(racine) {
    // Animation du traitement, étape par étape, puis affichage du résultat.
    function traiterAvecAnimation(courriel) {
      const zone = racine.querySelector("[data-etapes]");
      let etape = 1;
      const minuterie = setInterval(function () {
        etape++;
        if (zone) zone.innerHTML = etapes(courriel, etape);
        if (etape >= 4) {
          clearInterval(minuterie);
          const dossier = window.Traitement.traiter(courriel);
          C.notifier(`Dossier ${dossier.id} créé et texto envoyé.`);
          setTimeout(function () { window.App.aller(`demandes/${courriel.id}`); window.App.rafraichir(); }, 500);
        }
      }, 650);
    }

    const recevoir = racine.querySelector("[data-recevoir]");
    if (recevoir) {
      recevoir.addEventListener("click", function () {
        const courriel = etat.aRecevoir.shift();
        courriel.recuLe = O.maintenant();
        etat.boite.push(courriel);
        S.enregistrer();
        window.location.hash = `#/demandes/${courriel.id}`;
        setTimeout(function () {
          if (etat.reglages.traitementAutomatique) traiterAvecAnimation(courriel);
        }, 80);
      });
    }

    const bouton = racine.querySelector("[data-traiter]");
    if (bouton) bouton.addEventListener("click", function () { traiterAvecAnimation(choisi); });

    const essai = racine.querySelector("[data-essai]");
    essai.addEventListener("submit", async function (evenement) {
      evenement.preventDefault();
      const donnees = new FormData(essai);
      const fichiers = essai.querySelector("[name=pieces]").files;
      const pieces = [];
      for (const fichier of fichiers) {
        const src = await O.lireImageReduite(fichier, 1200);
        pieces.push({ id: O.identifiant("P"), nom: fichier.name, type: window.Regles.classerPiece(fichier.name), src: src });
      }
      const courriel = {
        id: O.identifiant("C"), boite: donnees.get("boite"), de: donnees.get("de"), objet: donnees.get("objet"),
        corps: donnees.get("corps"), pieces: pieces, recuLe: O.maintenant(),
      };
      etat.boite.push(courriel);
      S.enregistrer();
      window.location.hash = `#/demandes/${courriel.id}`;
      setTimeout(function () { traiterAvecAnimation(courriel); }, 80);
    });
  }

  return { titre: "Demandes entrantes", chemin: "Bureau / Demandes entrantes", html: html, apres: apres };
};
