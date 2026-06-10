/**
 * sw.js — Service Worker "Sillans, l'équilibre d'un sanctuaire"
 *
 * Stratégies :
 *  • App shell (HTML/CSS/JS/SVG) → Cache First  (offline garanti)
 *  • Données JSON                → Stale-While-Revalidate (fraîcheur si réseau)
 *  • Images                      → Cache First  (SVG statiques)
 *  • GSAP CDN                    → Network First, fallback cache (cross-origin)
 */

'use strict';

const CACHE_VERSION = 'sillans-v57';

/* ── Ressources pré-cachées à l'installation ── */
const APP_SHELL = [
  './',
  './index.html',
  './css/style.css',
  './css/mascotte.css',
  './js/app.js',
  './js/mascotte.js',
  './js/icons.js',
  './js/vendor/jsQR.js',
  './js/i18n.js',
  './data/steps.json',
  './data/steps.en.json',
  './data/steps.es.json',
  /* Carte SVG */
  './assets/img/carte/Carte-02.svg',
  './assets/img/carte/Carte-point-d-interet-02.svg',
  /* Vidéo étape 5 (15 Mo — précachée pour mode avion) */
  './assets/videos/video-etape-5.mp4',
  /* Étape Panorama */
  './assets/img/panorama/panorama-fleurs.svg',
  /* Tuff chimiste (étape labo) */
  './assets/img/mascotte-blouse/mascotte.svg',
  './assets/img/mascotte-blouse/barbe.svg',
  './assets/img/mascotte-blouse/lunette.svg',
  './assets/img/mascotte-blouse/fiole.svg',
  './assets/img/mascotte-blouse/manche%20gauche.svg',
  './assets/img/mascotte-blouse/manche%20droite.svg',
  './assets/img/mascotte-blouse-feu/tout.svg',
  './assets/img/panorama/Image-fleur-etape-3.webp',
  './assets/img/panorama/Image-fleur-etape-3-nb.webp',
  /* Faune étape 5 */
  './assets/img/Faune/Oreillard-gris-chauve-souris.webp',
  './assets/img/Faune/Grenouille.webp',
  './assets/img/Faune/Papillon.webp',
  /* Couches mascotte */
  './assets/img/mascotte/Mascotte-entier.svg',
  './assets/img/mascotte/Corps.svg',
  './assets/img/mascotte/Bras-droit.svg',
  './assets/img/mascotte/Bras-gauche.svg',
  './assets/img/mascotte/Pied-gauche.svg',
  './assets/img/mascotte/Pied-droit.svg',
  './assets/img/mascotte/Yeux.svg',
  './assets/img/mascotte/Lunettes.svg',
  './assets/img/mascotte/Bouche.svg',
  './assets/img/mascotte/Barbe.svg',
  './assets/img/mascotte/Ride-front.svg',
  './assets/img/mascotte/Ride-oeuil-gauche.svg',
  './assets/img/mascotte/Ride-oeuil-droite.svg',
  './assets/img/mascotte/Cheveux-partie-gauche.svg',
  './assets/img/mascotte/Cheveux-partie-droite.svg',
  './assets/img/mascotte/Cheveux-partie-gauche-2.svg',
  './assets/img/mascotte/Cheveux-partie-droite-2.svg'
];

/* ── Installation : pré-cache de l'app shell ── */
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(function (cache) {
        return cache.addAll(APP_SHELL);
      })
      .then(function () {
        /* Activer immédiatement sans attendre que les anciens clients se ferment */
        return self.skipWaiting();
      })
  );
});

/* ── Activation : nettoyer les anciens caches ── */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) { return key !== CACHE_VERSION; })
            .map(function (key) { return caches.delete(key); })
        );
      })
      .then(function () {
        /* Prendre en charge tous les clients existants immédiatement */
        return self.clients.claim();
      })
  );
});

