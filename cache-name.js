/* The one place the page cache name is defined.
   Loaded by index.html (as a normal script) and by sw.js (importScripts),
   so the offline download and the service worker always share one cache. */
self.QURAN_CACHE = 'quran-pages-v10';
