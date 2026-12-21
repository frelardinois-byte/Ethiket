function norm(s){return s.toLowerCase().replace(/œ/g,"oe").replace(/æ/g,"ae").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[’']/g,"'").replace(/\s+/g," ")}
function codes(t){const s=new Set();let m;const r=/\be(\s?-?\s?)(\d{3,4})(?:\s?([a-f]|i{1,3}|iv|vi{0,2}|v))?\b/g;while((m=r.exec(t))!==null){const avant=t.slice(Math.max(0,m.index-12),m.index),apres=t.slice(m.index+m[0].length);if(/\bvitamine\s+$/.test(avant))continue;if(m[1].trim()===""&&/^\s/.test(m[1])&&/^\s*(mg|g|ug|ui|%)\b/.test(apres))continue;s.add("e"+m[2]);if(m[3])s.add("e"+m[2]+m[3])}return s}
function escRe(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
function hit(entry,t,cs){const s=entry&&entry.k&&entry.k[0]==="e220"?t.replace(/\bcaramel\s+(?:au|de)\s+sulfites?(?:\s+d'ammonium|\s+caustique)?\b/g," "):t;for(const k of entry.k){if(/^e\d/.test(k)){if(cs.has(k))return k}else if(new RegExp("(?:^|[^a-z0-9])"+escRe(k)+"s?(?:$|[^a-z0-9])").test(s))return k}return null}

function analyse(raw){
  const t=norm(raw),cs=codes(t),inf=new Set(),out={add:[],mar:[],mel:[],cs:cs,inf:inf};
  for(const a of ADDITIFS){const h=hit(a,t,cs);if(h){out.add.push(a);
    const ec=a.ec||a.k.filter(k=>/^e\d/.test(k));
    /* Un ingrédient reconnu par son nom ne vaut qu'un seul code. « Carraghénanes »
       engendrait E407 et E407a, deux additifs distincts dont un seul peut être
       présent : le total gonflé déclenchait un profil de mélange sur une
       substance inventée. Les codes ainsi déduits sont marqués dans out.inf. */
    if(!/^e\d/.test(h)&&ec.length&&ec.length<=2&&!cs.has(ec[0])){cs.add(ec[0]);inf.add(ec[0])}
    /* Codes de la fiche réellement présents dans ce produit : une fiche de
       groupe (het) n'affiche que les étiquettes de ces codes-là. */
    out.add[out.add.length-1]=Object.assign({},a,{trouves:a.k.filter(k=>/^e\d/.test(k)&&cs.has(k))})}}
  for(const m of MARQUEURS){const h=hit(m,t,cs);if(h)out.mar.push(Object.assign({},m,{terme:h}))}
  for(const x of MELANGES){const f=x.codes.filter(c=>cs.has(c));if(f.length>=x.seuil)out.mel.push({...x,trouves:f,deduits:f.filter(c=>inf.has(c))})}
  return out
}

const DATE_VERIF="15 décembre 2026";
const LIEN_ERREUR="https://github.com/frelardinois-byte/Ethiket/issues/new";
const MOIS_FR={janvier:0,fevrier:1,mars:2,avril:3,mai:4,juin:5,juillet:6,aout:7,septembre:8,octobre:9,novembre:10,decembre:11};
function parseDateVerif(v){
  const s=String(v||"").trim();
  const m=s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if(m)return new Date(Number(m[3]),Number(m[2])-1,Number(m[1]));
  const mf=norm(s).match(/^(\d{1,2})(?:er)?\s+([a-z]+)\s+(\d{4})$/);
  if(mf&&MOIS_FR[mf[2]]!==undefined)return new Date(Number(mf[3]),MOIS_FR[mf[2]],Number(mf[1]));
  return null;
}
function dateAncienne(v,jours){
  const d=parseDateVerif(v);
  if(!d||isNaN(d.getTime()))return false;
  return (Date.now()-d.getTime())>(jours||366)*86400000;
}
function pied_fiche(o){
  const d=(o&&o.v)?o.v:DATE_VERIF;
  const anc=dateAncienne(d,366)?" (vérification ancienne, plus d'un an)":"";
  return '<p class="vfd">Vérifié le '+esc(d)+anc+' &middot; <a href="'+LIEN_ERREUR+'" target="_blank" rel="noopener noreferrer">signaler une erreur</a></p>';
}
const NIV={1:{t:"Établi",c:"n1",d:"reconnu par une autorité publique"},2:{t:"Convergent",c:"n2",d:"plusieurs types de preuves concordent"},3:{t:"Signal à confirmer",c:"n3",d:"une seule étude ou données précliniques"}};

function plus(t,c,cls){return '<details class="plus'+(cls?" "+cls:"")+'"><summary>'+t+'</summary><div class="dc">'+c+"</div></details>"}
function esc(x){return String(x==null?"":x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}

const SUCRES_TXT=[
  ["sucre","sucre"],
  ["dextrose","dextrose"],
  ["sirop de glucose-fructose","sirop de glucose-fructose"],
  ["sirop de glucose","sirop de glucose"],
  ["sirop de fructose","sirop de fructose"],
  ["sucre inverti","sucre inverti"],
  ["maltodextrine","maltodextrine"],
  ["sirop de mais","sirop de maïs"],
  ["jus concentre","jus concentré"],
  ["miel","miel"],
  ["fructose","fructose"]
];
const ALLERG_TXT=[
  ["Gluten (céréales)",/\b(ble|froment|seigle|orge|avoine|epeautre|kamut|gluten)\b/],
  ["Lait / lactose",/\b(lait|lactose|beurre|creme|fromage|lactoserum|caseine|caseinate|petit-lait|yaourt)\b/],
  ["Œufs",/\b(oeuf|oeufs|albumine|blanc d'oeuf|jaune d'oeuf)\b/],
  ["Arachides",/\b(arachide|arachides|cacahuete|cacahuetes)\b/],
  ["Fruits à coque",/\b(noisette|noisettes|amande|amandes|noix|pistache|pistaches|cajou|pecan|macadamia)\b/],
  ["Soja",/\b(soja)\b/],
  ["Poissons",/\b(poisson|poissons|cabillaud|saumon|thon|anchois|sardine)\b/],
  ["Crustacés",/\b(crustace|crustaces|crevette|crevettes|crabe|homard|langoustine)\b/],
  ["Mollusques",/\b(mollusque|mollusques|moule|moules|huitre|huitres|calmar|seiche|poulpe)\b/],
  ["Céleri",/\b(celeri)\b/],
  ["Moutarde",/\b(moutarde)\b/],
  ["Graines de sésame",/\b(sesame)\b/],
  ["Lupin",/\b(lupin)\b/],
  ["Sulfites",/\b(sulfite|sulfites|anhydride sulfureux|dioxyde de soufre|metabisulfite|e22[0-8])\b/]
];
function splitIngTop(raw){
  const s=String(raw||"").trim();
  if(!s)return [];
  const items=[];
  let cur="",depth=0;
  for(let i=0;i<s.length;i++){
    const ch=s[i];
    if(ch==="("||ch==="[")depth++;
    else if((ch===")"||ch==="]")&&depth>0)depth--;
    if((ch===","||ch===";")&&depth===0){
      const t=cur.trim().replace(/\.$/,"");
      if(t)items.push(t);
      cur="";
    }else cur+=ch;
  }
  const last=cur.trim().replace(/\.$/,"");
  if(last)items.push(last);
  return items;
}
function analyseListe(raw){
  const items=splitIngTop(raw),t=norm(raw);
  const sucres=[];
  let scanT=t;
  for(const [k,lbl] of SUCRES_TXT){
    const re=new RegExp("(?:^|[^a-z0-9])"+escRe(k)+"s?(?:$|[^a-z0-9])");
    if(re.test(scanT)){sucres.push(lbl);scanT=scanT.replace(re," ")}
  }
  const allerg=[];
  for(const [lbl,re] of ALLERG_TXT){if(re.test(t))allerg.push(lbl)}
  return {nbIng:items.length,premiers:items.slice(0,3),sucres:sucres,allerg:allerg};
}

/* ---- Second axe : ce qui est en jeu. Jamais fusionné avec le niveau de preuve. ---- */
function enjeuxDe(o){
  if(typeof ENJEUX==="undefined"||!o||!o.k)return null;
  const e=ENJEUX[o.k[0]];
  if(!e)return null;
  const ai=k=>(typeof ANSES_INT!=="undefined")&&ANSES_INT.indexOf(k)>=0;
  if(e.het){
    /* Fiche de regroupement : ses substances n'ont pas le même statut. Les
       étiquettes de la fiche entière s'appliquaient à chacune, si bien qu'un
       produit au curcuma affichait « Retiré du marché ». On n'affiche que les
       étiquettes des codes repérés ; sans code précis, aucune étiquette. */
    const tr=o.trouves||[],enj=[],parCode=[];
    for(const c of tr){const ec=enjeuxPourCode(c,o);parCode.push([c,ec]);for(const x of ec)if(enj.indexOf(x)<0)enj.push(x)}
    return {enj:enj,txt:e.txt||"",anses:tr.some(ai),het:true,trouves:tr,parCode:parCode};
  }
  return {enj:e.enj||[],txt:e.txt||"",anses:o.k.some(ai)};
}
/* Ce qu'on écrit sous le nom d'une substance quand ses étiquettes manquent. */
const HET_SANS="Statut selon la substance : voir la fiche";
function etiquettesLigne(ej){
  if(!ej)return "";
  /* Plusieurs codes d'une même fiche de groupe : chaque étiquette reste
     accolée à son code, sinon « Dose dépassée » et « Dose non dépassée »
     se liraient côte à côte sans qu'on sache lequel vaut pour quoi. */
  if(ej.het&&ej.parCode&&ej.parCode.length>1)
    return ej.parCode.map(([c,ec])=>esc(c.toUpperCase())+" : "+(ec.length?ec.map(esc).join(", "):"aucune étiquette")).join(" &middot; ");
  if(ej.enj.length)return ej.enj.map(esc).join(" &middot; ");
  return ej.het?esc(HET_SANS):"";
}
function noteGroupe(ej){
  if(!ej||!ej.het)return "";
  return ej.trouves.length
    ?"Fiche de groupe : le texte couvre toutes ses substances, qui n'ont pas le même statut. Les étiquettes ne portent que sur "+ej.trouves.map(c=>c.toUpperCase()).join(", ")+", repéré"+(ej.trouves.length>1?"s":"")+" dans ce produit."
    :"Fiche de groupe : ses substances n'ont pas le même statut. Celle-ci a été repérée par son nom, sans code précis : aucune étiquette ne lui est attribuée. Le texte de la fiche, en vue complète, dit le statut de chacune.";
}
/* Étiquettes pour un code précis. Une fiche de regroupement hétérogène (het)
   ne transmet jamais ses étiquettes à ses codes : seule une entrée ENJ_CODE le fait. */
function enjeuxPourCode(code,ficheDuCode){
  const c=String(code).toLowerCase();
  const base=c.replace(/(?:iii|ii|iv|i)$/,"");
  if(typeof ENJ_CODE!=="undefined"){
    if(ENJ_CODE[c])return ENJ_CODE[c];
    if(base!==c&&ENJ_CODE[base])return ENJ_CODE[base];
  }
  if(!ficheDuCode||typeof ENJEUX==="undefined")return [];
  const e=ENJEUX[ficheDuCode.k[0]];
  if(!e||e.het)return [];
  return e.enj||[];
}
const ANSES_TXT="L'ANSES range cet additif parmi ses \u00ab additifs d'int\u00e9r\u00eat \u00bb (rapport Oqali, valid\u00e9 le 6 septembre 2019). Quatre crit\u00e8res y conduisent : une dose d\u00e9pass\u00e9e par une partie des consommateurs, une dose fix\u00e9e sans quantit\u00e9 maximale d'incorporation, une dose abaiss\u00e9e apr\u00e8s r\u00e9\u00e9valuation de l'EFSA entre 2011 et 2015, ou l'existence av\u00e9r\u00e9e d'au moins une dimension nanom\u00e9trique. Le drapeau signale un additif \u00e0 suivre, pas un additif plus grave.";
function blocEnjeu(o){
  const e=enjeuxDe(o);
  if(!e)return "";
  let h='<h4>Ce qui est en jeu</h4>';
  if(e.het)h+='<p class="muted">'+esc(noteGroupe(e))+"</p>";
  if(e.het&&e.parCode&&e.parCode.length>1)h+='<p class="enjl">'+etiquettesLigne(e)+'</p>';
  else if(e.enj.length)h+='<p class="enjl">'+e.enj.map(x=>'<span class="enjt">'+esc(x)+'</span>').join("")+'</p>';
  if(e.txt)h+="<p>"+esc(e.txt)+"</p>";
  if(e.anses)h+='<p class="ans">'+esc(ANSES_TXT)+"</p>";
  const defs=e.enj.filter(x=>typeof ENJ_VOC!=="undefined"&&ENJ_VOC[x])
    .map(x=>"<p><b>"+esc(x)+"</b> &mdash; "+esc(ENJ_VOC[x])+"</p>").join("");
  if(defs)h+=plus("Ce que veulent dire ces mots",defs);
  return h;
}

/* ---- Signes d'ultra-transformation selon NOVA ----
   Source : Monteiro et al., « Ultra-processed foods: what they are and how to
   identify them », Public Health Nutrition 2019 ; 22(5) : 936-941, et son
   tableau supplémentaire S1. Un produit est ultra-transformé si sa liste
   d'ingrédients contient au moins une substance d'usage culinaire rare
   (sucres comme fructose, dextrose, maltodextrine, sucre inverti, concentrés de
   jus ; huiles hydrogénées ; protéines hydrolysées ou isolées ; fibres
   ajoutées ; viande séparée mécaniquement ; et toute autre source de glucides,
   protéines ou graisses qui n'est ni un aliment des groupes 1 ou 3 ni un
   ingrédient culinaire du groupe 2), ou au moins un additif « cosmétique »
   (arômes, exhausteurs, colorants, émulsifiants, sels émulsifiants,
   édulcorants, épaississants, agents anti-moussants, de charge, gazéifiants,
   moussants, gélifiants, d'enrobage). Les additifs qui prolongent la
   conservation (conservateurs, antioxydants) peuvent figurer dans les groupes
   2 et 3 : ils ne sont pas des signes. Acidifiants, poudres à lever,
   humectants et affermissants ne sont pas nommés par NOVA : non comptés.
   Phosphates et citrates ne comptent que déclarés comme sels émulsifiants,
   ce que l'application ne lit pas encore : non comptés pour l'instant. */
const NOVA_RARE="substance d'usage culinaire rare";
const NOVA_SIGNES={
  e951:"édulcorant",e950:"édulcorant",e955:"édulcorant",e960:"édulcorant",e952:"édulcorant",
  e954:"édulcorant",e961:"édulcorant",e420:"édulcorant",
  e407:"émulsifiant",e466:"émulsifiant",e433:"émulsifiant",e471:"émulsifiant",
  e460:"émulsifiant",e322:"émulsifiant",e476:"émulsifiant",
  e412:"épaississant",e415:"épaississant",e414:"épaississant",e410:"épaississant",e1404:"épaississant",
  e440:"gélifiant",e418:"gélifiant",
  e621:"exhausteur de goût",
  e150a:"colorant",e100:"colorant",e171:"colorant",e102:"colorant",
  e904:"agent d'enrobage",
  arome:"arôme",
  maltodextrine:NOVA_RARE,dextrose:NOVA_RARE,"proteines hydrolysees":NOVA_RARE,
  "huile hydrogenee":NOVA_RARE,"viande separee mecaniquement":NOVA_RARE,"fibre de ble":NOVA_RARE,
  "jus concentre":NOVA_RARE
};
/* Classe NOVA d'une fiche, ou "" si NOVA ne la compte pas. code : le code lu
   dans Open Food Facts, quand il est connu. */
function signeNova(o,code){
  if(!o||!o.k)return "";
  const k=o.k[0];
  /* Fiche mixte des boissons : seule la cire de carnauba (E903) est un agent
     d'enrobage ; les acidifiants E296, E338 et l'antioxydant E392 n'en sont pas. */
  if(k==="e296")return (code==="e903"||(o.trouves||[]).indexOf("e903")>=0)?"agent d'enrobage":"";
  /* NOVA nomme les concentrés de jus de fruits, pas le concentré de tomate. */
  if(k==="jus concentre")return /jus/.test(o.terme||"")?NOVA_RARE:"";
  return NOVA_SIGNES[k]||"";
}
/* Signes NOVA d'un produit, une fois par fiche : [{k, nom, classe}].
   extras : fiches tirées des codes d'Open Food Facts, [{fiche, code}]. */
function signesNova(r,extras){
  const vus=new Set(),out=[];
  const pousse=(o,code)=>{const c=signeNova(o,code);if(c&&!vus.has(o.k[0])){vus.add(o.k[0]);out.push({k:o.k[0],nom:o.nom,classe:c})}};
  for(const x of extras||[])if(x&&x.fiche)pousse(x.fiche,x.code);
  if(r){for(const a of r.add||[])pousse(a);for(const m of r.mar||[])pousse(m)}
  return out;
}
function phraseSignes(liste){
  /* La fonction d'abord, comme sur une étiquette européenne. */
  const t=liste.map(x=>x.classe+" : "+x.nom).join(" ; ");
  return t.charAt(0).toUpperCase()+t.slice(1);
}

/* ---- Vue rapide : rangement par niveau de preuve ----
   Les marqueurs établis ou convergents (niveaux 1 et 2) sont les « porteurs » :
   ils s'affichent un par un, avec leur pastille, et eux seuls sont comptés.
   Les signaux à confirmer (niveau 3) gardent leur niveau, qui est exact, mais
   tiennent sur une ligne repliable : trois signaux d'une seule étude chacun ne
   doivent pas se lire au rang d'un fait établi. Les codes sans fiche sont dits
   comme tels. On range par niveau de preuve seulement, jamais par enjeu.
   items : [{niv, nom, html}], niv absent pour un code sans fiche. */
/* Décision d'autorité attachée à une fiche (retrait d'autorisation, mention
   obligatoire). Elle relève de « ce qui est en jeu », pas du niveau de preuve :
   elle s'affiche sans couleur, toujours visible, et ne change pas le niveau. */
function decisionDe(o){
  if(!o||!o.k||typeof ENJEUX==="undefined")return "";
  const e=ENJEUX[o.k[0]];
  return (e&&e.dec)||"";
}
function porteurs(items){
  const vus=new Set(),out=[];
  for(const x of items||[])if(x&&(x.niv===1||x.niv===2)&&!vus.has(x.nom)){vus.add(x.nom);out.push(x)}
  return out;
}
function rangerMarqueurs(items){
  items=items||[];
  if(!items.length)return "";
  const p=items.filter(x=>x.niv===1||x.niv===2),
        d=items.filter(x=>x.niv===3&&x.dec),
        c=items.filter(x=>x.niv===3&&!x.dec),
        sf=items.filter(x=>!x.niv),
        np=porteurs(items).length,
        nomsC=[...new Set(c.map(x=>x.nom))];
  let h='<p class="mkp"><b>'+(np?np+" marqueur"+(np>1?"s":"")+" établi"+(np>1?"s":"")+" ou convergent"+(np>1?"s":""):"Aucun marqueur établi ou convergent.")+"</b></p>";
  if(p.length)h+='<div class="adl">'+p.map(x=>x.html).join("")+"</div>";
  if(d.length){
    h+='<p class="mkp"><b>Décision d\'autorité</b></p>';
    const decs=[...new Set(d.map(x=>x.dec))];
    for(const t of decs)h+='<p class="muted mkd">'+esc(t)+'</p><div class="adl">'+d.filter(x=>x.dec===t).map(x=>x.html).join("")+"</div>";
  }
  if(c.length){
    const t=nomsC.length+" signa"+(nomsC.length>1?"ux":"l")+" à confirmer ("+NIV[3].d+(nomsC.length>1?" chacun":"")+") : "+esc(nomsC.join(", "));
    h+=plus(t,'<div class="adl">'+c.map(x=>x.html).join("")+"</div>","completopen mk3");
  }
  if(sf.length)h+=plus("Sans fiche dans Ethiket : "+sf.length+" code"+(sf.length>1?"s":""),'<div class="adl">'+sf.map(x=>x.html).join("")+"</div>","completopen mk0");
  return h;
}

function fiche(o,i){
  const n=NIV[o.niv];
  const ej=enjeuxDe(o);
  const role=(typeof ROLES!=="undefined"&&o.k&&ROLES[o.k[0]])?ROLES[o.k[0]]:"";
  const et=etiquettesLigne(ej);
  const lgn=et?'<span class="fe">'+((ej.enj.length&&!(ej.parCode&&ej.parCode.length>1))?"En jeu : ":"")+et+"</span>":"";
  return `<article class="f f${o.niv}">
  <button class="fh" aria-expanded="false" data-i="${i}">
    <span class="pa pa-${n.c}" aria-hidden="true"></span>
    <span class="ft"><span class="fn">${esc(o.nom)}</span><span class="fl">${n.t}${o.fam?" &middot; "+esc(o.fam).toLowerCase():""}</span>${lgn}</span>
    <span class="fc" aria-hidden="true">+</span>
  </button>
  <div class="fb" hidden>
    <h4>Ce que c'est</h4><p>${esc(o.quoi)}</p>
    ${role?`<h4>À quoi cela sert au fabricant</h4><p>${esc(role)}</p>`:""}
    ${blocEnjeu(o)}
    <h4>Ce qui est associé</h4><p>${esc(o.assoc)}</p>
    <h4>Pourquoi ce niveau</h4><p>${esc(o.pourquoi)}</p>
    <h4>Qui a financé l'étude</h4><p>${esc(o.fin)}</p>
    <h4>Ce qui est contesté</h4><p>${esc(o.cont)}</p>
    ${pied_fiche(o)}
  </div></article>`
}
