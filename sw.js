// Hält den Punktezähler offline verfügbar, zum Beispiel am Spieltisch ohne Empfang.
// Mit Netz kommt immer die aktuelle Fassung, ohne Netz (oder wenn es länger als 2,5 s dauert) die gespeicherte.
'use strict';

const SPEICHER = 'wizard-score-tracker';
const DATEIEN = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SPEICHER).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(antworte(e));
});

async function antworte(e) {
  const speicher = await caches.open(SPEICHER);
  const gespeichert = await speicher.match(e.request, { ignoreSearch: true });
  const netz = fetch(e.request).then(async (antwort) => {
    if (antwort.ok) await speicher.put(e.request, antwort.clone());
    return antwort;
  });
  if (!gespeichert) return netz;
  e.waitUntil(netz.catch(() => {}));
  const warten = new Promise((fertig) => { setTimeout(() => fertig(gespeichert), 2500); });
  return Promise.race([netz.catch(() => gespeichert), warten]);
}
