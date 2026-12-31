const CACHE = 'quran-pages-v2';

self.addEventListener('install', function(e){ self.skipWaiting(); });

self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    const keys = await caches.keys();
    await Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function(e){
  const u = new URL(e.request.url);
  if (u.pathname.endsWith('.webp')){
    e.respondWith(caches.open(CACHE).then(function(c){
      return c.match(e.request).then(function(r){
        if (r) return r;
        return fetch(e.request).then(function(res){
          if (res && res.ok) c.put(e.request, res.clone());
          return res;
        });
      });
    }));
  } else if (e.request.mode === 'navigate'){
    e.respondWith(fetch(e.request).then(function(res){
      const copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put('index.html', copy); });
      return res;
    }).catch(function(){ return caches.match('index.html'); }));
  }
});
