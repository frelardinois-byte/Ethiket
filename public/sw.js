const CACHE="ethiket-v16";
const ASSETS=[
  "./",
  "./index.html",
  "./filieres.html",
  "./incertitudes.html",
  "./manifest.json",
  "./app.js",
  "./moteur.js",
  "./data.js",
  "./enjeux.js",
  "./groupes.js",
  "./labels.js",
  "./vendor/barcode-polyfill.js",
  "./vendor/zxing_reader.wasm",
  "./vendor/poppins-600.woff2",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install",e=>{
  e.waitUntil(
    caches.open(CACHE).then(c=>Promise.allSettled(ASSETS.map(u=>c.add(u))))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener("activate",e=>{
  e.waitUntil(
    caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  const statique=/\/(vendor|icons)\/|\.wasm$|\.woff2$|\.png$|\.svg$/.test(url.pathname);
  if(statique){
    e.respondWith(
      caches.match(req).then(hit=>hit||fetch(req).then(r=>{
        if(r&&r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp))}
        return r;
      }))
    );
    return;
  }
  e.respondWith(
    fetch(req).then(r=>{
      if(r&&r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp))}
      return r;
    }).catch(()=>caches.match(req).then(hit=>hit||(req.mode==="navigate"?caches.match("./index.html"):undefined)))
  );
});
