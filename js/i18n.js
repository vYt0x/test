/* ============================================================
   i18n.js — Multilingual support (FR / EN / ES)
   Sillans-la-Cascade — L'équilibre d'un sanctuaire
   ============================================================ */
(function () {
  'use strict';

  /* ── translations ── */
  var TRANSLATIONS = {

    /* ======================================================
       FRANÇAIS (default)
       ====================================================== */
    fr: {
      /* Loading */
      loading_title:        'Téléchargement\nen cours…',
      loading_conseil_title:'Tuff te conseille',
      loading_conseil_quote:'« Charge l’application avant ta visite pour profiter pleinement du parcours. La connexion n’est pas stable chez moi ! »',
      btn_start:            'C’est parti !',

      /* Intro */
      intro_bubble:         'Bienvenue, jeune gardien. Je suis le vieux Tuf. Cela fait des siècles que l’eau me façonne doucement…',
      intro_card_title:     'Un sanctuaire fragile',
      intro_card_text:      'Site naturel classé, fragile, sous la pression de 200 000 visiteurs chaque été. Aujourd’hui, tu deviens <strong>gardien du sanctuaire</strong>.',
      intro_question:       '« Comment préserver la beauté de Sillans sans abîmer son équilibre ? »',
      intro_resume_text:    'Tu as déjà commencé ta visite !',
      btn_resume:           'Reprendre ma visite',
      btn_follow_tuf:       'Suivre le vieux Tuf',

      /* Home tab */
      tab_home_h2:          'Mon parcours',
      home_mascot_default:  'Explore les étapes du parcours et accomplis les missions pour devenir Gardien de Sillans !',
      home_mascot_progress: 'Tu progresses bien, jeune gardien ! {0} étape{1} complétée{2}. Il t’en reste {3} — continue !',
      home_mascot_done:     'Félicitations, Gardien ! Tu as parcouru les {0} étapes du sanctuaire. Je suis très fier de toi !',
      progress_label:       'Étapes complétées',
      progress_detail_none: 'Commence ta première mission !',
      progress_detail_some: 'Continue, il te reste {0} étape{1} !',
      progress_detail_done: 'Parcours terminé ! Tu es un Gardien.',
      progress_full_done:   'Incroyable ! Tu as complété toutes les étapes. Sillans te remercie, gardien !',
      progress_some_done:   '{0} étape{1} complétée{2}. Continue, chaque caillou compte !',

      /* Map tab */
      map_center:           'Carte du parcours',
      map_steps_lbl:        'étapes',
      gps_txt:              'GPS',
      msp_cta_open:         'Ouvrir l’étape →',
      msp_cta_review:       'Revoir cette étape →',

      /* Progress tab */
      tab_progress_h2:      'Ma progression',
      progress_mascot_text: 'Chaque caillou récolté aide à restaurer la cascade. Continue !',
      cs_label:             'Mes cailloux',
      cascade_restore_h3:   'Restaure la cascade',
      btn_upgrade_cascade:  'Améliorer la cascade',
      btn_upgrade_max:      'Niveau maximum',
      badge_guardian_title: 'Gardien de l’équilibre de Sillans',
      badge_guardian_desc:  'Tu as complété toutes les étapes du parcours. Porte ce titre avec fierté !',
      badge_protector_title:'Protecteur du Sanctuaire',
      badge_protector_desc: 'Tu as restauré la cascade à son état originel. Sillans te remercie.',
      btn_reset:            'Réinitialiser ma progression',

      /* Tips tab */
      tab_tips_h2:          'Conseils de visite',
      tips_mascot_text:     'Voici quelques conseils pour profiter au mieux de ta visite tout en respectant le sanctuaire.',
      tip1_title:           'Reste sur les sentiers balisés',
      tip1_text:            'Les zones autour des chemins abritent des plantes fragiles et des sols en régénération.',
      tip2_title:           'Baignade interdite',
      tip2_text:            'L’eau est froide, les courants imprévisibles, et les berges sont très fragiles. Des chutes de blocs peuvent survenir.',
      tip3_title:           'Ne cueille rien',
      tip3_text:            'Certaines plantes sont protégées. Observer sans toucher, c’est la meilleure façon de les préserver.',
      tip4_title:           'Respecte le calme',
      tip4_text:            'De nombreux animaux vivent ici, dont certains sont très sensibles au bruit.',
      tip5_title:           'Zéro déchet',
      tip5_text:            'Repars avec tout ce que tu as apporté. Le site n’a pas de poubelles pour une bonne raison.',
      tip6_title:           'Risque incendie',
      tip6_text:            'En été, la végétation est très sèche. Ne fume pas et ne fais pas de feu.',
      tip7_title:           'Chutes de blocs',
      tip7_text:            'La roche peut être instable par endroits. Respecte les zones interdites et les panneaux d’avertissement.',
      tip8_title:           'Prépare ta visite',
      tip8_text:            'Charge l’application avant d’arriver. La connexion est très faible sur le site.',

      /* Nav */
      nav_steps:            'Étapes',
      nav_code:             'Code',
      nav_map:              'Carte',
      nav_progress:         'Progrès',
      nav_tips:             'Conseils',

      /* Code modal */
      code_modal_bubble:    'Tu as trouvé un panneau ? Entre les 3 chiffres du code pour déverrouiller cette étape !',
      btn_code_go:          'Ouvrir l’étape →',
      btn_code_close:       'Fermer',

      /* Dynamic — step view */
      btn_back_map:         'Retour à la carte',
      step_badge_label:     'Étape {0} / {1}',
      step_locked_msg:      'Cette étape est verrouillée.',
      step_locked_msg2:     'Trouve le panneau <strong>n°{0}</strong> sur le site<br>et entre son code via le bouton <strong>{1} Code</strong>.',
      step_enter_code_btn:  'Entrer le code du panneau n°{0}',
      btn_validate_order:   'Valider l’ordre',
      btn_validate:         'Valider',
      btn_validate_oath:    'Prêter serment',
      btn_validate_photo:   'Valider ma photo ✓',
      btn_retry:            'Réessayer ↺',
      joker_btn:            'Passer avec un joker ({0} restant{1})',

      /* Code feedback */
      code_incorrect:       'Code incorrect. Vérifie le panneau.',
      code_step_unlocked:   'Étape {0} déverrouillée !',
      code_already_done:    'Étape déjà complétée. Tu peux la revoir.',
      code_step_label:      'Étape {0} — {1}',
      btn_step_go:          'Ouvrir l’étape →',
      code_validated_sub:   'Code validé ! Tu as gagné {0} cailloux. Prêt·e à relever le défi ?',

      /* Map popup */
      msp_locked:           'Code panneau requis',

      /* Quest buttons */
      lab_start:            'Commencer l’expérience',
      lab_test:             'Tester la recette',
      lab_retry:            'Réessayer ↺',
      pano_start:           'Commencer l’observation',
      eco_start:            'Commencer',

      /* Mots croisés étape 5 */
      xw_title:             'Mots croisés',
      xw_instruction:       'Place les 4 animaux dans la grille. Touche une case puis écris le mot.',
      xw_hint:              'Appuie sur un animal pour voir sa photo et un indice',
      xw_across:            'Horizontal',
      xw_down:              'Vertical',
      xw_complete:          'Grille complète !',
      xw_reveal_btn:        'Révéler',
      xw_modal_close:       'Fermer',
      xw_video_hint:        'Observe bien les animaux…',
      xw_sound_on:          'Son activé',
      xw_sound_off:         'Activer le son',
      xw_play_btn:          'Lancer la vidéo',

      vlg_scan:             'Scanner le QR code',
      vlg_manual_toggle:    'Entrer un code',
      vlg_code_ok:          'Valider',
      vlg_finish:           'Terminer l’aventure ✓',
      vlg_scan_close:       'Fermer',
      pact_error_continue:  'Continuer',

      /* Joker confirm */
      joker_modal_title:    'Utiliser un joker ?',
      joker_modal_text:     'Passer cette étape avec un joker te fait gagner <strong>moins de cailloux</strong>. Les cailloux servent à remplir la jauge de protection de la cascade à la fin du parcours.',
      btn_joker_confirm:    'Utiliser un joker',
      btn_joker_cancel:     'Continuer l’épreuve',

      /* Toast messages */
      toast_reset:          'Progression réinitialisée',
      toast_need_stones:    'Il te faut {0} cailloux pour améliorer la cascade.',
      toast_scan_first:     'Scanne le code du panneau n°{0} pour débloquer cette étape.',
      toast_joker_pact:     'Le pacte de Tuff doit être accepté pour commencer l’aventure.',
      toast_no_joker:       'Tu n’as plus de jokers pour cette visite.',
      toast_joker_last:     'Joker utilisé. Parcours terminé.',
      toast_joker_used:     'Joker utilisé ! Étape {0} passée (+{1} cailloux).',
      toast_full_bonus:     'Parcours complet ! +50 cailloux',
      toast_zone_done:      'Zone fragile identifiée 🎯 — continue !',
      toast_all_zones:      '✅ Toutes les zones fragiles identifiées !',
      toast_zone_not:       'Cette zone n’est pas fragile !',
      toast_zone_already:   'Zone déjà identifiée !',
      toast_wrong_order:    'L’ordre n’est pas correct. Réessaie !',
      toast_wrong_match:    'Certaines associations ne sont pas correctes. Réessaie !',
      toast_wrong_obs:      'Ce n’est pas la bonne plante. Observe bien !',
      toast_wrong_answer:   'Ce n’est pas la bonne réponse. Regarde la réponse en vert.',
      toast_wrong_eco:      'Pas tout à fait — réessaie !',
      toast_cascade_lvl:    '{0} !',

      /* Confirm dialogs */
      confirm_reset:        'Es-tu sûr de vouloir réinitialiser ta progression ? Toutes les étapes seront verrouillées.',
      confirm_restart:      'Recommencer le parcours depuis le début ? Ta progression sera réinitialisée.',

      /* End screen */
      end_title:            'Bravo, tu as terminé le parcours !',
      end_status:           'Tu es maintenant un <strong>gardien de la cascade</strong>.',
      end_sub:              'Grâce à tes missions, tu as découvert le tuf, la Bresque, la faune, la flore, le village et les gestes essentiels pour respecter Sillans-la-Cascade.',
      end_gauge_title:      'Protection de la cascade',
      end_gauge_explain:    'Tes cailloux représentent les bonnes actions réalisées pendant le parcours. Plus tu en as gagné, plus tu aides Tuff à protéger symboliquement la cascade.',
      end_recap_stones:     'cailloux',
      end_recap_jokers:     'joker(s)',
      end_recap_badges:     'badge(s)',
      end_joker_note:       'Tu as utilisé {0} joker{1}. Tu termines quand même l’aventure, mais tu as récolté moins de cailloux pour remplir la jauge de protection.',
      end_tuff_msg:         '« Merci d’avoir exploré Sillans-la-Cascade avec moi. Continue à observer, respecter et protéger les lieux que tu visites. Les vrais gardiens de la nature sont ceux qui repartent sans laisser de trace. »',
      btn_end_map:          'Retour à la carte',
      btn_end_badges:       'Voir mes badges',
      btn_end_restart:      'Recommencer le parcours',

      /* Protection levels (end screen) */
      prot_0:               'Tuff est fatigué, mais il te remercie d’être allé au bout.',
      prot_1:               'Tuff sourit : la cascade reprend des forces.',
      prot_2:               'Tuff est heureux, la cascade brille de nouveau.',
      prot_3:               'Tuff est très fier : la cascade rayonne dans toute sa splendeur !',

      /* Cascade levels */
      cascade_0_name: 'Cascade oubliée',
      cascade_0_desc: 'Sans protecteurs, le sanctuaire se dégrade peu à peu…',
      cascade_1_name: 'Cascade éveillée',
      cascade_1_desc: 'Quelques gardiens veillent. La nature reprend doucement son souffle.',
      cascade_2_name: 'Cascade vivante',
      cascade_2_desc: 'L’eau chante de nouveau ! La biodiversité recolonise les berges.',
      cascade_3_name: 'Cascade florissante',
      cascade_3_desc: 'Les plantes protégées fleurissent, les oiseaux reviennent nicher.',
      cascade_4_name: 'Cascade sanctuaire',
      cascade_4_desc: 'Tu as restauré l’équilibre. Sillans rayonne dans toute sa splendeur !',

      /* Badge meta descriptions */
      badgeMeta_memory:     'Tu as reconstitué la naissance du tuf. Tu sais désormais qu’on observe cette roche fragile avec les yeux, pas avec les mains.',
      badgeMeta_eye:        'Tu as pris le temps d’observer le paysage et de deviner la couleur des fleurs. Tu avances les yeux grands ouverts !',
      badgeMeta_chemist:    'Tu as recréé le bleu de la cascade en dosant la lumière, le calcaire et la profondeur. Une couleur née d’un équilibre naturel, pas de magie !',
      badgeMeta_naturalist:  'Tu as identifié les habitants secrets de Sillans-la-Cascade : chauve-souris, rainette, machaon et cincle plongeur. Tu observes avec les yeux d’un naturaliste !',
      badgeMeta_bresque:    'Tu as replacé les habitants de la Bresque et protégé la rivière. Une rivière vivante, ce sont des berges, des plantes et des animaux qui dépendent les uns des autres.',
      badgeMeta_village:    'Tu as retrouvé les empreintes du village. Sillans-la-Cascade, c’est aussi une histoire, des ruelles, des couleurs et des habitants à observer et respecter.',
      badgeMeta_ambassador: 'Tu as complété tout le carnet des empreintes du village ! Tu connais maintenant Sillans par sa nature, son eau, ses pierres, ses couleurs et sa vie locale.',
      badgeMeta_pact:       'Tu as signé le pacte de Tuff et tu t’engages à respecter le site. L’aventure peut commencer !',
      badgeMeta_default:    'Badge débloqué au cours de ton parcours.',
      badge_unlocked_msg:   'Badge débloqué !',

      /* Badge names (for display) */
      bname_memory:     'Mémoire de Tuff retrouvée',
      bname_eye:        'Œil du panorama',
      bname_chemist:    'Apprenti chimiste de la cascade',
      bname_naturalist:  'Naturaliste en herbe',
      bname_bresque:    'Gardien de la Bresque',
      bname_village:    'Explorateur du village',
      bname_ambassador: 'Ambassadeur de Sillans',
      bname_pact:       'Protecteur en devenir',

      /* Language picker label */
      lang_label:       'Langue',

      /* Cailloux/joker labels */
      cailloux_lbl:     'cailloux',
      joker_lbl:        'joker(s)',

      /* Aria labels */
      aria_zoom_in:     'Zoomer',
      aria_zoom_out:    'Dézoomer',
      aria_recenter:    'Recentrer',
      aria_mascot:      'Le vieux Tuf, mascotte du parcours'
    },

    /* ======================================================
       ENGLISH
       ====================================================== */
    en: {
      /* Loading */
      loading_title:        'Loading…',
      loading_conseil_title:'Tuff’s advice',
      loading_conseil_quote:'“Load the app before your visit to fully enjoy the trail. The connection is not reliable out here!”',
      btn_start:            'Let’s go!',

      /* Intro */
      intro_bubble:         'Welcome, young guardian. I am old Tuf. Water has been shaping me gently for centuries…',
      intro_card_title:     'A fragile sanctuary',
      intro_card_text:      'A listed natural site, fragile, under pressure from 200,000 visitors every summer. Today, you become a <strong>sanctuary guardian</strong>.',
      intro_question:       '“How can we preserve the beauty of Sillans without harming its balance?”',
      intro_resume_text:    'You’ve already started your visit!',
      btn_resume:           'Resume my visit',
      btn_follow_tuf:       'Follow old Tuf',

      /* Home tab */
      tab_home_h2:          'My journey',
      home_mascot_default:  'Explore the trail steps and complete missions to become a Guardian of Sillans!',
      home_mascot_progress: 'Good progress, young guardian! {0} step{1} completed. {3} left — keep going!',
      home_mascot_done:     'Congratulations, Guardian! You’ve completed all {0} steps of the sanctuary. I’m very proud of you!',
      progress_label:       'Completed steps',
      progress_detail_none: 'Start your first mission!',
      progress_detail_some: 'Keep going, {0} step{1} left!',
      progress_detail_done: 'Trail complete! You are a Guardian.',
      progress_full_done:   'Incredible! You’ve completed all steps. Sillans thanks you, guardian!',
      progress_some_done:   '{0} step{1} completed. Keep going, every stone counts!',

      /* Map tab */
      map_center:           'Trail map',
      map_steps_lbl:        'steps',
      gps_txt:              'GPS',
      msp_cta_open:         'Open step →',
      msp_cta_review:       'Review this step →',

      /* Progress tab */
      tab_progress_h2:      'My progress',
      progress_mascot_text: 'Every stone collected helps restore the waterfall. Keep going!',
      cs_label:             'My stones',
      cascade_restore_h3:   'Restore the waterfall',
      btn_upgrade_cascade:  'Upgrade the waterfall',
      btn_upgrade_max:      'Maximum level',
      badge_guardian_title: 'Guardian of Sillans’ balance',
      badge_guardian_desc:  'You’ve completed all trail steps. Wear this title with pride!',
      badge_protector_title:'Sanctuary Protector',
      badge_protector_desc: 'You’ve restored the waterfall to its original state. Sillans thanks you.',
      btn_reset:            'Reset my progress',

      /* Tips tab */
      tab_tips_h2:          'Visit tips',
      tips_mascot_text:     'Here are some tips to make the most of your visit while respecting the sanctuary.',
      tip1_title:           'Stay on marked trails',
      tip1_text:            'Areas around paths shelter fragile plants and regenerating soil.',
      tip2_title:           'Swimming forbidden',
      tip2_text:            'The water is cold, currents unpredictable, and the banks very fragile. Rock falls can occur.',
      tip3_title:           'Don’t pick anything',
      tip3_text:            'Some plants are protected. Look without touching — the best way to preserve them.',
      tip4_title:           'Respect the peace',
      tip4_text:            'Many animals live here, some very sensitive to noise.',
      tip5_title:           'Zero waste',
      tip5_text:            'Take back everything you brought. The site has no bins, for good reason.',
      tip6_title:           'Fire risk',
      tip6_text:            'In summer, vegetation is very dry. Don’t smoke and don’t light fires.',
      tip7_title:           'Rock falls',
      tip7_text:            'Rock can be unstable in places. Respect forbidden zones and warning signs.',
      tip8_title:           'Prepare your visit',
      tip8_text:            'Load the app before arriving. The connection is very weak on site.',

      /* Nav */
      nav_steps:            'Steps',
      nav_code:             'Code',
      nav_map:              'Map',
      nav_progress:         'Progress',
      nav_tips:             'Tips',

      /* Code modal */
      code_modal_bubble:    'Found a sign? Enter the 3 digits to unlock this step!',
      btn_code_go:          'Open step →',
      btn_code_close:       'Close',

      /* Dynamic — step view */
      btn_back_map:         'Back to map',
      step_badge_label:     'Step {0} / {1}',
      step_locked_msg:      'This step is locked.',
      step_locked_msg2:     'Find sign <strong>n°{0}</strong> on site<br>and enter its code via the <strong>{1} Code</strong> button.',
      step_enter_code_btn:  'Enter the code for sign n°{0}',
      btn_validate_order:   'Validate order',
      btn_validate:         'Validate',
      btn_validate_oath:    'Take the oath',
      btn_validate_photo:   'Validate my photo ✓',
      btn_retry:            'Try again ↺',
      joker_btn:            'Skip with a joker ({0} left{1})',

      /* Code feedback */
      code_incorrect:       'Incorrect code. Check the sign.',
      code_step_unlocked:   'Step {0} unlocked!',
      code_already_done:    'Step already completed. You can review it.',
      code_step_label:      'Step {0} — {1}',
      btn_step_go:          'Open step →',
      code_validated_sub:   'Code validated! You earned {0} stones. Ready to take on the challenge?',

      /* Map popup */
      msp_locked:           'Sign code required',

      /* Quest buttons */
      lab_start:            'Start the experiment',
      lab_test:             'Test the recipe',
      lab_retry:            'Try again ↺',
      pano_start:           'Start observing',
      eco_start:            'Start',

      /* Crossword step 5 */
      xw_title:             'Crossword',
      xw_instruction:       'Place the 4 animals in the grid. Tap a cell, then type the word.',
      xw_hint:              'Tap an animal to see its photo',
      xw_across:            'Across',
      xw_down:              'Down',
      xw_complete:          'Grid complete!',
      xw_reveal_btn:        'Reveal',
      xw_modal_close:       'Close',
      xw_video_hint:        'Watch the animals carefully…',
      xw_sound_on:          'Sound on',
      xw_sound_off:         'Unmute',
      xw_play_btn:          'Play video',

      vlg_scan:             'Scan QR code',
      vlg_manual_toggle:    'Enter a code',
      vlg_code_ok:          'Validate',
      vlg_finish:           'Finish the adventure ✓',
      vlg_scan_close:       'Close',
      pact_error_continue:  'Continue',

      /* Joker confirm */
      joker_modal_title:    'Use a joker?',
      joker_modal_text:     'Skipping this step with a joker earns you <strong>fewer stones</strong>. Stones fill the waterfall protection gauge at the end of the trail.',
      btn_joker_confirm:    'Use a joker',
      btn_joker_cancel:     'Continue the challenge',

      /* Toast messages */
      toast_reset:          'Progress reset',
      toast_need_stones:    'You need {0} stones to upgrade the waterfall.',
      toast_scan_first:     'Scan the code on sign n°{0} to unlock this step.',
      toast_joker_pact:     'Tuff’s pact must be accepted before the adventure can begin.',
      toast_no_joker:       'No jokers left for this visit.',
      toast_joker_last:     'Joker used. Trail complete.',
      toast_joker_used:     'Joker used! Step {0} skipped (+{1} stones).',
      toast_full_bonus:     'Trail complete! +50 stones',
      toast_zone_done:      'Fragile zone identified 🎯 — keep going!',
      toast_all_zones:      '✅ All fragile zones identified!',
      toast_zone_not:       'This zone is not fragile!',
      toast_zone_already:   'Zone already identified!',
      toast_wrong_order:    'The order is not correct. Try again!',
      toast_wrong_match:    'Some pairings are incorrect. Try again!',
      toast_wrong_obs:      'That’s not the right plant. Look carefully!',
      toast_wrong_answer:   'That’s not the right answer. Check the green answer.',
      toast_wrong_eco:      'Not quite — try again!',
      toast_cascade_lvl:    '{0}!',

      /* Confirm dialogs */
      confirm_reset:        'Are you sure you want to reset your progress? All steps will be locked.',
      confirm_restart:      'Restart the trail from the beginning? Your progress will be reset.',

      /* End screen */
      end_title:            'Well done, you’ve finished the trail!',
      end_status:           'You are now a <strong>waterfall guardian</strong>.',
      end_sub:              'Through your missions, you discovered tuf rock, the Bresque, wildlife, plants, the village and the essential gestures for respecting Sillans-la-Cascade.',
      end_gauge_title:      'Waterfall protection',
      end_gauge_explain:    'Your stones represent the good actions taken during the trail. The more you collected, the more you help Tuff symbolically protect the waterfall.',
      end_recap_stones:     'stones',
      end_recap_jokers:     'joker(s)',
      end_recap_badges:     'badge(s)',
      end_joker_note:       'You used {0} joker{1}. You still finished the adventure, but you collected fewer stones for the protection gauge.',
      end_tuff_msg:         '“ Thank you for exploring Sillans-la-Cascade with me. Keep observing, respecting and protecting the places you visit. True guardians of nature are those who leave without a trace. ”',
      btn_end_map:          'Back to map',
      btn_end_badges:       'See my badges',
      btn_end_restart:      'Restart the trail',

      /* Protection levels (end screen) */
      prot_0:               'Tuff is tired, but thanks you for going all the way.',
      prot_1:               'Tuff smiles: the waterfall is regaining strength.',
      prot_2:               'Tuff is happy, the waterfall shines again.',
      prot_3:               'Tuff is very proud: the waterfall radiates in all its splendour!',

      /* Cascade levels */
      cascade_0_name: 'Forgotten waterfall',
      cascade_0_desc: 'Without protectors, the sanctuary gradually deteriorates…',
      cascade_1_name: 'Awakened waterfall',
      cascade_1_desc: 'A few guardians watch over it. Nature slowly catches its breath.',
      cascade_2_name: 'Living waterfall',
      cascade_2_desc: 'The water sings again! Biodiversity recolonises the banks.',
      cascade_3_name: 'Flourishing waterfall',
      cascade_3_desc: 'Protected plants blossom, birds return to nest.',
      cascade_4_name: 'Sanctuary waterfall',
      cascade_4_desc: 'You’ve restored the balance. Sillans shines in all its splendour!',

      /* Badge meta descriptions */
      badgeMeta_memory:     'You reconstructed the birth of tuf rock. You now know to observe this fragile rock with your eyes, not your hands.',
      badgeMeta_eye:        'You took the time to observe the landscape and guess the flower colour. You explore with wide-open eyes!',
      badgeMeta_chemist:    'You recreated the waterfall’s blue by dosing light, limestone and depth. A colour born of natural balance, not magic!',
      badgeMeta_naturalist:  'You identified the secret inhabitants of Sillans-la-Cascade: bat, tree frog, swallowtail and dipper. You observe with a naturalist’s eyes!',
      badgeMeta_bresque:    'You repositioned the Bresque’s inhabitants and protected the river. A living river means banks, plants and animals depending on each other.',
      badgeMeta_village:    'You found the village’s imprints. Sillans-la-Cascade is also a history, lanes, colours and inhabitants to observe and respect.',
      badgeMeta_ambassador: 'You completed the entire village imprint trail! You now know Sillans through its nature, water, stones, colours and local life.',
      badgeMeta_pact:       'You signed Tuff’s pact and commit to respecting the site. The adventure can begin!',
      badgeMeta_default:    'Badge unlocked during your trail.',
      badge_unlocked_msg:   'Badge unlocked!',

      /* Badge display names */
      bname_memory:     'Tuff’s memory restored',
      bname_eye:        'Panorama eye',
      bname_chemist:    'Apprentice waterfall chemist',
      bname_naturalist:  'Budding naturalist',
      bname_bresque:    'Bresque guardian',
      bname_village:    'Village explorer',
      bname_ambassador: 'Ambassador of Sillans',
      bname_pact:       'Guardian in the making',

      /* Language picker label */
      lang_label:       'Language',

      /* Cailloux/joker labels */
      cailloux_lbl:     'stones',
      joker_lbl:        'joker(s)',

      /* Aria labels */
      aria_zoom_in:     'Zoom in',
      aria_zoom_out:    'Zoom out',
      aria_recenter:    'Recenter',
      aria_mascot:      'Old Tuf, the trail mascot'
    },

    /* ======================================================
       ESPAÑOL
       ====================================================== */
    es: {
      /* Loading */
      loading_title:        'Cargando…',
      loading_conseil_title:'Tuff te aconseja',
      loading_conseil_quote:'«Carga la aplicación antes de tu visita para disfrutar plenamente del recorrido. ¡La conexión no es estable aquí!»',
      btn_start:            '¡Vamos!',

      /* Intro */
      intro_bubble:         'Bienvenido, joven guardián. Soy el viejo Tuf. El agua me ha moldeado suavemente durante siglos…',
      intro_card_title:     'Un santuario frágil',
      intro_card_text:      'Sitio natural catalogado, frágil, bajo la presión de 200 000 visitantes cada verano. Hoy te conviertes en <strong>guardián del santuario</strong>.',
      intro_question:       '«¿Cómo preservar la belleza de Sillans sin dañar su equilibrio?»',
      intro_resume_text:    '¡Ya has comenzado tu visita!',
      btn_resume:           'Continuar mi visita',
      btn_follow_tuf:       'Seguir al viejo Tuf',

      /* Home tab */
      tab_home_h2:          'Mi recorrido',
      home_mascot_default:  '¡Explora las etapas del recorrido y completa las misiones para convertirte en Guardián de Sillans!',
      home_mascot_progress: '¡Buen progreso, joven guardián! {0} etapa{1} completada{2}. Te quedan {3} — ¡sigue!',
      home_mascot_done:     '¡Felicidades, Guardián! Has recorrido las {0} etapas del santuario. ¡Estoy muy orgulloso de ti!',
      progress_label:       'Etapas completadas',
      progress_detail_none: '¡Empieza tu primera misión!',
      progress_detail_some: '¡Sigue, te quedan {0} etapa{1}!',
      progress_detail_done: '¡Recorrido terminado! Eres un Guardián.',
      progress_full_done:   '¡Increíble! Has completado todas las etapas. ¡Sillans te lo agradece, guardián!',
      progress_some_done:   '{0} etapa{1} completada{2}. ¡Sigue, cada piedra cuenta!',

      /* Map tab */
      map_center:           'Mapa del recorrido',
      map_steps_lbl:        'etapas',
      gps_txt:              'GPS',
      msp_cta_open:         'Abrir etapa →',
      msp_cta_review:       'Revisar esta etapa →',

      /* Progress tab */
      tab_progress_h2:      'Mi progreso',
      progress_mascot_text: '¡Cada piedra recolectada ayuda a restaurar la cascada. ¡Sigue adelante!',
      cs_label:             'Mis piedras',
      cascade_restore_h3:   'Restaura la cascada',
      btn_upgrade_cascade:  'Mejorar la cascada',
      btn_upgrade_max:      'Nivel máximo',
      badge_guardian_title: 'Guardián del equilibrio de Sillans',
      badge_guardian_desc:  '¡Has completado todas las etapas del recorrido. ¡Lleva este título con orgullo!',
      badge_protector_title:'Protector del Santuario',
      badge_protector_desc: 'Has restaurado la cascada a su estado original. Sillans te lo agradece.',
      btn_reset:            'Reiniciar mi progreso',

      /* Tips tab */
      tab_tips_h2:          'Consejos de visita',
      tips_mascot_text:     'Aquí tienes algunos consejos para aprovechar al máximo tu visita respetando el santuario.',
      tip1_title:           'Permanece en los senderos marcados',
      tip1_text:            'Las zonas alrededor de los caminos albergan plantas frágiles y suelos en regeneración.',
      tip2_title:           'Baño prohibido',
      tip2_text:            'El agua es fría, las corrientes impredecibles y las orillas muy frágiles. Pueden producirse caídas de bloques.',
      tip3_title:           'No recojas nada',
      tip3_text:            'Algunas plantas están protegidas. Observar sin tocar es la mejor forma de preservarlas.',
      tip4_title:           'Respeta la calma',
      tip4_text:            'Muchos animales viven aquí, algunos muy sensibles al ruido.',
      tip5_title:           'Cero residuos',
      tip5_text:            'Lleva contigo todo lo que trajiste. El lugar no tiene papeleras por una buena razón.',
      tip6_title:           'Riesgo de incendio',
      tip6_text:            'En verano, la vegetación está muy seca. No fumes ni hagas fuego.',
      tip7_title:           'Caída de bloques',
      tip7_text:            'La roca puede ser inestable en algunos lugares. Respeta las zonas prohibidas y las señales de advertencia.',
      tip8_title:           'Prepara tu visita',
      tip8_text:            'Carga la aplicación antes de llegar. La conexión es muy débil en el lugar.',

      /* Nav */
      nav_steps:            'Etapas',
      nav_code:             'Código',
      nav_map:              'Mapa',
      nav_progress:         'Progreso',
      nav_tips:             'Consejos',

      /* Code modal */
      code_modal_bubble:    '¿ Encontraste un panel? ¡Ingresa los 3 dígitos para desbloquear esta etapa!',
      btn_code_go:          'Abrir etapa →',
      btn_code_close:       'Cerrar',

      /* Dynamic — step view */
      btn_back_map:         'Volver al mapa',
      step_badge_label:     'Etapa {0} / {1}',
      step_locked_msg:      'Esta etapa está bloqueada.',
      step_locked_msg2:     'Encuentra el panel <strong>n°{0}</strong> en el sitio<br>e ingresa su código con el botón <strong>{1} Código</strong>.',
      step_enter_code_btn:  'Ingresar el código del panel n°{0}',
      btn_validate_order:   'Validar el orden',
      btn_validate:         'Validar',
      btn_validate_oath:    'Prestar juramento',
      btn_validate_photo:   'Validar mi foto ✓',
      btn_retry:            'Intentar de nuevo ↺',
      joker_btn:            'Pasar con un comodín ({0} restante{1})',

      /* Code feedback */
      code_incorrect:       'Código incorrecto. Verifica el panel.',
      code_step_unlocked:   '¡Etapa {0} desbloqueada!',
      code_already_done:    'Etapa ya completada. Puedes revisarla.',
      code_step_label:      'Etapa {0} — {1}',
      btn_step_go:          'Abrir etapa →',
      code_validated_sub:   '¡Código validado! Ganaste {0} piedras. ¿Listo para afrontar el reto?',

      /* Map popup */
      msp_locked:           'Se requiere código del panel',

      /* Quest buttons */
      lab_start:            'Comenzar el experimento',
      lab_test:             'Probar la receta',
      lab_retry:            'Intentar de nuevo ↺',
      pano_start:           'Comenzar la observación',
      eco_start:            'Comenzar',

      /* Crucigrama etapa 5 */
      xw_title:             'Crucigrama',
      xw_instruction:       'Coloca los 4 animales en la cuadrícula. Toca una casilla y escribe la palabra.',
      xw_hint:              'Toca un animal para ver su foto',
      xw_across:            'Horizontal',
      xw_down:              'Vertical',
      xw_complete:          '¡Cuadrícula completa!',
      xw_reveal_btn:        'Revelar',
      xw_modal_close:       'Cerrar',
      xw_video_hint:        'Observa bien los animales…',
      xw_sound_on:          'Sonido activado',
      xw_sound_off:         'Activar sonido',
      xw_play_btn:          'Ver vídeo',

      vlg_scan:             'Escanear el código QR',
      vlg_manual_toggle:    'Ingresar un código',
      vlg_code_ok:          'Validar',
      vlg_finish:           'Terminar la aventura ✓',
      vlg_scan_close:       'Cerrar',
      pact_error_continue:  'Continuar',

      /* Joker confirm */
      joker_modal_title:    '¿Usar un comodín?',
      joker_modal_text:     'Saltarte esta etapa con un comodín te hace ganar <strong>menos piedras</strong>. Las piedras sirven para llenar el indicador de protección de la cascada al final del recorrido.',
      btn_joker_confirm:    'Usar un comodín',
      btn_joker_cancel:     'Continuar la prueba',

      /* Toast messages */
      toast_reset:          'Progreso reiniciado',
      toast_need_stones:    'Necesitas {0} piedras para mejorar la cascada.',
      toast_scan_first:     'Escanea el código del panel n°{0} para desbloquear esta etapa.',
      toast_joker_pact:     'El pacto de Tuff debe aceptarse antes de comenzar la aventura.',
      toast_no_joker:       'No te quedan comodines para esta visita.',
      toast_joker_last:     'Comodín usado. Recorrido terminado.',
      toast_joker_used:     '¡Comodín usado! Etapa {0} superada (+{1} piedras).',
      toast_full_bonus:     '¡Recorrido completo! +50 piedras',
      toast_zone_done:      'Zona frágil identificada 🎯 — ¡sigue!',
      toast_all_zones:      '✅ ¡Todas las zonas frágiles identificadas!',
      toast_zone_not:       '¡Esta zona no es frágil!',
      toast_zone_already:   '¡Zona ya identificada!',
      toast_wrong_order:    'El orden no es correcto. ¡Inténtalo de nuevo!',
      toast_wrong_match:    'Algunas asociaciones no son correctas. ¡Inténtalo de nuevo!',
      toast_wrong_obs:      'Esa no es la planta correcta. ¡Observa bien!',
      toast_wrong_answer:   'Esa no es la respuesta correcta. Mira la respuesta en verde.',
      toast_wrong_eco:      'No del todo — ¡inténtalo de nuevo!',
      toast_cascade_lvl:    '¡{0}!',

      /* Confirm dialogs */
      confirm_reset:        '¿Estás seguro de que quieres reiniciar tu progreso? Todas las etapas quedarán bloqueadas.',
      confirm_restart:      '¿Reiniciar el recorrido desde el principio? Tu progreso será reiniciado.',

      /* End screen */
      end_title:            '¡Bravo, has terminado el recorrido!',
      end_status:           'Ahora eres un <strong>guardián de la cascada</strong>.',
      end_sub:              'A través de tus misiones, descubriste la roca tuf, el Bresque, la fauna, la flora, el pueblo y los gestos esenciales para respetar Sillans-la-Cascade.',
      end_gauge_title:      'Protección de la cascada',
      end_gauge_explain:    'Tus piedras representan las buenas acciones realizadas durante el recorrido. Cuantas más hayas ganado, más ayudas a Tuff a proteger simbólicamente la cascada.',
      end_recap_stones:     'piedras',
      end_recap_jokers:     'comodín(es)',
      end_recap_badges:     'insignia(s)',
      end_joker_note:       'Usaste {0} comodín{1}. Igualmente terminaste la aventura, pero recolectaste menos piedras para el indicador de protección.',
      end_tuff_msg:         '« Gracias por explorar Sillans-la-Cascade conmigo. Sigue observando, respetando y protegiendo los lugares que visitas. Los verdaderos guardianes de la naturaleza son quienes se van sin dejar rastro. »',
      btn_end_map:          'Volver al mapa',
      btn_end_badges:       'Ver mis insignias',
      btn_end_restart:      'Reiniciar el recorrido',

      /* Protection levels (end screen) */
      prot_0:               'Tuff está cansado, pero te agradece haber llegado al final.',
      prot_1:               'Tuff sonríe: la cascada recobra fuerzas.',
      prot_2:               'Tuff está feliz, la cascada brilla de nuevo.',
      prot_3:               '¡Tuff está muy orgulloso: la cascada resplandece en todo su esplendor!',

      /* Cascade levels */
      cascade_0_name: 'Cascada olvidada',
      cascade_0_desc: 'Sin protectores, el santuario se degrada poco a poco…',
      cascade_1_name: 'Cascada despierta',
      cascade_1_desc: 'Algunos guardianes velan. La naturaleza recupera lentamente su aliento.',
      cascade_2_name: 'Cascada viva',
      cascade_2_desc: '¡El agua canta de nuevo! La biodiversidad recoloniza las orillas.',
      cascade_3_name: 'Cascada floreciente',
      cascade_3_desc: 'Las plantas protegidas florecen, las aves regresan a anidar.',
      cascade_4_name: 'Cascada santuario',
      cascade_4_desc: '¡Restauraste el equilibrio. Sillans resplandece en todo su esplendor!',

      /* Badge meta descriptions */
      badgeMeta_memory:     'Reconstituiste el nacimiento de la roca tuf. Ahora sabes que se observa esta roca frágil con los ojos, no con las manos.',
      badgeMeta_eye:        'Te tomaste el tiempo de observar el paisaje y adivinar el color de las flores. ¡Avanzas con los ojos bien abiertos!',
      badgeMeta_chemist:    'Recreaste el azul de la cascada dosificando la luz, la caliza y la profundidad. ¡Un color nacido de un equilibrio natural, no de magia!',
      badgeMeta_naturalist:  'Identificaste los habitantes secretos de Sillans-la-Cascade: murciélago, ranita, macaón y mirlo acuático. ¡Observas con ojos de naturalista!',
      badgeMeta_bresque:    'Reubicaste los habitantes del Bresque y protegiste el río. Un río vivo son orillas, plantas y animales que dependen unos de otros.',
      badgeMeta_village:    'Encontraste las huellas del pueblo. Sillans-la-Cascade también es una historia, callejuelas, colores y habitantes a observar y respetar.',
      badgeMeta_ambassador: '¡Completaste todo el cuaderno de huellas del pueblo! Ahora conoces Sillans a través de su naturaleza, agua, piedras, colores y vida local.',
      badgeMeta_pact:       'Firmaste el pacto de Tuff y te comprometes a respetar el sitio. ¡La aventura puede comenzar!',
      badgeMeta_default:    'Insignia desbloqueada durante tu recorrido.',
      badge_unlocked_msg:   '¡Insignia desbloqueada!',

      /* Badge display names */
      bname_memory:     'Memoria de Tuff recuperada',
      bname_eye:        'Ojo del panorama',
      bname_chemist:    'Aprendiz químico de la cascada',
      bname_naturalist:  'Naturalista en ciernes',
      bname_bresque:    'Guardián del Bresque',
      bname_village:    'Explorador del pueblo',
      bname_ambassador: 'Embajador de Sillans',
      bname_pact:       'Guardián en desarrollo',

      /* Language picker label */
      lang_label:       'Idioma',

      /* Cailloux/joker labels */
      cailloux_lbl:     'piedras',
      joker_lbl:        'comodín(es)',

      /* Aria labels */
      aria_zoom_in:     'Acercar',
      aria_zoom_out:    'Alejar',
      aria_recenter:    'Recentrar',
      aria_mascot:      'El viejo Tuf, mascota del recorrido'
    }
  };

  /* ── badge key map (FR label → short key) ── */
  var BADGE_KEY_MAP = {
    'Mémoire de Tuff retrouvée':        'memory',
    'Œil du panorama':                  'eye',
    'Apprenti chimiste de la cascade':  'chemist',
    'Naturaliste en herbe':             'naturalist',
    'Gardien de la Bresque':            'bresque',
    'Explorateur du village':           'village',
    'Ambassadeur de Sillans':           'ambassador',
    'Protecteur en devenir':            'pact'
  };

  /* ── internal state ── */
  var _lang = localStorage.getItem('lang') || 'fr';

  /* ── public API ── */
  window.getLang = function () { return _lang; };

  window.t = function (key, a, b, c, d) {
    var dict = TRANSLATIONS[_lang] || TRANSLATIONS.fr;
    var str  = dict[key];
    if (str === undefined) str = TRANSLATIONS.fr[key];
    if (str === undefined) return key;
    if (a !== undefined) str = str.replace('{0}', a);
    if (b !== undefined) str = str.replace('{1}', b);
    if (c !== undefined) str = str.replace('{2}', c);
    if (d !== undefined) str = str.replace('{3}', d);
    return str;
  };

  window.badgeNameT = function (frLabel) {
    var key = BADGE_KEY_MAP[frLabel];
    if (!key) return frLabel;
    return t('bname_' + key, frLabel);
  };

  window.badgeDescT = function (frLabel) {
    var key = BADGE_KEY_MAP[frLabel];
    if (!key) return t('badgeMeta_default');
    return t('badgeMeta_' + key);
  };

  window.setLang = function (lang) {
    if (!TRANSLATIONS[lang]) return;
    _lang = lang;
    localStorage.setItem('lang', lang);
    document.documentElement.setAttribute('lang', lang);
    _applyLang();
    if (window.onLangChange) window.onLangChange(lang);
  };

  function _applyLang() {
    document.documentElement.setAttribute('lang', _lang);
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.dataset.i18n;
      var val = t(key);
      if (val === key) return; // key not found
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        if (el.getAttribute('placeholder') !== null) el.placeholder = val;
        else el.value = val;
      } else if (el.dataset.i18nHtml !== undefined) {
        el.innerHTML = val;
      } else {
        el.textContent = val;
      }
    });
    // Update aria-label attributes
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.dataset.i18nAria;
      var val = t(key);
      if (val !== key) el.setAttribute('aria-label', val);
    });
    // Update lang buttons active state
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.lang === _lang);
      btn.setAttribute('aria-pressed', btn.dataset.lang === _lang ? 'true' : 'false');
    });
  }

  /* ── expose applyLang for deferred calls ── */
  window._i18nApply = _applyLang;

  /* ── Délégation de clic sur document (immédiat, sans attendre le DOM) ──
     Capture tous les clics sur .lang-btn quel que soit le timing de chargement. */
  document.addEventListener('click', function (e) {
    var el = e.target;
    /* Remonte l'arbre jusqu'à trouver un .lang-btn ou le document */
    while (el && el !== document) {
      if (el.classList && el.classList.contains('lang-btn') && el.dataset.lang) {
        window.setLang(el.dataset.lang);
        return;
      }
      el = el.parentNode;
    }
  });

  /* ── Appliquer la langue dès que le DOM est prêt ── */
  function _domReady(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  _domReady(_applyLang);

})();
