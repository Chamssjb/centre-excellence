/* Centre l'Excellence — Jeux Éducatifs (3 Niveaux × 30 Questions = 90 Questions)
   Règle stricte : 1 seule mauvaise réponse réinitialise toutes les questions du niveau en cours ! */

window.GAME_LEVELS = [
  {
    id: 1,
    name: 'Niveau 1 — Découverte',
    subtitle: 'Bases Collège · Maths, Sciences, Français & Logique',
    rewardPoints: 100,
    giftId: 'gift-1',
    giftLabel: "Cahier d'exercices offert (100 pts)",
    questions: [
      { q: 'Combien font 7 × 8 ?', o: ['54', '56', '64', '48'], a: 1 },
      { q: 'Quelle est la somme des angles d’un triangle ?', o: ['90°', '180°', '270°', '360°'], a: 1 },
      { q: 'Quel est le symbole chimique de l’eau ?', o: ['CO2', 'O2', 'H2O', 'NaCl'], a: 2 },
      { q: 'Combien font 15 % de 200 ?', o: ['20', '25', '30', '35'], a: 2 },
      { q: 'Quel est le pluriel de « cheval » ?', o: ['Chevals', 'Chevaux', 'Chevaus', 'Chevails'], a: 1 },
      { q: 'Quelle planète est la plus proche du Soleil ?', o: ['Vénus', 'Mars', 'Mercure', 'Terre'], a: 2 },
      { q: 'Résoudre : 2x + 4 = 12. Que vaut x ?', o: ['2', '3', '4', '6'], a: 2 },
      { q: 'Combien de côtés possède un hexagone ?', o: ['5', '6', '7', '8'], a: 1 },
      { q: 'Quelle est la capitale de la Tunisie ?', o: ['Sfax', 'Sousse', 'Tunis', 'Bizerte'], a: 2 },
      { q: 'Quel est le carré de 12 ?', o: ['124', '144', '132', '122'], a: 1 },
      { q: 'Dans « Les élèves étudient sérieusement », quel est le verbe ?', o: ['élèves', 'étudient', 'sérieusement', 'Les'], a: 1 },
      { q: 'Quelle unité mesure la masse ?', o: ['Le litre', 'Le mètre', 'Le kilogramme', 'Le volt'], a: 2 },
      { q: 'Combien font 3/4 + 1/4 ?', o: ['1/2', '1', '4/8', '2'], a: 1 },
      { q: 'Quel organe pompe le sang dans le corps humain ?', o: ['Le poumon', 'Le foie', 'Le cœur', 'Le rein'], a: 2 },
      { q: 'Combien de minutes y a-t-il dans 2 heures et demie ?', o: ['120', '130', '150', '160'], a: 2 },
      { q: 'Quel est l’antonyme de « rapide » ?', o: ['Vite', 'Lent', 'Grand', 'Fort'], a: 1 },
      { q: 'Quelle est la racine carrée de 81 ?', o: ['7', '8', '9', '10'], a: 2 },
      { q: 'En électricité, quel matériau est un bon conducteur ?', o: ['Le bois', 'Le plastique', 'Le cuivre', 'Le verre'], a: 2 },
      { q: 'Combien font (−5) + 9 ?', o: ['−14', '4', '−4', '14'], a: 1 },
      { q: 'Quel est le féminin de « directeur » ?', o: ['Directeuse', 'Directrice', 'Directeure', 'Directoire'], a: 1 },
      { q: 'Quel gaz les plantes absorbent-elles pour la photosynthèse ?', o: ['CO2', 'Azote', 'Hélium', 'Méthane'], a: 0 },
      { q: 'Quel est le périmètre d’un carré de côté 9 cm ?', o: ['18 cm', '27 cm', '36 cm', '81 cm'], a: 2 },
      { q: 'Combien font 10³ ?', o: ['30', '100', '1000', '10000'], a: 2 },
      { q: 'En anglais, que signifie « Library » ?', o: ['Librairie', 'Bibliothèque', 'École', 'Cahier'], a: 1 },
      { q: 'Combien de jours compte une année bissextile ?', o: ['364', '365', '366', '367'], a: 2 },
      { q: 'Quelle est l’aire d’un rectangle de 6 cm sur 4 cm ?', o: ['10 cm²', '20 cm²', '24 cm²', '28 cm²'], a: 2 },
      { q: 'À quelle température l’eau pure bout-elle à pression normale ?', o: ['50 °C', '80 °C', '100 °C', '120 °C'], a: 2 },
      { q: 'Quel nombre est premier ?', o: ['15', '21', '17', '27'], a: 2 },
      { q: 'Quel temps est utilisé dans « Il avait fini » ?', o: ['Imparfait', 'Passé simple', 'Plus-que-parfait', 'Futur'], a: 2 },
      { q: 'Suite logique : 2, 4, 8, 16, … Quel est le suivant ?', o: ['20', '24', '30', '32'], a: 3 },
    ],
  },
  {
    id: 2,
    name: 'Niveau 2 — Intermédiaire',
    subtitle: 'Lycée · Algèbre, Physique-Chimie, SVT & Langues',
    rewardPoints: 250,
    giftId: 'gift-2',
    giftLabel: 'Remise -20% Bibliothèque (250 pts)',
    questions: [
      { q: 'Développer (a + b)² :', o: ['a² + b²', 'a² + 2ab + b²', 'a² − 2ab + b²', '2a + 2b'], a: 1 },
      { q: 'Quelle est la formule de la loi d’Ohm ?', o: ['U = R × I', 'P = U / I', 'U = R / I', 'I = U × R'], a: 0 },
      { q: 'Dans un triangle rectangle, le théorème de Pythagore s’écrit :', o: ['a + b = c', 'a² + b² = c²', 'a² − b² = c²', '2a + 2b = c'], a: 1 },
      { q: 'Quel est le symbole chimique du fer ?', o: ['F', 'Fr', 'Fe', 'Fi'], a: 2 },
      { q: 'Résoudre : x² = 49. Les solutions réelles sont :', o: ['7 uniquement', '−7 uniquement', '7 et −7', '49'], a: 2 },
      { q: 'Quelle unité mesure la fréquence d’une onde ?', o: ['Le Watt', 'Le Joule', 'Le Hertz', 'Le Newton'], a: 2 },
      { q: 'Quel est le pH d’une solution neutre à 25 °C ?', o: ['0', '5', '7', '14'], a: 2 },
      { q: 'Factoriser x² − 9 :', o: ['(x − 3)²', '(x + 3)²', '(x − 3)(x + 3)', 'x(x − 9)'], a: 2 },
      { q: 'Quel est le participe passé du verbe « résoudre » ?', o: ['Résoud', 'Résolu', 'Résous', 'Résolvé'], a: 1 },
      { q: 'Quelle est la valeur de cos(0) ?', o: ['0', '0,5', '1', '−1'], a: 2 },
      { q: 'Quelle est la vitesse de la lumière dans le vide (environ) ?', o: ['300 km/s', '3 000 km/s', '300 000 km/s', '30 000 km/s'], a: 2 },
      { q: 'La molécule d’ADN a une structure en :', o: ['Simple brin', 'Double hélice', 'Anneau plat', 'Cube'], a: 1 },
      { q: 'Si f(x) = 3x − 5, que vaut f(4) ?', o: ['7', '12', '−7', '17'], a: 0 },
      { q: 'Quelle force attire les objets vers le centre de la Terre ?', o: ['Force magnétique', 'Gravitation', 'Friction', 'Poussée d’Archimède'], a: 1 },
      { q: 'En anglais, choisissez la forme correcte : « She ___ to school every day. »', o: ['go', 'goes', 'going', 'gone'], a: 1 },
      { q: 'Quel est le PGCD de 24 et 36 ?', o: ['6', '8', '12', '18'], a: 2 },
      { q: 'L’énergie cinétique dépend de la masse et de :', o: ['La hauteur', 'La vitesse', 'La température', 'La pression'], a: 1 },
      { q: 'Dans une équation ax² + bx + c = 0, le discriminant Δ vaut :', o: ['b² − 4ac', 'b² + 4ac', '4ac − b²', 'b − 2ac'], a: 0 },
      { q: 'Quelle figure de style est « Un silence assourdissant » ?', o: ['Métaphore', 'Oxymore', 'Anaphore', 'Comparaison'], a: 1 },
      { q: 'Quel est le numéro atomique du Carbone (C) ?', o: ['4', '6', '8', '12'], a: 1 },
      { q: 'Combien vaut sin(30°) ?', o: ['0', '0,5', '√2 / 2', '1'], a: 1 },
      { q: 'Quel est l’unité de la puissance électrique ?', o: ['Le Volt', 'L’Ampère', 'Le Watt', 'L’Ohm'], a: 2 },
      { q: 'Si un article à 80 DT subit une remise de 25 %, son nouveau prix est :', o: ['55 DT', '60 DT', '65 DT', '70 DT'], a: 1 },
      { q: 'Quelle planète possède les anneaux les plus visibles ?', o: ['Mars', 'Jupiter', 'Saturne', 'Mercure'], a: 2 },
      { q: 'La dérivée de f(x) = x² est :', o: ['x', '2x', 'x²', '2'], a: 1 },
      { q: 'Un acide a un pH :', o: ['Supérieur à 7', 'Égal à 7', 'Inférieur à 7', 'Égal à 14'], a: 2 },
      { q: 'Combien de degrés fait un angle droit ?', o: ['45°', '60°', '90°', '180°'], a: 2 },
      { q: 'Quelle est la formule de la vitesse moyenne ?', o: ['v = d × t', 'v = d / t', 'v = t / d', 'v = d + t'], a: 1 },
      { q: 'En informatique, 1 octet contient combien de bits ?', o: ['4', '8', '16', '32'], a: 1 },
      { q: 'Suite logique : 3, 6, 11, 18, 27, … Quel est le suivant ?', o: ['36', '38', '40', '42'], a: 1 },
    ],
  },
  {
    id: 3,
    name: 'Niveau 3 — Excellence (Bac)',
    subtitle: 'Défi Bac · Analyse, Probabilités, Physique & Logique',
    rewardPoints: 500,
    giftId: 'gift-3',
    giftLabel: 'Séance de soutien offerte ou Pack Bac (500 pts)',
    questions: [
      { q: 'Quelle est la dérivée de f(x) = ln(x) pour x > 0 ?', o: ['1/x', 'e^x', 'x', '−1/x²'], a: 0 },
      { q: 'Que vaut lim(x→+∞) (1 / x) ?', o: ['+∞', '1', '0', '−∞'], a: 2 },
      { q: 'Quelle est la dérivée de f(x) = e^(2x) ?', o: ['e^(2x)', '2e^(2x)', '2xe^(2x)', 'e^x'], a: 1 },
      { q: 'Pour un nombre complexe z = 3 + 4i, quel est son module |z| ?', o: ['5', '7', '12', '25'], a: 0 },
      { q: 'Que vaut i² dans l’ensemble des nombres complexes ℂ ?', o: ['1', '0', '−1', 'i'], a: 2 },
      { q: 'La primitive de f(x) = 3x² qui s’annule en 0 est :', o: ['x³', '3x³', '6x', 'x³/3'], a: 0 },
      { q: 'On lance un dé équilibré à 6 faces. Probabilité d’obtenir un nombre pair ?', o: ['1/6', '1/3', '1/2', '2/3'], a: 2 },
      { q: 'Que vaut ln(1) ?', o: ['−1', '0', '1', 'e'], a: 1 },
      { q: 'Que vaut e^0 ?', o: ['0', '1', 'e', '∞'], a: 1 },
      { q: 'En physique, la 2ème loi de Newton s’écrit :', o: ['ΣF = m × a', 'ΣF = m × v', 'E = m × c', 'P = m / g'], a: 0 },
      { q: 'La constante de temps τ d’un dipôle RC vaut :', o: ['R / C', 'C / R', 'R × C', '1 / (RC)'], a: 2 },
      { q: 'Quelle est l’unité de la capacité d’un condensateur ?', o: ['Henry', 'Farad', 'Tesla', 'Weber'], a: 1 },
      { q: 'La dérivée de sin(x) est :', o: ['−sin(x)', 'cos(x)', '−cos(x)', 'tan(x)'], a: 1 },
      { q: 'La dérivée de cos(x) est :', o: ['sin(x)', '−sin(x)', 'cos(x)', '−cos(x)'], a: 1 },
      { q: 'Si P(A) = 0,4 et P(B) = 0,5 avec A et B indépendants, que vaut P(A ∩ B) ?', o: ['0,9', '0,2', '0,1', '0,45'], a: 1 },
      { q: 'Combien vaut l’intégrale de 0 à 1 de 2x dx ?', o: ['0', '0,5', '1', '2'], a: 2 },
      { q: 'Pour une suite arithmétique de raison r, u(n+1) − u(n) =', o: ['r', 'q', 'n', 'r²'], a: 0 },
      { q: 'En chimie, une oxydation correspond à :', o: ['Un gain d’électrons', 'Une perte d’électrons', 'Un gain de protons', 'Une perte de neutrons'], a: 1 },
      { q: 'Quelle est la période T d’un signal de fréquence f = 50 Hz ?', o: ['0,02 s', '0,2 s', '2 s', '50 s'], a: 0 },
      { q: 'Dans un repère orthonormé, le produit scalaire de deux vecteurs orthogonaux vaut :', o: ['1', '−1', '0', '∞'], a: 2 },
      { q: 'Que vaut ln(e³) ?', o: ['1', '3', 'e³', '3e'], a: 1 },
      { q: 'Le nombre de permutations de 4 éléments distincts (4!) vaut :', o: ['12', '16', '24', '64'], a: 2 },
      { q: 'Si f est croissante sur I, alors sa dérivée f’ sur I est :', o: ['Négative', 'Positive ou nulle', 'Constante', 'Nulle'], a: 1 },
      { q: 'L’énergie d’un photon est donnée par la relation de Planck :', o: ['E = h × ν', 'E = h / ν', 'E = m × g × h', 'E = ½mv²'], a: 0 },
      { q: 'La somme des termes 1 + 2 + … + 10 vaut :', o: ['45', '50', '55', '60'], a: 2 },
      { q: 'Quelle est la limite de e^x quand x tend vers −∞ ?', o: ['−∞', '0', '1', '+∞'], a: 1 },
      { q: 'Une suite géométrique de premier terme 2 et de raison 3 a pour 3ème terme (u2) :', o: ['6', '12', '18', '54'], a: 2 },
      { q: 'En radioactivité, la demi-vie t½ est le temps au bout duquel la moitié des noyaux :', o: ['Doublent', 'Se désintègrent', 'Se refroidissent', 'Fusionnent'], a: 1 },
      { q: 'Que vaut cos(π) ?', o: ['0', '1', '−1', '0,5'], a: 2 },
      { q: 'Si Δ < 0 pour ax² + bx + c = 0 (a,b,c réels), l’équation admet dans ℝ :', o: ['2 solutions', '1 solution double', 'Aucune solution réelle', 'Une infinité'], a: 2 },
    ],
  },
];

