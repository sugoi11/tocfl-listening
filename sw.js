// TOCFL Listening service worker: app shell offline + saved audio with range support
const SHELL='tocfl-shell-v1', AUDIO='tocfl-audio-v1';
const FILES=['./','index.html','data.json','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>![SHELL,AUDIO].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function ranged(req,res){
  const range=req.headers.get('range');if(!range)return res;
  const buf=await res.arrayBuffer(),n=buf.byteLength;
  const m=/bytes=(\d*)-(\d*)/.exec(range)||[];let s=m[1]?+m[1]:0,e=m[2]?+m[2]:n-1;
  if(!m[1]&&m[2]){s=n-+m[2];e=n-1}e=Math.min(e,n-1);
  return new Response(buf.slice(s,e+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${s}-${e}/${n}`,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.endsWith('.mp3')){
    e.respondWith(caches.open(AUDIO).then(c=>c.match(u.pathname,{ignoreSearch:true})).then(hit=>hit?ranged(e.request,hit):fetch(e.request)));
    return;
  }
  // network first for page and data, fall back to cache when offline
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(SHELL).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
