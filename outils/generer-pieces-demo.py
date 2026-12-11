"""Fabrique les pièces fictives de la démo : croquis du client, photos réduites
et dessins d'atelier en SVG (comme s'ils sortaient de l'outil de dessin de l'équipe).

Utilisation : python outils/generer-pieces-demo.py <dossier des photos d'origine>
Les photos d'origine sont des photos CC0 de Wikimedia Commons (voir README).
"""
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RACINE = Path(__file__).resolve().parent.parent
DEMO = RACINE / "img" / "demo"
DESSINS = RACINE / "dessins"

# Photos d'origine : nom dans la démo
PHOTOS = {
    "p2.jpg": "facade-brique-ouv-097.jpg",
    "p3.jpg": "facade-pierre-ouv-118.jpg",
    "p1.jpg": "facade-brique-jaune-ouv-104.jpg",
    "p5.jpg": "fenetre-clin-ouv-2026-052.jpg",
}

POLICE_MAIN = "C:/Windows/Fonts/Inkfree.ttf"


# ---------- Mesures ----------

def pouces(valeur):
    """35.4375 devient « 35 7/16 po » (arrondi au 1/16)."""
    seiziemes = round(valeur * 16)
    entier = seiziemes // 16
    reste = seiziemes % 16
    if reste == 0:
        return f"{entier} po"
    numerateur = reste
    denominateur = 16
    while numerateur % 2 == 0:
        numerateur //= 2
        denominateur //= 2
    return f"{entier} {numerateur}/{denominateur} po"


# ---------- Photos ----------

def reduire_photos(source):
    for origine, nom in PHOTOS.items():
        with Image.open(source / origine) as photo:
            photo = photo.convert("RGB")
            photo.thumbnail((1600, 1600))
            photo.save(DEMO / nom, quality=80, optimize=True)


# ---------- Croquis du client (dessiné à la main sur une feuille lignée) ----------

def trait_tremble(dessin, x1, y1, x2, y2, largeur=4):
    """Une ligne légèrement tremblée, comme au crayon."""
    points = []
    etapes = 14
    for i in range(etapes + 1):
        t = i / etapes
        x = x1 + (x2 - x1) * t + random.uniform(-2.2, 2.2)
        y = y1 + (y2 - y1) * t + random.uniform(-2.2, 2.2)
        points.append((x, y))
    dessin.line(points, fill=(48, 52, 70), width=largeur, joint="curve")


def croquis():
    random.seed(7)
    feuille = Image.new("RGB", (1400, 1000), (250, 248, 240))
    dessin = ImageDraw.Draw(feuille)
    for y in range(90, 1000, 46):
        dessin.line([(0, y), (1400, y)], fill=(196, 214, 232), width=2)
    dessin.line([(120, 0), (120, 1000)], fill=(232, 170, 170), width=2)

    main = ImageFont.truetype(POLICE_MAIN, 44)
    petite = ImageFont.truetype(POLICE_MAIN, 36)

    # Fenêtre à deux battants
    gauche, haut, droite, bas = 330, 170, 760, 820
    trait_tremble(dessin, gauche, haut, droite, haut)
    trait_tremble(dessin, droite, haut, droite, bas)
    trait_tremble(dessin, droite, bas, gauche, bas)
    trait_tremble(dessin, gauche, bas, gauche, haut)
    milieu = (gauche + droite) / 2
    trait_tremble(dessin, milieu, haut + 10, milieu, bas - 10, 3)
    for rang in range(1, 3):
        y = haut + (bas - haut) * rang / 3
        trait_tremble(dessin, gauche + 12, y, droite - 12, y, 3)
    # Poignée
    dessin.ellipse([milieu - 14, 470, milieu + 2, 520], outline=(48, 52, 70), width=3)

    # Cotes approximatives
    trait_tremble(dessin, gauche, 120, droite, 120, 2)
    dessin.text((470, 64), "± 35 1/2", font=main, fill=(48, 52, 70))
    trait_tremble(dessin, 260, haut, 260, bas, 2)
    dessin.text((150, 460), "± 60", font=main, fill=(48, 52, 70))

    notes = [
        "4 fenêtres pareilles (façade)",
        "s'ouvrent vers l'intérieur",
        "en bois, pin ?",
        "garder les petits carreaux",
        "le cadre est pourri en bas",
        "à gauche",
    ]
    for i, note in enumerate(notes):
        dessin.text((850, 230 + i * 78), note, font=petite, fill=(48, 52, 70))
    trait_tremble(dessin, 840, 640, 700, 790, 2)
    dessin.text((850, 820), "Merci ! G.", font=main, fill=(48, 52, 70))

    feuille = feuille.rotate(-1.2, resample=Image.BICUBIC, fillcolor=(236, 232, 222))
    feuille.save(DEMO / "croquis-ouv-118.jpg", quality=82)


