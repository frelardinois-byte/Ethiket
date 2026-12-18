/* Ethiket — tests de conformité structurelle à CHARTE.md. */
import fs from "fs";
import vm from "vm";

const ctx = { ENJ_RIEN: "" };
vm.runInNewContext(
  fs.readFileSync("public/data.js", "utf8") + "\n" +
  fs.readFileSync("public/enjeux.js", "utf8") + "\n" +
  fs.readFileSync("public/groupes.js", "utf8") + "\n" +
  fs.readFileSync("public/labels.js", "utf8") + "\n" +
  fs.readFileSync("public/moteur.js", "utf8") + "\n" +
  "this._out = { ADDITIFS, MARQUEURS, MELANGES, ENJEUX, ENJ_CODE, ENJ_VOC, ROLES, MARQUES, DOSSIERS, VERTUEUX, DOM, ST, LABELS_FICHES };",
  ctx
);

const o = ctx._out;
let ko = 0;

function check(label, cond, detail) {
  if (!cond) ko++;
  console.log((cond ? "  ok   " : "  ECHEC") + " " + label.padEnd(46) + (cond ? "" : " -> " + detail));
}

// 1. Chaque additif a une fiche ENJEUX et un ROLE
const noEnj = o.ADDITIFS.filter(a => !o.ENJEUX[a.k[0]]).map(a => a.k[0]);
check("tous les additifs ont un bloc ENJEUX", noEnj.length === 0, noEnj.join(", "));

const noRole = o.ADDITIFS.filter(a => !o.ROLES[a.k[0]]).map(a => a.k[0]);
check("tous les additifs ont un ROLE", noRole.length === 0, noRole.join(", "));

// 2. Chaque code d'un groupe het a une entrée ENJ_CODE
const missingHet = [];
for (const [k, v] of Object.entries(o.ENJEUX)) {
  if (!v.het) continue;
  const entry = o.ADDITIFS.find(a => a.k[0] === k);
  const codes = entry ? entry.k.filter(x => /^e\d/.test(x)) : [];
  for (const c of codes) {
    if (!o.ENJ_CODE[c]) missingHet.push(k + ":" + c);
  }
}
check("tous les codes des groupes het dans ENJ_CODE", missingHet.length === 0, missingHet.join(", "));

// 3. Tous les tags d'enjeux existent dans ENJ_VOC
const badTags = [];
for (const [k, v] of Object.entries(o.ENJEUX)) {
  for (const tag of (v.enj || [])) if (!o.ENJ_VOC[tag]) badTags.push(k + ":" + tag);
}
for (const [c, tags] of Object.entries(o.ENJ_CODE)) {
  for (const tag of tags) if (!o.ENJ_VOC[tag]) badTags.push(c + ":" + tag);
}
check("tous les tags d'enjeux dans ENJ_VOC", badTags.length === 0, badTags.join(", "));

// 4. Dossiers d'entreprises conformes aux 6 mentions + date de vérification
const badDos = [];
for (const [grp, list] of Object.entries(o.DOSSIERS)) {
  list.forEach((d, idx) => {
    for (const f of ["dom", "st", "t", "d", "v", "q", "rep", "r", "s", "u"]) {
      if (!d[f]) badDos.push(`${grp}#${idx}:${f}`);
    }
    if (d.dom && !o.DOM[d.dom]) badDos.push(`${grp}#${idx}:dom_inconnu(${d.dom})`);
    if (d.st && !o.ST[d.st]) badDos.push(`${grp}#${idx}:st_inconnu(${d.st})`);
  });
}
check("tous les dossiers ont les mentions requises", badDos.length === 0, badDos.join(", "));

// 5. Aucune marque dupliquée entre deux groupes
const seen = new Map();
const dupes = [];
for (const g of o.MARQUES) {
  for (const m of g.m) {
    if (seen.has(m)) dupes.push(`${m}(${seen.get(m)}/${g.g})`);
    seen.set(m, g.g);
  }
}
check("aucune marque rattachée à deux groupes", dupes.length === 0, dupes.join(", "));

// 6. Dates de vérification par fiche (format JJ.MM.AAAA + alertes d'expiration >10 mois / >12 mois)
const badDates = [];
const alerts10m = [];
const parseVerif = (v) => {
  const m = String(v || "").match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return isNaN(d.getTime()) ? null : d;
};
const checkDate = (label, v) => {
  const d = parseVerif(v);
  if (!d) { badDates.push(label + ":" + (v || "(absent)")); return; }
  const days = (Date.now() - d.getTime()) / 86400000;
  if (days > 305) alerts10m.push(`${label} (${v}, ${Math.round(days)} j)`);
};
for (const g of o.MARQUES) checkDate("MARQUE:" + g.g, g.v);
for (const [grp, list] of Object.entries(o.DOSSIERS)) {
  list.forEach((d, idx) => checkDate(`DOSSIER:${grp}#${idx}`, d.v));
}
o.ADDITIFS.forEach(a => checkDate("ADDITIF:" + a.k[0], a.v));
o.MARQUEURS.forEach(m => checkDate("MARQUEUR:" + m.k[0], m.v));
o.MELANGES.forEach(m => checkDate("MELANGE:" + m.nom, m.v));
o.LABELS_FICHES.forEach(l => checkDate("LABEL:" + l.nom, l.v));
for (const [grp, list] of Object.entries(o.VERTUEUX)) {
  list.forEach((x, idx) => checkDate(`VERTUEUX:${grp}#${idx}`, x.v));
}
check("dates de vérification par fiche valides (JJ.MM.AAAA)", badDates.length === 0, badDates.join(", "));
if (alerts10m.length) {
  console.log("  alerte " + alerts10m.length + " fiche(s) à revérifier (>10 mois) : " + alerts10m.join(", "));
} else {
  console.log("  info   aucune fiche de plus de 10 mois à revérifier");
}

console.log(ko ? ("\n" + ko + " echec(s)") : "\nTous les cas passent.");
if (ko) process.exit(1);
