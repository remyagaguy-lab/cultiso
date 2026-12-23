"""Dessine les vignettes des produits qui n'ont pas encore de photo (public/images/produits/*.svg).

Des dessins assumés, jamais présentés comme des photos : chaque produit garde la forme et la couleur qu'on lui connaît sur l'étal.
Lancer : python scripts/site/dessiner-produits.py
"""
import math, random, pathlib

L, H = 600, 400
SORTIE = pathlib.Path(__file__).resolve().parents[2] / "public" / "images" / "produits"
# forme : (dessin d'un motif centré en 0,0), pas horizontal, couleurs du corps, fond, étendue de rotation
E = lambda rx, ry, plus="": lambda c: f'<ellipse rx="{rx}" ry="{ry}" fill="{c}"/>{plus}'
ECLAT = lambda rx, ry, x, y, o=.35: f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#fff" opacity="{o}"/>'
P = lambda d, plus="": lambda c: f'<path d="{d}" fill="{c}"/>{plus}'
MOTIFS = {
    "sorgho": (E(19, 18, ECLAT(6, 4, -6, -7) + '<circle cx="8" cy="10" r="3" fill="#3b1a10" opacity=".55"/>'), 36, ["#A8482E", "#BC5A38", "#8F3B28", "#C97A52"], "#5d2418", 180),
    "mil": (E(11, 9, ECLAT(4, 2.4, -3, -3)), 20, ["#B9AE86", "#A79C72", "#C9C09B", "#94906A"], "#5f5b40", 180),
    "fonio": (E(6.4, 4.4), 11.5, ["#E3CFA0", "#D5BC84", "#EFDFB9", "#C9AE74"], "#8b7443", 180),
    "arachide": (E(27, 19, ECLAT(11, 4, -7, -8, .28) + '<path d="M22 -4q6 4 0 8" stroke="#6d2f1d" stroke-width="2.5" fill="none" opacity=".6"/>'), 45, ["#C07A5B", "#B36A4C", "#CF8D6D", "#A65F45"], "#5c2c1c", 180),
    "voandzou": (E(27, 25, ECLAT(9, 6, -9, -10) + '<ellipse cx="9" cy="5" rx="4" ry="8" fill="#3a241a" opacity=".75"/>'), 51, ["#E6D3B1", "#D9C095", "#F0E2C8", "#B98A6B"], "#6d5136", 180),
    "sesame": (P("M0 -13C8 -5 8 9 0 11C-8 9 -8 -5 0 -13Z", ECLAT(2, 5, -2, 1)), 17, ["#F0E3C4", "#E4D2A7", "#F7EEDA", "#D8C190"], "#9c8450", 180),
    "oignon": (E(62, 58, "".join(f'<ellipse rx="{r}" ry="58" fill="none" stroke="#fff" stroke-width="2" opacity=".32"/>' for r in (16, 34, 50)) + '<path d="M-7 -54Q0 -84 5 -56Z" fill="#B98B4E"/>' + ECLAT(9, 22, -30, -14, .28)), 116, ["#9C3F5F", "#8A3352", "#B0557A"], "#3f1626", 24),
    "piment": (P("M-58 -6C-30 -22 20 -20 54 14C28 8 -24 14 -58 8Z", '<path d="M-58 1C-70 0 -76 -8 -84 -12" stroke="#4c7a3a" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M-44 -6C-20 -12 8 -10 26 -2" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".3" fill="none"/>'), 62, ["#C4261D", "#A91C17", "#D9402B", "#8F1512"], "#4c0f0c", 180),
    "gingembre": (P("M-66 8C-70 -14 -44 -24 -30 -14C-28 -40 0 -44 4 -20C22 -34 44 -26 40 -8C64 -12 74 12 56 22C36 32 18 18 4 24C-18 34 -60 34 -66 8Z", "".join(f'<path d="M{x} -10Q{x+5} 4 {x} 16" stroke="#9b7440" stroke-width="2.4" fill="none" opacity=".6"/>' for x in (-44, -18, 12, 36))), 104, ["#D9B57C", "#CDA567", "#E3C594"], "#6d4d22", 40),
    "gombo": (P("M-52 -14C-18 -20 26 -12 62 2C26 14 -18 20 -52 14Z", '<path d="M-46 -5C-12 -9 24 -5 50 1M-46 6C-12 9 24 7 50 2" stroke="#fff" stroke-width="3" opacity=".3" fill="none"/><rect x="-66" y="-9" width="18" height="18" rx="6" fill="#5f7f34"/>'), 58, ["#6F9B3C", "#5F8A33", "#83AD4D"], "#2d4417", 180),
    "pintade": (E(10, 8), 27, ["#EFEDE6", "#DAD8D0", "#F7F6F2"], "#33383d", 30),
    "mouton": (lambda c: f'<circle r="30" fill="{c}"/><path d="M-14 4A14 14 0 1 1 6 13A8 8 0 1 1 2 -3" stroke="#b9a98a" stroke-width="3.6" stroke-linecap="round" fill="none" opacity=".7"/>', 47, ["#F3EBDB", "#EADFC9", "#F9F4EA"], "#c9b996", 180),
    "gari": (P("M-7 -4L0 -8L7 -3L5 5L-4 6Z"), 11.5, ["#F2E3B0", "#E8D393", "#FAF0CE", "#DEC57C"], "#b99b4b", 180),
    "tapioca": (E(14, 13.5, ECLAT(5, 3.4, -4, -5, .9) + '<circle r="13" fill="none" stroke="#c9c2b2" stroke-width="1.4"/>'), 26, ["#F8F6EF", "#EFEBE0", "#FFFFFF"], "#b5ad9b", 180),
    "huile-rouge": (P("M0 -40C20 -10 26 4 26 16A26 26 0 0 1 -26 16C-26 4 -20 -10 0 -40Z", ECLAT(5, 11, -11, 14, .4)), 70, ["#D8501C", "#C24114", "#E66A2C"], "#7a2208", 14),
    "poisson-fume": (P("M-60 0C-34 -26 14 -26 44 -3L70 -20L64 2L70 22L44 5C14 26 -34 24 -60 0Z", '<circle cx="-40" cy="-4" r="4" fill="#1c1712"/><path d="M-24 -13Q-15 0 -24 13" stroke="#1c1712" stroke-width="3" fill="none" opacity=".45"/><path d="M-10 -9Q-4 0 -10 9M8 -9Q14 0 8 9M24 -7Q29 0 24 7" stroke="#fff" stroke-width="2.4" fill="none" opacity=".28"/>'), 92, ["#8A6A47", "#775839", "#9D7C56"], "#33241a", 16),
    "cacao": (P("M-62 0C-44 -34 30 -34 64 0C30 34 -44 34 -62 0Z", '<path d="M-56 0H58M-50 -11C-20 -22 24 -20 50 -7M-50 11C-20 22 24 20 50 7" stroke="#6d2f10" stroke-width="3.4" fill="none" opacity=".5"/><rect x="-76" y="-5" width="18" height="10" rx="4" fill="#5d3c20"/>'), 96, ["#D9882C", "#C46F20", "#B4541F", "#E2A03C"], "#4b250f", 34),
    "cafe": (E(24, 17, '<path d="M-21 -3Q0 9 21 -3" stroke="#2b160b" stroke-width="3.4" fill="none"/>' + ECLAT(8, 3, -6, -10, .22)), 41, ["#6B4226", "#5A351D", "#7C5031", "#4B2A15"], "#24120a", 180),
    "cajou": (P("M-30 12C-34 -20 -4 -34 20 -24C40 -14 36 8 22 10C10 11 10 -4 -4 -2C-16 0 -10 20 -20 22C-26 22 -30 18 -30 12Z", '<path d="M-30 12C-34 -20 -4 -34 20 -24C40 -14 36 8 22 10C10 11 10 -4 -4 -2C-16 0 -10 20 -20 22C-26 22 -30 18 -30 12Z" fill="none" stroke="#a88a55" stroke-width="2.6"/>' + ECLAT(9, 4, -8, -18, .4)), 54, ["#EBD9B4", "#E0C897", "#F4E8CD"], "#8d6f3d", 180),
}