# ---------- Dessins d'atelier ----------

GRIS = "#231F20"
COTE = "#555"


def entete(dossier, version, titre, date, dessinateur):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 780" font-family="Consolas, monospace">
<rect width="1100" height="780" fill="#fff"/>
<rect x="14" y="14" width="1072" height="752" fill="none" stroke="{GRIS}" stroke-width="2"/>
<g font-size="13" fill="{GRIS}">
<rect x="760" y="640" width="326" height="126" fill="none" stroke="{GRIS}"/>
<text x="772" y="662" font-size="15" font-weight="bold">Menuiserie Delisle inc.</text>
<text x="772" y="684">Dossier {dossier}   Version {version}</text>
<text x="772" y="704">{titre}</text>
<text x="772" y="724">Dessin : {dessinateur}   {date}</text>
<text x="772" y="744">Échelle 1:12   Cotes en pouces</text>
<text x="772" y="760" font-size="11" fill="#999">Dessin fictif de démonstration</text>
</g>
"""


def cote_horizontale(x1, x2, y, texte):
    return f"""<g stroke="{COTE}" fill="{COTE}" font-size="14">
<line x1="{x1}" y1="{y}" x2="{x2}" y2="{y}"/><line x1="{x1}" y1="{y-8}" x2="{x1}" y2="{y+8}"/><line x1="{x2}" y1="{y-8}" x2="{x2}" y2="{y+8}"/>
<text x="{(x1+x2)/2}" y="{y-8}" text-anchor="middle" stroke="none">{texte}</text></g>
"""


def cote_verticale(x, y1, y2, texte):
    milieu = (y1 + y2) / 2
    return f"""<g stroke="{COTE}" fill="{COTE}" font-size="14">
