/* Ethiket — tests de non-régression.
   node tests/marques.js  : l'attribution d'une marque à son groupe.
   node tests/securite.js : l'échappement, qui protège d'un contenu hostile
   venu d'Open Food Facts, base publiquement modifiable. */
import fs from "fs";
import vm from "vm";
const g=vm.runInNewContext(fs.readFileSync("public/moteur.js","utf8")+"\n;({esc})",{});
const cas=[
 ['Biscuit" onerror="alert(1)','&quot;','guillemet double'],
 ["Biscuit' onerror='alert(1)","&#39;","apostrophe"],
 ['<script>alert(1)</script>',"&lt;","chevron"],
 ['Chocolat & noisettes',"&amp;","esperluette"]];
let ko=0;
for(const c of cas){
  const r=g.esc(c[0]), ok=r.indexOf(c[1])>=0 && !/[<>"']/.test(r.replace(/&#39;|&quot;|&lt;|&gt;|&amp;/g,""));
  if(!ok)ko++;
  console.log((ok?"  ok   ":"  ECHEC")+" "+c[2].padEnd(16)+" -> "+r);
}
console.log(ko?("\n"+ko+" echec(s)"):"\nTous les cas passent.");
if(ko)process.exit(1);