def dessiner(nom, motif):
    trace, pas, tons, fond, tour = motif
    random.seed(nom)
    dy = pas * {'cacao': .5, 'gingembre': .5, 'poisson-fume': .5}.get(nom, .84)
    formes = []
    for j in range(-1, int(H / dy) + 2):
        for i in range(-1, int(L / pas) + 2):
            x = i * pas + (pas / 2 if j % 2 else 0) + random.uniform(-.12, .12) * pas
            y = j * dy + random.uniform(-.12, .12) * pas
            formes.append((random.random(), x, y, random.randint(-tour, tour), random.randrange(len(tons)), random.uniform(.92, 1.1)))
    formes.sort()
    defs = "".join(f'<g id="m{k}">{trace(c)}</g>' for k, c in enumerate(tons))
    corps = "".join(f'<use href="#m{k}" transform="translate({x:.0f} {y:.0f}) rotate({r}) scale({s:.2f})"/>' for _, x, y, r, k, s in formes)
    (SORTIE / f"{nom}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {L} {H}" preserveAspectRatio="xMidYMid slice"><defs>{defs}</defs><rect width="{L}" height="{H}" fill="{fond}"/>{corps}</svg>', encoding="utf-8")

for n, m in MOTIFS.items():
    dessiner(n, m)
