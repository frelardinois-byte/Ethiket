# Ethiket

*Étiquette* et *éthique*. Application web qui analyse un produit alimentaire et affiche, pour chaque additif
et chaque marqueur d'ultra-transformation, **le niveau de preuve réel** de ce que
l'on en sait.

Elle ne donne pas de note globale. Elle sépare quatre choses :

1. **Les repères nutritionnels** : Nutri-Score en couleur, puis calories, matières
   grasses, acides gras saturés, sucres et sel, chacun en faible, moyen ou élevé
   selon les seuils de l'agence britannique de sécurité alimentaire (seuils
   adaptés automatiquement pour les boissons).
2. **Le degré de transformation** : le groupe NOVA tel qu'Open Food Facts le
   publie, et à côté, distinctement, les marqueurs qu'Ethiket repère elle-même
   dans la liste d'ingrédients. Quand les deux divergent, elle l'écrit.
3. **Le niveau de preuve** : une pastille par marqueur, à trois niveaux. Elle
   gradue **l'état de la connaissance**, pas la prudence à observer — un signal
   mal établi peut porter sur une chose grave, et une chose bien établie peut
   être bénigne. L'enjeu est dit séparément, en mots, sans couleur et sans note.
4. **Bio, labels et environnement** : Green-Score, labels certifiés, huile de palme,
   origine déclarée, et ce que l'application se refuse à affirmer.

## Les trois niveaux

| Niveau | Signification |
|---|---|
| Établi | Reconnu par une autorité publique indépendante, mécanisme identifié |
| Convergent | Plusieurs types de preuves concordent, ou plusieurs maladies |
| Signal à confirmer | Une seule cohorte, un sous-groupe, ou uniquement des données précliniques |

Chaque fiche indique l'étude, le nombre de personnes suivies, **qui l'a financée**
et **ce qui est contesté**, y compris les objections qui affaiblissent le résultat.

## Pourquoi pas de note

La dose d'un additif dans un produit n'est pas publiée par les fabricants. Les
risques mesurés portent sur la part d'aliments ultra-transformés dans une
alimentation entière, sur plusieurs années, pas sur un paquet isolé. Une note
unique présenterait donc comme un fait un calcul en partie arbitraire.

## Fonctionnement

- Scan du code-barres par la caméra, puis consultation d'Open Food Facts.
- Ou saisie du code à la main.
- Ou saisie directe de la liste d'ingrédients, qui fonctionne hors ligne.

Le décodage des codes-barres utilise l'API `BarcodeDetector` du navigateur
quand elle existe, et bascule sinon sur ZXing compilé en WebAssembly, inclus
dans ce dépôt pour éviter toute dépendance à un CDN.

## Sources

Les données produits viennent d'[Open Food Facts](https://world.openfoodfacts.org),
base ouverte sous licence ODbL. Les fiches de preuve ont été constituées à partir
des travaux en épidémiologie nutritionnelle, principalement ceux de l'équipe de
recherche en épidémiologie nutritionnelle et de la cohorte NutriNet-Santé, ainsi
que des avis de l'ANSES, de l'EFSA et du CIRC.

Les chiffres tirés de publications de 2026 sur les conservateurs et les colorants
proviennent de communiqués et restent à vérifier sur les articles eux-mêmes.

## Charte éditoriale

Ce que l'application affiche, à quelles conditions, et ce qu'elle s'interdit :
voir [CHARTE.md](CHARTE.md). Elle est contraignante.

## Licence

Deux licences, parce qu'il y a deux choses de nature différente.

- **Le code** est sous **GNU AGPL v3 ou ultérieure** (`LICENSE`). Qui déploie une
  version modifiée accessible par le réseau doit en publier le code source.
- **Les fiches, la charte et les textes affichés** sont sous **CC BY-SA 4.0**
  (`LICENSE-CONTENU.txt`) : reprise libre, à condition de citer et de partager
  à l'identique.

Le détail de ce que couvre chaque licence, et pourquoi ce choix, dans
[LICENCES.md](LICENCES.md).

Les données produits restent sous **ODbL** et les photos sous **CC BY-SA**,
licences d'Open Food Facts. Les composants embarqués gardent les leurs :
voir [vendor/README.md](vendor/README.md).
