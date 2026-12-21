/* Ethiket — tests de non-régression pour le moteur d'analyse et les quantités. */
import fs from "fs";
import vm from "vm";

const appSrc = fs.readFileSync("public/app.js", "utf8");
const src = fs.readFileSync("public/data.js", "utf8") + "\n"
  + fs.readFileSync("public/enjeux.js", "utf8") + "\n"
  + fs.readFileSync("public/moteur.js", "utf8") + "\n"
  + appSrc.match(/function qteGrammes\(q\)\{[\s\S]*?\n\}/)[0] + "\n"
  + appSrc.match(/const PAS_LIQUIDE=[^;]+;/)[0] + "\n"
  + appSrc.match(/function estBoisson\(p\)\{[\s\S]*?\n\}/)[0] + "\n"
  + appSrc.match(/function dedupAddTags\(rawTags\)\{[\s\S]*?\n\}/)[0] + "\n"
  + appSrc.match(/function resumePhraseEnjeu\(txt\)\{[\s\S]*?\n\}/)[0]
  + "\n;({analyse, analyseListe, splitIngTop, qteGrammes, estBoisson, dedupAddTags, resumePhraseEnjeu, pied_fiche, dateAncienne, fiche, enjeuxPourCode, enjeuxDe, etiquettesLigne, rangerMarqueurs, porteurs, decisionDe, signesNova, signeNova, ENJEUX: (typeof ENJEUX!=='undefined'?ENJEUX:null)})";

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

/* --- Poudres jugées comme des liquides ------------------------------------
   Open Food Facts donne les nutriments d'un cacao en poudre pour 100 g de
   poudre. Les seuils des boissons, deux fois plus bas, ne s'y appliquent pas,
   et l'unité affichée doit rester le gramme. */
const boisson = t => g.estBoisson({ categories_tags: t });
check("poudre : préparation pour boisson", boisson(["en:beverage-preparations"]) === false, "jugée liquide");
check("poudre : boisson instantanée", boisson(["en:instant-drinks"]) === false, "jugée liquide");
check("poudre : cacao", boisson(["en:beverages", "en:cocoa-powders"]) === false, "jugée liquide");
check("sirop", boisson(["en:beverages", "en:syrups"]) === false, "jugé liquide");
check("soda reste une boisson", boisson(["en:sodas"]) === true, "non reconnu");
check("eau reste une boisson", boisson(["en:waters"]) === true, "non reconnue");
check("jus reste une boisson", boisson(["en:juices"]) === true, "non reconnu");
check("biscuit n'est pas une boisson", boisson(["en:biscuits"]) === false, "jugé liquide");

/* --- 1 cc vaut 1 ml, pas 10 ---------------------------------------------- */
check("20 cc = 20 g", g.qteGrammes("20 cc") === 20, "obtenu " + g.qteGrammes("20 cc"));

/* --- Un ingrédient nommé ne vaut qu'un code -------------------------------
   « Carraghénanes » engendrait E407 et E407a, deux additifs distincts dont un
   seul peut être présent, et ce total gonflé déclenchait un profil de mélange
   sur deux substances nommées seulement. */
const car = g.analyse("Eau, sucre, carraghenanes, gomme de guar, amidon modifie");
const e407 = [...car.cs].filter(x => /^e407/.test(x));
check("carraghénanes : un seul code", e407.length === 1, "obtenu " + JSON.stringify(e407));
check("pas de profil sur deux substances", car.mel.length === 0, car.mel.length + " profil(s)");
const decl = g.analyse("E407, E412, E415, E440");
check("profil conservé sur codes déclarés", decl.mel.length > 0, "aucun profil");

/* --- Une fiche de groupe ne prête pas ses étiquettes à chaque substance ----
   La fiche « Autres colorants » réunit des substances aux statuts opposés.
   Ses étiquettes s'appliquaient en bloc : un produit au curcuma affichait
   « Retiré du marché » et « Dose dépassée », qui ne concernent que d'autres
   colorants. Seules les étiquettes des codes réellement présents s'affichent. */
