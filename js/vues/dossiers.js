// Liste de tous les dossiers d'ouverture, avec le statut en filtre et une recherche.

window.Vues.dossiers = function (parametres) {
  const O = window.Outils;
  const R = window.Regles;
  const C = window.Composants;
  const etat = window.Stockage.charger();
  const recherche = (parametres[0] || "").toLowerCase();
  const filtre = parametres[1] || "tous";

  const correspond = etat.dossiers.filter(function (d) {
    if (!recherche) return true;
    const texte = [d.id, d.client.nom, d.client.ville, d.client.adresse].join(" ").toLowerCase();
    return texte.includes(recherche);
  });
  const liste = correspond.filter(function (d) { return filtre === "tous" || d.statut === filtre; })
    .sort(function (a, b) { return R.rangStatut(a.statut) - R.rangStatut(b.statut); });

  const presents = R.STATUTS.filter(function (s) { return correspond.some(function (d) { return d.statut === s.cle; }); });
  const ouverts = etat.dossiers.filter(function (d) { return d.statut !== "close"; }).length;
  const segment = encodeURIComponent(parametres[0] || "");

  const html = `
    ${C.entete({
      nom: "Dossiers d'ouverture",
      phrase: `${etat.dossiers.length} dossiers, ${ouverts} ouverts.`,
      complement: "Un dossier par projet : de la demande à l'après-vente, sans ressaisir une cote, une essence ou un prix.",
      actions: `<a class="bouton principal" href="#/demandes">Recevoir une demande</a>`,
    })}
    <section class="carte verre">
      <div class="carte-tete">
        <h2>Tous les dossiers</h2>
        <div class="pastilles">
          <a class="pastille ${filtre === "tous" ? "actif" : ""}" href="#/dossiers/${segment}/tous">Tous <span>${correspond.length}</span></a>
          ${presents.map(function (s) {
            const nombre = correspond.filter(function (d) { return d.statut === s.cle; }).length;
            return `<a class="pastille ${filtre === s.cle ? "actif" : ""}" href="#/dossiers/${segment}/${s.cle}">${s.nom} <span>${nombre}</span></a>`;
          }).join("")}
        </div>
        ${recherche ? `<span class="a-droite texte-doux">Recherche : « ${O.html(parametres[0])} » <a href="#/dossiers">effacer</a></span>` : ""}
      </div>
      ${liste.length === 0 ? `<p class="vide">Aucun dossier ne correspond.</p>` : `<div class="defile"><table class="tableau">
        <thead><tr><th>Dossier</th><th>Client</th><th>Ouvertures</th><th>Filière</th><th>Territoire</th><th>Statut</th><th class="nombre">Prix courant</th></tr></thead>
        <tbody>${liste.map(function (d) {
          const prix = d.estimationApprouvee ? O.argent(R.prixCourant(d, etat.base)) : (d.releve ? O.argent(R.calculerEstimation(d, etat.base).total) + " (estimé)" : "à estimer");
          return `<tr>
            <td><a href="#/dossier/${d.id}"><strong>${d.id}</strong></a>${d.batiment === "patrimonial" ? `<br><small class="texte-doux">patrimonial</small>` : ""}</td>
            <td>${O.html(d.client.nom)}<br><small class="texte-doux">${O.html(d.client.ville)}</small></td>
            <td>${O.html(C.resumeOuvertures(d, etat.base))}</td>
            <td>${d.filiere === "lepage" ? "Lepage Millwork" : "Fabrication maison"}</td>
            <td>${O.html(d.client.territoire)}</td>
            <td>${C.statut(d)}</td>
            <td class="nombre">${prix}</td>
          </tr>`;
        }).join("")}</tbody></table></div>`}
    </section>`;

  return { titre: "Dossiers", chemin: "Bureau / Dossiers d'ouverture", menu: "dossiers", html: html };
};
