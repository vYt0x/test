#!/usr/bin/env node
/**
 * generate-carte-large.js
 * Variante dézoommée de la carte pour visuels print / Illustrator / Figma.
 * NE TOUCHE PAS aux fichiers du site.
 *
 * Usage  : node generate-carte-large.js
 * Sortie : assets/img/carte/Carte-avec-points-large.svg
 */
'use strict';
const fs = require('fs');

const W = 1080, H = 1920;

// ── Coordonnées GPS réelles des 7 étapes [lon, lat] ──
const STEPS = [
  { id: 1, lon: 6.1799398, lat: 43.5666448, label: 'Bienvenue au départ' },
  { id: 2, lon: 6.1830686, lat: 43.5631731, label: 'Le Bastidon' },
  { id: 3, lon: 6.1844286, lat: 43.5626451, label: "Les canaux d'irrigation" },
  { id: 4, lon: 6.1847298, lat: 43.5629962, label: 'Le tuf' },
  { id: 5, lon: 6.1852728, lat: 43.5635238, label: 'Le panorama' },
  { id: 6, lon: 6.1828696, lat: 43.5663707, label: 'La passerelle' },
  { id: 7, lon: 6.1814971, lat: 43.5680747, label: 'Le belvédère' },
];

// ── Tracé du parcours (même que build_map.js) ──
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
  [6.1820817,43.5674179],[6.1816275,43.5677826],[6.1817147,43.5680826],
];

// ── Bbox élargie (0.65 de marge au lieu de 0.28 dans build_map.js) ──
const lons = TRAIL_COORDS.map(c => c[0]);
const lats = TRAIL_COORDS.map(c => c[1]);
const minLon = Math.min(...lons), maxLon = Math.max(...lons);
const minLat = Math.min(...lats), maxLat = Math.max(...lats);

const MARGIN = 0.65;
const mLon = (maxLon - minLon) * MARGIN;
const mLat = (maxLat - minLat) * MARGIN;

const LON0 = minLon - mLon;
const LON1 = maxLon + mLon;
const LAT0 = minLat - mLat;
const LAT1 = maxLat + mLat;

console.log(`Bbox élargie : LON ${LON0.toFixed(5)}–${LON1.toFixed(5)} / LAT ${LAT0.toFixed(5)}–${LAT1.toFixed(5)}`);

function toXY(lat, lon) {
  const x = (lon - LON0) / (LON1 - LON0) * W;
  const y = (LAT1 - lat) / (LAT1 - LAT0) * H;
  return [+x.toFixed(1), +y.toFixed(1)];
}

// ── Parse OSM XML ──
const xml = fs.readFileSync('assets/map/sillans_osm.xml', 'utf8');

