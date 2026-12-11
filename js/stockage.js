// Stockage local de la démo : tout vit dans le navigateur (localStorage), aucune base de données.
// Appelé par les vues pour lire et enregistrer. Appelle creerDonneesDemo() au premier lancement.

window.Stockage = (function () {
  const CLE = "delisle-demo-v3";
  let etat = null;

  function charger() {
    if (etat) return etat;
    try {
      const texte = window.localStorage.getItem(CLE);
      if (texte) etat = JSON.parse(texte);
    } catch (erreur) {
      console.warn("Lecture du stockage local impossible, la démo repart des données fictives.", erreur);
    }
    if (!etat || etat.version !== 3) {
      etat = window.creerDonneesDemo();
      enregistrer();
    }
    return etat;
  }

  function enregistrer() {
    try {
      window.localStorage.setItem(CLE, JSON.stringify(etat));
    } catch (erreur) {
      // Le navigateur refuse souvent au-delà de 5 Mo (photos trop lourdes, par exemple).
      window.alert("Enregistrement impossible dans ce navigateur : " + erreur.message + ". Retirez une photo ou réinitialisez la démo.");
    }
  }

  function reinitialiser() {
    window.localStorage.removeItem(CLE);
    etat = null;
    return charger();
  }

  function dossier(id) {
    const trouve = charger().dossiers.find(function (d) { return d.id === id; });
    if (!trouve) throw new Error("Dossier introuvable : " + id);
    return trouve;
  }

  // Modifie un dossier, ajoute une ligne à son historique et enregistre.
  function modifierDossier(id, quoi, modification) {
    const cible = dossier(id);
    modification(cible);
    if (quoi) cible.historique.push({ le: window.Outils.maintenant(), quoi: quoi });
    enregistrer();
    return cible;
  }

  return { charger, enregistrer, reinitialiser, dossier, modifierDossier };
})();
