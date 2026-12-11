// Point d'entrée : lit l'adresse (#/dossier/OUV-2026-118/releve), choisit la vue,
// l'affiche dans la coque (menu à gauche) ou seule (espace client, relevé, soumission).
// Chaque vue est enregistrée dans window.Vues par son fichier js/vues/*.js.

window.Vues = window.Vues || {};

window.App = (function () {
  const O = window.Outils;
  const C = window.Composants;
  const S = window.Stockage;
  const R = window.Regles;

  // Adresse : nom de la vue, puis paramètres. Ex. « dossier/OUV-2026-118/estimation ».
  function lireAdresse() {
    const morceaux = window.location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    return { vue: morceaux[0] || "accueil", parametres: morceaux.slice(1) };
  }

  function aller(chemin) {
    window.location.hash = "#/" + chemin;
  }

  // Liens du menu, rangés par ce que la personne vient faire.
  function menu(vueActive) {
    const etat = S.charger();
    const aApprouver = etat.dossiers.filter(function (d) { return d.statut === "dessin-a-approuver"; }).length;
    const services = etat.dossiers.reduce(function (total, d) {
      return total + (d.apresVente || []).filter(function (s) { return s.statut !== "réglée"; }).length;
    }, 0);
    const groupes = [
      { nom: "bureau", liens: [
        ["accueil", "Accueil", "accueil", ""],
        ["demandes", "Demandes entrantes", "demandes", etat.aRecevoir.length ? String(etat.aRecevoir.length) : ""],
        ["dossiers", "Dossiers d'ouverture", "dossiers", aApprouver ? String(aApprouver) : ""],
        ["prix", "Base de prix", "prix", R.prixVieilli(etat.base) ? "vieillie" : ""],
      ] },
      { nom: "production", liens: [
        ["production", "Tableau de production", "production", ""],
        ["atelier", "Atelier", "atelier", ""],
        ["pose", "Livraison et pose", "pose", ""],
      ] },
      { nom: "après-vente", liens: [
        ["apres-vente", "Service et garanties", "service", services ? String(services) : ""],
        ["entretien", "Entretien", "entretien", ""],
      ] },
      { nom: "client", liens: [
        ["clients", "Espaces clients", "client", ""],
      ] },
    ];
    return groupes.map(function (groupe) {
      return `<p class="nav-groupe">${groupe.nom}</p>` + groupe.liens.map(function (lien) {
        const actif = lien[0] === vueActive ? "actif" : "";
        const note = lien[3] ? `<span class="nav-note">${O.html(lien[3])}</span>` : "";
        return `<a class="${actif}" href="#/${lien[0]}">${C.icone(lien[2])}<span>${lien[1]}</span>${note}</a>`;
      }).join("");
    }).join("");
  }

  function coque(vueActive, chemin, contenu) {
    return `<div class="coque">
      <aside class="menu" aria-label="Menu">
        <a class="menu-logo" href="#/accueil"><img src="img/logo-delisle.svg" alt="Menuiserie Delisle inc."></a>
        <div class="espace verre"><strong>Dossier d'ouverture</strong><small>Démo, données fictives</small></div>
        <nav class="nav">${menu(vueActive)}</nav>
        <div class="menu-bas">
          <div class="mention"><strong>Prototype indépendant créé par TDIA.</strong> Aucune connexion aux systèmes de Menuiserie Delisle. Toutes les données sont fictives et restent dans ce navigateur.
            <br><button type="button" data-reinitialiser>Réinitialiser la démo</button></div>
          <div class="personne verre"><span class="avatar">SG</span><span><strong>Sylvie Gagnon</strong><small>Bureau, soumissions (fictif)</small></span></div>
        </div>
      </aside>
      <main class="page" id="contenu">
        <div class="page-interieur">
          <div class="haut-page">
            <button class="bouton petit bouton-menu" type="button" data-ouvrir-menu aria-label="Ouvrir le menu">Menu</button>
            <span class="chemin">${chemin}</span>
            <input class="saisie recherche" type="search" placeholder="Chercher un dossier, un client" aria-label="Chercher un dossier" data-recherche>
          </div>
          ${contenu}
        </div>
      </main>
    </div>`;
  }

  function afficher() {
    const adresse = lireAdresse();
    const vue = window.Vues[adresse.vue];
    const racine = document.getElementById("app");
    document.body.classList.remove("menu-ouvert");

    if (!vue) {
      racine.innerHTML = coque("", "Page introuvable", `<div class="carte verre vide">Cette page n'existe pas. <a href="#/accueil">Retour à l'accueil</a></div>`);
      brancherCoque(racine);
      return;
    }

    let resultat;
    try {
      resultat = vue(adresse.parametres);
    } catch (erreur) {
      console.error(erreur);
      racine.innerHTML = coque("", "Erreur", `<div class="alerte"><strong>Cette page n'a pas pu s'afficher.</strong><p>${O.html(erreur.message)}</p></div>`);
      brancherCoque(racine);
      return;
    }

    document.title = (resultat.titre ? resultat.titre + " | " : "") + "Menuiserie Delisle, démo";
    if (resultat.sansCoque) {
      racine.innerHTML = resultat.html;
    } else {
      racine.innerHTML = coque(resultat.menu || adresse.vue, resultat.chemin || "", resultat.html);
      brancherCoque(racine);
    }
    if (resultat.apres) resultat.apres(racine);
    window.scrollTo(0, 0);
  }

  // Garde la position de défilement : pour les mises à jour dans la même page.
  function rafraichir() {
    const position = window.scrollY;
    afficher();
    window.scrollTo(0, position);
  }

  function brancherCoque(racine) {
    const bouton = racine.querySelector("[data-reinitialiser]");
    if (bouton) {
      bouton.addEventListener("click", async function () {
        const ok = await C.modale("Réinitialiser la démo ?", "<p>Tout ce que vous avez fait dans la démo sera effacé et les six dossiers fictifs reviendront à leur état de départ.</p>", "Réinitialiser");
        if (!ok) return;
        S.reinitialiser();
        aller("accueil");
        rafraichir();
        C.notifier("Démo réinitialisée.");
      });
    }
    const ouvrir = racine.querySelector("[data-ouvrir-menu]");
    if (ouvrir) ouvrir.addEventListener("click", function () { document.body.classList.toggle("menu-ouvert"); });

    const recherche = racine.querySelector("[data-recherche]");
    if (recherche) {
      recherche.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        aller("dossiers/" + encodeURIComponent(recherche.value.trim()));
      });
    }
  }

  window.addEventListener("hashchange", afficher);
  document.addEventListener("DOMContentLoaded", function () {
    S.charger();
    afficher();
  });

  return { aller, rafraichir };
})();
