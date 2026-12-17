# Qui possède quoi, et ce que vous pouvez en faire

Ethiket est publié sous deux licences, parce qu'il contient deux choses de
nature différente : un logiciel, et un travail éditorial.

## Le code : GNU AGPL v3 ou ultérieure

Texte complet dans `LICENSE`.

Concerne `app.js`, `moteur.js`, `manifest.json`, les scripts de `tests/`, et la
structure et les feuilles de style de `index.html`, `incertitudes.html` et
`filieres.html`.

Vous pouvez l'utiliser, l'étudier, le modifier et le redistribuer. Une seule
contrepartie, mais elle est ferme : si vous déployez une version modifiée et
que des gens s'en servent à travers le réseau, vous devez leur rendre
accessible le code source de votre version, sous la même licence. C'est ce qui
distingue l'AGPL des autres licences libres, et c'est exactement ce qu'il faut
pour une application que l'on consulte sans l'installer.

## Les fiches et la charte : CC BY-SA 4.0

Texte complet dans `LICENSE-CONTENU.txt`, résumé lisible sur
https://creativecommons.org/licenses/by-sa/4.0/deed.fr

Concerne `CHARTE.md`, `data.js`, `enjeux.js`, `labels.js`, `groupes.js`, ce
fichier, le `README.md`, et tous les textes affichés dans l'application, y
compris ceux qui sont écrits à l'intérieur de `index.html`,
`incertitudes.html` et `filieres.html`.

Un même fichier peut donc relever des deux : son code de la première licence,
ses textes de la seconde. C'est inhabituel mais exact, et cela vaut mieux que
de ranger des fiches documentaires du côté du logiciel.

Vous pouvez les reprendre, les traduire, les corriger et les diffuser, y
compris en classe et y compris commercialement, à deux conditions : citer
Ethiket, et partager vos versions sous la même licence.

## Pourquoi ce choix

Parce que la charte éditoriale n'est pas un accessoire du programme : c'est ce
qui le rend défendable. Elle interdit la note globale, impose de séparer le
degré de certitude de l'enjeu, oblige à nommer qui affirme quoi et à dire
l'absence de donnée en toutes lettres. Une licence permissive aurait permis de
reprendre l'outil en jetant les règles, et de publier sous un autre nom une
application qui note les aliments en additionnant ce que nous avons
délibérément refusé d'additionner.

Ce choix prolonge aussi celui d'Open Food Facts, dont les données sont sous
ODbL, licence à partage à l'identique elle aussi.

## Ce qui ne nous appartient pas

Les données produits viennent d'Open Food Facts, sous licence ODbL, et les
photos de produits sous CC BY-SA. Ces licences sont celles d'Open Food Facts,
pas les nôtres, et elles s'appliquent indépendamment de ce qui précède.

Les composants tiers embarqués dans `vendor/` gardent chacun leur licence :
voir `vendor/README.md`.

Les avis de l'EFSA, les classements du CIRC, les recommandations de l'OMS et
les textes réglementaires européens cités dans les fiches sont des documents
publics, cités avec leur source et leur date. Les reformulations qui en sont
faites dans l'application relèvent, elles, de la CC BY-SA ci-dessus.
