(function () {
  'use strict';

  // ===== STATE =====
  let steps = [];
  let progress = {
    completedSteps: [],
    currentStep: 1,
    unlockedByCode: [],
    badge: false,
    // ── Gamification Cailloux ──
    cailloux: 0,          // solde actuel
    caillouxTotal: 0,     // total cumulé gagné (pour stats)
    cascadeLevel: 0,      // 0 (dégradée) → 4 (sanctuaire)
    protecteurBadge: false,
    jokers: 2,            // jokers restants
    jokersUsed: [],       // IDs des étapes passées via joker
    badges: [],           // badges débloqués (libellés), ex. "Mémoire de Tuff retrouvée"
    villageStamps: [],    // empreintes du village trouvées (étape 7)
    villageActions: []    // actions d'embellissement déjà réalisées (étape 7)
  };

  // Suivi premier essai (local à chaque rendu d'étape, non persisté)
  var _stepFirstTry = true;

  const STORAGE_KEY = 'sillans_progress';

  // Points d'intérêt — référentiel SVG 1080×1920 (viewBox Carte-02.svg)
  // Bbox SVG : LON 6.17810–6.18815 / LAT 43.56086–43.56966 → 1080×1920px
  // x=(lon-6.17810)/0.01005*1080  |  y=(43.56966-lat)/0.00880*1920
  // 7 coordonnées GPS exactes fournies par le porteur de projet
  const mapPositions = [
    { id: 1, x: 198, y: 658,  label: 'Départ'     },  // GPS [6.1799398, 43.5666448]
    { id: 2, x: 534, y: 1415, label: 'Tuff'        },  // GPS [6.1830686, 43.5631731]
    { id: 3, x: 680, y: 1530, label: 'Panorama'    },  // GPS [6.1844286, 43.5626451]
    { id: 4, x: 713, y: 1453, label: 'Passerelle'  },  // GPS [6.1847298, 43.5629962]
    { id: 5, x: 771, y: 1339, label: 'Le belvédère'},  // GPS [6.1852728, 43.5635238]
    { id: 6, x: 513, y: 717,  label: 'La Bresque'      },  // GPS [6.1828696, 43.5663707]
    { id: 7, x: 365, y: 346,  label: 'Retour au village'},  // GPS [6.1814971, 43.5680747]
  ];

  // ===== INITIALISATION =====
  function init() {
    loadProgress();
    simulateLoading();
    setupEventListeners();
    setupMapInteractions();
  }

  // ===== SERVICE WORKER =====
  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js')
        .then(function (reg) {
          console.log('[SW] Enregistré, scope :', reg.scope);
        })
        .catch(function (err) {
          console.warn('[SW] Échec :', err);
        });
    }
  }

  /* Charge les données des étapes pour la langue donnée */
  function loadSteps(lang, callback) {
    var url = (!lang || lang === 'fr') ? 'data/steps.json' : 'data/steps.' + lang + '.json';
    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (data) { steps = data; if (callback) callback(); })
      .catch(function () {
        // Fallback French if translated file unavailable
        if (lang !== 'fr') {
          fetch('data/steps.json')
            .then(function (r) { return r.json(); })
            .then(function (data) { steps = data; if (callback) callback(); })
            .catch(function () { steps = getFallbackSteps(); if (callback) callback(); });
        } else {
          steps = getFallbackSteps();
          if (callback) callback();
        }
      });
  }

  function simulateLoading() {
    var bar = document.getElementById('loading-bar-fill');
    var btn = document.getElementById('btn-start');
    var current = 0;
    var done = false;

    btn.disabled = true;

    function advanceTo(pct, delay) {
      setTimeout(function () {
        if (pct > current) {
          current = pct;
          bar.style.width = current + '%';
        }
      }, delay || 0);
    }

    function onReady() {
      if (done) return;
      done = true;
      advanceTo(90, 0);
      advanceTo(100, 300);
      setTimeout(function () {
        btn.disabled = false;
        if (window.t) btn.textContent = t('btn_start');
        // Enregistrer le SW seulement une fois les données prêtes
        registerServiceWorker();
      }, 550);
    }

    // Feedback visuel immédiat pendant le fetch
    advanceTo(10, 0);
    advanceTo(25, 300);
    advanceTo(45, 700);
    advanceTo(65, 1400);
    advanceTo(78, 2500);

    // Fetch réel des données — barre bloquée à 78% max tant que non terminé
    var lang = (window.getLang && window.getLang()) || 'fr';
    loadSteps(lang, onReady);

    // Sécurité : si le réseau ne répond pas en 12s, débloquer quand même
    setTimeout(function () {
      if (!done) onReady();
    }, 12000);
  }

  /* Réagit au changement de langue */
  window.onLangChange = function (lang) {
    loadSteps(lang, function () {
      // Ré-appliquer les traductions DOM statiques
      if (window._i18nApply) _i18nApply();
      // Ré-afficher la vue courante
      _reRenderCurrentView();
    });
  };

  function _reRenderCurrentView() {
    // Met à jour les éléments dynamiques qui n'ont pas de data-i18n
    renderCaillouxBar();
    renderProgressTimeline();
    renderProgressRing();
    renderHomeStepList();
    updateHomeMascot();
    renderBadge();
    renderStepBadges();
    // Si on est sur une étape ouverte, la re-rendre
    var stepContent = document.getElementById('step-content');
    if (stepContent && stepContent.innerHTML.trim() &&
        progress.currentStep &&
        document.getElementById('tab-step') &&
        document.getElementById('tab-step').classList.contains('active')) {
      openStep(progress.currentStep);
    }
    // Mettre à jour les données de la cascade
    renderCascade();
    // Mettre à jour les chaînes du btn-upgrade
    var upgradeBtn = document.getElementById('btn-upgrade-cascade');
    if (upgradeBtn) {
      var maxed = progress.cascadeLevel >= 4;
      upgradeBtn.innerHTML = maxed ? t('btn_upgrade_max') + ' ' + ICO('sparkle', 16) : t('btn_upgrade_cascade');
    }
    // Mettre à jour les progress-detail
    var count = (progress.completedSteps || []).length;
    var total = steps.length || 7;
    var detail = document.getElementById('progress-detail');
    if (detail) {
      if (count >= total) detail.textContent = t('progress_detail_done');
      else if (count === 0) detail.textContent = t('progress_detail_none');
      else detail.textContent = t('progress_detail_some', count, count > 1 ? 's' : '');
    }
  }

  // ===== PERSISTANCE =====
  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (e) { /* localStorage indisponible */ }
  }

  function loadProgress() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        progress = JSON.parse(saved);
      }
    } catch (e) { /* localStorage indisponible */ }
  }

  function resetProgress() {
    progress = {
      completedSteps: [], currentStep: 1, unlockedByCode: [], badge: false,
      cailloux: 0, caillouxTotal: 0, cascadeLevel: 0, protecteurBadge: false,
      jokers: 2, jokersUsed: [], badges: [], villageStamps: [], villageActions: []
    };
    saveProgress();
    showToast(t('toast_reset'));
    renderAll();
  }

  // ===== CAILLOUX =====

  /* Données des niveaux de cascade */
  // Les noms/descriptions de la cascade sont traduits via t()
  function getCascadeLevels() {
    return [
      { emoji: '💧', name: t('cascade_0_name'), desc: t('cascade_0_desc') },
      { emoji: '🌊', name: t('cascade_1_name'), desc: t('cascade_1_desc') },
      { emoji: '💦', name: t('cascade_2_name'), desc: t('cascade_2_desc') },
      { emoji: '🌿', name: t('cascade_3_name'), desc: t('cascade_3_desc') },
      { emoji: '✨', name: t('cascade_4_name'), desc: t('cascade_4_desc') }
    ];
  }
  // Alias pour rétro-compat
  var CASCADE_LEVELS = null; // will be populated lazily via getCascadeLevels()
  var UPGRADE_COST = 40;

  /* Métadonnées des badges d'étape (libellé → icône + description) */
  /* BADGE_META : icônes uniquement (les descriptions sont dans i18n via badgeDescT) */
  var BADGE_META = {
    'Mémoire de Tuff retrouvée':        { icon: 'brain'   },
    'Œil du panorama':                  { icon: 'eye'     },
    'Apprenti chimiste de la cascade':  { icon: 'flask'   },
    'Naturaliste en herbe':             { icon: 'binoculars' },
    'Gardien de la Bresque':            { icon: 'frog'    },
    'Explorateur du village':           { icon: 'compass' },
    'Ambassadeur de Sillans':           { icon: 'medal'   },
    'Protecteur en devenir':            { icon: 'shield'  }
  };
  function badgeIcon(label, size) {
    var name = (BADGE_META[label] && BADGE_META[label].icon) || 'medal';
    return ICO(name, size || 30);
  }
  function badgeDesc(label) {
    // Use i18n translations if available, fallback to hardcoded FR
    if (window.badgeDescT) return badgeDescT(label);
    return (BADGE_META[label] && BADGE_META[label].desc) || 'Badge débloqué au cours de ton parcours.';
  }

  /* Attribuer des cailloux + animation flottante */
  function awardCailloux(amount, isFirstTry) {
    if (!amount || amount <= 0) return;
    if (typeof progress.cailloux !== 'number') progress.cailloux = 0;
    if (typeof progress.caillouxTotal !== 'number') progress.caillouxTotal = 0;
    progress.cailloux += amount;
    progress.caillouxTotal += amount;
    saveProgress();
    renderCaillouxBar();

    // Popup flottante "+X 🪨"
    var popup = document.createElement('div');
    popup.className = 'cailloux-gain-popup';
    popup.innerHTML = '+' + amount + ' ' + ICO('stone', 18) + (isFirstTry ? ' ' + ICO('star', 18) : '');
    // Position : centré horizontalement, en haut du contenu visible
    popup.style.cssText = 'left:50%;top:20%;transform:translateX(-50%);';
    document.body.appendChild(popup);
    setTimeout(function () { popup.remove(); }, 1500);
  }

  /* Améliorer la cascade (dépense) */
  function upgradeCascade() {
    if (progress.cailloux < UPGRADE_COST) {
      showToast(t('toast_need_stones', UPGRADE_COST));
      return;
    }
    if (progress.cascadeLevel >= 4) return;
    progress.cailloux -= UPGRADE_COST;
    progress.cascadeLevel++;
    if (progress.cascadeLevel === 4) {
      progress.protecteurBadge = true;
    }
    saveProgress();
    renderAll();
    var lvl = getCascadeLevels()[progress.cascadeLevel];
    showToast(t('toast_cascade_lvl', lvl.name));
    if (window.Mascotte) {
      var main = document.getElementById('mascot-main');
      if (main) Mascotte.celebrate(main);
    }
  }

  /* Part de récompense conservée quand on passe une étape avec un joker (30 %). */
  var JOKER_REWARD_RATE = 0.3;

  function isLastStep(step) {
    var lastId = steps.length ? steps[steps.length - 1].id : 7;
    return step.id === lastId || step.questType === 'village';
  }

  /* Utiliser un joker pour passer une étape (avec confirmation + conséquence) */
  function useJoker(step) {
    // L'étape 1 (pacte) ne peut jamais être passée avec un joker.
    if (step.id === 1 || step.questType === 'pact') {
      showToast(t('toast_joker_pact'));
      return;
    }
    if (!progress.jokers || progress.jokers <= 0) {
      showToast(t('toast_no_joker'));
      return;
    }

    showJokerConfirm(function () {
      // ── Confirmé : on passe l'étape ──
      progress.jokers--;
      if (!progress.jokersUsed) progress.jokersUsed = [];
      if (progress.jokersUsed.indexOf(step.id) === -1) progress.jokersUsed.push(step.id);

      var TOTAL = steps.length || 7;
      if (progress.completedSteps.indexOf(step.id) === -1) progress.completedSteps.push(step.id);
      if (step.id >= progress.currentStep) progress.currentStep = Math.min(step.id + 1, TOTAL + 1);
      if (progress.completedSteps.length === TOTAL) progress.badge = true;

      // Badge d'étape : on ne l'attribue pas si l'étape est « sautée »
      // (la récompense doit être réduite pour que le joker ait un impact).
      var reduced = Math.floor((step.caillouxReward || 0) * JOKER_REWARD_RATE);

      saveProgress();
      renderAll();
      if (reduced > 0) awardCailloux(reduced, false);

      if (isLastStep(step)) {
        // Étape 7 passée au joker → message spécial puis page de fin.
        showToast(t('toast_joker_last'));
        setTimeout(function () { showEndScreen(true); }, 600);
      } else {
        showToast(t('toast_joker_used', step.id, reduced));
        showTab('map');
      }
    });
  }

  /* Petite confirmation custom (hors-ligne, deux choix explicites) */
  function showJokerConfirm(onConfirm) {
    var existing = document.getElementById('joker-confirm');
    if (existing) existing.remove();

    var modal = document.createElement('div');
    modal.id = 'joker-confirm';
    modal.className = 'joker-confirm';
    modal.innerHTML =
      '<div class="jc-overlay"></div>' +
      '<div class="jc-sheet" role="dialog" aria-modal="true">' +
        '<div class="jc-icon">' + ICO('bolt', 32) + '</div>' +
        '<h3 class="jc-title">' + t('joker_modal_title') + '</h3>' +
        '<p class="jc-text">' + t('joker_modal_text') + '</p>' +
        '<div class="jc-actions">' +
          '<button type="button" class="btn btn-primary" id="jc-confirm">' + t('btn_joker_confirm') + '</button>' +
          '<button type="button" class="btn btn-secondary" id="jc-cancel">' + t('btn_joker_cancel') + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    function close() { modal.remove(); }
    modal.querySelector('.jc-overlay').addEventListener('click', close);
    modal.querySelector('#jc-cancel').addEventListener('click', close);
    modal.querySelector('#jc-confirm').addEventListener('click', function () {
      close();
      if (typeof onConfirm === 'function') onConfirm();
    });
  }

  /* Mettre à jour la barre cailloux/jokers en haut de l'écran */
  function renderCaillouxBar() {
    var el = document.getElementById('cailloux-count');
    var jel = document.getElementById('joker-count');
    if (el) el.textContent = progress.cailloux || 0;
    if (jel) jel.textContent = (progress.jokers !== undefined ? progress.jokers : 2);
    // Résumé dans l'onglet progression
    var cs = document.getElementById('cs-cailloux');
    if (cs) cs.textContent = progress.cailloux || 0;
  }

  /* Mettre à jour la carte cascade dans l'onglet progression */
  function renderCascade() {
    var lvl = progress.cascadeLevel || 0;
    var info = getCascadeLevels()[lvl];

    var visual = document.getElementById('cascade-visual');
    var emoji  = document.getElementById('cascade-emoji');
    var name   = document.getElementById('cascade-name');
    var desc   = document.getElementById('cascade-desc');
    var btn    = document.getElementById('btn-upgrade-cascade');
    var badge  = document.getElementById('upgrade-cost-badge');
    var dots   = document.querySelectorAll('#cascade-dots .cl-dot');
    var protEl = document.getElementById('protecteur-container');

    if (!visual) return;

    // Classe de niveau
    visual.className = 'cascade-visual level-' + lvl;
    if (emoji) emoji.innerHTML = EICO(info.emoji, 30);
    if (name)  name.textContent  = info.name;
    if (desc)  desc.textContent  = info.desc;

    // Dots
    dots.forEach(function (d, i) {
      d.classList.toggle('active', i <= lvl);
    });

    // Bouton upgrade
    var maxed = lvl >= 4;
    if (btn) {
      btn.disabled = maxed || (progress.cailloux || 0) < UPGRADE_COST;
      btn.innerHTML = maxed ? t('btn_upgrade_max') + ' ' + ICO('sparkle', 16) : t('btn_upgrade_cascade');
    }
    if (badge) badge.innerHTML = maxed ? '' : UPGRADE_COST + ' ' + ICO('stone', 16);

    // Badge Protecteur
    if (protEl) protEl.style.display = progress.protecteurBadge ? 'block' : 'none';
  }

  /* Une étape est-elle verrouillée ?
     Règle : seule l'étape 1 est ouverte d'emblée. Toutes les autres exigent
     le code de leur panneau (déverrouillage sur place) ou d'être déjà faites.
     → les codes ont une vraie utilité, on ne peut pas enchaîner depuis le canapé. */
  function isStepLocked(id) {
    if (id === 1) return false;
    if (progress.completedSteps.indexOf(id) !== -1) return false;
    if ((progress.unlockedByCode || []).indexOf(id) !== -1) return false;
    return true;
  }

  // ===== NAVIGATION =====
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(function (s) {
      s.classList.remove('active');
    });
    var target = document.getElementById(id);
    if (target) target.classList.add('active');
  }

  function showTab(tabName) {
    // Arrêter la bouche du mascot d'étape si on quitte l'onglet step
    if (tabName !== 'step' && window.Mascotte) {
      var stepStage = document.getElementById('mascot-step');
      if (stepStage) Mascotte.stopTalk(stepStage);
    }

    // Fermer le popup carte quand on quitte la carte
    if (tabName !== 'map') hideMapPopup();

    document.querySelectorAll('.tab-content').forEach(function (t) {
      t.classList.remove('active');
    });
    document.querySelectorAll('.nav-item').forEach(function (n) {
      n.classList.remove('active');
    });
    var tab = document.getElementById('tab-' + tabName);
    if (tab) tab.classList.add('active');
    var navBtn = document.querySelector('[data-tab="' + tabName + '"]');
    if (navBtn) navBtn.classList.add('active');

    // ── Mode carte : verrouille le scroll sur screen-main ──
    var screenMain = document.getElementById('screen-main');
    if (screenMain) {
      if (tabName === 'map') {
        screenMain.classList.add('map-active');
        // Garantit que la page est bien au sommet (cas de retour depuis un autre onglet scrollé)
        window.scrollTo({ top: 0, behavior: 'instant' });
        screenMain.scrollTop = 0;
        // Si une étape vient d'être validée, (re)dessine la carte pour jouer
        // l'animation du tracé maintenant que la carte est visible.
        if (_trailAnimatePending) renderMap();
      } else {
        screenMain.classList.remove('map-active');
      }
    }

    // Animations contextuelles selon l'onglet
    setTimeout(function () { triggerMascotForTab(tabName); }, 80);
  }

  /* Déclenche l'animation adaptée au contexte de l'onglet */
  function triggerMascotForTab(tabName) {
    if (!window.Mascotte) return;
    var count = progress.completedSteps.length;
    var total = steps.length || 14;

    if (tabName === 'home') {
      var mHome = document.getElementById('mascot-main');
      if (!mHome) return;
      if (count === 0)        Mascotte.wave(mHome);       // Accueil : bonjour
      else if (count >= total) Mascotte.celebrate(mHome); // Tout fini : victoire
      else                     Mascotte.think(mHome);     // En cours : réflexion

    } else if (tabName === 'tips') {
      var mTips = document.getElementById('mascot-tips');
      if (!mTips) return;
      if (!mTips.dataset.tufReady) Mascotte.init(mTips, true);
      Mascotte.think(mTips); // Vieux sage donnant des conseils

    } else if (tabName === 'progress') {
      var mProg = document.getElementById('mascot-progress');
      if (!mProg) return;
      if (!mProg.dataset.tufReady) Mascotte.init(mProg, true);
      // Mettre à jour le texte de la bulle progression
      var progText = document.getElementById('progress-mascot-text');
      if (progText) {
        if (count >= total && progress.badge) {
          progText.textContent = t('progress_full_done');
          Mascotte.celebrate(mProg);
        } else if (count > 0) {
          progText.textContent = t('progress_some_done', count, count > 1 ? 's' : '', count > 1 ? 's' : '');
          Mascotte.wave(mProg);
        } else {
          progText.textContent = t('progress_mascot_text');
          Mascotte.think(mProg);
        }
      }

    } else if (tabName === 'map') {
      // La carte est le hub : salut léger à chaque retour
      var mMain = document.getElementById('mascot-main');
      if (mMain && count === 0) Mascotte.wave(mMain); // uniquement au tout début
    }
  }

  // ===== ÉVÉNEMENTS =====
  function setupEventListeners() {
    document.getElementById('btn-start').addEventListener('click', function () {
      // Agiter le bras du héros avant de passer à l'écran suivant
      if (window.Mascotte) {
        var hero = document.getElementById('mascot-hero');
        if (hero) Mascotte.wave(hero);
      }
      showScreen('screen-intro');
      // Afficher le bandeau "reprendre" si progression existante
      if (progress.completedSteps.length > 0) {
        document.getElementById('resume-banner').style.display = 'block';
      }
      // Init + salut de la mascotte dans la bulle d'intro
      setTimeout(function () {
        var introStage = document.getElementById('mascot-intro');
        if (introStage && window.Mascotte) {
          if (!introStage.dataset.tufReady) Mascotte.init(introStage, false);
          setTimeout(function () { Mascotte.wave(introStage); }, 700);
        }
      }, 120);
    });

    document.getElementById('btn-follow-tuf').addEventListener('click', function () {
      showScreen('screen-main');
      showTab('map');
      renderAll();
    });

    document.getElementById('btn-resume').addEventListener('click', function () {
      showScreen('screen-main');
      showTab('map');
      renderAll();
      // Ouvrir l'étape en cours après un court délai (laisse la carte se peuple)
      setTimeout(function () { openStep(progress.currentStep); }, 80);
    });

    // Navigation basse — guard : btn-open-code n'a pas de data-tab, évite showTab(undefined)
    document.querySelectorAll('.nav-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.dataset.tab) showTab(btn.dataset.tab);
      });
    });

    document.getElementById('btn-reset').addEventListener('click', function () {
      if (confirm(t('confirm_reset'))) {
        resetProgress();
      }
    });

    // Bouton amélioration cascade
    document.getElementById('btn-upgrade-cascade').addEventListener('click', upgradeCascade);

    // Bouton Code (nav central)
    document.getElementById('btn-open-code').addEventListener('click', openCodeModal);
    document.getElementById('code-modal-close').addEventListener('click', closeCodeModal);
    document.getElementById('code-modal-overlay').addEventListener('click', closeCodeModal);
    setupCodeModal();
  }

  // ===== MODALE CODE PANNEAU =====

  var codeEntry = ''; // chiffres en cours de saisie

  function openCodeModal() {
    codeEntry = '';
    updateCodeDisplay();
    document.getElementById('code-feedback').textContent = '';
    document.getElementById('code-feedback').className = 'code-feedback';
    document.getElementById('numpad-ok').disabled = true;
    // Réinitialiser le panneau de succès
    var successPanel = document.getElementById('code-success-panel');
    if (successPanel) successPanel.style.display = 'none';
    var numpad = document.querySelector('.numpad');
    if (numpad) numpad.style.display = '';
    var codeDisplay = document.getElementById('code-display');
    if (codeDisplay) codeDisplay.style.display = '';
    var feedbackEl = document.getElementById('code-feedback');
    if (feedbackEl) feedbackEl.style.display = '';
    var codeBubble = document.querySelector('#code-modal .mascot-bubble');
    if (codeBubble) codeBubble.style.display = '';
    var modal = document.getElementById('code-modal');
    modal.style.display = 'flex';
    // Empêcher le scroll du fond
    document.body.style.overflow = 'hidden';
    // Init + animation de réflexion (mascot cherche le code avec toi)
    setTimeout(function () {
      var mascotCode = document.getElementById('mascot-code');
      if (mascotCode && window.Mascotte) {
        if (!mascotCode.dataset.tufReady) Mascotte.init(mascotCode, true);
        Mascotte.think(mascotCode);
      }
    }, 60);
  }

  function closeCodeModal() {
    var modal = document.getElementById('code-modal');
    var sheet = modal.querySelector('.code-modal-sheet');
    // Animation de fermeture
    sheet.style.animation = 'slideDownSheet 0.25s ease forwards';
    setTimeout(function () {
      modal.style.display = 'none';
      sheet.style.animation = '';
      document.body.style.overflow = '';
    }, 230);
  }

  function setupCodeModal() {
    // Chiffres 0–9
    document.querySelectorAll('.numpad-btn[data-num]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (codeEntry.length >= 3) return;
        codeEntry += btn.dataset.num;
        updateCodeDisplay();
        if (codeEntry.length === 3) {
          document.getElementById('numpad-ok').disabled = false;
        }
      });
    });

    // Effacer
    document.getElementById('numpad-del').addEventListener('click', function () {
      if (codeEntry.length === 0) return;
      codeEntry = codeEntry.slice(0, -1);
      updateCodeDisplay();
      document.getElementById('numpad-ok').disabled = true;
      document.getElementById('code-feedback').textContent = '';
      document.getElementById('code-feedback').className = 'code-feedback';
    });

    // Valider
    document.getElementById('numpad-ok').addEventListener('click', function () {
      if (codeEntry.length === 3) {
        validateCode(codeEntry);
      }
    });
  }

  function updateCodeDisplay() {
    for (var i = 0; i < 3; i++) {
      var el = document.getElementById('code-d' + i);
      if (codeEntry[i] !== undefined) {
        el.textContent = codeEntry[i];
        el.classList.add('filled');
        el.classList.remove('active');
      } else {
        el.textContent = '_';
        el.classList.remove('filled', 'active', 'shake');
        if (i === codeEntry.length) {
          el.classList.add('active'); // curseur sur la case suivante
        }
      }
    }
  }

  function validateCode(code) {
    // Chercher l'étape correspondant au code dans les données chargées
    var matchedStep = steps.find(function (s) { return s.code === code; });
    var feedbackEl = document.getElementById('code-feedback');

    if (!matchedStep) {
      // Code invalide — animation shake
      feedbackEl.textContent = t('code_incorrect');
      feedbackEl.className = 'code-feedback error';
      document.querySelectorAll('.code-digit').forEach(function (d) {
        d.classList.add('shake');
        setTimeout(function () { d.classList.remove('shake'); }, 450);
      });
      // Vider après un délai pour laisser retaper
      setTimeout(function () {
        codeEntry = '';
        updateCodeDisplay();
        document.getElementById('numpad-ok').disabled = true;
        feedbackEl.textContent = '';
        feedbackEl.className = 'code-feedback';
      }, 1600);
      return;
    }

    var stepId = matchedStep.id;
    var alreadyCompleted = progress.completedSteps.indexOf(stepId) !== -1;
    var alreadyUnlocked = progress.unlockedByCode.indexOf(stepId) !== -1;

    if (alreadyCompleted) {
      // Montrer le panneau de succès sans re-déverrouiller
      showCodeSuccessPanel(matchedStep, true);
      return;
    }

    // Déverrouiller l'étape (le code est l'unique clé d'accès sur place)
    if (!alreadyUnlocked) {
      progress.unlockedByCode.push(stepId);
      saveProgress();
      // Bonus cailloux pour la découverte du panneau (1re fois seulement)
      awardCailloux(5, false);
    }

    feedbackEl.innerHTML = ICO('unlock', 18) + ' ' + t('code_step_unlocked', stepId) + (alreadyUnlocked ? '' : ' +5 ' + ICO('stone', 16));
    feedbackEl.className = 'code-feedback success';
    // Le Tuf réagit avec surprise à la découverte du code !
    if (window.Mascotte) {
      var main = document.getElementById('mascot-main');
      if (main) Mascotte.surprise(main);
    }
    renderAll();

    setTimeout(function () {
      showCodeSuccessPanel(matchedStep, false);
    }, 900);
  }

  function showCodeSuccessPanel(step, alreadyDone) {
    // Masquer le numpad, l'affichage du code et la bulle intro
    var numpad = document.querySelector('.numpad');
    if (numpad) numpad.style.display = 'none';
    var codeDisplay = document.getElementById('code-display');
    if (codeDisplay) codeDisplay.style.display = 'none';
    var feedbackEl = document.getElementById('code-feedback');
    if (feedbackEl) feedbackEl.style.display = 'none';
    var codeBubble = document.querySelector('#code-modal .mascot-bubble');
    if (codeBubble) codeBubble.style.display = 'none';

    // Remplir le panneau de succès
    document.getElementById('csp-icon').innerHTML = alreadyDone ? ICO('check', 40) : ICO('unlock', 40);
    document.getElementById('csp-title').textContent = t('code_step_label', step.id, step.title);
    document.getElementById('csp-sub').textContent = alreadyDone
      ? t('code_already_done')
      : t('code_validated_sub', '+5');

    // Afficher le panneau
    var successPanel = document.getElementById('code-success-panel');
    if (successPanel) successPanel.style.display = 'flex';

    // Animation surprise ou célébration selon le cas
    var mascotCode = document.getElementById('mascot-code');
    if (mascotCode && window.Mascotte) {
      if (alreadyDone) Mascotte.wave(mascotCode);    // déjà fait : accueil chaleureux
      else             Mascotte.surprise(mascotCode); // nouveau code : surprise !
    }

    // Wiring du bouton "Ouvrir l'étape"
    var btnGo = document.getElementById('btn-code-go');
    if (btnGo) {
      // Cloner pour supprimer les anciens listeners
      var newBtn = btnGo.cloneNode(true);
      btnGo.parentNode.replaceChild(newBtn, btnGo);
      newBtn.addEventListener('click', function () {
        closeCodeModal();
        openStep(step.id);
      });
    }
  }

  // ===== RENDU =====
  function renderAll() {
    renderHomeStepList();
    renderMap();
    renderMapTopbar();
    renderProgressTimeline();
    renderProgressRing();
    renderBadge();
    renderStepBadges();
    updateHomeMascot();
    renderCaillouxBar();
    renderCascade();
  }

  /* Affiche les badges d'étape débloqués dans l'onglet Progression */
  function renderStepBadges() {
    var container = document.getElementById('step-badges-container');
    if (!container) return;
    var badges = progress.badges || [];
    if (!badges.length) {
      container.style.display = 'none';
      container.innerHTML = '';
      return;
    }
    container.style.display = 'block';
    var html = '';
    badges.forEach(function (label) {
      html += '<div class="badge-card badge-card-step">';
      html += '<div class="badge-icon">' + badgeIcon(label) + '</div>';
      html += '<h3>' + sanitize(label) + '</h3>';
      html += '<p>' + sanitize(badgeDesc(label)) + '</p>';
      html += '</div>';
    });
    container.innerHTML = html;
  }

  function renderMapTopbar() {
    var count = progress.completedSteps.length;
    var total = steps.length || 14;

    var countEl = document.getElementById('map-steps-count');
    var totalEl = document.getElementById('map-steps-total');
    if (countEl) countEl.textContent = count;
    if (totalEl) totalEl.textContent = total;

    // Anime l'anneau de progression du topbar (r=16 → circum=100.53)
    var arc = document.getElementById('mtr-arc');
    if (arc) {
      var circ = 2 * Math.PI * 16; // 100.53
      arc.style.strokeDashoffset = circ * (1 - count / total);
    }
  }

  function renderHomeStepList() {
    var container = document.getElementById('home-step-list');
    container.innerHTML = '';

    steps.forEach(function (step) {
      var isCompleted = progress.completedSteps.indexOf(step.id) !== -1;
      // Accessible si : étape 1, complétée, ou déverrouillée par code (cf. isStepLocked)
      var isUnlockedByCode = (progress.unlockedByCode || []).indexOf(step.id) !== -1;
      var isLocked = isStepLocked(step.id);
      var isCurrent = step.id === progress.currentStep && !isCompleted && !isLocked;

      var cls = 'step-item';
      if (isCompleted) cls += ' completed';
      else if (isCurrent) cls += ' current';
      else if (isUnlockedByCode && !isCompleted) cls += ' unlocked-code'; // déverrouillée par code
      else if (isLocked) cls += ' locked';

      var statusIcon = isCompleted ? ICO('check', 22) : isCurrent ? ICO('play', 22) : isUnlockedByCode ? ICO('unlock', 22) : ICO('lock', 22);

      var div = document.createElement('div');
      div.className = cls;
      div.innerHTML =
        '<div class="step-number">' + step.id + '</div>' +
        '<div class="step-info">' +
          '<h3>' + sanitize(step.title) + '</h3>' +
          '<p>' + sanitize(step.theme) + '</p>' +
        '</div>' +
        '<div class="step-status">' + statusIcon + '</div>';

      div.addEventListener('click', function () {
        if (isLocked) {
          showToast(t('toast_scan_first', step.id));
          // Le Tuf penche la tête d'un air pensif
          if (window.Mascotte) {
            var main = document.getElementById('mascot-main');
            if (main) Mascotte.think(main);
          }
        } else {
          openStep(step.id);
        }
      });

      container.appendChild(div);
    });
  }

  /* ─── Injecte les <defs> SVG pour les dégradés des points de carte ─── */
  function ensureMapGradients() {
    var svg = document.getElementById('map-svg');
    if (!svg || svg.querySelector('#mpGradDone')) return;

    var defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');

    var gDefs = [
      { id: 'mpGradDone',    c1: '#a8d4a4', c2: '#85c080' }, // vert barbe — complété
      { id: 'mpGradCurrent', c1: '#d4e85a', c2: '#C1D72E' }, // accent vif — en cours
      { id: 'mpGradGold',    c1: '#C1D72E', c2: '#a3b824' }, // accent — code déverrouillé
      { id: 'mpGradLocked',  c1: '#3d5e40', c2: '#2a4030' }, // vert sombre — verrouillé
      { id: 'mpGradAvail',   c1: '#f9eee9', c2: '#e8dcd5' }  // crème — disponible
    ];

    gDefs.forEach(function (def) {
      var grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      grad.setAttribute('id', def.id);
      grad.setAttribute('x1', '20%'); grad.setAttribute('y1', '0%');
      grad.setAttribute('x2', '80%'); grad.setAttribute('y2', '100%');

      var s1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      s1.setAttribute('offset', '0%');
      s1.setAttribute('stop-color', def.c1);
      grad.appendChild(s1);

      var s2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      s2.setAttribute('offset', '100%');
      s2.setAttribute('stop-color', def.c2);
      grad.appendChild(s2);

      defs.appendChild(grad);
    });

    svg.insertBefore(defs, svg.firstChild);
  }

  /* ─── Crée un élément SVG d'un seul appel ─── */
  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  /* ─── Tracé dynamique du parcours du visiteur ───
     Suit le tracé RÉEL du sentier (mêmes coordonnées que build_map.js, donc
     calé sur le fond de carte). On dessine le chemin du départ jusqu'à
     l'étape validée la plus avancée (là où se trouve le visiteur).
     L'animation de dessin se joue la 1re fois qu'on revient sur la carte
     après avoir validé une étape. ─── */
  var TRAIL_COORDS = [
    [6.1799045,43.5666726],[6.1799595,43.5651335],[6.1822905,43.5647043],[6.1825117,43.5645369],
    [6.1827296,43.5645273],[6.1828122,43.564477],[6.1828089,43.5643885],[6.1826108,43.5643718],
    [6.1818513,43.5642928],[6.1817358,43.5642163],[6.1817391,43.5641014],[6.1821716,43.5637736],
    [6.182299,43.5635251],[6.1825863,43.5633935],[6.1830849,43.5631614],[6.1834745,43.5629939],
    [6.1836825,43.5628025],[6.1836429,43.5627834],[6.1835967,43.5627499],[6.1837057,43.5625068],
    [6.1837981,43.5624422],[6.1841911,43.5624733],[6.1842868,43.5626216],[6.184442,43.5626408],
    [6.184333,43.5626838],[6.1844156,43.5627437],[6.184617,43.5627556],[6.1845345,43.5628848],
    [6.1849604,43.563081],[6.1852741,43.5635237],[6.1854738,43.5634972],[6.1856125,43.5635738],
    [6.1857941,43.5636193],[6.1860153,43.563837],[6.1861474,43.5638753],[6.1862399,43.5638681],
    [6.1863455,43.5640691],[6.1863125,43.5641887],[6.1860847,43.5642007],[6.1859691,43.5641648],
    [6.1859757,43.5642724],[6.1861727,43.5644567],[6.1862321,43.5646026],[6.1861991,43.5646361],
    [6.1858656,43.5645691],[6.1858073,43.5646225],[6.1859097,43.5650148],[6.1858073,43.5650555],
    [6.185662,43.5650459],[6.1851469,43.5648761],[6.1847661,43.5648253],[6.1846439,43.564775],
    [6.1844029,43.5648301],[6.1842464,43.5650709],[6.1836829,43.5653197],[6.1832867,43.5655966],
    [6.183035,43.5660593],[6.1820817,43.5674179],[6.1816275,43.5677826],[6.1817147,43.5680826]
  ];
  // Indice (sur le sentier) le plus proche de chaque étape
  var STEP_TRAIL_IDX = { 1: 0, 2: 14, 3: 23, 4: 27, 5: 29, 6: 56, 7: 59 };
  var _trailXY = null;
  function getTrailXY() {
    if (_trailXY) return _trailXY;
    var W = 1080, H = 1920;
    var lons = TRAIL_COORDS.map(function (c) { return c[0]; });
    var lats = TRAIL_COORDS.map(function (c) { return c[1]; });
    var minLon = Math.min.apply(null, lons), maxLon = Math.max.apply(null, lons);
    var minLat = Math.min.apply(null, lats), maxLat = Math.max.apply(null, lats);
    var mLon = (maxLon - minLon) * 0.28, mLat = (maxLat - minLat) * 0.28;
    var LON0 = minLon - mLon, LON1 = maxLon + mLon, LAT0 = minLat - mLat, LAT1 = maxLat + mLat;
    _trailXY = TRAIL_COORDS.map(function (c) {
      return [(c[0] - LON0) / (LON1 - LON0) * W, (LAT1 - c[1]) / (LAT1 - LAT0) * H];
    });
    return _trailXY;
  }

  // true quand une étape vient d'être validée → anime le tracé au prochain affichage carte
  var _trailAnimatePending = false;
  function mapTabActive() {
    var t = document.getElementById('tab-map');
    return !!(t && t.classList.contains('active'));
  }

  function drawVisitorTrail(g) {
    var completed = progress.completedSteps || [];
    var furthest = -1;
    completed.forEach(function (id) {
      var ix = STEP_TRAIL_IDX[id];
      if (ix != null && ix > furthest) furthest = ix;
    });
    if (furthest < 1) return; // pas encore de segment à tracer

    var xy = getTrailXY();
    if (furthest > xy.length - 1) furthest = xy.length - 1;

    var d = 'M ' + xy[0][0].toFixed(1) + ' ' + xy[0][1].toFixed(1);
    for (var i = 1; i <= furthest; i++) d += ' L ' + xy[i][0].toFixed(1) + ' ' + xy[i][1].toFixed(1);

    // Halo doux sous le tracé
    g.appendChild(svgEl('path', {
      'd': d, 'fill': 'none', 'stroke': 'rgba(193,215,46,0.22)',
      'stroke-width': '30', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
    // Tracé principal (suit le sentier)
    var trail = svgEl('path', {
      'd': d, 'fill': 'none', 'stroke': 'url(#mtrGrad)',
      'stroke-width': '13', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      'class': 'map-trail'
    });
    g.appendChild(trail);

    // Anime le dessin seulement si on revient sur la carte après une validation
    if (_trailAnimatePending && mapTabActive()) {
      _trailAnimatePending = false;
      var len = 0;
      try { len = trail.getTotalLength(); } catch (e) { len = 0; }
      if (len > 0) {
        trail.setAttribute('stroke-dasharray', len);
        trail.setAttribute('stroke-dashoffset', len);
        trail.appendChild(svgEl('animate', {
          'attributeName': 'stroke-dashoffset',
          'from': len, 'to': '0', 'dur': '1.8s',
          'begin': '0s', 'fill': 'freeze', 'calcMode': 'spline',
          'keyTimes': '0;1', 'keySplines': '0.33 0 0.2 1'
        }));
      }
    }
  }

  /* ─── Rendu complet de la carte ─── */
  function renderMap() {
    var g = document.getElementById('map-points');
    if (!g) return;
    g.innerHTML = '';
    ensureMapGradients();

    // Tracé dynamique du parcours du visiteur (relie les étapes validées)
    drawVisitorTrail(g);

    // Ferme le popup si on ré-affiche la carte
    hideMapPopup();

    // Fermeture popup en cliquant sur le fond de la carte
    var svg = document.getElementById('map-svg');
    if (svg && !svg._popupListenerAdded) {
      svg.addEventListener('click', function () { hideMapPopup(); });
      svg._popupListenerAdded = true;
    }

    mapPositions.forEach(function (pos) {
      var step = steps.find(function (s) { return s.id === pos.id; });
      if (!step) return;

      var isCompleted  = progress.completedSteps.indexOf(pos.id) !== -1;
      var isUnlocked   = (progress.unlockedByCode || []).indexOf(pos.id) !== -1;
      var isLocked     = isStepLocked(pos.id);
      var isCurrent    = (pos.id === progress.currentStep) && !isCompleted && !isLocked;

      // ── Tailles en unités SVG (viewBox 1080×1920, écran ≈ 375px → scale ≈ 0.347) ──
      // r=62 → ~21.5px visuel | r=70 → ~24.3px | r=50 → ~17.4px
      var R     = isCurrent ? 70 : isCompleted ? 62 : isLocked ? 50 : 58;
      var Rhalo = isCurrent ? 98 : isCompleted ? 86 : isLocked ? 0  : 80;
      var gradId = isCompleted ? 'mpGradDone' : isCurrent ? 'mpGradCurrent'
                 : isUnlocked  ? 'mpGradGold' : isLocked  ? 'mpGradLocked' : 'mpGradAvail';

      var group = svgEl('g', {
        'class': 'map-point mp-' + (isCurrent ? 'current' : isCompleted ? 'done' : isLocked ? 'locked' : 'avail'),
        'transform': 'translate(' + pos.x + ',' + pos.y + ')',
        'data-id': String(pos.id)
      });

      // 1. Anneau de pulse animé (étape en cours uniquement)
      if (isCurrent) {
        var pulse = svgEl('circle', { 'r': '98', 'fill': '#C1D72E', 'fill-opacity': '0.18' });
        var a1 = svgEl('animate', {
          'attributeName': 'r', 'values': '84;140;84', 'dur': '2.4s', 'repeatCount': 'indefinite'
        });
        var a2 = svgEl('animate', {
          'attributeName': 'fill-opacity', 'values': '0.22;0.04;0.22', 'dur': '2.4s', 'repeatCount': 'indefinite'
        });
        pulse.appendChild(a1);
        pulse.appendChild(a2);
        group.appendChild(pulse);
      }

      // 2. Halo doux
      if (Rhalo > 0) {
        var haloColor = isCompleted ? 'rgba(133,192,128,0.25)' : isCurrent ? 'rgba(193,215,46,0.28)'
                      : isUnlocked  ? 'rgba(193,215,46,0.22)' : 'rgba(249,238,233,0.12)';
        group.appendChild(svgEl('circle', { 'r': String(Rhalo), 'fill': haloColor }));
      }

      // 3. Ombre portée
      group.appendChild(svgEl('circle', {
        'r': String(R + 4), 'fill': 'rgba(0,0,0,0.22)',
        'transform': 'translate(0,' + (R * 0.15) + ')'
      }));

      // 4. Cercle principal avec dégradé DA
      var strokeColor = isLocked    ? 'rgba(249,238,233,0.18)'
                      : isCompleted ? 'rgba(249,238,233,0.90)'
                      : isCurrent   ? '#1E3C20'
                      :               'rgba(249,238,233,0.90)';
      var mainCircle = svgEl('circle', {
        'r': String(R), 'fill': 'url(#' + gradId + ')', 'class': 'map-point-circle',
        'stroke': strokeColor,
        'stroke-width': isCurrent ? '8' : '5'
      });
      group.appendChild(mainCircle);

      // 5. Numéro ou coche — centré exactement dans le cercle
      var numFontSize = isCurrent ? '64' : isCompleted ? '56' : '54';
      var numText     = isCompleted ? '✓' : String(pos.id);
      var numColor    = isLocked ? 'rgba(249,238,233,0.40)' : '#1E3C20';
      var numEl = svgEl('text', {
        'class': 'map-point-text',
        'font-size': numFontSize,
        'x': '0',
        'y': '0',
        'fill': numColor,
        'font-family': "'Londrina Solid', 'Impact', sans-serif",
        'font-weight': '900',
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        'alignment-baseline': 'central'
      });
      numEl.textContent = numText;
      group.appendChild(numEl);

      // 6. Pastille titre — uniquement pour l'étape EN COURS (lisibilité :
      //    les autres étapes n'affichent que leur numéro/coche pour éviter
      //    le chevauchement des libellés). Le nom complet s'affiche au tap (popup).
      if (isCurrent) {
        var title14 = pos.label || (step.title.length > 14 ? step.title.substring(0, 13) + '…' : step.title);
        var pillW   = 290, pillH = 66, pillRx = 33;
        var pillY   = R + 14;
        var textY   = pillY + pillH / 2;

        var pillBg = isCurrent   ? 'rgba(30,60,32,0.96)'
                   : isCompleted ? 'rgba(133,192,128,0.92)'
                   : isUnlocked  ? 'rgba(30,60,32,0.94)'
                   :               'rgba(30,60,32,0.88)';
        var pillStroke = isCurrent   ? '#C1D72E'
                       : isCompleted ? 'rgba(249,238,233,0.60)'
                       : isUnlocked  ? '#C1D72E'
                       :               'rgba(193,215,46,0.40)';
        var pillTextColor = isCompleted ? '#1E3C20' : '#f9eee9';

        group.appendChild(svgEl('rect', {
          'x': String(-pillW / 2), 'y': String(pillY),
          'width': String(pillW), 'height': String(pillH), 'rx': String(pillRx),
          'fill': pillBg, 'stroke': pillStroke, 'stroke-width': '3'
        }));

        var labelEl = svgEl('text', {
          'class': 'map-point-label',
          'font-size': '34',
          'y': String(textY),
          'fill': pillTextColor,
          'font-family': "'Londrina Solid', 'Impact', sans-serif",
          'font-weight': '400',
          'text-anchor': 'middle'
        });
        labelEl.textContent = title14;
        group.appendChild(labelEl);
      }

      // ── Interaction : tap → popup (ne pas propager au SVG) ──
      group.addEventListener('click', function (e) {
        e.stopPropagation();
        showMapPopup(pos.id, pos.x, pos.y);
      });

      g.appendChild(group);
    });
  }

  /* ─── Affiche le popup d'une étape sur la carte ─── */
  function showMapPopup(stepId, svgX, svgY) {
    var popup = document.getElementById('map-step-popup');
    var step  = steps.find(function (s) { return s.id === stepId; });
    if (!step || !popup) return;

    var isCompleted = progress.completedSteps.indexOf(stepId) !== -1;
    var isUnlocked  = (progress.unlockedByCode || []).indexOf(stepId) !== -1;
    var isLocked    = isStepLocked(stepId);
    var isCurrent   = (stepId === progress.currentStep) && !isCompleted && !isLocked;

    // Remplir le contenu
    var numBadge = document.getElementById('msp-popup-num');
    numBadge.textContent = stepId;
    numBadge.className   = 'msp-num-badge' + (isCompleted ? ' done' : isCurrent ? '' : isUnlocked ? ' gold' : ' locked');

    document.getElementById('msp-popup-title').textContent = step.title;
    document.getElementById('msp-popup-theme').textContent = step.theme;
    document.getElementById('msp-popup-status').innerHTML =
      isCompleted ? ICO('check', 22) : isCurrent ? ICO('play', 22) : isUnlocked ? ICO('unlock', 22) : ICO('lock', 22);

    var btn = document.getElementById('msp-btn');
    // Clone pour supprimer les anciens listeners
    var newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);

    if (isLocked) {
      newBtn.className = 'btn msp-cta locked';
      newBtn.innerHTML = ICO('key', 18) + ' ' + t('msp_locked');
      newBtn.disabled = true;
    } else {
      newBtn.className = 'btn btn-primary msp-cta';
      newBtn.textContent = isCompleted ? t('msp_cta_review') : t('msp_cta_open');
      newBtn.disabled = false;
      newBtn.addEventListener('click', function () {
        hideMapPopup();
        openStep(stepId);
      });
    }

    // Positionner le popup par rapport au point SVG
    positionMapPopup(popup, svgX, svgY);
    popup.style.display = 'flex';
  }

  /* ─── Positionne le popup en coordonnées relatives au map-container ─── */
  function positionMapPopup(popup, svgX, svgY) {
    var svg       = document.getElementById('map-svg');
    var container = document.getElementById('map-container');
    if (!svg || !container) return;

    try {
      // Convertit les coords SVG en coords écran via CTM
      var pt = svg.createSVGPoint();
      pt.x = svgX; pt.y = svgY;
      var screen = pt.matrixTransform(svg.getScreenCTM());

      var cRect   = container.getBoundingClientRect();
      var relX    = screen.x - cRect.left;
      var relY    = screen.y - cRect.top + container.scrollTop;

      // Largeur du popup (min 240, max container-32)
      var popW    = Math.min(Math.max(cRect.width - 32, 240), 360);
      // Centre horizontalement, clamp dans le container
      var leftPos = Math.max(16, Math.min(relX - popW / 2, cRect.width - popW - 16));
      // Place au-dessus du point (popup ~145px de haut), sinon en-dessous
      var estimH  = 145;
      var topPos  = relY - estimH - 24;
      if (topPos < container.scrollTop + 12) {
        topPos = relY + 90; // en-dessous si trop proche du bord haut
      }

      popup.style.left  = leftPos + 'px';
      popup.style.top   = topPos  + 'px';
      popup.style.width = popW    + 'px';
    } catch (e) {
      // Fallback centré en bas de la zone visible
      popup.style.left   = '16px';
      popup.style.right  = '16px';
      popup.style.width  = '';
      popup.style.top    = (container.scrollTop + container.clientHeight - 160) + 'px';
    }
  }

  /* ─── Masque le popup carte ─── */
  function hideMapPopup() {
    var popup = document.getElementById('map-step-popup');
    if (popup) popup.style.display = 'none';
  }

  /* ─── Interactivité carte : pinch-zoom, pan, double-tap, molette, boutons ─── */
  function setupMapInteractions() {
    var container = document.getElementById('map-container');
    var pan = document.getElementById('map-pan');
    if (!container || !pan || container._mapInteractive) return;
    container._mapInteractive = true;

    var scale = 1, tx = 0, ty = 0;
    var MIN = 1, MAX = 6;
    var pointers = {};
    var lastDist = 0, lastMid = null;
    var startSingle = null, moved = 0, panEndedAt = 0;

    function rect() { return container.getBoundingClientRect(); }
    function apply(animate) {
      pan.style.transition = animate ? 'transform 0.22s ease-out' : 'none';
      pan.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + scale.toFixed(4) + ')';
      var rb = document.getElementById('map-zoom-reset');
      if (rb) rb.style.opacity = scale > 1.02 ? '1' : '0.45';
    }
    function clamp() {
      var r = rect();
      scale = Math.max(MIN, Math.min(MAX, scale));
      if (scale <= 1) { tx = 0; ty = 0; return; }
      var minTx = r.width * (1 - scale), minTy = r.height * (1 - scale);
      tx = Math.max(minTx, Math.min(0, tx));
      ty = Math.max(minTy, Math.min(0, ty));
    }
    function zoomAt(cx, cy, ns, animate) {
      var r = rect(), fx = cx - r.left, fy = cy - r.top, s0 = scale;
      ns = Math.max(MIN, Math.min(MAX, ns));
      tx = fx - (fx - tx) * (ns / s0);
      ty = fy - (fy - ty) * (ns / s0);
      scale = ns; clamp(); apply(animate);
    }
    function reset() { scale = 1; tx = 0; ty = 0; apply(true); }

    function ids() { return Object.keys(pointers); }
    function vals() { return ids().map(function (k) { return pointers[k]; }); }
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

    container.addEventListener('pointerdown', function (e) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = ids().length;
      if (n === 1) { startSingle = { x: e.clientX, y: e.clientY, tx: tx, ty: ty }; moved = 0; }
      else if (n === 2) { var p = vals(); lastDist = dist(p[0], p[1]); lastMid = mid(p[0], p[1]); }
    });

    container.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = ids().length;
      if (n === 1 && startSingle) {
        if (scale <= 1) return;                 // rien à déplacer
        var dx = e.clientX - startSingle.x, dy = e.clientY - startSingle.y;
        moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
        if (moved > 8) hideMapPopup();
        tx = startSingle.tx + dx; ty = startSingle.ty + dy;
        clamp(); apply(false); e.preventDefault();
      } else if (n >= 2) {
        var p = vals(), d = dist(p[0], p[1]), m = mid(p[0], p[1]);
        if (lastDist > 0) {
          var r = rect(), fx = m.x - r.left, fy = m.y - r.top, s0 = scale;
          var ns = Math.max(MIN, Math.min(MAX, scale * (d / lastDist)));
          tx = fx - (fx - tx) * (ns / s0);
          ty = fy - (fy - ty) * (ns / s0);
          if (lastMid) { tx += (m.x - lastMid.x); ty += (m.y - lastMid.y); }
          scale = ns; clamp(); apply(false);
        }
        lastDist = d; lastMid = m; moved = 999;
        hideMapPopup(); e.preventDefault();
      }
    });

    function up(e) {
      if (!pointers[e.pointerId]) return;
      var wasSingle = ids().length === 1;
      delete pointers[e.pointerId];
      var remaining = ids();
      if (remaining.length < 2) { lastDist = 0; lastMid = null; }
      if (remaining.length === 1) {
        var p = pointers[remaining[0]];
        startSingle = { x: p.x, y: p.y, tx: tx, ty: ty }; moved = 0;
      }
      if (remaining.length === 0) {
        if (moved > 10) { panEndedAt = Date.now(); }   // c'était un déplacement → ignore le clic
        else if (wasSingle) {                          // tap simple → double-tap ?
          var now = Date.now();
          if (now - (up._lastTap || 0) < 300) {
            if (scale > 1.05) reset(); else zoomAt(e.clientX, e.clientY, 2.6, true);
            up._lastTap = 0;
          } else { up._lastTap = now; }
        }
        startSingle = null;
      }
    }
    container.addEventListener('pointerup', up);
    container.addEventListener('pointercancel', up);

    // Empêche l'ouverture d'un popup juste après un déplacement/pinch
    container.addEventListener('click', function (e) {
      if (Date.now() - panEndedAt < 350) { e.stopPropagation(); e.preventDefault(); }
    }, true);

    // Molette (desktop)
    container.addEventListener('wheel', function (e) {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), false);
    }, { passive: false });

    // Boutons +/−/recentrer
    function centerZoom(ns) { var r = rect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, ns, true); }
    var zin = document.getElementById('map-zoom-in');
    var zout = document.getElementById('map-zoom-out');
    var zres = document.getElementById('map-zoom-reset');
    if (zin) zin.addEventListener('click', function () { centerZoom(scale * 1.5); });
    if (zout) zout.addEventListener('click', function () { centerZoom(scale / 1.5); });
    if (zres) zres.addEventListener('click', reset);

    apply(false);
  }

  function renderProgressRing() {
    var count = progress.completedSteps.length;
    var total = steps.length || 14;
    var fraction = count / total;
    var circumference = 2 * Math.PI * 52; // r=52
    var offset = circumference * (1 - fraction);

    document.getElementById('progress-ring-fill').style.strokeDashoffset = offset;
    document.getElementById('progress-ring-text').textContent = count + '/' + total;

    var detail = document.getElementById('progress-detail');
    if (count === 0) {
      detail.textContent = t('progress_detail_none');
    } else if (count < total) {
      var rem = total - count;
      detail.textContent = t('progress_detail_some', rem, rem > 1 ? 's' : '');
    } else {
      detail.textContent = t('progress_detail_done');
    }
  }

  function renderProgressTimeline() {
    var container = document.getElementById('progress-timeline');
    container.innerHTML = '';

    steps.forEach(function (step, idx) {
      var isCompleted = progress.completedSteps.indexOf(step.id) !== -1;
      var isCurrent = step.id === progress.currentStep && !isCompleted;

      var cls = 'timeline-item';
      if (isCompleted) cls += ' completed';
      else if (isCurrent) cls += ' current';

      var statusLabel = isCompleted ? '<span class="timeline-status done">Terminée</span>'
        : isCurrent ? '<span class="timeline-status active">En cours</span>'
        : '<span class="timeline-status locked">Verrouillée</span>';

      var div = document.createElement('div');
      div.className = cls;
      div.innerHTML =
        '<div class="timeline-line">' +
          '<div class="timeline-dot"></div>' +
          (idx < steps.length - 1 ? '<div class="timeline-connector"></div>' : '') +
        '</div>' +
        '<div class="timeline-card">' +
          '<h3>Étape ' + step.id + ' — ' + sanitize(step.title) + '</h3>' +
          '<p>' + sanitize(step.theme) + '</p>' +
          statusLabel +
        '</div>';

      container.appendChild(div);
    });
  }

  function renderBadge() {
    var container = document.getElementById('badge-container');
    if (progress.badge) {
      container.style.display = 'block';
    } else {
      container.style.display = 'none';
    }
  }

  function updateHomeMascot() {
    var text = document.getElementById('home-mascot-text');
    var count = progress.completedSteps.length;
    var total14 = steps.length || 14;
    if (count === 0) {
      text.textContent = t('home_mascot_default');
    } else if (count < total14) {
      var remain = total14 - count;
      text.textContent = t('home_mascot_progress', count, count > 1 ? 's' : '', count > 1 ? 's' : '', remain);
    } else {
      text.textContent = t('home_mascot_done', total14);
    }
  }

  // ===== ÉTAPES =====
  function openStep(id) {
    // Nettoyer l'overlay vidéo naturaliste si une précédente étape en avait un
    var existingOverlay = document.getElementById('nat-video-overlay');
    if (existingOverlay) existingOverlay.remove();
    showTab('step');
    _stepFirstTry = true; // réinitialiser pour chaque nouvelle étape
    var step = steps.find(function (s) { return s.id === id; });
    if (!step) return;

    var isCompleted = progress.completedSteps.indexOf(id) !== -1;
    var isUnlockedByCode = (progress.unlockedByCode || []).indexOf(id) !== -1;
    var isLocked = isStepLocked(id);

    var container = document.getElementById('step-content');

    if (isLocked) {
      container.innerHTML =
        '<button class="btn-back-map" id="btn-back-map">' + t('btn_back_map') + '</button>' +
        '<div class="locked-message">' +
          '<div class="locked-icon">' + ICO('lock', 40) + '</div>' +
          '<p>' + t('step_locked_msg') + '</p>' +
          '<button class="btn btn-primary locked-code-btn" id="btn-locked-open-code">' +
            ICO('key', 18) + ' ' + t('step_enter_code_btn', id) +
          '</button>' +
        '</div>';
      var bkLocked = document.getElementById('btn-back-map');
      if (bkLocked) bkLocked.addEventListener('click', function () { showTab('map'); });
      var btnLockedCode = document.getElementById('btn-locked-open-code');
      if (btnLockedCode) btnLockedCode.addEventListener('click', openCodeModal);
      return;
    }

    var html = '<div class="step-view">';
    // Bouton retour
    html += '<button class="btn-back-map" id="btn-back-map">' + t('btn_back_map') + '</button>';
    html += '<span class="step-badge">' + t('step_badge_label', step.id, steps.length || 14) + '</span>';
    html += '<h2>' + sanitize(step.title) + '</h2>';

    // Bulle mascotte — stage animé (id mascot-step, réinitialisé à chaque étape)
    html += '<div class="mascot-bubble mb-1">';
    html += '<div class="mascotte-stage mascotte-small" id="mascot-step"></div>';
    html += '<div class="bubble"><p>' + sanitize(step.mascotText) + '</p></div>';
    html += '</div>';

    // Contenu pédagogique
    html += '<div class="step-content-text">' + sanitize(step.content) + '</div>';

    // L'étape "village" garde toujours son carnet interactif (même validée)
    var isVillage = step.questType === 'village';

    if (isCompleted && !isVillage) {
      html += '<div class="success-message">';
      html += '<div class="success-icon">' + ICO('check', 40) + '</div>';
      html += '<p>' + sanitize(step.successMessage) + '</p>';
      html += '<button class="btn" onclick="window.__backToMap()">' + t('btn_back_map') + '</button>';
      html += '</div>';
    } else {
      // Quête
      html += '<div class="quest-container">';
      html += '<h3>' + sanitize(step.question) + '</h3>';
      html += renderQuest(step);
      html += '</div>';
      // Bouton joker : disponible sur toutes les étapes SAUF le pacte (étape 1).
      // L'étape village (7) y a droit (avec message de fin spécifique).
      if (step.questType !== 'pact' && !isCompleted) {
        var jokersLeft = progress.jokers !== undefined ? progress.jokers : 2;
        html += '<div class="joker-zone">';
        html += '<button class="btn-joker" id="btn-joker"' + (jokersLeft <= 0 ? ' disabled' : '') + '>';
        html += ICO('bolt', 18) + ' ' + t('joker_btn', jokersLeft, jokersLeft > 1 ? 's' : '');
        html += '</button>';
        html += '</div>';
      }
      html += '<div id="quest-result"></div>';
    }

    html += '</div>';
    container.innerHTML = html;

    // Initialiser et animer le mascot de l'étape
    if (window.Mascotte) {
      var stepStage = document.getElementById('mascot-step');
      if (stepStage) {
        Mascotte.init(stepStage, true); // skipEntrance pour une apparition immédiate
        // Démarrer la "parole" si l'étape n'est pas encore complétée
        if (!isCompleted) {
          setTimeout(function () {
            if (document.getElementById('mascot-step') === stepStage) {
              Mascotte.startTalk(stepStage);
            }
          }, 350);
        }
      }
      // Mettre à jour les éventuels avatars face restants
      Mascotte.upgradeAvatars();
    }

    // Bouton retour à la carte (toujours présent dans step-view)
    var backBtn = document.getElementById('btn-back-map');
    if (backBtn) {
      backBtn.addEventListener('click', function () { showTab('map'); });
    }

    if (!isCompleted || isVillage) {
      attachQuestListeners(step);
      // Listener joker (pas pour le pacte)
      if (step.questType !== 'pact') {
        var jokerBtn = document.getElementById('btn-joker');
        if (jokerBtn) {
          jokerBtn.addEventListener('click', function () { useJoker(step); });
        }
      }
    }
  }

  window.__goToStep = function (id) {
    openStep(id);
  };

  window.__backToMap = function () {
    showTab('map');
  };

  // ===== PAGE DE FIN DU PARCOURS =====
  // Barème : total max théorique = 155 cailloux (toutes étapes réussies, sans joker).
  var CAILLOUX_MAX = 155;
  function getProtectionLevels() {
    return [
      { min: 0,   tuff: t('prot_0') },
      { min: 41,  tuff: t('prot_1') },
      { min: 81,  tuff: t('prot_2') },
      { min: 121, tuff: t('prot_3') }
    ];
  }
  var PROTECTION_LEVELS = null; // use getProtectionLevels()
  function protectionLevel(total) {
    var levels = getProtectionLevels();
    var lvl = 0;
    for (var i = 0; i < levels.length; i++) {
      if (total >= levels[i].min) lvl = i;
    }
    return lvl;
  }

  function showEndScreen(viaJoker) {
    var total = progress.caillouxTotal || 0;
    var pct = Math.max(0, Math.min(100, Math.round(total / CAILLOUX_MAX * 100)));
    var lvl = protectionLevel(total);
    var jokersUsed = (progress.jokersUsed || []).length;
    var badges = (progress.badges || []);

    var c = document.getElementById('end-content');
    if (!c) return;

    var html = '';
    html += '<div class="mascotte-stage mascotte-hero" id="mascot-end" aria-label="Tuff, fier de toi"></div>';
    html += '<h1 class="end-title">' + sanitize(t('end_title')) + '</h1>';
    html += '<p class="end-status">' + t('end_status') + '</p>';
    html += '<p class="end-sub">' + sanitize(t('end_sub')) + '</p>';

    // ── Jauge Protection de la cascade ──
    html += '<div class="end-gauge-card prot-level-' + lvl + '">';
    html += '<div class="end-gauge-head"><span class="end-gauge-name">' + t('end_gauge_title') + '</span><span class="end-gauge-pct">' + pct + '%</span></div>';
    html += '<div class="end-gauge"><div class="end-gauge-fill" style="width:' + pct + '%"></div></div>';
    html += '<p class="end-gauge-tuff">' + sanitize(getProtectionLevels()[lvl].tuff) + '</p>';
    html += '<p class="end-gauge-explain">' + sanitize(t('end_gauge_explain')) + '</p>';
    html += '</div>';

    // ── Récapitulatif ──
    html += '<div class="end-recap">';
    html += '<div class="end-recap-item"><span class="end-recap-val">' + total + '</span><span class="end-recap-lbl">' + ICO('stone', 16) + ' ' + t('end_recap_stones') + '</span></div>';
    html += '<div class="end-recap-item"><span class="end-recap-val">' + jokersUsed + '</span><span class="end-recap-lbl">' + ICO('bolt', 16) + ' ' + t('end_recap_jokers') + '</span></div>';
    html += '<div class="end-recap-item"><span class="end-recap-val">' + badges.length + '</span><span class="end-recap-lbl">' + ICO('medal', 16) + ' ' + t('end_recap_badges') + '</span></div>';
    html += '</div>';

    if (badges.length) {
      html += '<div class="end-badges">';
      badges.forEach(function (b) {
        var displayName = (window.badgeNameT ? badgeNameT(b) : b);
        html += '<span class="end-badge-chip">' + badgeIcon(b, 18) + ' ' + sanitize(displayName) + '</span>';
      });
      html += '</div>';
    }

    // ── Message si jokers utilisés ──
    if (jokersUsed > 0) {
      html += '<p class="end-joker-note">' + sanitize(t('end_joker_note', jokersUsed, jokersUsed > 1 ? 's' : '')) + '</p>';
    }

    // ── Mot final de Tuff ──
    html += '<div class="end-tuff-final"><p>' + sanitize(t('end_tuff_msg')) + '</p></div>';

    // ── Boutons ──
    html += '<div class="end-actions">';
    html += '<button class="btn btn-primary" id="end-map">' + t('btn_end_map') + '</button>';
    html += '<button class="btn btn-secondary" id="end-badges">' + t('btn_end_badges') + '</button>';
    html += '<button class="btn btn-secondary" id="end-restart">' + t('btn_end_restart') + '</button>';
    html += '</div>';

    c.innerHTML = html;
    showScreen('screen-end');
    window.scrollTo({ top: 0, behavior: 'instant' });

    // Tuff joyeux
    if (window.Mascotte) {
      var mEnd = document.getElementById('mascot-end');
      if (mEnd) { Mascotte.init(mEnd, true); setTimeout(function () { Mascotte.celebrate(mEnd); }, 450); }
    }

    document.getElementById('end-map').addEventListener('click', function () {
      showScreen('screen-main'); showTab('map');
    });
    document.getElementById('end-badges').addEventListener('click', function () {
      showScreen('screen-main'); showTab('progress');
    });
    document.getElementById('end-restart').addEventListener('click', function () {
      if (confirm(t('confirm_restart'))) {
        resetProgress();
        showScreen('screen-main'); showTab('map');
      }
    });
  }

  function renderQuest(step) {
    switch (step.questType) {
      case 'quiz':       return renderQuiz(step);
      case 'order':      return renderOrder(step);
      case 'find':       return renderFind(step);
      case 'match':      return renderMatch(step);
      case 'oath':       return renderOath(step);
      case 'photo':      return renderPhoto(step);
      case 'timeline':   return renderTimeline(step);
      case 'map-zone':   return renderMapZone(step);
      case 'trash':      return renderTrash(step);
      case 'multi-find': return renderMultiFind(step);
      case 'rebuild':    return renderRebuild(step);
      case 'observe':    return renderObserve(step);
      case 'lab':        return renderLab(step);
      case 'ecosystem':   return renderEcosystem(step);
      case 'village':     return renderVillage(step);
      case 'pact':        return renderPact(step);
      case 'crossword':   return renderCrossword(step);
      default: return '';
    }
  }

  // ----- Quiz -----
  function renderQuiz(step) {
    var html = '';
    step.answers.forEach(function (answer, i) {
      html += '<button class="quiz-option" data-answer="' + sanitize(answer) + '" data-index="' + i + '">' + sanitize(answer) + '</button>';
    });
    return html;
  }

  // ----- Ordre -----
  function renderOrder(step) {
    var html = '<p style="font-size:0.85rem;color:#4A5A3A;margin-bottom:0.8rem;">Touche les éléments dans le bon ordre :</p>';
    html += '<div class="order-list" id="order-list">';
    // Mélanger les réponses
    var shuffled = step.answers.map(function (a, i) { return { text: a, origIndex: i }; });
    shuffle(shuffled);
    shuffled.forEach(function (item) {
      html += '<div class="order-item" data-orig="' + item.origIndex + '">';
      html += '<div class="order-num">?</div>';
      html += '<span>' + sanitize(item.text) + '</span>';
      html += '</div>';
    });
    html += '</div>';
    html += '<button class="btn btn-primary btn-small" id="btn-validate-order" disabled>' + t('btn_validate_order') + '</button>';
    return html;
  }

  // ----- Trouver -----
  function renderFind(step) {
    var html = '<div class="find-grid">';
    step.answers.forEach(function (item, i) {
      html += '<div class="find-option" data-index="' + i + '" data-correct="' + item.correct + '">';
      html += '<div class="find-emoji">' + item.emoji + '</div>';
      html += '<div class="find-name">' + sanitize(item.name) + '</div>';
      html += '</div>';
    });
    html += '</div>';
    return html;
  }

  // ----- Match -----
  function renderMatch(step) {
    var html = '<div class="match-container" id="match-container">';
    step.pairs.forEach(function (pair, i) {
      html += '<div class="match-row">';
      html += '<div class="match-item">' + sanitize(pair.item) + '</div>';
      html += '<div class="match-arrow">→</div>';
      html += '<div class="match-target" data-index="' + i + '" data-expected="' + sanitize(pair.match) + '">?</div>';
      html += '</div>';
    });
    html += '<div class="match-options" id="match-options">';
    var shuffledMatches = step.pairs.map(function (p) { return p.match; });
    shuffle(shuffledMatches);
    shuffledMatches.forEach(function (m) {
      html += '<button class="match-option-btn" data-value="' + sanitize(m) + '">' + sanitize(m) + '</button>';
    });
    html += '</div>';
    html += '</div>';
    html += '<button class="btn btn-primary btn-small" id="btn-validate-match" disabled>' + t('btn_validate') + '</button>';
    return html;
  }

  // ----- Serment -----
  function renderOath(step) {
    var html = '<div class="oath-list" id="oath-list">';
    step.rules.forEach(function (rule, i) {
      html += '<div class="oath-item" data-index="' + i + '">';
      html += '<div class="oath-checkbox"></div>';
      html += '<span>' + sanitize(rule) + '</span>';
      html += '</div>';
    });
    html += '</div>';
    html += '<button class="btn btn-primary" id="btn-validate-oath" disabled>' + t('btn_validate_oath') + '</button>';
    return html;
  }

  // ----- Photo -----
  function renderPhoto(step) {
    var tag = sanitize(step.hashtag || '#JeProtegeSillans');
    var instr = sanitize(step.photoInstruction || 'Prends une photo pour immortaliser ton engagement.');
    var html = '<div class="photo-quest">';
    html += '<div class="photo-hashtag">' + tag + '</div>';
    html += '<p class="photo-instruction">' + instr + '</p>';
    html += '<label class="photo-capture-btn" for="photo-input">' + ICO('camera', 18) + ' Prendre une photo</label>';
    html += '<input type="file" id="photo-input" accept="image/*" capture="environment" style="display:none">';
    html += '<div class="photo-preview-wrap" id="photo-preview-wrap">';
    html += '<img id="photo-preview-img" src="" alt="Ta photo">';
    html += '<div class="photo-hashtag-overlay">' + tag + '</div>';
    html += '</div>';
    html += '<button class="btn btn-primary" id="btn-validate-photo" disabled>' + t('btn_validate_photo') + '</button>';
    html += '</div>';
    return html;
  }

  // ----- Timeline -----
  function renderTimeline(step) {
    var html = '<p class="quest-instruction">Touche les événements dans l\'ordre chronologique, <strong>du plus ancien au plus récent</strong> :</p>';
    html += '<div class="tl-items" id="tl-items">';
    var shuffled = step.events.map(function (e, i) {
      return { text: e.text, emoji: e.emoji, origIndex: i };
    });
    shuffle(shuffled);
    shuffled.forEach(function (item) {
      html += '<div class="tl-item" data-orig="' + item.origIndex + '">';
      html += '<div class="tl-num">?</div>';
      html += '<div class="tl-emoji">' + item.emoji + '</div>';
      html += '<div class="tl-text">' + sanitize(item.text) + '</div>';
      html += '</div>';
    });
    html += '</div>';
    html += '<button class="btn btn-primary btn-small" id="btn-validate-timeline" disabled>' + t('btn_validate_order') + '</button>';
    return html;
  }

  // ----- Map Zone -----
  function renderMapZone(step) {
    var sensitiveCount = step.zones.filter(function (z) { return z.sensitive; }).length;
    var html = '<div class="mz-quest">';
    html += '<p class="mz-instruction">Appuie sur les <strong>' + sensitiveCount + ' zones fragiles</strong> à protéger :</p>';
    html += '<div class="mz-counter">Zones trouvées : <span id="mz-found">0</span> / ' + sensitiveCount + '</div>';
    html += '<div class="mz-map-wrap">' + buildMapZoneSVG(step.zones) + '</div>';
    html += '<p style="font-size:0.8rem;color:var(--gray-mid);text-align:center;margin-top:0.5rem">Trouve toutes les zones fragiles pour valider !</p>';
    html += '</div>';
    return html;
  }

  function buildMapZoneSVG(zones) {
    var svg = '<svg viewBox="0 0 280 370" class="mz-svg" id="mz-svg">';
    // Background forest
    svg += '<rect width="280" height="370" fill="#d4ebb0" rx="0"/>';
    // River
    svg += '<path d="M 138 0 C 128 50,148 90,133 145 C 118 200,138 228,122 278 C 106 328,122 350,120 370" stroke="#56A5C3" stroke-width="16" fill="none" opacity="0.5" stroke-linecap="round"/>';
    svg += '<path d="M 138 0 C 128 50,148 90,133 145 C 118 200,138 228,122 278 C 106 328,122 350,120 370" stroke="#9dd6f0" stroke-width="5" fill="none" opacity="0.8" stroke-linecap="round"/>';
    // Trees
    svg += '<text x="18" y="80" font-size="20" opacity="0.25">🌳</text>';
    svg += '<text x="220" y="120" font-size="18" opacity="0.25">🌲</text>';
    svg += '<text x="12" y="230" font-size="20" opacity="0.22">🌿</text>';
    svg += '<text x="225" y="270" font-size="18" opacity="0.25">🌲</text>';
    svg += '<text x="18" y="350" font-size="16" opacity="0.22">🌳</text>';

    zones.forEach(function (zone) {
      var fillColor = zone.sensitive
        ? (zone.id === 'prairie' ? '#9b59b6' : '#56A5C3')
        : '#888888';
      svg += '<g class="mz-zone" data-id="' + zone.id + '" data-sensitive="' + zone.sensitive + '">';
      if (zone.shape === 'ellipse') {
        svg += '<ellipse class="mz-shape" cx="' + zone.x + '" cy="' + zone.y + '" rx="' + zone.rx + '" ry="' + zone.ry + '" fill="' + fillColor + '" fill-opacity="0.3"/>';
      } else {
        svg += '<rect class="mz-shape" x="' + (zone.x - zone.rw / 2) + '" y="' + (zone.y - zone.rh / 2) + '" width="' + zone.rw + '" height="' + zone.rh + '" rx="8" fill="' + fillColor + '" fill-opacity="0.3"/>';
      }
      svg += '<text x="' + zone.x + '" y="' + (zone.y - 4) + '" text-anchor="middle" font-size="18" dominant-baseline="auto">' + zone.emoji + '</text>';
      svg += '<text x="' + zone.x + '" y="' + (zone.y + 15) + '" text-anchor="middle" font-size="8" fill="#064204" font-weight="700" dominant-baseline="auto">' + sanitize(zone.label) + '</text>';
      svg += '</g>';
    });
    svg += '</svg>';
    return svg;
  }

  // ----- Trash -----
  function renderTrash(step) {
    var instr = sanitize(step.photoInstruction || 'Si tu as ramassé un déchet, photographie-le.');
    var noTrash = sanitize(step.noTrashLabel || '✅ Le sentier est propre — aucun déchet');
    var html = '<div class="trash-quest">';
    html += '<div class="trash-options">';
    html += '<label class="trash-photo-btn" for="trash-input">📸 J\'ai ramassé un déchet — photographier</label>';
    html += '<input type="file" id="trash-input" accept="image/*" capture="environment" style="display:none">';
    html += '<div class="trash-preview-wrap" id="trash-preview-wrap">';
    html += '<img id="trash-preview-img" src="" alt="Photo du déchet">';
    html += '<div class="trash-ok-label">Déchet ramassé 👍</div>';
    html += '</div>';
    html += '<p class="quest-instruction" style="text-align:center;margin:0">' + instr + '</p>';
    html += '<div class="trash-divider">— ou —</div>';
    html += '<button class="btn-no-trash" id="btn-no-trash">' + noTrash + '</button>';
    html += '</div>';
    html += '<button class="btn btn-primary" id="btn-validate-trash" disabled>' + t('btn_validate') + '</button>';
    html += '</div>';
    return html;
  }

  // ----- Multi-Find -----
  function renderMultiFind(step) {
    var correctCount = step.items.filter(function (i) { return i.correct; }).length;
    var html = '<div class="multi-find">';
    html += '<p class="mf-instruction"><strong>' + correctCount + '</strong> bonne' + (correctCount > 1 ? 's' : '') + ' réponse' + (correctCount > 1 ? 's' : '') + ' parmi les ' + step.items.length + ' propositions :</p>';
    html += '<div class="mf-grid" id="mf-grid">';
    step.items.forEach(function (item, i) {
      html += '<div class="mf-item" data-index="' + i + '" data-correct="' + item.correct + '">';
      html += '<div class="mf-emoji">' + item.emoji + '</div>';
      html += '<div class="mf-name">' + sanitize(item.name) + '</div>';
      html += '</div>';
    });
    html += '</div>';
    html += '<div class="mf-footer">';
    html += '<span class="mf-selected-count">Sélectionné : <strong id="mf-count">0</strong></span>';
    html += '<button class="btn btn-primary btn-small" id="btn-validate-mf" disabled>' + t('btn_validate') + '</button>';
    html += '</div>';
    html += '</div>';
    return html;
  }

  // ----- Rebuild : "La naissance de Tuff" -----
  function renderRebuild(step) {
    var slots = step.rebuildSlots || [];
    var traps = step.rebuildTraps || [];

    // Pool mélangé : bonnes cartes (avec leur ordre) + cartes pièges
    var pool = [];
    slots.forEach(function (s, i) {
      pool.push({ kind: 'good', label: s.label, order: i, effect: s.effect });
    });
    traps.forEach(function (t) {
      pool.push({ kind: 'trap', label: t.label, message: t.message });
    });
    shuffle(pool);

    var html = '<div class="rebuild" id="rebuild">';

    // Visuel progressif de Tuff (se reconstruit étape après étape)
    html += '<div class="rebuild-tuff-wrap">';
    html += '<div class="mascotte-stage rebuild-tuff" id="rebuild-tuff" data-stage="0"></div>';
    html += '<div class="rebuild-fx" id="rebuild-fx" aria-hidden="true"></div>';
    html += '<span class="rebuild-stage-hint" id="rebuild-stage-hint">Souvenir flou…</span>';
    html += '</div>';

    // Frise de reconstitution (slots vides remplis dans l'ordre)
    html += '<div class="rebuild-frieze" id="rebuild-frieze">';
    slots.forEach(function (s, i) {
      html += '<div class="rb-slot" data-slot="' + i + '">';
      html += '<span class="rb-slot-num">' + (i + 1) + '</span>';
      html += '<span class="rb-slot-label"></span>';
      html += '</div>';
    });
    html += '</div>';

    // Ligne de feedback (succès / pièges / mauvais ordre)
    html += '<div class="rebuild-feedback" id="rebuild-feedback" role="status" aria-live="polite"></div>';

    // Cartes à placer
    html += '<p class="quest-instruction" style="text-align:center">Touche les cartes dans le bon ordre pour reconstituer ma naissance :</p>';
    html += '<div class="rebuild-cards" id="rebuild-cards">';
    pool.forEach(function (c, idx) {
      var attrs = 'data-idx="' + idx + '" data-kind="' + c.kind + '"';
      if (c.kind === 'good') {
        attrs += ' data-order="' + c.order + '" data-effect="' + sanitize(c.effect) + '"';
      } else {
        attrs += ' data-message="' + sanitize(c.message) + '"';
      }
      html += '<button type="button" class="rb-card rb-card-' + c.kind + '" ' + attrs + '>';
      html += '<span class="rb-card-icon">' + (c.kind === 'trap' ? ICO('warn', 22) : ICO('card', 22)) + '</span>';
      html += '<span class="rb-card-label">' + sanitize(c.label) + '</span>';
      html += '</button>';
    });
    html += '</div>';

    html += '</div>'; // .rebuild
    return html;
  }

  // ----- Observe : "Panorama" (devine la couleur, révélation N&B → couleur) -----
  var COLOR_SWATCHES = {
    'Jaune':  '#f2c200',
    'Violet': '#7e57c2',
    'Blanc':  '#ffffff',
    'Rose':   '#ec6fa0',
    'Rouge':  '#d94040',
    'Bleu':   '#4a90d9',
    'Orange': '#ef8a2b',
    'Vert':   '#5aa84e'
  };

  function renderObserve(step) {
    var color = step.colorImage || step.grayscaleImage || '';
    var gray  = step.grayscaleImage || color;
    // Repli si l'image principale (ex. JPEG fourni plus tard) est absente
    var fb = step.fallbackImage || '';
    var onErr = fb
      ? ' onerror="if(this.src.indexOf(\'' + sanitize(fb) + '\')===-1){this.src=\'' + sanitize(fb) + '\';}"'
      : '';

    var html = '<div class="pano-observe" id="pano-observe">';

    // 1. Écran d'introduction (avant l'observation)
    html += '<div class="pano-intro" id="pano-intro">';
    html += '<p class="pano-intro-hint">Lève les yeux et observe le paysage réel autour de toi… puis lance l\'observation.</p>';
    html += '<button type="button" class="btn btn-primary" id="pano-start">' + t('pano_start') + ' ' + ICO('eye', 20) + '</button>';
    html += '</div>';

    // 2. Jeu (image + choix), masqué jusqu'au démarrage
    html += '<div class="pano-game" id="pano-game" style="display:none">';
    html += '<div class="pano-img-wrap" id="pano-img-wrap">';
    html += '<img class="pano-img pano-img-color" src="' + sanitize(color) + '" alt="Panorama fleuri" draggable="false"' + onErr + '>';
    html += '<img class="pano-img pano-img-gray" id="pano-img-gray" src="' + sanitize(gray) + '" alt="" aria-hidden="true" draggable="false"' + onErr + '>';
    html += '<div class="pano-fx" id="pano-fx" aria-hidden="true"></div>';
    html += '</div>';

    html += '<div class="pano-feedback" id="pano-feedback" role="status" aria-live="polite"></div>';

    html += '<div class="pano-choices" id="pano-choices">';
    (step.choices || []).forEach(function (c) {
      var swatch = COLOR_SWATCHES[c] || '#cccccc';
      var border = (c === 'Blanc') ? 'border:1px solid rgba(30,60,32,0.25);' : '';
      html += '<button type="button" class="pano-choice" data-value="' + sanitize(c) + '">';
      html += '<span class="pano-swatch" style="background:' + swatch + ';' + border + '"></span>';
      html += '<span class="pano-choice-label">' + sanitize(c) + '</span>';
      html += '</button>';
    });
    html += '</div>';

    html += '</div>'; // .pano-game
    html += '</div>'; // .pano-observe
    return html;
  }

  // ----- Lab : "L'attente devant la passerelle" (dosage de la couleur) -----
  function renderLab(step) {
    var elements = step.elements || {};
    var keys = Object.keys(elements);

    var html = '<div class="lab" id="lab">';

    // 1. Écran d'introduction — Tuff en chimiste
    html += '<div class="lab-intro" id="lab-intro">';
    html += '<div class="lab-tuff-flair">' + ICO('goggles', 20) + ' Tuff chimiste</div>';
    html += '<p class="lab-intro-hint">Enfile ta blouse imaginaire et aide Tuff dans son laboratoire : dose la lumière, le calcaire et la profondeur pour recréer le bleu de la cascade !</p>';
    html += '<button type="button" class="btn btn-primary" id="lab-start">' + t('lab_start') + ' ' + ICO('flask', 18) + '</button>';
    html += '</div>';

    // 2. Laboratoire
    html += '<div class="lab-game" id="lab-game" style="display:none">';

    // Scène : Tuff chimiste (à gauche) qui manipule le bécher (à droite)
    html += '<div class="lab-stage">';
    html += '<div class="lab-tuff-wrap" id="lab-tuff-wrap">';
    html += '<div class="lab-tuff" id="lab-tuff"><div class="lab-tuff-inner">';
    var MB = 'assets/img/mascotte-blouse/';
    html += '<div class="lt-normal" id="lab-normal">';
    html += '<img class="lt-layer lt-base"     src="' + MB + 'mascotte.svg" alt="Tuff en chimiste" draggable="false">';
    html += '<img class="lt-layer lt-manche-g" src="' + MB + 'manche%20gauche.svg" alt="" aria-hidden="true" draggable="false">';
    html += '<img class="lt-layer lt-manche-d" src="' + MB + 'manche%20droite.svg" alt="" aria-hidden="true" draggable="false">';
    html += '<img class="lt-layer lt-barbe"    src="' + MB + 'barbe.svg" alt="" aria-hidden="true" draggable="false">';
    html += '<img class="lt-layer lt-lunette"  src="' + MB + 'lunette.svg" alt="" aria-hidden="true" draggable="false">';
    html += '<img class="lt-layer lt-fiole"    src="' + MB + 'fiole.svg" alt="" aria-hidden="true" draggable="false">';
    html += '</div>';
    // Calque "catastrophe" — affiché SEUL (en fondu) quand le dosage s'éloigne trop
    // viewBox="-6 126 840 788" : isole exactement la figure gauche de tout.svg
    // (personnage feu : x 0.9-827.9, y 133.2-907.2) avec un ratio 840/788=1.066 ≈ conteneur (1.067)
    // → même taille et même position que la mascotte normale. Pas d'object-fit:cover ni de recadrage approximatif.
    html += '<svg class="lt-feu" id="lab-feu" viewBox="-6 126 840 788" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false" style="display:block"><image href="assets/img/mascotte-blouse-feu/tout.svg" x="0" y="0" width="2392.3" height="911.8"/></svg>';
    html += '</div></div>';
    html += '<div class="lt-fx" id="lab-tuff-fx" aria-hidden="true"></div>';
    html += '</div>';

    html += '<div class="lab-beaker-col">';
    html += '<div class="lab-target"><span class="lab-target-swatch"></span><span class="lab-target-lbl">Objectif&nbsp;: le bleu de la cascade</span></div>';
    html += '<div class="lab-beaker-wrap">';
    html += '<div class="lab-beaker"><div class="lab-water" id="lab-water"><span class="lab-shine"></span></div></div>';
    html += '<div class="lab-fx" id="lab-fx" aria-hidden="true"></div>';
    html += '</div>';
    html += '</div>';
    html += '</div>'; // .lab-stage

    // Curseurs de dosage — zone cible visible + statut en direct
    html += '<div class="lab-controls">';
    keys.forEach(function (k) {
      var el = elements[k];
      html += '<div class="lab-ctrl" data-key="' + sanitize(k) + '">';
      html += '<div class="lab-ctrl-head">';
      html += '<span class="lab-ctrl-icon">' + EICO(el.icon || '🔬', 22) + '</span>';
      html += '<span class="lab-ctrl-label">' + sanitize(el.label || k) + '</span>';
      html += '<span class="lab-ctrl-status" id="lab-status-' + sanitize(k) + '">à doser</span>';
      html += '</div>';
      html += '<div class="lab-range-wrap">';
      html += '<div class="lab-track"></div>';
      html += '<input type="range" min="0" max="100" value="50" step="1" class="lab-range" ' +
              'id="lab-range-' + sanitize(k) + '" data-key="' + sanitize(k) + '" ' +
              'aria-label="' + sanitize(el.label || k) + '">';
      html += '</div>';
      html += '</div>';
    });
    html += '</div>';

    html += '<div class="lab-feedback" id="lab-feedback" role="status" aria-live="polite"></div>';

    html += '<div class="lab-actions">';
    html += '<button type="button" class="btn btn-primary" id="lab-test">' + t('lab_test') + ' ' + ICO('flask', 18) + '</button>';
    html += '<button type="button" class="btn btn-secondary" id="lab-retry" style="display:none">' + t('lab_retry') + '</button>';
    html += '</div>';

    html += '</div>'; // .lab-game
    html += '</div>'; // .lab
    return html;
  }

  // ----- Ecosystem : "La Bresque vivante" (placement écologique) -----
  function renderEcosystem(step) {
    var zones = step.zones || [];
    var els = (step.elements || []).slice();
    shuffle(els);

    var html = '<div class="eco" id="eco">';

    // 1. Intro
    html += '<div class="eco-intro" id="eco-intro">';
    html += '<p class="eco-intro-hint">' + sanitize(step.challengeName || '') + ' — replace chaque habitant dans sa zone, puis protège la rivière.</p>';
    html += '<button type="button" class="btn btn-primary" id="eco-start">' + t('eco_start') + ' ' + ICO('leaf', 18) + '</button>';
    html += '</div>';

    // 2. Jeu
    html += '<div class="eco-game" id="eco-game" style="display:none">';

    // Jauge d'équilibre
    html += '<div class="eco-gauge-wrap">';
    html += '<div class="eco-gauge-top"><span class="eco-gauge-name">Équilibre de la Bresque</span><span class="eco-gauge-pct" id="eco-pct">0%</span></div>';
    html += '<div class="eco-gauge"><div class="eco-gauge-fill" id="eco-fill"></div></div>';
    html += '</div>';

    // Cartes à replacer — AFFICHÉES EN PREMIER : on choisit l'habitant, puis on
    // voit où le déposer (les zones sont juste en dessous).
    html += '<p class="eco-step-hint">1. Choisis un habitant</p>';
    html += '<div class="eco-tray" id="eco-tray">';
    els.forEach(function (e) {
      html += '<button type="button" class="eco-card" data-name="' + sanitize(e.name) + '" data-zone="' + sanitize(e.zone) + '">';
      html += '<span class="eco-card-icon">' + EICO(e.icon || '🔹', 26) + '</span>';
      html += '<span class="eco-card-label">' + sanitize(e.name) + '</span>';
      html += '</button>';
    });
    html += '</div>';

    html += '<div class="eco-feedback" id="eco-feedback" role="status" aria-live="polite"></div>';

    // Rivière (zones de placement, empilées haut → bas)
    html += '<p class="eco-step-hint">2. Dépose-le dans la bonne zone</p>';
    html += '<div class="eco-river" id="eco-river">';
    zones.forEach(function (z) {
      html += '<div class="eco-zone eco-zone-' + sanitize(z.id) + '" data-zone="' + sanitize(z.id) + '">';
      html += '<div class="eco-zone-head"><span class="eco-zone-icon">' + EICO(z.icon || '', 22) + '</span><span class="eco-zone-label">' + sanitize(z.label) + '</span></div>';
      html += '<div class="eco-zone-items" id="eco-items-' + sanitize(z.id) + '"></div>';
      html += '</div>';
    });
    html += '</div>';

    // Mission finale (révélée après les placements)
    html += '<div class="eco-final" id="eco-final" style="display:none">';
    html += '<p class="eco-final-intro" id="eco-final-intro"></p>';
    html += '<div class="eco-actions" id="eco-actions"></div>';
    html += '</div>';

    html += '</div>'; // .eco-game
    html += '</div>'; // .eco
    return html;
  }

  // ----- Village : "Les empreintes du village" (carnet QR + code) -----
  function renderVillage(step) {
    var stamps = step.stamps || [];
    var found = progress.villageStamps || [];

    var html = '<div class="village" id="village">';

    // Carnet d'empreintes
    html += '<div class="vlg-passport">';
    html += '<div class="vlg-passport-title">' + ICO('book', 20) + ' Carnet d\'empreintes de Tuff</div>';
    html += '<div class="vlg-progress" id="vlg-progress"></div>';
    html += '<div class="vlg-stamps" id="vlg-stamps">';
    stamps.forEach(function (s) {
      var got = found.indexOf(s.id) !== -1;
      html += '<div class="vlg-stamp' + (got ? ' got' : '') + '" id="vlg-stamp-' + sanitize(s.id) + '" data-id="' + sanitize(s.id) + '">';
      html += '<div class="vlg-stamp-icon">' + (got ? EICO(s.icon || '✅', 30) : ICO('lock', 30)) + '</div>';
      html += '<div class="vlg-stamp-name">' + sanitize(s.name) + '</div>';
      html += '</div>';
    });
    html += '</div>';
    html += '</div>';

    // Validation : QR + code manuel
    html += '<div class="vlg-validate" id="vlg-validate">';
    html += '<div class="vlg-validate-btns">';
    html += '<button type="button" class="btn btn-primary" id="vlg-scan">' + ICO('camera', 18) + ' ' + t('vlg_scan') + '</button>';
    html += '<button type="button" class="btn btn-secondary" id="vlg-manual-toggle">' + ICO('keyboard', 18) + ' ' + t('vlg_manual_toggle') + '</button>';
    html += '</div>';
    html += '<div class="vlg-manual" id="vlg-manual" style="display:none">';
    html += '<input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" class="vlg-code-input" id="vlg-code" placeholder="• • •" aria-label="Code à 3 chiffres">';
    html += '<button type="button" class="btn btn-primary btn-small" id="vlg-code-ok">' + t('vlg_code_ok') + '</button>';
    html += '</div>';
    html += '<div class="vlg-feedback" id="vlg-feedback" role="status" aria-live="polite"></div>';
    html += '</div>';

    // Bandeau récompense
    html += '<div class="vlg-reward" id="vlg-reward" style="display:none"></div>';

    // Fin de l'aventure — révélée après validation des empreintes.
    // Plus de système d'achat : les cailloux gagnés remplissent la jauge de
    // « Protection de la cascade » sur la page de fin.
    html += '<div class="vlg-final" id="vlg-final" style="display:none">';
    html += '<p class="vlg-final-intro">Tu as retrouvé les empreintes du village. L\'aventure touche à sa fin !</p>';
    html += '<button type="button" class="btn btn-primary" id="vlg-finish">' + t('vlg_finish') + '</button>';
    html += '</div>';

    // Conclusion
    html += '<div class="vlg-conclusion" id="vlg-conclusion" style="display:none"></div>';

    // Overlay scanner QR
    html += '<div class="vlg-scanner" id="vlg-scanner" style="display:none">';
    html += '<div class="vlg-scanner-frame"><video id="vlg-video" playsinline muted></video><div class="vlg-scanner-reticle"></div></div>';
    html += '<div class="vlg-scanner-hint">Vise le QR code du panneau…</div>';
    html += '<button type="button" class="btn btn-secondary" id="vlg-scan-close">' + t('vlg_scan_close') + '</button>';
    html += '</div>';

    html += '</div>'; // .village
    return html;
  }

  // ----- Crossword : mots croisés faune (vidéo intro + grille) -----
  function renderCrossword(step) {
    return (
      '<div class="xw-outer" id="xw-outer">' +
        '<p class="xw-instruction">' + t('xw_instruction') + '</p>' +
        '<div class="xw-grid" id="xw-grid"></div>' +
        '<div class="xw-clues" id="xw-clues"></div>' +
      '</div>' +
      '<div class="xw-img-modal" id="xw-img-modal">' +
        '<div class="xw-modal-bg" id="xw-modal-bg"></div>' +
        '<div class="xw-modal-box" id="xw-modal-box">' +
          '<button class="xw-modal-close" id="xw-modal-close">' + ICO('close', 22) + '</button>' +
          '<img class="xw-modal-img" id="xw-modal-img" src="" alt="" loading="lazy">' +
          '<div class="xw-modal-no-img" id="xw-modal-no-img">' + ICO('eye', 40) + '<span>Photo à venir</span></div>' +
          '<p class="xw-modal-fact" id="xw-modal-fact"></p>' +
        '</div>' +
      '</div>' +
      '<input id="xw-hidden-input" class="xw-hidden-input" type="text" ' +
        'autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" inputmode="text">'
    );
  }

  function attachCrosswordListeners(step) {
    var cw    = step.crossword || {};
    var ROWS  = cw.gridRows || 9;
    var COLS  = cw.gridCols || 9;
    var words = cw.words   || [];

    /* ── Carte des cellules actives ──────────────────────── */
    var cellMap = {};
    words.forEach(function (w) {
      for (var i = 0; i < w.word.length; i++) {
        var r   = (w.dir === 'V') ? w.row + i : w.row;
        var c   = (w.dir === 'H') ? w.col + i : w.col;
        var key = r + '_' + c;
        if (!cellMap[key]) cellMap[key] = {r: r, c: c, letter: w.word[i], wordRefs: []};
        cellMap[key].wordRefs.push({id: w.id, idx: i});
      }
    });

    var userLetters = {};
    var selCell     = null;
    var selWordId   = null;
    var xwDone      = false;

    /* ── Construction de la grille ───────────────────────── */
    var gridEl = document.getElementById('xw-grid');
    if (!gridEl) return;
    gridEl.style.gridTemplateColumns = 'repeat(' + COLS + ', 1fr)';

    var gHtml = '';
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var key  = r + '_' + c;
        var cell = cellMap[key];
        if (cell) {
          var num = '';
          for (var wi = 0; wi < words.length; wi++) {
            if (words[wi].row === r && words[wi].col === c) { num = words[wi].num; break; }
          }
          gHtml +=
            '<div class="xw-cell" data-r="' + r + '" data-c="' + c + '">' +
              (num ? '<span class="xw-num">' + num + '</span>' : '') +
              '<span class="xw-letter" id="xwl_' + r + '_' + c + '"></span>' +
            '</div>';
        } else {
          gHtml += '<div class="xw-cell xw-black"></div>';
        }
      }
    }
    gridEl.innerHTML = gHtml;

    /* ── Liste d'indices (noms des animaux cliquables) ────── */
    var cluesEl  = document.getElementById('xw-clues');
    var clueHtml = '<p class="xw-clue-hint">' + ICO('eye', 13) + ' ' + t('xw_hint') + '</p>' +
      '<div class="xw-clue-row">';
    words.forEach(function (w) {
      var arrow = (w.dir === 'H') ? '&rarr;' : '&darr;';
      clueHtml +=
        '<button class="xw-clue-btn" data-word-id="' + w.id + '">' +
          '<span class="xw-clue-num">' + w.num + arrow + '</span>' +
          '<span class="xw-clue-label">' + sanitize(w.label) + '</span>' +
          ICO('eye', 13) +
          '<span class="xw-clue-count">' + w.word.length + ' lettres</span>' +
        '</button>';
    });
    clueHtml += '</div>';
    cluesEl.innerHTML = clueHtml;

    /* ── Input caché pour la saisie ──────────────────────── */
    var hiddenInput = document.getElementById('xw-hidden-input');

    /* ── Sélection d'une cellule ─────────────────────────── */
    gridEl.addEventListener('click', function (e) {
      var el = e.target.closest('.xw-cell:not(.xw-black)');
      if (!el) return;
      selectCell(parseInt(el.dataset.r), parseInt(el.dataset.c));
    });

    function selectCell(tr, tc) {
      var key  = tr + '_' + tc;
      var cell = cellMap[key];
      if (!cell) return;
      if (selCell && selCell.r === tr && selCell.c === tc && cell.wordRefs.length > 1) {
        var curRef = -1;
        for (var i = 0; i < cell.wordRefs.length; i++) {
          if (cell.wordRefs[i].id === selWordId) { curRef = i; break; }
        }
        selWordId = cell.wordRefs[(curRef + 1) % cell.wordRefs.length].id;
      } else {
        selCell = {r: tr, c: tc};
        var found = false;
        if (selWordId) {
          for (var j = 0; j < cell.wordRefs.length; j++) {
            if (cell.wordRefs[j].id === selWordId) { found = true; break; }
          }
        }
        if (!found) selWordId = cell.wordRefs[0].id;
      }
      highlightSelection();
      hiddenInput.focus();
    }

    function highlightSelection() {
      document.querySelectorAll('.xw-cell.xw-sel, .xw-cell.xw-word-hi').forEach(function (el) {
        el.classList.remove('xw-sel', 'xw-word-hi');
      });
      if (!selCell || !selWordId) return;
      var w = null;
      for (var i = 0; i < words.length; i++) {
        if (words[i].id === selWordId) { w = words[i]; break; }
      }
      if (w) {
        for (var k = 0; k < w.word.length; k++) {
          var wr = (w.dir === 'V') ? w.row + k : w.row;
          var wc = (w.dir === 'H') ? w.col + k : w.col;
          var cel = document.querySelector('.xw-cell[data-r="' + wr + '"][data-c="' + wc + '"]');
          if (cel) cel.classList.add('xw-word-hi');
        }
      }
      var aEl = document.querySelector('.xw-cell[data-r="' + selCell.r + '"][data-c="' + selCell.c + '"]');
      if (aEl) aEl.classList.add('xw-sel');
    }

    function normalize(ch) {
      return ch.toUpperCase()
        .replace(/[À-Åà-å]/g, 'A')
        .replace(/[È-Ëè-ë]/g, 'E')
        .replace(/[ÎÏîï]/g, 'I')
        .replace(/[ÔÒôò]/g, 'O')
        .replace(/[ÙÛùû]/g, 'U')
        .replace(/[Çç]/g, 'C');
    }

    function moveCursor(dir) {
      if (!selCell || !selWordId) return;
      var w = null;
      for (var i = 0; i < words.length; i++) {
        if (words[i].id === selWordId) { w = words[i]; break; }
      }
      if (!w) return;
      var curIdx = -1;
      for (var j = 0; j < w.word.length; j++) {
        var wr = (w.dir === 'V') ? w.row + j : w.row;
        var wc = (w.dir === 'H') ? w.col + j : w.col;
        if (wr === selCell.r && wc === selCell.c) { curIdx = j; break; }
      }
      var nIdx = curIdx + dir;
      if (nIdx < 0 || nIdx >= w.word.length) return;
      selCell = {
        r: (w.dir === 'V') ? w.row + nIdx : w.row,
        c: (w.dir === 'H') ? w.col + nIdx : w.col
      };
      highlightSelection();
    }

    function setCellLetter(tr, tc, letter) {
      var key = tr + '_' + tc;
      if (letter) { userLetters[key] = letter; } else { delete userLetters[key]; }
      var lbl  = document.getElementById('xwl_' + tr + '_' + tc);
      if (!lbl) return;
      lbl.textContent = letter || '';
      var cell = cellMap[key];
      if (letter && cell) {
        if (letter === cell.letter) {
          lbl.classList.add('xw-l-ok'); lbl.classList.remove('xw-l-err');
        } else {
          lbl.classList.add('xw-l-err'); lbl.classList.remove('xw-l-ok');
        }
      } else {
        lbl.classList.remove('xw-l-ok', 'xw-l-err');
      }
    }

    function checkCompletion() {
      if (xwDone) return;
      var keys = Object.keys(cellMap);
      for (var i = 0; i < keys.length; i++) {
        var entered = userLetters[keys[i]];
        if (!entered || entered !== cellMap[keys[i]].letter) return;
      }
      xwDone = true;
      _stepFirstTry = _stepFirstTry; /* conserve la valeur courante */
      gridEl.classList.add('xw-done');
      setTimeout(function () { completeStep(step); }, 900);
    }

    /* ── Saisie clavier ──────────────────────────────────── */
    hiddenInput.addEventListener('keydown', function (e) {
      if (!selCell) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        var bk = selCell.r + '_' + selCell.c;
        if (userLetters[bk]) {
          setCellLetter(selCell.r, selCell.c, '');
        } else {
          moveCursor(-1);
          if (selCell) setCellLetter(selCell.r, selCell.c, '');
        }
        return;
      }
      if (e.key.length === 1 && /[a-zA-ZÀ-ɏ]/.test(e.key)) {
        e.preventDefault();
        var letter = normalize(e.key);
        if (/[A-Z]/.test(letter)) {
          setCellLetter(selCell.r, selCell.c, letter);
          hiddenInput.value = '';
          moveCursor(1);
          checkCompletion();
        }
      }
    });

    hiddenInput.addEventListener('input', function () {
      if (!selCell) return;
      var val = hiddenInput.value;
      if (!val) return;
      var letter = normalize(val.slice(-1));
      if (/[A-Z]/.test(letter)) {
        setCellLetter(selCell.r, selCell.c, letter);
        moveCursor(1);
        checkCompletion();
      }
      hiddenInput.value = '';
    });

    /* ── Boutons indices ─────────────────────────────────── */
    cluesEl.addEventListener('click', function (e) {
      var btn = e.target.closest('.xw-clue-btn');
      if (!btn) return;
      var wid = btn.dataset.wordId;
      var w   = null;
      for (var i = 0; i < words.length; i++) {
        if (words[i].id === wid) { w = words[i]; break; }
      }
      if (!w) return;
      btn.classList.add('xw-hinted');
      selWordId = wid;
      selCell   = {r: w.row, c: w.col};
      highlightSelection();
      openModal(w);
    });

    /* ── Modale photo ────────────────────────────────────── */
    function openModal(w) {
      var modal  = document.getElementById('xw-img-modal');
      var img    = document.getElementById('xw-modal-img');
      var noImg  = document.getElementById('xw-modal-no-img');
      var factEl = document.getElementById('xw-modal-fact');
      if (w.image) {
        img.src = sanitize(w.image); img.alt = sanitize(w.label || '');
        img.style.display = 'block'; if (noImg) noImg.style.display = 'none';
      } else {
        img.style.display = 'none'; if (noImg) noImg.style.display = 'flex';
      }
      factEl.textContent = w.fact || '';
      modal.classList.add('xw-modal-open');
    }
    function closeModal() {
      document.getElementById('xw-img-modal').classList.remove('xw-modal-open');
      if (selCell) hiddenInput.focus();
    }
    document.getElementById('xw-modal-bg').addEventListener('click', closeModal);
    document.getElementById('xw-modal-close').addEventListener('click', closeModal);

    /* ── Overlay vidéo intro ─────────────────────────────── */
    function buildVideoOverlay() {
      var overlay = document.createElement('div');
      overlay.id = 'nat-video-overlay';
      overlay.className = 'nat-video-overlay';
      var src = sanitize(step.videoSrc || '');
      overlay.innerHTML =
        '<video id="nat-video" class="nat-video" playsinline preload="auto">' +
          '<source src="' + src + '" type="video/mp4">' +
        '</video>' +
        '<button class="nat-sound-btn" id="nat-sound-btn">' + ICO('sound', 18) +
          ' <span id="nat-snd-lbl">' + t('xw_sound_on') + '</span></button>' +
        '<div class="nat-play-overlay" id="nat-play-overlay">' +
          '<button class="nat-play-btn" id="nat-play-btn">' + ICO('play', 30) +
            ' ' + t('xw_play_btn') + '</button>' +
        '</div>';
      document.body.appendChild(overlay);

      var video  = document.getElementById('nat-video');
      var sndBtn = document.getElementById('nat-sound-btn');
      var sndLbl = document.getElementById('nat-snd-lbl');
      var playOv = document.getElementById('nat-play-overlay');

      video.muted = false;
      video.play()
        .then(function () { playOv.style.display = 'none'; })
        .catch(function () {
          video.muted = true;
          sndLbl.textContent = t('xw_sound_off');
          video.play()
            .then(function () { playOv.style.display = 'none'; })
            .catch(function () { playOv.style.display = 'flex'; });
        });

      document.getElementById('nat-play-btn').addEventListener('click', function () {
        video.muted = false;
        sndLbl.textContent = t('xw_sound_on');
        video.play().then(function () { playOv.style.display = 'none'; }).catch(function () {});
      });
      sndBtn.addEventListener('click', function () {
        video.muted = !video.muted;
        sndLbl.textContent = video.muted ? t('xw_sound_off') : t('xw_sound_on');
        sndBtn.classList.toggle('nat-snd-muted', video.muted);
      });

      video.addEventListener('ended', function () {
        overlay.classList.add('nat-overlay-out');
        var sc = document.getElementById('step-content');
        if (sc) sc.classList.add('nat-page-reveal');
        setTimeout(function () {
          overlay.remove();
          revealCrossword();
        }, 550);
      });
    }

    function revealCrossword() {
      var outer = document.getElementById('xw-outer');
      if (outer) outer.classList.add('xw-visible');
    }

    if (step.videoSrc) { buildVideoOverlay(); } else { revealCrossword(); }
  }

  // ----- Pact : "Le pacte de Tuff" (vidéo + règles à accepter) -----
  function renderPact(step) {
    var v = step.video || {};
    var rules = step.rules || [];

    var html = '<div class="pact" id="pact">';

    // ── Phase 1 : vidéo ──
    html += '<div class="pact-video-phase" id="pact-video-phase">';
    html += '<div class="pact-video-wrap">';
    html += '<video id="pact-video" class="pact-video" playsinline preload="metadata" controls' +
            (v.poster ? ' poster="' + sanitize(v.poster) + '"' : '') + '>';
    html += '<source src="' + sanitize(v.src || '') + '" type="video/mp4">';
    html += '</video>';
    html += '</div>';
    // Erreur de chargement (masquée par défaut)
    html += '<div class="pact-video-error" id="pact-video-error" style="display:none">';
    html += '<p>' + sanitize(v.errorMessage || 'La vidéo ne peut pas être affichée pour le moment.') + '</p>';
    html += '<button type="button" class="btn btn-primary" id="pact-error-continue">' + t('pact_error_continue') + '</button>';
    html += '</div>';
    html += '<button type="button" class="btn btn-secondary pact-skip" id="pact-skip">' + sanitize(v.skipText || 'Passer la vidéo') + ' →</button>';
    html += '</div>';

    // ── Phase 2 : règles du pacte (masquée jusqu'à fin/skip vidéo) ──
    html += '<div class="pact-rules-phase" id="pact-rules-phase" style="display:none">';
    html += '<h3 class="pact-title">' + sanitize(step.challengeName || 'Le pacte de Tuff') + '</h3>';
    html += '<p class="pact-intro">' + sanitize(step.introText || '') + '</p>';
    html += '<div class="pact-rules">';
    rules.forEach(function (r) {
      html += '<div class="pact-rule">';
      html += '<div class="pact-rule-icon">' + ICO(r.icon || 'leaf', 26) + '</div>';
      html += '<div class="pact-rule-text"><strong>' + sanitize(r.title) + '</strong><p>' + sanitize(r.text) + '</p></div>';
      html += '</div>';
    });
    html += '</div>';
    html += '<label class="pact-accept" for="pact-check">';
    html += '<input type="checkbox" id="pact-check"><span class="pact-accept-box" aria-hidden="true"></span>';
    html += '<span class="pact-accept-text">' + sanitize(step.acceptanceText || 'J\'accepte le pacte.') + '</span>';
    html += '</label>';
    html += '<button type="button" class="btn btn-primary pact-start" id="pact-start" disabled>' +
            sanitize(step.disabledButtonText || 'Accepte le pacte pour commencer') + '</button>';
    html += '</div>';

    html += '</div>'; // .pact
    return html;
  }

  // ===== LISTENERS DES QUÊTES =====
  function attachQuestListeners(step) {
    switch (step.questType) {
      case 'quiz':       attachQuizListeners(step);      break;
      case 'order':      attachOrderListeners(step);     break;
      case 'find':       attachFindListeners(step);      break;
      case 'match':      attachMatchListeners(step);     break;
      case 'oath':       attachOathListeners(step);      break;
      case 'photo':      attachPhotoListeners(step);     break;
      case 'timeline':   attachTimelineListeners(step);  break;
      case 'map-zone':   attachMapZoneListeners(step);   break;
      case 'trash':      attachTrashListeners(step);     break;
      case 'multi-find': attachMultiFindListeners(step); break;
      case 'rebuild':    attachRebuildListeners(step);   break;
      case 'observe':    attachObserveListeners(step);   break;
      case 'lab':        attachLabListeners(step);        break;
      case 'ecosystem':   attachEcosystemListeners(step);  break;
      case 'village':     attachVillageListeners(step);    break;
      case 'pact':        attachPactListeners(step);       break;
      case 'crossword':   attachCrosswordListeners(step);  break;
    }
  }

  // ----- Quiz listeners -----
  function attachQuizListeners(step) {
    document.querySelectorAll('.quiz-option').forEach(function (btn) {
      btn.addEventListener('click', function () {
        // Désactiver tous les boutons
        document.querySelectorAll('.quiz-option').forEach(function (b) {
          b.disabled = true;
        });

        var answer = btn.dataset.answer;
        if (answer === step.correctAnswer) {
          btn.classList.add('correct');
          completeStep(step);
        } else {
          _stepFirstTry = false;
          btn.classList.add('wrong');
          // Montrer la bonne réponse
          document.querySelectorAll('.quiz-option').forEach(function (b) {
            if (b.dataset.answer === step.correctAnswer) {
              b.classList.add('correct');
            }
          });
          showToast(t('toast_wrong_answer'));
          // Réactiver après un délai
          setTimeout(function () {
            document.querySelectorAll('.quiz-option').forEach(function (b) {
              b.disabled = false;
              b.classList.remove('wrong', 'correct', 'selected');
            });
          }, 2000);
        }
      });
    });
  }

  // ----- Order listeners -----
  function attachOrderListeners(step) {
    var selectedOrder = [];
    var items = document.querySelectorAll('.order-item');
    var validateBtn = document.getElementById('btn-validate-order');

    items.forEach(function (item) {
      item.addEventListener('click', function () {
        if (item.classList.contains('placed')) return;

        selectedOrder.push(parseInt(item.dataset.orig));
        item.classList.add('placed');
        item.querySelector('.order-num').textContent = selectedOrder.length;

        if (selectedOrder.length === step.answers.length) {
          validateBtn.disabled = false;
        }
      });
    });

    validateBtn.addEventListener('click', function () {
      var isCorrect = selectedOrder.every(function (val, idx) {
        return val === step.correctOrder[idx];
      });

      if (isCorrect) {
        completeStep(step);
      } else {
        _stepFirstTry = false;
        showToast(t('toast_wrong_order'));
        // Reset
        selectedOrder = [];
        items.forEach(function (item) {
          item.classList.remove('placed');
          item.querySelector('.order-num').textContent = '?';
        });
        validateBtn.disabled = true;
      }
    });
  }

  // ----- Find listeners -----
  function attachFindListeners(step) {
    document.querySelectorAll('.find-option').forEach(function (opt) {
      opt.addEventListener('click', function () {
        var isCorrect = opt.dataset.correct === 'true';
        if (isCorrect) {
          opt.classList.add('correct');
          completeStep(step);
        } else {
          _stepFirstTry = false;
          opt.classList.add('wrong');
          showToast(t('toast_wrong_obs'));
          setTimeout(function () {
            opt.classList.remove('wrong');
          }, 1500);
        }
      });
    });
  }

  // ----- Match listeners -----
  function attachMatchListeners(step) {
    var activeTarget = null;
    var matchState = {};
    var targets = document.querySelectorAll('.match-target');
    var options = document.querySelectorAll('.match-option-btn');
    var validateBtn = document.getElementById('btn-validate-match');

    targets.forEach(function (target) {
      target.addEventListener('click', function () {
        targets.forEach(function (t) { t.classList.remove('active'); });
        target.classList.add('active');
        activeTarget = target;
      });
    });

    options.forEach(function (opt) {
      opt.addEventListener('click', function () {
        if (opt.classList.contains('used') || !activeTarget) return;

        // Si la cible avait déjà une valeur, libérer l'ancienne option
        var oldValue = activeTarget.textContent;
        if (oldValue !== '?') {
          document.querySelectorAll('.match-option-btn').forEach(function (o) {
            if (o.dataset.value === oldValue) {
              o.classList.remove('used');
            }
          });
        }

        activeTarget.textContent = opt.dataset.value;
        activeTarget.classList.add('placed');
        opt.classList.add('used');
        matchState[activeTarget.dataset.index] = opt.dataset.value;

        activeTarget.classList.remove('active');
        activeTarget = null;

        // Vérifier si tout est rempli
        if (Object.keys(matchState).length === step.pairs.length) {
          validateBtn.disabled = false;
        }
      });
    });

    validateBtn.addEventListener('click', function () {
      var allCorrect = true;
      targets.forEach(function (t) {
        if (t.textContent !== t.dataset.expected) {
          allCorrect = false;
        }
      });

      if (allCorrect) {
        completeStep(step);
      } else {
        _stepFirstTry = false;
        showToast(t('toast_wrong_match'));
        // Reset
        matchState = {};
        targets.forEach(function (t) {
          t.textContent = '?';
          t.classList.remove('placed', 'active');
        });
        options.forEach(function (o) {
          o.classList.remove('used');
        });
        validateBtn.disabled = true;
      }
    });
  }

  // ----- Oath listeners -----
  function attachOathListeners(step) {
    var checked = {};
    var items = document.querySelectorAll('.oath-item');
    var validateBtn = document.getElementById('btn-validate-oath');

    items.forEach(function (item) {
      item.addEventListener('click', function () {
        var idx = item.dataset.index;
        if (checked[idx]) {
          delete checked[idx];
          item.classList.remove('checked');
          item.querySelector('.oath-checkbox').textContent = '';
        } else {
          checked[idx] = true;
          item.classList.add('checked');
          item.querySelector('.oath-checkbox').textContent = '✓';
        }

        validateBtn.disabled = Object.keys(checked).length !== step.rules.length;
      });
    });

    validateBtn.addEventListener('click', function () {
      if (Object.keys(checked).length === step.rules.length) {
        completeStep(step);
      }
    });
  }

  // ----- Photo listeners -----
  function attachPhotoListeners(step) {
    var input    = document.getElementById('photo-input');
    var preview  = document.getElementById('photo-preview-wrap');
    var prevImg  = document.getElementById('photo-preview-img');
    var validate = document.getElementById('btn-validate-photo');

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var url = URL.createObjectURL(file);
      prevImg.src = url;
      preview.style.display = 'block';
      validate.disabled = false;
      validate.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    validate.addEventListener('click', function () {
      completeStep(step);
    });
  }

  // ----- Timeline listeners -----
  function attachTimelineListeners(step) {
    var selectedOrder = [];
    var items        = document.querySelectorAll('.tl-item');
    var validateBtn  = document.getElementById('btn-validate-timeline');

    items.forEach(function (item) {
      item.addEventListener('click', function () {
        if (item.classList.contains('placed')) return;
        selectedOrder.push(parseInt(item.dataset.orig));
        item.classList.add('placed');
        item.querySelector('.tl-num').textContent = selectedOrder.length;
        if (selectedOrder.length === step.events.length) {
          validateBtn.disabled = false;
        }
      });
    });

    validateBtn.addEventListener('click', function () {
      var isCorrect = selectedOrder.every(function (val, idx) {
        return val === step.correctOrder[idx];
      });
      if (isCorrect) {
        completeStep(step);
      } else {
        _stepFirstTry = false;
        showToast('L\'ordre n\'est pas le bon. Réessaie !');
        selectedOrder = [];
        items.forEach(function (item) {
          item.classList.remove('placed');
          item.querySelector('.tl-num').textContent = '?';
        });
        validateBtn.disabled = true;
      }
    });
  }

  // ----- Map Zone listeners -----
  function attachMapZoneListeners(step) {
    var totalSensitive = step.zones.filter(function (z) { return z.sensitive; }).length;
    var foundIds       = [];
    var foundCounter   = document.getElementById('mz-found');
    var completed      = false;

    document.querySelectorAll('.mz-zone').forEach(function (zone) {
      zone.addEventListener('click', function () {
        if (completed) return;
        var id          = zone.dataset.id;
        var isSensitive = zone.dataset.sensitive === 'true';

        if (foundIds.indexOf(id) !== -1) {
          showToast(t('toast_zone_already'));
          return;
        }

        if (isSensitive) {
          foundIds.push(id);
          zone.classList.add('mz-found');
          foundCounter.textContent = foundIds.length;
          if (foundIds.length === totalSensitive) {
            completed = true;
            showToast(t('toast_all_zones'));
            setTimeout(function () { completeStep(step); }, 800);
          } else {
            showToast(t('toast_zone_done'));
          }
        } else {
          _stepFirstTry = false;
          zone.classList.add('mz-wrong');
          showToast(t('toast_zone_not'));
          setTimeout(function () { zone.classList.remove('mz-wrong'); }, 1600);
        }
      });
    });
  }

  // ----- Trash listeners -----
  function attachTrashListeners(step) {
    var input      = document.getElementById('trash-input');
    var preview    = document.getElementById('trash-preview-wrap');
    var prevImg    = document.getElementById('trash-preview-img');
    var validate   = document.getElementById('btn-validate-trash');
    var noTrashBtn = document.getElementById('btn-no-trash');
    var photoLabel = document.querySelector('.trash-photo-btn');

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      var url = URL.createObjectURL(file);
      prevImg.src = url;
      preview.style.display = 'block';
      validate.disabled = false;
      noTrashBtn.disabled = true;
      noTrashBtn.style.opacity = '0.4';
      validate.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    noTrashBtn.addEventListener('click', function () {
      noTrashBtn.classList.add('selected');
      validate.disabled = false;
      if (photoLabel) { photoLabel.style.opacity = '0.4'; photoLabel.style.pointerEvents = 'none'; }
    });

    validate.addEventListener('click', function () {
      completeStep(step);
    });
  }

  // ----- Multi-Find listeners -----
  function attachMultiFindListeners(step) {
    var selected    = {};
    var validateBtn = document.getElementById('btn-validate-mf');
    var countEl     = document.getElementById('mf-count');

    document.querySelectorAll('.mf-item').forEach(function (item) {
      item.addEventListener('click', function () {
        if (item.classList.contains('revealed')) return;
        var idx = item.dataset.index;
        if (selected[idx]) {
          delete selected[idx];
          item.classList.remove('selected');
        } else {
          selected[idx] = true;
          item.classList.add('selected');
        }
        var count = Object.keys(selected).length;
        countEl.textContent = count;
        validateBtn.disabled = (count === 0);
      });
    });

    validateBtn.addEventListener('click', function () {
      var selectedIndices  = Object.keys(selected).map(Number);
      var correctIndices   = [];
      step.items.forEach(function (it, i) { if (it.correct) correctIndices.push(i); });

      var allCorrectPicked = correctIndices.every(function (i) { return selected[i] !== undefined; });
      var noWrongPicked    = selectedIndices.every(function (i) { return step.items[i].correct; });

      if (allCorrectPicked && noWrongPicked) {
        document.querySelectorAll('.mf-item').forEach(function (item) {
          item.classList.add('revealed');
          if (step.items[parseInt(item.dataset.index)].correct) item.classList.add('correct');
        });
        completeStep(step);
      } else {
        _stepFirstTry = false;
        document.querySelectorAll('.mf-item').forEach(function (item) {
          var idx       = parseInt(item.dataset.index);
          var isPicked  = selected[idx] !== undefined;
          var isCorrect = step.items[idx].correct;
          if (isPicked && !isCorrect) item.classList.add('wrong');
          else if (!isPicked && isCorrect) item.classList.add('missed');
        });
        var wrongCount  = selectedIndices.filter(function (i) { return !step.items[i].correct; }).length;
        var missedCount = correctIndices.filter(function (i) { return selected[i] === undefined; }).length;
        var msg = '';
        if (wrongCount)  msg += wrongCount + ' mauvaise(s) espèce(s). ';
        if (missedCount) msg += missedCount + ' espèce(s) manquante(s).';
        showToast(msg.trim() || t('toast_wrong_eco'));
        setTimeout(function () {
          document.querySelectorAll('.mf-item').forEach(function (item) {
            item.classList.remove('wrong', 'missed', 'selected', 'revealed', 'correct');
          });
          selected = {};
          countEl.textContent = '0';
          validateBtn.disabled = true;
        }, 2400);
      }
    });
  }

  // ----- Rebuild listeners : "La naissance de Tuff" -----
  function attachRebuildListeners(step) {
    var slots   = step.rebuildSlots || [];
    var total   = slots.length;
    var current = 0;        // prochain slot à remplir
    var locked  = false;    // verrouille les clics pendant l'épilogue

    var tuff     = document.getElementById('rebuild-tuff');
    var fx       = document.getElementById('rebuild-fx');
    var feedback = document.getElementById('rebuild-feedback');
    var hint     = document.getElementById('rebuild-stage-hint');

    var STAGE_HINTS = [
      'Souvenir flou…',
      'Je deviens visible…',
      'Une couleur claire apparaît…',
      'Une texture naturelle…',
      'Je me solidifie…',
      'Je suis entièrement formé !'
    ];

    // Initialise le Tuff à reconstruire (calques SVG, sans animation d'entrée)
    if (window.Mascotte && tuff) Mascotte.init(tuff, true);

    function setFeedback(msg, type) {
      if (!feedback) return;
      feedback.textContent = msg || '';
      feedback.className = 'rebuild-feedback' + (type ? ' ' + type : '');
    }

    function setStage(n) {
      if (tuff) tuff.setAttribute('data-stage', String(n));
      if (hint) hint.textContent = STAGE_HINTS[n] || '';
    }

    // Petit effet visuel transitoire (aucune dépendance externe)
    function spawnFx(cls, content, life, style) {
      if (!fx) return;
      var el = document.createElement('div');
      el.className = 'rb-fx ' + cls;
      if (content) el.innerHTML = EICO(content, 24);
      if (style) el.style.cssText = style;
      fx.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, life || 1400);
    }

    function playEffect(effect) {
      switch (effect) {
        case 'water':
          spawnFx('rb-fx-drop', '💧', 1300, 'left:' + (35 + Math.random() * 30) + '%;');
          break;
        case 'calcite':
          for (var i = 0; i < 9; i++) {
            (function (n) {
              setTimeout(function () {
                spawnFx('rb-fx-particle', '', 1300,
                  'left:' + (15 + Math.random() * 70) + '%;top:' + (25 + Math.random() * 55) + '%;');
              }, n * 70);
            })(i);
          }
          break;
        case 'moss':
          spawnFx('rb-fx-grow', '🌿', 1600, 'left:24%;');
          spawnFx('rb-fx-grow', '🍃', 1600, 'left:64%;animation-delay:.15s;');
          spawnFx('rb-fx-grow', '🌱', 1600, 'left:46%;animation-delay:.3s;');
          break;
        case 'time':
          spawnFx('rb-fx-time', '⏳', 1700, '');
          break;
        case 'form':
          spawnFx('rb-fx-burst', '', 1100, '');
          break;
      }
    }

    function placeGood(card) {
      var slotEl = document.querySelector('.rb-slot[data-slot="' + current + '"]');
      if (slotEl) {
        slotEl.classList.add('filled');
        var lbl = slotEl.querySelector('.rb-slot-label');
        if (lbl) lbl.textContent = card.querySelector('.rb-card-label').textContent;
      }
      card.classList.add('rb-card-used');
      card.disabled = true;

      playEffect(card.dataset.effect);
      current++;
      setStage(current);

      if (current >= total) {
        finish();
      } else {
        setFeedback('Bravo ! Souvenir n°' + current + ' retrouvé. Continue…', 'ok');
        if (window.Mascotte && tuff) Mascotte.surprise(tuff);
      }
    }

    function finish() {
      locked = true;
      setFeedback('', '');
      setStage(total);
      playEffect('form');
      if (window.Mascotte && tuff) Mascotte.celebrate(tuff);
      setTimeout(function () { completeStep(step); }, 1400);
    }

    document.querySelectorAll('.rb-card').forEach(function (card) {
      card.addEventListener('click', function () {
        if (locked || card.classList.contains('rb-card-used')) return;

        // Carte piège : retour négatif léger, reste corrigeable
        if (card.dataset.kind === 'trap') {
          _stepFirstTry = false;
          card.classList.add('rb-shake');
          setTimeout(function () { card.classList.remove('rb-shake'); }, 520);
          setFeedback(card.dataset.message, 'warn');
          if (window.Mascotte && tuff) Mascotte.sad(tuff);
          return;
        }

        // Bonne carte mais pas la prochaine de la frise
        var order = parseInt(card.dataset.order, 10);
        if (order !== current) {
          _stepFirstTry = false;
          card.classList.add('rb-shake');
          setTimeout(function () { card.classList.remove('rb-shake'); }, 520);
          setFeedback('Hmm… ce n\'est pas la prochaine étape de ma naissance. Cherche ce qui vient avant !', 'warn');
          if (window.Mascotte && tuff) Mascotte.think(tuff);
          return;
        }

        placeGood(card);
      });
    });
  }

  // ----- Observe listeners : "Panorama" -----
  function attachObserveListeners(step) {
    var attempts  = 0;
    var done      = false;
    var startBtn  = document.getElementById('pano-start');
    var intro     = document.getElementById('pano-intro');
    var game      = document.getElementById('pano-game');
    var feedback  = document.getElementById('pano-feedback');
    var imgWrap   = document.getElementById('pano-img-wrap');
    var fx        = document.getElementById('pano-fx');

    function tuffStage() { return document.getElementById('mascot-step'); }

    function setFeedback(msg, type) {
      if (!feedback) return;
      feedback.textContent = msg || '';
      feedback.className = 'pano-feedback' + (type ? ' ' + type : '');
    }

    // Démarrage : on dévoile l'image et les choix
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        if (intro) intro.style.display = 'none';
        if (game) game.style.display = 'block';
        setFeedback('', '');
        if (game) game.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    function highlightCorrect() {
      document.querySelectorAll('.pano-choice').forEach(function (b) {
        if (b.dataset.value === step.correctAnswer) b.classList.add('correct');
      });
    }

    function revealAndComplete() {
      done = true;
      document.querySelectorAll('.pano-choice').forEach(function (b) { b.disabled = true; });
      // Révélation progressive N&B → couleur
      if (imgWrap) imgWrap.classList.add('revealed');
      // Petites particules lumineuses
      if (fx) {
        for (var i = 0; i < 12; i++) {
          (function (n) {
            setTimeout(function () {
              var p = document.createElement('div');
              p.className = 'pano-spark';
              p.style.cssText = 'left:' + (10 + Math.random() * 80) + '%;top:' + (15 + Math.random() * 70) + '%;';
              fx.appendChild(p);
              setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 1300);
            }, n * 55);
          })(i);
        }
      }
      if (window.Mascotte) {
        var st = tuffStage();
        if (st) Mascotte.celebrate(st);
      }
      setTimeout(function () { completeStep(step); }, 1600);
    }

    document.querySelectorAll('.pano-choice').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (done) return;
        var val = btn.dataset.value;

        if (val === step.correctAnswer) {
          btn.classList.add('correct');
          setFeedback('Bien vu ! Tu as l\'œil d\'un vrai explorateur.', 'ok');
          setTimeout(revealAndComplete, 650);
          return;
        }

        // Mauvaise réponse — jamais bloquant
        attempts++;
        _stepFirstTry = false;
        btn.classList.add('wrong');
        btn.disabled = true;

        if (attempts >= 2) {
          // Après 2 erreurs : on montre la bonne réponse pour ne pas frustrer
          highlightCorrect();
          setFeedback('La bonne réponse était : ' + step.correctAnswer + '. Pas de souci — on observe et on apprend !', 'ok');
          setTimeout(revealAndComplete, 1200);
        } else {
          setFeedback('Presque ! Regarde encore mieux les détails autour de toi. La nature cache parfois ses indices.', 'warn');
          if (window.Mascotte) {
            var st = tuffStage();
            if (st) Mascotte.think(st);
          }
        }
      });
    });
  }

  // ----- Lab listeners : "L'attente devant la passerelle" -----
  function attachLabListeners(step) {
    var elements = step.elements || {};
    var keys = Object.keys(elements);
    var values = {};
    var solved = false;

    var intro    = document.getElementById('lab-intro');
    var game     = document.getElementById('lab-game');
    var startBtn = document.getElementById('lab-start');
    var water    = document.getElementById('lab-water');
    var fx       = document.getElementById('lab-fx');
    var feedback = document.getElementById('lab-feedback');
    var testBtn  = document.getElementById('lab-test');
    var retryBtn = document.getElementById('lab-retry');

    // Tuff chimiste dédié (mascotte dessinée dans assets/img/mascotte-blouse)
    function labTuff()  { return document.getElementById('lab-tuff'); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    // Réactions de Tuff via classes CSS (act / win / fail)
    function tuffReactClass(cls, dur) {
      var st = labTuff();
      if (!st) return;
      st.classList.remove('lt-act', 'lt-win', 'lt-fail');
      void st.offsetWidth; // relance l'animation
      st.classList.add(cls);
      setTimeout(function () { if (st) st.classList.remove(cls); }, dur || 600);
    }

    // Humeur de Tuff : on n'affiche JAMAIS les deux versions à demi en même temps.
    // Bascule nette (en fondu) entre Tuff normal et Tuff en feu, avec hystérésis.
    var burning = false;
    function avgDeviation() {
      var sum = 0, n = 0;
      keys.forEach(function (k) {
        var r = (elements[k] && elements[k].targetRange) || [0, 100];
        var v = values[k] != null ? values[k] : 50;
        var d = (v < r[0]) ? (r[0] - v) : (v > r[1] ? (v - r[1]) : 0);
        sum += d; n++;
      });
      return n ? sum / n : 0;
    }
    function applyMood() {
      var normal = document.getElementById('lab-normal');
      var feu = document.getElementById('lab-feu');
      var st = labTuff();
      if (normal) normal.style.opacity = burning ? '0' : '1';
      if (feu) feu.style.opacity = burning ? '1' : '0';
      if (st) st.classList.toggle('lt-burning', burning);
    }

    // Effets transitoires sur la mascotte (explosion, fumée…)
    function spawnTuffFx(cls, content, life, style) {
      var fx = document.getElementById('lab-tuff-fx');
      if (!fx) return;
      var el = document.createElement('span');
      el.className = 'lt-fx-item ' + cls;
      if (content) el.innerHTML = EICO(content, 24);
      if (style) el.style.cssText = style;
      fx.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, life || 1200);
    }

    // ✨💥 Animation : Tuff explose / prend feu avant d'arriver à sa forme cramée
    function igniteTuff() {
      var wrap = document.getElementById('lab-tuff-wrap');
      if (wrap) { wrap.classList.remove('lt-exploding'); void wrap.offsetWidth; wrap.classList.add('lt-exploding'); setTimeout(function () { if (wrap) wrap.classList.remove('lt-exploding'); }, 600); }
      spawnTuffFx('lt-flash', '', 440, '');
      spawnTuffFx('lt-boom', '💥', 650, '');
      for (var i = 0; i < 7; i++) {
        (function (n) {
          setTimeout(function () {
            spawnTuffFx('lt-puff', '💨', 1100, 'left:' + (18 + Math.random() * 64) + '%;top:' + (14 + Math.random() * 44) + '%;');
            spawnTuffFx('lt-spark', (Math.random() < 0.5 ? '🔥' : '✨'), 900, 'left:' + (24 + Math.random() * 52) + '%;top:' + (26 + Math.random() * 44) + '%;');
          }, n * 55);
        })(i);
      }
    }
    // Petite bouffée de soulagement quand il « s'éteint »
    function cooldownTuff() {
      spawnTuffFx('lt-puff', '💨', 1000, 'left:46%;top:24%;');
      spawnTuffFx('lt-puff', '💨', 1000, 'left:56%;top:30%;animation-delay:.12s;');
    }

    function updateTuffMood() {
      var avg = avgDeviation();
      var was = burning;
      // Hystérésis : s'enflamme au-delà de 22, redevient normal en dessous de 14
      if (!burning && avg >= 22) burning = true;
      else if (burning && avg <= 14) burning = false;
      if (burning !== was) {
        if (burning) igniteTuff();
        else cooldownTuff();
      }
      applyMood();
    }
    function clearTuffFire() {
      burning = false;
      applyMood();
    }

    function setFeedback(msg, type) {
      if (!feedback) return;
      feedback.textContent = msg || '';
      feedback.className = 'lab-feedback' + (type ? ' ' + type : '');
    }

    // Couleur de l'eau calculée en direct à partir des 3 dosages
    function updateWater(forceColor) {
      if (!water) return;
      if (forceColor) { water.style.background = forceColor; return; }
      var s = values.sunlight  != null ? values.sunlight  : 50;
      var c = values.limestone != null ? values.limestone : 50;
      var d = values.depth     != null ? values.depth     : 50;
      var hue = clamp(170 + (d - 50) * 0.4, 158, 200);       // profondeur → vers le bleu
      var sat = clamp(22 + s * 0.55 - Math.max(0, c - 65) * 1.6, 6, 90); // lumière vivifie, calcaire excessif délave
      var light = clamp(30 + c * 0.34 + s * 0.08, 22, 94);   // calcaire laiteux éclaircit
      water.style.background =
        'linear-gradient(180deg, hsl(' + hue + ',' + sat + '%,' + Math.min(96, light + 10) + '%) 0%, hsl(' +
        hue + ',' + sat + '%,' + light + '%) 100%)';
    }

    function spawnFx(cls, content, life, style) {
      if (!fx) return;
      var el = document.createElement('div');
      el.className = 'lab-fx-item ' + cls;
      if (content) el.innerHTML = EICO(content, 24);
      if (style) el.style.cssText = style;
      fx.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, life || 1500);
    }

    function inRange(key) {
      var r = (elements[key] && elements[key].targetRange) || [0, 100];
      var v = values[key] != null ? values[key] : 50;
      return v >= r[0] && v <= r[1];
    }

    // Statut gradué par élément (chaud/froid) : logique mais non trivial.
    // On ne montre PAS la zone exacte : on guide par "presque / encore".
    function updateStatus(k) {
      var el = document.getElementById('lab-status-' + k);
      if (!el) return;
      var r = (elements[k] && elements[k].targetRange) || [0, 100];
      var v = values[k] != null ? values[k] : 50;
      if (v >= r[0] && v <= r[1]) {
        el.textContent = '✓ parfait';
        el.className = 'lab-ctrl-status ok';
        return;
      }
      var below = v < r[0];
      var dist = below ? (r[0] - v) : (v - r[1]);
      var dir = below ? '↑' : '↓';
      if (dist <= 12) {
        el.textContent = 'presque… ' + dir + ' un peu';
        el.className = 'lab-ctrl-status warm';
      } else {
        el.textContent = dir + ' encore loin';
        el.className = 'lab-ctrl-status off';
      }
    }
    function updateAllStatus() { keys.forEach(updateStatus); }

    // Tuff "agit" sur la solution quand on dose (throttle)
    var lastReact = 0;
    function tuffReact() {
      var now = Date.now();
      if (now - lastReact < 520) return;
      lastReact = now;
      tuffReactClass('lt-act', 420);            // Tuff réagit pendant qu'on dose
      // étincelle "magique" qui tombe dans le bécher
      spawnFx('lab-magic', '✨', 800, 'left:' + (20 + Math.random() * 55) + '%;top:6%;');
    }

    // ── Démarrage ──
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        if (intro) intro.style.display = 'none';
        if (game) game.style.display = 'block';
        tuffReactClass('lt-act', 500);
        updateWater();
        updateAllStatus();
        updateTuffMood();
        setFeedback('Approche-toi du bleu de l\'objectif : ajuste chaque élément (suis les indices ✓).', '');
        if (game) game.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    // ── Curseurs (dosage temps réel) ──
    keys.forEach(function (k) {
      var range = document.getElementById('lab-range-' + k);
      if (!range) return;
      values[k] = parseInt(range.value, 10);
      range.addEventListener('input', function () {
        values[k] = parseInt(range.value, 10);
        updateWater();
        updateStatus(k);
        updateTuffMood();
        if (solved) return;
        tuffReact();
        // Si on était en état d'échec, on nettoie discrètement
        if (retryBtn && retryBtn.style.display !== 'none') {
          retryBtn.style.display = 'none';
          if (testBtn) testBtn.style.display = '';
          setFeedback('', '');
        }
      });
    });

    // ── Réussite ──
    function succeed() {
      solved = true;
      keys.forEach(function (k) { var r = document.getElementById('lab-range-' + k); if (r) r.disabled = true; });
      if (testBtn) testBtn.disabled = true;
      updateWater('linear-gradient(180deg, #6fe3e0 0%, #1fb6c4 55%, #1796b8 100%)');
      if (water) water.classList.add('lab-water-success');
      clearTuffFire();
      setFeedback('', '');
      for (var i = 0; i < 14; i++) {
        (function (n) {
          setTimeout(function () {
            spawnFx('lab-spark', '', 1200,
              'left:' + (12 + Math.random() * 76) + '%;top:' + (15 + Math.random() * 65) + '%;');
          }, n * 55);
        })(i);
      }
      tuffReactClass('lt-win', 1000);
      setTimeout(function () { completeStep(step); }, 1700);
    }

    // ── Échec (humoristique) ──
    function fail() {
      _stepFirstTry = false;

      var c = values.limestone != null ? values.limestone : 50;
      var d = values.depth != null ? values.depth : 50;
      var s = values.sunlight != null ? values.sunlight : 50;
      var rc = (elements.limestone && elements.limestone.targetRange) || [40, 60];
      var rd = (elements.depth && elements.depth.targetRange) || [65, 85];
      var rs = (elements.sunlight && elements.sunlight.targetRange) || [60, 80];

      var reason, badColor;
      if (c > rc[1]) {
        reason = 'Trop de calcaire — l\'eau devient toute blanche et trouble !';
        badColor = 'linear-gradient(180deg,#f4f4ef 0%,#d9d8cf 100%)';
        spawnFx('lab-smoke', '💨', 1600, 'left:38%;');
        spawnFx('lab-smoke', '💨', 1700, 'left:56%;animation-delay:.2s;');
      } else if (d > rd[1] || s < rs[0]) {
        reason = (s < rs[0]) ? 'Pas assez de lumière — l\'eau reste terne et sombre…'
                             : 'Trop profond — l\'eau vire au sombre…';
        badColor = 'linear-gradient(180deg,#2a3b3f 0%,#16242a 100%)';
        spawnFx('lab-flame', '🔥', 1500, 'left:48%;');
      } else if (c < rc[0]) {
        reason = 'Pas assez de calcaire — l\'eau reste fade et transparente.';
        badColor = 'linear-gradient(180deg,#cfe6e4 0%,#bcd4d3 100%)';
        spawnFx('lab-bubble', '🫧', 1500, 'left:45%;');
      } else if (d < rd[0]) {
        reason = 'Pas assez de profondeur — la couleur ne prend pas.';
        badColor = 'linear-gradient(180deg,#bfe0c8 0%,#9fc7ad 100%)';
        spawnFx('lab-bubble', '🫧', 1500, 'left:52%;');
      } else {
        reason = 'Mélange incohérent — gloubi-boulga garanti !';
        badColor = 'linear-gradient(180deg,#8a7d3a 0%,#5e4f2a 100%)';
        spawnFx('lab-flame', '🔥', 1500, 'left:42%;');
        spawnFx('lab-smoke', '💨', 1600, 'left:58%;');
      }

      updateWater(badColor);
      if (water) {
        water.classList.add('lab-water-bad');
        setTimeout(function () { if (water) water.classList.remove('lab-water-bad'); }, 700);
      }
      spawnFx('lab-spill', '', 900, '');

      var quips = step.failMessages || ['Oups… on recommence !'];
      var quip = quips[Math.floor(Math.random() * quips.length)];
      setFeedback(reason + ' ' + quip, 'warn');

      tuffReactClass('lt-fail', 600);

      if (testBtn) testBtn.style.display = 'none';
      if (retryBtn) retryBtn.style.display = '';
    }

    if (testBtn) {
      testBtn.addEventListener('click', function () {
        if (solved) return;
        var allGood = keys.every(function (k) { return inRange(k); });
        if (allGood) succeed(); else fail();
      });
    }

    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        retryBtn.style.display = 'none';
        if (testBtn) testBtn.style.display = '';
        setFeedback('Réessaie : suis les indices (presque / encore loin) pour viser le bleu.', '');
        if (water) water.classList.remove('lab-water-bad');
        updateWater();
        updateAllStatus();
        updateTuffMood();
        tuffReactClass('lt-act', 400);
      });
    }
  }

  // ----- Ecosystem listeners : "La Bresque vivante" -----
  function attachEcosystemListeners(step) {
    var elements = step.elements || [];
    var total = elements.length;
    var byName = {};
    elements.forEach(function (e) { byName[e.name] = e; });
    var zoneAnim = { underwater: 'swim', surface: 'glide', banks: 'grow', trees: 'fly' };

    var placed = 0;
    var finalActions = (step.finalMission && step.finalMission.actions) || [];
    var finalDone = {};
    var selected = null;
    var ended = false;

    var intro    = document.getElementById('eco-intro');
    var game     = document.getElementById('eco-game');
    var startBtn = document.getElementById('eco-start');
    var feedback = document.getElementById('eco-feedback');
    var tray     = document.getElementById('eco-tray');
    var finalBox = document.getElementById('eco-final');

    function tuff() { return document.getElementById('mascot-step'); }
    function setFeedback(msg, type) {
      if (!feedback) return;
      feedback.textContent = msg || '';
      feedback.className = 'eco-feedback' + (type ? ' ' + type : '');
    }
    function setGauge() {
      var per = total > 0 ? 90 / total : 0;
      var finalPct = finalActions.length ? (Object.keys(finalDone).length * (10 / finalActions.length)) : 0;
      var pct = Math.round(Math.min(100, placed * per + finalPct));
      var fill = document.getElementById('eco-fill');
      var lbl = document.getElementById('eco-pct');
      if (fill) fill.style.width = pct + '%';
      if (lbl) lbl.textContent = pct + '%';
    }

    function selectCard(card) {
      if (selected === card) { card.classList.remove('selected'); selected = null; return; }
      if (selected) selected.classList.remove('selected');
      selected = card;
      card.classList.add('selected');
      setFeedback('Touche la zone où vit « ' + card.dataset.name +' ».', '');
    }

    function placeInZone(zoneEl) {
      if (!selected) { setFeedback('Choisis d\'abord un habitant à placer.', ''); return; }
      var zoneId = zoneEl.dataset.zone;
      var el = byName[selected.dataset.name];
      if (!el) return;

      if (el.zone === zoneId) {
        // Bon placement
        var items = document.getElementById('eco-items-' + zoneId);
        if (items) {
          var chip = document.createElement('span');
          chip.className = 'eco-chip';
          chip.title = el.name;
          var inner = document.createElement('span');
          inner.className = 'eco-chip-in eco-anim-' + (zoneAnim[zoneId] || 'grow');
          inner.innerHTML = EICO(el.icon || '🔹', 20);
          chip.appendChild(inner);
          items.appendChild(chip);
        }
        zoneEl.classList.add('eco-zone-good');
        setTimeout(function () { zoneEl.classList.remove('eco-zone-good'); }, 700);
        selected.classList.add('eco-card-placed');
        var done = selected;
        setTimeout(function () { if (done && done.parentNode) done.parentNode.removeChild(done); }, 260);
        selected = null;
        placed++;
        setGauge();
        setFeedback(el.success || 'Bien joué !', 'ok');
        if (window.Mascotte) { var st = tuff(); if (st) Mascotte.celebrate(st); }
        if (placed >= total) setTimeout(startFinal, 900);
      } else {
        // Mauvais placement — non bloquant
        _stepFirstTry = false;
        zoneEl.classList.add('eco-zone-bad');
        selected.classList.add('eco-shake');
        var bad = selected;
        setTimeout(function () {
          zoneEl.classList.remove('eco-zone-bad');
          if (bad) bad.classList.remove('eco-shake');
        }, 600);
        setFeedback(el.wrong || 'Presque ! Essaie une autre zone.', 'warn');
        if (window.Mascotte) { var st = tuff(); if (st) Mascotte.think(st); }
      }
    }

    // ── Mission de protection finale ──
    function markFinal(id) {
      if (finalDone[id]) return;
      finalDone[id] = true;
      var a = finalActions.filter(function (x) { return x.id === id; })[0];
      var card = document.querySelector('.eco-act[data-id="' + id + '"]');
      if (card) {
        card.classList.add('done');
        card.disabled = true;
        var chk = card.querySelector('.eco-act-check');
        if (chk) chk.textContent = '✓';
      }
      setGauge();
      if (a) setFeedback(a.done, 'ok');
      if (window.Mascotte) { var st = tuff(); if (st) Mascotte.wave(st); }
      if (Object.keys(finalDone).length >= finalActions.length) finishEco();
    }

    function buildFinalActions() {
      var wrap = document.getElementById('eco-actions');
      if (!wrap) return;
      var h = '';
      finalActions.forEach(function (a) {
        var hint = (a.id === 'calm') ? '<span class="eco-act-hint">maintiens</span>' : '';
        h += '<button type="button" class="eco-act' + (a.id === 'calm' ? ' eco-act-hold' : '') + '" data-id="' + sanitize(a.id) + '">';
        h += '<span class="eco-act-icon">' + EICO(a.icon || '✨', 24) + '</span>';
        h += '<span class="eco-act-label">' + sanitize(a.label) + '</span>';
        h += hint;
        h += '<span class="eco-act-check" aria-hidden="true"></span>';
        h += '<span class="eco-act-hold-fill"></span>';
        h += '</button>';
      });
      wrap.innerHTML = h;

      // Câblage : tap pour déchet/herbes, appui maintenu pour calmer l'eau
      wrap.querySelectorAll('.eco-act').forEach(function (btn) {
        var id = btn.dataset.id;
        if (id === 'calm') {
          var holdT = null;
          var cancel = function () {
            if (holdT) { clearTimeout(holdT); holdT = null; }
            btn.classList.remove('holding');
          };
          btn.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            if (finalDone[id]) return;
            btn.classList.add('holding');
            holdT = setTimeout(function () { btn.classList.remove('holding'); markFinal('calm'); }, 1300);
          });
          btn.addEventListener('pointerup', cancel);
          btn.addEventListener('pointerleave', cancel);
          btn.addEventListener('pointercancel', cancel);
          btn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); markFinal('calm'); } });
        } else {
          btn.addEventListener('click', function () {
            btn.classList.add('eco-act-fire');
            markFinal(id);
          });
        }
      });
    }

    function startFinal() {
      if (tray) tray.style.display = 'none';
      var fi = document.getElementById('eco-final-intro');
      if (fi) fi.textContent = (step.finalMission && step.finalMission.intro) || '';
      if (finalBox) finalBox.style.display = 'block';
      buildFinalActions();
      setFeedback('', '');
      if (window.Mascotte) { var st = tuff(); if (st) Mascotte.surprise(st); }
      if (finalBox) finalBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function finishEco() {
      if (ended) return;
      ended = true;
      setGauge();
      setFeedback('', '');
      if (window.Mascotte) { var st = tuff(); if (st) Mascotte.celebrate(st); }
      setTimeout(function () { completeStep(step); }, 1500);
    }

    // ── Démarrage ──
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        if (intro) intro.style.display = 'none';
        if (game) game.style.display = 'block';
        setGauge();
        setFeedback('Touche un habitant, puis la zone où il vit.', '');
        if (window.Mascotte) { var st = tuff(); if (st) Mascotte.think(st); }
        if (game) game.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    // Cartes
    document.querySelectorAll('.eco-card').forEach(function (card) {
      card.addEventListener('click', function () {
        if (card.classList.contains('eco-card-placed')) return;
        selectCard(card);
      });
    });

    // Zones
    document.querySelectorAll('.eco-zone').forEach(function (zone) {
      zone.addEventListener('click', function () { placeInZone(zone); });
    });
  }

  // ----- Village listeners : "Les empreintes du village" -----
  function attachVillageListeners(step) {
    var stamps = step.stamps || [];
    var req = step.requiredStamps || 2;
    var rewards = step.rewards || {};
    var byCode = {}, byQr = {}, byId = {};
    stamps.forEach(function (s) { byCode[String(s.manualCode)] = s; byQr[s.qrValue] = s; byId[s.id] = s; });

    if (!progress.villageStamps) progress.villageStamps = [];
    if (!progress.villageActions) progress.villageActions = [];

    var feedback = document.getElementById('vlg-feedback');
    function tuff() { return document.getElementById('mascot-step'); }
    function setFeedback(msg, type) {
      if (!feedback) return;
      feedback.textContent = msg || '';
      feedback.className = 'vlg-feedback' + (type ? ' ' + type : '');
    }
    function count() { return progress.villageStamps.length; }

    var completionGiven = progress.completedSteps.indexOf(step.id) !== -1;
    var fcBadge = (rewards.fullCompletion && rewards.fullCompletion.badge) || '';
    var fullGiven = fcBadge && (progress.badges || []).indexOf(fcBadge) !== -1;

    function updateProgressUI() {
      var el = document.getElementById('vlg-progress');
      if (!el) return;
      if (count() >= req) {
        el.innerHTML = '<span class="vlg-prog-ok">✓ ' + count() + ' / ' + stamps.length + ' empreintes — épreuve validée</span>';
      } else {
        el.textContent = count() + ' / ' + req + ' empreintes nécessaires';
      }
    }
    function renderStampState() {
      stamps.forEach(function (s) {
        var got = progress.villageStamps.indexOf(s.id) !== -1;
        var cell = document.getElementById('vlg-stamp-' + s.id);
        if (!cell) return;
        cell.classList.toggle('got', got);
        var ic = cell.querySelector('.vlg-stamp-icon');
        if (ic) ic.innerHTML = got ? EICO(s.icon || '✅', 30) : ICO('lock', 30);
      });
    }

    function markCompleted() {
      if (progress.completedSteps.indexOf(step.id) === -1) {
        progress.completedSteps.push(step.id);
        _trailAnimatePending = true;
      }
      var TOTAL = steps.length || 14;
      if (step.id >= progress.currentStep) progress.currentStep = Math.min(step.id + 1, TOTAL + 1);
      if (progress.completedSteps.length === TOTAL) progress.badge = true;
      saveProgress();
      renderAll();
      if (progress.completedSteps.length === TOTAL && progress.badge && !progress._parcoursBonus) {
        progress._parcoursBonus = true; saveProgress();
        setTimeout(function () { awardCailloux(50, false); showToast(t('toast_full_bonus')); }, 800);
      }
    }

    function showReward(msg, badge, bonus) {
      var box = document.getElementById('vlg-reward');
      if (!box) return;
      var h = '<div class="vlg-reward-card' + (bonus ? ' bonus' : '') + '">';
      h += '<div class="vlg-reward-icon">' + (bonus ? ICO('medal', 40) : ICO('party', 40)) + '</div>';
      h += '<p>' + sanitize(msg) + '</p>';
      if (badge) {
        h += '<div class="badge-unlock"><span class="badge-unlock-icon">' + badgeIcon(badge) + '</span>';
        h += '<div class="badge-unlock-text"><span class="badge-unlock-tag">Badge débloqué</span><strong>' + sanitize(badge) + '</strong></div></div>';
      }
      h += '</div>';
      box.innerHTML = h;
      box.style.display = 'block';
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function checkRewards() {
      if (!completionGiven && count() >= req) {
        completionGiven = true;
        var comp = rewards.completion || {};
        if (comp.badge && progress.badges.indexOf(comp.badge) === -1) progress.badges.push(comp.badge);
        markCompleted();
        if (comp.stones) awardCailloux(comp.stones, false);
        showReward(comp.message || 'Épreuve validée !', comp.badge, false);
        revealFinal();
        if (window.Mascotte) { var st = tuff(); if (st) Mascotte.celebrate(st); }
      }
      var fc = rewards.fullCompletion || {};
      if (!fullGiven && count() >= (fc.requiredStamps || stamps.length)) {
        fullGiven = true;
        if (fc.badge && progress.badges.indexOf(fc.badge) === -1) progress.badges.push(fc.badge);
        if (fc.bonusStones) awardCailloux(fc.bonusStones, false);
        saveProgress(); renderAll();
        showReward(fc.message || 'Carnet complet !', fc.badge, true);
      }
    }

    function validateStamp(id) {
      var s = byId[id];
      if (!s) return;
      if (progress.villageStamps.indexOf(id) !== -1) { setFeedback('Empreinte « ' + s.name + ' » déjà trouvée !', ''); return; }
      progress.villageStamps.push(id);
      saveProgress();
      renderStampState();
      var cell = document.getElementById('vlg-stamp-' + id);
      if (cell) { cell.classList.add('vlg-just'); setTimeout(function () { if (cell) cell.classList.remove('vlg-just'); }, 900); }
      updateProgressUI();
      setFeedback(s.success || 'Empreinte débloquée !', 'ok');
      if (window.Mascotte) { var st = tuff(); if (st) Mascotte.surprise(st); }
      checkRewards();
    }

    // ── Scène finale : dépense des cailloux ──
    function sceneEffect(id) {
      var layer = document.getElementById('vlg-scene-layer');
      var scene = document.getElementById('vlg-scene');
      function add(em, cls) {
        if (!layer) return;
        var s = document.createElement('span');
        s.className = 'vlg-scene-item ' + (cls || '');
        s.innerHTML = EICO(em, 22);
        s.style.left = (8 + Math.random() * 82) + '%';
        s.style.bottom = (8 + Math.random() * 34) + '%';
        layer.appendChild(s);
      }
      switch (id) {
        case 'flowers': add('🌸'); add('🌼'); add('🌷'); break;
        case 'wall':    add('🧱'); add('🧱'); break;
        case 'bresque': add('🐸'); add('🐟'); add('🌿'); break;
        case 'clean':   if (scene) scene.classList.add('vlg-clean'); add('✨'); add('✨'); break;
        case 'lights':  if (scene) scene.classList.add('vlg-lit'); add('🪟'); add('🪟'); break;
      }
    }
    function refreshAfford() {
      document.querySelectorAll('.vlg-act').forEach(function (btn) {
        if (btn.classList.contains('done')) return;
        var cost = parseInt(btn.dataset.cost, 10) || 0;
        btn.disabled = (progress.cailloux || 0) < cost;
      });
    }
    function doAction(btn) {
      var id = btn.dataset.id;
      var cost = parseInt(btn.dataset.cost, 10) || 0;
      if (progress.villageActions.indexOf(id) !== -1) return;
      if ((progress.cailloux || 0) < cost) { setFeedback('Il te faut ' + cost + ' cailloux pour cette action.', 'warn'); return; }
      progress.cailloux -= cost;
      progress.villageActions.push(id);
      saveProgress();
      renderCaillouxBar();
      btn.classList.add('done'); btn.disabled = true;
      var costEl = btn.querySelector('.vlg-act-cost'); if (costEl) costEl.textContent = '✓';
      var a = (step.finalActions || []).filter(function (x) { return x.id === id; })[0];
      sceneEffect(id);
      setFeedback((a && a.message) || 'Merci !', 'ok');
      if (window.Mascotte) { var st = tuff(); if (st) Mascotte.wave(st); }
      refreshAfford();
    }
    function buildActions() {
      var wrap = document.getElementById('vlg-actions');
      if (!wrap) return;
      var acts = step.finalActions || [];
      var h = '';
      acts.forEach(function (a) {
        var done = progress.villageActions.indexOf(a.id) !== -1;
        h += '<button type="button" class="vlg-act' + (done ? ' done' : '') + '" data-id="' + sanitize(a.id) + '" data-cost="' + a.cost + '"' + (done ? ' disabled' : '') + '>';
        h += '<span class="vlg-act-icon">' + EICO(a.icon || '✨', 24) + '</span>';
        h += '<span class="vlg-act-name">' + sanitize(a.name) + '</span>';
        h += '<span class="vlg-act-cost">' + (done ? '✓' : (a.cost + ' ' + ICO('stone', 16))) + '</span>';
        h += '</button>';
      });
      wrap.innerHTML = h;
      wrap.querySelectorAll('.vlg-act').forEach(function (btn) {
        btn.addEventListener('click', function () { doAction(btn); });
      });
      // Rejoue les effets des actions déjà réalisées (revisite)
      (step.finalActions || []).forEach(function (a) {
        if (progress.villageActions.indexOf(a.id) !== -1) sceneEffect(a.id);
      });
      refreshAfford();
    }
    var finalRevealed = false;
    function revealFinal() {
      if (finalRevealed) return;
      finalRevealed = true;
      var fin = document.getElementById('vlg-final');
      if (fin) fin.style.display = 'block';
    }

    function showConclusion() {
      var c = document.getElementById('vlg-conclusion');
      if (!c) return;
      var h = '<div class="success-message">';
      h += '<div class="success-icon">' + ICO('party', 40) + '</div>';
      h += '<p>' + sanitize(step.successMessage) + '</p>';
      if (step.mascotFinal) h += '<div class="vlg-tuff-final"><p>« ' + sanitize(step.mascotFinal) + ' »</p></div>';
      h += '<button class="btn" onclick="window.__showBadge()">Voir mes badges ' + ICO('shield', 20) + '</button>';
      h += '</div>';
      c.innerHTML = h;
      c.style.display = 'block';
      c.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      if (window.Mascotte) { var st = tuff(); if (st) Mascotte.celebrate(st); }
    }

    // ── Validation manuelle ──
    function showManual() {
      var m = document.getElementById('vlg-manual');
      if (m) m.style.display = 'flex';
      var c = document.getElementById('vlg-code');
      if (c) c.focus();
    }
    var manualToggle = document.getElementById('vlg-manual-toggle');
    if (manualToggle) manualToggle.addEventListener('click', showManual);
    var codeOk = document.getElementById('vlg-code-ok');
    var codeInput = document.getElementById('vlg-code');
    function submitCode() {
      var v = (codeInput && codeInput.value || '').trim();
      if (!/^\d{3}$/.test(v)) { setFeedback('Entre un code à 3 chiffres.', 'warn'); return; }
      var s = byCode[v];
      if (!s) { setFeedback('Ce code ne correspond à aucune empreinte. Vérifie le panneau et réessaie.', 'warn'); return; }
      if (codeInput) codeInput.value = '';
      validateStamp(s.id);
    }
    if (codeOk) codeOk.addEventListener('click', submitCode);
    if (codeInput) codeInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') submitCode(); });

    // ── Validation par QR (jsQR local + BarcodeDetector si dispo) — hors-ligne, marche sur iPhone ──
    var scanBtn = document.getElementById('vlg-scan');
    if (scanBtn) scanBtn.addEventListener('click', function () {
      var hasGUM   = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      var hasJsQR  = (typeof window.jsQR === 'function');
      var hasBD    = ('BarcodeDetector' in window);
      if (!hasGUM || (!hasJsQR && !hasBD)) {
        setFeedback('Le scan n\'est pas disponible ici. Utilise « Entrer un code » (sous chaque panneau).', 'warn');
        showManual();
        return;
      }
      var overlay = document.getElementById('vlg-scanner');
      var video   = document.getElementById('vlg-video');
      var detector = hasBD ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
      var canvas   = document.createElement('canvas');
      var ctx      = canvas.getContext('2d', { willReadFrequently: true });
      var stream = null, raf = null, stopped = false;

      function stop() {
        stopped = true;
        if (raf) cancelAnimationFrame(raf);
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
        if (overlay) overlay.style.display = 'none';
      }
      function handle(val) {
        var hit = val && byQr[val];
        if (hit) { stop(); validateStamp(hit.id); return true; }
        return false;
      }
      var closeBtn = document.getElementById('vlg-scan-close');
      if (closeBtn) closeBtn.onclick = stop;
      if (overlay) overlay.style.display = 'flex';

      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (st) {
        stream = st;
        video.srcObject = st;
        video.setAttribute('playsinline', '');
        video.muted = true;
        var p = video.play(); if (p && p.catch) p.catch(function () {});

        function loop() {
          if (stopped) return;
          if (video.readyState >= 2 && video.videoWidth) {
            if (detector) {
              detector.detect(video).then(function (codes) {
                if (stopped) return;
                for (var i = 0; i < codes.length; i++) { if (handle(codes[i].rawValue)) return; }
                raf = requestAnimationFrame(loop);
              }).catch(function () { if (!stopped) raf = requestAnimationFrame(loop); });
              return;
            }
            // Voie jsQR (iOS/Safari & navigateurs sans BarcodeDetector)
            var w = video.videoWidth, h = video.videoHeight;
            var scale = Math.min(1, 480 / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
            canvas.width = cw; canvas.height = ch;
            ctx.drawImage(video, 0, 0, cw, ch);
            try {
              var img = ctx.getImageData(0, 0, cw, ch);
              var res = window.jsQR(img.data, cw, ch, { inversionAttempts: 'dontInvert' });
              if (res && res.data && handle(res.data)) return;
            } catch (e) { /* getImageData peut échouer la 1re frame */ }
          }
          raf = requestAnimationFrame(loop);
        }
        raf = requestAnimationFrame(loop);
      }).catch(function () {
        if (overlay) overlay.style.display = 'none';
        setFeedback('Caméra indisponible (autorise l\'accès, ou utilise « Entrer un code »).', 'warn');
        showManual();
      });
    });

    // ── État initial (reflète la progression persistée) ──
    renderStampState();
    updateProgressUI();
    if (count() >= req) revealFinal();
    var finishBtn = document.getElementById('vlg-finish');
    if (finishBtn) finishBtn.addEventListener('click', function () { showEndScreen(false); });
  }

  // ----- Pact listeners : "Le pacte de Tuff" -----
  function attachPactListeners(step) {
    var videoPhase = document.getElementById('pact-video-phase');
    var rulesPhase = document.getElementById('pact-rules-phase');
    var video      = document.getElementById('pact-video');
    var errBox     = document.getElementById('pact-video-error');
    var skipBtn    = document.getElementById('pact-skip');
    var contBtn    = document.getElementById('pact-error-continue');
    var check      = document.getElementById('pact-check');
    var startBtn   = document.getElementById('pact-start');
    var shown = false;

    function showRules() {
      if (shown) return;
      shown = true;
      if (video) { try { video.pause(); } catch (e) {} }
      if (videoPhase) videoPhase.style.display = 'none';
      if (rulesPhase) rulesPhase.style.display = 'block';
      if (rulesPhase) rulesPhase.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function showError() {
      if (shown) return;
      if (errBox) errBox.style.display = 'block';
      if (video) video.style.display = 'none';
    }

    if (video) {
      video.addEventListener('ended', showRules);
      video.addEventListener('error', showError, true);
      var src = video.querySelector('source');
      if (src) src.addEventListener('error', showError);
    }
    if (skipBtn) skipBtn.addEventListener('click', showRules);
    if (contBtn) contBtn.addEventListener('click', showRules);

    if (check && startBtn) {
      check.addEventListener('change', function () {
        if (check.checked) {
          startBtn.disabled = false;
          startBtn.textContent = step.nextButtonText || 'Commencer l\'aventure';
        } else {
          startBtn.disabled = true;
          startBtn.textContent = step.disabledButtonText || 'Accepte le pacte pour commencer';
        }
      });
      startBtn.addEventListener('click', function () {
        if (!check.checked) return;
        try { localStorage.setItem(step.localStorageKey || 'tuffPactAccepted', 'true'); } catch (e) {}
        completeStep(step);
      });
    }
  }

  // ===== COMPLÉTION =====
  function completeStep(step) {
    if (progress.completedSteps.indexOf(step.id) === -1) {
      progress.completedSteps.push(step.id);
      _trailAnimatePending = true; // animera le tracé au prochain affichage carte
    }
    var TOTAL = steps.length || 14;
    if (step.id >= progress.currentStep) {
      progress.currentStep = Math.min(step.id + 1, TOTAL + 1);
    }

    // Badge final
    if (progress.completedSteps.length === TOTAL) {
      progress.badge = true;
    }

    // Badge spécifique d'étape (ex. "Mémoire de Tuff retrouvée")
    if (step.badge) {
      if (!progress.badges) progress.badges = [];
      if (progress.badges.indexOf(step.badge) === -1) {
        progress.badges.push(step.badge);
      }
    }

    saveProgress();

    // ── Attribution des cailloux ──
    var reward = step.caillouxReward || 0;
    var bonus  = (_stepFirstTry && step.caillouxBonus) ? step.caillouxBonus : 0;
    var isFirstTry = _stepFirstTry && bonus > 0;
    if (reward > 0) {
      awardCailloux(reward + bonus, isFirstTry);
    }
    // Bonus complétion totale du parcours
    if (progress.completedSteps.length === TOTAL && progress.badge) {
      setTimeout(function () { awardCailloux(50, false); showToast(t('toast_full_bonus')); }, 800);
    }

    // Le Tuf célèbre !
    if (window.Mascotte) {
      var stepStage = document.getElementById('mascot-step');
      if (stepStage) {
        Mascotte.stopTalk(stepStage);
        Mascotte.celebrate(stepStage);
      }
    }

    // Afficher le message de succès
    var resultDiv = document.getElementById('quest-result');
    if (resultDiv) {
      var earned = (step.caillouxReward || 0) + (isFirstTry ? (step.caillouxBonus || 0) : 0);
      var html = '<div class="success-message">';
      html += '<div class="success-icon">' + ICO('party', 40) + '</div>';
      if (step.successImage) {
        var siErr = step.fallbackImage
          ? ' onerror="if(this.src.indexOf(\'' + sanitize(step.fallbackImage) + '\')===-1){this.src=\'' + sanitize(step.fallbackImage) + '\';}"'
          : '';
        html += '<img class="success-image" src="' + sanitize(step.successImage) + '" alt="" draggable="false"' + siErr + '>';
      }
      if (isFirstTry) {
        html += '<div class="first-try-badge">' + ICO('star', 18) + ' Premier essai ! +' + earned + ' ' + ICO('stone', 18) + '</div>';
      } else if (earned > 0) {
        html += '<div class="first-try-badge" style="border-color:var(--blue-water);color:var(--blue-water);background:rgba(86,165,195,0.1);">+' + earned + ' ' + ICO('stone', 18) + ' gagnés</div>';
      }
      html += '<p>' + sanitize(step.successMessage) + '</p>';
      if (step.badge) {
        html += '<div class="badge-unlock">';
        html += '<span class="badge-unlock-icon">' + badgeIcon(step.badge) + '</span>';
        html += '<div class="badge-unlock-text"><span class="badge-unlock-tag">Badge débloqué</span>';
        html += '<strong>' + sanitize(step.badge) + '</strong></div>';
        html += '</div>';
      }
      // rewardMessage volontairement non affiché : il faisait doublon avec
      // successMessage (« texte sur texte »). On garde un seul message clair.
      // Un seul bouton : retour obligatoire à la carte. L'étape suivante se
      // débloque depuis la carte (ou via le code du panneau), jamais en chaîne.
      html += '<button class="btn" onclick="window.__backToMap()">' + t('btn_back_map') + '</button>';
      html += '</div>';
      resultDiv.innerHTML = html;

      // Masquer la quête
      var quest = document.querySelector('.quest-container');
      if (quest) quest.style.display = 'none';
    }

    renderAll();
  }

  window.__showBadge = function () {
    showTab('progress');
  };

  // ===== TOAST =====
  function showToast(message) {
    var existing = document.querySelector('.toast');
    if (existing) existing.remove();

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(function () {
      toast.classList.add('visible');
    });

    setTimeout(function () {
      toast.classList.remove('visible');
      setTimeout(function () { toast.remove(); }, 400);
    }, 3000);
  }

  // ===== ICÔNES (DA maison, filtre roughen) =====
  function ICO(name, size) { return (window.Icons ? Icons.svg(name, { size: size || 22 }) : ''); }
  function EICO(emoji, size) { return (window.Icons ? Icons.forEmoji(emoji, { size: size || 22 }) : (emoji || '')); }

  // ===== UTILITAIRES =====
  function sanitize(str) {
    if (!str) return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
    return arr;
  }

  // Données de secours si le JSON ne charge pas (7 étapes, version abrégée)
  function getFallbackSteps() {
    return [
      { id: 1,  code: "142", title: "Bienvenue à Sillans-la-Cascade",   theme: "Accueil & pacte de respect",
        challengeName: "Le pacte de Tuff",
        mascotText: "Bienvenue, jeune gardien ! Je suis Tuff. Regarde la vidéo de présentation, puis scelle notre pacte avant de partir.",
        content: "Regarde la vidéo (ou passe-la), puis accepte le pacte de Tuff pour commencer le parcours.",
        questType: "pact", question: "Bienvenue à Sillans-la-Cascade",
        video: { src:"assets/videos/sillans-motion-design_sans_app.mp4", poster:"", skipText:"Passer la vidéo", errorMessage:"La vidéo ne peut pas être affichée pour le moment. Vous pouvez continuer vers les règles du parcours." },
        introText: "Avant de commencer l'aventure, j'ai besoin de votre aide. Sillans-la-Cascade est un lieu magnifique, mais fragile. Pour protéger la cascade, la Bresque, les plantes, les animaux et le village, acceptez les règles du parcours.",
        rules: [
          { id:"no_swimming", title:"Ne pas se baigner", text:"Je ne me baigne pas dans la cascade ni dans les zones interdites.", icon:"noswim" },
          { id:"stay_on_path", title:"Rester sur le chemin", text:"Je reste sur les sentiers pour protéger les berges, les plantes et les roches fragiles.", icon:"path" },
          { id:"respect_nature", title:"Respecter la faune et la flore", text:"Je regarde les fleurs, les plantes et les animaux sans les toucher, les cueillir ou les déranger.", icon:"leaf" },
          { id:"no_waste", title:"Ne laisser aucun déchet", text:"Je garde mes déchets avec moi ou je les jette dans une poubelle.", icon:"trash" },
          { id:"quiet", title:"Respecter le calme du lieu", text:"Je limite le bruit pour respecter les visiteurs, les habitants et les animaux.", icon:"sound" },
          { id:"respect_village", title:"Respecter le village", text:"Je me souviens que Sillans-la-Cascade est aussi un village habité, pas seulement un lieu touristique.", icon:"house" }
        ],
        acceptanceText: "J'accepte le pacte de Tuff et je m'engage à respecter le site.",
        disabledButtonText: "Accepte le pacte pour commencer",
        nextButtonText: "Commencer l'aventure",
        successMessage: "Merci ! Grâce à vous, l'aventure peut commencer dans le respect du site. Ouvrez l'œil, écoutez la nature… et suivez-moi !",
        rewardMessage: "Vous avez signé le pacte de Tuff. Vous gagnez vos premiers cailloux !",
        badge: "Protecteur en devenir",
        caillouxReward: 5, caillouxBonus: 0 },

      { id: 2,  code: "253", title: "La mémoire de Tuff",                theme: "Géologie — La naissance du tuf",
        mascotText: "Stop ! J'ai perdu les souvenirs de ma naissance. Aide-moi à retrouver comment le tuf se forme — mais attention, ma famille est fragile : on observe avec les yeux, pas avec les mains.",
        content: "Le tuf (ou travertin) est une roche calcaire poreuse et légère. Il naît lentement là où une eau riche en calcaire rencontre la mousse et les végétaux. Replace les étapes dans le bon ordre !",
        questType: "rebuild", question: "La naissance de Tuff",
        rebuildSlots: [
          { label:"L'eau circule", effect:"water" },
          { label:"Le calcaire se dépose", effect:"calcite" },
          { label:"La mousse et les végétaux servent de support", effect:"moss" },
          { label:"Le temps passe", effect:"time" },
          { label:"Le tuf se forme", effect:"form" }
        ],
        rebuildTraps: [
          { label:"Une main touche le tuf", message:"Aïe ! Le tuf est fragile. Il faut l'observer sans le toucher." },
          { label:"Un pas sort du sentier", message:"Attention ! Sortir du chemin peut abîmer les mousses et les roches en formation." },
          { label:"Un déchet tombe dans l'eau", message:"L'eau doit rester propre pour préserver l'équilibre du site." }
        ],
        successMessage: "Merci ! Grâce à toi, je me souviens d'où je viens. Le tuf naît lentement, grâce à l'eau, au calcaire, aux végétaux et au temps. C'est une roche fragile : reste sur le chemin, ne la touche pas et ne prélève rien.",
        rewardMessage: "Tu connais maintenant l'histoire de Tuff. En observant sans toucher, tu protèges sa famille et tu aides le site à rester vivant.",
        badge: "Mémoire de Tuff retrouvée",
        caillouxReward: 25, caillouxBonus: 0 },

      { id: 3,  code: "364", title: "Panorama",                          theme: "Observation & biodiversité",
        mascotText: "J'espère que tu prends le temps de regarder autour de toi… Voici une image en noir et blanc : à toi de deviner la couleur des fleurs qui s'y cachent. Regarde bien la nature autour de toi !",
        content: "Prends le temps d'observer le paysage : les fleurs et les couleurs changent selon les saisons. On observe sans cueillir, et on reste sur le chemin.",
        questType: "observe", question: "Observe bien l'image… et regarde autour de toi. Quelle est la couleur des fleurs ?",
        grayscaleImage: "assets/img/panorama/Image-fleur-etape-3-nb.webp",
        colorImage: "assets/img/panorama/Image-fleur-etape-3.webp",
        fallbackImage: "assets/img/panorama/panorama-fleurs.svg",
        correctAnswer: "Violet",
        choices: ["Violet", "Jaune", "Blanc", "Rose"],
        successImage: "assets/img/panorama/panorama-fleurs.jpg",
        successMessage: "Bravo ! En observant attentivement, tu as remarqué que le paysage change selon les couleurs, les saisons et les espèces. Les fleurs attirent les insectes, participent à la biodiversité et rendent le site vivant. Pour les protéger, on les observe sans les cueillir et on reste sur le chemin.",
        rewardMessage: "Tu as pris le temps d'observer le paysage. Grâce à toi, Tuff sait que tu avances les yeux grands ouverts.",
        badge: "Œil du panorama",
        caillouxReward: 20, caillouxBonus: 0 },

      { id: 4,  code: "475", title: "L'attente devant la passerelle",     theme: "Optique de l'eau — Le labo de Tuff",
        mascotText: "Pendant qu'on attend devant la passerelle, j'ai une expérience ! Pourquoi l'eau paraît-elle si bleue ? Magie ? Non : un mélange de lumière, de calcaire et de profondeur. Aide-moi à fabriquer le bleu de la cascade — mais attention à ne pas tout faire exploser !",
        content: "Dose trois éléments pour recréer le bleu-turquoise de la cascade : lumière du soleil, particules de calcaire et profondeur de l'eau. Trouve le bon équilibre !",
        questType: "lab", question: "Recrée le bleu de la cascade",
        elements: {
          sunlight:  { label:"Lumière du soleil",      icon:"☀️", targetRange:[60,80] },
          limestone: { label:"Particules de calcaire", icon:"⚪", targetRange:[40,60] },
          depth:     { label:"Profondeur de l'eau",    icon:"🌊", targetRange:[65,85] }
        },
        successMessage: "Bravo ! Tu as recréé le bleu de la cascade ! Cette couleur n'est pas magique : elle naît d'un équilibre entre la lumière du soleil, les fines particules de calcaire en suspension et la profondeur de l'eau. Préserver l'environnement, c'est aider la nature à garder toute sa magie.",
        failMessages: ["Oups… je crois qu'on a un peu raté la recette…","Trop de calcaire ! On recommence avant que tout explose !","Aïe… ce n'est pas encore la belle couleur de la cascade…","Pas de panique ! En science, on a le droit d'essayer plusieurs fois."],
        rewardMessage: "Tu as trouvé la bonne formule ! Tuff est fier de toi.",
        badge: "Apprenti chimiste de la cascade",
        caillouxReward: 25, caillouxBonus: 0 },

      { id: 5,  code: "586", title: "Le panorama",                       theme: "La cascade — premier regard",
        mascotText: "42 mètres de chute ! Immortalise ce moment pour le partager !",
        content: "Vue sur la cascade de 42 m. La fontaine pétrifiante dépose des concrétions sur les parois.",
        questType: "photo", question: "Immortalise ce panorama exceptionnel", hashtag: "#JeProtegeSillans",
        photoInstruction: "Prends une photo depuis ce point de vue sur la cascade.",
        successMessage: "Magnifique ! Partage avec #JeProtegeSillans.", caillouxReward: 15, caillouxBonus: 5 },

      { id: 6,  code: "627", title: "La Bresque",                         theme: "Écosystème de la rivière",
        challengeName: "La Bresque vivante",
        mascotText: "Vous entendez l'eau de la Bresque ? C'est une vraie maison vivante ! Chaque espèce a sa place. Aidez-moi à replacer les habitants au bon endroit pour protéger l'équilibre de la rivière.",
        content: "La Bresque est un écosystème vivant où plantes et animaux dépendent les uns des autres. Replace chaque habitant dans sa zone, puis protège la rivière.",
        questType: "ecosystem", question: "La Bresque vivante",
        zones: [
          { id:"trees", label:"Végétation & arbres", icon:"🌳" },
          { id:"banks", label:"Berges", icon:"🪨" },
          { id:"surface", label:"Surface de l'eau", icon:"💧" },
          { id:"underwater", label:"Sous l'eau", icon:"🌊" }
        ],
        elements: [
          { name:"Grenouille", icon:"🐸", zone:"banks", success:"Bien joué ! La grenouille vit entre la terre et l'eau, sur des berges calmes.", wrong:"Presque ! La grenouille vit surtout sur les berges." },
          { name:"Araignées d'eau", icon:"🕷️", zone:"surface", success:"Exact ! Les araignées d'eau glissent sur la surface grâce à leurs longues pattes.", wrong:"Pas tout à fait ! Elles restent à la surface, elles ne nagent pas." },
          { name:"Poissons", icon:"🐟", zone:"underwater", success:"Parfait ! Les poissons vivent sous l'eau et dépendent d'une rivière équilibrée.", wrong:"Essaie encore ! Les poissons vivent sous l'eau." },
          { name:"Racines", icon:"🌿", zone:"banks", success:"Bonne idée ! Les racines tiennent la berge et limitent l'érosion.", wrong:"Essaie encore ! Les racines maintiennent surtout les berges." },
          { name:"Plantes de berge", icon:"🌱", zone:"banks", success:"Oui ! Les plantes protègent les berges et abritent de petites espèces.", wrong:"Presque ! Les plantes de berge poussent sur les berges." },
          { name:"Oiseaux", icon:"🐦", zone:"trees", success:"Très bien ! Les arbres offrent aux oiseaux abri et nourriture.", wrong:"Pas tout à fait ! Les oiseaux préfèrent les arbres et la végétation." }
        ],
        finalMission: {
          intro: "La Bresque retrouve son équilibre… mais un déchet est tombé près de l'eau ! Aide-moi à protéger les habitants.",
          actions: [
            { id:"trash", label:"Retirer le déchet", icon:"🍾", done:"Merci ! Les déchets perturbent les animaux et salissent leur habitat." },
            { id:"herbs", label:"Préserver les herbes de berge", icon:"🌾", done:"Les herbes de berge protègent les petites espèces et limitent l'érosion." },
            { id:"calm", label:"Calmer la surface de l'eau", icon:"💧", done:"Une surface calme permet aux araignées d'eau de se déplacer." }
          ]
        },
        successMessage: "Bravo, vous avez protégé les habitants de la Bresque ! Une rivière en bonne santé, c'est aussi des berges vivantes, des plantes, des insectes, des poissons, des oiseaux et des amphibiens qui dépendent les uns des autres. En restant sur le chemin et en ne laissant aucun déchet, vous aidez la Bresque à rester vivante.",
        rewardMessage: "La Bresque est de nouveau en équilibre. Tuff est fier de vous !",
        badge: "Gardien de la Bresque",
        caillouxReward: 30, caillouxBonus: 0 },

      { id: 7,  code: "738", title: "Gare / Retour au village",          theme: "Les empreintes du village",
        challengeName: "Les empreintes du village",
        mascotText: "Vous voilà de retour vers le village ! Sillans ne s'arrête pas au sentier : le village cache aussi des traces de son histoire. Trouve au moins 2 empreintes sur 4 pour terminer l'aventure.",
        content: "4 panneaux cachent les empreintes du village. Scanne leur QR code ou entre le code à 3 chiffres. Trouve au moins 2 empreintes sur 4.",
        questType: "village", question: "Les empreintes du village",
        requiredStamps: 2,
        stamps: [
          { id:"pierre", name:"L'empreinte de la pierre", icon:"🪨", qrValue:"SILLANS-PIERRE-241", manualCode:"241", success:"Empreinte de la pierre débloquée ! Les pierres du village racontent une partie de son histoire." },
          { id:"eau", name:"L'empreinte de l'eau", icon:"💧", qrValue:"SILLANS-EAU-583", manualCode:"583", success:"Empreinte de l'eau débloquée ! L'eau façonne le paysage de Sillans, de la Bresque à la cascade." },
          { id:"couleurs", name:"L'empreinte des couleurs", icon:"🎨", qrValue:"SILLANS-COULEURS-726", manualCode:"726", success:"Empreinte des couleurs débloquée ! Façades, volets et fleurs donnent à Sillans son ambiance provençale." },
          { id:"vie", name:"L'empreinte de la vie du village", icon:"🏘️", qrValue:"SILLANS-VIE-409", manualCode:"409", success:"Empreinte de la vie débloquée ! Sillans est aussi un village habité, avec ses commerces et ses habitants à respecter." }
        ],
        rewards: {
          completion: { requiredStamps:2, stones:30, badge:"Explorateur du village", message:"Bravo ! Tu as trouvé assez d'empreintes pour valider la dernière étape. Continue si tu veux compléter tout le carnet !" },
          fullCompletion: { requiredStamps:4, bonusStones:15, badge:"Ambassadeur de Sillans", message:"Incroyable ! Tu as retrouvé toutes les empreintes du village." }
        },
        finalActionsIntro: "Et si on embellissait un peu le village ? Dépense tes cailloux pour lui redonner des couleurs.",
        finalActions: [
          { id:"flowers", name:"Fleurir une ruelle", icon:"🌸", cost:10, message:"Un peu de couleur pour rendre le village encore plus vivant." },
          { id:"wall", name:"Restaurer un mur", icon:"🧱", cost:15, message:"Préserver le patrimoine, c'est garder une trace de l'histoire." },
          { id:"bresque", name:"Protéger la Bresque", icon:"🐸", cost:20, message:"La nature autour du village mérite aussi d'être protégée." },
          { id:"clean", name:"Nettoyer une place", icon:"🧹", cost:10, message:"Un village propre est plus agréable pour tous." },
          { id:"lights", name:"Allumer les fenêtres", icon:"🪟", cost:15, message:"Le village est aussi un lieu de vie, pas seulement un décor." }
        ],
        successMessage: "Bravo, tu as terminé l'aventure avec Tuff ! Visiter un lieu, ce n'est pas seulement le regarder : c'est comprendre son histoire, respecter ses habitants, préserver sa nature et observer ce qui nous entoure.",
        mascotFinal: "Merci d'avoir exploré Sillans-la-Cascade avec moi ! Gardez l'œil ouvert : les petits détails racontent souvent les plus belles histoires.",
        badge: "Explorateur du village",
        caillouxReward: 0, caillouxBonus: 0 },

      { id: 8,  code: "849", title: "L'usine hydroélectrique",           theme: "Patrimoine industriel & histoire de l'eau",
        mascotText: "Cette conduite d'eau raconte comment l'homme a dompté la rivière pour éclairer son village.",
        content: "La conduite forcée alimentait l'usine hydroélectrique construite au début du XXe siècle.",
        questType: "timeline", question: "Replace ces étapes dans l'ordre chronologique :",
        events: [
          { text:"Moulins à eau médiévaux sur la Bresque",year:1200,emoji:"⚙️" },
          { text:"Construction de la conduite et de l'usine hydroélectrique",year:1910,emoji:"🏭" },
          { text:"Électrification complète du village",year:1930,emoji:"💡" },
          { text:"Arrêt de l'activité et classement patrimonial",year:1970,emoji:"🛡️" }
        ],
        correctOrder: [0,1,2,3],
        successMessage: "Parfait ! L'eau a façonné la vie du village pendant des siècles.", caillouxReward: 15, caillouxBonus: 5 },

      { id: 9,  code: "951", title: "La Bresque",                        theme: "Rivière & biodiversité aquatique",
        mascotText: "La Bresque abrite des espèces protégées. Sauras-tu les reconnaître ?",
        content: "La Bresque abrite des espèces protégées comme la truite fario, signe d'une eau de grande qualité.",
        questType: "find", question: "Quelle espèce protégée vit dans les eaux claires de la Bresque ?",
        answers: [{ name:"Truite fario",emoji:"🐟",correct:true },{ name:"Carpe koï",emoji:"🐡",correct:false },{ name:"Saumon atlantique",emoji:"🐠",correct:false },{ name:"Piranha",emoji:"🦈",correct:false }],
        successMessage: "Bien vu ! La truite fario garantit une eau saine et oxygénée.", caillouxReward: 15, caillouxBonus: 5 },

      { id: 10, code: "162", title: "L'ancienne gare d'Aups-Sillans",    theme: "Histoire du développement local",
        mascotText: "Imagine des trains sillonnant ces vallées ! La gare a ouvert Sillans sur le monde.",
        content: "La ligne Draguignan-Mézel desservait autrefois Sillans. Arrêtée en 1950, elle a contribué à préserver le village.",
        questType: "quiz", question: "Qu'est-il arrivé à la ligne de chemin de fer ?",
        answers: ["Elle a été arrêtée en 1950, préservant le caractère rural","Elle est encore en service aujourd'hui","Elle a été transformée en piste cyclable","Elle a fermé à cause de la Première Guerre mondiale"],
        correctAnswer: "Elle a été arrêtée en 1950, préservant le caractère rural",
        successMessage: "Exact ! Parfois l'isolement préserve.", caillouxReward: 15, caillouxBonus: 5 },

      { id: 11, code: "273", title: "Le lavoir communal",                theme: "Vie quotidienne & patrimoine",
        mascotText: "Ce lavoir était le cœur battant du village, lieu de travail et de rencontres.",
        content: "Le lavoir communal était essentiel à la vie villageoise : lieu de travail, d'échange et de lien social.",
        questType: "quiz", question: "Quel était le rôle social du lavoir ?",
        answers: ["Un lieu de rencontre essentiel à la vie communautaire","Un bassin réservé aux enfants","Un point de distribution d'eau potable","Un réservoir pour lutter contre les incendies"],
        correctAnswer: "Un lieu de rencontre essentiel à la vie communautaire",
        successMessage: "Exactement ! Le lavoir était un espace social et culturel incontournable.", caillouxReward: 15, caillouxBonus: 5 },

      { id: 12, code: "384", title: "Le pied des remparts",              theme: "Architecture médiévale défensive",
        mascotText: "Ces murs ont résisté aux siècles et aux invasions. Quel était leur rôle ?",
        content: "Les remparts médiévaux protégeaient la population et délimitaient le bourg castral.",
        questType: "quiz", question: "Quel était le rôle principal des remparts ?",
        answers: ["Protéger la population et délimiter le bourg","Retenir les eaux de pluie","Marquer les propriétés seigneuriales","Servir de support aux habitations troglodytes"],
        correctAnswer: "Protéger la population et délimiter le bourg",
        successMessage: "Bien ! Ces remparts font partie de l'identité de Sillans.", caillouxReward: 20, caillouxBonus: 5 },

      { id: 13, code: "495", title: "La Mairie — l'ancien château",      theme: "Le château et sa transformation",
        mascotText: "Ce bâtiment a traversé 800 ans d'histoire. Replace ses grandes étapes dans l'ordre !",
        content: "La mairie occupe l'ancien château seigneurial, transformé après la Révolution.",
        questType: "order", question: "Remets dans l'ordre l'histoire de ce bâtiment :",
        answers: ["Construction du château seigneurial au Moyen Âge","Résidence de la famille noble locale","Réquisition pendant la Révolution française","Transformation en mairie de la commune"],
        correctOrder: [0,1,2,3],
        successMessage: "Parfait ! Ce bâtiment est un témoin de 800 ans d'histoire locale.", caillouxReward: 20, caillouxBonus: 5 },

      { id: 14, code: "516", title: "La grande rue — Le serment du gardien", theme: "Engagement final & conclusion",
        mascotText: "Tu as parcouru les 7 étapes ! Il est temps de sceller ton engagement de gardien.",
        content: "Tu as traversé 7 étapes de l'histoire et de la nature de Sillans. À toi de protéger ce territoire.",
        questType: "oath", question: "Valide les règles d'or du gardien de Sillans :",
        rules: ["Je reste sur les sentiers balisés","Je ne me baigne pas dans la cascade","Je ne cueille aucune plante","Je ne laisse aucun déchet sur le site","Je respecte le calme des lieux","Je partage le site sans l'abîmer"],
        successMessage: "Félicitations, Gardien ! Tu as complété les 7 étapes du parcours de Sillans !",
        caillouxReward: 25, caillouxBonus: 0 }
    ];
  }

  // ===== LANCEMENT =====
  document.addEventListener('DOMContentLoaded', init);
})();
