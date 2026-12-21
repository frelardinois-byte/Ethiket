# Cahier des charges d'Ethiket

**Statut :** validé par Frédéric le 21 décembre 2026 (rédigé le 20). Reste ouvert : le jeu de 20 produits de référence (§ 4.4).
**Où il vit :** à la racine du dépôt de référence, à côté de `CHARTE.md`.

## 0. À lire avant toute modification (pour toute personne ou IA qui touche au code)

Ce document dit **ce qu'on construit, dans quel ordre, et comment on vérifie que c'est fait**. La `CHARTE.md` dit **ce que l'application a le droit d'afficher**. En cas de conflit, la charte l'emporte toujours.

Avant d'écrire une ligne de code, l'outil (Claude, AI Studio ou autre) doit :

1. lire `CHARTE.md` et ce cahier en entier ;
2. reformuler la demande en une phrase, puis en **critères vérifiables** (« c'est fait quand… ») ;
3. annoncer la **difficulté** (voir § 8) et ce qui pourrait casser ;
4. vérifier que la demande entre dans le **périmètre de la version en cours** (§ 4). Si elle n'y entre pas, le dire et proposer de la noter dans les idées pour plus tard (§ 10) plutôt que de la coder ;
5. après la modification, mettre à jour le **journal des décisions** (§ 11) si une décision a changé.

## 1. Le projet en une phrase

Ethiket est une application web gratuite qui, à partir du code-barres ou de la liste d'ingrédients d'un produit alimentaire, montre **ce que l'on sait réellement** de son degré de transformation et de ses additifs, **à quel point c'est établi**, et **qui l'affirme**.

- **Public visé :** des personnes sensibilisées mais pas forcément informées ni documentées.
- **Priorité :** la précision avant l'étendue. Mieux vaut se taire que d'afficher quelque chose de faux.
- **Cadre scientifique :** l'épidémiologie nutritionnelle indépendante, en particulier la cohorte NutriNet-Santé (Mathilde Touvier) ; principe de précaution, avec un niveau de preuve gradué.

**Ce qu'Ethiket n'est pas :** un clone de Yuka. Sur ce point, Ethiket est *l'anti-Yuka* : Yuka donne une note sur 100 ; Ethiket ne dira jamais « ce produit vaut 32/100 ». Il montre ce qu'on sait et à quel point c'est établi, et le lecteur décide (charte, § 1 et § 6). Le projet ne doit donc jamais être présenté comme « une application comme Yuka », ni à un outil, ni au public. Toute proposition de note, de score ou de classement global est à refuser d'emblée.

## 2. État des lieux au 20 décembre 2026

### 2.1 Deux copies de l'application évoluent séparément

| | `frelardinois-byte/se-nourrir-informe` | `frelardinois-byte/Ethiket` |
| :--- | :--- | :--- |
| Origine | Dépôt d'origine, modifié surtout par Claude | Créé le 18 décembre, structure typique d'AI Studio (`server.ts`, `metadata.json`) |
| Dernière modification | 20 décembre (correction de quatre calculs faux) | 18 décembre |
| Taille de `app.js` | ≈ 1 100 lignes | ≈ 2 100 lignes |
| Tests | `calculs`, `marques`, `securite` | `charte`, `moteur`, `marques`, `securite` |
| Ajouts propres | Corrections multipacks, poudres, vitamines, codes déduits (20 déc.) | Scan depuis une photo, portion, historique ultra-transformation, recherche d'additifs |

**Conséquence :** les mêmes défauts sont corrigés deux fois, différemment, ou pas du tout. Exemple vérifié : dans `Ethiket`, « cc » vaut encore 10 ml au lieu de 1, et les boissons en poudre reçoivent toujours les seuils des liquides. Ces deux défauts ont été corrigés le 20 décembre dans l'autre copie seulement.

`Ethiket/package.json` déclare React, Vite, Tailwind, Express et l'API Gemini. L'application publiée (dossier `public/`) n'a pas l'air d'en utiliser la plupart. C'est à vérifier avant de les retirer.

### 2.2 Ce qui existe déjà (dans l'une ou l'autre copie)

- Scan du code-barres par la caméra ou depuis une photo, saisie manuelle du code, saisie de la liste d'ingrédients (fonctionne hors ligne).
- Repères nutritionnels (Nutri-Score, seuils de l'agence britannique), allergènes.
- Degré de transformation : groupe NOVA d'Open Food Facts **et**, à part, les marqueurs repérés par Ethiket ; la divergence entre les deux est dite.
- Une pastille de niveau de preuve par marqueur, sur trois niveaux ; l'enjeu est dit en mots, sans couleur.
- Labels, bio, Green-Score, huile de palme, origine déclarée.
- Prix rapporté aux 100 g et aux 100 kcal.
- Volet entreprises (« mises en cause ») et territoires occupés, selon la charte.
- Pages documentaires : filières, incertitudes.
- Publication sur GitHub Pages, sans serveur ni dépendance à un CDN.

**Constat :** l'application couvre déjà beaucoup plus que la version 1 décidée ci-dessous. La lenteur ressentie ne vient pas d'un manque de fonctions, mais d'un périmètre qui s'étend à chaque séance sans que rien ne soit déclaré terminé.

## 3. Décision préalable : un seul dépôt de référence

**Règle :** un seul dépôt reçoit des modifications. L'autre est archivé sur GitHub (lecture seule) et n'est plus modifié par aucun outil.

**Décidé le 21 décembre 2026 :** `Ethiket` est le dépôt de référence (nom définitif, fonctions plus complètes, test de conformité à la charte). Il faut y reporter d'abord :

1. les quatre corrections de calcul du 20 décembre (multipacks, poudres, vitamines lues comme additifs, codes déduits d'un nom) ;
2. le fichier `tests/calculs.js` et ses 30 cas.

Ensuite seulement, archiver `se-nourrir-informe`.

`se-nourrir-informe` ne reçoit plus aucune modification à partir de cette date.

## 4. Version 1 : le périmètre

### 4.1 Objectif

**Dire de façon fiable si un produit est ultra-transformé, pourquoi, et avec quel niveau de preuve**, parce que c'est le risque sanitaire principal.

### 4.2 Parcours de l'utilisateur

1. La personne scanne un produit (caméra ou photo) ou tape son code ; à défaut, elle colle la liste d'ingrédients.
2. L'écran affiche en tête le nom, la photo (ou la mention de son absence) et le **bloc transformation** :
   - le groupe NOVA tel qu'Open Food Facts le publie, attribué à Open Food Facts ;
   - la liste des marqueurs d'ultra-transformation repérés par Ethiket dans les ingrédients ;
   - pour chaque marqueur : sa pastille de niveau de preuve (établi, convergent, signal à confirmer), l'enjeu en mots attribué à une autorité nommée et datée, et un lien vers sa fiche ;
   - si NOVA et les marqueurs divergent, une phrase qui le dit ;
   - si la donnée manque, l'état exact, parmi les quatre états de la charte (§ 3.1).
3. Les trois limites permanentes restent visibles : dose inconnue, risque mesuré sur l'alimentation entière et non sur un produit isolé, niveau de preuve différent du degré de gravité.

### 4.2 bis Deux vues de la même fiche (décidé le 21 décembre 2026)

L'application offre deux vues, au choix de l'utilisateur. Le code d'`Ethiket` les contient déjà (« Vue rapide » et « Tout afficher »).

- **Vue rapide :** elle donne **la conclusion de toutes les informations**, mais de façon très courte, claire et lisible, pour décider d'un achat en magasin, le produit en main. Une ligne par volet, toujours dans le même ordre, l'ultra-transformation en premier. Chaque ligne énonce un fait, sans verdict. Pas de long texte. Un geste suffit pour passer à la vue complète, ou au détail d'une ligne. **Exception :** le volet entreprises (mises en cause, territoires occupés, pratiques vertueuses) n'apparaît **pas** dans la vue rapide, même en résumé. Une ligne ne peut pas porter les six mentions exigées par la charte (§ 4.4), et un simple décompte ferait un réquisitoire. Ce volet n'existe qu'en vue complète.
- **Vue complète :** exhaustive et structurée, mais toujours lisible, pédagogique et informative. Elle contient les fiches complètes (étude, effectif, financeur, contestations), les ingrédients, l'enjeu attribué à une autorité nommée et datée, et le glossaire.

**Règles communes aux deux vues :**

- La charte s'applique à la vue rapide comme à la vue complète. Être bref ne permet pas de résumer en verdict : pas de note, pas de « bon / mauvais », pas de couleur sur l'enjeu.
- L'information essentielle sur l'ultra-transformation doit être visible **dans la vue rapide**. Point à corriger, constaté dans le code le 21 décembre : l'alerte « Produit ultra-transformé (NOVA 4) » (`blocAlerteUltra`) n'apparaît aujourd'hui que dans la vue complète.
- Une absence de donnée se dit dans les deux vues, jamais par une case vide.

### 4.3 Critères d'acceptation : la version 1 est terminée quand…

- [ ] un seul dépôt est actif, l'autre est archivé ;
- [ ] tous les tests passent (`npm test` ou équivalent) ;
- [ ] sur un **jeu de 20 produits réels de référence** (§ 4.4), le bloc transformation affiche pour chacun le bon groupe NOVA, les bons marqueurs, sans aucun additif inventé ;
- [ ] pour un produit absent d'Open Food Facts, l'application le dit et propose la saisie des ingrédients ;
- [ ] pour un produit sans liste d'ingrédients, l'application le dit au lieu de conclure « aucun marqueur » ;
- [ ] chaque fiche de marqueur affichée comporte : l'étude, l'effectif, le financeur (ou « financement non déclaré »), ce qui est contesté ;
- [ ] le niveau de preuve de chaque marqueur existant a été relu selon la règle du § 6.1 : aucun résultat d'une seule cohorte n'est affiché au-dessus de « signal à confirmer » ;
- [ ] les deux vues (rapide et complète) respectent la charte ; la vue rapide montre l'alerte d'ultra-transformation, les marqueurs et leurs pastilles ;
- [ ] le parcours fonctionne sur un téléphone (iPhone et Android), y compris l'appareil photo ;
- [ ] Frédéric a testé lui-même les 20 produits et validé.

### 4.4 Jeu de produits de référence

À constituer par Frédéric : **20 produits achetés couramment en Belgique**, avec leur code-barres, répartis à peu près ainsi :

- 5 produits bruts ou peu transformés (NOVA 1-2) ;
- 5 produits transformés (NOVA 3) ;
- 7 produits ultra-transformés (NOVA 4), dont au moins un multipack, une boisson en poudre et un produit allégé ;
- 3 cas pièges : un produit absent d'Open Food Facts, un produit sans liste d'ingrédients, un produit dont la liste mentionne une vitamine (« vitamine E »).

Pour chacun, noter le résultat attendu. Ce tableau devient un test automatique.

## 5. Hors version 1 : gelé

Les fonctions suivantes **restent dans l'application** mais sont **gelées** jusqu'à la validation de la version 1 : on n'y ajoute rien ; on n'y corrige que ce qui afficherait une information fausse.

- repères nutritionnels, allergènes, prix ;
- labels, bio, végane, Green-Score, environnement, origine ;
- volet entreprises, territoires occupés, pratiques vertueuses ;
- pages filières et incertitudes ;
- mode enquête, contribution à Open Food Facts.

**Décidé le 21 décembre 2026 :** elles restent visibles. Leur conclusion apparaît en une ligne dans la vue rapide, et leur détail dans la vue complète (§ 4.2 bis). « Gelé » concerne le développement, pas l'affichage.

**Version 2 envisagée** (ordre à décider après la version 1) : végane et bio vérifiés, puis le volet éthique, sur la voie prudente déjà choisie.

## 6. Données

- **Produits :** Open Food Facts (licence ODbL), interrogé depuis le navigateur. Groupe NOVA, ingrédients, additifs, catégories, quantité.
- **Fiches de preuve :** rédigées dans le dépôt (`data.js`, `enjeux.js`, `groupes.js`, `labels.js`), sous licence CC BY-SA 4.0.
- **Sources admises :** celles de la charte (§ 8). Les chiffres de 2026 tirés de communiqués restent signalés « à vérifier sur l'article ».
- **Règle sur les données absentes :** ne jamais deviner. Une donnée manquante est affichée comme manquante.

### 6.1 Poids des études : le consensus, d'où qu'il vienne

**Principe (décidé le 21 décembre 2026) :** Ethiket accorde de l'importance à ce qui a un caractère scientifique reconnu par un consensus significatif, d'où qu'il vienne, que la nouvelle soit bonne ou mauvaise. Aucune étude n'est écartée à cause de son financeur, et aucune n'est retenue parce qu'elle va dans le sens de la prudence.

**Traduction opérationnelle (validée le 21 décembre 2026) :**

- Le niveau de preuve d'un marqueur dépend de la **convergence** des résultats et de la reconnaissance par une **autorité publique indépendante** (les trois niveaux de la charte), jamais d'une étude isolée.
- Une étude seule, quel que soit son financeur, ne peut ni faire monter ni faire descendre un niveau. Elle peut seulement apparaître comme « signal à confirmer ».
- **Niveau « convergent » (décidé le 21 décembre 2026) :** il exige soit au moins deux populations indépendantes (cohortes et équipes distinctes) qui trouvent la même association, soit une cohorte appuyée par un autre type de preuve chez l'humain (essai d'intervention, par exemple). Une étude en laboratoire sur du matériel d'origine humaine (cellules, tissus, microbiote cultivé) est une preuve mécanistique, pas une preuve chez l'humain, comme dans le préambule du CIRC. Plusieurs pathologies trouvées dans une même cohorte ne suffisent pas : elles partagent les mêmes biais, et multiplier les issues étudiées multiplie les associations dues au hasard.
- Le financeur de chaque étude citée est toujours affiché (charte, § 3), y compris quand c'est l'industrie. Le lecteur voit qui a payé ; ce n'est pas un motif d'exclusion.
- Les bonnes nouvelles s'affichent comme les mauvaises : une dose jugée sans risque par une autorité, une association non confirmée par d'autres travaux.
- Le principe de précaution reste présent par un seul canal : les signaux à confirmer sont affichés, avec ce niveau, et jamais présentés comme établis.

**Conséquence assumée :** beaucoup de résultats issus d'une seule cohorte, y compris de NutriNet-Santé (émulsifiants, nitrites…), s'afficheront comme « signal à confirmer » tant qu'ils n'auront pas été reproduits par d'autres équipes ou repris par une autorité. Les niveaux évolueront avec la recherche ; chaque fiche porte sa date de dernière vérification.

Cette règle remplace la décision antérieure d'exclure les études financées par l'agroalimentaire.

## 7. Contraintes techniques

- Site statique publié sur GitHub Pages : pas de serveur à faire tourner, pas de clé d'API à cacher.
- Aucune dépendance à un CDN : les bibliothèques sont incluses dans le dépôt.
- Aucune collecte de données personnelles, aucun compte utilisateur, aucun traceur.
- Le téléphone d'abord ; l'application s'installe sur l'écran d'accueil et fonctionne hors ligne pour la saisie d'ingrédients.
- Interface en français.
- **Pas d'IA qui rédige du texte dans l'application (décidé le 21 décembre 2026).** Tout texte affiché vient de fiches rédigées, sourcées et vérifiées à l'avance. Une IA générative qui écrirait au moment du scan pourrait inventer une étude ou prêter à une autorité des mots qu'elle n'a pas employés, ce que la charte interdit.
  - **Seule exception admise :** lire une étiquette photographiée (liste d'ingrédients) quand le produit est absent d'Open Food Facts. L'IA transcrit, elle n'explique pas. Le texte transcrit est montré à l'utilisateur pour qu'il le vérifie avant l'analyse. *Hors version 1.*
  - **À faire :** retirer de `metadata.json` la déclaration Gemini, et de `package.json` les dépendances inutilisées (Gemini, React, Vite, Tailwind, Express, et `server.ts` si le site reste statique), après avoir vérifié que rien ne casse.
- Code sous AGPL v3, contenus sous CC BY-SA 4.0 (voir `LICENCES.md`).

## 8. Règles de travail

**Un seul outil à la fois** sur le dépôt de référence. Si Claude et AI Studio sont utilisés tous les deux, chacun commence par lire ce cahier, et jamais pendant la même séance.

**Une demande = une modification.** Pas de séance qui touche à cinq blocs à la fois.

**Échelle de difficulté**, annoncée avant chaque modification :

| Niveau | Signification | Exemple |
| :--- | :--- | :--- |
| Facile | Quelques lignes, un seul fichier, risque faible | Changer un texte, une couleur, corriger une fiche |
| Moyen | Plusieurs fichiers ou une logique de calcul ; à tester sur le jeu de référence | Ajouter un marqueur, corriger la lecture des quantités |
| Difficile | Touche à la structure, aux données externes ou à plusieurs volets ; peut casser autre chose | Changer de dépôt, ajouter une source de données, refondre l'écran produit |
| Hors de portée pour l'instant | Pas de donnée fiable, ou un projet de recherche à lui seul | Classer automatiquement un produit « éthique » |

**Une modification est terminée quand :**

1. les tests passent ;
2. elle a été vérifiée sur au moins trois produits du jeu de référence ;
3. le message de commit, en français, dit **ce qui était faux et pourquoi c'est corrigé** (comme le commit du 20 décembre) ;
4. le journal des décisions est à jour si une décision a changé.

## 9. Questions ouvertes, à trancher par Frédéric

1. ~~Dépôt de référence~~ : tranché le 21 décembre, c'est `Ethiket` (§ 3).
2. ~~« Comme Yuka »~~ : tranché le 21 décembre, Ethiket est l'anti-Yuka sur la note (§ 1).
3. ~~Études financées par l'industrie~~ : tranché le 21 décembre (§ 6.1).
4. ~~Fonctions gelées~~ : tranché le 21 décembre, visibles, en une ligne dans la vue rapide (§ 5).
5. ~~API Gemini~~ : tranché le 21 décembre, pas d'IA rédactrice ; exception pour la lecture d'étiquette (§ 7).
6. **Jeu de référence :** quels 20 produits ? (§ 4.4) — *seule question encore ouverte ; elle ne bloque pas le début du travail.*

## 10. Idées pour plus tard

*(Toute demande hors périmètre est notée ici, datée, au lieu d'être codée.)*

- 21 déc. 2026 : lecture d'une étiquette photographiée par IA, pour les produits absents d'Open Food Facts ; transcription seule, vérifiée par l'utilisateur (§ 7).
- 21 déc. 2026 : en vue complète, une fiche « Ce que dit la recherche sur l'ultra-transformation » : le risque associé n'est pas uniforme selon les sous-groupes (cohortes américaines 2023 et 2024, EPIC 2024 : boissons sucrées et viandes transformées associées à un risque plus élevé, pains complets, céréales, yaourts et produits à base de fruits non), avec la réserve des auteurs eux-mêmes (analyses de substitution nécessaires). À vérifier sur les articles avant rédaction.
- 21 déc. 2026 : lire la fonction déclarée sur l'étiquette (« sel émulsifiant : … », « acidifiant : … ») pour compter les phosphates et citrates selon la règle de NOVA.
- 21 déc. 2026 : reconnaître « jus de pomme concentré », « jus d'orange concentré » et formes semblables.

## 11. Journal des décisions

| Date | Décision |
| :--- | :--- |
| déc. 2026 | Principe de précaution toujours, avec un niveau de preuve gradué sur trois niveaux. |
| déc. 2026 | Recherche indépendante et universitaire privilégiée ; signaux d'alarme gardés d'où qu'ils viennent. *(Précisé le 21 décembre, voir plus bas.)* |
| déc. 2026 | Public : personnes sensibilisées mais pas forcément documentées ; précision maximale d'abord. |
| déc. 2026 | Nom : Ethiket (étiquette + éthique). |
| déc. 2026 | Volet éthique : la voie la plus prudente et la plus pédagogique, d'abord. |
| 16 déc. 2026 | Licences : AGPL v3 pour le code, CC BY-SA 4.0 pour les contenus. |
| 16 déc. 2026 | Quatrième domaine du volet entreprises : atteintes aux consommateurs constatées par une autorité publique. |
| 17 déc. 2026 | Charte éditoriale révisée ; aucune note globale, aucune note de gravité. |
| 20 déc. 2026 | **Version 1 = l'ultra-transformation seule**, parce que c'est le vrai risque sanitaire et alimentaire. |
| 20 déc. 2026 | Création de ce cahier des charges. |
| 21 déc. 2026 | **Dépôt de référence : `Ethiket`.** `se-nourrir-informe` sera archivé une fois les corrections du 20 décembre reportées. |
| 21 déc. 2026 | **Ethiket est l'anti-Yuka sur la note :** jamais de note ni de score global ; le projet n'est plus décrit comme « une application comme Yuka ». |
| 21 déc. 2026 | **Poids des études :** ce qui compte est le consensus scientifique significatif, d'où qu'il vienne, bonnes ou mauvaises nouvelles. Remplace la règle d'exclusion des études financées par l'industrie (§ 6.1). Conséquence acceptée : les résultats d'une seule cohorte, NutriNet-Santé compris, restent « signal à confirmer » jusqu'à réplication. |
| 21 déc. 2026 | **Deux vues :** une vue rapide qui donne la conclusion de toutes les informations, très courte, claire, utile pour décider d'un achat en magasin ; et une vue complète, exhaustive, structurée, pédagogique. La charte s'applique aux deux (§ 4.2 bis). Les fonctions gelées restent visibles. |
| 21 déc. 2026 | **Volet entreprises absent de la vue rapide**, même en résumé ; il n'existe qu'en vue complète. |
| 21 déc. 2026 | **Pas d'IA qui rédige du texte dans l'application.** Seule exception future : transcrire une étiquette photographiée. Les restes Gemini laissés par AI Studio seront retirés. |
| 21 déc. 2026 | **Signaux à confirmer en vue rapide :** le niveau de preuve n'est jamais retiré ni abaissé sur le jugement d'Ethiket ; un résultat d'une seule cohorte reste « signal à confirmer » (§ 6.1). La vue rapide compte et montre un par un les seuls marqueurs établis ou convergents, et regroupe les signaux à confirmer sur une ligne. Un jugement « effet propre peu plausible » ne reste dans une fiche que s'il est attribué à une source nommée. |
| 21 déc. 2026 | **Signes d'ultra-transformation :** seuls comptent ceux que NOVA nomme (Monteiro et al., 2019, et tableau S1) : substances d'usage culinaire rare et additifs « cosmétiques ». Conservateurs, antioxydants, acidifiants, poudres à lever, humectants et affermissants ne sont pas comptés. Phosphates et citrates ne compteront que déclarés comme sels émulsifiants. Ce compte est distinct du niveau de preuve et de la décision d'autorité. |
| 21 déc. 2026 | **Barème des niveaux de preuve :** « convergent » exige deux populations indépendantes, ou une cohorte appuyée par un autre type de preuve chez l'humain ; plusieurs pathologies dans une même cohorte restent « signal à confirmer » (§ 6.1, charte § 2). Conséquence : nitrates ajoutés, aspartame, acésulfame-K, benzoates et les deux mélanges passent au niveau 3, puis les carraghénanes (preuve de laboratoire = preuve mécanistique). |