const enjDe = (txt) => { const r = g.analyse(txt); return r.add.map(a => g.enjeuxDe(a)); };
const cur = enjDe("Sucre, colorant : curcumine")[0];
check("curcumine : pas « Retiré du marché »", !cur.enj.includes("Retiré du marché"), cur.enj.join(", "));
check("curcumine : pas « Dose dépassée »", !cur.enj.includes("Dose dépassée"), cur.enj.join(", "));
const tio = enjDe("Sucre, colorant : E171")[0];
check("E171 : « Retiré du marché »", tio.enj.includes("Retiré du marché"), tio.enj.join(", "));
check("E171 : pas « Attention… enfant »", !tio.enj.some(x => /enfant/.test(x)), tio.enj.join(", "));
const azo = enjDe("Sucre, E129")[0];
check("E129 : mention enfant, pas retrait", azo.enj.some(x => /enfant/.test(x)) && !azo.enj.includes("Retiré du marché"), azo.enj.join(", "));
const car150 = enjDe("Eau, E150a")[0];
check("E150a : pas « Dose dépassée »", !car150.enj.includes("Dose dépassée"), car150.enj.join(", "));
const e133 = enjDe("Sucre, E133")[0];
check("E133 : ANSES non hérité d'un autre code", e133.anses === false, "anses=" + e133.anses);
const mix = g.etiquettesLigne(enjDe("Bonbon : E132, E133")[0]);
check("plusieurs codes : étiquette accolée au code", /E132 : Dose non dépassée/.test(mix) && /E133 : Dose dépassée/.test(mix), mix);
const nitr = enjDe("Porc, sel, nitrite de sodium")[0];
check("fiche simple inchangée (nitrites)", nitr.enj.length > 0, "aucune étiquette");

/* --- Vue rapide : les signaux à confirmer ne sont pas au rang des faits établis ---
   Une confiture « fraises, sucre, pectine, acide citrique, acide ascorbique »
   affichait trois pastilles au même rang qu'une charcuterie. Le niveau 3 est
   exact (une seule cohorte) ; c'est la présentation qui trompait. Seuls les
   marqueurs établis ou convergents comptent comme porteurs et s'affichent un
   par un ; les signaux à confirmer tiennent sur une ligne repliable. */
const itemsDe = (txt) => { const r = g.analyse(txt);
  return [...r.add, ...r.mar].map((o, i) => ({ niv: o.niv, nom: o.nom, html: '<button data-mk="' + i + '" data-niv="' + o.niv + '"></button>' })); };
const confiture = itemsDe("Fraises, sucre, pectine, acide citrique, acide ascorbique");
check("confiture : zéro marqueur porteur", g.porteurs(confiture).length === 0, g.porteurs(confiture).map(x => x.nom).join(", "));
const hConf = g.rangerMarqueurs(confiture);
check("confiture : « Aucun marqueur établi ou convergent »", /Aucun marqueur établi ou convergent/.test(hConf), hConf.slice(0, 120));
const avantDetails = hConf.split("<details")[0];
check("confiture : aucune pastille hors de la ligne repliée", !/data-niv="3"/.test(avantDetails), avantDetails.slice(0, 160));
check("confiture : la ligne nomme les trois signaux", /3 signaux à confirmer/.test(hConf) && /Pectines/.test(hConf) && /Acide citrique/.test(hConf) && /ascorbique/.test(hConf), hConf.slice(0, 300));
const charcut = itemsDe("Porc, sel, dextrose, arôme, antioxydant : ascorbate de sodium, conservateur : nitrite de sodium");
check("charcuterie : nitrites porteur", g.porteurs(charcut).some(x => /Nitrites/.test(x.nom)), g.porteurs(charcut).map(x => x.nom).join(", "));
const hCh = g.rangerMarqueurs(charcut);
check("charcuterie : nitrites en tête, hors ligne repliée", /data-niv="1"/.test(hCh.split("<details")[0]) && /1 marqueur établi ou convergent/.test(hCh), hCh.slice(0, 160));
const deuxCodes = [{ niv: 1, nom: "Nitrites (E249, E250)", html: "<b>E249</b>" }, { niv: 1, nom: "Nitrites (E249, E250)", html: "<b>E250</b>" }];
check("deux codes d'une fiche : un seul marqueur compté", /1 marqueur établi ou convergent/.test(g.rangerMarqueurs(deuxCodes)), g.rangerMarqueurs(deuxCodes).slice(0, 80));

/* --- Les décisions d'autorité restent visibles en vue rapide ----------------
   Le dioxyde de titane E171, dont l'autorisation a été retirée, et les six
   colorants à mention obligatoire étaient enfouis dans « Autres colorants ».
   Ils ont leur fiche, gardent un niveau 3 (aucun effet établi chez l'humain),
   et leur décision d'autorité s'affiche hors de la ligne repliée. */
const itemsDec = (txt) => { const r = g.analyse(txt);
  return [...r.add, ...r.mar].map((o, i) => ({ niv: o.niv, nom: o.nom, dec: g.decisionDe(o), html: '<button data-mk="' + i + '" data-nom="' + o.nom + '"></button>' })); };
