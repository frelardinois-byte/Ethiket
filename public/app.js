if(window.BarcodeDetectionAPI&&BarcodeDetectionAPI.setZXingModuleOverrides){
  BarcodeDetectionAPI.setZXingModuleOverrides({
    locateFile:(p,prefix)=>p.endsWith(".wasm")?new URL("vendor/zxing_reader.wasm",location.href).href:prefix+p
  });
}

const FORMATS=["ean_13","ean_8","upc_a","upc_e"];
const $=id=>document.getElementById(id);
let stream=null,loop=null,scanTimer=null,busy=false,torchOn=false,reqId=0,LAST_CODE=null;

function say(t,bad,act){
  const e=$("st");e.textContent=t;e.className="st on"+(bad?" bad":"");
  const a=$("stact");
  if(a){if(act){a.innerHTML=act;a.hidden=false}else{a.innerHTML="";a.hidden=true}}
}
function clearSay(){
  $("st").className="st";
  const a=$("stact");if(a){a.innerHTML="";a.hidden=true}
}

function ouvrirPanneau(quel){
  const map={code:["tcode","mcode","code"],search:["tsearch","msearch","qprod"],ing:["ting","ming","ing"]};
  let ouvert=null;
  for(const [k,[btnId,panId]] of Object.entries(map)){
    const b=$(btnId),p=$(panId);
    if(!b||!p)continue;
    const on=(k===quel)&&!p.classList.contains("on");
    p.classList.toggle("on",on);
    b.setAttribute("aria-expanded",on?"true":"false");
    if(on)ouvert=k;
  }
  majEnqContexte();
  clearSay();
  if(ouvert){
    const inp=$(map[ouvert][2]);
    if(inp)inp.focus();
  }
}

function majTorche(){
  const old=document.getElementById("torchrow");
  if(old)old.remove();
  if(!stream)return;
  const track=stream.getVideoTracks()[0];
  if(!track||!track.getCapabilities)return;
  let cap={};
  try{cap=track.getCapabilities()||{}}catch(e){}
  if(!cap.torch)return;
  const row=document.createElement("div");
  row.id="torchrow";row.className="brow";
  const btn=document.createElement("button");
  btn.type="button";btn.className="b2";btn.textContent="Allumer la lampe";
  btn.addEventListener("click",async()=>{
    torchOn=!torchOn;
    try{
      await track.applyConstraints({advanced:[{torch:torchOn}]});
      btn.textContent=torchOn?"Éteindre la lampe":"Allumer la lampe";
    }catch(e){torchOn=false;btn.disabled=true}
  });
  row.appendChild(btn);
  $("cam").appendChild(row);
}

function setScanLabel(txt,actif){
  const b=$("scan");if(!b)return;
  const s=b.querySelector("span");
  if(s)s.textContent=txt;else b.textContent=txt;
  b.setAttribute("aria-pressed",actif?"true":"false");
}

function createDetector(){
  try{return new BarcodeDetector({formats:FORMATS})}catch(e){
    try{return new BarcodeDetector()}catch(e2){return null}
  }
}

async function scanPhoto(file){
  if(!file)return;
  const det=createDetector();
  if(!det)return say("Décodeur indisponible sur ce navigateur. Saisis les chiffres manuellement.",true);
  say("Lecture du code-barres sur la photo…");
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=url;
    await new Promise((ok,ko)=>{img.onload=ok;img.onerror=ko});
    const r=await det.detect(img);
    if(r&&r.length){
      const code=r[0].rawValue.replace(/\D/g,"");
      if(code.length>=8){
        if(navigator.vibrate)try{navigator.vibrate(50)}catch(e){}
        if($("code"))$("code").value=code;
        lookup(code);
        return;
      }
    }
    say("Aucun code-barres lisible détecté sur cette image. Essaie une photo plus nette ou saisis les chiffres.",true);
  }catch(e){
    say("Impossible de lire cette image. Saisis les chiffres manuellement.",true);
  }finally{
    URL.revokeObjectURL(url);
  }
}

async function startScan(){
  if(stream)return stopScan();
  ouvrirPanneau(null);
  if(!window.isSecureContext)return say("Le scan exige une connexion sécurisée en https.",true);
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return say("Ce navigateur ne donne pas accès à la caméra. Utilise la saisie du code ou une photo.",true);
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280}}});
  }catch(e){
    const m=e&&e.name==="NotAllowedError"?"Accès à la caméra refusé. Autorise-le dans les réglages du navigateur, ou choisis une photo / saisis le code.":"Caméra indisponible : "+(e&&e.name||"erreur")+". Tu peux choisir une photo ou saisir le code.";
    return say(m,true);
  }
  const v=$("vid");v.srcObject=stream;
  try{await v.play()}catch(e){}
  $("cam").classList.add("on");setScanLabel("Arrêter le scan",true);clearSay();
  majTorche();
  const det=createDetector();
  if(!det){stopScan();return say("Décodeur indisponible sur ce navigateur. Saisis le code à la main.",true)}
  const tick=async()=>{
    if(!stream)return;
    if(!busy&&v.readyState>=2){
      busy=true;
      try{
        const r=await det.detect(v);
        if(r&&r.length){
          const code=r[0].rawValue.replace(/\D/g,"");
          if(code.length>=8){
            if(navigator.vibrate)try{navigator.vibrate(50)}catch(e){}
            stopScan();lookup(code);return;
          }
        }
      }catch(e){}
      busy=false;
    }
    if(stream)scanTimer=setTimeout(()=>{if(stream)loop=requestAnimationFrame(tick)},140);
  };
  loop=requestAnimationFrame(tick);
}

function stopScan(){
  if(scanTimer)clearTimeout(scanTimer);scanTimer=null;
  if(loop)cancelAnimationFrame(loop);loop=null;busy=false;torchOn=false;
  const old=document.getElementById("torchrow");if(old)old.remove();
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  $("vid").srcObject=null;$("cam").classList.remove("on");setScanLabel("Scanner un code-barres",false);
}

const CHAMPS=["code","product_name","product_name_fr","brands","quantity","serving_size","nutriscore_grade","nova_group","additives_tags","allergens_tags","traces_tags","ingredients_text","ingredients_text_fr","labels_tags","ingredients_analysis_tags","ecoscore_grade","ecoscore_score","completeness","nutriments","categories_tags","categories_hierarchy","compared_to_category","image_front_url","image_url","image_front_small_url","image_small_url","selected_images","origins","origins_tags","manufacturing_places","countries_tags","nutrition_grades"].join(",");

const PROD_CACHE=new Map();
function cacheLocalLire(){try{return JSON.parse(localStorage.getItem("ethiket-prod-cache")||"{}")}catch(e){return{}}}
function cacheLocalEcrire(p){
  if(!p||!p.code)return;
  try{
    const m=cacheLocalLire();
    m[String(p.code)]={ts:Date.now(),p:p};
    const keys=Object.keys(m).sort((a,b)=>(m[b].ts||0)-(m[a].ts||0));
    if(keys.length>10)for(const k of keys.slice(10))delete m[k];
    localStorage.setItem("ethiket-prod-cache",JSON.stringify(m));
  }catch(e){}
}
function cacheLocalGet(c){
  if(PROD_CACHE.has(c))return PROD_CACHE.get(c);
  const m=cacheLocalLire();
  if(m[c]&&m[c].p){PROD_CACHE.set(c,m[c].p);return m[c].p}
  return null;
}
function searchCacheGet(cle){
  try{const mem=sessionStorage.getItem(cle);if(mem)return JSON.parse(mem)}catch(e){}
  try{
    const m=JSON.parse(localStorage.getItem("ethiket-search-cache")||"{}");
    const e=m[cle];
    if(e&&e.d&&(Date.now()-(e.ts||0))<21600000)return e.d;
  }catch(e){}
  return null;
}
function searchCacheSet(cle,val){
  try{sessionStorage.setItem(cle,JSON.stringify(val))}catch(e){}
  try{
    const m=JSON.parse(localStorage.getItem("ethiket-search-cache")||"{}");
    m[cle]={ts:Date.now(),d:val};
    const keys=Object.keys(m).sort((a,b)=>(m[b].ts||0)-(m[a].ts||0));
    if(keys.length>16)for(const k of keys.slice(16))delete m[k];
    localStorage.setItem("ethiket-search-cache",JSON.stringify(m));
  }catch(e){}
}
function histLire(){try{return JSON.parse(localStorage.getItem("ethiket-historique")||"[]")}catch(e){return[]}}
function histEcrire(a){try{localStorage.setItem("ethiket-historique",JSON.stringify(a.slice(0,10)))}catch(e){}}
function histAjouter(p){
  if(!p||!p.code)return;
  const nom=p.product_name_fr||p.product_name||"Produit "+p.code;
  const ns=(p.nutriscore_grade||p.nutrition_grades||"").toUpperCase();
  const sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  const r=sansIng?{add:[],mar:[]}:analyse(texteIng(p));
  const mar=signesProduit(p,r,sansIng).length;
  const a=histLire().filter(x=>x.code!==p.code);
  a.unshift({code:p.code,nom:nom,ns:ns,nova:p.nova_group||null,mar:mar});
  histEcrire(a);cacheLocalEcrire(p);majHistorique();
}
function majHistorique(){
  const el=$("historique");if(!el)return;
  const a=histLire();
  if(!a.length){el.innerHTML="";return}
  const btn=x=>{
    const upf=Number(x.nova)===4||(x.mar>0);
    const cls="pani"+(upf?" n4":"");
    const meta=[x.nova===4?"NOVA 4 (ultra-transformé)":(x.mar>0?x.mar+" signe"+(x.mar>1?"s":"")+" NOVA":(x.nova?"NOVA "+x.nova:"")),x.ns?"Nutri "+x.ns:""].filter(Boolean).join(" · ");
    return '<button type="button" class="'+cls+'" data-code="'+esc(x.code)+'">'+esc(x.nom)+(meta?' <span class="altb">('+esc(meta)+")</span>":"")+"</button>";
  };
  const recents=a.slice(0,3).map(btn).join(""),suite=a.slice(3);
  el.innerHTML='<section class="hist" aria-label="Récemment consultés"><div class="histhead"><h2>Récemment consultés ('+a.length+')</h2><button type="button" class="histclr" id="histclr">Effacer</button></div>'
    +'<div class="panl" style="padding-bottom:0">'+recents+'</div>'
    +(suite.length?plus("Voir les "+suite.length+" précédent"+(suite.length>1?"s":""),'<div class="panl" style="padding-bottom:0">'+suite.map(btn).join("")+"</div>"):"")
    +"</section>";
}

