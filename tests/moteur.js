/* Ethiket — tests de non-régression pour le moteur d'analyse et les quantités. */
import fs from "fs";
import vm from "vm";

const appSrc = fs.readFileSync("public/app.js", "utf8");
const src = fs.readFileSync("public/data.js", "utf8") + "\n"
  + fs.readFileSync("public/enjeux.js", "utf8") + "\n"
  + fs.readFileSync("public/moteur.js", "utf8") + "\n"
  + appSrc.match(/function qteGrammes\(q\)\{[\s\S]*?\n\}/)[0] + "\n"
  + appSrc.match(/function dedupAddTags\(rawTags\)\{[\s\S]*?\n\}/)[0] + "\n"
  + appSrc.match(/function resumePhraseEnjeu\(txt\)\{[\s\S]*?\n\}/)[0]
  + "\n;({analyse, analyseListe, splitIngTop, qteGrammes, dedupAddTags, resumePhraseEnjeu, pied_fiche, dateAncienne, fiche, enjeuxPourCode})";

const g = vm.runInNewContext(src, {});
let ko = 0;

function check(label, cond, detail) {
  if (!cond) ko++;
  console.log((cond ? "  ok   " : "  ECHEC") + " " + label.padEnd(42) + (cond ? "" : " -> " + detail));
}

// 1. Faux positifs évités
const rGuarana = g.analyse("Eau gazéifiée, extrait de guarana, sucre");
check("guarana != gomme de guar", rGuarana.add.length === 0, rGuarana.add.map(x => x.nom).join(", "));

const rVitE = g.analyse("Huile de tournesol, vitamine E 300 mg");
check("vitamine E 300 mg != E300", rVitE.add.length === 0, rVitE.add.map(x => x.nom).join(", "));

const rCmc = g.analyse("Lait, carboxyméthylcellulose");
check("CMC n'active que E466 (pas E460)", rCmc.add.length === 1 && rCmc.add[0].k[0] === "e466", rCmc.add.map(x => x.nom).join(", "));

// 2. Détections valides
const rSoda = g.analyse("Eau gazéifiée, colorant : caramel au sulfite d'ammonium (E150d), acidifiant : acide phosphorique (E338), édulcorants : aspartame (E951), acésulfame-K (E950), arômes naturels.");
check("soda: 4 additifs + 1 marqueur + 1 mélange", rSoda.add.length === 4 && rSoda.mar.length === 1 && rSoda.mel.length === 1,
  `add=${rSoda.add.length}, mar=${rSoda.mar.length}, mel=${rSoda.mel.length}`);

const rSulf = g.analyse("Vin blanc, conservateur : sulfite de sodium");
check("sulfite réel détecté (E220)", rSulf.add.some(x => x.k[0] === "e220"), rSulf.add.map(x => x.nom).join(", "));

const rGuar = g.analyse("Crème, épaississant : gomme de guar, arômes");
check("gomme de guar bien détectée", rGuar.add.some(x => x.k[0] === "e412") && rGuar.mar.length === 1,
  rGuar.add.map(x => x.nom).join(", "));

// 3. Quantités et lots multiples
check("500 g -> 500", g.qteGrammes("500 g") === 500, g.qteGrammes("500 g"));
check("1,5 l -> 1500", g.qteGrammes("1,5 l") === 1500, g.qteGrammes("1,5 l"));
check("6 x 33 cl -> 1980", g.qteGrammes("6 x 33 cl") === 1980, g.qteGrammes("6 x 33 cl"));
check("4x125g -> 500", g.qteGrammes("4x125g") === 500, g.qteGrammes("4x125g"));
check("2 × 500 ml -> 1000", g.qteGrammes("2 × 500 ml") === 1000, g.qteGrammes("2 × 500 ml"));

