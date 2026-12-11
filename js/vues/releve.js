// Relevé de mesures mobile : fait chez le client, au téléphone.
// Mesures au 1/16 po, photos, équerre, état du cadrage, notes patrimoniales.
// Enregistré dans le dossier, il alimente le dessin, l'estimation et la commande.

window.Vues.releve = function (parametres) {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const S = window.Stockage;
  const dossier = S.dossier(parametres[0]);
  const verrouille = Boolean(dossier.estimationApprouvee);
  const existant = dossier.releve || { mesures: [] };
  // Photos ajoutées pendant la saisie, par ouverture (gardées en mémoire jusqu'à l'enregistrement)
  const photos = {};

  function mesureDe(ouverture) {
    return existant.mesures.find(function (m) { return m.ouvertureId === ouverture.id; }) || {};
  }

  function radios(nom, valeurs, choisi) {
    return `<div class="radios">${valeurs.map(function (v) {
      return `<label><input type="radio" name="${nom}" value="${O.html(v)}" ${v === choisi ? "checked" : ""} ${verrouille ? "disabled" : ""}><span>${O.html(v)}</span></label>`;
    }).join("")}</div>`;
  }

  const blocs = dossier.ouvertures.map(function (o, i) {
    const m = mesureDe(o);
    photos[o.id] = (m.photos || []).slice();
    const equerreOk = !m.equerre || m.equerre === "D'équerre";
    return `<section class="carte verre" data-ouverture="${o.id}">
      <h2>Ouverture ${i + 1} : ${o.unites} x ${R.TYPES[o.type].court}</h2>
      <p class="sous">Demande : environ ${O.pouces(o.largeurApprox)} x ${O.pouces(o.hauteurApprox)}, ${O.html(o.sens || "sens à confirmer")}.</p>
      <div class="champs" style="grid-template-columns:1fr 1fr">
        <label class="champ"><span>Largeur</span><input class="saisie mesure-saisie" name="largeur" inputmode="decimal" value="${m.largeur ? O.pouces(m.largeur).replace(" po", "") : ""}" placeholder="35 7/16" ${verrouille ? "disabled" : ""}><small class="lu" data-lu="largeur"></small></label>
        <label class="champ"><span>Hauteur</span><input class="saisie mesure-saisie" name="hauteur" inputmode="decimal" value="${m.hauteur ? O.pouces(m.hauteur).replace(" po", "") : ""}" placeholder="59 13/16" ${verrouille ? "disabled" : ""}><small class="lu" data-lu="hauteur"></small></label>
        <label class="champ"><span>Profondeur du mur</span><input class="saisie" name="profondeur" inputmode="decimal" value="${m.profondeurMur ? O.pouces(m.profondeurMur).replace(" po", "") : ""}" placeholder="18" ${verrouille ? "disabled" : ""}></label>
      </div>
      <div class="champ espace-haut"><span>Équerre</span>${radios(`equerre-${o.id}`, ["D'équerre", "Hors équerre"], equerreOk ? "D'équerre" : "Hors équerre")}
        <input class="saisie" name="equerreDetail" value="${equerreOk ? "" : O.html(m.equerre)}" placeholder="Ex. : 3/16 po sur la diagonale" ${verrouille ? "disabled" : ""}></div>
      <div class="champ espace-haut"><span>État du cadrage</span>${radios(`cadrage-${o.id}`, ["bon", "à corriger", "à refaire"], m.cadrage || "bon")}
        <small>« À corriger » ajoute des fileurs de compensation à l'estimation.</small></div>
      <label class="champ espace-haut"><span>Notes patrimoniales</span><textarea class="saisie" name="notes" rows="3" ${verrouille ? "disabled" : ""} placeholder="Profils, petits bois, verre ancien, appuis…">${O.html(m.notesPatrimoniales || "")}</textarea></label>
      <div class="champ espace-haut"><span>Photos</span>
        <div class="miniatures" data-miniatures>${photos[o.id].map(function (p) { return `<img src="${O.html(p)}" alt="Photo du relevé">`; }).join("")}</div>
        ${verrouille ? "" : `<input class="saisie" type="file" accept="image/*" capture="environment" multiple data-photos style="padding-top:8px">`}</div>
    </section>`;
  }).join("");

  const html = `
    <header class="client-haut"><a href="#/dossier/${dossier.id}/releve"><img src="img/logo-delisle.svg" alt="Menuiserie Delisle inc."></a>
      <div class="a-droite">Relevé de mesures<br><strong>${dossier.id}</strong></div></header>
    <main class="client-page releve-mobile">
      <p class="entete-nom">${O.html(dossier.client.nom)}, ${O.html(dossier.client.adresse)} ${O.html(dossier.client.ville)}</p>
      <h1 style="font-size:28px;font-weight:300;letter-spacing:-0.03em;margin:8px 0 6px">${dossier.releve ? "Relevé consigné le " + O.date(dossier.releve.faitLe) : "Relevé à faire sur place"}</h1>
      <p class="texte-doux" style="margin:0 0 16px">Mesures au 1/16 po : écrivez « 35 7/16 » ou « 35-7/16 ». Elles iront au dessin, à l'estimation et à la commande.</p>
      ${verrouille ? `<div class="info" style="margin-bottom:12px">Le dessin est approuvé : le relevé est verrouillé et se consulte seulement.</div>` : ""}
      <form data-releve>
        ${blocs}
        <section class="carte verre">
          <label class="champ"><span>Relevé fait par</span><input class="saisie" name="par" value="${O.html(existant.par || "Marc Tremblay")}" ${verrouille ? "disabled" : ""}></label>
          <p class="erreur" data-erreur hidden></p>
          ${verrouille ? "" : `<button class="bouton principal" type="submit" style="width:100%;margin-top:14px;height:50px">Consigner le relevé</button>`}
          <a class="bouton" href="#/dossier/${dossier.id}/releve" style="width:100%;margin-top:10px">Retour au dossier</a>
        </section>
      </form>
    </main>
    <p class="client-mention">Prototype indépendant créé par TDIA. Aucune connexion aux systèmes de Menuiserie Delisle. Données fictives.</p>`;

  function apres(racine) {
    const formulaire = racine.querySelector("[data-releve]");

    // Affiche ce que le logiciel a compris de chaque mesure, pendant la saisie
    racine.querySelectorAll("[data-ouverture]").forEach(function (bloc) {
      ["largeur", "hauteur"].forEach(function (nom) {
        const champ = bloc.querySelector(`[name=${nom}]`);
        const lu = bloc.querySelector(`[data-lu=${nom}]`);
        function lire() {
          const valeur = O.lireSeiziemes(champ.value);
          lu.textContent = champ.value.trim() === "" ? "" : (valeur ? "lu : " + O.pouces(valeur) : "mesure illisible");
          lu.style.color = valeur ? "" : "var(--probleme)";
        }
        champ.addEventListener("input", lire);
        lire();
      });

      const champPhotos = bloc.querySelector("[data-photos]");
      if (champPhotos) {
        champPhotos.addEventListener("change", async function () {
          for (const fichier of champPhotos.files) {
            photos[bloc.dataset.ouverture].push(await O.lireImageReduite(fichier, 900));
          }
          bloc.querySelector("[data-miniatures]").innerHTML = photos[bloc.dataset.ouverture].map(function (p) { return `<img src="${p}" alt="Photo du relevé">`; }).join("");
        });
      }
    });

    if (verrouille) return;
    formulaire.addEventListener("submit", function (evenement) {
      evenement.preventDefault();
      const erreur = racine.querySelector("[data-erreur]");
      const mesures = [];
      let probleme = "";
      racine.querySelectorAll("[data-ouverture]").forEach(function (bloc, i) {
        const id = bloc.dataset.ouverture;
        const largeur = O.lireSeiziemes(bloc.querySelector("[name=largeur]").value);
        const hauteur = O.lireSeiziemes(bloc.querySelector("[name=hauteur]").value);
        if (!largeur || !hauteur) probleme = `Ouverture ${i + 1} : largeur et hauteur obligatoires (ex. 35 7/16).`;
        const horsEquerre = bloc.querySelector(`[name=equerre-${id}]:checked`).value === "Hors équerre";
        mesures.push({
          ouvertureId: id, largeur: largeur, hauteur: hauteur,
          profondeurMur: O.lireSeiziemes(bloc.querySelector("[name=profondeur]").value),
          equerre: horsEquerre ? "Hors équerre : " + (bloc.querySelector("[name=equerreDetail]").value || "à préciser") : "D'équerre",
          cadrage: bloc.querySelector(`[name=cadrage-${id}]:checked`).value,
          notesPatrimoniales: bloc.querySelector("[name=notes]").value.trim(),
          photos: photos[id],
        });
      });
      if (probleme) {
        erreur.hidden = false;
        erreur.textContent = probleme;
        return;
      }
      const par = formulaire.querySelector("[name=par]").value.trim() || "Mesureur";
      S.modifierDossier(dossier.id, `Relevé de mesures consigné par ${par}. Estimation recalculée sur les cotes du relevé.`, function (d) {
        d.releve = { faitLe: O.maintenant(), par: par, mesures: mesures };
        if (d.statut === "demande-recue") d.statut = "releve-fait";
      });
      C.notifier("Relevé consigné. L'estimation suit les nouvelles cotes.");
      window.App.aller(`dossier/${dossier.id}/estimation`);
    });
  }

  return { titre: `Relevé ${dossier.id}`, sansCoque: true, html: html, apres: apres };
};