async function fetchProduit(code){
  const c=String(code||"").replace(/\D/g,"");
  if(!c)return null;
  if(PROD_CACHE.has(c))return PROD_CACHE.get(c);
  if(navigator.onLine===false){
    const loc=cacheLocalGet(c);
    if(loc)return loc;
  }
  const r=await fetchT("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(c)+".json?fields="+CHAMPS,12000);
  if(!r.ok)throw new Error("HTTP "+r.status);
  const d=await r.json();
  const p=d&&d.product;
  if(!p||d.status===0||d.status_verbose==="product not found")return null;
  PROD_CACHE.set(c,p);
  if(p.code)PROD_CACHE.set(String(p.code),p);
  cacheLocalEcrire(p);
  return p;
}
async function lookup(code){
  ENQ_REP=null;
  const id=++reqId;
  const c=String(code||"").replace(/\D/g,"");
  LAST_CODE=c;
  const mem=cacheLocalGet(c);
  if(mem&&(PROD_CACHE.has(c)||navigator.onLine===false)){
    clearSay();
    histAjouter(mem);
    rendreProduit(mem);
    brancherProduit(mem,id);
    if(navigator.onLine===false)say("Fiche affichée depuis le cache local de l'appareil (hors ligne).",false);
    return;
  }
  if(navigator.onLine===false){
    return say("Appareil hors ligne : impossible de joindre Open Food Facts. Vérifie ta connexion, ou utilise « Saisir les ingrédients » qui fonctionne hors ligne.",true,'<button type="button" class="b2" id="retrycode">Réessayer</button>');
  }
  say("Recherche du produit "+c+"…");
  let p;
  try{
    p=await fetchProduit(c);
    if(id!==reqId)return;
  }catch(e){
    if(id!==reqId)return;
    if(mem){
      clearSay();histAjouter(mem);rendreProduit(mem);brancherProduit(mem,id);
      return say("Réseau indisponible : version enregistrée sur l'appareil affichée.",false);
    }
    return say("Impossible de joindre Open Food Facts (réseau lent ou absent). Vérifie ta connexion, ou utilise « Saisir les ingrédients » qui fonctionne hors ligne.",true,'<button type="button" class="b2" id="retrycode">Réessayer</button>');
  }
  if(id!==reqId)return;
  if(!p){
    poser(blocAbsent(c));
    return say("Ce produit n'est pas encore dans Open Food Facts.",true);
  }
  clearSay();
  histAjouter(p);
  rendreProduit(p);
  brancherProduit(p,id);
}

function texteIng(p){
  const t=p.ingredients_text_fr||p.ingredients_text||"";
  const add=(p.additives_tags||[]).map(x=>" "+String(x).replace(/^[a-z]{2}:/,"").toUpperCase()+" ").join(" ");
  return t+" "+add;
}

function lienErreurProduit(p,sujet){
  const nom=p?(p.product_name_fr||p.product_name||""):"";
  const code=p&&p.code?p.code:"";
  const titre=encodeURIComponent(sujet+(nom?" : "+nom:""));
  const corps=encodeURIComponent((code?"Code-barres : "+code+"\n":"")+(nom?"Produit : "+nom+"\n":"")+"\nCe qui semble inexact :\n\nSource primaire :\n");
  return LIEN_ERREUR+"?title="+titre+"&body="+corps;
}

function urlsImages(p){
  const cand=[];
  const add=u=>{if(typeof u==="string"&&/^https:\/\//i.test(u)&&cand.indexOf(u)<0)cand.push(u)};
  add(p.image_front_url);
  const sf=p.selected_images&&p.selected_images.front;
  if(sf){
    if(sf.display){add(sf.display.fr);add(sf.display.en);Object.values(sf.display).forEach(add)}
    if(sf.small){add(sf.small.fr);add(sf.small.en);Object.values(sf.small).forEach(add)}
  }
  add(p.image_url);
  add(p.image_front_small_url);
  add(p.image_small_url);
  return cand;
}

function brancherImages(racine){
  if(!racine)return;
  racine.querySelectorAll("img[data-fallbacks]").forEach(img=>{
    img.addEventListener("error",()=>{
      let list=[];
      try{list=JSON.parse(img.dataset.fallbacks||"[]")}catch(e){}
      if(list.length){
        const next=list.shift();
        img.dataset.fallbacks=JSON.stringify(list);
        if(typeof next==="string"&&/^https:\/\//i.test(next)){img.src=next;return}
      }
      if(img.classList.contains("vign")){
        const d=document.createElement("div");
        d.className="vign vide";d.setAttribute("aria-hidden","true");
        d.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-5 5-2-2-6 6"/></svg>';
        img.replaceWith(d);
      }else{
        const s=document.createElement("span");
        s.className="altim vide";s.setAttribute("aria-hidden","true");
        img.replaceWith(s);
      }
    });
  });
}

function ficheDeCode(code){
  const c=String(code).toLowerCase();
  const base=c.replace(/(?:iii|ii|iv|i)$/,"");
  const list=(typeof ADDITIFS!=="undefined"?ADDITIFS:[]);
  for(const a of list){if(a.k.some(k=>k===c))return a}
  if(base!==c){for(const a of list){if(a.k.some(k=>k===base))return a}}
  return null;
}
function dedupAddTags(rawTags){
  const bruts=[];
  for(const x of (rawTags||[])){
    const c=String(x).replace(/^[a-z]{2}:/,"").toLowerCase();
    if(c&&bruts.indexOf(c)<0)bruts.push(c);
  }
  return bruts.filter(c=>{
    if(/^e\d{3,4}$/.test(c)){
      const spec=bruts.some(o=>o!==c&&o.indexOf(c)===0&&/^(?:iii|ii|iv|i)$/.test(o.slice(c.length)));
      if(spec)return false;
    }
    return true;
  });
}
/* Signes d'ultra-transformation au sens de NOVA, codes d'Open Food Facts et
   liste d'ingrédients réunis. C'est ce compte, et non le total des additifs,
   qui peut dire « ultra-transformation ». */
function signesProduit(p,r,sansIng){
  const ex=dedupAddTags(p&&p.additives_tags).map(c=>({fiche:ficheDeCode(c),code:String(c).toLowerCase()}));
  return signesNova(sansIng?null:r,ex);
}
function compteMarqueurs(p,r,sansIng){
  const tags=dedupAddTags(p&&p.additives_tags);
  const seenK=new Set();
  for(const c of tags){
    const a=ficheDeCode(c);
    if(a&&a.k)seenK.add(a.k[0]);
  }
  let extra=0;
  if(!sansIng&&r){
    for(const a of (r.add||[])){if(a.k&&!seenK.has(a.k[0])){seenK.add(a.k[0]);extra++}}
    for(const m of (r.mar||[])){if(m.k&&!seenK.has(m.k[0])){seenK.add(m.k[0]);extra++}}
  }
  return tags.length+extra;
}
function listeAdditifs(p,r){return itemsAdditifs(p,r).map(x=>x.html).join("")}
/* Mêmes boutons, avec leur niveau et leur nom, pour le rangement par niveau. */
function itemsAdditifs(p,r){
  const tags=dedupAddTags(p.additives_tags);
  const seenK=new Set(),btns=[];
  for(const c of tags){
    const a=ficheDeCode(c),f=a?(a.fam||"").split(",")[0].trim().toLowerCase():"";
    if(a&&a.k)seenK.add(a.k[0]);
    const et=enjeuxPourCode(c,a);
    const dot=a?'<span class="pa pa-n'+a.niv+'" aria-hidden="true"></span>':"";
    const e='<span class="ade">'+(et.length?et.map(esc).join(" &middot; "):"Non renseign\u00e9")+"</span>";
    btns.push({niv:a?a.niv:null,nom:a?a.nom:c.toUpperCase(),dec:decisionDe(a),html:'<button type="button" class="adx adx2" data-ad="'+esc(c)
      +'" aria-expanded="false"><span class="adc">'+dot+esc(c.toUpperCase())
      +(f?' <span class="adf">'+esc(f)+"</span>":"")+"</span>"+e+"</button>"});
  }
  const extras=[];
  if(r){
    for(const a of (r.add||[])){
      if(a.k&&!seenK.has(a.k[0])){seenK.add(a.k[0]);extras.push(a)}
    }
    for(const m of (r.mar||[])){
      if(m.k&&!seenK.has(m.k[0])){seenK.add(m.k[0]);extras.push(m)}
    }
  }
  TRANS_ITEMS=extras;
  extras.forEach((o,i)=>{
    const ej=enjeuxDe(o),tagsE=etiquettesLigne(ej);
    const dot='<span class="pa pa-n'+o.niv+'" aria-hidden="true"></span>';
    btns.push({niv:o.niv,nom:o.nom,dec:decisionDe(o),html:'<button type="button" class="adx adx2" data-mk="'+i+'" aria-expanded="false">'
      +'<span class="adc">'+dot+esc(o.nom)+'</span>'
      +(tagsE?'<span class="ade">'+tagsE+"</span>":"")+"</button>"});
  });
  return btns;
}

function blocGlossaire(tags){
  if(!tags||!tags.length||typeof ENJ_VOC==="undefined")return "";
  const defs=tags.filter(x=>ENJ_VOC[x])
    .map(x=>"<p><b>"+esc(x)+"</b> &mdash; "+esc(ENJ_VOC[x])+"</p>").join("");
  return defs?plus("Ce que veulent dire ces mots",defs):"";
}

function resumePhraseEnjeu(txt){
  const s=String(txt||"").trim();
  if(!s)return "";
  const m=s.match(/^.*?[.!?](?=\s|$)/);
  return (m&&m[0].length<=220)?m[0]:s.slice(0,210)+(s.length>210?"\u2026":"");
}

function panneauAdditif(code){
  const c=String(code).toLowerCase(),base=c.replace(/(?:iii|ii|iv|i)$/,""),C=esc(c.toUpperCase());
  const close='<button type="button" class="adclose" aria-label="Fermer la fiche">&times;</button>';
  const a=ficheDeCode(c);
  const anses=(typeof ANSES_INT!=="undefined")&&(ANSES_INT.indexOf(c)>=0||(base!==c&&ANSES_INT.indexOf(base)>=0));
  if(!a){
    return '<div class="adp">'+close+'<h3>'+C+'</h3><p>Cet additif n\'est pas encore documenté dans l\'application. '
      +'Son numéro figure sur l\'étiquette, mais nous n\'avons pas de fiche à lui opposer : nous préférons le dire '
      +'plutôt que de laisser croire qu\'il n\'y a rien à en savoir.</p>'
      +(anses&&typeof ANSES_TXT!=="undefined"?'<p class="ans">'+esc(ANSES_TXT)+"</p>":"")
      +pied_fiche()+'</div>';
  }
  const n=NIV[a.niv],et=enjeuxPourCode(c,a);
  const ej=(typeof ENJEUX!=="undefined")?ENJEUX[a.k[0]]:null;
  const ejTxt=ej&&ej.txt?ej.txt:(typeof ENJ_RIEN!=="undefined"?ENJ_RIEN:"");
  const nomme=a.nom.toLowerCase().indexOf(c)>=0;
  const grp=nomme?"":'<p class="adpg">Fiche de groupe : '+esc(a.nom)+"</p>";
  const role=(typeof ROLES!=="undefined"&&ROLES[a.k[0]])?ROLES[a.k[0]]:"";
  let h='<div class="adp">'+close+'<h3>'+C+(nomme?" &mdash; "+esc(a.nom):"")+"</h3>"+grp
    +'<p class="adpf"><span class="pa pa-n'+a.niv+'" aria-hidden="true"></span>Preuve : '+n.t
    +(a.fam?" &middot; "+esc(a.fam).toLowerCase():"")+"</p>";
  if(a.quoi)h+="<h4>Ce que c'est</h4><p>"+esc(a.quoi)+"</p>";
  h+="<h4>Ce qui est en jeu</h4>";
  if(et.length)h+='<p class="enjl">'+et.map(x=>'<span class="enjt">'+esc(x)+"</span>").join("")+"</p>";
  if(ej&&ej.het){
    /* Fiche de groupe : sa première phrase parle d'autres substances. */
    h+='<p class="muted">'+esc(noteGroupe({het:true,trouves:[c]}))+"</p>";
    if(anses)h+='<p class="rapideonly">(Additif d\'intérêt ANSES.)</p>';
    if(ejTxt)h+='<p class="completonly">'+esc(ejTxt)+"</p>";
  }else if(ejTxt)h+='<p class="rapideonly">'+esc(resumePhraseEnjeu(ejTxt))+(anses?" (Additif d'intérêt ANSES.)":"")+"</p>"
    +'<p class="completonly">'+esc(ejTxt)+"</p>";
  let deep="";
  if(role)deep+="<h4>À quoi cela sert au fabricant</h4><p>"+esc(role)+"</p>";
  if(anses&&typeof ANSES_TXT!=="undefined")deep+='<p class="ans">'+esc(ANSES_TXT)+"</p>";
  deep+=blocGlossaire(et);
  if(a.assoc)deep+="<h4>Ce qui est associé</h4><p>"+esc(a.assoc)+"</p>";
  if(a.pourquoi)deep+="<h4>Pourquoi ce niveau</h4><p>"+esc(a.pourquoi)+"</p>";
  if(a.fin)deep+="<h4>Qui a financé l'étude</h4><p>"+esc(a.fin)+"</p>";
  if(a.cont)deep+="<h4>Ce qui est contesté</h4><p>"+esc(a.cont)+"</p>";
  deep+=pied_fiche(a);
  if(deep)h+=plus("Détail scientifique, rôle industriel et études",deep,"completopen");
  return h+"</div>";
}

function panneauItem(o){
  if(!o)return "";
  const n=NIV[o.niv];
  const ej=enjeuxDe(o);
  const role=(typeof ROLES!=="undefined"&&o.k&&ROLES[o.k[0]])?ROLES[o.k[0]]:"";
  let h='<div class="adp"><button type="button" class="adclose" aria-label="Fermer la fiche">&times;</button><h3>'+esc(o.nom)+"</h3>"
    +'<p class="adpf"><span class="pa pa-n'+o.niv+'" aria-hidden="true"></span>Preuve : '+n.t
    +(o.fam?" &middot; "+esc(o.fam).toLowerCase():"")+"</p>";
  if(o.quoi)h+="<h4>Ce que c'est</h4><p>"+esc(o.quoi)+"</p>";
  if(ej){
    h+="<h4>Ce qui est en jeu</h4>";
    if(ej.het)h+='<p class="muted">'+esc(noteGroupe(ej))+"</p>";
    if(ej.het&&ej.parCode&&ej.parCode.length>1)h+='<p class="enjl">'+etiquettesLigne(ej)+"</p>";
    else if(ej.enj.length)h+='<p class="enjl">'+ej.enj.map(x=>'<span class="enjt">'+esc(x)+"</span>").join("")+"</p>";
    /* Une fiche de groupe n'a pas de résumé en une phrase : sa première phrase
       parle d'autres substances que celle du produit. */
    if(ej.txt&&!ej.het)h+='<p class="rapideonly">'+esc(resumePhraseEnjeu(ej.txt))+(ej.anses?" (Additif d'intérêt ANSES.)":"")+"</p>";
    else if(ej.het&&ej.anses)h+='<p class="rapideonly">(Additif d\'intérêt ANSES.)</p>';
    if(ej.txt)h+='<p class="completonly">'+esc(ej.txt)+"</p>";
  }
  let deep="";
  if(role)deep+="<h4>À quoi cela sert au fabricant</h4><p>"+esc(role)+"</p>";
  if(ej&&ej.anses&&typeof ANSES_TXT!=="undefined")deep+='<p class="ans">'+esc(ANSES_TXT)+"</p>";
  if(ej)deep+=blocGlossaire(ej.enj);
  if(o.assoc)deep+="<h4>Ce qui est associé</h4><p>"+esc(o.assoc)+"</p>";
  if(o.pourquoi)deep+="<h4>Pourquoi ce niveau</h4><p>"+esc(o.pourquoi)+"</p>";
  if(o.fin)deep+="<h4>Qui a financé l'étude</h4><p>"+esc(o.fin)+"</p>";
  if(o.cont)deep+="<h4>Ce qui est contesté</h4><p>"+esc(o.cont)+"</p>";
  deep+=pied_fiche(o);
  if(deep)h+=plus("Détail scientifique, rôle industriel et études",deep,"completopen");
  return h+"</div>";
}

const NSCOL={a:"#038141",b:"#85bb2f",c:"#fecb02",d:"#ee8100",e:"#c62e08"};
const ECOCOL={"a-plus":"#026b36",a:"#038141",b:"#85bb2f",c:"#fecb02",d:"#ee8100",e:"#c62e08",f:"#a51a0b"};

const SEUILS={
  solide:{fat:[3,17.5,40],sat:[1.5,5,20],sug:[5,22.5,60],sel:[.3,1.5,3]},
  boisson:{fat:[1.5,8.75,20],sat:[.75,2.5,10],sug:[2.5,11.25,30],sel:[.3,1.5,3]}
};
function num(v){return String(Math.round(v*100)/100).replace(".",",")}
function jauge(v,s){
  if(v==null||isNaN(v)||!s)return "";
  const[a,b,m]=s,pa=100*a/m,pb=100*b/m,pos=Math.min(100,Math.max(0,100*v/m));
  return '<div class="barw" aria-hidden="true"><div class="bar" style="background:linear-gradient(90deg,#2e7d4f 0 '+pa+'%,#c77a2b '+pa+'% '+pb+'%,#b23a2b '+pb+'% 100%)">'
    +'<span class="cur" style="left:calc('+pos+'% - 2px)"></span></div>'
    +'<div class="ech"><span style="left:'+pa+'%">'+num(a)+'</span><span style="left:'+pb+'%">'+num(b)+'</span></div></div>';
}
function niveauNut(v,s){if(v==null||isNaN(v))return null;return v<=s[0]?"bas":v<=s[1]?"moy":"haut"}
const MOT={bas:"faible",moy:"moyen",haut:"élevé"};

/* Les poudres, sirops et concentrés portent une catégorie de boisson, mais
   Open Food Facts en donne les nutriments pour 100 g de produit sec. Les
   traiter comme des liquides leur applique les seuils des boissons, deux fois
   plus bas, sous la mention « pour 100 ml » apposée sur des grammes. */
const PAS_LIQUIDE=/preparation|powder|poudre|instant|soluble|sirop|syrup|concentrat|cordial|chocolate-mix|mix\b/;
function estBoisson(p){
  const c=p.categories_tags||[];
  if(c.some(x=>PAS_LIQUIDE.test(x)))return false;
  return c.some(x=>/beverage|boisson|drink|sodas|waters|juices/.test(x));
}
function estCulinairePur(p){
  if(Number(p&&p.nova_group)===2)return true;
  const c=(p&&p.categories_tags||[]).join(" ");
  if(/(sauce|dressing|mayonnaise|biscuit|cake|spread|dessert|meal|dish|snack)/.test(c))return false;
  return /:(oils|vegetable-oils|olive-oils|seed-oils|fats|animal-fats|butters|sugars|honeys|salts)\b/.test(c);
}
function nb(n){if(n==null||isNaN(n))return null;return Math.round(n*10)/10}
function fmt(v,u){return v==null?"—":String(v).replace(".",",")+" "+u}

const ALLERG_FR={
  "en:gluten":"Gluten","fr:gluten":"Gluten",
  "en:milk":"Lait / lactose","fr:lait":"Lait / lactose",
  "en:eggs":"Œufs","fr:oeufs":"Œufs",
  "en:peanuts":"Arachides","fr:arachides":"Arachides",
  "en:nuts":"Fruits à coque","fr:fruits-a-coque":"Fruits à coque",
  "en:soybeans":"Soja","fr:soja":"Soja",
  "en:fish":"Poissons","fr:poisson":"Poissons",
  "en:crustaceans":"Crustacés","fr:crustaces":"Crustacés",
  "en:molluscs":"Mollusques","fr:mollusques":"Mollusques",
  "en:celery":"Céleri","fr:celeri":"Céleri",
  "en:mustard":"Moutarde","fr:moutarde":"Moutarde",
  "en:sesame-seeds":"Graines de sésame","fr:graines-de-sesame":"Graines de sésame",
  "en:lupin":"Lupin","fr:lupin":"Lupin",
  "en:sulphur-dioxide-and-sulphites":"Sulfites / SO2","fr:anhydride-sulfureux-et-sulfites":"Sulfites / SO2"
};
function tradAllerg(tags){
  const out=[];
  for(const t of (tags||[])){
    const k=String(t).toLowerCase();
    const fr=ALLERG_FR[k]||k.replace(/^[a-z]{2}:/,"").replace(/-/g," ");
    if(fr&&out.indexOf(fr)<0)out.push(fr);
  }
  return out;
}
function blocAllergenes(p){
  const al=tradAllerg(p.allergens_tags),tr=tradAllerg(p.traces_tags);
  const sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  if(!al.length&&!tr.length){
    if(sansIng)return '<div class="allerg"><span><b>Allergènes : </b>non vérifiables (liste d\'ingrédients absente dans Open Food Facts).</span></div>';
    return "";
  }
  let txt="";
  if(al.length)txt+="<span><b>Allergènes : </b>"+esc(al.join(", "))+".</span>";
  if(tr.length)txt+=(txt?'<span style="display:block;margin-top:4px">':'<span style="display:block">')+"<b>Traces possibles : </b>"+esc(tr.join(", "))+".</span>";
  txt+='<span class="alwarn rapideonly">Vérifier la liste imprimée sur l\'emballage en cas d\'allergie.</span>';
  txt+='<span class="alwarn completonly">Base collaborative (règlement INCO 1169/2011) : en cas d\'allergie, vérifie toujours la liste imprimée sur l\'emballage physique.</span>';
  return '<div class="allerg">'+txt+"</div>";
}

const AZO_CODES=["e102","e104","e110","e122","e124","e129"];
const EDUL_CODES=["e950","e951","e952","e954","e955","e960","e960a","e960c","e961","e962"];
const POLYOL_CODES=["e420","e421","e953","e965","e966","e967","e968"];
function detecterAlertesAlim(p,r,sansIng){
  const tags=dedupAddTags(p&&p.additives_tags);
  const cs=r&&r.cs?r.cs:new Set();
  const hasCode=c=>tags.indexOf(c)>=0||cs.has(c);
  const ingRaw=p?(p.ingredients_text_fr||p.ingredients_text||""):"";
  const ingN=ingRaw?norm(ingRaw):"";
  return {
    malto:Boolean(!sansIng&&r&&r.mar.some(m=>m.k&&m.k[0]==="maltodextrine")),
    edul:EDUL_CODES.some(hasCode),
    polyols:POLYOL_CODES.some(hasCode),
    azo:AZO_CODES.filter(hasCode),
    cafeine:Boolean(ingN&&/\bcafeine\b/.test(ingN))
  };
}

function blocTrio(p,r,sansIng){
  const nv=Number(p.nova_group)||0,
        ns=(p.nutriscore_grade||p.nutrition_grades||"").toLowerCase(),
        eco=(p.ecoscore_grade||"").toLowerCase(),
        tous=sansIng?[]:[...r.add,...r.mar],
        nAdd=dedupAddTags(p.additives_tags).length,
        nSig=signesProduit(p,r,sansIng).length;
  /* Seuls les signes retenus par NOVA (Monteiro et al., 2019) disent
     l'ultra-transformation ; un conservateur ou un antioxydant n'en est pas un. */
  const upfWarn=nv===4||nSig>0;
  const novaVal=nv?("NOVA "+nv):(nSig?"Signes NOVA 4":"?");
  const novaSub=sansIng&&nAdd===0?"ingrédients absents":(nSig?nSig+" signe"+(nSig>1?"s":"")+" NOVA 4":"aucun signe NOVA 4");
  const nsBadge=NSCOL[ns]
    ? '<span class="triob'+(/^[bcd]$/.test(ns)?" lt":"")+'" style="background:'+NSCOL[ns]+'">'+ns.toUpperCase()+"</span>"
    : '<span class="triob vide">—</span>';
  const ecoBadge=ECOCOL[eco]
    ? '<span class="triob'+(/^[bcd]$/.test(eco)?" lt":"")+'" style="background:'+ECOCOL[eco]+'">'+eco.toUpperCase().replace("-PLUS","+")+"</span>"
    : '<span class="triob vide">—</span>';
  return '<div class="trio" aria-label="Repères principaux du produit">'
    +'<a href="#bloc-upf" class="trioc'+(upfWarn?" warn":"")+'"><span class="triol">Transformation</span><span class="triov">'+esc(novaVal)+'</span><span class="trios">'+esc(novaSub)+'</span></a>'
    +'<a href="#bloc-nut-val" class="trioc"><span class="triol">Nutri-Score</span>'+nsBadge+'<span class="trios">'+(ns?"nutrition":"non calculé")+'</span></a>'
    +'<a href="#bloc-eco" class="trioc"><span class="triol">Green-Score</span>'+ecoBadge+'<span class="trios">'+(eco?"environnement":"non calculé")+'</span></a>'
    +'</div>';
}

function blocDrapeaux(p,r,sansIng){
  const tg=[].concat(p.labels_tags||[],p.ingredients_analysis_tags||[]),a=t=>tg.indexOf(t)>=0;
  const al=detecterAlertesAlim(p,r,sansIng);
  const items=[];
  if(BIO_TAGS.some(a))items.push(Number(p.nova_group)===4?"Bio certifié (faux ami : ultra-transformé)":"Bio certifié");
  if(a("en:palm-oil"))items.push("Contient de l'huile de palme");
  else if(a("en:may-contain-palm-oil"))items.push("Peut contenir de l'huile de palme");
  else if(a("en:palm-oil-free"))items.push("Sans huile de palme");
  if(al.malto)items.push("Maltodextrine (glucide rapide absent des « sucres »)");
  if(al.edul)items.push("Contient des édulcorants");
  if(al.polyols)items.push("Contient des polyols");
  if(al.azo.length)items.push("Colorants avec avertissement enfant obligatoire ("+al.azo.map(x=>x.toUpperCase()).join(", ")+")");
  if(al.cafeine)items.push("Contient de la caféine");
  const occ=origineSensible(p);
  if(occ)items.push("Origine : "+occ.courte);
  if(!items.length)return "";
  return '<p class="flags"><b>Points clés :</b> '+items.map(esc).join(" &middot; ")+"</p>";
}

function blocNutrition(p,r){
  const N=p.nutriments||{},boisson=estBoisson(p),S=boisson?SEUILS.boisson:SEUILS.solide,
        u=boisson?"100 ml":"100 g",
        ns=(p.nutriscore_grade||p.nutrition_grades||"").toLowerCase(),
        kcal=nb(N["energy-kcal_100g"]),
        fat=nb(N.fat_100g),sat=nb(N["saturated-fat_100g"]),
        sug=nb(N.sugars_100g),sel=nb(N.salt_100g),
        fib=nb(N.fiber_100g),pro=nb(N.proteins_100g),
        tagsDedup=dedupAddTags(p.additives_tags),
        nAdd=tagsDedup.length,
        ingRaw=p.ingredients_text_fr||p.ingredients_text||"",
        sansIng=!ingRaw,
        res=r||(sansIng?{add:[],mar:[],mel:[]}:analyse(texteIng(p))),
        tous=[...res.add,...res.mar].sort((a,b)=>a.niv-b.niv),
        sig=signesProduit(p,res,sansIng),
        nv=Number(p.nova_group)||0,
        al=detecterAlertesAlim(p,res,sansIng);
  let h='<section class="bloc b-nut" id="bloc-nut"><h2>Nutrition, ultra-transformation et additifs</h2><div class="nutgrid"><div id="bloc-upf">';

  h+='<p class="nutsec">Ultra-transformation, NOVA et additifs</p>';
  if(nv){
    h+='<p class="gr">Groupe NOVA '+nv+' &middot; '+esc(NOVA_T[nv]||"")+'</p><p class="src2 completonly">Classement d\'Open Food Facts, pas d\'Ethiket.</p>';
  }else{
    h+='<p class="gr gr0">Groupe NOVA non calculé</p><p class="src2 completonly">Open Food Facts n\'a pas classé ce produit. Ethiket ne le classe pas à sa place.</p>';
  }
  if(nv&&nv!==4&&sig.length){
    /* Ne compte que les signes retenus par NOVA elle-même : un conservateur ou
       un antioxydant ne contredit pas un classement en groupe 3. */
    h+='<p class="disc">Les deux lectures divergent : la base range ce produit en groupe '+nv+', mais selon la règle de NOVA (Monteiro et al., 2019), il contient '
      +(sig.length>1?sig.length+' signes':'un signe')+' d\'ultra-transformation. '+esc(phraseSignes(sig))+'. Nous affichons les deux plutôt que de trancher.</p>';
  }

  const itAd=itemsAdditifs(p,sansIng?null:res),la=itAd.length;
  const nbTotal=compteMarqueurs(p,sansIng?null:res,sansIng);
  if(sansIng&&nAdd===0){
    h+='<p class="muted" style="margin-bottom:8px">Ingrédients absents : additifs non vérifiables.</p>';
  }else{
    h+='<p class="muted completonly" style="margin-bottom:8px"><b>'+nbTotal+'</b> additif'+(nbTotal>1?'s ou marqueurs repérés':' ou marqueur repéré')+(nbTotal?' &middot; toucher pour le détail.':'.')+'</p>';
  }

  if(la){
    const n1=tous.filter(x=>x.niv===1).length,n2=tous.filter(x=>x.niv===2).length,n3=tous.filter(x=>x.niv===3).length;
    h+=rangerMarqueurs(itAd)+'<div class="addet" id="addet" aria-live="polite"></div>';
    h+='<p class="adleg rapideonly"><span><b>Preuve (&ne; gravité) :</b></span><span><span class="pa pa-n1" aria-hidden="true"></span>Établi</span><span><span class="pa pa-n2" aria-hidden="true"></span>Convergent</span><span><span class="pa pa-n3" aria-hidden="true"></span>Signal à confirmer</span></p>';
    if(n1||n2||n3){
      h+='<div class="tally completonly">'
        +(n1?'<span class="tv"><span class="pa pa-n1" aria-hidden="true"></span>'+n1+" établi"+(n1>1?"s":"")+"</span>":"")
        +(n2?'<span class="tv"><span class="pa pa-n2" aria-hidden="true"></span>'+n2+" convergent"+(n2>1?"s":"")+"</span>":"")
        +(n3?'<span class="tv"><span class="pa pa-n3" aria-hidden="true"></span>'+n3+" à confirmer</span>":"")+"</div>";
    }
    if(sansIng)h+='<p class="muted completonly" style="margin-bottom:8px">Liste d\'ingrédients absente : impossible de vérifier les marqueurs sans code E (maltodextrine, arômes, sirops…).</p>';
  }else if(!sansIng){
    h+='<p class="muted" style="margin-bottom:8px">Aucun additif ni marqueur d\'ultra-transformation repéré.</p>';
  }

  const repHtml=ingRaw?('<div class="ingraw">'+esc(ingRaw)+'</div>'+blocReperesListe(ingRaw))
    :'<p class="muted">Liste brute des ingrédients non renseignée dans Open Food Facts.</p>';
  h+=plus("Liste brute des ingrédients et ordre par poids",repHtml,"completopen completonly");
  h+=plus("Comprendre NOVA, marqueurs et preuve scientifique",
    "<p>Le groupe NOVA vient d'Open Food Facts ; les marqueurs (additifs, arômes, maltodextrine, amidons modifiés, sucres fractionnés) sont repérés par Ethiket dans la liste d'ingrédients. Selon la règle NOVA, un seul marqueur correspond en principe au groupe 4.</p>"
    +"<p>L'ANSES estime que ces classifications ne peuvent pas être traduites directement en niveau de risque sanitaire. Les études citées ici portent sur l'alimentation entière dans la durée, et la dose d'additifs reste inconnue.</p>"
    +(typeof ENJ_POURQUOI!=="undefined"?"<p>"+esc(ENJ_POURQUOI)+"</p>":""),"completonly");
  h+=plus("Repères scientifiques : cohortes, DJA et limites",
    "<p><strong>Cohorte observationnelle vs essai :</strong> une cohorte (ex. NutriNet-Santé, UK Biobank) observe des associations statistiques dans le temps sur de grands effectifs, mais ne prouve pas seule un lien de cause à effet (des biais de mode de vie peuvent subsister).</p>"
    +"<p><strong>DJA (Dose Journalière Admissible) :</strong> quantité estimée consommable chaque jour toute la vie sans risque appréciable selon l'EFSA, calculée avec une marge de sécurité (souvent un facteur 100 par rapport à la dose sans effet observé chez l'animal).</p>"
    +"<p><strong>Danger vs risque d'exposition :</strong> le CIRC évalue le potentiel cancérogène d'une substance (danger), tandis que l'EFSA mesure si les quantités réellement ingérées dépassent la DJA (risque). C'est pourquoi deux agences peuvent formuler des conclusions différentes sur le même additif.</p>","completonly");
  if(!sansIng&&tous.length)h+=listeFiches(tous);
  h+='</div>';

  h+='<div class="nutsep" id="bloc-nut-val"><p class="nutsec">Nutri-Score et valeurs pour '+u+'</p>';
  const lignes=[
    ["Calories",kcal,"kcal",null,null,false],
    ["Matières grasses",fat,"g",niveauNut(fat,S.fat),S.fat,false],
    ["dont acides gras saturés",sat,"g",niveauNut(sat,S.sat),S.sat,false],
    ["Sucres",sug,"g",niveauNut(sug,S.sug),S.sug,false],
    ["Sel",sel,"g",niveauNut(sel,S.sel),S.sel,false]
  ];
  if(fib!=null)lignes.push(["Fibres",fib,"g",null,null,true]);
  if(pro!=null)lignes.push(["Protéines",pro,"g",null,null,true]);
  const aucune=lignes.every(x=>x[1]==null);
  if(NSCOL[ns]){
    h+='<div class="nsrow completonly"><div class="nsb'+(/^[bcd]$/.test(ns)?" c":"")+'" style="background:'+NSCOL[ns]+'">'+ns.toUpperCase()+"</div>"
      +'<div class="nsl"><b>Nutri-Score</b><span>'+NSNOTE[ns]+"</span></div></div>";
  }else if(!aucune){
    h+='<div class="nsrow"><div class="nsb x">non<br>calculé</div>'
      +'<div class="nsl"><b>Nutri-Score</b><span>données nutritionnelles incomplètes dans la base</span></div></div>';
  }
  if(!aucune){
    for(const [nom,val,unite,niv,seuil,compOnly] of lignes){
      h+='<div class="nut'+(compOnly?" completonly":"")+'"><div class="nutop"><span class="nd d-'+(niv||"neutre")+'" aria-hidden="true"></span><span class="nn">'+nom+'</span><span class="nv">'+fmt(val,unite)+'</span><span class="nq">'+(niv?MOT[niv]:"")+"</span></div>"+jauge(val,seuil)+"</div>";
    }
  }
  const servG=p.serving_size?qteGrammes(p.serving_size):null;
  if(!aucune&&servG&&servG>0&&servG<=1000&&Math.abs(servG-100)>=1){
    const ratio=servG/100,parts=[];
    if(kcal!=null)parts.push(Math.round(kcal*ratio)+" kcal");
    if(sat!=null)parts.push(num(sat*ratio)+" g saturés");
    if(sug!=null)parts.push(num(sug*ratio)+" g sucres");
    if(sel!=null)parts.push(num(sel*ratio)+" g sel");
    if(parts.length){
      h+='<p class="nutportion"><b>Par portion ('+esc(p.serving_size)+') :</b> '+esc(parts.join(" · "))+'.</p>';
    }
  }
  if(al.malto){
    h+='<p class="nutnote rapideonly"><b>Maltodextrine :</b> glucide à index glycémique élevé non compté dans les « sucres ».</p>';
    h+='<p class="nutnote completonly"><b>À noter sur la ligne « Sucres » :</b> ce produit contient de la <b>maltodextrine</b>. Bien que son index glycémique soit élevé (proche du glucose), la réglementation ne la classe pas dans les « dont sucres » du tableau nutritionnel.</p>';
  }
  if(al.edul||al.polyols){
    h+='<p class="nutnote rapideonly"><b>Édulcorants / polyols :</b> abaissent les « sucres » affichés tout en gardant un goût sucré'+(al.polyols?' (mention « effets laxatifs » &gt; 10 %)':'')+'.</p>';
    h+='<p class="nutnote completonly"><b>Édulcorants / polyols repérés :</b> ils réduisent la teneur en sucres affichée (et améliorent souvent le Nutri-Score) tout en maintenant un goût sucré et une formulation industrielle'+(al.polyols?'. Au-delà de 10 % de polyols ajoutés, la mention « effets laxatifs » est obligatoire (règlement CE 1333/2008).':'.')+'</p>';
  }
  if(al.azo.length){
    h+='<p class="nutnote rapideonly"><b>Mentions enfants ('+esc(al.azo.map(x=>x.toUpperCase()).join(", "))+') :</b> avertissement légal attention et activité chez l\'enfant.</p>';
    h+='<p class="nutnote completonly"><b>Mention légale enfants :</b> '+esc(al.azo.map(x=>x.toUpperCase()).join(", "))+' relève'+(al.azo.length>1?'nt':'')+' de l\'avertissement obligatoire : « peut avoir des effets indésirables sur l\'activité et l\'attention chez les enfants » (règlement CE 1333/2008).</p>';
  }
  if(estCulinairePur(p)&&!aucune){
    h+='<p class="nutnote"><b>Ingrédient culinaire pur :</b> les valeurs pour '+u+' reflètent la matière pure (huile, beurre, sucre ou sel) et se lisent à la cuillère ou à la portion.</p>';
  }
  if(aucune)h+='<p class="muted" style="margin:0">Tableau nutritionnel et Nutri-Score non renseignés dans Open Food Facts.</p>';
  else h+='<p class="muted completonly" style="padding:10px 0 0">Valeurs pour '+u+'.</p>'
    +plus("Comment fonctionne le Nutri-Score",
      "<p>Le Nutri-Score (de A à E) met en balance des éléments à limiter (calories, graisses saturées, sucres, sel — plus les édulcorants dans la version révisée pour les boissons) et des éléments favorables (fibres, protéines, fruits, légumes, légumineuses).</p>"
      +"<p>Il ne prend en compte ni le degré de transformation (NOVA), ni les additifs, ni les pesticides : un produit ultra-transformé peut donc obtenir un Nutri-Score A ou B.</p>","completonly")
    +plus("D'où viennent ces seuils",
      "<p>Les niveaux faible, moyen et élevé suivent les seuils officiels de l'agence britannique de sécurité alimentaire (FSA), la référence utilisée par les étiquetages en feu tricolore. Les deux chiffres sous chaque barre sont ces seuils.</p><p>Pour les boissons ils sont deux fois plus bas, et l'application les adapte automatiquement.</p><p>Les calories n'ont pas de jauge : aucun seuil officiel n'existe pour 100 g, tout dépendant de la portion et du reste de la journée.</p>","completonly");
  return h+"</div></div></section>";
}

function ficheLabel(o,i){
  const NIVL={1:"Certification par un organisme tiers",2:"Vérifié par un tiers",3:"Mention non certifiée"};
  return `<article class="f flab">
  <button class="fh" aria-expanded="false" data-i="l${i}">
    <span class="ft"><span class="fn">${esc(o.nom)}</span><span class="fl">${NIVL[o.niv]||""}</span></span>
    <span class="fc" aria-hidden="true">+</span>
  </button>
  <div class="fb" hidden>
    <h4>Ce qu'il certifie</h4><p>${esc(o.certifie)}</p>
    <h4>Ce qu'il ne certifie pas</h4><p>${esc(o.certifiePas)}</p>
    ${o.limites?`<h4>Limites connues</h4><p>${esc(o.limites)}</p>`:""}
    <h4>Qui contrôle</h4><p>${esc(o.org)}</p>
    <h4>Portée</h4><p>${esc(o.perimetre)}</p>
    ${pied_fiche(o)}
  </div></article>`;
}

const TERRITOIRES=[
{cles:["cisjordanie","west bank","westbank","judee","samarie","judea","samaria","jerusalem-est","east jerusalem","golan","israeli settlement","colonie israelienne","psagot","maale","ariel"],
 nom:"Cisjordanie, Jérusalem-Est ou plateau du Golan",
 droit:"L'Union européenne ne reconnaît pas la souveraineté israélienne sur les territoires occupés depuis juin 1967. Depuis une communication de la Commission de novembre 2015, l'indication d'origine doit distinguer ces territoires, et la Cour de justice de l'Union européenne l'a confirmé le 12 novembre 2019 dans l'affaire Vignoble Psagot : la mention doit permettre au consommateur de savoir que le produit provient d'une colonie.",
 regime:"obligation d'étiquetage distincte"},
{cles:["sahara occidental","western sahara","dakhla","laayoune","el aaiun","boujdour"],
 nom:"Sahara occidental",
 droit:"La Cour de justice de l'Union européenne a jugé le 4 octobre 2024, dans l'affaire Confédération paysanne, que les melons et tomates cerises récoltés au Sahara occidental doivent mentionner comme pays d'origine le seul Sahara occidental, et non le Maroc. Le même jour, elle a confirmé l'annulation des décisions approuvant les accords agricole et de pêche entre l'Union et le Maroc, faute de consentement du peuple sahraoui.",
 regime:"obligation d'étiquetage distincte"},
{cles:["crimee","crimea","sebastopol","sevastopol"],
 nom:"Crimée ou Sébastopol",
 droit:"Le règlement européen 692/2014 du 23 juin 2014 interdit d'importer dans l'Union des marchandises originaires de Crimée ou de Sébastopol. Il ne s'agit donc pas d'une obligation d'étiquetage mais d'une interdiction : en principe, ces produits ne devraient pas se trouver en rayon.",
 regime:"interdiction d'importation"},
{cles:["donetsk","louhansk","lugansk","luhansk","zaporijjia","zaporizhzhia","kherson"],
 nom:"Territoire ukrainien occupé",
 droit:"Le règlement européen 2022/263, tel que modifié en octobre 2022, interdit d'importer des marchandises originaires des zones des oblasts de Donetsk, Louhansk, Zaporijjia et Kherson qui ne sont pas contrôlées par le gouvernement ukrainien. Le périmètre dépend du contrôle effectif au moment de l'importation.",
 regime:"interdiction d'importation"}
];

const AMBIGUS=[
{cles:["israel","israël"],pays:"Israël",terr:"la Cisjordanie ou le plateau du Golan",
 texte:"Cette mention ne permet pas de savoir si le produit vient d'Israël dans ses frontières reconnues ou d'un territoire occupé. La Commission européenne considère depuis 2015 que la seule mention « Israël » est inappropriée pour les produits de Cisjordanie et du Golan."},
{cles:["maroc","morocco"],pays:"Maroc",terr:"le Sahara occidental",
 texte:"Cette mention ne permet pas de savoir si le produit vient du Maroc ou du Sahara occidental. Depuis l'arrêt de la Cour de justice du 4 octobre 2024, les produits récoltés au Sahara occidental doivent porter la mention de ce seul territoire, mais cette obligation n'est pas toujours respectée."}
];

const MYTHE729=`<article class="f flab"><button class="fh" aria-expanded="false"><span class="ft"><span class="fn">Le code-barres ne dit rien de l'origine</span><span class="fl">idée reçue très répandue</span></span><span class="fc" aria-hidden="true">+</span></button><div class="fb" hidden><p>On lit souvent qu'un code-barres commençant par 729 signale un produit israélien, et qu'on pourrait ainsi repérer les produits des colonies. C'est faux, et doublement.</p><p>GS1, l'organisme qui attribue ces numéros, écrit expressément que ses préfixes n'identifient pas le pays d'origine d'un produit : un préfixe désigne l'organisation qui a attribué le numéro, c'est-à-dire le pays où l'entreprise s'est enregistrée. Une entreprise enregistrée en Israël peut faire fabriquer ailleurs, et le code restera en 729.</p><p>L'inverse compte encore davantage ici. Un produit cultivé dans une colonie et exporté vers l'Europe est le plus souvent revendu sous la marque d'un importateur ou d'une enseigne européenne : il portera alors un préfixe belge, français ou allemand, et aucun 729. Enfin, le préfixe 729 ne distingue en rien Israël dans ses frontières reconnues des territoires occupés, puisqu'il est unique pour toutes les entreprises enregistrées sur place.</p><p>Une application qui conclurait à une origine à partir d'un préfixe se tromperait donc dans les deux sens. Ethiket ne le fait pas.</p>`+pied_fiche()+`</div></article>`;

function blocOrigine(p){
  const brut=[p.origins,p.manufacturing_places].filter(Boolean).join(" ")+" "+(p.origins_tags||[]).join(" ");
  const t=norm(brut);
  let h='<section class="bloc b-ori"><h2>Origine déclarée</h2>';
  const occ=TERRITOIRES.find(x=>x.cles.some(k=>t.includes(k)));
  const amb=occ?null:AMBIGUS.find(x=>x.cles.some(k=>t.includes(k)));
  if(occ){
    h+='<p class="gr">'+esc(occ.nom)+"</p>";
    h+='<p class="muted">Territoire occupé au sens du droit international. Régime applicable : '+esc(occ.regime)+".</p>";
    h+=plus("Le fondement juridique","<p>"+esc(occ.droit)+"</p>");
  } else if(amb){
    h+='<p class="gr">'+esc(amb.pays)+"</p>";
    h+='<p class="muted">L\'application ne peut pas trancher entre '+esc(amb.pays)+" et "+esc(amb.terr)+", et préfère le dire plutôt que de deviner.</p>";
    h+=plus("Pourquoi cette mention ne suffit pas","<p>"+esc(amb.texte)+"</p>");
  } else if(brut.trim()){
    h+='<p class="gr">'+esc([p.origins,p.manufacturing_places].filter(Boolean).join(" · "))+"</p>";
    h+='<p class="muted">Aucun territoire occupé n\'est signalé par cette mention. Source : Open Food Facts (mention déclarative, non vérifiée par Ethiket ; elle désigne parfois le lieu de transformation et non celui des ingrédients).</p>';
  } else {
    h+='<p class="gr">Non déclarée</p>';
    h+='<p class="muted">Open Food Facts ne connaît pas l\'origine de ce produit. C\'est le cas le plus fréquent : l\'origine des ingrédients n\'est obligatoire que pour certaines catégories.</p>';
  }
  h+=MYTHE729;
  return h+"</section>";
}

function origineSensible(p){
  const brut=[p.origins,p.manufacturing_places].filter(Boolean).join(" ")+" "+(p.origins_tags||[]).join(" ");
  const t=norm(brut);
  if(!t.trim())return null;
  const occ=TERRITOIRES.find(x=>x.cles.some(k=>t.includes(k)));
  if(occ)return {type:"occ",courte:occ.nom+" ("+occ.regime+")",titre:occ.nom,detail:"Territoire occupé : "+occ.regime+".",juridique:occ.droit};
  const amb=AMBIGUS.find(x=>x.cles.some(k=>t.includes(k)));
  if(amb)return {type:"amb",courte:amb.pays+" (ambiguïté "+amb.terr+")",titre:amb.pays+" / "+amb.terr,detail:"Cette mention déclarative ne permet pas de trancher entre "+amb.pays+" et "+amb.terr+".",juridique:amb.texte};
  return null;
}

function accroche(p,r,S){
  const N=p.nutriments||{},forts=[],bas=[],
    sansIng=!(p.ingredients_text_fr||p.ingredients_text),
    culinaire=estCulinairePur(p),
    f=(v,s,motH,motB)=>{
      if(v==null||isNaN(v)||!s)return;
      if(v>s[1])forts.push(motH);
      else if(v<=s[0]&&motB)bas.push(motB);
    };
  f(nb(N.sugars_100g),S.sug,"très sucré","peu sucré");
  f(nb(N["saturated-fat_100g"]),S.sat,"riche en graisses saturées");
  f(nb(N.fat_100g),S.fat,"très gras");
  f(nb(N.salt_100g),S.sel,"très salé","peu salé");
  const parties=[];
  if(culinaire&&forts.length)parties.push("ingrédient culinaire pur (valeurs pour 100 g à rapporter à la portion)");
  else if(forts.length)parties.push(forts.join(", ").replace(/, ([^,]*)$/," et $1"));
  else if(bas.length)parties.push(bas.join(" et "));
  if(sansIng)parties.push("liste d'ingrédients absente");
  const txt=parties.length?parties.join(" · "):"Aucun excès nutritionnel majeur sur les données disponibles";
  return txt.charAt(0).toUpperCase()+txt.slice(1)+".";
}

function qteGrammes(q){
  if(!q)return null;
  const t=norm(q).replace(/,/g,".");
  const fac={kg:1000,l:1000,cl:10,dl:100,ml:1,g:1,cc:1};
  const mp=t.match(/(\d+)\s*[x*×]\s*([\d.]+)\s*(kg|l|cl|ml|g|cc)\b/);
  if(mp){
    const n=parseInt(mp[1],10),v=parseFloat(mp[2]);
    if(n>0&&!isNaN(v))return n*v*(fac[mp[3]]||0)||null;
  }
  const m=t.match(/([\d.]+)\s*(kg|l|cl|ml|g|cc)\b/);
  if(!m)return null;
  const v=parseFloat(m[1]);
  if(isNaN(v))return null;
  return fac[m[2]]?v*fac[m[2]]:null;
}
function blocPrix(p){
  const g=qteGrammes(p.quantity),kcal=nb((p.nutriments||{})["energy-kcal_100g"]);
  return '<section class="bloc b-prix"><h2>Ce que ça coûte vraiment</h2>'
   +'<div class="prixrow"><label for="px">Prix payé</label><input type="text" id="px" inputmode="decimal" placeholder="2,49" data-g="'+(g||"")+'" data-k="'+(kcal||"")+'"><span>€</span></div>'
   +'<p class="muted" id="pxres">'+(g?"Quantité connue : "+Math.round(g)+" g ou ml.":"La quantité n'est pas connue pour ce produit : seul le prix brut pourra s'afficher.")+"</p>"
   +plus("Pourquoi le coût pour 100 calories","<p>Comparer deux produits au kilo ne dit pas grand-chose : une salade et des biscuits ne se remplacent pas. Le coût pour 100 kilocalories compare ce que coûte réellement l'énergie que l'on achète.</p><p>C'est souvent là qu'apparaît le piège : les aliments ultra-transformés sont fréquemment les moins chers à la calorie. Cette application préfère montrer cet arbitrage plutôt que de conseiller un produit que tout le monde ne peut pas s'offrir.</p>")
   +"</section>";
}
function calcPrix(){
  const i=document.getElementById("px");if(!i)return;
  const v=parseFloat(i.value.replace(",",".")),g=parseFloat(i.dataset.g),k=parseFloat(i.dataset.k),out=document.getElementById("pxres");
  if(isNaN(v)||v<=0){out.textContent=g?"Quantité connue : "+Math.round(g)+" g ou ml.":"La quantité n'est pas connue pour ce produit.";return}
  if(isNaN(g)){out.textContent="Prix saisi : "+num(v)+" €. La quantité n'étant pas connue, le coût rapporté ne peut pas être calculé.";return}
  let t="Soit "+num(v*100/g)+" € pour 100 g";
  if(!isNaN(k)&&k>0)t+=", et "+num(v*100/(g*k/100))+" € pour 100 kcal";
  out.textContent=t+".";
}

const ORDRE={a:1,b:2,c:3,d:4,e:5};
const TROP_LARGES=new Set(["foods","groceries","breakfasts","desserts","spreads","sweet-spreads","savory-spreads","snacks","sweet-snacks","salty-snacks","meals","beverages","plant-based-foods","plant-based-foods-and-beverages","animal-based-foods","dairies","meats","fishes","fruits-and-vegetables-based-foods","cereals-and-potatoes","condiments","sauces","fats","confectioneries","bakery-products","confectionary-based-spreads"]);
function fetchT(url,ms){
  const ctrl=typeof AbortController!=="undefined"?new AbortController():null;
  return new Promise((ok,ko)=>{
    let fini=false;
    const t=setTimeout(()=>{if(!fini){fini=true;if(ctrl)ctrl.abort();ko(new Error("delai depasse"))}},ms);
    fetch(url,ctrl?{signal:ctrl.signal}:undefined).then(r=>{if(!fini){fini=true;clearTimeout(t);ok(r)}})
      .catch(e=>{if(!fini){fini=true;clearTimeout(t);ko(e)}});
  });
}
async function alternatives(p){
  const sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  const resP=sansIng?{add:[],mar:[]}:analyse(texteIng(p));
  const estUpf=Number(p.nova_group)===4||signesProduit(p,resP,sansIng).length>0;
  const titre=estUpf?"Alternatives moins transformées ou mieux classées dans le même rayon":"Mieux classé au Nutri-Score dans le même rayon";
  const brut=[].concat(p.categories_hierarchy||[],p.categories_tags||[]).filter(c=>c.startsWith("en:")).reverse();
  const essais=[];
  const pushCat=tag=>{
    if(!tag||!tag.startsWith("en:"))return;
    const slug=tag.replace(/^en:/,"");
    if(!TROP_LARGES.has(slug)&&essais.indexOf(slug)<0)essais.push(slug);
  };
  pushCat(p.compared_to_category);
  for(const c of brut){pushCat(c);if(essais.length>=3)break}
  if(!essais.length)return '<section class="bloc b-alt2"><h2>'+titre+'</h2><p class="muted">La catégorie précise de ce produit n\'est pas renseignée dans Open Food Facts : impossible de chercher des équivalents fiables sans risquer de mélanger des aliments sans rapport.</p></section>';
  const ns=ORDRE[(p.nutriscore_grade||"").toLowerCase()]||0;
  if(!ns)return '<section class="bloc b-alt2"><h2>'+titre+'</h2><p class="muted">Ce produit n\'a pas de Nutri-Score calculé : il n\'y a rien à comparer.</p></section>';
  if(ns===1&&!estUpf)return '<section class="bloc b-alt2"><h2>'+titre+'</h2><p class="muted">Ce produit est déjà classé A et sans signe d\'ultra-transformation au sens de NOVA repéré dans notre base.</p></section>';
  const chercherSimpleA=(ns===1&&estUpf);
  const mieux=chercherSimpleA?"a|b":["a","b","c","d","e"].slice(0,ns-1).join("|");
  let lot=[],erreur="";
  const rangPays=x=>{
    const c=x.countries_tags||[];
    if(c.indexOf("en:belgium")>=0)return 0;
    if(c.indexOf("en:france")>=0)return 1;
    return 2;
  };
  for(const slug of essais){
    const cle="ethiket-alt:"+slug+":"+mieux+(chercherSimpleA?":upf":"");
    let d=searchCacheGet(cle);
    if(!d){
      if(navigator.onLine===false){erreur="appareil hors ligne";break}
      try{
        const r=await fetchT("https://world.openfoodfacts.org/api/v2/search?categories_tags_en="+encodeURIComponent(slug)
          +"&nutrition_grades_tags="+mieux
          +"&fields=code,product_name,product_name_fr,brands,nutriscore_grade,nova_group,additives_n,countries_tags,image_front_small_url,image_front_url&page_size=24&sort_by=popularity_key",20000);
        if(!r.ok){erreur="serveur surchargé ("+r.status+")";break}
        d=await r.json();
        searchCacheSet(cle,d);
      }catch(e){
        erreur=(e&&e.message==="delai depasse")?"délai dépassé":"serveur temporairement indisponible";
        break;
      }
    }
    const estNova4=x=>Number(x.nova_group)===4?1:(Number(x.nova_group)>0?0:0.5);
    lot=(d&&d.products||[])
      .filter(x=>{
        if(x.code===p.code||!x.nutriscore_grade)return false;
        if(chercherSimpleA)return Number(x.nova_group)>0&&Number(x.nova_group)<4;
        return (ORDRE[x.nutriscore_grade]||9)<ns;
      })
      .sort((a,b)=>rangPays(a)-rangPays(b)
                 ||estNova4(a)-estNova4(b)
                 ||(ORDRE[a.nutriscore_grade]||9)-(ORDRE[b.nutriscore_grade]||9)
                 ||((a.additives_n==null?99:a.additives_n)-(b.additives_n==null?99:b.additives_n)))
      .slice(0,3);
    if(lot.length)break;
  }
  let h='<section class="bloc b-alt2"><h2>'+titre+'</h2>';
  if(!lot.length){
    if(erreur){
      h+='<p class="muted">Open Food Facts n\'a pas répondu ('+esc(erreur)+'). Leur moteur de recherche limite parfois les requêtes rapides.</p>'
        +'<div class="brow"><button type="button" class="b2" id="altretry">Réessayer</button></div>';
    }else if(chercherSimpleA){
      h+='<p class="muted">Bien que ce produit soit classé A au Nutri-Score, il reste ultra-transformé et aucun équivalent non ultra-transformé (NOVA 1 à 3) n\'a été trouvé dans ce sous-rayon précis.</p>';
    }else{
      h+='<p class="muted">Aucun produit mieux classé n\'a été trouvé dans ce sous-rayon précis. Les produits de ce type ont souvent des Nutri-Scores proches, ou la base est incomplète.</p>';
    }
    return h+"</section>";
  }
  h+='<p class="muted">Même sous-rayon, non ultra-transformés en priorité (Belgique en premier). Touche un produit pour ouvrir sa fiche complète.</p>';
  let aNova4=false,tousNova4=true;
  for(const x of lot){
    const nv=Number(x.nova_group)||0;
    if(nv===4)aNova4=true;
    else tousNova4=false;
    const nom=x.product_name_fr||x.product_name||"Produit sans nom",
          na=x.additives_n==null?null:x.additives_n,
          g=String(x.nutriscore_grade||"").toLowerCase();
    const imgs=[];
    if(x.image_front_small_url&&/^https:\/\//i.test(x.image_front_small_url))imgs.push(x.image_front_small_url);
    if(x.image_front_url&&/^https:\/\//i.test(x.image_front_url)&&imgs.indexOf(x.image_front_url)<0)imgs.push(x.image_front_url);
    const im=imgs.length
      ? '<img class="altim" src="'+esc(imgs[0])+'" data-fallbacks="'+esc(JSON.stringify(imgs.slice(1)))+'" alt="" loading="lazy">'
      : '<span class="altim vide" aria-hidden="true"></span>';
    const upfTag=nv===4?' <span class="altupf">&middot; Ultra-transformé (NOVA 4)</span>'
      :(nv>0&&nv<4?' <span class="altupf ok">&middot; NOVA '+nv+" (non ultra-transformé)</span>":"");
    const corps=im+'<span class="altn">'+esc(nom)
     +(x.brands?' <span class="altb">'+esc(String(x.brands).split(",")[0])+"</span>":"")
     +(na!==null?'<span class="altb"> &middot; '+na+" additif"+(na>1?"s":"")+"</span>":"")
     +upfTag
     +'</span><span class="altg" style="background:'+(NSCOL[g]||"var(--line)")+(/^[bcd]$/.test(g)?";color:#1a1a1a":"")+'">'+g.toUpperCase()+"</span>";
    if(x.code)h+='<div class="altrow"><button type="button" class="altl altbtn" data-code="'+esc(x.code)+'">'+corps+'<span class="altgo" aria-hidden="true">&rsaquo;</span></button>'
      +(p.code?'<button type="button" class="altcmp" data-code="'+esc(x.code)+'">Comparer</button>':"")+'</div>';
    else h+='<div class="altl">'+corps+"</div>";
  }
  if(tousNova4&&aNova4)h+='<p class="muted" style="margin-top:8px">Alerte : tous les équivalents mieux classés au Nutri-Score trouvés ici restent ultra-transformés (NOVA 4). Pour éviter l\'ultra-transformation, privilégie des aliments bruts ou peu transformés hors de cette sous-catégorie.</p>';
  else if(aNova4)h+='<p class="muted" style="margin-top:8px">Attention : un meilleur Nutri-Score peut coexister avec un produit ultra-transformé (NOVA 4), par exemple lorsqu\'un sucre est remplacé par des édulcorants.</p>';
  return h+"</section>";
}

async function searchProduit(raw){
  const q=String(raw||"").trim();
  if(q.length<2)return say("Entre au moins deux caractères pour lancer la recherche.",true);
  const z=$("searchres");if(!z)return;
  const id=++reqId;
  clearSay();
  z.innerHTML='<p class="muted">Recherche de « '+esc(q)+' » dans Open Food Facts\u2026</p>';
  const cle="ethiket-q:"+norm(q);
  let d=searchCacheGet(cle);
  if(!d){
    if(navigator.onLine===false){
      z.innerHTML='<p class="muted">Appareil hors ligne : impossible de lancer une recherche dans Open Food Facts.</p><div class="brow"><button type="button" class="b2" id="retrysearch">Réessayer</button></div>';
      return;
    }
    try{
      const r=await fetchT("https://world.openfoodfacts.org/api/v2/search?search_terms="+encodeURIComponent(q)
        +"&fields=code,product_name,product_name_fr,brands,quantity,nutriscore_grade,countries_tags,image_front_small_url,image_front_url&page_size=16",15000);
      if(id!==reqId)return;
      if(!r.ok)throw new Error("HTTP "+r.status);
      d=await r.json();
      searchCacheSet(cle,d);
    }catch(e){
      if(id!==reqId)return;
      z.innerHTML='<p class="muted">Open Food Facts n\'a pas répondu ('+esc(e&&e.message==="delai depasse"?"délai dépassé":"réseau indisponible")+'). Tu peux réessayer ou saisir le code-barres directement.</p><div class="brow"><button type="button" class="b2" id="retrysearch">Réessayer</button></div>';
      return;
    }
  }
  if(id!==reqId)return;
  const rangPays=x=>{
    const c=x.countries_tags||[];
    if(c.indexOf("en:belgium")>=0)return 0;
    if(c.indexOf("en:france")>=0)return 1;
    return 2;
  };
  const lot=(d&&d.products||[])
    .filter(x=>x.code&&(x.product_name_fr||x.product_name))
    .sort((a,b)=>rangPays(a)-rangPays(b))
    .slice(0,8);
  if(!lot.length){
    z.innerHTML='<p class="muted">Aucun produit trouvé pour « '+esc(q)+' ». Essaie un nom plus court ou saisis le code-barres.</p>';
    return;
  }
  let h='<p class="muted" style="margin-bottom:8px">Résultats Open Food Facts (Belgique et France en priorité). Touche un produit pour ouvrir sa fiche.</p>';
  for(const x of lot){
    const nom=x.product_name_fr||x.product_name||"Produit sans nom";
    const mk=[x.brands?String(x.brands).split(",")[0].trim():"",x.quantity||""].filter(Boolean).join(" · ");
    const ns=(x.nutriscore_grade||"").toLowerCase();
    const imgs=[];
    if(x.image_front_small_url&&/^https:\/\//i.test(x.image_front_small_url))imgs.push(x.image_front_small_url);
    if(x.image_front_url&&/^https:\/\//i.test(x.image_front_url)&&imgs.indexOf(x.image_front_url)<0)imgs.push(x.image_front_url);
    const im=imgs.length
      ? '<img class="altim" src="'+esc(imgs[0])+'" data-fallbacks="'+esc(JSON.stringify(imgs.slice(1)))+'" alt="" loading="lazy">'
      : '<span class="altim vide" aria-hidden="true"></span>';
    const badge=NSCOL[ns]
      ? '<span class="altg" style="background:'+NSCOL[ns]+(/^[bcd]$/.test(ns)?";color:#1a1a1a":"")+'">'+ns.toUpperCase()+"</span>"
      : "";
    h+='<button type="button" class="altl altbtn" data-code="'+esc(x.code)+'">'
      +im+'<span class="altn">'+esc(nom)+(mk?' <span class="altb">'+esc(mk)+"</span>":"")+"</span>"
      +badge+'<span class="altgo" aria-hidden="true">&rsaquo;</span></button>';
  }
  z.innerHTML=h;
  brancherImages(z);
}

function panierLire(){try{return JSON.parse(localStorage.getItem("ethiket-panier")||"[]")}catch(e){return[]}}
function panierEcrire(a){try{localStorage.setItem("ethiket-panier",JSON.stringify(a.slice(-40)))}catch(e){}}
function panierAjouter(p){
  const a=panierLire();
  if(a.some(x=>x.code===p.code))return;
  const sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  const r=sansIng?{add:[],mar:[]}:analyse(texteIng(p));
  const mar=signesProduit(p,r,sansIng).length;
  a.push({code:p.code,nom:(p.product_name_fr||p.product_name||"Produit"),nova:p.nova_group||null,mar:mar});
  panierEcrire(a);majPanier();
}
function majPanier(){
  const a=panierLire(),el=document.getElementById("panier");if(!el)return;
  if(!a.length){el.innerHTML="";return}
  const n4=a.filter(x=>Number(x.nova)===4).length,connus=a.filter(x=>x.nova).length,
        pct=connus?Math.round(100*n4/connus):null,
        extraMar=a.filter(x=>Number(x.nova)!==4&&x.mar>0).length;
  let h='<section class="bloc b-pan"><h2>Ce que tu as gardé ('+a.length+")</h2>";
  if(pct!==null)h+='<p class="gr">'+pct+" % d'ultra-transformés (NOVA 4)</p><p class=\"muted\">Sur "+connus+" produit"+(connus>1?"s":"")+" dont le classement est connu, "+n4+" relève"+(n4>1?"nt":"")+" du groupe NOVA 4"
    +(extraMar?", et "+extraMar+" autre"+(extraMar>1?"s contiennent":" contient")+" au moins un signe d'ultra-transformation au sens de NOVA, repéré par Ethiket":"")+".</p>";
  else if(extraMar)h+='<p class="gr">'+extraMar+" produit"+(extraMar>1?"s":"")+" avec signe d'ultra-transformation au sens de NOVA</p>";
  const codes=a.filter(x=>x.code);
  let cmpHtml="";
  if(codes.length>=2){
    const rev=codes.slice().reverse();
    const opts=(selIdx)=>rev.map((x,i)=>'<option value="'+esc(x.code)+'"'+(i===selIdx?" selected":"")+'>'+esc(x.nom)+"</option>").join("");
    cmpHtml='<div class="pancmp">'
      +'<label for="cmpA">Premier produit</label><select id="cmpA">'+opts(0)+"</select>"
      +'<label for="cmpB">Second produit</label><select id="cmpB">'+opts(1)+"</select>"
      +'<button type="button" class="b2" id="cmpgo" style="width:100%">Comparer ces 2 produits</button>'
      +"</div>";
  }
  h+='<details class="plus" style="margin:2px 0 8px"><summary>Voir la liste et le comparateur</summary><div class="dc">'
    +"<p>Toutes les études citées par cette application mesurent la part d'aliments ultra-transformés dans une alimentation entière, sur plusieurs années, et non le danger d'un paquet isolé. Ce chiffre reste approximatif : il compte des produits, pas des quantités réellement consommées.</p>"
    +'<div class="panl">'+a.slice().reverse().map(x=>{
      const cls="pani"+(Number(x.nova)===4||x.mar>0?" n4":"");
      return x.code?'<button type="button" class="'+cls+'" data-code="'+esc(x.code)+'">'+esc(x.nom)+"</button>":'<span class="'+cls+'">'+esc(x.nom)+"</span>";
    }).join("")+"</div>"
    +cmpHtml
    +'<div class="brow"><button class="b2" id="vider" style="flex:1">Vider le panier</button></div></div></details></section>';
  el.innerHTML=h;
  const cg=document.getElementById("cmpgo");
  if(cg)cg.addEventListener("click",()=>{
    const ca=document.getElementById("cmpA"),cb=document.getElementById("cmpB");
    if(!ca||!cb)return;
    comparerProduits(ca.value,cb.value);
  });
  const v=document.getElementById("vider");
  if(v)v.addEventListener("click",()=>{
    panierEcrire([]);majPanier();
    const b=document.getElementById("addpan");
    if(b){b.textContent="Ajouter au panier";b.disabled=false}
  });
}

function labelsTrouves(p){
  const tg=[].concat(p.labels_tags||[],p.ingredients_analysis_tags||[]);
  const vus=[],trouves=[];
  for(const f of (typeof LABELS_FICHES!=="undefined"?LABELS_FICHES:[])){
    if(f.tags.some(t=>tg.includes(t))&&!vus.includes(f.nom)){vus.push(f.nom);trouves.push(f)}
  }
  trouves.sort((a,b)=>a.niv-b.niv);
  return trouves;
}

function estProduitAnimal(p){
  const c=(p.categories_tags||[]).join(" ");
  return /(meat|poultry|beef|pork|chicken|ham|sausage|fish|seafood|salmon|tuna|dairy|milk|cheese|yogurt|butter|cream|egg|viande|poisson|lait|fromage|yaourt|beurre|oeuf)/.test(c);
}

function blocEthique(p){
  const tg=[].concat(p.labels_tags||[],p.ingredients_analysis_tags||[]),
        a=t=>tg.indexOf(t)>=0,
        sansIng=!(p.ingredients_text_fr||p.ingredients_text),
        eco=(p.ecoscore_grade||"").toLowerCase(),
        trouves=labelsTrouves(p);
  const palme=a("en:palm-oil")?"en contient"
    :a("en:may-contain-palm-oil")?"peut en contenir"
    :a("en:palm-oil-free")?"sans"
    :sansIng?"liste d'ingrédients absente":"non déterminé";
  let vg=a("en:vegan")?"oui":a("en:non-vegan")?"non":a("en:maybe-vegan")?"incertain"
    :sansIng?"liste d'ingrédients absente":"non déterminé";
  if(vg==="non"&&a("en:vegetarian"))vg="non, mais végétarien";
  const bio=BIO_TAGS.some(a)?"certifié":"non revendiqué";
  const occ=origineSensible(p);

  let h='<section class="bloc b-eco" id="bloc-eco"><h2>Labels, environnement et mentions</h2>';
  if(ECOCOL[eco]){
    h+='<div class="eco"><div class="ecb" style="background:'+ECOCOL[eco]+(/^[bcd]$/.test(eco)?";color:#1a1a1a":"")+'">'+eco.toUpperCase().replace("-PLUS","+")+'</div><div class="nsl"><b>Green-Score</b><span>Impact environnemental estimé<span class="completonly"> (A+ à F, calcul Open Food Facts, distinct du Nutri-Score)</span>.</span></div></div>';
  }
  h+='<div class="ecokv">';
  h+='<div><b>Labels relevés :</b> '+(trouves.length?trouves.map(o=>esc(o.nom)).join(" &middot; "):"aucun label certifié relevé dans la base")+'</div>';
  h+='<div><b>Bio :</b> '+esc(bio)+' &middot; <b>Huile de palme :</b> '+esc(palme)+' &middot; <b>Végane :</b> '+esc(vg)+'</div>';
  const aLabelAnimal=trouves.some(o=>/biologique|Demeter|Nature & Progrès|Bleu-Blanc-Cœur|MSC|ASC|Label Rouge|plein air|AOP|AOC/i.test(o.nom));
  if(estProduitAnimal(p)&&!aLabelAnimal){
    h+='<div><b>Bien-être animal / élevage :</b> aucun label certifiant un mode d\'élevage ou de pêche relevé ici.</div>';
  }
  if(occ){
    h+='<div><b>Origine ('+esc(occ.titre)+') :</b> '+esc(occ.detail)+'</div>';
  }
  h+='</div>';

  if(trouves.length){
    h+=plus("Détail des labels relevés ("+trouves.length+")",
      '<p class="muted" style="margin-bottom:8px">Un label certifie un périmètre précis, jamais une entreprise entière.</p>'
      +trouves.map((o,j)=>ficheLabel(o,j)).join(""),"completopen completonly");
  }
  if(occ){
    h+=plus("Cadre juridique sur l'origine ("+esc(occ.titre)+")","<p>"+esc(occ.juridique)+"</p>","completonly");
  }
  h+=plus("Explications et limites (Green-Score, bio, palme, labels)",
    "<p><strong>Green-Score :</strong> il estime l'empreinte environnementale par analyse de cycle de vie (Open Food Facts), indépendamment de la qualité nutritionnelle.</p>"
    +"<p><strong>Bio et transformation :</strong> le bio garantit un mode de production agricole sans pesticides de synthèse, pas l'absence d'ultra-transformation.</p>"
    +"<p><strong>Huile de palme et caractère végane :</strong> Open Food Facts les déduit en lisant la liste des ingrédients ; une formulation vague (« huile végétale ») ou absente donne « non déterminé ».</p>"
    +"<p><strong>Absence de label :</strong> un label est payant et volontaire ; son absence ne juge pas la qualité intrinsèque du produit.</p>","completonly");
  return h+"</section>";
}

const LEGENDE='<div class="leg"><div class="lg"><span class="pa pa-n1" aria-hidden="true"></span><span><b>Établi</b> — reconnu par une autorité publique, mécanisme identifié</span></div><div class="lg"><span class="pa pa-n2" aria-hidden="true"></span><span><b>Convergent</b> — plusieurs types de preuves concordent</span></div><div class="lg"><span class="pa pa-n3" aria-hidden="true"></span><span><b>Signal à confirmer</b> — une seule étude, ou données précliniques</span></div></div>';

const NSNOTE={a:"meilleure qualité nutritionnelle",b:"bonne qualité nutritionnelle",c:"qualité nutritionnelle moyenne",d:"qualité nutritionnelle médiocre",e:"qualité nutritionnelle la plus faible"};
const BIO_TAGS=["en:organic","en:eu-organic","fr:ab-agriculture-biologique","fr:bio","en:fr-bio-01","en:be-bio-01","en:be-bio-02","en:eu-agriculture"];

/* ---- Volet entreprises. Ne s'affiche que sur un rattachement vérifié. ---- */
function groupeDe(p){
  if(typeof MARQUES==="undefined")return null;
  const brut=String(p.brands||"");
  if(!brut.trim())return null;
  const segs=brut.split(/[,;|\/]+/).map(x=>norm(x)).filter(Boolean);
  const tout=norm(brut);
  if(tout&&segs.indexOf(tout)<0)segs.push(tout);
  for(const e of MARQUES){
    for(const m of e.m){
      const n=norm(m);
      if(n&&segs.indexOf(n)>=0)return {e:e,marque:m};
    }
  }
  return null;
}
function noteProcedurale(st){
  if(st==="cond1")return "Décision de première instance : non définitive tant qu'un appel est en cours ou possible.";
  if(st==="examen")return "Présomption d'innocence : une mise en examen n'est pas une condamnation.";
  if(st==="renvoi")return "Aucune condamnation prononcée à ce stade : présomption d'innocence.";
  if(st==="transac")return "Transaction sans reconnaissance pénale de culpabilité.";
  return "";
}
function ligneDossier(d,g){
  const dom=(typeof DOM!=="undefined"&&DOM[d.dom])||d.dom;
  const st=(typeof ST!=="undefined"&&ST[d.st])||d.st;
  const err=LIEN_ERREUR+"?title="+encodeURIComponent("Dossier "+g+" : "+d.t);
  const noteProc=noteProcedurale(d.st);
  return '<article class="dos"><p class="dost">'+esc(d.t)+"</p>"
    +'<p class="dosm"><span class="dosd">'+esc(dom)+"</span> &middot; "+esc(d.d)+(d.v?" &middot; vérifié le "+esc(d.v)+(dateAncienne(d.v)?" (vérification ancienne)":""):"")+"</p>"
    +'<p class="dosst">'+esc(st)+(noteProc?" &mdash; "+esc(noteProc):"")+"</p>"
    +"<p>"+esc(d.q)+"</p>"
    +(d.rep?'<p class="dosr"><b>Réponse de l\'entreprise.</b> '+esc(d.rep)+"</p>":"")
    +'<p class="dosr"><b>Ce que cela ne dit pas.</b> '+esc(d.r)+"</p>"
    +'<p class="dossrc">Source : <a href="'+esc(d.u)+'" target="_blank" rel="noopener noreferrer">'+esc(d.s)+'</a> &middot; <a href="'+err+'" target="_blank" rel="noopener noreferrer">signaler une erreur</a></p></article>';
}
function blocEntreprise(p){
  const t=groupeDe(p);
  if(!t){
    return '<section class="bloc b-ent completonly"><h2>L\'entreprise derrière le produit</h2>'
      +'<p class="muted">Cette marque n\'est pas rattachée à un groupe dans Ethiket. '
      +'Seuls les rattachements vérifiés sur source institutionnelle datée sont affichés ; l\'absence ici ne dit rien du produit.</p>'
      +plus("Pourquoi si peu de marques",
        "<p>Relier une marque à son propriétaire paraît simple et ne l'est pas. Magnum et Ben &amp; Jerry's ont quitté Unilever le 6 décembre 2025. Stimorol a quitté Mondelez en octobre 2023. Les céréales Kellogg's vendues en Europe appartiennent à Mars, et non à Ferrero, qui n'a racheté que la branche nord-américaine. Les bases ouvertes ne suivent pas ces mouvements.</p>"
        +"<p>Nous avons donc écarté toute marque que nous n'avons pas pu vérifier nous-mêmes sur un document de l'entreprise ou d'une autorité. Elles sont absentes plutôt qu'incertaines.</p>")+"</section>";
  }
  let h='<section class="bloc b-ent"><h2>L\'entreprise derrière le produit</h2>';
  const g=t.e.g;
  const errRat=lienErreurProduit(p,"Erreur rattachement "+g);
  const dos=(typeof DOSSIERS!=="undefined"&&DOSSIERS[g])||[];
  const v=(typeof VERTUEUX!=="undefined"&&VERTUEUX[g])||[];

  h+='<p class="entg">'+esc(g)+"</p>";
  h+='<p class="muted" style="margin:6px 0 8px"><b>Bilan documenté :</b> '
    +(dos.length?dos.length+" mise"+(dos.length>1?"s":"")+" en cause retenue"+(dos.length>1?"s":"")+" dans les domaines de la charte":"aucun dossier documenté dans la base d'Ethiket (ne vaut pas quitus)")
    +(v.length?" &middot; "+v.length+" engagement"+(v.length>1?"s":"")+" vérifié"+(v.length>1?"s":""):"")+".</p>";
  h+='<div class="brow rapideonly" style="margin-top:6px"><button type="button" class="b2 bsec" data-setmode="complet">Consulter les dossiers et sources (vue complète)</button></div>';

  h+='<div class="completonly">';
  h+='<p class="entv">Rattachement de <b>'+esc(p.brands||t.marque)+'</b> vérifié le '+esc(t.e.v)
    +(dateAncienne(t.e.v)?" (vérification ancienne, plus d'un an)":"")
    +' &middot; <a href="'+esc(t.e.u)+'" target="_blank" rel="noopener noreferrer">'+esc(t.e.s)+'</a> &middot; <a href="'+errRat+'" target="_blank" rel="noopener noreferrer">signaler une erreur</a></p>';
  if(t.e.n)h+='<p class="entn">'+esc(t.e.n)+"</p>";

  let detailHtml="";
  detailHtml+="<h3>Mises en cause</h3>";
  if(dos.length)detailHtml+=dos.map(d=>ligneDossier(d,g)).join("");
  else detailHtml+='<p class="muted">Aucune condamnation, sanction d\'autorité publique, enquête judiciaire '
    +'documentée ni inscription sur liste officielle n\'a été retenue pour ce groupe dans les cinq '
    +'domaines de la charte. <b>Cette absence ne vaut pas quitus</b> : nos recherches ont été menées en '
    +'français et en anglais, et une décision d\'une autorité d\'un autre pays a pu nous échapper.</p>';
  if(v.length){
    detailHtml+="<h3>Engagements vérifiés par un tiers</h3>";
    detailHtml+=v.map(x=>{
      const errV=LIEN_ERREUR+"?title="+encodeURIComponent("Engagement "+g+" : "+x.t);
      return '<article class="dos dosv"><p class="dost">'+esc(x.t)+"</p>"
      +'<p class="dosm">'+esc(x.d)+(x.v?" &middot; vérifié le "+esc(x.v)+(dateAncienne(x.v)?" (vérification ancienne)":""):"")+"</p><p>"+esc(x.q)+"</p>"
      +'<p class="dosr"><b>Ce que cela ne dit pas.</b> '+esc(x.r)+"</p>"
      +'<p class="dossrc">Source : <a href="'+esc(x.u)+'" target="_blank" rel="noopener noreferrer">'+esc(x.s)+'</a> &middot; <a href="'+errV+'" target="_blank" rel="noopener noreferrer">signaler une erreur</a></p></article>';
    }).join("");
  }
  const titreDetail=dos.length||v.length
    ? "Consulter les dossiers ("+dos.length+")"+(v.length?" et engagements ("+v.length+")":"")
    : "Précision sur l'absence de dossier";
  h+='<details class="plus completopen"><summary>'+titreDetail+'</summary><div class="dc">'+detailHtml+"</div></details>";

  if(typeof TERR_NOTE!=="undefined"){
    h+=plus("Territoires occupés",
      TERR_NOTE.split("\n\n").map(x=>"<p>"+esc(x)+"</p>").join("")
      +'<p class="dossrc">Source : <a href="'+esc(TERR_SRC.u)+'" target="_blank" rel="noopener noreferrer">'+esc(TERR_SRC.t)+"</a></p>");
  }
  h+=plus("Nos règles sur ce volet",
    "<p>Cinq domaines : atteintes environnementales, exploitation de la main-d'œuvre, activités en territoire occupé quel qu'il soit et par qui que ce soit, atteintes aux consommateurs constatées par une autorité, et autres infractions graves établies contre les personnes ou les consommateurs.</p>"
    +"<p>Le stade exact de chaque procédure est écrit. Une mise en examen n'est pas une condamnation, une transaction n'emporte pas reconnaissance de culpabilité, et un rejet pour incompétence n'est pas une absolution. Chaque dossier porte ce qu'il ne dit pas.</p>"
    +"<p>Les accusations d'organisations non gouvernementales ne figurent pas ici : elles ne sont pas des faits établis. Ethiket n'appelle jamais au boycott.</p>"
    +"<p>Un engagement vertueux ne compense aucun dossier, et aucun dossier n'annule un engagement. Les deux s'affichent côte à côte, sans solde.</p>");
  h+="</div>";
  return h+"</section>";
}

/* ---- Deviner avant de voir ---- */
let ENQ_REP=null;
function enqActif(){
  try{return localStorage.getItem("ethiket-enquete")==="1"}catch(e){return false}
}
function majEnqContexte(){
  const lbl=document.querySelector("#moderow .enqs"),h=document.getElementById("enqh"),ingOn=$("ming")&&$("ming").classList.contains("on");
  if(lbl)lbl.classList.toggle("desact",Boolean(ingOn));
  if(!h)return;
  if(ingOn)h.textContent="Sans effet sur la saisie manuelle d'ingrédients : s'applique au scan et à la recherche de produits.";
  else h.textContent=enqActif()?"Activé : 3 questions sur ton intuition avant d'afficher la fiche."
                               :"Désactivé : la fiche du produit s'affiche tout de suite.";
}
function enqBasculer(v){
  try{localStorage.setItem("ethiket-enquete",v?"1":"0")}catch(e){}
  majEnqContexte();
}
function enqNbAdd(p){
  const sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  const tags=dedupAddTags(p.additives_tags).length;
  const txtAdd=sansIng?0:analyse(texteIng(p)).add.length;
  if(sansIng&&tags===0)return null;
  return Math.max(tags,txtAdd);
}
const ENQ_Q=[
 {id:"nova",t:"Ce produit est-il ultra-transformé ?",
  o:[["oui","Oui"],["non","Non"]],
  vrai:p=>p.nova_group?(Number(p.nova_group)===4?"oui":"non"):"",
  dire:p=>Number(p.nova_group)===4?"Oui, groupe NOVA 4.":(p.nova_group?"Non, groupe NOVA "+p.nova_group+".":"Groupe NOVA absent dans Open Food Facts : impossible à vérifier.")},
 {id:"add",t:"Combien d'additifs contient-il ?",
  o:[["0","Aucun"],["1","Un à trois"],["3","Plus de trois"]],
  vrai:p=>{const n=enqNbAdd(p);return n===null?"":(n===0?"0":(n<=3?"1":"3"))},
  dire:p=>{const n=enqNbAdd(p);return n===null?"Liste d'ingrédients absente dans Open Food Facts : impossible de compter les additifs.":(n===0?"Aucun additif déclaré ni repéré.":n+(n>1?" additifs repérés ou déclarés.":" additif repéré ou déclaré."))}},
 {id:"ns",t:"Quel Nutri-Score lui donnerais-tu ?",
  o:[["ab","A ou B"],["c","C"],["de","D ou E"]],
  vrai:p=>{const g=(p.nutriscore_grade||"").toLowerCase();return "ab".indexOf(g)>=0&&g?"ab":(g==="c"?"c":(g?"de":""))},
  dire:p=>{const g=(p.nutriscore_grade||"").toUpperCase();return g?"Nutri-Score "+g+".":"Nutri-Score absent dans Open Food Facts : impossible à vérifier."}}
];
function blocEnquete(p){
  const nom=p.product_name_fr||p.product_name||"Ce produit";
  let h='<section class="bloc b-enq"><h2>Deviner avant de voir</h2>'
    +idProduit(p,nom,[p.brands,p.quantity].filter(Boolean).join(" · "))
    +"<p>Regarde l'emballage et réponds selon ton intuition. On compare ensuite avec les données de la fiche.</p>";
  ENQ_Q.forEach((q,i)=>{
    h+='<div class="enqq"><p class="enqt">'+(i+1)+". "+esc(q.t)+"</p><div class=\"enqo\">"
      +q.o.map(([v,l])=>'<label class="enql"><input type="radio" name="enq-'+q.id+'" value="'+v
        +'"><span>'+esc(l)+"</span></label>").join("")+"</div></div>";
  });
  h+='<p class="cta"><button type="button" id="enqgo" class="b1">Comparer avec la fiche</button></p>'
    +'<div class="brow"><button type="button" id="enqskip" class="b2 bsec" style="flex:1">Passer et voir la fiche directement</button></div>'
    +'<p class="muted" id="enqerr" hidden>Réponds aux trois questions avant de comparer, ou touche « Passer ».</p>'
    +"</section>";
  return h;
}
function blocEnqueteBilan(p){
  if(!ENQ_REP||ENQ_REP==="skip")return "";
  let just=0,connues=0;
  const lignes=ENQ_Q.map(q=>{
    const d=ENQ_REP[q.id],v=q.vrai(p),ok=(v!==""&&d===v);
    if(v!==""){connues++;if(ok)just++}
    const lbl=(q.o.find(x=>x[0]===d)||["",""])[1];
    return '<div class="enqb'+(ok?" ok":"")+'"><p class="enqt">'+esc(q.t)+"</p>"
      +'<p class="muted">Ton intuition : '+esc(lbl)+"</p><p>"+esc(q.dire(p))+"</p></div>";
  }).join("");
  const indices=[];
  const tg=[].concat(p.labels_tags||[],p.ingredients_analysis_tags||[]);
  const bio=BIO_TAGS.some(t=>tg.indexOf(t)>=0);
  if(Number(p.nova_group)===4&&bio)indices.push("Ce produit est certifié bio tout en étant classé NOVA 4 : le bio porte sur le mode agricole, pas sur le degré de transformation.");
  if(Number(p.nova_group)===4&&ENQ_REP.nova==="non"){
    const m=analyse(texteIng(p));
    const sg=signesNova(m);
    if(sg.length)indices.push("Selon la règle de NOVA, un seul ingrédient caractéristique suffit à classer un produit au groupe 4. Ici : "+phraseSignes(sg).replace(/^./,c=>c.toLowerCase())+".");
  }
  const N=p.nutriments||{},boisson=estBoisson(p),S=boisson?SEUILS.boisson:SEUILS.solide;
  const eleves=[];
  if(nb(N.sugars_100g)>S.sug[1])eleves.push("sucres ("+fmt(nb(N.sugars_100g),"g")+")");
  if(nb(N["saturated-fat_100g"])>S.sat[1])eleves.push("graisses saturées ("+fmt(nb(N["saturated-fat_100g"]),"g")+")");
  if(nb(N.salt_100g)>S.sel[1])eleves.push("sel ("+fmt(nb(N.salt_100g),"g")+")");
  if(eleves.length&&ENQ_REP.ns==="ab")indices.push("Ce qui pèse sur le Nutri-Score ici : niveau élevé en "+eleves.join(" et ")+".");
  const mot = connues===0
    ? "La base ne contient pas assez de données sur ce produit pour comparer avec ton intuition."
    : (just===connues
      ? "Ton intuition a visé juste sur "+(connues===3?"les trois points":"les "+connues+" points vérifiables")+". Qu'est-ce qui, sur l'emballage, t'a mis sur la bonne piste ?"
      : (just===0
        ? "L'écart est net entre ton intuition et les données disponibles. Reviens sur l'emballage : qu'est-ce qui t'a orienté (couleur, promesse en façade, marque familière) ?"
        : "Là où ton intuition diffère de la fiche, regarde ce qui sur l'emballage t'a orienté : couleur, mention mise en avant ou marque familière."));
  return '<section class="bloc b-enq"><h2>Ton intuition face à la fiche</h2>'+lignes
    +indices.map(x=>"<p><b>Repère concret :</b> "+esc(x)+"</p>").join("")
    +"<p>"+esc(mot)+"</p></section>";
}

function idProduit(p,nom,mk){
  const imgs=urlsImages(p);
  const g=imgs.length
    ? '<img class="vign" src="'+esc(imgs[0])+'" data-fallbacks="'+esc(JSON.stringify(imgs.slice(1)))+'" alt="Photo de l\'emballage de '+esc(nom)+'">'
    : '<div class="vign vide" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-5 5-2-2-6 6"/></svg></div>';
  let h='<div class="pid">'+g+'<div class="pidt"><h2>'+esc(nom)+"</h2>"
    +(mk?'<p class="mk">'+esc(mk)+"</p>":"")
    +'<p class="pidc completonly">'+(imgs.length?"Vérifie que c'est bien le produit que tu tiens."
      :"Aucune photo dans la base : rien ne permet de vérifier à l'œil que cette fiche est la bonne.")+"</p>"
    +"</div></div>";
  if(!imgs.length&&p.code)h+='<p class="muted pidl completonly"><a href="'+OFF+'/cgi/product.pl?type=edit&code='
    +encodeURIComponent(p.code)+'" target="_blank" rel="noopener noreferrer">Ajouter une photo à Open Food Facts</a></p>';
  return h;
}

function resumeTexte(p){
  const nom=p.product_name_fr||p.product_name||"Produit sans nom";
  const sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  const r=analyse(texteIng(p));
  const tous=[...r.add,...r.mar];
  const nv=Number(p.nova_group)||0;
  const lines=["Ethiket — fiche factuelle (sans note globale)"];
  lines.push(nom+(p.brands?" ("+p.brands+")":"")+(p.code?" · code "+p.code:""));
  if(nv===4)lines.push("ALERTE ULTRA-TRANSFORMATION : Produit classé groupe NOVA 4 par Open Food Facts");
  else if(!sansIng&&tous.length)lines.push("ALERTE ULTRA-TRANSFORMATION : "+tous.length+" marqueur(s) d'usage industriel repéré(s) malgré "+(nv?"NOVA "+nv:"absence de groupe NOVA"));
  else if(nv)lines.push("Groupe NOVA (Open Food Facts) : "+nv);
  if(p.nutriscore_grade)lines.push("Nutri-Score (Open Food Facts) : "+String(p.nutriscore_grade).toUpperCase());
  if(!sansIng&&tous.length)lines.push("Marqueurs repérés ("+tous.length+") : "+tous.map(x=>x.nom+" ["+NIV[x.niv].t+"]").join(" ; "));
  const grp=groupeDe(p);
  if(grp){
    const dos=(typeof DOSSIERS!=="undefined"&&DOSSIERS[grp.e.g])||[];
    lines.push("Groupe propriétaire vérifié : "+grp.e.g+" (vérifié le "+grp.e.v+")"
      +(dos.length?" — "+dos.length+" dossier(s) public(s) documenté(s)":" — aucun dossier retenu"));
  }
  lines.push("Rappel : la dose d'additifs reste inconnue ; un niveau de preuve n'est pas une gravité.");
  return lines.join("\n");
}

function blocLimites(){
  return '<section class="garde"><p class="garde-min rapideonly"><b>Limites permanentes :</b> dose d\'additifs inconnue &middot; risques mesurés sur l\'alimentation entière &middot; niveau de preuve &ne; gravité &middot; hors rappels de lots (RappelConso).</p>'
    +'<div class="completonly"><h3 style="margin-bottom:8px">Repères et limites permanentes</h3><ul>'
    +'<li><strong>Dose inconnue :</strong> une présence est signalée, jamais une quantité.</li>'
    +'<li><strong>Alimentation entière :</strong> les études portent sur le régime global dans la durée, pas sur un paquet isolé.</li>'
    +'<li><strong>Preuve &ne; gravité :</strong> une pastille mesure l\'état de la connaissance, pas la dangerosité.</li>'
    +'<li><strong>Hors périmètre :</strong> les rappels sanitaires par lot (RappelConso) et la migration des emballages ne sont pas vérifiés ici.</li>'
    +'</ul></div></section>';
}

function blocModeBar(avecScan){
  const scanBtn=avecScan
    ?'<button type="button" class="modebar-scan" id="quickscan" aria-label="Scanner un autre produit"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M7 8v8M11 8v8M14 8v8M17 8v8"/></svg><span>Scanner</span></button>'
    :"";
  return '<div class="modebar" role="region" aria-label="Affichage rapide ou complet">'
    +'<div class="modebar-seg" role="group" aria-label="Niveau de détail">'
    +'<button type="button" class="modebar-btn" data-setmode="rapide" aria-pressed="true">Vue rapide</button>'
    +'<button type="button" class="modebar-btn" data-setmode="complet" aria-pressed="false">Tout afficher</button>'
    +'</div>'
    +scanBtn
    +'</div>';
}
function blocModeFoot(){
  return '<div class="modefoot">'
    +'<button type="button" class="b2 bsec rapideonly" data-setmode="complet">Passer en vue complète (science, ingrédients, dossiers, origine, 100 kcal)</button>'
    +'<button type="button" class="b2 bsec completonly" data-setmode="rapide">Revenir en Vue rapide (l\'essentiel en bref)</button>'
    +'</div>';
}

function blocAlerteUltra(p,r,sansIng){
  const nv=Number(p.nova_group)||0;
  /* Seuls les signes retenus par NOVA comptent ici (Monteiro et al., 2019) :
     un conservateur ou un antioxydant ne fait pas un produit ultra-transformé. */
  const sg=signesProduit(p,r,sansIng),n=sg.length,noms=phraseSignes(sg);
  if(nv===4){
    return '<div class="upf upf-warn completonly" role="region" aria-label="Alerte ultra-transformation">'
      +'<p class="upf-t">Produit ultra-transformé (NOVA 4)</p>'
      +'<p class="upf-m">'
      +(n?n+' signe'+(n>1?'s':'')+' repéré'+(n>1?'s':'')+' selon la règle de NOVA. '+esc(noms)+'.'
        :(sansIng?'Liste d\'ingrédients absente pour détailler les signes.':'Classé groupe 4 dans Open Food Facts.'))+'</p>'
      +'</div>';
  }
  /* Groupe 1 à 3 avec des signes : la phrase « les deux lectures divergent »
     le dit déjà dans ce même bloc ; on ne le répète pas. */
  if(n>0&&nv)return "";
  if(n>0){
    return '<div class="upf upf-warn completonly" role="region" aria-label="Signes d\'ultra-transformation">'
      +'<p class="upf-t">'+n+' signe'+(n>1?'s':'')+' d\'ultra-transformation au sens de NOVA</p>'
      +'<p class="upf-m">'+(nv?'Open Food Facts indique NOVA '+nv+', mais ':'NOVA non calculé, mais ')
      +'la règle de NOVA (Monteiro et al., 2019) relève ces signes. '+esc(noms)+'.</p>'
      +'</div>';
  }
  if(sansIng){
    return '<div class="upf upf-inc completonly" role="region" aria-label="Transformation non vérifiable">'
      +'<p class="upf-t">Transformation impossible à vérifier</p>'
      +'<p>Liste d\'ingrédients absente dans Open Food Facts : impossible de repérer additifs, maltodextrine ou arômes cachés.</p>'
      +'</div>';
  }
  if(nv>=1&&nv<=3){
    return '<div class="upf upf-ok completonly" role="region" aria-label="Degré de transformation">'
      +'<p class="upf-t">'+esc(NOVA_T[nv])+' (NOVA '+nv+')</p>'
      +'<p>Aucun signe d\'ultra-transformation au sens de NOVA repéré. Les conservateurs et antioxydants éventuels n\'en sont pas : NOVA les admet dans les aliments transformés.</p>'
      +'</div>';
  }
  return '<div class="upf upf-inc completonly" role="region" aria-label="Degré de transformation">'
    +'<p class="upf-t">Aucun signe NOVA repéré (NOVA non calculé)</p>'
    +'<p>Aucun signe d\'ultra-transformation connu détecté, mais le groupe NOVA n\'est pas calculé dans la base.</p>'
    +'</div>';
}

function rendreProduit(p){
  TXT_ITEMS=[];TRANS_ITEMS=[];
  if(enqActif()&&!ENQ_REP){
    poser(blocEnquete(p));
    const g=document.getElementById("enqgo");
    if(g)g.addEventListener("click",()=>{
      const r={};
      for(const q of ENQ_Q){
        const c=document.querySelector('input[name="enq-'+q.id+'"]:checked');
        if(!c){const e=document.getElementById("enqerr");if(e)e.hidden=false;return}
        r[q.id]=c.value;
      }
      ENQ_REP=r;
      rendreProduit(p);brancherProduit(p,reqId);
    });
    const sk=document.getElementById("enqskip");
    if(sk)sk.addEventListener("click",()=>{ENQ_REP="skip";rendreProduit(p);brancherProduit(p,reqId)});
    return;
  }
  const nom=p.product_name_fr||p.product_name||"Produit sans nom",
        r=analyse(texteIng(p)),
        sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  let h=blocModeBar(true)+blocEnqueteBilan(p);

  const mk=[p.brands,p.quantity].filter(Boolean).join(" · ");
  const autreCmp=panierLire().slice().reverse().find(x=>x.code&&x.code!==p.code)
    ||histLire().find(x=>x.code&&x.code!==p.code);
  h+='<section class="bloc prod b-prod">'+idProduit(p,nom,mk);
  h+='<p class="accr">'+esc(accroche(p,r,estBoisson(p)?SEUILS.boisson:SEUILS.solide))+"</p>";
  h+=blocTrio(p,r,sansIng);
  h+=blocDrapeaux(p,r,sansIng);
  h+=blocAlerteUltra(p,r,sansIng);
  h+=blocAllergenes(p);
  h+='<div class="brow" style="margin-top:14px">'
    +'<button type="button" class="b2" id="addpan">Ajouter au panier</button>'
    +(autreCmp?'<button type="button" class="b2 bsec" id="cmpdirect" data-code="'+esc(autreCmp.code)+'">Comparer à '+esc(autreCmp.nom.slice(0,22))+"</button>":"")
    +"</div>";
  h+="</section>";

  h+=blocNutrition(p,r);
  h+=blocEthique(p);
  h+=blocEntreprise(p);

  if(r.mel.length){
    h+='<section class="bloc mel b-mel"><h2>Combinaison repérée</h2><p class="muted">Les additifs sont presque toujours évalués un par un, faute de données sur leurs effets quand ils sont avalés ensemble. Les travaux sur les mélanges sont récents, et ce produit correspond à un profil identifié.</p>';
    r.mel.forEach((m,j)=>{h+=fiche(m,"m"+j)});
    h+="</section>";
  }
  h+='<div id="alts"><section class="bloc b-alt2"><h2>Alternatives dans le même rayon</h2><p class="muted" id="altwait">Recherche dans la même catégorie\u2026</p></section></div>';
  h+=blocOrigine(p);
  h+=blocPrix(p);
  h+=pied(p);
  h+=blocModeFoot();
  h+=blocLimites();
  poser(h);
}

function blocReperesListe(txt){
  if(typeof analyseListe!=="function")return "";
  const info=analyseListe(txt);
  if(!info.nbIng&&!info.allerg.length&&!info.sucres.length)return "";
  let items="";
  if(info.nbIng){
    items+="<li><strong>"+info.nbIng+" ingrédient"+(info.nbIng>1?"s":"")+" repéré"+(info.nbIng>1?"s":"")+"</strong>"
      +(info.premiers.length?" &mdash; les premiers par ordre décroissant de poids : "+esc(info.premiers.join(", "))+".":"")+
      " En droit européen, l'ordre de la liste reflète la part en poids au moment de la fabrication.</li>";
  }
  if(info.sucres.length>=2){
    items+="<li><strong>Plusieurs sources sucrantes séparées :</strong> "+esc(info.sucres.join(", "))
      +". Diviser les sucres sous différents noms (sucre, sirop de glucose, dextrose…) peut les faire reculer dans la liste alors que leur somme reste élevée.</li>";
  }
  if(info.allerg.length){
    items+="<li><strong>Indices d'allergènes majeurs dans ce texte :</strong> "+esc(info.allerg.join(", "))
      +". Liste indicative : vérifie toujours les mentions légales en gras sur l'emballage.</li>";
  }
  return '<div class="reperes"><h3>Lire l\'ordre et la structure de l\'étiquette</h3><ul>'+items+"</ul></div>";
}

let TXT_ITEMS=[],TRANS_ITEMS=[];
function rendreTexte(txt){
  const r=analyse(txt),tous=[...r.add,...r.mar].sort((a,b)=>a.niv-b.niv),n=tous.length;
  TXT_ITEMS=tous;TRANS_ITEMS=[];
  let h=n>0?blocModeBar(true):"";
  const rep=blocReperesListe(txt);
  if(n===0)h+='<section class="bloc b-trans" id="bloc-trans"><h2>Aucun marqueur repéré</h2>'+rep+'<p class="muted">Cette liste ne contient aucun additif ni ingrédient d\'usage industriel que l\'application sache reconnaître. Cela ne veut pas dire que le produit soit peu transformé : la liste peut être incomplète, mal recopiée, ou contenir une formulation non encore couverte.</p></section>';
  else {
    const noms=tous.map(x=>x.nom).join(", "),sg=signesNova(r),ns=sg.length;
    h+='<section class="bloc b-prod completonly">'
      +'<div class="upf '+(ns?'upf-warn':'upf-ok')+'" style="margin-top:0" role="region" aria-label="Signes d\'ultra-transformation">'
      +'<p class="upf-t">'+(ns?ns+' signe'+(ns>1?'s':'')+' d\'ultra-transformation au sens de NOVA':'Aucun signe d\'ultra-transformation au sens de NOVA')+'</p>'
      +(ns?'<p class="upf-m">'+esc(phraseSignes(sg))+'.</p>':'')
      +'<p class="upf-m">Substances relevées dans la liste saisie : '+esc(noms)+'.</p>'
      +'<p>Selon NOVA (Monteiro et al., 2019), un produit est ultra-transformé dès qu\'il contient un ingrédient d\'usage culinaire rare ou un additif « cosmétique » (arôme, colorant, émulsifiant, épaississant, gélifiant, édulcorant…). Les conservateurs et antioxydants n\'en font pas partie : NOVA les admet aussi dans les aliments transformés. Ethiket affiche ces signes sans attribuer elle-même de classe officielle.</p>'
      +'</div></section>';
    h+=bandeau(tous,n,null);
    if(rep)h+='<section class="bloc b-nut"><h2>Structure de l\'étiquette</h2>'+rep+'</section>';
  }
  if(r.mel.length){
    h+='<section class="bloc mel b-mel"><h2>Combinaison repérée</h2><p class="muted">Les additifs sont presque toujours évalués un par un. Ce produit correspond à un profil de mélange identifié par la recherche.</p>';
    r.mel.forEach((m,j)=>{h+=fiche(m,"m"+j)});
    h+="</section>";
  }
  h+=pied(null);
  if(n>0)h+=blocModeFoot();
  h+=blocLimites();
  poser(h);
}

const NOVA_T={1:"Peu ou pas transformé",2:"Ingrédient culinaire transformé",3:"Aliment transformé",4:"Aliment ultra-transformé"};
function bandeau(tous,n,nova){
  TRANS_ITEMS=tous;
  const n1=tous.filter(x=>x.niv===1).length,n2=tous.filter(x=>x.niv===2).length,n3=tous.filter(x=>x.niv===3).length;
  const nv=Number(nova)||0;
  const gr=nv?('<p class="gr">Groupe NOVA '+nv+" &middot; "+NOVA_T[nv]+'</p><p class="src2 completonly">Classement d\'Open Food Facts, pas d\'Ethiket.</p>')
             :'';
  const dis=(nv&&nv!==4&&n)?'<p class="disc">Les deux lectures divergent : la base range ce produit en groupe '+nv+", et Ethiket y repère pourtant "+n+" marqueur"+(n>1?"s":"")+" d'ultra-transformation. Nous affichons les deux plutôt que de trancher. La liste d'ingrédients peut avoir changé depuis le classement, ou le classement peut être incomplet.</p>":"";
  const items=tous.map((o,i)=>{
    const ej=enjeuxDe(o),tags=etiquettesLigne(ej);
    const dot='<span class="pa pa-n'+o.niv+'" aria-hidden="true"></span>';
    return {niv:o.niv,nom:o.nom,dec:decisionDe(o),html:'<button type="button" class="adx adx2" data-mk="'+i+'" aria-expanded="false">'
      +'<span class="adc">'+dot+esc(o.nom)+'</span>'
      +(tags?'<span class="ade">'+tags+"</span>":"")+"</button>"};
  });
  return '<section class="bloc b-trans" id="bloc-trans"><h2>Degré de transformation et additifs</h2>'+gr+dis
    +'<p class="muted completonly" style="margin-bottom:8px"><b>'+n+"</b> marqueur"+(n>1?"s":"")+" ou additif"+(n>1?"s":"")+" repéré"+(n>1?"s":"")+" &middot; toucher pour le détail.</p>"
    +rangerMarqueurs(items)+'<div class="addet" id="mkdet" aria-live="polite"></div>'
    +'<p class="adleg rapideonly"><span><b>Preuve (&ne; gravité) :</b></span><span><span class="pa pa-n1" aria-hidden="true"></span>Établi</span><span><span class="pa pa-n2" aria-hidden="true"></span>Convergent</span><span><span class="pa pa-n3" aria-hidden="true"></span>Signal à confirmer</span></p>'
    +plus("Marqueurs et classement, deux choses","<p>Le groupe NOVA affiché ci-dessus vient d'Open Food Facts. Les marqueurs, eux, sont repérés par Ethiket dans la liste d'ingrédients, et affichés un par un pour que chacun soit vérifiable. Les deux peuvent diverger, et nous le disons quand c'est le cas plutôt que d'aligner l'un sur l'autre.</p><p>Selon la règle de la classification NOVA, un seul marqueur suffit à ranger un produit en groupe 4. Mais appliquer nous-mêmes cette règle reviendrait à classer à la place de NOVA, ce que nous ne faisons pas.</p><p>L'Agence nationale de sécurité sanitaire estime de son côté que ces classifications ne peuvent pas être traduites en risque sanitaire. Nous affichons ce désaccord plutôt que de le masquer.</p>","completonly")
    +'<div class="tally completonly">'+
  (n1?'<span class="tv"><span class="pa pa-n1" aria-hidden="true"></span>'+n1+" établi"+(n1>1?"s":"")+"</span>":"")+
  (n2?'<span class="tv"><span class="pa pa-n2" aria-hidden="true"></span>'+n2+" convergent"+(n2>1?"s":"")+"</span>":"")+
  (n3?'<span class="tv"><span class="pa pa-n3" aria-hidden="true"></span>'+n3+" à confirmer</span>":"")+"</div>"
  +listeFiches(tous)+"</section>";
}
function listeFiches(tous){
  if(!tous.length)return "";
  let h='<div class="fichw"><div class="fichwhead"><h3>Ce que l\'on sait de chacun ('+tous.length+')</h3>'
    +(tous.length>1?'<button type="button" class="fichbtn" id="togfiches" aria-expanded="false">Tout déplier</button>':"")
    +'</div><p class="muted">Deux lectures par marqueur : à quel point c\'est établi, et ce qui est en cause. Touche une ligne pour tout lire.</p>'
    +LEGENDE
    +plus("Pourquoi deux lectures et aucune note",(typeof ENJ_POURQUOI!=="undefined"?"<p>"+esc(ENJ_POURQUOI)+"</p>":""));
  tous.forEach((o,j)=>{h+=fiche(o,j)});
  return h+"</div>";
}

const OFF="https://world.openfoodfacts.org";
const OFF_QUOI="Open Food Facts est une base de données alimentaire libre, alimentée par celles et ceux qui l'utilisent. Personne n'y est payé pour saisir les produits : chaque fiche a été créée par quelqu'un qui a photographié un emballage. C'est pourquoi des produits manquent, et pourquoi d'autres sont incomplets. Les données sont publiées sous une licence libre, réutilisables par n'importe qui, y compris par cette application.";
const OFF_COMMENT="Depuis un téléphone, l'application Open Food Facts permet de photographier la face avant, la liste des ingrédients et le tableau nutritionnel. Le reste est reconnu automatiquement. Compter deux minutes pour un produit neuf. La correction d'une fiche existante se fait de la même manière.";

function blocAbsent(code){
  const c=esc(String(code));
  return '<section class="bloc b-contrib"><h2>Ce produit manque à la base</h2>'
    +"<p>Open Food Facts ne connaît pas encore le code "+c+". Ce n'est pas un défaut du produit : c'est que personne ne l'a encore saisi.</p>"
    +'<p>Deux options. Tu peux analyser le produit tout de suite en recopiant sa liste d\'ingrédients, par le bouton « Saisir les ingrédients ». Ou tu peux l\'ajouter à la base, et il deviendra consultable pour tout le monde, ici comme ailleurs.</p>'
    +'<p class="cta"><a href="'+OFF+'/cgi/product.pl?type=add&code='+encodeURIComponent(code)+'" target="_blank" rel="noopener noreferrer">Ajouter ce produit à Open Food Facts</a></p>'
    +plus("Qu'est-ce qu'Open Food Facts","<p>"+esc(OFF_QUOI)+"</p><p>"+esc(OFF_COMMENT)+"</p>")
    +"</section>";
}
function manquesDe(p){
  const m=[];
  if(!(p.ingredients_text_fr||p.ingredients_text))m.push("la liste des ingrédients");
  const n=p.nutriments||{};
  if(n["energy-kcal_100g"]==null&&n.energy_100g==null)m.push("le tableau nutritionnel");
  if(!(p.categories_tags||[]).length)m.push("la catégorie");
  if(!(p.origins||(p.origins_tags||[]).length))m.push("l'origine");
  if(!(p.image_front_url||p.image_front_small_url||p.image_small_url||p.image_url))m.push("la photo");
  return m;
}
function blocContribuer(p){
  const c=Math.round((p.completeness||0)*100),m=manquesDe(p);
  if(c>=90&&!m.length)return "";
  const sansIng=!(p.ingredients_text_fr||p.ingredients_text);
  const n=p.nutriments||{};
  const sansNut=(n["energy-kcal_100g"]==null&&n.energy_100g==null);
  const critique=(sansIng||sansNut);
  let h='<section class="bloc b-contrib'+(critique?"":" completonly")+'"><h2>Cette fiche est incomplète</h2>';
  h+="<p>Fiche Open Food Facts complétée à "+c+" %"
    +(m.length?", il y manque "+esc(m.length===1?m[0]:m.slice(0,-1).join(", ")+" et "+m[m.length-1]):"")+".</p>";
  h+="<p>Une fiche incomplète peut masquer des ingrédients, donc des additifs. Vérifie sur l'emballage avant de conclure quoi que ce soit.</p>";
  if(m.length)h+="<p>Si tu as le produit en main, tu peux combler ce qui manque : la correction profite à tous ceux qui le scanneront ensuite.</p>";
  if(p.code)h+='<p class="cta"><a href="'+OFF+'/cgi/product.pl?type=edit&code='+encodeURIComponent(p.code)+'" target="_blank" rel="noopener noreferrer">Compléter cette fiche</a></p>'
    +'<p class="muted"><a href="'+OFF+'/product/'+esc(p.code)+'" target="_blank" rel="noopener noreferrer">Voir la fiche sur Open Food Facts</a></p>';
  h+=plus("Qu'est-ce qu'Open Food Facts","<p>"+esc(OFF_QUOI)+"</p><p>"+esc(OFF_COMMENT)+"</p>");
  return h+"</section>";
}

function pied(p){
  let h='<section class="bloc alt b-alt'+(p?"":" full")+'"><h2>Pour comparer deux produits</h2><p>Dans une même catégorie, deux repères simples permettent de comparer : le Nutri-Score pour la composition nutritionnelle, et la longueur de la liste d\'ingrédients souvent liée au degré de transformation.</p>';
  if(p)h+='<div class="brow" style="margin:10px 0 8px"><button type="button" class="b2 bsec" id="copier">Copier le résumé de cette fiche</button></div>'
    +'<p class="muted"><a href="'+lienErreurProduit(p,"Erreur fiche produit")+'" target="_blank" rel="noopener noreferrer">Signaler une erreur sur cette fiche</a></p>';
  h+="</section>";
  if(p)h+=blocContribuer(p);
  return h;
}
function poser(h){
  const el=$("res");el.innerHTML=h;
  document.body.classList.toggle("has-limites",Boolean(h&&h.indexOf("limites permanentes")>=0));
  document.body.classList.toggle("has-res",Boolean(h&&h.indexOf('class="modebar"')>=0));
  brancherImages(el);
  el.querySelectorAll(".fh").forEach(b=>{
    b.addEventListener("click",()=>{
      const open=b.getAttribute("aria-expanded")==="true";
      b.setAttribute("aria-expanded",open?"false":"true");
      b.nextElementSibling.hidden=open;
      b.querySelector(".fc").textContent=open?"+":"−";
    });
  });
  const tf=document.getElementById("togfiches");
  if(tf){
    tf.addEventListener("click",()=>{
      const toutOuvrir=tf.getAttribute("aria-expanded")!=="true";
      el.querySelectorAll(".fichw .fh").forEach(b=>{
        b.setAttribute("aria-expanded",toutOuvrir?"true":"false");
        b.nextElementSibling.hidden=!toutOuvrir;
        b.querySelector(".fc").textContent=toutOuvrir?"−":"+";
      });
      tf.setAttribute("aria-expanded",toutOuvrir?"true":"false");
      tf.textContent=toutOuvrir?"Tout replier":"Tout déplier";
    });
  }
  el.scrollIntoView({behavior:"smooth",block:"start"});
  const px=document.getElementById("px");
  if(px){px.addEventListener("input",calcPrix)}
  appliquerMode();
}

let PRODUIT=null;
function chargerAlts(p,id){
  const rid=id==null?reqId:id;
  const z=document.getElementById("alts");
  if(z)z.innerHTML='<section class="bloc b-alt2"><h2>Alternatives dans le même rayon</h2><p class="muted" id="altwait">Recherche dans la même catégorie\u2026</p></section>';
  alternatives(p).then(html=>{
    if(rid!==reqId)return;
    const z2=document.getElementById("alts");
    if(z2){
      z2.innerHTML=html||'<section class="bloc b-alt2"><h2>Alternatives dans le même rayon</h2><p class="muted">Rien à comparer pour ce produit.</p></section>';
      brancherImages(z2);
      const rb=document.getElementById("altretry");
      if(rb)rb.addEventListener("click",()=>chargerAlts(p,rid));
      appliquerMode();
    }
  }).catch(e=>{
    if(rid!==reqId)return;
    const z2=document.getElementById("alts");
    if(z2){
      z2.innerHTML='<section class="bloc b-alt2"><h2>Alternatives dans le même rayon</h2><p class="muted">La recherche a échoué : '+esc(String(e&&e.message||e))+'.</p><div class="brow"><button type="button" class="b2" id="altretry">Réessayer</button></div></section>';
      const rb=document.getElementById("altretry");
      if(rb)rb.addEventListener("click",()=>chargerAlts(p,rid));
    }
  });
}
function brancherProduit(p,id){
  PRODUIT=p;
  const b=document.getElementById("addpan");
  if(b){
    const deja=p.code&&panierLire().some(x=>x.code===p.code);
    if(deja){b.textContent="Déjà dans le panier";b.disabled=true}
    b.addEventListener("click",()=>{panierAjouter(p);b.textContent="Ajouté au panier";b.disabled=true});
  }
  const cp=document.getElementById("copier");
  if(cp){
    cp.addEventListener("click",async()=>{
      const txt=resumeTexte(p);
      if(navigator.clipboard&&navigator.clipboard.writeText){
        try{
          await navigator.clipboard.writeText(txt);
          cp.textContent="Résumé copié !";
          setTimeout(()=>{if(cp)cp.textContent="Copier le résumé"},2200);
          return;
        }catch(e){}
      }
      say("Copie automatique refusée par ce navigateur.",true);
    });
  }
  const cd=document.getElementById("cmpdirect");
  if(cd){
    cd.addEventListener("click",()=>{
      const c=String(cd.dataset.code||"").replace(/\D/g,"");
      if(c.length>=8&&p.code)comparerProduits(p.code,c);
    });
  }
  chargerAlts(p,id);
}

const MODE_AIDE={
  rapide:"Vue rapide : scores, nutrition, additifs, labels et alternatives en bref.",
  complet:"Vue complète : méthode scientifique, ingrédients, preuves, DJA, origine, entreprises et coût."
};
function appliquerMode(){
  let m="rapide";
  try{m=localStorage.getItem("ethiket-mode")||"rapide"}catch(e){}
  if(m!=="complet")m="rapide";
  document.body.dataset.mode=m;
  const r=document.querySelector('input[name="mode"][value="'+m+'"]');
  if(r)r.checked=true;
  const h=document.getElementById("segh");
  if(h)h.textContent=MODE_AIDE[m];
  document.querySelectorAll('#res [data-setmode]').forEach(b=>{
    if(b.classList.contains("modebar-btn")){
      b.setAttribute("aria-pressed",b.dataset.setmode===m?"true":"false");
    }
  });
  document.querySelectorAll('#res details.plus.completopen').forEach(d=>{d.open=(m==="complet")});
}
function choisirMode(v,triggerEl){
  const nv=v==="complet"?"complet":"rapide";
  const dansFoot=Boolean(triggerEl&&triggerEl.closest&&triggerEl.closest(".modefoot"));
  const dansBar=Boolean(triggerEl&&triggerEl.closest&&triggerEl.closest(".modebar"));
  const dansBloc=(!dansFoot&&!dansBar&&triggerEl&&triggerEl.closest)?triggerEl.closest("#res .bloc"):null;
  let anchor=null,oldTop=0;
  if(dansBar){
    const bar=document.querySelector("#res .modebar");
    const seuil=(bar?bar.getBoundingClientRect().bottom:60)+8;
    const blocs=Array.from(document.querySelectorAll("#res .bloc"));
    anchor=blocs.find(b=>{
      const rc=b.getBoundingClientRect();
      return rc.height>0&&rc.bottom>seuil;
    })||null;
    if(anchor)oldTop=anchor.getBoundingClientRect().top;
  }else if(dansBloc){
    anchor=dansBloc;
    oldTop=anchor.getBoundingClientRect().top;
  }else if(dansFoot&&nv==="rapide"){
    anchor=document.querySelector("#res .modefoot");
    if(anchor)oldTop=anchor.getBoundingClientRect().top;
  }
  try{localStorage.setItem("ethiket-mode",nv)}catch(e){}
  appliquerMode();
  if(dansFoot&&nv==="complet"){
    const cible=document.querySelector("#res .b-ori")||document.querySelector("#res .b-ent .completopen")||document.querySelector("#res .fichw");
    if(cible&&cible.getBoundingClientRect().height>0)cible.scrollIntoView({behavior:"smooth",block:"start"});
    return;
  }
  if(anchor){
    let rc=anchor.getBoundingClientRect();
    if(rc.height===0){
      const blocsVis=Array.from(document.querySelectorAll("#res .bloc")).filter(b=>b.getBoundingClientRect().height>0);
      anchor=blocsVis.length?blocsVis[blocsVis.length-1]:null;
      if(anchor){
        const bar=document.querySelector("#res .modebar");
        oldTop=(bar?bar.getBoundingClientRect().bottom:60)+12;
        rc=anchor.getBoundingClientRect();
      }
    }
    if(anchor){
      const delta=rc.top-oldTop;
      if(Math.abs(delta)>2)window.scrollBy(0,delta);
    }
  }
}

function labelsMatches(p){
  const tg=[].concat(p.labels_tags||[],p.ingredients_analysis_tags||[]);
  const vus=[];
  for(const f of (typeof LABELS_FICHES!=="undefined"?LABELS_FICHES:[])){
    if(f.tags.some(t=>tg.includes(t))&&!vus.includes(f.nom))vus.push(f.nom);
  }
  return vus;
}
function origineCourte(p){
  const brut=[p.origins,p.manufacturing_places].filter(Boolean).join(" ")+" "+(p.origins_tags||[]).join(" ");
  const t=norm(brut);
  const occ=TERRITOIRES.find(x=>x.cles.some(k=>t.includes(k)));
  if(occ)return occ.nom+" ("+occ.regime+")";
  const amb=AMBIGUS.find(x=>x.cles.some(k=>t.includes(k)));
  if(amb)return amb.pays+" (ambiguïté possible avec "+amb.terr+")";
  return [p.origins,p.manufacturing_places].filter(Boolean).join(" · ")||"Non déclarée";
}
function rendreComparaison(pA,pB){
  const nom=p=>p.product_name_fr||p.product_name||"Produit sans nom";
  const mk=p=>[p.brands?String(p.brands).split(",")[0].trim():"",p.quantity||""].filter(Boolean).join(" · ");
  const badgeNS=p=>{
    const ns=(p.nutriscore_grade||p.nutrition_grades||"").toLowerCase();
    return NSCOL[ns]?'<span class="cmpbadge" style="background:'+NSCOL[ns]+(/^[bcd]$/.test(ns)?";color:#1a1a1a":"")+'">'+ns.toUpperCase()+"</span>":"<span>—</span>";
  };
  const badgeEco=p=>{
    const eco=(p.ecoscore_grade||"").toLowerCase();
    return ECOCOL[eco]?'<span class="cmpbadge" style="background:'+ECOCOL[eco]+(/^[bcd]$/.test(eco)?";color:#1a1a1a":"")+'">'+eco.toUpperCase().replace("-PLUS","+")+"</span>":"<span>Non calculé</span>";
  };
  const infoNut=p=>{
    const N=p.nutriments||{},boisson=estBoisson(p),S=boisson?SEUILS.boisson:SEUILS.solide;
    return {
      u:boisson?"100 ml":"100 g",
      kcal:nb(N["energy-kcal_100g"]),
      fat:nb(N.fat_100g),fatN:niveauNut(nb(N.fat_100g),S.fat),
      sat:nb(N["saturated-fat_100g"]),satN:niveauNut(nb(N["saturated-fat_100g"]),S.sat),
      sug:nb(N.sugars_100g),sugN:niveauNut(nb(N.sugars_100g),S.sug),
      sel:nb(N.salt_100g),selN:niveauNut(nb(N.salt_100g),S.sel),
      fib:nb(N.fiber_100g),pro:nb(N.proteins_100g)
    };
  };
  const cel=(v,u,niv)=>(niv?'<span class="nd d-'+niv+'" aria-hidden="true"></span>':"")+"<span>"+esc(fmt(v,u))+(niv?" ("+MOT[niv]+")":"")+"</span>";
  const row=(lab,a,b)=>'<div class="cmprow"><div class="cmplab">'+esc(lab)+'</div><div class="cmpval">'+a+'</div><div class="cmpval">'+b+"</div></div>";
  const nA=infoNut(pA),nB=infoNut(pB);
  const rA=analyse(texteIng(pA)),rB=analyse(texteIng(pB));
  const sansA=!(pA.ingredients_text_fr||pA.ingredients_text),sansB=!(pB.ingredients_text_fr||pB.ingredients_text);
  const mA=[...rA.add,...rA.mar].map(x=>x.nom),mB=[...rB.add,...rB.mar].map(x=>x.nom);
  const setA=new Set(mA),setB=new Set(mB);
  const uniqA=mA.filter((x,i)=>!setB.has(x)&&mA.indexOf(x)===i);
  const uniqB=mB.filter((x,i)=>!setA.has(x)&&mB.indexOf(x)===i);
  const comm=mA.filter((x,i)=>setB.has(x)&&mA.indexOf(x)===i);
  const tgA=[].concat(pA.labels_tags||[],pA.ingredients_analysis_tags||[]),tgB=[].concat(pB.labels_tags||[],pB.ingredients_analysis_tags||[]);
  const bio=tg=>BIO_TAGS.some(t=>tg.includes(t))?"certifié":"non revendiqué";
  const palme=(p,tg)=>tg.includes("en:palm-oil")?"en contient":tg.includes("en:may-contain-palm-oil")?"peut en contenir":tg.includes("en:palm-oil-free")?"sans":(!(p.ingredients_text_fr||p.ingredients_text)?"liste absente":"non déterminé");
  const grpTxt=p=>{
    const t=groupeDe(p);
    if(!t)return "Non rattachée dans Ethiket";
    const g=t.e.g,dos=(typeof DOSSIERS!=="undefined"&&DOSSIERS[g])||[],v=(typeof VERTUEUX!=="undefined"&&VERTUEUX[g])||[];
    const det=[];
    if(dos.length)det.push(dos.length+" dossier"+(dos.length>1?"s":""));
    if(v.length)det.push(v.length+" engagement"+(v.length>1?"s":""));
    return g+(det.length?" ("+det.join(", ")+")":" (aucun dossier retenu)");
  };
  const alA=tradAllerg(pA.allergens_tags),alB=tradAllerg(pB.allergens_tags);
  const nAddA=(pA.additives_tags||[]).length,nAddB=(pB.additives_tags||[]).length;
  const novaRow=p=>{
    const nv=Number(p.nova_group)||0;
    const sans=!(p.ingredients_text_fr||p.ingredients_text);
    const nM=sans?0:signesProduit(p,analyse(texteIng(p)),false).length;
    if(nv===4)return '<span class="altupf">Groupe 4 &middot; Ultra-transformé</span>';
    if(!sans&&nM>0)return '<span class="altupf">'+(nv?'Groupe '+nv+' (mais '+nM+' signe'+(nM>1?'s':'')+' NOVA 4)':'Non calculé ('+nM+' signe'+(nM>1?'s':'')+' NOVA 4)')+'</span>';
    if(nv>=1&&nv<=3)return '<span class="altupf ok">Groupe '+nv+' ('+esc(NOVA_T[nv])+')</span>';
    return '<span>Non calculé</span>';
  };
  let h='<section class="bloc b-cmp"><h2>Comparaison factuelle</h2>'
    +'<div class="cmphead">'
    +'<div class="cmpcard"><button type="button" class="altbtn" data-code="'+esc(pA.code||"")+'">'+esc(nom(pA))+'</button><span class="cmpmk">'+esc(mk(pA)||"")+"</span></div>"
    +'<div class="cmpcard"><button type="button" class="altbtn" data-code="'+esc(pB.code||"")+'">'+esc(nom(pB))+'</button><span class="cmpmk">'+esc(mk(pB)||"")+"</span></div>"
    +"</div>"
    +'<p class="cmpsec">Degré de transformation et marqueurs</p>'
    +row("Classification NOVA",novaRow(pA),novaRow(pB))
    +row("Additifs déclarés",esc(sansA&&nAddA===0?"Liste absente":String(nAddA)),esc(sansB&&nAddB===0?"Liste absente":String(nAddB)))
    +row("Marqueurs repérés",esc(sansA?"Liste absente":String(mA.length)),esc(sansB?"Liste absente":String(mB.length)));
  if(sansA||sansB)h+='<p class="cmpdiff">Une liste d\'ingrédients manque dans Open Food Facts : impossible d\'établir la liste différentielle complète sans les deux étiquettes.</p>';
  else{
    h+='<p class="cmpdiff"><b>Dans le 1er seulement :</b> '+esc(uniqA.length?uniqA.join(", "):"aucun marqueur supplémentaire")+".</p>"
      +'<p class="cmpdiff"><b>Dans le 2nd seulement :</b> '+esc(uniqB.length?uniqB.join(", "):"aucun marqueur supplémentaire")+".</p>"
      +'<p class="cmpdiff"><b>Communs aux deux :</b> '+esc(comm.length?comm.join(", "):"aucun marqueur en commun")+".</p>";
  }
  h+=(nA.u!==nB.u?'<p class="muted">Attention : un produit est mesuré pour 100 g et l\'autre pour 100 ml.</p>':"")
    +'<p class="cmpsec">Repères nutritionnels (pour '+esc(nA.u===nB.u?nA.u:"100 g / 100 ml")+")</p>"
    +row("Nutri-Score",badgeNS(pA),badgeNS(pB))
    +row("Calories",esc(fmt(nA.kcal,"kcal")),esc(fmt(nB.kcal,"kcal")))
    +row("Matières grasses",cel(nA.fat,"g",nA.fatN),cel(nB.fat,"g",nB.fatN))
    +row("Acides gras saturés",cel(nA.sat,"g",nA.satN),cel(nB.sat,"g",nB.satN))
    +row("Sucres",cel(nA.sug,"g",nA.sugN),cel(nB.sug,"g",nB.sugN))
    +row("Sel",cel(nA.sel,"g",nA.selN),cel(nB.sel,"g",nB.selN));
  if(nA.fib!=null||nB.fib!=null)h+=row("Fibres",esc(fmt(nA.fib,"g")),esc(fmt(nB.fib,"g")));
  if(nA.pro!=null||nB.pro!=null)h+=row("Protéines",esc(fmt(nA.pro,"g")),esc(fmt(nB.pro,"g")));
  const lbA=labelsMatches(pA),lbB=labelsMatches(pB);
  h+='<p class="cmpsec">Allergènes, labels, origine et entreprise</p>'
    +row("Allergènes (OFF)",esc(alA.length?alA.join(", "):"Aucun déclaré"),esc(alB.length?alB.join(", "):"Aucun déclaré"))
    +row("Green-Score",badgeEco(pA),badgeEco(pB))
    +row("Bio",esc(bio(tgA)),esc(bio(tgB)))
    +row("Huile de palme",esc(palme(pA,tgA)),esc(palme(pB,tgB)))
    +row("Labels relevés",esc(lbA.length?lbA.join(", "):"Aucun"),esc(lbB.length?lbB.join(", "):"Aucun"))
    +row("Origine déclarée",esc(origineCourte(pA)),esc(origineCourte(pB)))
    +row("Groupe propriétaire",esc(grpTxt(pA)),esc(grpTxt(pB)))
    +'<p class="muted" style="margin-top:12px">Aucun score global n\'est calculé : ces deux colonnes juxtaposent les données connues pour que chacun arbitre selon ses propres critères. Touche le nom d\'un produit en haut pour ouvrir sa fiche complète.</p>';
  if(PRODUIT&&PRODUIT.code)h+='<div class="brow"><button type="button" class="b2" id="cmpback" data-code="'+esc(PRODUIT.code)+'">Revenir à la fiche précédente</button></div>';
  h+="</section>"+blocLimites();
  poser(h);
}
async function comparerProduits(codeA,codeB){
  const cA=String(codeA||"").replace(/\D/g,""),cB=String(codeB||"").replace(/\D/g,"");
  if(!cA||!cB||cA===cB)return say("Choisis deux produits différents pour lancer la comparaison.",true);
  const id=++reqId;
  say("Chargement des deux fiches à comparer…");
  try{
    const [pA,pB]=await Promise.all([fetchProduit(cA),fetchProduit(cB)]);
    if(id!==reqId)return;
    if(!pA||!pB)return say("L'un des deux produits est introuvable dans Open Food Facts.",true);
    clearSay();
    rendreComparaison(pA,pB);
  }catch(e){
    if(id!==reqId)return;
    say("Impossible de charger les deux produits depuis Open Food Facts.",true);
  }
}

document.addEventListener("click",e=>{
  const sm=e.target.closest&&e.target.closest("#res [data-setmode]");
  if(sm){
    choisirMode(sm.dataset.setmode,sm);
    return;
  }
  if(e.target.closest&&e.target.closest("#quickscan")){
    stopScan();
    const sc=$("scan");
    if(sc&&sc.scrollIntoView)sc.scrollIntoView({behavior:"smooth",block:"center"});
    else window.scrollTo({top:0,behavior:"smooth"});
    startScan();
    return;
  }
  if(e.target.closest&&e.target.closest("#histclr")){
    try{localStorage.removeItem("ethiket-historique");localStorage.removeItem("ethiket-prod-cache")}catch(err){}
    majHistorique();
    return;
  }
  if(e.target.closest&&e.target.closest("#retrycode")){
    if(LAST_CODE)lookup(LAST_CODE);
    return;
  }
  if(e.target.closest&&e.target.closest("#retrysearch")){
    if($("qprod"))searchProduit($("qprod").value);
    return;
  }
  const close=e.target.closest&&e.target.closest(".adclose");
  if(close){
    const det=close.closest(".addet");
    if(det){
      if(det.id==="addet")document.querySelectorAll('.adx[data-ad],.adx[data-mk]').forEach(x=>x.setAttribute("aria-expanded","false"));
      else{
        const sel=det.id==="txdet"?'.adx[data-tx]':'.adx[data-mk]';
        document.querySelectorAll(sel).forEach(x=>x.setAttribute("aria-expanded","false"));
      }
      det.innerHTML="";
    }
    return;
  }
  const back=e.target.closest&&e.target.closest("#cmpback");
  if(back){
    const c=String(back.dataset.code||"").replace(/\D/g,"");
    if(c.length>=8)lookup(c);
    return;
  }
  const cmp=e.target.closest&&e.target.closest(".altcmp[data-code]");
  if(cmp){
    const c=String(cmp.dataset.code||"").replace(/\D/g,"");
    if(c.length>=8&&PRODUIT&&PRODUIT.code)comparerProduits(PRODUIT.code,c);
    return;
  }
  const pan=e.target.closest&&e.target.closest(".pani[data-code]");
  if(pan){
    const c=String(pan.dataset.code||"").replace(/\D/g,"");
    if(c.length>=8){stopScan();lookup(c)}
    return;
  }
  const alt=e.target.closest&&e.target.closest(".altbtn[data-code]");
  if(alt){
    const c=String(alt.dataset.code||"").replace(/\D/g,"");
    if(c.length>=8){stopScan();lookup(c)}
    return;
  }
  const exq=e.target.closest&&e.target.closest(".exb[data-q]");
  if(exq){
    $("qprod").value=exq.dataset.q||"";
    searchProduit($("qprod").value);
    return;
  }
  const ex=e.target.closest&&e.target.closest(".exb[data-ex]");
  if(ex){
    $("ing").value=ex.dataset.ex||"";
    clearSay();
    rendreTexte($("ing").value);
    return;
  }
  const bm=e.target.closest&&e.target.closest(".adx[data-mk]");
  if(bm){
    const z=bm.closest("#bloc-nut")?document.getElementById("addet"):document.getElementById("mkdet");
    if(!z)return;
    const ouvert=bm.getAttribute("aria-expanded")==="true";
    const grpSel=z.id==="addet"?'.adx[data-ad],.adx[data-mk]':'.adx[data-mk]';
    document.querySelectorAll(grpSel).forEach(x=>x.setAttribute("aria-expanded","false"));
    if(ouvert){z.innerHTML="";return}
    bm.setAttribute("aria-expanded","true");
    z.innerHTML=panneauItem(TRANS_ITEMS[Number(bm.dataset.mk)]);
    z.querySelectorAll("details.plus.completopen").forEach(d=>{d.open=(document.body.dataset.mode==="complet")});
    z.scrollIntoView({block:"nearest",behavior:"smooth"});
    return;
  }
  const bt=e.target.closest&&e.target.closest(".adx[data-tx]");
  if(bt){
    const z=document.getElementById("txdet");if(!z)return;
    const ouvert=bt.getAttribute("aria-expanded")==="true";
    document.querySelectorAll('.adx[data-tx]').forEach(x=>x.setAttribute("aria-expanded","false"));
    if(ouvert){z.innerHTML="";return}
    bt.setAttribute("aria-expanded","true");
    z.innerHTML=panneauItem(TXT_ITEMS[Number(bt.dataset.tx)]);
    z.querySelectorAll("details.plus.completopen").forEach(d=>{d.open=(document.body.dataset.mode==="complet")});
    z.scrollIntoView({block:"nearest",behavior:"smooth"});
    return;
  }
  const b=e.target.closest&&e.target.closest(".adx[data-ad]");
  if(!b)return;
  const z=document.getElementById("addet");
  if(!z)return;
  const ouvert=b.getAttribute("aria-expanded")==="true";
  document.querySelectorAll('.adx[data-ad],.adx[data-mk]').forEach(x=>x.setAttribute("aria-expanded","false"));
  if(ouvert){z.innerHTML="";return}
  b.setAttribute("aria-expanded","true");
  z.innerHTML=panneauAdditif(b.dataset.ad);
  z.querySelectorAll("details.plus.completopen").forEach(d=>{d.open=(document.body.dataset.mode==="complet")});
  z.scrollIntoView({block:"nearest",behavior:"smooth"});
});

$("scan").addEventListener("click",startScan);
$("tcode").addEventListener("click",()=>{stopScan();ouvrirPanneau("code")});
if($("tsearch"))$("tsearch").addEventListener("click",()=>{stopScan();ouvrirPanneau("search")});
$("ting").addEventListener("click",()=>{stopScan();ouvrirPanneau("ing")});
if($("gophoto")&&$("imgcode")){
  $("gophoto").addEventListener("click",()=>$("imgcode").click());
  $("imgcode").addEventListener("change",e=>{
    const f=e.target.files&&e.target.files[0];
    if(f)scanPhoto(f);
    e.target.value="";
  });
}
$("gocode").addEventListener("click",()=>{
  const v=$("code").value.replace(/\D/g,"");
  if(!v)return say("Tape d'abord les chiffres du code-barres dans la case.",true);
  if(v.length<8)return say("Un code-barres compte au moins 8 chiffres.",true);
  lookup(v);
});
if($("gosearch"))$("gosearch").addEventListener("click",()=>searchProduit($("qprod").value));
if($("qprod"))$("qprod").addEventListener("keydown",e=>{if(e.key==="Enter")$("gosearch").click()});
$("going").addEventListener("click",()=>{
  const v=$("ing").value.trim();
  if(!v)return say("Entre d'abord une liste d'ingrédients.",true);
  clearSay();rendreTexte(v);
});
$("code").addEventListener("keydown",e=>{if(e.key==="Enter")$("gocode").click()});
(function(){
  const c=document.getElementById("enqchk");
  if(!c)return;
  c.checked=enqActif();
  enqBasculer(c.checked);
  c.addEventListener("change",()=>enqBasculer(c.checked));
})();

(function(){
  const rg=document.getElementById("repgroupes");
  if(rg&&typeof MARQUES!=="undefined"){
    rg.innerHTML=MARQUES.map(e=>'<span>'+esc(e.g)+" ("+esc(e.v)+")</span>").join("");
  }
})();

document.querySelectorAll('input[name="mode"]').forEach(r=>
  r.addEventListener("change",()=>choisirMode(r.value)));
appliquerMode();majPanier();majHistorique();
window.addEventListener("pagehide",stopScan);
document.addEventListener("visibilitychange",()=>{if(document.hidden)stopScan()});
if("serviceWorker"in navigator){navigator.serviceWorker.register("./sw.js").catch(()=>{})}
(function(){
  const a=new URLSearchParams(location.search).get("action");
  if(a==="ing"){ouvrirPanneau("ing")}
  else if(a==="scan"){startScan()}
})();