const bonbon = itemsDec("Sucre, sirop de glucose, colorants : E171, E129, E133, arôme");
const hB = g.rangerMarqueurs(bonbon), visible = hB.split("<details")[0];
check("E171 a sa fiche propre", bonbon.some(x => x.nom === "Dioxyde de titane (E171)"), bonbon.map(x => x.nom).join(" | "));
check("E129 dans la fiche à mention obligatoire", bonbon.some(x => /mention obligatoire/.test(x.nom)), bonbon.map(x => x.nom).join(" | "));
check("décision E171 visible en vue rapide", /règlement \(UE\) 2022\/63/.test(visible) && /Dioxyde de titane/.test(visible), visible.slice(0, 300));
check("mention obligatoire visible en vue rapide", /annexe V/.test(visible) && /mention obligatoire/.test(visible), visible.slice(0, 300));
check("E133 reste dans « Autres colorants »", bonbon.some(x => x.nom === "Autres colorants"), "");
check("arômes restent dans la ligne repliée", !/Arômes/.test(visible), visible.slice(0, 300));
check("E171 sans étiquette « Cancer »", !g.ENJEUX["e171"].enj.includes("Cancer"), g.ENJEUX["e171"].enj.join(", "));
const resTio = g.resumePhraseEnjeu(g.ENJEUX["e171"].txt);
check("résumé rapide E171 complet, sans coupure", !/…$/.test(resTio) && /sûr/.test(resTio), resTio);
const tioNom = g.analyse("Sucre, dioxyde de titane").add.map(x => x.nom);
check("« dioxyde de titane » en toutes lettres reconnu", tioNom.includes("Dioxyde de titane (E171)"), tioNom.join(", "));

/* --- Signes d'ultra-transformation : la règle de NOVA, pas tous les additifs ---
   L'application comptait tout additif comme « marqueur d'ultra-transformation »,
   vitamine C et nitrites compris. NOVA (Monteiro et al., 2019, et tableau S1)
   ne compte que les substances d'usage culinaire rare et les additifs
   « cosmétiques » ; les conservateurs et antioxydants vont avec le groupe 3. */
const sn = (txt) => g.signesNova(g.analyse(txt)).map(x => x.nom);
const confSans = sn("Fraises, sucre, acide citrique, acide ascorbique");
check("confiture sans pectine : aucun signe NOVA", confSans.length === 0, confSans.join(", "));
const confAvec = g.signesNova(g.analyse("Fraises, sucre, gélifiant : pectine, acide citrique, acide ascorbique"));
check("confiture avec pectine : un seul signe, la pectine (gélifiant)", confAvec.length === 1 && /Pectines/.test(confAvec[0].nom) && confAvec[0].classe === "gélifiant", JSON.stringify(confAvec));
const jambon = sn("Jambon de porc, sel, antioxydant : ascorbate de sodium, conservateur : nitrite de sodium");
check("jambon nitrite + ascorbate : aucun signe NOVA", jambon.length === 0, jambon.join(", "));
const saucisse = sn("Porc, eau, sel, dextrose, arômes, antioxydant : érythorbate de sodium, conservateur : nitrite de sodium");
check("saucisse : dextrose et arômes seulement", saucisse.length === 2 && saucisse.some(x => /Sucres/.test(x)) && saucisse.some(x => /Arômes/.test(x)), saucisse.join(", "));
const bonb = sn("Sucre, sirop de glucose, colorants : E171, E129, E133, arôme");
check("bonbon : sirop de glucose, colorants, arôme", bonb.some(x => /Sucres/.test(x)) && bonb.some(x => /E171/.test(x)) && bonb.some(x => /Arômes/.test(x)), bonb.join(", "));
check("concentré de tomate : pas un signe", sn("Tomates, concentré de tomates, purée de tomates concentrée, sel").length === 0, sn("Tomates, concentré de tomates, purée de tomates concentrée, sel").join(", "));
check("jus de fruit concentré : un signe", sn("Eau, jus de fruit concentré").length === 1, sn("Eau, jus de fruit concentré").join(", "));
check("boisson E296 seul : pas de signe", sn("Eau, sucre, acidifiant : E296").length === 0, sn("Eau, sucre, acidifiant : E296").join(", "));
check("boisson E903 : agent d'enrobage", g.signesNova(g.analyse("Sucre, agent d'enrobage : E903")).some(x => x.classe === "agent d'enrobage"), "");
check("pain levure + E551 + chlorure : aucun signe", sn("Farine de blé, eau, sel, levure, antiagglomérant : E551, chlorure de calcium").length === 0, "");

console.log(ko ? ("\n" + ko + " echec(s)") : "\nTous les cas passent.");
if (ko) process.exit(1);