// Persistent local + synced game state
window.GameState = {
  data: JSON.parse(localStorage.getItem('ce_games_v1') || '{"completed":[],"points":0,"progress":{"1":0,"2":0,"3":0},"attempts":{"1":0,"2":0,"3":0}}'),
  activeLevel: null,
  lastFail: null,

  save() {
    localStorage.setItem('ce_games_v1', JSON.stringify(this.data));
  },

  startLevel(lvlId) {
    this.activeLevel = lvlId;
    this.lastFail = null;
    if (this.data.progress[lvlId] >= 30) this.data.progress[lvlId] = 0;
    this.save();
    if (typeof window.renderStudentHub === 'function') window.renderStudentHub();
  },

  exitLevel() {
    this.activeLevel = null;
    this.lastFail = null;
    if (typeof window.renderStudentHub === 'function') window.renderStudentHub();
  },

  answer(choiceIdx) {
    const lvl = window.GAME_LEVELS.find(l => l.id === this.activeLevel);
    if (!lvl) return;
    const idx = this.data.progress[lvl.id] || 0;
    const q = lvl.questions[idx];
    if (!q) return;

    if (choiceIdx === q.a) {
      // Correct answer!
      this.lastFail = null;
      const next = idx + 1;
      if (next >= lvl.questions.length) {
        // Level completed 30/30 without a single error!
        this.data.progress[lvl.id] = 30;
        if (!this.data.completed.includes(lvl.id)) {
          this.data.completed.push(lvl.id);
          this.data.points = (this.data.points || 0) + lvl.rewardPoints;
        }
        this.save();
        if (typeof window.toast === 'function') {
          window.toast(`Bravo ! ${lvl.name} réussi 30/30 (+${lvl.rewardPoints} pts) !`);
        }
        if (typeof window.showSystemNotification === 'function') {
          window.showSystemNotification("Niveau terminé !", `${lvl.name} validé (30/30). Votre cadeau est débloqué !`, '#/student/cadeau');
        }
      } else {
        this.data.progress[lvl.id] = next;
        this.save();
      }
    } else {
      // STRICT RULE: 1 wrong answer resets ALL questions of this level back to 0!
      this.data.progress[lvl.id] = 0;
      this.data.attempts[lvl.id] = (this.data.attempts[lvl.id] || 0) + 1;
      this.lastFail = {
        questionNum: idx + 1,
        questionText: q.q,
        chosen: q.o[choiceIdx],
        correct: q.o[q.a],
      };
      this.save();
      if (typeof window.toast === 'function') {
        window.toast(`Mauvaise réponse à la Q${idx + 1} ! Le niveau est réinitialisé à la question 1/30.`, 'err');
      }
    }
    if (typeof window.renderStudentHub === 'function') window.renderStudentHub();
  },
};