const nodes = {};
let m;
const nr = /<node id="(\d+)"[^>]*lat="([^"]+)" lon="([^"]+)"/g;
while ((m = nr.exec(xml))) nodes[m[1]] = [parseFloat(m[2]), parseFloat(m[3])];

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
console.log(`✓ ${Object.keys(nodes).length} nœuds · ${ways.length} ways`);

function pathD(way) {
  const pts = way.refs.map(id => nodes[id]).filter(Boolean);
  if (pts.length < 2) return null;
  return 'M ' + pts.map(([la, lo]) => toXY(la, lo).join(' ')).join(' L ');
}

function toPolygon(way) {
  const pts = way.refs.map(id => nodes[id]).filter(Boolean);
  if (pts.length < 3) return null;
  return pts.map(([la, lo]) => toXY(la, lo).join(',')).join(' ');
}

const layers = {
  forest: [], meadow: [], farmland: [], residential: [],
  water_area: [], waterway: [], building: [],
  road_maj: [], road_min: [], road_svc: [], path: [], trail: [],
};

for (const way of ways) {
  const { tags: t } = way;
  const hw = t.highway, nat = t.natural, lu = t.landuse, ww = t.waterway, lei = t.leisure;

  if (nat === 'water' || lu === 'reservoir' || ww === 'riverbank') {
    const d = toPolygon(way); if (d) layers.water_area.push(`<polygon points="${d}"/>`);
  } else if (nat === 'wood' || lu === 'forest') {
    const d = toPolygon(way); if (d) layers.forest.push(`<polygon points="${d}"/>`);
  } else if (lu === 'grass' || lu === 'meadow' || nat === 'grassland' || lei === 'park' || lei === 'garden' || nat === 'scrub') {
    const d = toPolygon(way); if (d) layers.meadow.push(`<polygon points="${d}"/>`);
  } else if (lu === 'farmland' || lu === 'orchard' || lu === 'vineyard' || lu === 'allotments') {
    const d = toPolygon(way); if (d) layers.farmland.push(`<polygon points="${d}"/>`);
  } else if (lu === 'residential' || lu === 'commercial' || lu === 'retail' || lu === 'farmyard') {
    const d = toPolygon(way); if (d) layers.residential.push(`<polygon points="${d}"/>`);
  } else if (t.building) {
    const d = toPolygon(way); if (d) layers.building.push(`<polygon points="${d}"/>`);
  } else if (ww === 'river' || ww === 'stream' || ww === 'canal') {
    const d = pathD(way);
    if (d) layers.waterway.push(`<path d="${d}" stroke-width="${ww === 'river' ? 14 : 6}"/>`);
  } else if (hw === 'motorway' || hw === 'trunk' || hw === 'primary' || hw === 'secondary') {
    const d = pathD(way); if (d) layers.road_maj.push(`<path d="${d}"/>`);
  } else if (hw === 'tertiary' || hw === 'residential' || hw === 'unclassified' || hw === 'living_street') {
    const d = pathD(way); if (d) layers.road_min.push(`<path d="${d}"/>`);
  } else if (hw === 'service' || hw === 'track') {
    const d = pathD(way); if (d) layers.road_svc.push(`<path d="${d}"/>`);
  } else if (hw === 'footway' || hw === 'pedestrian' || hw === 'cycleway' || hw === 'bridleway') {
    const d = pathD(way); if (d) layers.path.push(`<path d="${d}"/>`);
  } else if (hw === 'path' || hw === 'steps') {
    const d = pathD(way); if (d) layers.trail.push(`<path d="${d}"/>`);
  }
}

// ── Tracé du parcours ──
const trailD = 'M ' + TRAIL_COORDS.map(([lo, la]) => toXY(la, lo).join(' ')).join(' L ');

// ── Marqueurs des étapes (re-projetés avec la nouvelle bbox) ──
const R = 56, Rhalo = 76, PW = 340, PH = 66, PRX = 33;

function renderPoint({ id, lon, lat, label }) {
  const [x, y] = toXY(lat, lon);
  const pillY = R + 15;
  const textY = pillY + PH / 2 + 13;
  return `
  <g transform="translate(${x},${y})">
    <circle r="${Rhalo}" fill="rgba(193,215,46,0.20)"/>
    <circle r="${R + 4}" fill="rgba(0,0,0,0.22)" transform="translate(0,${Math.round(R * 0.15)})"/>
    <circle r="${R}" fill="#C1D72E" stroke="#1E3C20" stroke-width="6"/>
    <text x="0" y="0" text-anchor="middle" dominant-baseline="central"
          font-family="'Londrina Solid',Impact,sans-serif" font-weight="900" font-size="60" fill="#1E3C20">${id}</text>
    <rect x="${-PW/2}" y="${pillY}" width="${PW}" height="${PH}" rx="${PRX}"
          fill="rgba(30,60,32,0.96)" stroke="#C1D72E" stroke-width="3"/>
    <text y="${textY}" text-anchor="middle"
          font-family="'Londrina Solid',Impact,sans-serif" font-weight="400" font-size="34" fill="#f9eee9">${label}</text>
  </g>`;
}

// ── Génération SVG ──
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">

<defs>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Londrina+Solid:wght@400;900&amp;display=swap');
    .bg       { fill: #1a3c20; }
    .l-forest { fill: #24502a; }
    .l-meadow { fill: #2e6632; }
    .l-farm   { fill: #2a5e30; opacity:.75; }
    .l-resid  { fill: #1f4024; }
    .l-water  { fill: #3a8ab0; opacity:.9; }
    .l-wway   { fill:none; stroke:#4a9ac0; stroke-linecap:round; stroke-linejoin:round; }
    .l-build  { fill:#3a2e1c; stroke:#2a2010; stroke-width:1.5; }
    .l-rmaj   { fill:none; stroke:#7a6540; stroke-width:20; stroke-linecap:round; stroke-linejoin:round; }
    .l-rmin   { fill:none; stroke:#7a6540; stroke-width:11; stroke-linecap:round; stroke-linejoin:round; }
    .l-rsvc   { fill:none; stroke:#7a6540; stroke-width:5;  stroke-linecap:round; stroke-linejoin:round; }
    .l-path   { fill:none; stroke:rgba(193,215,46,.5); stroke-width:6;  stroke-linecap:round; stroke-dasharray:14,10; }
    .l-trail  { fill:none; stroke:rgba(168,190,40,.4); stroke-width:4;  stroke-linecap:round; stroke-dasharray:8,12; }
  </style>
</defs>

<rect class="bg" width="${W}" height="${H}"/>

<g class="l-forest">${layers.forest.join('')}</g>
<g class="l-meadow">${layers.meadow.join('')}</g>
<g class="l-farm">${layers.farmland.join('')}</g>
<g class="l-resid">${layers.residential.join('')}</g>
<g class="l-water">${layers.water_area.join('')}</g>
<g class="l-wway">${layers.waterway.join('')}</g>
<g class="l-build">${layers.building.join('')}</g>
<g class="l-rmaj">${layers.road_maj.join('')}</g>
<g class="l-rmin">${layers.road_min.join('')}</g>
<g class="l-rsvc">${layers.road_svc.join('')}</g>
<g class="l-path">${layers.path.join('')}</g>
<g class="l-trail">${layers.trail.join('')}</g>

<!-- ══ PARCOURS OFFICIEL ══ -->
<path d="${trailD}" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${trailD}" fill="none" stroke="#C1D72E" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${trailD}" fill="none" stroke="rgba(30,60,32,0.55)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2,34"/>

<!-- ══ ÉTAPES ══ -->
<g id="etapes">
${STEPS.map(renderPoint).join('')}
</g>

</svg>`;

const outPath = 'assets/img/carte/Carte-avec-points-large.svg';
fs.writeFileSync(outPath, svg, 'utf8');
const sizeKb = (Buffer.byteLength(svg) / 1024).toFixed(0);
console.log(`✓ ${outPath} (${sizeKb} KB)`);
console.log('  Marge bbox : 65 % (vs 28 % pour la carte du site)');
console.log('  → Pour plus/moins de zoom : modifie MARGIN en haut du script.');
