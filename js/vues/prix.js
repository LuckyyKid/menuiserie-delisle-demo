// Base de prix datée : essences, vitrages, quincaillerie, heures par type, livraison.
// Alerte quand elle vieillit ; historique des corrections venues de la boucle estimé contre réel.

window.Vues.prix = function () {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const S = window.Stockage;
  const etat = S.charger();
  const base = etat.base;
  const vieillie = R.prixVieilli(base);
  const age = R.ageBasePrix(base);

  function ligneEditable(groupe, cle, nom, valeur, unite) {
    return `<div class="rang"><div class="quoi"><strong style="font-weight:400">${O.html(nom)}</strong></div>
      <input class="saisie" style="width:120px;text-align:right" type="number" step="0.1" data-groupe="${groupe}" data-cle="${cle}" value="${valeur}" aria-label="${O.html(nom)}">
      <span class="texte-doux" style="width:52px">${unite}</span></div>`;
  }

  const html = `
    ${C.entete({
      nom: "Base de prix",
      phrase: vieillie ? `La base de prix a ${age} jours : <span style="color:var(--probleme)">elle a vieilli.</span>` : `La base de prix est à jour : ${age} jour${age > 1 ? "s" : ""}.`,
      complement: `Mise à jour le ${O.date(base.dateMaj)}. Au-delà de ${R.JOURS_AVANT_PRIX_VIEILLI} jours, chaque estimation affiche une alerte. Tous les prix sont fictifs.`,
      actions: `<button class="bouton principal" type="button" data-enregistrer>Enregistrer et dater d'aujourd'hui</button>`,
    })}
    <div class="grille">
      <section class="carte verre c4">
        <h2>Essences</h2><p class="sous">Prix au pied-planche.</p>
        ${Object.keys(base.essences).map(function (k) { return ligneEditable("essences", k, base.essences[k].nom, base.essences[k].prixPP, "$/pi-pl"); }).join("")}
        <h2 class="espace-haut">Taux horaires</h2>
        ${ligneEditable("racine", "tauxAtelier", "Atelier", base.tauxAtelier, "$/h")}
        ${ligneEditable("racine", "tauxPose", "Pose", base.tauxPose, "$/h")}
      </section>
      <section class="carte verre c4">
        <h2>Vitrages</h2><p class="sous">Prix au pied carré vitré.</p>
        ${Object.keys(base.vitrages).map(function (k) { return ligneEditable("vitrages", k, base.vitrages[k].nom, base.vitrages[k].prixPi2, "$/pi²"); }).join("")}
        <h2 class="espace-haut">Quincaillerie</h2><p class="sous">Prix par unité.</p>
        ${Object.keys(base.quincailleries).map(function (k) { return ligneEditable("quincailleries", k, base.quincailleries[k].nom, base.quincailleries[k].prix, "$"); }).join("")}
      </section>
      <section class="carte verre c4">
        <h2>Heures par unité</h2><p class="sous">Fabrication, puis pose.</p>
        ${Object.keys(R.TYPES).map(function (k) { return ligneEditable("heuresFabrication", k, "Fabrication " + R.TYPES[k].court, base.heuresFabrication[k], "h"); }).join("")}
        ${Object.keys(R.TYPES).map(function (k) { return ligneEditable("heuresPose", k, "Pose " + R.TYPES[k].court, base.heuresPose[k], "h"); }).join("")}
      </section>
    </div>
    <section class="carte verre">
      <h2>Corrections venues des dossiers clos</h2>
      <p class="sous">La boucle estimé contre réel corrige les heures par type d'ouverture.</p>
      ${(base.historique || []).length === 0 ? `<p class="texte-doux">Aucune correction pour l'instant. Ouvrez le dossier clos <a href="#/dossier/OUV-2026-052/apres-vente">OUV-2026-052</a> pour en appliquer une.</p>` : base.historique.slice().reverse().map(function (h) {
        return `<div class="rang"><div class="quoi"><strong>${O.dateHeure(h.le)}, depuis ${O.html(h.source)}</strong><small>${h.changements.map(O.html).join(" ; ")}</small></div></div>`;
      }).join("")}
    </section>`;

  function apres(racine) {
    racine.querySelector("[data-enregistrer]").addEventListener("click", function () {
      racine.querySelectorAll("[data-groupe]").forEach(function (champ) {
        const valeur = Number(champ.value);
        if (Number.isNaN(valeur) || valeur < 0) return;
        const groupe = champ.dataset.groupe;
        const cle = champ.dataset.cle;
        if (groupe === "racine") base[cle] = valeur;
        else if (groupe === "essences") base.essences[cle].prixPP = valeur;
        else if (groupe === "vitrages") base.vitrages[cle].prixPi2 = valeur;
        else if (groupe === "quincailleries") base.quincailleries[cle].prix = valeur;
        else base[groupe][cle] = valeur;
      });
      base.dateMaj = O.maintenant();
      S.enregistrer();
      C.notifier("Base de prix enregistrée et datée d'aujourd'hui.");
      window.App.rafraichir();
    });
  }

  return { titre: "Base de prix", chemin: "Bureau / Base de prix", html: html, apres: apres };
};