// 4. Dates de vérification par fiche et alerte d'expiration (> 1 an)
check("dateAncienne détecte >1 an (DD.MM.YYYY)", g.dateAncienne("15.12.2024") === true, g.dateAncienne("15.12.2024"));
check("dateAncienne détecte >1 an (FR)", g.dateAncienne("15 décembre 2024") === true, g.dateAncienne("15 décembre 2024"));
check("dateAncienne récente -> false", g.dateAncienne("17.12.2026") === false, g.dateAncienne("17.12.2026"));
check("pied_fiche reprend la date de la fiche", g.pied_fiche({ v: "17.12.2026" }).includes("17.12.2026"), g.pied_fiche({ v: "17.12.2026" }));
check("pied_fiche signale fiche expirée", g.pied_fiche({ v: "01.01.2024" }).includes("vérification ancienne"), g.pied_fiche({ v: "01.01.2024" }));

// 5. Analyse pédagogique de la liste (ordre, sucres fractionnés, allergènes dont ligatures)
const ingComplexe = "Farine de blé, chocolat noir (pâte de cacao, sucre, beurre de cacao, émulsifiant : lécithine de soja), œufs entiers, sirop de glucose-fructose, dextrose, sel, E220";
const items = g.splitIngTop(ingComplexe);
check("splitIngTop respecte les parenthèses", items.length === 7 && items[1].startsWith("chocolat noir ("), `len=${items.length}`);
const aList = g.analyseListe(ingComplexe);
check("analyseListe compte 7 ingrédients", aList.nbIng === 7 && aList.premiers.length === 3, `nb=${aList.nbIng}`);
check("analyseListe détecte >= 2 sucres séparés", aList.sucres.length >= 2, aList.sucres.join(", "));
check("analyseListe détecte blé, soja, œufs, E220",
  aList.allerg.includes("Gluten (céréales)") &&
  aList.allerg.includes("Soja") &&
  aList.allerg.includes("Œufs") &&
  aList.allerg.includes("Sulfites"),
  aList.allerg.join(", "));

const rVan = g.analyse("Sucre, huile de palme, noisettes, vanilline");
check("vanilline détectée dans Arômes", rVan.mar.some(x => x.nom === "Arômes"), rVan.mar.map(x => x.nom).join(", "));

const rRom = g.analyse("Farine, phosphate trisodique (E341iii), colorant E150, émulsifiant E476, gomme gellane (E418), chlorure de potassium (E508), saccharine (E954)");
check("sous-code romain E341iii et E150 détectés",
  rRom.add.some(x => x.k[0] === "e339") &&
  rRom.add.some(x => x.k[0] === "e150a") &&
  rRom.add.some(x => x.k[0] === "e476") &&
  rRom.add.some(x => x.k[0] === "e418") &&
  rRom.add.some(x => x.k[0] === "e508") &&
  rRom.add.some(x => x.k[0] === "e954"),
  rRom.add.map(x => x.k[0]).join(", "));

const fHtml = g.fiche(rRom.add.find(x => x.k[0] === "e476"), 0);
check("fiche() inclut le rôle fabricant", fHtml.includes("À quoi cela sert au fabricant"), fHtml.slice(0, 120));
check("enjeuxPourCode résout e420i via e420",
  g.enjeuxPourCode("e420i", { k: ["e420"] }).includes("Intestin"),
  g.enjeuxPourCode("e420i", { k: ["e420"] }).join(", "));

// 6. Déduplication des sous-codes OFF et synthèse vue rapide
const ded = g.dedupAddTags(["en:e322", "en:e322i", "en:e476", "en:e440", "en:e440i"]);
check("dedupAddTags retire e322/e440 si sous-code présent",
  ded.length === 3 && ded.includes("e322i") && ded.includes("e440i") && ded.includes("e476") && !ded.includes("e322"),
  ded.join(", "));
const phr = g.resumePhraseEnjeu("Première phrase courte. Deuxième phrase détaillée qui reste en vue complète.");
check("resumePhraseEnjeu ne garde que la première phrase",
  phr === "Première phrase courte.",
  phr);

console.log(ko ? ("\n" + ko + " echec(s)") : "\nTous les cas passent.");
if (ko) process.exit(1);
