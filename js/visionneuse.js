// Visionneuse des dessins d'atelier : afficher, agrandir, annoter d'une épingle numérotée.
// On ne dessine rien ici : les dessins viennent de l'outil de dessin de l'équipe.
// Utilisé par la fiche dossier (onglet Dessins) et par l'espace client.

window.Visionneuse = (function () {
  const O = window.Outils;
  const C = window.Composants;

  // options : version, peutAnnoter, auteur, surAnnotation(annotation) pour enregistrer.
  function monter(conteneur, options) {
    const version = options.version;
    const remplacee = version.statut === "remplacée";
    const verrouillee = Boolean(version.approbation);
    let zoom = 1;

    conteneur.innerHTML = `
      <div class="outils-vue">
        <button class="bouton petit" type="button" data-zoom="-1" aria-label="Réduire">Réduire</button>
        <button class="bouton petit" type="button" data-zoom="1" aria-label="Agrandir">Agrandir</button>
        <span class="mono texte-doux" data-niveau>100 %</span>
        <a class="bouton petit" href="${O.html(version.fichier)}" target="_blank" rel="noopener">Ouvrir le fichier</a>
        ${options.peutAnnoter && !remplacee ? `<span class="texte-doux">Cliquez sur le dessin pour ajouter une annotation.</span>` : ""}
      </div>
      <div class="visionneuse">
        <div class="visionneuse-cadre">
          <div class="visionneuse-zone">
            <img src="${O.html(version.fichier)}" alt="Dessin d'atelier, version ${version.no}">
            ${version.annotations.map(function (a, i) {
              return `<span class="epingle" style="left:${a.x}%;top:${a.y}%" title="${O.html(a.texte)}">${i + 1}</span>`;
            }).join("")}
          </div>
        </div>
        ${verrouillee && !remplacee ? `<span class="verrou">Version ${version.no} approuvée, verrouillée</span>` : ""}
        ${remplacee ? `<div class="remplacee-bandeau"><span>Version ${version.no} remplacée</span></div>` : ""}
      </div>
      <div class="espace-haut">
        ${version.annotations.length === 0 ? `<p class="texte-doux">Aucune annotation sur cette version.</p>` : version.annotations.map(function (a, i) {
          return `<div class="rang"><span class="epingle" style="position:static;margin:0">${i + 1}</span>
            <div class="quoi"><strong>${O.html(a.texte)}</strong><small>${O.html(a.auteur)}, ${O.dateHeure(a.le)}</small></div></div>`;
        }).join("")}
      </div>`;

    const zone = conteneur.querySelector(".visionneuse-zone");
    const niveau = conteneur.querySelector("[data-niveau]");
    conteneur.querySelectorAll("[data-zoom]").forEach(function (bouton) {
      bouton.addEventListener("click", function () {
        zoom = Math.max(1, Math.min(3, zoom + Number(bouton.dataset.zoom) * 0.5));
        zone.style.width = zoom * 100 + "%";
        niveau.textContent = Math.round(zoom * 100) + " %";
      });
    });

    if (!options.peutAnnoter || remplacee) {
      zone.style.cursor = "default";
      return;
    }
    zone.addEventListener("click", async function (evenement) {
      const rect = zone.getBoundingClientRect();
      const x = ((evenement.clientX - rect.left) / rect.width) * 100;
      const y = ((evenement.clientY - rect.top) / rect.height) * 100;
      const valeurs = await C.modale("Nouvelle annotation", `<label class="champ"><span>Votre remarque sur ce point du dessin</span>
        <textarea class="saisie" name="texte" rows="3" required placeholder="Ex. : le petit bois d'origine fait 7/8 po."></textarea></label>`, "Ajouter l'annotation");
      if (!valeurs) return;
      options.surAnnotation({ id: O.identifiant("A"), x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, texte: valeurs.texte.trim(), auteur: options.auteur, le: O.maintenant() });
    });
  }

  return { monter };
})();
