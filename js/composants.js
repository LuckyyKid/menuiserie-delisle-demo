// Morceaux d'interface communs : statut d'un dossier, en-tête de page, pièces jointes,
// étapes du suivi, fenêtre de confirmation, petite notification.
// Chaque fonction rend du HTML (texte) ; les vues l'assemblent. Utilisé par js/vues/*.js.

window.Composants = (function () {
  const O = window.Outils;
  const R = window.Regles;

  // Couleur du point selon l'étape : ambre quand on attend quelqu'un, vert quand c'est fait.
  const COULEUR_STATUT = {
    "demande-recue": "surveiller",
    "releve-fait": "marque",
    "dessin-a-approuver": "surveiller",
    "pret-a-produire": "marque",
    "en-fabrication": "marque",
    "en-commande": "marque",
    "pose-planifiee": "marque",
    "installee": "ok",
    "close": "ok",
  };

  function statut(dossier) {
    return `<span class="etat ${COULEUR_STATUT[dossier.statut] || ""}"><i></i>${O.html(R.nomStatut(dossier.statut))}</span>`;
  }

  function etat(texte, genre) {
    return `<span class="etat ${genre || ""}"><i></i>${O.html(texte)}</span>`;
  }

  // Résumé d'un dossier en une ligne : « 4 x crémone, pin »
  function resumeOuvertures(dossier, base) {
    return dossier.ouvertures.map(function (o) {
      const essence = base.essences[o.essence] ? base.essences[o.essence].nom.toLowerCase() : o.essence;
      return `${o.unites} x ${R.TYPES[o.type].court}, ${essence}`;
    }).join(" ; ");
  }

  function entete(options) {
    const actions = options.actions ? `<div class="entete-actions">${options.actions}</div>` : "";
    const complement = options.complement ? `<p>${options.complement}</p>` : "";
    return `<header class="entete">
      <div>
        <p class="entete-nom">${O.html(options.nom)}</p>
        <h1>${options.phrase}</h1>
        ${complement}
      </div>
      ${actions}
    </header>`;
  }

  function pieces(liste) {
    if (!liste || liste.length === 0) return `<p class="texte-doux">Aucune pièce jointe.</p>`;
    const NOMS = { croquis: "Croquis", photo: "Photo", plan: "Plan" };
    return `<div class="pieces">${liste.map(function (p) {
      return `<a class="piece" href="${O.html(p.src)}" target="_blank" rel="noopener">
        <img src="${O.html(p.src)}" alt="${O.html(NOMS[p.type] + " : " + p.nom)}" loading="lazy">
        <span><b>${NOMS[p.type]}</b> ${O.html(p.nom)}</span>
      </a>`;
    }).join("")}</div>`;
  }

  function etapes(dossier) {
    const liste = R.etapesClient(dossier);
    let premiereNonFaite = liste.findIndex(function (e) { return !e.fait; });
    return `<ol class="etapes">${liste.map(function (e, i) {
      let classe = e.fait ? "fait" : "";
      if (i === premiereNonFaite) classe = "ici";
      return `<li class="${classe}"><i></i><span>${O.html(e.nom)}</span></li>`;
    }).join("")}</ol>`;
  }

  function telephoneSms(sms) {
    if (!sms) return "";
    return `<div class="telephone" aria-label="Texto reçu par le propriétaire">
      <div class="telephone-ecran">
        <div class="de">Texto à ${O.html(sms.a)}</div>
        <div class="bulle">${O.html(sms.texte)}</div>
        <div class="bulle-heure">${O.dateHeure(sms.envoyeLe)}</div>
      </div>
    </div>`;
  }

  // Petite notification en bas de l'écran.
  function notifier(message) {
    const ancienne = document.querySelector(".notice");
    if (ancienne) ancienne.remove();
    const notice = document.createElement("div");
    notice.className = "notice";
    notice.setAttribute("role", "status");
    notice.textContent = message;
    document.body.appendChild(notice);
    setTimeout(function () { notice.remove(); }, 3800);
  }

  // Fenêtre modale. Rend une promesse : les valeurs du formulaire si on confirme, null sinon.
  function modale(titre, contenu, texteConfirmer) {
    return new Promise(function (resoudre) {
      const fenetre = document.createElement("dialog");
      fenetre.className = "modale";
      fenetre.innerHTML = `<form method="dialog">
        <h2>${O.html(titre)}</h2>
        <div>${contenu}</div>
        <p class="erreur" hidden></p>
        <div class="modale-actions">
          <button class="bouton" value="annuler" type="button" data-annuler>Annuler</button>
          <button class="bouton principal" value="ok" type="submit">${O.html(texteConfirmer || "Confirmer")}</button>
        </div>
      </form>`;
      document.body.appendChild(fenetre);
      const formulaire = fenetre.querySelector("form");
      fenetre.querySelector("[data-annuler]").addEventListener("click", function () { fenetre.close(); });
      formulaire.addEventListener("submit", function (evenement) {
        const obligatoires = [...formulaire.querySelectorAll("[required]")].filter(function (c) { return !c.value.trim(); });
        if (obligatoires.length) {
          evenement.preventDefault();
          const erreur = formulaire.querySelector(".erreur");
          erreur.hidden = false;
          erreur.textContent = "Il manque une information obligatoire.";
          obligatoires[0].focus();
          return;
        }
        const valeurs = {};
        new FormData(formulaire).forEach(function (valeur, cle) { valeurs[cle] = valeur; });
        valeurs.__confirme = true;
        fenetre.dataset.valeurs = JSON.stringify(valeurs);
      });
      fenetre.addEventListener("close", function () {
        const valeurs = fenetre.dataset.valeurs ? JSON.parse(fenetre.dataset.valeurs) : null;
        fenetre.remove();
        resoudre(valeurs);
      });
      fenetre.showModal();
    });
  }

  // Icônes au trait du menu (24 x 24).
  const ICONES = {
    accueil: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    demandes: '<path d="M4 5h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
    dossiers: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
    prix: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.5"/>',
    production: '<path d="M4 19V9l5 3V9l5 3V5h6v14z"/>',
    atelier: '<path d="M14 6l4 4-9 9H5v-4z"/><path d="M12 8l4 4"/>',
    pose: '<path d="M4 20h16"/><path d="M6 20V8l6-4 6 4v12"/><path d="M10 20v-6h4v6"/>',
    service: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    entretien: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    client: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  };

  function icone(nom) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[nom] || ""}</svg>`;
  }

  return { statut, etat, resumeOuvertures, entete, pieces, etapes, telephoneSms, notifier, modale, icone };
})();