<line x1="{x}" y1="{y1}" x2="{x}" y2="{y2}"/><line x1="{x-8}" y1="{y1}" x2="{x+8}" y2="{y1}"/><line x1="{x-8}" y1="{y2}" x2="{x+8}" y2="{y2}"/>
<text x="{x-10}" y="{milieu}" text-anchor="middle" transform="rotate(-90 {x-10} {milieu})" stroke="none">{texte}</text></g>
"""


def carreaux(x, y, l, h, colonnes, rangees):
    traits = []
    for c in range(1, colonnes):
        xx = x + l * c / colonnes
        traits.append(f'<line x1="{xx}" y1="{y}" x2="{xx}" y2="{y+h}"/>')
    for r in range(1, rangees):
        yy = y + h * r / rangees
        traits.append(f'<line x1="{x}" y1="{yy}" x2="{x+l}" y2="{yy}"/>')
    return f'<g stroke="{GRIS}" stroke-width="2.5">{"".join(traits)}</g>'


def elevation_guillotine(x, y, largeur, hauteur, echelle, colonnes, rangees):
    l = largeur * echelle
    h = hauteur * echelle
    cadre = 4.5 * echelle * 0.6
    milieu = y + h / 2
    svg = f'<rect x="{x}" y="{y}" width="{l}" height="{h}" fill="#f4efe6" stroke="{GRIS}" stroke-width="3"/>'
    svg += f'<rect x="{x+cadre}" y="{y+cadre}" width="{l-2*cadre}" height="{h/2-cadre}" fill="#eef4f7" stroke="{GRIS}" stroke-width="2"/>'
    svg += f'<rect x="{x+cadre}" y="{milieu-3}" width="{l-2*cadre}" height="{h/2-cadre+3}" fill="#eef4f7" stroke="{GRIS}" stroke-width="2"/>'
    svg += carreaux(x + cadre, y + cadre, l - 2 * cadre, h / 2 - cadre, colonnes, rangees)
    svg += carreaux(x + cadre, milieu - 3, l - 2 * cadre, h / 2 - cadre + 3, colonnes, rangees)
    svg += f'<path d="M{x+l/2-14} {milieu+18} l14 -18 l14 18" fill="none" stroke="{COTE}" stroke-width="2"/>'
    return svg


def elevation_battants(x, y, largeur, hauteur, echelle, colonnes, rangees, sens_gauche=True):
    l = largeur * echelle
    h = hauteur * echelle
    cadre = 4.5 * echelle * 0.6
    demi = (l - 2 * cadre) / 2
    svg = f'<rect x="{x}" y="{y}" width="{l}" height="{h}" fill="#f4efe6" stroke="{GRIS}" stroke-width="3"/>'
    for i in range(2):
        bx = x + cadre + i * demi
        svg += f'<rect x="{bx}" y="{y+cadre}" width="{demi}" height="{h-2*cadre}" fill="#eef4f7" stroke="{GRIS}" stroke-width="2"/>'
        svg += carreaux(bx, y + cadre, demi, h - 2 * cadre, colonnes, rangees)
        # Triangle d'ouverture (pointe vers les paumelles)
        if i == 0:
            svg += f'<path d="M{bx+demi} {y+cadre} L{bx} {y+h/2} L{bx+demi} {y+h-cadre}" fill="none" stroke="{COTE}" stroke-dasharray="8 6"/>'
        else:
            svg += f'<path d="M{bx} {y+cadre} L{bx+demi} {y+h/2} L{bx} {y+h-cadre}" fill="none" stroke="{COTE}" stroke-dasharray="8 6"/>'
    svg += f'<rect x="{x+l/2-5}" y="{y+h/2-26}" width="10" height="52" fill="{GRIS}"/>'
    return svg


def elevation_porte_jumelle(x, y, largeur, hauteur, imposte, echelle, poignee, carreaux_imposte):
    l = largeur * echelle
    h = hauteur * echelle
    hi = imposte * echelle
    cadre = 6 * echelle * 0.5
    demi = (l - 2 * cadre) / 2
    svg = f'<rect x="{x}" y="{y}" width="{l}" height="{h+hi}" fill="#f4efe6" stroke="{GRIS}" stroke-width="3"/>'
    svg += f'<rect x="{x+cadre}" y="{y+cadre}" width="{l-2*cadre}" height="{hi-cadre}" fill="#eef4f7" stroke="{GRIS}" stroke-width="2"/>'
    svg += carreaux(x + cadre, y + cadre, l - 2 * cadre, hi - cadre, carreaux_imposte, 1)
    for i in range(2):
        bx = x + cadre + i * demi
        by = y + hi
        svg += f'<rect x="{bx}" y="{by}" width="{demi}" height="{h-cadre}" fill="#f1e8da" stroke="{GRIS}" stroke-width="2"/>'
        svg += f'<rect x="{bx+demi*0.18}" y="{by+h*0.08}" width="{demi*0.64}" height="{h*0.42}" fill="#eef4f7" stroke="{GRIS}" stroke-width="2"/>'
        svg += f'<rect x="{bx+demi*0.18}" y="{by+h*0.58}" width="{demi*0.64}" height="{h*0.3}" fill="none" stroke="{GRIS}" stroke-width="2"/>'
    couleur = "#b08d3c" if poignee == "laiton" else GRIS
    svg += f'<rect x="{x+l/2-16}" y="{y+hi+h*0.5}" width="8" height="40" fill="{couleur}"/>'
    svg += f'<rect x="{x+l/2+8}" y="{y+hi+h*0.5}" width="8" height="40" fill="{couleur}"/>'
    return svg


def nomenclature(lignes):
    svg = f'<g font-size="13" fill="{GRIS}"><rect x="760" y="40" width="326" height="{40+len(lignes)*22}" fill="none" stroke="{GRIS}"/>'
    svg += '<text x="772" y="62" font-weight="bold">Nomenclature</text>'
    for i, ligne in enumerate(lignes):
        svg += f'<text x="772" y="{86+i*22}">{ligne}</text>'
    return svg + "</g>"


def note_revision(texte):
    return f'<g font-size="13" fill="#AA182C"><text x="40" y="750">Révision : {texte}</text></g>'


def enregistrer(nom, contenu):
    (DESSINS / nom).write_text(contenu + "</svg>\n", encoding="utf-8")


def dessins():
    # OUV-2026-097 : réplique identique, guillotines 6 sur 6
    for version, essence, note in [(1, "Pin blanc", ""), (2, "Cèdre jaune", "petits bois de 7/8 po comme l'original, essence cèdre jaune")]:
        svg = entete("OUV-2026-097", version, "Guillotine 6 sur 6, réplique identique", "nov. 2026", "M. Tremblay (fictif)")
        svg += elevation_guillotine(80, 70, 34.4375, 63.875, 8.4, 3, 2)
        svg += cote_horizontale(80, 80 + 34.4375 * 8.4, 50, pouces(34.4375))
        svg += cote_verticale(60, 70, 70 + 63.875 * 8.4, pouces(63.875))
        svg += nomenclature([
            "Quantité : 2 unités identiques",
            f"Essence : {essence}",
            "Cadre : 4 1/2 po, appui en pente 14°",
            "Vitrage : thermos, verre étiré",
            "Petits bois : " + ("7/8 po, profil d'origine" if version == 2 else "1 1/8 po"),
            "Quincaillerie : balances à spirale",
            "Loquet de châssis laiton vieilli",
            "Fileur de compensation : 3/4 po",
            "Finition : apprêt et 2 couches",
        ])
        if note:
            svg += note_revision(note)
        enregistrer(f"ouv-2026-097-v{version}.svg", svg)

    # OUV-2026-089 : porte jumelle avec imposte, change order sur la quincaillerie
    for version, poignee, imposte, note in [(1, "noir", 3, ""), (2, "laiton", 4, "change order CO-1 : poignées laiton, imposte à 4 carreaux")]:
        svg = entete("OUV-2026-089", version, "Porte d'entrée jumelle avec imposte", "oct. 2026", "M. Tremblay (fictif)")
        svg += elevation_porte_jumelle(90, 60, 58.25, 80, 16.5, 6.2, poignee, imposte)
        svg += cote_horizontale(90, 90 + 58.25 * 6.2, 44, pouces(58.25))
        svg += cote_verticale(70, 60, 60 + 96.5 * 6.2, pouces(96.5))
        svg += nomenclature([
            "Quantité : 1 porte jumelle",
            "Essence : Acajou",
            "Cadre : 6 po",
            "Vitrage : thermos trempé",
            "Paumelles à roulement, 4 par vantail",
            "Quincaillerie : " + ("laiton poli" if version == 2 else "fini noir"),
            "Seuil d'aluminium, coupe-froid",
            "Ouverture : vers l'intérieur",
        ])
        if note:
            svg += note_revision(note)
        enregistrer(f"ouv-2026-089-v{version}.svg", svg)

    # OUV-2026-104 : bon de commande Lepage, fenêtres à battants
    svg = entete("OUV-2026-104", 1, "Fenêtre à battants Lepage, 2 vantaux", "nov. 2026", "S. Gagnon (fictif)")
    svg += elevation_battants(90, 70, 31.75, 59.5, 8.8, 2, 3)
    svg += cote_horizontale(90, 90 + 31.75 * 8.8, 50, pouces(31.75))
    svg += cote_verticale(70, 70, 70 + 59.5 * 8.8, pouces(59.5))
    svg += nomenclature([
        "Quantité : 6 unités",
        "Produit : gamme Lepage Millwork",
        "Essence : Pin, intérieur prêt à peindre",
        "Extérieur : revêtement aluminium",
        "Vitrage : thermos low-E argon",
        "Crémone et paumelles fini noir",
        "Carrelage : 2 x 3 par vantail",
    ])
    enregistrer("ouv-2026-104-v1.svg", svg)

    # OUV-2026-071 : en pose
    svg = entete("OUV-2026-071", 1, "Guillotines 2 sur 2", "sept. 2026", "M. Tremblay (fictif)")
    svg += elevation_guillotine(90, 70, 30.5, 58.0625, 9.6, 2, 1)
    svg += cote_horizontale(90, 90 + 30.5 * 9.6, 50, pouces(30.5))
    svg += cote_verticale(70, 70, 70 + 58.0625 * 9.6, pouces(58.0625))
    svg += nomenclature([
        "Quantité : 5 unités",
        "Essence : Pin",
        "Cadre : 4 1/2 po",
        "Vitrage : thermos low-E argon",
        "Balances à spirale",
        "Finition : peint blanc",
    ])
    enregistrer("ouv-2026-071-v1.svg", svg)

    # OUV-2026-118 : premier dessin, prêt à être publié pendant la démo
    svg = entete("OUV-2026-118", 1, "Fenêtres à battants, réplique identique", "déc. 2026", "M. Tremblay (fictif)")
    svg += elevation_battants(90, 70, 35.4375, 59.8125, 9.2, 2, 3)
    svg += cote_horizontale(90, 90 + 35.4375 * 9.2, 50, pouces(35.4375))
    svg += cote_verticale(70, 70, 70 + 59.8125 * 9.2, pouces(59.8125))
    svg += nomenclature([
        "Quantité : 4 unités identiques",
        "Essence : Pin blanc",
        "Cadre : 4 1/2 po",
        "Vitrage : thermos, verre étiré",
        "Petits bois : 7/8 po, profil à doucine",
        "Crémone et paumelles, fini noir",
        "Fileurs de compensation : 4",
        "Finition : peint blanc cassé",
    ])
    enregistrer("ouv-2026-118-v1.svg", svg)

    # OUV-2026-052 : dossier clos
    svg = entete("OUV-2026-052", 1, "Fenêtres à battants, 3 sur 2", "juin 2026", "M. Tremblay (fictif)")
    svg += elevation_battants(90, 70, 28.25, 47.5, 10.5, 2, 3)
    svg += cote_horizontale(90, 90 + 28.25 * 10.5, 50, pouces(28.25))
    svg += cote_verticale(70, 70, 70 + 47.5 * 10.5, pouces(47.5))
    svg += nomenclature([
        "Quantité : 3 unités",
        "Essence : Cèdre",
        "Cadre : 4 1/2 po",
        "Vitrage : thermos low-E argon",
        "Crémone et paumelles fini noir",
        "Finition : teinture naturelle",
    ])
    enregistrer("ouv-2026-052-v1.svg", svg)


def pieces_supplementaires(source):
    """Détail de fenêtre, photo de porte et plan d'un chalet pour les demandes fictives."""
    with Image.open(source / "p3.jpg") as photo:
        largeur, hauteur = photo.size
        detail = photo.crop((int(largeur * 0.6), int(hauteur * 0.05), int(largeur * 0.98), int(hauteur * 0.55)))
        detail.thumbnail((1200, 1200))
        detail.convert("RGB").save(DEMO / "detail-fenetre-ouv-118.jpg", quality=80)
    with Image.open(source / "p2.jpg") as photo:
        largeur, hauteur = photo.size
        porte = photo.crop((0, 0, int(largeur * 0.5), hauteur))
        porte.thumbnail((1000, 1200))
        porte.convert("RGB").save(DEMO / "photo-porte-demande.jpg", quality=80)

    plan = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" font-family="Consolas, monospace" font-size="16">
