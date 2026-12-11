// Petits outils communs : dates, argent, mesures au 1/16 po, texte sûr pour le HTML.
// Utilisé par tous les autres fichiers. N'appelle rien.

window.Outils = (function () {
  const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const JOUR_MS = 24 * 60 * 60 * 1000;

  // Échappe le texte avant de le mettre dans du HTML (évite qu'un texte saisi casse la page).
  function html(texte) {
    if (texte === null || texte === undefined) return "";
    return String(texte)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Date ISO à partir d'aujourd'hui : decalerJours(-3, 9) = il y a 3 jours, à 9 h.
  function decalerJours(jours, heure, minute) {
    const date = new Date();
    date.setHours(heure === undefined ? 9 : heure, minute || 0, 0, 0);
    date.setDate(date.getDate() + jours);
    return date.toISOString();
  }

  function maintenant() {
    return new Date().toISOString();
  }

  // « 13 nov. 2026 »
  function date(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    return `${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
  }

  // « 13 nov. 2026 à 9 h 05 »
  function dateHeure(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${date(iso)} à ${d.getHours()} h ${minutes}`;
  }

  // Nombre de jours entre deux dates (positif si b est après a).
  function joursEntre(a, b) {
    const debut = new Date(a);
    const fin = new Date(b);
    debut.setHours(0, 0, 0, 0);
    fin.setHours(0, 0, 0, 0);
    return Math.round((fin - debut) / JOUR_MS);
  }

  function ajouterJours(iso, jours) {
    const d = new Date(iso);
    d.setDate(d.getDate() + jours);
    return d.toISOString();
  }

  function ajouterAnnees(iso, annees) {
    const d = new Date(iso);
    d.setFullYear(d.getFullYear() + annees);
    return d.toISOString();
  }

  // « 12 480 $ »
  function argent(montant) {
    const arrondi = Math.round(montant);
    return arrondi.toLocaleString("fr-CA") + " $";
  }

  // « 12 480,50 $ »
  function argentPrecis(montant) {
    return montant.toLocaleString("fr-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " $";
  }

  function pourcent(valeur) {
    const signe = valeur > 0 ? "+" : "";
    return signe + valeur.toLocaleString("fr-CA", { maximumFractionDigits: 1 }) + " %";
  }

  // Les mesures sont gardées en seizièmes de pouce (nombre entier) : aucune erreur d'arrondi.
  // « 35 7/16 » ou « 35-7/16 » ou « 35.4375 » donnent 567.
  function lireSeiziemes(texte) {
    if (texte === null || texte === undefined) return null;
    const propre = String(texte).trim().replace(",", ".").replace(/po|"|''/g, "").trim();
    if (propre === "") return null;

    const avecFraction = propre.match(/^(\d+)[\s-]+(\d+)\/(\d+)$/);
    if (avecFraction) {
      const entier = Number(avecFraction[1]);
      const numerateur = Number(avecFraction[2]);
      const denominateur = Number(avecFraction[3]);
      if (denominateur === 0 || 16 % denominateur !== 0) return null;
      return entier * 16 + numerateur * (16 / denominateur);
    }
    const fractionSeule = propre.match(/^(\d+)\/(\d+)$/);
    if (fractionSeule) {
      const denominateur = Number(fractionSeule[2]);
      if (denominateur === 0 || 16 % denominateur !== 0) return null;
      return Number(fractionSeule[1]) * (16 / denominateur);
    }
    const decimal = Number(propre);
    if (Number.isNaN(decimal)) return null;
    return Math.round(decimal * 16);
  }

  // 567 devient « 35 7/16 po »
  function pouces(seiziemes) {
    if (seiziemes === null || seiziemes === undefined) return "";
    const entier = Math.floor(seiziemes / 16);
    let numerateur = seiziemes % 16;
    if (numerateur === 0) return `${entier} po`;
    let denominateur = 16;
    while (numerateur % 2 === 0) {
      numerateur = numerateur / 2;
      denominateur = denominateur / 2;
    }
    return `${entier} ${numerateur}/${denominateur} po`;
  }

  function enPouces(seiziemes) {
    return seiziemes / 16;
  }

  // Numéro court unique pour les nouvelles pièces (annotations, pièces jointes).
  function identifiant(prefixe) {
    return prefixe + "-" + Math.random().toString(36).slice(2, 8);
  }

  // Réduit une image choisie par l'utilisateur avant de la garder dans le navigateur.
  function lireImageReduite(fichier, largeurMax) {
    return new Promise(function (resoudre, rejeter) {
      const lecteur = new FileReader();
      lecteur.onerror = function () { rejeter(new Error("Lecture impossible du fichier " + fichier.name)); };
      lecteur.onload = function () {
        if (!fichier.type.startsWith("image/") || fichier.type === "image/svg+xml") {
          resoudre(lecteur.result);
          return;
        }
        const image = new Image();
        image.onerror = function () { rejeter(new Error("Image illisible : " + fichier.name)); };
        image.onload = function () {
          const echelle = Math.min(1, largeurMax / image.width);
          const canevas = document.createElement("canvas");
          canevas.width = Math.round(image.width * echelle);
          canevas.height = Math.round(image.height * echelle);
          canevas.getContext("2d").drawImage(image, 0, 0, canevas.width, canevas.height);
          resoudre(canevas.toDataURL("image/jpeg", 0.8));
        };
        image.src = lecteur.result;
      };
      lecteur.readAsDataURL(fichier);
    });
  }

  return {
    html, decalerJours, maintenant, date, dateHeure, joursEntre, ajouterJours, ajouterAnnees,
    argent, argentPrecis, pourcent, lireSeiziemes, pouces, enPouces, identifiant, lireImageReduite,
  };
})();
