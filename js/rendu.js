// Rendu visuel pour le client : la fenêtre ou la porte, dessinée selon son dossier
// (type, essence, carrelage, finition, quincaillerie), posée dans la photo de sa façade
// avec la bonne perspective (quatre coins qu'on peut déplacer).
// Utilisé par la fiche dossier (onglet Dessins) et par l'espace client.

window.Rendu = (function () {
  const O = window.Outils;

  // RÉGLAGE : finitions proposées au client
  const FINITIONS = {
    naturel: { nom: "Teinture naturelle", couleur: null },
    "peint-blanc": { nom: "Peint blanc cassé", couleur: "#EEEAE0" },
    "peint-noir": { nom: "Peint noir fusain", couleur: "#2C2A2B" },
    "peint-vert": { nom: "Peint vert forêt", couleur: "#2F4A3A" },
    "peint-rouge": { nom: "Peint rouge grange", couleur: "#6E1F1C" },
  };

  // « 6 sur 6 » donne 3 colonnes et 2 rangées par châssis ; « 2 x 3 par vantail » donne 2 x 3.
  function grille(carrelage) {
    const texte = (carrelage || "").toLowerCase();
    const parVantail = texte.match(/(\d+)\s*x\s*(\d+)/);
    if (parVantail) return { colonnes: Number(parVantail[1]), rangees: Number(parVantail[2]) };
    const surQuoi = texte.match(/(\d+)\s*sur\s*\d+/);
    if (surQuoi) {
      const carreaux = Number(surQuoi[1]);
      if (carreaux === 6) return { colonnes: 3, rangees: 2 };
      if (carreaux === 4) return { colonnes: 2, rangees: 2 };
      if (carreaux === 9) return { colonnes: 3, rangees: 3 };
      if (carreaux === 2) return { colonnes: 2, rangees: 1 };
    }
    return { colonnes: 1, rangees: 1 };
  }

  function couleurBois(ouverture, base, finitionCle) {
    const finition = FINITIONS[finitionCle] || FINITIONS.naturel;
    if (finition.couleur) return finition.couleur;
    return base.essences[ouverture.essence].couleur;
  }

  // Petits bois d'un carreau vitré.
  function petitsBois(x, y, l, h, g, couleur, epaisseur) {
    let svg = "";
    for (let c = 1; c < g.colonnes; c++) {
      const xx = x + (l * c) / g.colonnes;
      svg += `<rect x="${xx - epaisseur / 2}" y="${y}" width="${epaisseur}" height="${h}" fill="${couleur}"/>`;
    }
    for (let r = 1; r < g.rangees; r++) {
      const yy = y + (h * r) / g.rangees;
      svg += `<rect x="${x}" y="${yy - epaisseur / 2}" width="${l}" height="${epaisseur}" fill="${couleur}"/>`;
    }
    return svg;
  }

  // Un carreau de verre : reflet de ciel et ombre de l'intérieur.
  function verre(x, y, l, h) {
    return `<rect x="${x}" y="${y}" width="${l}" height="${h}" fill="url(#verre)"/>
      <rect x="${x}" y="${y}" width="${l}" height="${h}" fill="url(#reflet)"/>`;
  }

  // Dessine l'ouverture en SVG. Les proportions suivent les mesures du relevé.
  function fenetreSvg(ouverture, dims, base, finitionCle) {
    const L = 400;
    const H = Math.round((L * dims.hauteur) / dims.largeur);
    const bois = couleurBois(ouverture, base, finitionCle);
    const metal = /laiton/i.test(base.quincailleries[ouverture.quincaillerie].nom) ? "#B8933F" : "#1E1D1E";
    const g = grille(ouverture.carrelage);
    const cadre = 26;
    let corps = "";

    // Cadre avec son ombre intérieure
    corps += `<rect x="0" y="0" width="${L}" height="${H}" fill="${bois}"/>`;
    corps += `<rect x="0" y="0" width="${L}" height="${H}" fill="url(#grain)"/>`;

    if (ouverture.type === "guillotine") {
      const chassis = 18;
      const demi = (H - 2 * cadre) / 2;
      for (let i = 0; i < 2; i++) {
        const y = cadre + i * demi;
        corps += `<rect x="${cadre}" y="${y}" width="${L - 2 * cadre}" height="${demi}" fill="${bois}" stroke="rgba(0,0,0,.25)"/>`;
        corps += verre(cadre + chassis, y + chassis, L - 2 * cadre - 2 * chassis, demi - 2 * chassis);
        corps += petitsBois(cadre + chassis, y + chassis, L - 2 * cadre - 2 * chassis, demi - 2 * chassis, g, bois, 7);
      }
      corps += `<rect x="${L / 2 - 16}" y="${cadre + demi - 6}" width="32" height="6" rx="2" fill="${metal}"/>`;
    } else if (ouverture.type === "cremone" || ouverture.type === "pliante" || ouverture.type === "architecturale") {
      const vantail = (L - 2 * cadre) / 2;
      const chassis = 20;
      for (let i = 0; i < 2; i++) {
        const x = cadre + i * vantail;
        corps += `<rect x="${x}" y="${cadre}" width="${vantail}" height="${H - 2 * cadre}" fill="${bois}" stroke="rgba(0,0,0,.25)"/>`;
        corps += verre(x + chassis, cadre + chassis, vantail - 2 * chassis, H - 2 * cadre - 2 * chassis);
        corps += petitsBois(x + chassis, cadre + chassis, vantail - 2 * chassis, H - 2 * cadre - 2 * chassis, g, bois, 7);
      }
      corps += `<rect x="${L / 2 - 4}" y="${H / 2 - 40}" width="8" height="80" rx="3" fill="${metal}"/>`;
    } else {
      // Portes : un ou deux vantaux, vitre en haut, panneau en bas, imposte si indiquée
      const vantaux = ouverture.type === "jumelle" ? 2 : 1;
      const imposte = /imposte/i.test(ouverture.carrelage || "") ? H * 0.16 : 0;
      if (imposte) {
        const carreauxImposte = Number(((ouverture.carrelage || "").match(/(\d+)\s*carreaux/) || [0, 3])[1]);
        corps += verre(cadre, cadre, L - 2 * cadre, imposte - cadre);
        corps += petitsBois(cadre, cadre, L - 2 * cadre, imposte - cadre, { colonnes: carreauxImposte, rangees: 1 }, bois, 8);
      }
      const largeurVantail = (L - 2 * cadre) / vantaux;
      const haut = cadre + imposte;
      const hauteurVantail = H - haut - cadre;
      for (let i = 0; i < vantaux; i++) {
        const x = cadre + i * largeurVantail;
        corps += `<rect x="${x}" y="${haut}" width="${largeurVantail}" height="${hauteurVantail}" fill="${bois}" stroke="rgba(0,0,0,.3)"/>`;
        const vitreHauteur = ouverture.type === "patio" ? hauteurVantail * 0.86 : hauteurVantail * 0.46;
        corps += verre(x + largeurVantail * 0.17, haut + hauteurVantail * 0.07, largeurVantail * 0.66, vitreHauteur);
        if (ouverture.type !== "patio") {
          corps += `<rect x="${x + largeurVantail * 0.17}" y="${haut + hauteurVantail * 0.6}" width="${largeurVantail * 0.66}" height="${hauteurVantail * 0.3}" fill="rgba(0,0,0,.08)" stroke="rgba(0,0,0,.25)" stroke-width="3"/>`;
        }
      }
      const xPoignee = vantaux === 2 ? L / 2 : L - cadre - largeurVantail * 0.1;
      corps += `<rect x="${xPoignee - 14}" y="${haut + hauteurVantail * 0.52}" width="8" height="46" rx="3" fill="${metal}"/>`;
      if (vantaux === 2) corps += `<rect x="${xPoignee + 6}" y="${haut + hauteurVantail * 0.52}" width="8" height="46" rx="3" fill="${metal}"/>`;
    }

    // Ombre portée du cadre dans l'embrasure (lumière du haut)
    corps += `<rect x="0" y="0" width="${L}" height="${H}" fill="url(#ombre)"/>`;

    return {
      largeur: L,
      hauteur: H,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}">
        <defs>
          <linearGradient id="verre" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#9fb4c2"/><stop offset=".55" stop-color="#4c5d68"/><stop offset="1" stop-color="#2c363d"/></linearGradient>
          <linearGradient id="reflet" x1="0" y1="0" x2="1" y2="1"><stop offset=".15" stop-color="#fff" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity=".08"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient>
          <linearGradient id="ombre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".9" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
          <pattern id="grain" width="400" height="9" patternUnits="userSpaceOnUse"><rect width="400" height="9" fill="none"/><path d="M0 3 C100 1 200 6 400 3" stroke="#000" stroke-opacity=".07" fill="none"/><path d="M0 7 C120 8 260 5 400 7" stroke="#fff" stroke-opacity=".08" fill="none"/></pattern>
        </defs>
        ${corps}
      </svg>`,
    };
  }

  // ---------- Perspective : passer d'un rectangle aux quatre coins choisis ----------

  // Résout un système linéaire 8 x 8 par élimination de Gauss.
  function resoudre(matrice, valeurs) {
    const n = valeurs.length;
    const a = matrice.map(function (ligne, i) { return ligne.concat([valeurs[i]]); });
    for (let colonne = 0; colonne < n; colonne++) {
      let pivot = colonne;
      for (let ligne = colonne + 1; ligne < n; ligne++) {
        if (Math.abs(a[ligne][colonne]) > Math.abs(a[pivot][colonne])) pivot = ligne;
      }
      const temporaire = a[colonne];
      a[colonne] = a[pivot];
      a[pivot] = temporaire;
      for (let ligne = 0; ligne < n; ligne++) {
        if (ligne === colonne) continue;
        const facteur = a[ligne][colonne] / a[colonne][colonne];
        for (let k = colonne; k <= n; k++) a[ligne][k] -= facteur * a[colonne][k];
      }
    }
    return a.map(function (ligne, i) { return ligne[n] / ligne[i]; });
  }

  // Matrice CSS qui envoie les coins (0,0) (l,0) (l,h) (0,h) sur les quatre points donnés.
  function matricePerspective(l, h, points) {
    const depart = [[0, 0], [l, 0], [l, h], [0, h]];
    const matrice = [];
    const valeurs = [];
    for (let i = 0; i < 4; i++) {
      const x = depart[i][0], y = depart[i][1];
      const u = points[i][0], v = points[i][1];
      matrice.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
      valeurs.push(u);
      matrice.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
      valeurs.push(v);
    }
    const s = resoudre(matrice, valeurs);
    // Ordre colonne par colonne attendu par matrix3d
    return `matrix3d(${s[0]},${s[3]},0,${s[6]},${s[1]},${s[4]},0,${s[7]},0,0,1,0,${s[2]},${s[5]},0,1)`;
  }

  // Monte le rendu dans un conteneur. options : photo, coins (en %), dessin ({svg, largeur, hauteur}),
  // modifiable (coins déplaçables), surCoins(coins) appelé à la fin d'un déplacement.
  function monter(conteneur, options) {
    conteneur.innerHTML = `<div class="rendu">
      <img src="${O.html(options.photo)}" alt="Photo de la façade du client">
      <div class="rendu-objet" style="filter: drop-shadow(0 3px 4px rgba(0,0,0,.35))">${options.dessin.svg}</div>
      <button class="bouton petit rendu-comparer" type="button" aria-pressed="false">Voir la photo d'origine</button>
    </div>`;
    const cadre = conteneur.querySelector(".rendu");
    const photo = cadre.querySelector("img");
    const objet = cadre.querySelector(".rendu-objet");
    const coins = options.coins.map(function (c) { return [c[0], c[1]]; });
    const poignees = [];

    function placer() {
      const largeur = photo.clientWidth;
      const hauteur = photo.clientHeight;
      if (!largeur) return;
      const points = coins.map(function (c) { return [(c[0] / 100) * largeur, (c[1] / 100) * hauteur]; });
      objet.style.transform = matricePerspective(options.dessin.largeur, options.dessin.hauteur, points);
      poignees.forEach(function (poignee, i) {
        poignee.style.left = points[i][0] + "px";
        poignee.style.top = points[i][1] + "px";
      });
    }

    if (options.modifiable) {
      coins.forEach(function (coin, i) {
        const poignee = document.createElement("span");
        poignee.className = "coin";
        poignee.setAttribute("role", "slider");
        poignee.setAttribute("aria-label", `Coin ${i + 1} de l'ouverture`);
        poignee.tabIndex = 0;
        cadre.appendChild(poignee);
        poignees.push(poignee);

        poignee.addEventListener("pointerdown", function (evenement) {
          poignee.setPointerCapture(evenement.pointerId);
          function bouger(e) {
            const zone = photo.getBoundingClientRect();
            coin[0] = Math.max(0, Math.min(100, ((e.clientX - zone.left) / zone.width) * 100));
            coin[1] = Math.max(0, Math.min(100, ((e.clientY - zone.top) / zone.height) * 100));
            placer();
          }
          function finir() {
            poignee.removeEventListener("pointermove", bouger);
            poignee.removeEventListener("pointerup", finir);
            if (options.surCoins) options.surCoins(coins);
          }
          poignee.addEventListener("pointermove", bouger);
          poignee.addEventListener("pointerup", finir);
        });
        // Flèches du clavier : déplacer le coin de 0,5 %
        poignee.addEventListener("keydown", function (e) {
          const pas = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] }[e.key];
          if (!pas) return;
          e.preventDefault();
          coin[0] += pas[0];
          coin[1] += pas[1];
          placer();
          if (options.surCoins) options.surCoins(coins);
        });
      });
    }

    const comparer = cadre.querySelector(".rendu-comparer");
    comparer.addEventListener("click", function () {
      const cache = objet.style.visibility === "hidden";
      objet.style.visibility = cache ? "visible" : "hidden";
      comparer.textContent = cache ? "Voir la photo d'origine" : "Voir le rendu";
      comparer.setAttribute("aria-pressed", String(!cache));
    });

    if (photo.complete) placer();
    photo.addEventListener("load", placer);
    new ResizeObserver(placer).observe(photo);
  }

  return { FINITIONS, fenetreSvg, monter, grille };
})();
