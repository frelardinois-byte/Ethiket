# État des lieux d'Ethiket — 21 décembre 2026

Ce document existe pour qu'une conversation neuve n'ait pas à redécouvrir ce
qui est déjà connu. Entre le 15 et le 21 décembre 2026, l'application a été
relue par trois relectures indépendantes : la hiérarchie des preuves et des
sources, la pédagogie et la clarté, la cohérence avec la charte et les risques
juridiques. Une quatrième, sur la forme et l'accessibilité, s'est interrompue
sur une limite de forfait et n'a pas rendu de rapport.

**Chaque point ci-dessous a été recontrôlé dans le code le 21 décembre**, au
commit `423749e`, et non repris de mémoire. Une version antérieure de ce
document décrivait l'ancien dépôt `se-nourrir-informe` et était déjà fausse
sur plusieurs points : ne pas s'y fier.

---

## 1. Le dépôt

`frelardinois-byte/Ethiket` est le dépôt vivant. L'ancien,
`se-nourrir-informe`, est à plat, obsolète, et devrait être archivé : il a
reçu par erreur une semaine de corrections qui ont dû être reportées ensuite.

| Emplacement | Rôle |
|---|---|
| `CHARTE.md` | La loi du projet. En cas de divergence avec le code, le signaler plutôt que trancher. |
| `CAHIER-DES-CHARGES.md` | Ce qu'on construit, dans quel ordre, et comment on vérifie. |
| `public/` | L'application servie : `index.html`, `app.js`, `moteur.js`, `data.js`, `enjeux.js`, `groupes.js`, `labels.js`, les deux pages annexes. |
| `server.ts`, `package.json` | Serveur de développement et scripts. `npm test` lance les quatre suites. |
| `tests/` | `marques.js`, `securite.js`, `moteur.js`, `charte.js`. |
| `.github/workflows/pages.yml` | Déploiement sur GitHub Pages à chaque poussée sur `main`. |

---

## 2. Règles de méthode, nées d'erreurs réelles

Chacune vient d'une faute commise dans ce projet.

1. **Ne jamais attribuer à une agence un propos qu'elle n'a pas tenu.** La
   formule « risque élevé selon l'EFSA » traduisait un champ calculé par Open
   Food Facts. L'EFSA ne publie aucun classement de ce type.
2. **Vérifier chaque dose et chaque conclusion sur l'avis d'origine.** Sur
   huit entrées recontrôlées, trois étaient fausses, dont une conclusion
   d'agence purement inversée.
3. **« ADI not specified » et « no ADI could be established » disent le
   contraire l'une de l'autre.** La première est une conclusion positive : la
   dose chiffrée est jugée inutile. La seconde signale un manque de données.
4. **Ne pas annoncer une correction sans l'avoir relue.** Un remplacement peut
   échouer silencieusement sur une apostrophe échappée.
5. **Un rapport de relecture n'est pas une source.** Vérifier ses affirmations
   dans le code ou sur le document d'origine avant d'écrire quoi que ce soit.
6. **Vérifier dans quel dépôt on travaille.** Une semaine de corrections est
   partie dans l'ancien.
7. **Toute correction de calcul s'accompagne d'un test**, et le rendu est
   contrôlé dans les quatre combinaisons : clair/sombre × rapide/complète.

---

## 3. Corrigé et vérifié dans ce dépôt

**Faits et niveaux de preuve.** Sorbates E200/E202 : dose de 11 mg/kg
(EFSA 2019) et « Dose non dépassée », là où l'application affichait une
conclusion d'agence inversée. Six additifs sortis de « Non tranché » vers
« DJA jugée inutile » : E412, E414, E440, E460–E466, E471 — les tocophérols
E306–E309 restent en « Non tranché », où c'est exact. Les deux attributions
interdites à l'EFSA retirées. Huiles hydrogénées en niveau 1, polysorbate 80
en niveau 3.

**Sécurité et exactitude.** `esc()` échappe les guillemets — sans quoi Open
Food Facts, base publiquement modifiable, permettait d'exécuter du code
arbitraire. `groupeDe()` rattache par segment entier : « Prince de Bretagne »
ne reçoit plus l'amende de Mondelez. Le groupe NOVA réel est affiché, attribué
à Open Food Facts, et la divergence avec les marqueurs d'Ethiket est dite.

