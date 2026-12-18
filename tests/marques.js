import fs from "fs";
import vm from "vm";
const src=fs.readFileSync("public/groupes.js","utf8")+"\n"
 +fs.readFileSync("public/moteur.js","utf8")+"\n"
 +fs.readFileSync("public/app.js","utf8").match(/function groupeDe\(p\)\{[\s\S]*?\n\}/)[0]
 +"\n;({groupeDe})";
const g=vm.runInNewContext(src,{});
const cas=[["Kinder",null],["Kinder Bueno",null],["Prince de Bretagne",null],["Heinz l'Original",null],
["Extra Vierge",null],["Sauce béarnaise",null],["Bonifay",null],["Dove savon",null],["Lotus Nettoyant",null],
["Côte d'Or","Mondelez"],["Jupiler","AB InBev"],["Danone","Danone"],["Danone, Activia","Danone"],
["Lay's","PepsiCo"],["Delacre","Ferrero"],["Boni Selection","Colruyt Group"],["Alpro","Danone"],
["Magnum","The Magnum Ice Cream Company"],["Stimorol","Perfetti Van Melle"],
["Knorr","Unilever"],["Amora","Unilever"],["Coca-Cola","The Coca-Cola Company"],
["Fanta","The Coca-Cola Company"],["Delhaize","Ahold Delhaize"],["Albert Heijn","Ahold Delhaize"],
["Heinz","The Kraft Heinz Company"],["Lindt","Lindt & Sprüngli"],["Carrefour Bio","Carrefour"],
["Mulino Bianco","Barilla"],["Harrys","Barilla"],["Danone France","Danone"],["Delhaize Le Lion","Ahold Delhaize"]];
let ko=0;
for(const c of cas){
  const r=g.groupeDe({brands:c[0]}), got=r?r.e.g:null, ok=(got===c[1]);
  if(!ok)ko++;
  console.log((ok?"  ok   ":"  ECHEC")+" "+c[0].padEnd(24)+" -> "+(got||"(aucun)")+(ok?"":"   attendu "+(c[1]||"(aucun)")));
}
console.log(ko?("\n"+ko+" echec(s)"):"\nTous les cas passent.");
if(ko)process.exit(1);
