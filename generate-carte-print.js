#!/usr/bin/env node
/**
 * generate-carte-print.js
 * Génère Carte-avec-points.svg pour usage print / Illustrator / Figma
 *
 * Usage : node generate-carte-print.js
 * Sortie : assets/img/carte/Carte-avec-points.svg
 */
'use strict';
const fs = require('fs');

// ── Étapes : positions SVG (viewBox 1080×1920) + labels print ──
const STEPS = [
  { id: 1, x: 198, y: 658,  label: 'Bienvenue au départ' },
  { id: 2, x: 534, y: 1415, label: 'Le Bastidon' },
  { id: 3, x: 680, y: 1530, label: "Les canaux d'irrigation" },
  { id: 4, x: 713, y: 1453, label: 'Le tuf' },
  { id: 5, x: 771, y: 1339, label: 'Le panorama' },
  { id: 6, x: 513, y: 717,  label: 'La passerelle' },
  { id: 7, x: 365, y: 346,  label: 'Le belvédère' },
];

// ── Style des marqueurs ──
const R      = 66;   // rayon du cercle
const Rhalo  = 90;   // halo doux autour
const PILL_W = 380;  // largeur pastille titre
const PILL_H = 72;
const PILL_RX = 36;

function renderPoint({ id, x, y, label }) {
  const pillY  = R + 18;
  const textY  = pillY + PILL_H / 2 + 15;
  const shadowOff = Math.round(R * 0.15);

  return `
  <!-- ── Étape ${id} ── -->
  <g transform="translate(${x},${y})">
    <circle r="${Rhalo}" fill="rgba(193,215,46,0.20)"/>
    <circle r="${R + 5}" fill="rgba(0,0,0,0.22)" transform="translate(0,${shadowOff})"/>
    <circle r="${R}" fill="#C1D72E" stroke="#1E3C20" stroke-width="7"/>
    <text x="0" y="0"
          text-anchor="middle" dominant-baseline="central"
          font-family="'Londrina Solid', Impact, sans-serif"
          font-weight="900" font-size="68" fill="#1E3C20">${id}</text>
    <rect x="${-PILL_W / 2}" y="${pillY}"
          width="${PILL_W}" height="${PILL_H}" rx="${PILL_RX}"
          fill="rgba(30,60,32,0.96)" stroke="#C1D72E" stroke-width="3.5"/>
    <text y="${textY}" text-anchor="middle"
          font-family="'Londrina Solid', Impact, sans-serif"
          font-weight="400" font-size="38" fill="#f9eee9">${label}</text>
  </g>`;
}

// ── Lecture de Carte-OSM.svg (fond + tracé) ──
const bg = fs.readFileSync('assets/img/carte/Carte-OSM.svg', 'utf8');

// Injection d'une référence Google Fonts dans le <defs> existant ou avant le premier <g>
const fontStyle = `
  <defs>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Londrina+Solid:wght@400;900&amp;display=swap');
    </style>
  </defs>`;

// On retire le </svg> final pour injecter nos éléments
const svgBody = bg.replace(/<\/svg>\s*$/, '');

// On insère le style de police juste après l'ouverture <svg ...>
const svgWithFont = svgBody.replace(/(<svg[^>]*>)/, `$1${fontStyle}`);

// ── Assemblage ──
const pointsSVG = STEPS.map(renderPoint).join('');

const output = svgWithFont + `

<!-- ══════════════════════════════════════
     MARQUEURS DES ÉTAPES — print export
     ══════════════════════════════════════ -->
<g id="etapes-print">${pointsSVG}
</g>

</svg>`;

const outPath = 'assets/img/carte/Carte-avec-points.svg';
fs.writeFileSync(outPath, output, 'utf8');

const sizeKb = (Buffer.byteLength(output) / 1024).toFixed(0);
console.log(`✓ ${outPath} généré (${sizeKb} KB)`);
console.log('  → Ouvre dans Illustrator, Figma ou un navigateur.');
console.log('  → Pour Illustrator : Text > Convert to outlines après import pour fixer la police.');
