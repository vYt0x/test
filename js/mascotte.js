/**
 * mascotte.js — Le vieux Tuf, mascotte animée de "Sillans, l'équilibre d'un sanctuaire"
 *
 * Architecture :
 *  - Chaque couche SVG est un <img> absolument positionné dans .mascotte-inner
 *  - Toutes les images partagent viewBox="0 0 510.24 510.24", donc elles s'alignent parfaitement
 *  - GSAP anime chaque couche indépendamment (bras, pieds, yeux, cheveux, bouche…)
 *  - Fallback CSS si GSAP est absent (offline sans cache)
 *
 * Usage public :
 *   Mascotte.initAll()              → auto-init tous les .mascotte-stage trouvés dans le DOM
 *   Mascotte.init(stageEl)          → init + démarrage idle sur un stage spécifique
 *   Mascotte.wave(stageEl)          → agite le bras droit
 *   Mascotte.startTalk(stageEl)     → bouche animée (parole)
 *   Mascotte.stopTalk(stageEl)      → arrêt bouche
 *   Mascotte.celebrate(stageEl)     → saut de joie + bras levés
 *   Mascotte.think(stageEl)         → légère inclinaison interrogative
 *   Mascotte.surprise(stageEl)      → yeux écarquillés + sursaut
 *   Mascotte.upgradeAvatars()       → remplace tous les .mascot-avatar (contenant 🪨) par le SVG rogné
 */