<rect width="900" height="600" fill="#fff"/>
<rect x="80" y="80" width="740" height="420" fill="none" stroke="{GRIS}" stroke-width="6"/>
<line x1="420" y1="80" x2="420" y2="500" stroke="{GRIS}" stroke-width="4"/>
<line x1="420" y1="300" x2="820" y2="300" stroke="{GRIS}" stroke-width="4"/>
<g stroke="#2f5fa8" stroke-width="8"><line x1="140" y1="500" x2="320" y2="500"/><line x1="480" y1="500" x2="660" y2="500"/><line x1="820" y1="120" x2="820" y2="260"/></g>
<g fill="#2f5fa8"><text x="160" y="530">F1 pliante 72 x 48</text><text x="500" y="530">F2 pliante 72 x 48</text><text x="680" y="190">F3 pliante 72 x 48</text></g>
<g fill="{GRIS}"><text x="180" y="290">Séjour</text><text x="560" y="200">Chambre</text><text x="580" y="410">Cuisine</text>
<text x="80" y="50" font-size="20">Chalet, plan du rez-de-chaussée (fictif)</text></g>
</svg>
"""
    (DEMO / "plan-chalet-demande.svg").write_text(plan, encoding="utf-8")


def main():
    if len(sys.argv) != 2:
        sys.exit("Indiquez le dossier des photos d'origine.")
    DEMO.mkdir(parents=True, exist_ok=True)
    DESSINS.mkdir(parents=True, exist_ok=True)
    reduire_photos(Path(sys.argv[1]))
    croquis()
    dessins()
    pieces_supplementaires(Path(sys.argv[1]))


if __name__ == "__main__":
    main()