**Calculs.** Multipacks (« 6 × 33 cl » vaut 1980 g). Vitamines : « vitamine
E 300 mg » et « vit. E 400 UI » ne sont plus lus comme des additifs. Poudres :
les préparations, sirops et concentrés ne reçoivent plus les seuils des
liquides sous la mention « pour 100 ml ». `cc` vaut 1 ml. Carraghénanes :
un ingrédient nommé ne vaut plus qu'un code, E407 et E407a ne sont plus
comptés ensemble.

**Volet mises en cause.** Le champ `rep` existe et est rempli sur les huit
dossiers, et `tests/charte.js` vérifie que chaque dossier porte les mentions
requises. `dateAncienne()` signale les vérifications de plus d'un an. Chaque
dossier porte son lien de signalement. Cinq dossiers sur huit citent
désormais une source primaire.

**Outillage.** `pages.yml` lance les quatre suites avant toute publication,
et sur chaque proposition de modification : une entrée de dossier incomplète
ne peut plus partir en production. `CORRECTIONS.md` tient l'engagement de
l'article 7 de la charte.

**Lecture.** Une ligne « Preuve (≠ gravité) » s'affiche en vue rapide, et le
décompte des niveaux est réservé à la vue complète. Les deux tuiles « 4 » qui
invitaient à lire un cumul ont disparu du nouveau bloc. Les quatre
« huitante » de `filieres.html` sont corrigés, et les nombres y sont en
chiffres.

---

## 4. Ouvert

### 4.1 Trois dossiers citent encore la presse

La charte §4.4-6 exige le lien vers la source primaire, sans réserve, et
§2 ne range l'enquête de presse qu'au niveau le plus bas. Trois dossiers sur
huit s'appuient sur une dépêche — dont celui qui rapporte une mise en examen.
Rapporter une qualification pénale d'après un article, c'est la reprendre à
son compte sans avoir lu l'acte.

### 4.2 Le risque absolu est absent de toute l'application

Aucune occurrence de « risque absolu », aucun taux de base, aucun effectif
rapporté à une population. Tout l'axe santé est en risques relatifs : +58 %,
+46 %, +70 %. Un lecteur non spécialiste ne peut pas les situer, et lire
plusieurs fiches à la suite construit un risque cumulé que rien ne soutient.
Il faudrait une limite permanente de plus et une phrase de mise à l'échelle
sur chaque fiche portant un pourcentage élevé.

### 4.3 Le compteur met la vitamine C au rang des nitrites

Vérifié : une confiture « fraises, sucre, pectine, acide citrique, acide
ascorbique » affiche **trois marqueurs**, tous de niveau 3 — pectines, acide
ascorbique, acide citrique. Chacune de ces fiches dit elle-même qu'un effet
propre est invraisemblable ; celle des ascorbates écrit qu'elle est
« l'exemple qui montre pourquoi une appli ne doit pas transformer chaque
association en alerte ». L'architecture fait exactement ce que ce texte
dénonce. À l'inverse, le dioxyde de titane E171, dont l'autorisation a été
retirée, reste dans la fiche fourre-tout « Autres colorants ».

*Mise à jour du 21 décembre :* la présentation est corrigée en vue rapide (les
signaux à confirmer sont regroupés, seuls les marqueurs établis ou convergents
sont comptés) et les fiches de groupe n'attribuent plus leurs étiquettes à
toutes leurs substances. Restent ouverts (la question NOVA est réglée le même jour : seuls comptent les signes que NOVA nomme) : les phrases
« effet propre peu plausible » sans auteur nommé ; la séparation de l'E171 et des six colorants de
Southampton en fiches propres est faite (voir § 5) ; la fiche des benzoates
reste au niveau 2 alors que son seul argument est ce même essai, jugé limité
par l'EFSA, et doit être reprise. Pour le compte NOVA, trois limites connues :
les phosphates et citrates ne sont pas comptés tant que l'application ne lit
pas leur fonction déclarée (« sel émulsifiant : … ») ; « jus de pomme
concentré » et formes semblables ne sont pas reconnus, seuls « jus de fruit
concentré » et « concentré de jus » le sont ; les produits gardés avant le
21 décembre conservent dans l'historique et le panier leur ancien compte,
jusqu'au prochain scan.