(function (w) {
  'use strict';

  /* ================================================
     CHEMINS DES COUCHES (ordre de rendu : fond → avant)
     ================================================ */
  var BASE = 'assets/img/mascotte/';

  var LAYERS = [
    { cls: 'mp-bras-droit',   file: 'Bras-droit.svg' },
    { cls: 'mp-bras-gauche',  file: 'Bras-gauche.svg' },
    { cls: 'mp-cheveux-g2',   file: 'Cheveux-partie-gauche-2.svg' },
    { cls: 'mp-cheveux-d2',   file: 'Cheveux-partie-droite-2.svg' },
    { cls: 'mp-corps',        file: 'Corps.svg' },
    { cls: 'mp-pied-g',       file: 'Pied-gauche.svg' },
    { cls: 'mp-pied-d',       file: 'Pied-droit.svg' },
    { cls: 'mp-ride-oeil-g',  file: 'Ride-oeuil-gauche.svg' },
    { cls: 'mp-ride-oeil-d',  file: 'Ride-oeuil-droite.svg' },
    { cls: 'mp-yeux',         file: 'Yeux.svg' },
    { cls: 'mp-ride-front',   file: 'Ride-front.svg' },
    { cls: 'mp-lunettes',     file: 'Lunettes.svg' },
    { cls: 'mp-cheveux-d',    file: 'Cheveux-partie-droite.svg' },
    { cls: 'mp-cheveux-g',    file: 'Cheveux-partie-gauche.svg' },
    { cls: 'mp-barbe',        file: 'Barbe.svg' },
    { cls: 'mp-bouche',       file: 'Bouche.svg' }
  ];

  /* ================================================
     CONSTRUCTION DU HTML COMPOSITE
     ================================================ */
  function buildHTML() {
    var html = '<div class="mascotte-inner">';
    LAYERS.forEach(function (l) {
      html += '<img class="mp ' + l.cls + '" src="' + BASE + l.file + '" alt="" aria-hidden="true" draggable="false">';
    });
    html += '</div>';
    return html;
  }

  /* ================================================
     AVATAR TÊTE ROGNÉE (viewBox centré sur le visage)
     viewBox "135 75 240 290" → montre la tête + haut du corps
     ================================================ */
  function buildAvatarHTML() {
    return '<svg viewBox="135 75 240 290" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Le vieux Tuf">' +
      '<image href="' + BASE + 'Mascotte-entier.svg" x="0" y="0" width="510.24" height="510.24"/>' +
      '</svg>';
  }

  /* ================================================
     UTILITAIRES
     ================================================ */
  var hasGSAP = false; // sera mis à jour au init

  // Récupère les éléments d'un stage par classe
  function p(stage, cls) {
    return stage.querySelector('.' + cls);
  }

  // Stockage des tweens talk par stage (WeakMap pour éviter les fuites mémoire)
  var _talkMap = [];
  function getTalk(stage) {
    for (var i = 0; i < _talkMap.length; i++) {
      if (_talkMap[i].stage === stage) return _talkMap[i].tween;
    }
    return null;
  }
  function setTalk(stage, tween) {
    for (var i = 0; i < _talkMap.length; i++) {
      if (_talkMap[i].stage === stage) { _talkMap[i].tween = tween; return; }
    }
    _talkMap.push({ stage: stage, tween: tween });
  }
  function removeTalk(stage) {
    _talkMap = _talkMap.filter(function (e) { return e.stage !== stage; });
  }

  /* ================================================
     ANIMATIONS IDLE (bouclées en permanence)
     ================================================ */
  function startIdle(stage) {
    if (!hasGSAP) {
      stage.classList.add('mascotte-css-fallback');
      return;
    }

    var inner     = p(stage, 'mascotte-inner');
    var brasDroit = p(stage, 'mp-bras-droit');
    var brasGauche= p(stage, 'mp-bras-gauche');
    var corps     = p(stage, 'mp-corps');
    var piedG     = p(stage, 'mp-pied-g');
    var piedD     = p(stage, 'mp-pied-d');
    var chevG     = p(stage, 'mp-cheveux-g');
    var chevD     = p(stage, 'mp-cheveux-d');
    var chevG2    = p(stage, 'mp-cheveux-g2');
    var chevD2    = p(stage, 'mp-cheveux-d2');
    var barbe     = p(stage, 'mp-barbe');

    /* --- Flottement du corps entier --- */
    gsap.to(inner, {
      y: -7, duration: 2.2,
      ease: 'sine.inOut', yoyo: true, repeat: -1
    });

    /* --- Balancement doux --- */
    gsap.to(inner, {
      rotation: 1.3, duration: 3.8,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '50% 88%',
      delay: 0.6
    });

    /* --- Respiration (corps) --- */
    gsap.to(corps, {
      scaleX: 1.014, scaleY: 0.993,
      duration: 3.5, ease: 'sine.inOut',
      yoyo: true, repeat: -1,
      transformOrigin: '50% 55%',
      delay: 0.3
    });

    /* --- Cheveux gauche (bloc principal) — amplitude réduite pour rester collé à la tête --- */
    gsap.to(chevG, {
      rotation: -2, duration: 2.0,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '28% 95%',
      delay: 0.2
    });

    /* --- Cheveux droit --- */
    gsap.to(chevD, {
      rotation: 2.5, duration: 2.5,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '72% 95%',
      delay: 0.7
    });

    /* --- Cheveux secondaires gauche --- */
    gsap.to(chevG2, {
      rotation: -3, duration: 2.9,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '37% 95%',
      delay: 1.1
    });

    /* --- Cheveux secondaires droit --- */
    gsap.to(chevD2, {
      rotation: 3, duration: 2.2,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '63% 95%',
      delay: 0.4
    });

    /* --- Barbe légère oscillation --- */
    gsap.to(barbe, {
      scaleX: 1.008, duration: 2.6,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '50% 30%',
      delay: 0.8
    });

    /* --- Pieds alternés --- */
    gsap.to(piedG, {
      rotation: -4, duration: 1.7,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '19% 80%',
      delay: 0.3
    });
    gsap.to(piedD, {
      rotation: 4, duration: 1.7,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '65% 80%',
      delay: 1.15  // décalé pour alterner
    });

    /* --- Bras léger balancement naturel --- */
    gsap.to(brasDroit, {
      rotation: -3, duration: 2.8,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '80% 50%',  // épaule du bras droit (pivot naturel)
      delay: 0.5
    });
    gsap.to(brasGauche, {
      rotation: 3, duration: 2.8,
      ease: 'sine.inOut', yoyo: true, repeat: -1,
      transformOrigin: '12% 37%',
      delay: 1.4
    });

    /* --- Clignotement des yeux --- */
    scheduleBlink(stage);
  }

  /* ================================================
     CLIGNEMENT DES YEUX (récursif aléatoire)
     ================================================ */
  function scheduleBlink(stage) {
    if (!hasGSAP) return;
    var yeux  = p(stage, 'mp-yeux'); // les lunettes NE clignent PAS
    var delay = 2.5 + Math.random() * 4;

    gsap.delayedCall(delay, function () {
      var tl = gsap.timeline({
        onComplete: function () { scheduleBlink(stage); }
      });

      // Fermeture — yeux seulement
      tl.to(yeux, {
        scaleY: 0.07, duration: 0.09,
        ease: 'power3.in', transformOrigin: '50% 41%'
      });
      // Ouverture
      tl.to(yeux, {
        scaleY: 1, duration: 0.15,
        ease: 'power2.out', transformOrigin: '50% 41%'
      });

      // Double clignement aléatoire
      if (Math.random() > 0.65) {
        tl.to(yeux, {
          scaleY: 0.07, duration: 0.09,
          ease: 'power3.in', transformOrigin: '50% 41%',
          delay: 0.12
        });
        tl.to(yeux, {
          scaleY: 1, duration: 0.15,
          ease: 'power2.out', transformOrigin: '50% 41%'
        });
      }
    });
  }

  /* ================================================
     ANIMATION D'ENTRÉE (apparition)
     ================================================ */
  function enterAnim(stage) {
    if (!hasGSAP) return;
    var inner = p(stage, 'mascotte-inner');
    // On n'anime PAS depuis opacity:0 : si le ticker rAF est throttlé pendant
    // la fenêtre d'entrée (onglet en arrière-plan, device lent…), Tuff resterait
    // invisible. Un simple "pop" en échelle garde la mascotte toujours visible.
    gsap.from(inner, {
      scale: 0.9,
      duration: 0.55, ease: 'back.out(1.7)',
      delay: 0.12,
      clearProps: 'scale'
    });
  }

  /* ================================================
     API PUBLIQUE
     ================================================ */
  var Mascotte = {

    /* --- Initialise un stage (inject HTML + démarre idle) --- */
    init: function (stage, skipEntrance) {
      if (!stage || stage.dataset.tufReady) return;
      hasGSAP = (typeof gsap !== 'undefined');
      stage.innerHTML = buildHTML();
      stage.dataset.tufReady = '1';
      stage.setAttribute('aria-label', 'Le vieux Tuf, mascotte du sanctuaire');

      startIdle(stage);
      if (!skipEntrance) enterAnim(stage);
    },

    /* --- Initialise automatiquement tous les .mascotte-stage présents --- */
    initAll: function () {
      hasGSAP = (typeof gsap !== 'undefined');
      document.querySelectorAll('.mascotte-stage').forEach(function (s) {
        Mascotte.init(s, false);
      });
    },

    /* --- Remplace les .mascot-avatar (🪨) par le SVG visage rogné --- */
    upgradeAvatars: function () {
      document.querySelectorAll('.mascot-avatar').forEach(function (el) {
        // Ne mettre à jour que si encore emoji ou vide
        if (!el.querySelector('svg')) {
          el.innerHTML = buildAvatarHTML();
        }
      });
    },

    /* --- WAVE : agite le bras droit --- */
    wave: function (stage) {
      if (!hasGSAP || !stage) return;
      var bras = p(stage, 'mp-bras-droit');
      var TO_D = '80% 50%'; // épaule du bras droit : la main fait "coucou", pas l'inverse
      gsap.killTweensOf(bras, 'rotation');
      var tl = gsap.timeline({
        onComplete: function () {
          gsap.to(bras, { rotation: -3, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: TO_D });
        }
      });
      // Monte une fois vers l'épaule, puis oscillation salut
      tl.to(bras, { rotation: -38, duration: 0.22, ease: 'power2.out', transformOrigin: TO_D })
        .to(bras, { rotation: -18, duration: 0.16, ease: 'sine.inOut', transformOrigin: TO_D })
        .to(bras, { rotation: -35, duration: 0.15, ease: 'sine.inOut', transformOrigin: TO_D })
        .to(bras, { rotation: -14, duration: 0.15, ease: 'sine.inOut', transformOrigin: TO_D })
        .to(bras, { rotation: -32, duration: 0.15, ease: 'sine.inOut', transformOrigin: TO_D })
        .to(bras, { rotation:   0, duration: 0.25, ease: 'power2.out', transformOrigin: TO_D });
    },

    /* --- TALK : anime la bouche pendant que le Tuf parle --- */
    startTalk: function (stage) {
      if (!hasGSAP || !stage) return;
      Mascotte.stopTalk(stage);

      var bouche = p(stage, 'mp-bouche');
      var barbe  = p(stage, 'mp-barbe');
      var inner  = p(stage, 'mascotte-inner');

      var tween = gsap.to(bouche, {
        scaleY: 1.55, scaleX: 1.1, duration: 0.2,
        ease: 'sine.inOut', yoyo: true, repeat: -1,
        transformOrigin: '49% 57%'
      });
      setTalk(stage, tween);

      // La barbe bouge légèrement avec la bouche
      gsap.to(barbe, {
        scaleY: 1.03, duration: 0.2,
        ease: 'sine.inOut', yoyo: true, repeat: -1,
        transformOrigin: '50% 20%'
      });

      // Très léger tangage de la tête
      gsap.to(inner, {
        rotation: 1.8, duration: 0.38,
        ease: 'sine.inOut', yoyo: true, repeat: -1,
        transformOrigin: '50% 50%',
        overwrite: 'auto'
      });
    },

    stopTalk: function (stage) {
      if (!hasGSAP || !stage) return;
      var existing = getTalk(stage);
      if (existing) { existing.kill(); removeTalk(stage); }

      var bouche = p(stage, 'mp-bouche');
      var barbe  = p(stage, 'mp-barbe');
      var inner  = p(stage, 'mascotte-inner');

      gsap.to(bouche, { scaleY: 1, scaleX: 1, duration: 0.18, transformOrigin: '49% 57%' });
      gsap.to(barbe,  { scaleY: 1, duration: 0.18, transformOrigin: '50% 20%' });
      // Reprendre le balancement idle
      gsap.to(inner, {
        rotation: 1.3, duration: 3.8,
        ease: 'sine.inOut', yoyo: true, repeat: -1,
        transformOrigin: '50% 88%',
        overwrite: true
      });
    },

    /* --- CELEBRATE : saut de joie naturel ---
       Principes appliqués :
       • Anticipation  — léger accroupissement avant l'envol
       • Squash & Stretch — corps s'écrase à l'atterrissage, s'étire en l'air
       • Follow-through — cheveux accusent du retard sur le mouvement du corps
       • Overlapping action — bras gauche décalé de quelques frames sur le droit
       • Rebond élastique — elastic.out au lieu de bounce.out (physique douce)
    ---------------------------------------------------------------- */
    celebrate: function (stage) {
      if (!hasGSAP || !stage) return;
      var inner      = p(stage, 'mascotte-inner');
      var brasDroit  = p(stage, 'mp-bras-droit');
      var brasGauche = p(stage, 'mp-bras-gauche');
      var chevG      = p(stage, 'mp-cheveux-g');
      var chevD      = p(stage, 'mp-cheveux-d');
      var yeux       = p(stage, 'mp-yeux');
      var corps      = p(stage, 'mp-corps');
      var piedG      = p(stage, 'mp-pied-g');
      var piedD      = p(stage, 'mp-pied-d');

      // Couper proprement les tweens idle qui seraient en cours
      gsap.killTweensOf(inner);
      gsap.killTweensOf(brasDroit);
      gsap.killTweensOf(brasGauche);
      gsap.killTweensOf(corps);
      gsap.killTweensOf(piedG);
      gsap.killTweensOf(piedD);

      stage.classList.add('celebrating');
      setTimeout(function () { stage.classList.remove('celebrating'); }, 900);

      var TO = '50% 90%'; // transformOrigin du corps pour squash/stretch

      var tl = gsap.timeline({
        onComplete: function () {
          // Réinitialiser les propriétés de scale avant de reprendre l'idle
          gsap.set(inner, { scaleX: 1, scaleY: 1 });
          gsap.to(inner, { y: -7, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
          gsap.to(inner, { rotation: 1.3, duration: 3.8, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 88%' });
          gsap.to(brasDroit,  { rotation: -3, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '87% 43%' });
          gsap.to(brasGauche, { rotation:  3, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '12% 37%' });
          gsap.to(corps, { scaleX: 1.014, scaleY: 0.993, duration: 3.5, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 55%' });
        }
      });

      tl
        /* ── ANTICIPATION : accroupissement, bras descendent légèrement ── */
        .to(inner, {
          y: 5, scaleY: 0.87, scaleX: 1.07,
          duration: 0.14, ease: 'power2.in', transformOrigin: TO
        })
        .to(brasDroit,  { rotation:  8, duration: 0.14, ease: 'power1.in', transformOrigin: '87% 43%' }, '<')
        .to(brasGauche, { rotation: -8, duration: 0.14, ease: 'power1.in', transformOrigin: '12% 37%' }, '<')

        /* ── ENVOL : corps s'étire, bras montent vers l'épaule ── */
        .to(inner, {
          y: -38, scaleY: 1.08, scaleX: 0.94,
          duration: 0.27, ease: 'power3.out', transformOrigin: TO
        })
        // Bras droit se lève en premier (bras dominant)
        .to(brasDroit,  { rotation: -45, duration: 0.26, ease: 'power2.out', transformOrigin: '87% 43%' }, '<')
        // Bras gauche décalé de 50 ms (overlapping action)
        .to(brasGauche, { rotation:  45, duration: 0.26, ease: 'power2.out', transformOrigin: '12% 37%' }, '<0.05')
        // Yeux grands ouverts (excitation)
        .to(yeux, { scaleY: 1.22, duration: 0.18, ease: 'back.out(2)', transformOrigin: '50% 41%' }, '<')
        // Cheveux accusent du retard (follow-through)
        .to(chevG, { rotation: -2, duration: 0.3, ease: 'power1.out', transformOrigin: '28% 95%' }, '<0.07')
        .to(chevD, { rotation:  3, duration: 0.3, ease: 'power1.out', transformOrigin: '72% 95%' }, '<')
        // Pieds se soulèvent
        .to(piedG, { rotation: -7, duration: 0.2, ease: 'power1.out', transformOrigin: '19% 80%' }, '<')
        .to(piedD, { rotation:  7, duration: 0.2, ease: 'power1.out', transformOrigin: '65% 80%' }, '<')

        /* ── ATTERRISSAGE 1 : squash à l'impact ── */
        .to(inner, {
          y: 0, scaleY: 0.82, scaleX: 1.12,
          duration: 0.2, ease: 'power3.in', transformOrigin: TO
        })
        .to(yeux, { scaleY: 1, duration: 0.1, transformOrigin: '50% 41%' }, '<0.06')
        .to(piedG, { rotation: 0, duration: 0.14, ease: 'power2.out', transformOrigin: '19% 80%' }, '<')
        .to(piedD, { rotation: 0, duration: 0.14, ease: 'power2.out', transformOrigin: '65% 80%' }, '<')
        // Rebond élastique du corps
        .to(inner, {
          scaleY: 1, scaleX: 1,
          duration: 0.5, ease: 'elastic.out(1.1, 0.45)', transformOrigin: TO
        })
        // Cheveux continuent leur élan (follow-through après impact)
        .to(chevG, { rotation:  2, duration: 0.2, ease: 'power1.inOut', transformOrigin: '28% 95%' }, '<')
        .to(chevD, { rotation: -3, duration: 0.2, ease: 'power1.inOut', transformOrigin: '72% 95%' }, '<')
        .to(chevG, { rotation: 0, duration: 0.28, ease: 'sine.out', transformOrigin: '28% 95%' })
        .to(chevD, { rotation: 0, duration: 0.28, ease: 'sine.out', transformOrigin: '72% 95%' }, '<')

        /* ── SAUT 2 : plus petit, bras moins hauts ── */
        .to(inner, { y: -16, scaleY: 1.03, duration: 0.18, ease: 'power2.out', transformOrigin: TO })
        .to(brasDroit,  { rotation: -28, duration: 0.16, ease: 'sine.inOut', transformOrigin: '87% 43%' }, '<')
        .to(brasGauche, { rotation:  28, duration: 0.16, ease: 'sine.inOut', transformOrigin: '12% 37%' }, '<0.04')

        /* ── ATTERRISSAGE 2 : léger ── */
        .to(inner, { y: 0, scaleY: 0.94, duration: 0.13, ease: 'power2.in', transformOrigin: TO })
        .to(inner, { scaleY: 1, duration: 0.32, ease: 'elastic.out(1, 0.4)', transformOrigin: TO })

        /* ── BRAS REVIENNENT en position naturelle ── */
        .to(brasDroit,  { rotation: 0, duration: 0.38, ease: 'sine.inOut', transformOrigin: '87% 43%' }, '<0.05')
        .to(brasGauche, { rotation: 0, duration: 0.38, ease: 'sine.inOut', transformOrigin: '12% 37%' }, '<0.04');
    },

    /* --- THINK : légère inclinaison interrogative --- */
    think: function (stage) {
      if (!hasGSAP || !stage) return;
      var inner = p(stage, 'mascotte-inner');
      gsap.to(inner, {
        rotation: -5, duration: 0.4,
        ease: 'power2.out', yoyo: true, repeat: 3,
        transformOrigin: '50% 50%',
        overwrite: 'auto'
      });
    },

    /* --- SURPRISE : yeux écarquillés + mini-saut --- */
    surprise: function (stage) {
      if (!hasGSAP || !stage) return;
      var inner    = p(stage, 'mascotte-inner');
      var yeux     = p(stage, 'mp-yeux');
      var lunettes = p(stage, 'mp-lunettes');
      var chevG    = p(stage, 'mp-cheveux-g');
      var chevD    = p(stage, 'mp-cheveux-d');

      var tl = gsap.timeline();
      tl.to([yeux, lunettes], { scaleY: 1.4, scaleX: 1.12, duration: 0.18, transformOrigin: '50% 41%', ease: 'back.out(2)' })
        .to(inner, { y: -12, duration: 0.15, ease: 'power3.out' }, '<')
        .to([chevG, chevD], { rotation: 10, duration: 0.15, transformOrigin: '50% 90%' }, '<')
        .to(inner, { y: 0, duration: 0.22, ease: 'bounce.out' })
        .to([yeux, lunettes], { scaleY: 1, scaleX: 1, duration: 0.28, ease: 'power2.out', transformOrigin: '50% 41%' })
        .to([chevG, chevD], { rotation: 0, duration: 0.28, transformOrigin: '50% 90%' }, '<');
    },

    /* --- SAD / QUESTIONNING : baisse la tête --- */
    sad: function (stage) {
      if (!hasGSAP || !stage) return;
      var inner = p(stage, 'mascotte-inner');
      gsap.to(inner, {
        rotation: -6, y: 5, duration: 0.5,
        ease: 'power2.out', transformOrigin: '50% 50%',
        yoyo: true, repeat: 1, overwrite: 'auto'
      });
    }
  };

  /* ================================================
     AUTO-INIT AU CHARGEMENT
     ================================================ */
  document.addEventListener('DOMContentLoaded', function () {
    // Attendre que GSAP soit potentiellement chargé
    setTimeout(function () {
      hasGSAP = (typeof gsap !== 'undefined');
      Mascotte.initAll();
      Mascotte.upgradeAvatars();
    }, 50);
  });

  w.Mascotte = Mascotte;

})(window);
