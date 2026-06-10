#!/usr/bin/env node
/**
 * Convertit les données OSM XML de Sillans-la-Cascade
 * en un SVG stylisé avec la charte "Tuff"
 */
const fs = require('fs');

const xml = fs.readFileSync('assets/map/sillans_osm.xml', 'utf8');

// ── Viewport SVG ─────────────────────────────────────────────
const W = 1080, H = 1920;

// ── Tracé exact du parcours (GeoJSON fourni par le porteur de projet) ───
// Coordonnées en [lon, lat] (format GeoJSON standard)
const TRAIL_COORDS = [
  [6.1799045,43.5666726],[6.1799595,43.5651335],[6.1822905,43.5647043],
  [6.1825117,43.5645369],[6.1827296,43.5645273],[6.1828122,43.564477],
  [6.1828089,43.5643885],[6.1826108,43.5643718],[6.1818513,43.5642928],
  [6.1817358,43.5642163],[6.1817391,43.5641014],[6.1821716,43.5637736],
  [6.182299,43.5635251],[6.1825863,43.5633935],[6.1830849,43.5631614],
  [6.1834745,43.5629939],[6.1836825,43.5628025],[6.1836429,43.5627834],
  [6.1835967,43.5627499],[6.1837057,43.5625068],[6.1837981,43.5624422],
  [6.1841911,43.5624733],[6.1842868,43.5626216],[6.184442,43.5626408],
  [6.184333,43.5626838],[6.1844156,43.5627437],[6.184617,43.5627556],
  [6.1845345,43.5628848],[6.1849604,43.563081],[6.1852741,43.5635237],
  [6.1854738,43.5634972],[6.1856125,43.5635738],[6.1857941,43.5636193],
  [6.1860153,43.563837],[6.1861474,43.5638753],[6.1862399,43.5638681],
  [6.1863455,43.5640691],[6.1863125,43.5641887],[6.1860847,43.5642007],
  [6.1859691,43.5641648],[6.1859757,43.5642724],[6.1861727,43.5644567],
  [6.1862321,43.5646026],[6.1861991,43.5646361],[6.1858656,43.5645691],
  [6.1858073,43.5646225],[6.1859097,43.5650148],[6.1858073,43.5650555],
  [6.185662,43.5650459],[6.1851469,43.5648761],[6.1847661,43.5648253],
  [6.1846439,43.564775],[6.1844029,43.5648301],[6.1842464,43.5650709],
  [6.1836829,43.5653197],[6.1832867,43.5655966],[6.183035,43.5660593],
  [6.1820817,43.5674179],[6.1816275,43.5677826],[6.1817147,43.5680826]
];

// ── Bbox calculée automatiquement depuis le tracé + marges ──
const lons = TRAIL_COORDS.map(c => c[0]);
const lats = TRAIL_COORDS.map(c => c[1]);
const trailMinLon = Math.min(...lons), trailMaxLon = Math.max(...lons);
const trailMinLat = Math.min(...lats), trailMaxLat = Math.max(...lats);

// Marge de 20% de chaque côté
const marginLon = (trailMaxLon - trailMinLon) * 0.28;
const marginLat = (trailMaxLat - trailMinLat) * 0.28;

const LON0 = trailMinLon - marginLon;
const LON1 = trailMaxLon + marginLon;
const LAT0 = trailMinLat - marginLat;
const LAT1 = trailMaxLat + marginLat;

console.log(`Bbox: LON ${LON0.toFixed(5)}–${LON1.toFixed(5)} / LAT ${LAT0.toFixed(5)}–${LAT1.toFixed(5)}`);

function toXY(lat, lon) {
  const x = ((lon - LON0) / (LON1 - LON0) * W);
  const y = ((LAT1 - lat) / (LAT1 - LAT0) * H);
  return [x.toFixed(1), y.toFixed(1)];
}

// TRAIL_WAYPOINTS pour compatibilité avec le reste du script
const TRAIL_WAYPOINTS = TRAIL_COORDS.map(([lon, lat]) => [lat, lon]);