### 4.4 Quatre fiches à reprendre sur le fond

- ~~**Glutamates E621**~~ *(corrigé le 21 décembre, voir CORRECTIONS.md)* : la fiche parlait d'une « dose sans effet observé »
  dépassée, là où l'EFSA parle de doses *associées à des effets indésirables*
  — l'inverse logique. Et la dose de 30 mg/kg n'est jamais affichée, sur
  l'additif où la question de la dose est la plus réelle.
- ~~**Sulfites E220**~~ *(corrigé le 21 décembre, voir CORRECTIONS.md)* : les pourcentages convertissent une marge d'exposition
  en dépassement de dose, ce qui n'a pas de sens et ne figure dans aucun avis.
- ~~**Carraghénanes E407**~~ *(corrigé le 21 décembre, voir CORRECTIONS.md)* : les dépassements viennent du scénario « fidèle à
  la marque », nommé « scénario affiné » dans la fiche — le mot « affiné »
  désigne le raffinement des données d'usage, pas l'hypothèse de consommation.
  Et la fiche affirme une proximité avec le carraghénane dégradé que l'EFSA
  dit non démontrée.
- ~~**Nitrites**~~ *(corrigé le 21 décembre, voir CORRECTIONS.md)* : le badge « Établi » couvre visuellement des associations
  (prostate, diabète) qui viennent d'une seule cohorte et ne sont établies par
  personne. Il manque, pour le groupe 1 du CIRC, la clé de lecture déjà
  parfaitement écrite pour l'aspartame.
- ~~**Barème incohérent**~~ *(règle tranchée et appliquée le 21 décembre, voir CORRECTIONS.md ; carraghénanes en attente)* : l'aspartame est en niveau 2, les sorbates en
  niveau 3, pour la même situation — trois pathologies dans une seule cohorte.
  Le critère « plusieurs pathologies » est faible : dans une même cohorte,
  multiplier les issues multiplie surtout les tests.

### 4.5 Langue et lisibilité

- **EFSA** n'est développé que dans un seul fichier, alors que le sigle est le
  plus employé de l'application. Même constat pour JECFA, Oqali et CIRC.
- **« Non renseigné »** (onze occurrences) et « Non tranché » se lisent tous
  deux comme « rien à signaler », donc « sans danger ». Propositions :
  « Pas de fiche ici » et « Aucune dose fixée ».
- **« quitus »**, terme de droit comptable, apparaît trois fois.
- `nova_group` est le seul champ d'Open Food Facts inséré dans le HTML sans
  passer par `esc`. Risque faible, hygiène à coût nul.
- Les **trois limites cardinales** sont toujours dans un `<details>` repliable.
- Le **pourcentage d'ultra-transformés du panier** est un score agrégé calculé
  par Ethiket, que la charte §6 s'interdit. Défendable sur le fond — c'est le
  seul indicateur qui parle de la même chose que les cohortes — mais il faut
  alors inscrire l'exception dans la charte, ou afficher la fraction brute.

---

## 5. Vérifié sur source primaire, et ce qui ne l'a pas été

**Recontrôlé sur l'avis** : E200/E202, E220, E306–E309, E407, E412, E414,
E440, E460–E466, E471, E621, et les cohortes NutriNet sur les nitrites et
nitrates. Le 21 décembre : E171 (avis de l'EFSA du 6 mai 2021, règlement (UE)
2022/63, avis de Santé Canada et de FSANZ de 2022), et pour les six colorants
de Southampton l'étude elle-même (McCann et al., 2007), l'avis de l'EFSA de
mars 2008 et la date d'application de l'annexe V (20 juillet 2010).

**Non recontrôlé** : E249, E251, E331, E339, E950, E951, E955, E1404, les
caramels E150a à E150d et les colorants E100 à E172 (hors E171), y compris
les doses admissibles propres à chacun des six colorants de Southampton, reprises
telles quelles de l'ancienne fiche. Les doses et dates sont
données telles qu'elles ont été recueillies. Vu le taux d'erreur de
l'échantillon vérifié — trois sur huit — un contrôle exhaustif avis par avis
reste nécessaire, et devrait être tracé dans `incertitudes.html` avec la date
et l'avis consulté.