/* ── Fetch : stratégie selon le type de ressource ── */
self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);

  /* Ignorer les requêtes non-GET et les extensions navigateur */
  if (event.request.method !== 'GET') return;
  if (!url.protocol.startsWith('http')) return;

  /* ── GSAP CDN (cross-origin) → Network First, fallback cache ── */
  if (url.hostname === 'cdnjs.cloudflare.com') {
    event.respondWith(networkFirstThenCache(event.request));
    return;
  }

  /* ── Vidéo (.mp4) → Cache First + gestion des requêtes Range ──
     Les navigateurs mobiles envoient des Range requests pour streamer la vidéo.
     On sert depuis le cache (blob entier) en slicant manuellement si besoin. */
  if (url.pathname.endsWith('.mp4')) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(function (cache) {
        return cache.match(url.pathname).then(function (cached) {
          var rangeHeader = event.request.headers.get('range');

          if (cached) {
            if (!rangeHeader) return cached;
            return cached.blob().then(function (blob) {
              var m = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
              if (!m) return new Response(blob, {
                status: 200, headers: { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' }
              });
              var start = parseInt(m[1], 10);
              var end   = m[2] ? parseInt(m[2], 10) : blob.size - 1;
              return new Response(blob.slice(start, end + 1), {
                status: 206,
                statusText: 'Partial Content',
                headers: {
                  'Content-Type': 'video/mp4',
                  'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
                  'Content-Length': String(end - start + 1),
                  'Accept-Ranges': 'bytes'
                }
              });
            });
          }

          /* Pas encore en cache : fetch complet (sans Range) pour stocker l'entier */
          return fetch(new Request(url.href)).then(function (response) {
            if (response && response.ok) {
              cache.put(url.pathname, response.clone());
            }
            return response;
          }).catch(function () {
            return new Response('', { status: 503, statusText: 'Offline' });
          });
        });
      })
    );
    return;
  }

  /* ── JSON data → Stale-While-Revalidate ── */
  if (url.pathname.endsWith('.json')) {
    event.respondWith(staleWhileRevalidate(event.request));
    return;
  }

  /* ── Tout le reste (app shell + assets) → Cache First ── */
  event.respondWith(cacheFirstThenNetwork(event.request));
});

/* ──────────────────────────────────────────────
   STRATÉGIES
   ────────────────────────────────────────────── */

/**
 * Cache First : sert depuis le cache si disponible,
 * sinon réseau + mise en cache du résultat.
 */
function cacheFirstThenNetwork(request) {
  return caches.match(request).then(function (cached) {
    if (cached) return cached;
    return fetch(request).then(function (response) {
      if (response && response.ok) {
        var clone = response.clone();
        caches.open(CACHE_VERSION).then(function (cache) {
          cache.put(request, clone);
        });
      }
      return response;
    }).catch(function () {
      /* Fallback ultime pour les documents HTML */
      if (request.destination === 'document') {
        return caches.match('./index.html');
      }
    });
  });
}

/**
 * Stale-While-Revalidate : sert immédiatement depuis le cache
 * ET lance une mise à jour en arrière-plan.
 */
function staleWhileRevalidate(request) {
  return caches.open(CACHE_VERSION).then(function (cache) {
    return cache.match(request).then(function (cached) {
      var networkFetch = fetch(request).then(function (response) {
        if (response && response.ok) {
          cache.put(request, response.clone());
        }
        return response;
      }).catch(function () { return null; });

      /* Retourner le cache immédiatement si disponible, sinon attendre le réseau */
      return cached || networkFetch;
    });
  });
}

/**
 * Network First : réseau en priorité, fallback cache (pour CDN).
 */
function networkFirstThenCache(request) {
  return fetch(request).then(function (response) {
    if (response && response.ok) {
      var clone = response.clone();
      caches.open(CACHE_VERSION).then(function (cache) {
        cache.put(request, clone);
      });
    }
    return response;
  }).catch(function () {
    return caches.match(request);
  });
}
