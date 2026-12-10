/* Registro palestra: copia dei file sul telefono, così la pagina si apre anche senza internet.
   Quando aggiorni i file, cambia il numero di VERSIONE. */
var VERSIONE = 'registro-v1';
var FILE = ['./', './index.html', './logica.js', './app.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(VERSIONE).then(function (c) { return c.addAll(FILE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (nomi) {
    return Promise.all(nomi.filter(function (n) { return n !== VERSIONE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Risponde subito con la copia salvata e intanto scarica la versione nuova per la volta dopo */
self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  ev.respondWith(caches.open(VERSIONE).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (salvata) {
      var rete = fetch(req).then(function (risp) {
        if (risp && risp.ok) cache.put(req, risp.clone());
        return risp;
      }).catch(function () { return salvata; });
      return salvata || rete;
    });
  }));
});