// ── Parse nodes ──────────────────────────────────────────────
const nodes = {};
let m;
const nr = /<node id="(\d+)"[^>]*lat="([^"]+)" lon="([^"]+)"/g;
while ((m = nr.exec(xml))) {
  nodes[m[1]] = [parseFloat(m[2]), parseFloat(m[3])];
}
console.log(`✓ ${Object.keys(nodes).length} nœuds parsés`);

// ── Parse ways ───────────────────────────────────────────────
const ways = [];
const wr = /<way [^>]*>([\s\S]*?)<\/way>/g;
while ((m = wr.exec(xml))) {
  const body = m[1];
  const tags = {};
  const tr = /<tag k="([^"]+)" v="([^"]+)"/g;
  let t;
  while ((t = tr.exec(body))) tags[t[1]] = t[2];
  const refs = [];
  const rr = /<nd ref="(\d+)"/g;
  let r;
  while ((r = rr.exec(body))) refs.push(r[1]);
  if (refs.length >= 2) ways.push({ tags, refs });
}
console.log(`✓ ${ways.length} ways parsés`);

// ── Helpers ──────────────────────────────────────────────────
function wayPoints(way) {
  return way.refs.map(id => nodes[id]).filter(Boolean);
}

function toPolyline(way) {
  const pts = wayPoints(way);
  if (pts.length < 2) return null;
  return pts.map(([la, lo]) => toXY(la, lo).join(',')).join(' ');
}

function toPolygon(way) {
  const pts = wayPoints(way);
  if (pts.length < 3) return null;
  return pts.map(([la, lo]) => toXY(la, lo).join(',')).join(' ');
}

function pathD(way) {
  const pts = wayPoints(way);
  if (pts.length < 2) return null;
  return 'M ' + pts.map(([la, lo]) => toXY(la, lo).join(' ')).join(' L ');
}

// ── Couches ──────────────────────────────────────────────────
const layers = {
  forest:      { items: [], tag: 'g', cls: 'l-forest' },
  meadow:      { items: [], tag: 'g', cls: 'l-meadow' },
  farmland:    { items: [], tag: 'g', cls: 'l-farm' },
  residential: { items: [], tag: 'g', cls: 'l-resid' },
  water_area:  { items: [], tag: 'g', cls: 'l-water-a' },
  waterway:    { items: [], tag: 'g', cls: 'l-waterway' },
  building:    { items: [], tag: 'g', cls: 'l-build' },
  road_maj:    { items: [], tag: 'g', cls: 'l-road-maj' },
  road_min:    { items: [], tag: 'g', cls: 'l-road-min' },
  road_svc:    { items: [], tag: 'g', cls: 'l-road-svc' },
  path:        { items: [], tag: 'g', cls: 'l-path' },
  trail:       { items: [], tag: 'g', cls: 'l-trail' },
};

for (const way of ways) {
  const { tags: t, refs } = way;
  const hw  = t.highway;
  const nat = t.natural;
  const lu  = t.landuse;
  const ww  = t.waterway;
  const bld = t.building;
  const lei = t.leisure;
  const surf = t.surface;

  // --- Surfaces / zones ---
  if (nat === 'water' || lu === 'reservoir' || ww === 'riverbank') {
    const d = toPolygon(way);
    if (d) layers.water_area.items.push(`<polygon points="${d}"/>`);
  }
  else if (nat === 'wood' || lu === 'forest') {
    const d = toPolygon(way);
    if (d) layers.forest.items.push(`<polygon points="${d}"/>`);
  }
  else if (lu === 'grass' || lu === 'meadow' || nat === 'grassland' || lei === 'park' || lei === 'garden' || nat === 'scrub') {
    const d = toPolygon(way);
    if (d) layers.meadow.items.push(`<polygon points="${d}"/>`);
  }
  else if (lu === 'farmland' || lu === 'orchard' || lu === 'vineyard' || lu === 'allotments') {
    const d = toPolygon(way);
    if (d) layers.farmland.items.push(`<polygon points="${d}"/>`);
  }
  else if (lu === 'residential' || lu === 'commercial' || lu === 'retail' || lu === 'farmyard') {
    const d = toPolygon(way);
    if (d) layers.residential.items.push(`<polygon points="${d}"/>`);
  }
  else if (bld) {
    const d = toPolygon(way);
    if (d) layers.building.items.push(`<polygon points="${d}"/>`);
  }
  // --- Voies d'eau ---
  else if (ww === 'river' || ww === 'stream' || ww === 'canal') {
    const d = pathD(way);
    const w = ww === 'river' ? 14 : 6;
    if (d) layers.waterway.items.push(`<path d="${d}" stroke-width="${w}"/>`);
  }
  // --- Routes ---
  else if (hw === 'motorway' || hw === 'trunk' || hw === 'primary' || hw === 'secondary') {
    const d = pathD(way);
    if (d) layers.road_maj.items.push(`<path d="${d}"/>`);
  }
  else if (hw === 'tertiary' || hw === 'residential' || hw === 'unclassified' || hw === 'living_street') {
    const d = pathD(way);
    if (d) layers.road_min.items.push(`<path d="${d}"/>`);
  }
  else if (hw === 'service' || hw === 'track') {
    const d = pathD(way);
    if (d) layers.road_svc.items.push(`<path d="${d}"/>`);
  }
  else if (hw === 'footway' || hw === 'pedestrian' || hw === 'cycleway' || hw === 'bridleway') {
    const d = pathD(way);
    if (d) layers.path.items.push(`<path d="${d}"/>`);
  }
  else if (hw === 'path' || hw === 'steps') {
    const d = pathD(way);
    if (d) layers.trail.items.push(`<path d="${d}"/>`);
  }
}

// Log stats
for (const [k, v] of Object.entries(layers)) {
  if (v.items.length > 0) console.log(`  ${k}: ${v.items.length} éléments`);
}

// ── Tracé du parcours ────────────────────────────────────────
const trailD = 'M ' + TRAIL_WAYPOINTS.map(([lat, lon]) => toXY(lat, lon).join(' ')).join(' L ');

// Halo blanc pour lisibilité sur fond sombre
const trailHalo = `<path d="${trailD}" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>`;
// Tracé principal vert vif C1D72E
const trailMain = `<path d="${trailD}" fill="none" stroke="#C1D72E" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>`;
// Tirets sombres par-dessus pour donner la texture
const trailDash = `<path d="${trailD}" fill="none" stroke="rgba(30,60,32,0.6)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2,38"/>`;

// ── Positions des 14 étapes (réparties automatiquement sur le tracé) ──
const N = TRAIL_WAYPOINTS.length - 1;
const stepPositions = [];
for (let i = 0; i < 14; i++) {
  const idx = Math.round(i * N / 13);
  const [lat, lon] = TRAIL_WAYPOINTS[idx];
  const [x, y] = toXY(lat, lon);
  stepPositions.push({ id: i + 1, x: parseFloat(x), y: parseFloat(y) });
}

// Point de départ P
const { x: sx, y: sy } = stepPositions[0];
const startMarker = `<circle cx="${sx}" cy="${sy}" r="30" fill="#C1D72E" stroke="white" stroke-width="6"/>
<text x="${sx}" y="${sy + 10}" text-anchor="middle" font-size="28" fill="#1E3C20" font-weight="900" font-family="sans-serif">P</text>`;

// Afficher les positions à copier dans app.js
console.log(`\n✓ Tracé : ${TRAIL_WAYPOINTS.length} points | 14 étapes calculées`);
console.log('\n// ── COPIER dans js/app.js → mapPositions ──');
console.log('const mapPositions = [');
stepPositions.forEach(p => {
  console.log(`  { id: ${String(p.id).padEnd(2)}, x: ${String(Math.round(p.x)).padEnd(4)}, y: ${String(Math.round(p.y)).padEnd(4)} },`);
});
console.log('];');

// ── Génération SVG ───────────────────────────────────────────
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     viewBox="0 0 ${W} ${H}"
     width="${W}" height="${H}">

<defs>
  <style>
    .bg         { fill: #1a3c20; }
    .l-forest   { fill: #24502a; }
    .l-meadow   { fill: #2e6632; }
    .l-farm     { fill: #2a5e30; opacity: 0.75; }
    .l-resid    { fill: #1f4024; }
    .l-water-a  { fill: #3a8ab0; opacity: 0.9; }
    .l-waterway { fill: none; stroke: #4a9ac0; stroke-linecap: round; stroke-linejoin: round; }
    .l-build    { fill: #3a2e1c; stroke: #2a2010; stroke-width: 1.5; }
    .l-road-maj { fill: none; stroke: #7a6540; stroke-width: 20; stroke-linecap: round; stroke-linejoin: round; }
    .l-road-min { fill: none; stroke: #7a6540; stroke-width: 11; stroke-linecap: round; stroke-linejoin: round; }
    .l-road-svc { fill: none; stroke: #7a6540; stroke-width: 5;  stroke-linecap: round; stroke-linejoin: round; }
    .l-path     { fill: none; stroke: rgba(193,215,46,0.5); stroke-width: 6; stroke-linecap: round; stroke-dasharray: 14,10; }
    .l-trail    { fill: none; stroke: rgba(168,190,40,0.4); stroke-width: 4; stroke-linecap: round; stroke-dasharray: 8,12; }
  </style>
</defs>

<!-- Fond -->
<rect class="bg" width="${W}" height="${H}"/>

<!-- Zones naturelles -->
<g class="l-forest">${layers.forest.items.join('')}</g>
<g class="l-meadow">${layers.meadow.items.join('')}</g>
<g class="l-farm">${layers.farmland.items.join('')}</g>
<g class="l-resid">${layers.residential.items.join('')}</g>

<!-- Eau -->
<g class="l-water-a">${layers.water_area.items.join('')}</g>
<g class="l-waterway">${layers.waterway.items.join('')}</g>

<!-- Bâtiments -->
<g class="l-build">${layers.building.items.join('')}</g>

<!-- Routes -->
<g class="l-road-maj">${layers.road_maj.items.join('')}</g>
<g class="l-road-min">${layers.road_min.items.join('')}</g>
<g class="l-road-svc">${layers.road_svc.items.join('')}</g>

<!-- Sentiers OSM (contexte) -->
<g class="l-path">${layers.path.items.join('')}</g>
<g class="l-trail">${layers.trail.items.join('')}</g>

<!-- ══ PARCOURS OFFICIEL ══ -->
${trailHalo}
${trailMain}
${trailDash}
${startMarker}

</svg>`;

const outPath = 'assets/img/carte/Carte-OSM.svg';
fs.writeFileSync(outPath, svg, 'utf8');
const size = (Buffer.byteLength(svg) / 1024).toFixed(0);
console.log(`\n✓ SVG généré → ${outPath} (${size} KB)`);
