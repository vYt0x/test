/**
 * icons.js — Jeu d'icônes maison "Tuff"
 * Même DA que la nav : viewBox 0 0 24 24, fill currentColor, filter url(#roughen).
 * Couleur pilotée par `color` du contexte (currentColor). Quelques détails en crème.
 *
 *   Icons.svg('frog', { size: 22 })   → chaîne SVG
 *   Icons.forEmoji('🐸', { size: 22 }) → SVG si connu, sinon l'emoji d'origine
 */
(function (w) {
  'use strict';

  var CREAM = '#f9eee9';

  // Markup interne (dans <g fill="currentColor" filter="url(#roughen)">…</g>)
  var P = {
    // ── Chrome / statuts ──
    stone:   '<path d="M4 13C4 9 7.6 5.5 12 5.5S20 9 20 13s-3.6 6.5-8 6.5S4 17 4 13z"/>',
    bolt:    '<path d="M13 2L5 13h6l-2 9 10-10h-6z"/>',
    lock:    '<path d="M5.5 11h13v9.5h-13z"/><path d="M8 11V7.8a4 4 0 0 1 8 0V11h-2.2V7.8a1.8 1.8 0 0 0-3.6 0V11z"/><circle cx="12" cy="15.5" r="1.6" fill="' + CREAM + '"/>',
    unlock:  '<path d="M5.5 11h13v9.5h-13z"/><path d="M8 11V7.8a4 4 0 0 1 7.6-1.7l-2 1A1.8 1.8 0 0 0 10.2 7.8V11z"/><circle cx="12" cy="15.5" r="1.6" fill="' + CREAM + '"/>',
    check:   '<path d="M4.5 12.4l4.6 4.6L20 5.6 17.7 3.6 9.1 12.4 6.7 10z"/>',
    play:    '<path d="M7 4.5l12 7.5-12 7.5z"/>',
    star:    '<polygon points="12,2.5 14.4,8.8 21,9.1 15.8,13.2 17.6,19.7 12,16 6.4,19.7 8.2,13.2 3,9.1 9.6,8.8"/>',
    shield:  '<path d="M12 2l8.5 3.2v6.3c0 5.2-3.6 9-8.5 11.5C7.1 20.5 3.5 16.7 3.5 11.5V5.2z"/>',
    party:   '<path d="M3 21l5.5-14 8.5 8.5z"/><circle cx="17" cy="4.5" r="1.6"/><circle cx="20.5" cy="9" r="1.3"/><circle cx="13.5" cy="3" r="1.2"/><circle cx="21" cy="14" r="1.2"/>',
    medal:   '<path d="M8 2l2.2 6-3 1.2L5 3z"/><path d="M16 2l-2.2 6 3 1.2L19 3z"/><circle cx="12" cy="14.5" r="6.2"/><circle cx="12" cy="14.5" r="2.6" fill="' + CREAM + '"/>',
    trophy:  '<path d="M6 3.5h12V7a6 6 0 0 1-12 0z"/><rect x="11" y="11" width="2" height="4.5"/><rect x="7.5" y="19" width="9" height="2.2" rx="1"/><path d="M3.6 4.5h2.6v2.4A2.7 2.7 0 0 1 3.6 4.5zm14.2 0h2.6a2.7 2.7 0 0 1-2.6 2.4z"/>',
    brain:   '<path d="M10.5 4a3 3 0 0 0-3.2 2.6 3 3 0 0 0-1.4 5.5A2.9 2.9 0 0 0 7 17.4a2.7 2.7 0 0 0 3.5 1.5z"/><path d="M13.5 4a3 3 0 0 1 3.2 2.6 3 3 0 0 1 1.4 5.5A2.9 2.9 0 0 1 17 17.4a2.7 2.7 0 0 1-3.5 1.5z"/>',
    eye:     '<path d="M12 5.4C6.4 5.4 3 12 3 12s3.4 6.6 9 6.6 9-6.6 9-6.6-3.4-6.6-9-6.6z"/><circle cx="12" cy="12" r="3.2" fill="' + CREAM + '"/><circle cx="12" cy="12" r="1.5"/>',
    flask:   '<path d="M9.5 3h5v2h-1v4.2l4.4 8.3A2 2 0 0 1 16.1 20.4H7.9a2 2 0 0 1-1.8-2.9L10.5 9.2V5h-1z"/><rect x="8.6" y="13.5" width="6.8" height="2" fill="' + CREAM + '"/>',
    compass: '<circle cx="12" cy="12" r="9"/><polygon points="12,6.5 14,12 12,17.5 10,12" fill="' + CREAM + '"/>',
    key:     '<circle cx="8" cy="8" r="4.2"/><circle cx="8" cy="8" r="1.6" fill="' + CREAM + '"/><path d="M10.8 10.4l8.4 8.4-2 2-1.5-1.5 1.2-1.2-1.6-1.6-1.2 1.2-1.8-1.8z"/>',
    camera:  '<path d="M3.5 8h4l1.5-2.2h6L16.5 8h4v11.5h-17z"/><circle cx="12" cy="13.4" r="3.4" fill="' + CREAM + '"/>',
    bulb:    '<circle cx="12" cy="9" r="6"/><rect x="9.4" y="13.5" width="5.2" height="4"/><rect x="9.9" y="17.6" width="4.2" height="2" rx="0.8"/>',
    keyboard:'<rect x="2.5" y="7" width="19" height="11" rx="2"/><g fill="' + CREAM + '"><rect x="5" y="9.6" width="2" height="2"/><rect x="8.5" y="9.6" width="2" height="2"/><rect x="12" y="9.6" width="2" height="2"/><rect x="15.5" y="9.6" width="2" height="2"/><rect x="5" y="13.4" width="13" height="2"/></g>',
    book:    '<path d="M5 3.5h11.5a2 2 0 0 1 2 2V20.5H7a2 2 0 0 1-2-2z"/><rect x="14.6" y="3.5" width="2" height="17" fill="' + CREAM + '"/>',
    target:  '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.6" fill="' + CREAM + '"/><circle cx="12" cy="12" r="2.4"/>',
    warn:    '<path d="M12 3l9.2 16.4H2.8z"/><rect x="11" y="9" width="2" height="5" fill="' + CREAM + '"/><rect x="11" y="15.4" width="2" height="2" rx="0.5" fill="' + CREAM + '"/>',
    card:    '<rect x="6" y="2.6" width="12" height="18.8" rx="2.2"/><circle cx="12" cy="12" r="3.2" fill="' + CREAM + '"/>',
    sparkle: '<path d="M12 2.5l2 6.6 6.6 2-6.6 2-2 6.6-2-6.6-6.6-2 6.6-2z"/>',
    hourglass:'<path d="M6 3h12v3.2l-4.8 5.8 4.8 5.8V21H6v-3.2L10.8 12 6 6.2z"/>',
    // ── Nature / eau ──
    drop:    '<path d="M12 3s6.2 7 6.2 11.2A6.2 6.2 0 0 1 5.8 14.2C5.8 10 12 3 12 3z"/>',
    wave:    '<path d="M2.5 13.5c2.2 0 2.2-2.2 4.4-2.2s2.2 2.2 4.4 2.2 2.2-2.2 4.4-2.2 2.2 2.2 4.4 2.2v5H2.5z"/><path d="M2.5 8.5c2.2 0 2.2-2.2 4.4-2.2S9.1 8.5 11.3 8.5s2.2-2.2 4.4-2.2 2.2 2.2 4.4 2.2v2.4c-2.2 0-2.2-2.2-4.4-2.2s-2.2 2.2-4.4 2.2S9.1 8.7 6.9 8.7 4.7 10.9 2.5 10.9z"/>',
    waves:   '<path d="M2.5 10c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2 2.2-2 4.4-2 2.2 2 4.4 2v2.2c-2.2 0-2.2-2-4.4-2s-2.2 2-4.4 2-2.2-2-4.4-2-2.2 2-4.4 2z"/><path d="M2.5 15c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2 2.2-2 4.4-2 2.2 2 4.4 2v2.2c-2.2 0-2.2-2-4.4-2s-2.2 2-4.4 2-2.2-2-4.4-2-2.2 2-4.4 2z"/>',
    leaf:    '<path d="M5 19C5 10.5 11.5 5 19.5 4.5 19.5 13 13 18.5 5 19z"/><path d="M8.5 16.5c2.8-3.6 5.6-5.8 8.6-6.8" fill="none" stroke="' + CREAM + '" stroke-width="1.4" stroke-linecap="round"/>',
    seedling:'<rect x="11" y="11.5" width="2" height="9"/><path d="M11.5 13C8.5 13 5.5 11 5.5 6.8c4 0 6 2 6.5 6.2zM12.5 13c3 0 6-2 6-6.2-4 0-6 2-6.5 6.2z"/>',
    tree:    '<rect x="10.8" y="13.5" width="2.6" height="7.5"/><circle cx="12" cy="9" r="6.2"/>',
    flower:  '<circle cx="12" cy="6.2" r="3.1"/><circle cx="17.2" cy="10" r="3.1"/><circle cx="15.2" cy="16" r="3.1"/><circle cx="8.8" cy="16" r="3.1"/><circle cx="6.8" cy="10" r="3.1"/><circle cx="12" cy="11.6" r="2.5" fill="' + CREAM + '"/>',
    wheat:   '<rect x="11" y="10" width="2" height="11"/><path d="M12 3.5c2.2 1 2.2 3.2 0 4.2-2.2-1-2.2-3.2 0-4.2zM12 7.6c2.2 1 2.2 3.2 0 4.2-2.2-1-2.2-3.2 0-4.2z"/>',
    sun:     '<circle cx="12" cy="12" r="5"/><g><rect x="11" y="1.5" width="2" height="3.2" rx="1"/><rect x="11" y="19.3" width="2" height="3.2" rx="1"/><rect x="1.5" y="11" width="3.2" height="2" rx="1"/><rect x="19.3" y="11" width="3.2" height="2" rx="1"/><rect x="4" y="4" width="2" height="3.2" rx="1" transform="rotate(-45 5 5.6)"/><rect x="18" y="16.4" width="2" height="3.2" rx="1" transform="rotate(-45 19 18)"/><rect x="18" y="4.4" width="2" height="3.2" rx="1" transform="rotate(45 19 6)"/><rect x="4" y="16.4" width="2" height="3.2" rx="1" transform="rotate(45 5 18)"/></g>',
    dot:     '<circle cx="12" cy="12" r="6.5"/>',
    // ── Animaux ──
    frog:    '<ellipse cx="12" cy="14" rx="8" ry="6"/><circle cx="7.2" cy="7.5" r="3.1"/><circle cx="16.8" cy="7.5" r="3.1"/><circle cx="7.2" cy="7.5" r="1.2" fill="' + CREAM + '"/><circle cx="16.8" cy="7.5" r="1.2" fill="' + CREAM + '"/>',
    fish:    '<path d="M2.5 12c4-5.2 10.5-5.2 14.5 0-4 5.2-10.5 5.2-14.5 0z"/><path d="M16.5 12l5-3.4v6.8z"/><circle cx="7.5" cy="11" r="1.1" fill="' + CREAM + '"/>',
    bird:    '<path d="M3.5 14.5c4 0 6-3 8-6 1.2 2 3.2 3 6 2-1 4.2-5 7-9 7-2.8 0-5-1-5-3z"/><circle cx="15.5" cy="9" r="1" fill="' + CREAM + '"/>',
    spider:  '<circle cx="12" cy="13" r="3.4"/><circle cx="12" cy="8.6" r="2.2"/><g stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9 11L4 8.5M9 13H3.5M9 15l-4.5 2.5M15 11l5-2.5M15 13h5.5M15 15l4.5 2.5"/></g>',
    // ── Objets / village ──
    brick:   '<rect x="2.5" y="6" width="19" height="5" rx="1"/><rect x="2.5" y="13" width="19" height="5" rx="1"/><rect x="11" y="6" width="1.6" height="5" fill="' + CREAM + '"/><rect x="6.5" y="13" width="1.6" height="5" fill="' + CREAM + '"/><rect x="15.5" y="13" width="1.6" height="5" fill="' + CREAM + '"/>',
    window:  '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><rect x="11" y="3.5" width="2" height="17" fill="' + CREAM + '"/><rect x="4.5" y="11" width="15" height="2" fill="' + CREAM + '"/>',
    broom:   '<path d="M14.5 3l3.2 3.2-6 6-3.2-3.2z"/><path d="M8.6 11.4l-5.6 8.1h8.4l3.2-5.3z"/>',
    bottle:  '<path d="M10 3h4v2.4l1.2 3v10.2a1 1 0 0 1-1 1H9.8a1 1 0 0 1-1-1V8.4l1.2-3z"/><rect x="9" y="12" width="6" height="3" fill="' + CREAM + '"/>',
    house:   '<path d="M12 3l9 8.2h-2.4V21H5.4V11.2H3z"/><rect x="10" y="14" width="4" height="7" fill="' + CREAM + '"/>',
    paint:   '<path d="M12 3a9 8 0 0 0-.5 16c1.6.1 1.7-2 3.2-2s2 1.2 3.1.1A8 8 0 0 0 12 3z"/><circle cx="8" cy="9" r="1.3" fill="' + CREAM + '"/><circle cx="12" cy="6.8" r="1.3" fill="' + CREAM + '"/><circle cx="16" cy="9.4" r="1.3" fill="' + CREAM + '"/>',
    trash:   '<path d="M6 7.5h12l-1.1 13H7.1z"/><rect x="4.6" y="4.6" width="14.8" height="2.6" rx="1"/><rect x="9" y="2.5" width="6" height="2.4" rx="1"/>',
    goggles: '<circle cx="8" cy="12" r="3.6"/><circle cx="16" cy="12" r="3.6"/><rect x="10.5" y="11" width="3" height="2"/><rect x="2.5" y="9" width="3" height="2" rx="1"/><rect x="18.5" y="9" width="3" height="2" rx="1"/>',
    microscope:'<rect x="9" y="4" width="3" height="8" rx="1.4" transform="rotate(18 10.5 8)"/><path d="M6 19h12v2H6z"/><path d="M9 14a5 5 0 0 0 7 4l-1-1.8A3 3 0 0 1 11 13z"/>',
    // ── Effets ──
    fire:    '<path d="M12 2c1 3-2 4.2-2 7a2 2 0 0 0 4 0c0-1 0-2-.5-3 2.2 1.6 3.5 4 3.5 7a5 5 0 0 1-10 0c0-3.2 2-5.5 5-11z"/>',
    smoke:   '<circle cx="9" cy="16.5" r="3.2"/><circle cx="14.5" cy="15.5" r="3.6"/><circle cx="11.5" cy="11" r="3.2"/><circle cx="16.5" cy="10.5" r="2.5"/>',
    boom:    '<path d="M12 1.5l2.6 5.3 5.3-2.1-2.1 5.4 5.2 2.4-5.2 2.1 2.1 5.4-5.3-2.1L12 22.5l-2.6-5.2-5.3 2.1 2.1-5.4-5.2-2.1 5.2-2.4-2.1-5.4 5.3 2.1z"/>',
    bubble:  '<circle cx="12" cy="12" r="7"/><circle cx="9.5" cy="9.5" r="2" fill="' + CREAM + '"/>',
    // ── Règles du pacte ──
    noswim:  '<circle cx="8" cy="5.5" r="2.1"/><path d="M2.5 16c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5v2.6c-2 0-2-1.5-4-1.5s-2 1.5-4 1.5-2-1.5-4-1.5-2 1.5-4 1.5z"/><path d="M5 12l6 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="1" y="10.6" width="22" height="2.6" rx="1.3" transform="rotate(-22 12 12)"/>',
    path:    '<path d="M6 21c-1.2-3.6.6-6.4 3.4-8.4S14 8.6 13 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="2.4 3.6"/><ellipse cx="6.5" cy="18.5" rx="1.7" ry="1.1" transform="rotate(-20 6.5 18.5)"/><ellipse cx="16.5" cy="6.5" rx="1.7" ry="1.1" transform="rotate(-20 16.5 6.5)"/>',
    sound:       '<path d="M3.5 9.5h3l4-3.4v11.8l-4-3.4h-3z"/><path d="M14.5 9.2a3.2 3.2 0 0 1 0 5.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    close:       '<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>',
    binoculars:  '<circle cx="7" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 13h2M7 7c0-2 2-3.5 2-3.5h6S17 5 17 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
  };

  // emoji → nom d'icône
  var E = {
    '🪨': 'stone', '⚡': 'bolt', '🔒': 'lock', '🔓': 'unlock', '✅': 'check',
    '✓': 'check', '▶': 'play', '▶️': 'play', '⭐': 'star', '🛡': 'shield', '🛡️': 'shield',
    '🎉': 'party', '🏅': 'medal', '🧠': 'brain', '👁': 'eye', '👁️': 'eye', '👀': 'eye',
    '🧪': 'flask', '🔬': 'microscope', '🧭': 'compass', '🔑': 'key', '📷': 'camera', '📸': 'camera',
    '💡': 'bulb', '⌨': 'keyboard', '⌨️': 'keyboard', '📔': 'book', '🎯': 'target', '⚠': 'warn', '⚠️': 'warn',
    '🃏': 'card', '✨': 'sparkle', '⏳': 'hourglass', '🥽': 'goggles',
    '💧': 'drop', '🌊': 'wave', '💦': 'waves', '🌿': 'leaf', '🍃': 'leaf',
    '🌱': 'seedling', '🌳': 'tree', '🌲': 'tree', '🌸': 'flower', '🌼': 'flower', '🌷': 'flower',
    '🌾': 'wheat', '☀': 'sun', '☀️': 'sun', '⚪': 'dot',
    '🐸': 'frog', '🐟': 'fish', '🐦': 'bird', '🕷': 'spider', '🕷️': 'spider',
    '🧱': 'brick', '🪟': 'window', '🧹': 'broom', '🍾': 'bottle', '🗑': 'trash', '🗑️': 'trash',
    '🏠': 'house', '🏡': 'house', '🏚': 'house', '🏚️': 'house', '🏘': 'house', '🏘️': 'house', '🎨': 'paint',
    '🔥': 'fire', '💨': 'smoke', '💥': 'boom', '🫧': 'bubble', '🔹': 'dot', '🐡': 'fish', '🐠': 'fish', '🦈': 'fish'
  };

  function svg(name, opts) {
    opts = opts || {};
    var inner = P[name];
    if (!inner) return '';
    var s = opts.size || 22;
    var cls = 'ico ico-' + name + (opts.cls ? ' ' + opts.cls : '');
    var style = opts.color ? ' style="color:' + opts.color + '"' : '';
    return '<svg class="' + cls + '" width="' + s + '" height="' + s +
      '" viewBox="0 0 24 24" overflow="visible" aria-hidden="true" focusable="false"' + style + '>' +
      '<g fill="currentColor" filter="url(#roughen)">' + inner + '</g></svg>';
  }

  function forEmoji(emoji, opts) {
    if (!emoji) return '';
    var name = E[emoji] || E[emoji.replace('️', '')];
    return name ? svg(name, opts) : emoji;
  }

  w.Icons = { svg: svg, forEmoji: forEmoji, names: P, map: E };
})(window);
