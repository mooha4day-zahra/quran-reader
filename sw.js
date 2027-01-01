importScripts('./cache-name.js');

const CACHE = self.QURAN_CACHE;
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './cache-name.js'];
const PAGE_CACHE_RE = /^quran-pages-v/;

/* Old page caches are migrated into the current one, never thrown away:
   a reader who already downloaded the 604 pages keeps them across updates. */
async function migrateOldCaches(){
  const keys = await caches.keys();
  const cur = await caches.open(CACHE);
  for (const k of keys){
    if (k === CACHE || !PAGE_CACHE_RE.test(k)) continue;
    let old;
    try { old = await caches.open(k); } catch (e) { continue; }
    const reqs = await old.keys();
    for (const r of reqs){
      const hit = await old.match(r);
      if (!hit) continue;
      if (await cur.match(r)) continue;
      try { await cur.put(r, hit); } catch (e) {}
    }
    await caches.delete(k);
  }
}

self.addEventListener('install', function(e){
  e.waitUntil((async function(){
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(function(u){
      return c.add(new Request(u, {cache:'reload'})).catch(function(){});
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    await migrateOldCaches();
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
  } else if (u.pathname.indexOf('/fonts/') >= 0 || u.pathname.indexOf('/text/') >= 0){
    /* page fonts and the text layout data: cache first, fill on demand */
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
