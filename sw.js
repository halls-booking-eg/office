/* مكتب الحفلات — service worker: يخلي البرنامج يفتح ويشتغل من غير نت */
const V="mh-v1";
const SHELL=["./","./index.html","./manifest.webmanifest","./icon.svg"];
const EXT=[
 "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js",
 "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js",
 "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js",
 "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap"
];
const HOSTS=["www.gstatic.com","fonts.googleapis.com","fonts.gstatic.com"];

self.addEventListener("install",e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(V);
    for(const u of SHELL.concat(EXT)){
      try{await c.add(new Request(u,{cache:"reload"}))}catch(err){}
    }
    self.skipWaiting();
  })());
});

self.addEventListener("activate",e=>{
  e.waitUntil((async()=>{
    const ks=await caches.keys();
    await Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  let u;try{u=new URL(req.url)}catch(err){return}

  /* الصفحة نفسها: نجيب الجديد لو فيه نت، وإلا نفتح المحفوظ */
  if(req.mode==="navigate"){
    e.respondWith((async()=>{
      try{
        const r=await fetch(req,{cache:"no-store"});
        const c=await caches.open(V);
        c.put("./index.html",r.clone()).catch(()=>{});
        return r;
      }catch(err){
        const c=await caches.open(V);
        const hit=(await c.match("./index.html"))||(await c.match("./"));
        return hit||new Response("مفيش إنترنت",{status:503,headers:{"content-type":"text/plain;charset=utf-8"}});
      }
    })());
    return;
  }

  /* ملفات الموقع */
  if(u.origin===location.origin){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      const hit=await c.match(req,{ignoreSearch:true});
      const net=fetch(req).then(r=>{if(r&&r.ok)c.put(req,r.clone()).catch(()=>{});return r}).catch(()=>null);
      return hit||(await net)||new Response("",{status:504});
    })());
    return;
  }

  /* مكتبة Firebase والخط: تتخزن أول مرة وتشتغل بعدها أوفلاين */
  if(HOSTS.indexOf(u.hostname)>=0){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      const hit=await c.match(req);
      if(hit)return hit;
      try{
        const r=await fetch(req);
        if(r&&(r.ok||r.type==="opaque"))c.put(req,r.clone()).catch(()=>{});
        return r;
      }catch(err){return new Response("",{status:504})}
    })());
  }
});
