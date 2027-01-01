/* Centre l'Excellence — Branded Protected Document Studio, Rich Canvas Engine (Equations/Tables/Curves/Word/PDF Import) & Anti-Capture / Anti-Phone-Photo Spotlight Shield */
(function () {
  const COURSE_CATS = [
    { id: 'cours', label: '📖 Cours', color: '#2563eb' },
    { id: 'exercice', label: '✍️ Exercice', color: '#d97706' },
    { id: 'correction', label: '✅ Correction', color: '#16a34a' },
    { id: 'video', label: '🎬 Vidéo Interactive', color: '#9333ea' },
    { id: 'fiche', label: '⚡ Fiche Résumé', color: '#0891b2' },
  ];
  const DOC_THEMES = {
    navy: { primary: '#0b162c', accent: '#1d4ed8', soft: '#eff6ff', border: '#bfdbfe', tag: '#fbbf24', label: '🔵 Bleu Excellence' },
    emerald: { primary: '#064e3b', accent: '#059669', soft: '#ecfdf5', border: '#a7f3d0', tag: '#fde047', label: '🟢 Émeraude' },
    gold: { primary: '#78350f', accent: '#d97706', soft: '#fffbeb', border: '#fde68a', tag: '#fef08a', label: '🟡 Or / Ambre' },
    purple: { primary: '#3b0764', accent: '#7c3aed', soft: '#f5f3ff', border: '#ddd6fe', tag: '#fde047', label: '🟣 Violet' },
    ruby: { primary: '#7f1d1d', accent: '#dc2626', soft: '#fef2f2', border: '#fecaca', tag: '#fde047', label: '🔴 Rubis' },
  };
  const INLINE_COLORS = {
    red: '#dc2626', rouge: '#dc2626',
    blue: '#1d4ed8', bleu: '#1d4ed8',
    green: '#15803d', vert: '#15803d',
    gold: '#b45309', or: '#b45309', orange: '#c2410c',
    purple: '#7e22ce', violet: '#7e22ce',
    teal: '#0f766e',
  };
  function catMeta(id) { return COURSE_CATS.find(c => c.id === id) || COURSE_CATS[0]; }
  function themeMeta(id) { return DOC_THEMES[id] || DOC_THEMES.navy; }

  // Preload official Centre l'Excellence logo for Canvas document header & bottom-right official stamp
  let _brandLogo = null;
  (function preloadLogo() {
    const im = new Image();
    im.onload = () => { _brandLogo = im; };
    im.src = '/img/logo.jpg';
  })();

  let COURSES_DATA = { items: [], can_manage: false, can_open: false, logged_in: false, my_levels: [] };
  let _homeCat = 'all', _stuCat = 'all', _stuLevelMode = 'mine', _stuQ = '';
  let _reader = null;
  let _editorState = null;

  function curUser() {
    try { return (typeof U !== 'undefined' && U) ? U : (window.U || null); } catch { return window.U || null; }
  }

  window.getCoursesCache = () => COURSES_DATA;

  window.refreshCoursesList = async function refreshCoursesList(reRenderHome = false) {
    try {
      if (window.OfflineSync && !OfflineSync.isOnline) {
        const cached = await OfflineSync.cacheGet('courses');
        if (cached) COURSES_DATA = cached;
      } else {
        const r = await fetch('/api/courses', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } });
        if (r.ok) {
          COURSES_DATA = await r.json();
          if (window.OfflineSync) OfflineSync.cacheSet('courses', COURSES_DATA);
        } else if (window.OfflineSync) {
          const cached = await OfflineSync.cacheGet('courses');
          if (cached) COURSES_DATA = cached;
        }
      }
    } catch {
      if (window.OfflineSync) {
        const cached = await OfflineSync.cacheGet('courses');
        if (cached) COURSES_DATA = cached;
      }
    }
    if (reRenderHome && typeof currentPage === 'function') {
      const pg = currentPage().pg;
      const box = document.getElementById('home-courses-slot');
      if (pg === 'home' && box) box.innerHTML = renderHomeCoursesInner();
    }
    return COURSES_DATA;
  };

  function courseCardHtml(c, mode = 'home') {
    const cm = catMeta(c.category);
    const me = curUser();
    const canOpen = !!(COURSES_DATA.can_open || (me && (me.role === 'admin' || me.role === 'prof')));
    const badges = [
      c.slides_count ? `<span class="chip gray">📄 ${c.slides_count} page${c.slides_count > 1 ? 's' : ''}</span>` : '',
      c.has_exercises ? `<span class="chip gold">✍️ Exercices</span>` : '',
      c.has_correction ? `<span class="chip ok">✅ Correction</span>` : '',
      c.has_video ? `<span class="chip brand">🎬 Vidéo</span>` : '',
      c.quiz_count ? `<span class="chip" style="background:rgba(147,51,234,.12);color:#7e22ce">🧩 ${c.quiz_count} Quiz</span>` : '',
    ].filter(Boolean).join(' ');
    const actionBtn = canOpen
      ? `<button type="button" class="btn sm brand" onclick="openProtectedCourse(${jse(c.id)})">🛡️ Ouvrir (Protégé)</button>`
      : `<button type="button" class="btn sm soft" onclick="openCoursePublicPreview(${jse(c.id)})">👁️ Aperçu · 🔒 Compte requis</button>`;
    return `
      <div class="card lift course-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
          <span class="color-chip" style="background:${cm.color}">${cm.label}</span>
          ${typeof lvlBadge === 'function' ? lvlBadge(c.niveau) : `<span class="chip">${esc(c.niveau)}</span>`}
        </div>
        <h3 style="font-size:17px;color:var(--navy);margin:0 0 6px;line-height:1.35">${esc(c.title)}</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
          ${typeof subjBadge === 'function' ? subjBadge(c.matiere) : `<span class="chip">${esc(c.matiere)}</span>`}
          ${c.groupe ? `<span class="chip gray">👥 ${esc(c.groupe)}</span>` : ''}
        </div>
        <p style="font-size:13.5px;color:var(--muted);margin:0 0 12px;line-height:1.5;flex:1">${esc(c.preview_text || '')}</p>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px">${badges}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:10px;border-top:1px solid var(--line);flex-wrap:wrap">
          <small style="color:var(--muted)">👨‍🏫 ${esc(c.author_name || "Équipe Excellence")} · 👁️ ${c.views || 0}</small>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${actionBtn}
            ${mode === 'manage' && c.can_edit ? `<button type="button" class="btn sm ghost" onclick="openCourseEditorModal(${jse(c.id)})">✏️</button><button type="button" class="btn sm bad" onclick="deleteCourseItem(${jse(c.id)},${jse(c.title)})">🗑️</button>` : ''}
          </div>
        </div>
      </div>`;
  }

  function renderHomeCoursesInner() {
    const items = (COURSES_DATA.items || []).filter(c => c.show_on_home !== false);
    const filtered = _homeCat === 'all' ? items : items.filter(c => c.category === _homeCat);
    const me = curUser();
    const canManage = !!(me && (me.role === 'admin' || me.role === 'prof'));
    return `
      <div class="sec-head">
        <div>
          <div class="eyebrow">Espace Pédagogique Protégé · Anti-Capture</div>
          <h2>Aperçu des Cours, Exercices & Vidéos Interactives</h2>
          <p class="sec-sub">Découvrez un aperçu libre ci-dessous. L'accès complet détaillé (pages protégées, équations, tableaux, courbes, exercices, corrections et vidéos interactives) est réservé exclusivement aux élèves connectés.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${canManage ? `<button type="button" class="btn brand" onclick="openCourseEditorModal()">+ Publier un cours</button>` : ''}
          ${me && me.role === 'client' ? `<a class="btn brand" href="#/student/cours">📚 Tous mes cours</a>` : (!me ? `<button type="button" class="btn soft" onclick="openLoginFloat()">🔐 Connexion Élève</button>` : '')}
        </div>
      </div>
      ${items.length ? `
        <div class="pills" style="margin-bottom:18px">
          <button type="button" class="${_homeCat === 'all' ? 'on' : ''}" onclick="setHomeCourseCat('all')">Tous (${items.length})</button>
          ${COURSE_CATS.map(cm => {
            const n = items.filter(x => x.category === cm.id).length;
            return n ? `<button type="button" class="${_homeCat === cm.id ? 'on' : ''}" onclick="setHomeCourseCat('${cm.id}')">${cm.label} (${n})</button>` : '';
          }).join('')}
        </div>
        <div class="grid-3">${filtered.slice(0, 6).map(c => courseCardHtml(c, 'home')).join('')}</div>`
      : `<div class="card" style="text-align:center;padding:28px 20px">
          <div style="font-size:32px;margin-bottom:8px">🛡️📚</div>
          <h3 style="margin:0 0 6px;color:var(--navy)">Cours, Exercices, Corrections & Vidéos Interactives Protégés</h3>
          <p style="color:var(--muted);font-size:14px;max-width:560px;margin:0 auto 14px">Nos professeurs publient ici des cours interactifs sécurisés (sans PDF téléchargeable, protégés contre les captures d'écran et les photos téléphone). Connectez-vous avec votre compte élève pour accéder au contenu détaillé.</p>
          ${canManage ? `<button type="button" class="btn brand" onclick="openCourseEditorModal()">+ Publier le premier cours protégé</button>` : (!me ? `<button type="button" class="btn brand" onclick="openLoginFloat()">🔐 Accès Élève</button>` : '')}
        </div>`}`;
  }

  window.renderHomeCoursesSection = function renderHomeCoursesSection() {
    setTimeout(() => refreshCoursesList(true), 50);
    return `<section class="sec"><div class="wrap" id="home-courses-slot">${renderHomeCoursesInner()}</div></section>`;
  };
  window.setHomeCourseCat = function setHomeCourseCat(cat) {
    _homeCat = cat;
    const box = document.getElementById('home-courses-slot');
    if (box) box.innerHTML = renderHomeCoursesInner();
  };

  window.openCoursePublicPreview = function openCoursePublicPreview(cid) {
    const c = (COURSES_DATA.items || []).find(x => x.id === cid);
    if (!c) return;
    const cm = catMeta(c.category);
    openFloatWindow(`Aperçu — ${c.title}`, `
      <div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <span class="color-chip" style="background:${cm.color}">${cm.label}</span>
          ${typeof lvlBadge === 'function' ? lvlBadge(c.niveau) : ''}
          ${typeof subjBadge === 'function' ? subjBadge(c.matiere) : ''}
        </div>
        <p style="font-size:14.5px;line-height:1.65;color:var(--ink);margin:0 0 16px">${esc(c.preview_text || '')}</p>
        <div style="background:rgba(37,99,235,.07);border:1px solid rgba(37,99,235,.22);border-radius:14px;padding:16px;text-align:center">
          <div style="font-size:26px;margin-bottom:6px">🔒🛡️</div>
          <h4 style="margin:0 0 6px;color:var(--navy)">Contenu détaillé réservé aux élèves inscrits</h4>
          <p style="margin:0 0 14px;font-size:13px;color:var(--muted)">Ce cours comprend ${c.slides_count || 0} page(s) protégée(s)${c.has_exercises ? ', des exercices' : ''}${c.has_correction ? ', une correction détaillée étape par étape' : ''}${c.has_video ? ' et une vidéo interactive' : ''}. Connectez-vous avec votre compte élève pour y accéder.</p>
          ${!curUser()
            ? `<button type="button" class="btn brand lg" onclick="closeModal();openLoginFloat()">🔐 Se connecter avec mon compte élève</button>`
            : `<a class="btn brand" href="#/contact" onclick="closeModal()">📍 Contacter l'administration pour activer votre accès</a>`}
        </div>
      </div>`, 'md');
  };

  /* ==================== STUDENT PORTAL COURSES TAB ==================== */
  window.renderStudentCoursesTab = function renderStudentCoursesTab() {
    setTimeout(async () => {
      await refreshCoursesList(false);
      const el = document.getElementById('stu-courses-grid');
      if (el) el.innerHTML = renderStudentCoursesInner();
    }, 30);
    return `<div id="stu-courses-grid">${renderStudentCoursesInner()}</div>`;
  };
  function renderStudentCoursesInner() {
    const all = COURSES_DATA.items || [];
    const mine = all.filter(c => c.matches_level);
    const pool = (_stuLevelMode === 'mine' && mine.length) ? mine : all;
    const q = _stuQ.trim().toLowerCase();
    const list = pool.filter(c => {
      if (_stuCat !== 'all' && c.category !== _stuCat) return false;
      if (q && !(`${c.title} ${c.matiere} ${c.niveau} ${c.preview_text}`.toLowerCase().includes(q))) return false;
      return true;
    });
    return `
      <div class="card" style="margin-bottom:18px;border:1px solid rgba(37,99,235,.25)">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <div>
            <h3 style="margin:0 0 4px">🛡️ Bibliothèque de Cours, Exercices, Corrections & Vidéos Protégés</h3>
            <p style="color:var(--muted);font-size:13px;margin:0">Lecture haute sécurité : Bouclier Anti-Capture & Anti-Photo Téléphone, sans PDF téléchargeable, filigrane nominatif.</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn sm ${_stuLevelMode === 'mine' ? 'brand' : 'ghost'}" onclick="setStuCourseFilter('mode','mine')">Mon niveau (${mine.length})</button>
            <button type="button" class="btn sm ${_stuLevelMode === 'all' ? 'brand' : 'ghost'}" onclick="setStuCourseFilter('mode','all')">Tous (${all.length})</button>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px">
          <div class="pills" style="margin:0">
            <button type="button" class="${_stuCat === 'all' ? 'on' : ''}" onclick="setStuCourseFilter('cat','all')">Tous</button>
            ${COURSE_CATS.map(cm => `<button type="button" class="${_stuCat === cm.id ? 'on' : ''}" onclick="setStuCourseFilter('cat','${cm.id}')">${cm.label}</button>`).join('')}
          </div>
          <input id="stu-course-q" value="${esc(_stuQ)}" placeholder="Rechercher un cours, matière…" oninput="setStuCourseFilter('q',this.value)" style="flex:1;min-width:190px;padding:8px 12px;border:1px solid var(--line);border-radius:10px">
        </div>
      </div>
      ${list.length
        ? `<div class="grid-3">${list.map(c => courseCardHtml(c, 'student')).join('')}</div>`
        : `<div class="card" style="text-align:center;padding:34px 20px;color:var(--muted)">Aucun cours disponible dans cette catégorie pour le moment. Vos professeurs publieront bientôt vos cours et exercices ici !</div>`}`;
  }
  window.setStuCourseFilter = function setStuCourseFilter(kind, val) {
    if (kind === 'mode') _stuLevelMode = val;
    else if (kind === 'cat') _stuCat = val;
    else if (kind === 'q') _stuQ = val;
    const el = document.getElementById('stu-courses-grid');
    if (el) {
      const wasQ = (kind === 'q');
      el.innerHTML = renderStudentCoursesInner();
      if (wasQ) {
        const inp = document.getElementById('stu-course-q');
        if (inp) { inp.focus(); const len = inp.value.length; try { inp.setSelectionRange(len, len); } catch {} }
      }
    }
  };

  /* ==================== SAFE MATH EXPRESSION EVALUATOR (FOR CURVES / COURBES) ==================== */
  function compileMathFn(exprRaw) {
    let s = String(exprRaw || '').trim()
      .replace(/[−–—]/g, '-')
      .replace(/,/g, '.')
      .replace(/π/g, 'pi')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3');
    // Tokenize safely
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let j = i;
        while (j < s.length && /[0-9.]/.test(s[j])) j++;
        tokens.push({ t: 'num', v: parseFloat(s.slice(i, j)) });
        i = j;
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let j = i;
        while (j < s.length && /[a-zA-Z0-9_]/.test(s[j])) j++;
        tokens.push({ t: 'id', v: s.slice(i, j).toLowerCase() });
        i = j;
        continue;
      }
      if ('+-*/^()'.includes(ch)) {
        tokens.push({ t: 'op', v: ch });
        i++;
        continue;
      }
      i++;
    }
    // Insert implicit multiplication (e.g., 2x -> 2*x, 3(x+1) -> 3*(x+1), x(x+1) -> x*(x+1))
    const norm = [];
    const FNS = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'exp', 'ln', 'log', 'sqrt', 'abs', 'floor', 'ceil']);
    for (let k = 0; k < tokens.length; k++) {
      const cur = tokens[k], prev = norm[norm.length - 1];
      if (prev) {
        const prevEndsVal = prev.t === 'num' || (prev.t === 'id' && !FNS.has(prev.v)) || (prev.t === 'op' && prev.v === ')');
        const curStartsVal = cur.t === 'id' || cur.t === 'num' || (cur.t === 'op' && cur.v === '(');
        if (prevEndsVal && curStartsVal) norm.push({ t: 'op', v: '*' });
      }
      norm.push(cur);
    }

    return function evalAt(xVal) {
      let pos = 0;
      const peek = () => norm[pos];
      const eat = () => norm[pos++];
      function parseExpr() {
        let left = parseTerm();
        while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
          const op = eat().v;
          const right = parseTerm();
          left = op === '+' ? left + right : left - right;
        }
        return left;
      }
      function parseTerm() {
        let left = parseUnary();
        while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/')) {
          const op = eat().v;
          const right = parseUnary();
          left = op === '*' ? left * right : left / right;
        }
        return left;
      }
      function parseUnary() {
        if (peek() && peek().t === 'op' && peek().v === '-') { eat(); return -parseUnary(); }
        if (peek() && peek().t === 'op' && peek().v === '+') { eat(); return parseUnary(); }
        return parsePow();
      }
      function parsePow() {
        let base = parsePrimary();
        if (peek() && peek().t === 'op' && peek().v === '^') {
          eat();
          const exp = parseUnary();
          return Math.pow(base, exp);
        }
        return base;
      }
      function parsePrimary() {
        const tk = peek();
        if (!tk) return NaN;
        if (tk.t === 'num') { eat(); return tk.v; }
        if (tk.t === 'op' && tk.v === '(') {
          eat();
          const v = parseExpr();
          if (peek() && peek().t === 'op' && peek().v === ')') eat();
          return v;
        }
        if (tk.t === 'id') {
          eat();
          const nm = tk.v;
          if (nm === 'x' || nm === 't') return xVal;
          if (nm === 'pi') return Math.PI;
          if (nm === 'e') return Math.E;
          if (FNS.has(nm)) {
            let arg = NaN;
            if (peek() && peek().t === 'op' && peek().v === '(') {
              eat();
              arg = parseExpr();
              if (peek() && peek().t === 'op' && peek().v === ')') eat();
            } else {
              arg = parsePrimary();
            }
            if (nm === 'sin') return Math.sin(arg);
            if (nm === 'cos') return Math.cos(arg);
            if (nm === 'tan') return Math.tan(arg);
            if (nm === 'asin') return Math.asin(arg);
            if (nm === 'acos') return Math.acos(arg);
            if (nm === 'atan') return Math.atan(arg);
            if (nm === 'sinh') return Math.sinh(arg);
            if (nm === 'cosh') return Math.cosh(arg);
            if (nm === 'tanh') return Math.tanh(arg);
            if (nm === 'exp') return Math.exp(arg);
            if (nm === 'ln') return Math.log(arg);
            if (nm === 'log') return Math.log10 ? Math.log10(arg) : Math.log(arg) / Math.LN10;
            if (nm === 'sqrt') return Math.sqrt(arg);
            if (nm === 'abs') return Math.abs(arg);
            if (nm === 'floor') return Math.floor(arg);
            if (nm === 'ceil') return Math.ceil(arg);
          }
          return NaN;
        }
        return NaN;
      }
      try {
        const res = parseExpr();
        return Number.isFinite(res) ? res : NaN;
      } catch { return NaN; }
    };
  }

  /* ==================== MATHEMATICAL EQUATION CANVAS RENDERER (\frac, \sqrt, ^, _, \int, \sum) ==================== */
  const TEX_SYMS = {
    '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ', '\\delta': 'δ', '\\Delta': 'Δ',
    '\\epsilon': 'ε', '\\theta': 'θ', '\\lambda': 'λ', '\\mu': 'μ', '\\pi': 'π',
    '\\sigma': 'σ', '\\Sigma': 'Σ', '\\phi': 'φ', '\\omega': 'ω', '\\Omega': 'Ω',
    '\\infty': '∞', '\\pm': '±', '\\mp': '∓', '\\times': '×', '\\cdot': '·', '\\div': '÷',
    '\\le': '≤', '\\leq': '≤', '\\ge': '≥', '\\geq': '≥', '\\neq': '≠', '\\ne': '≠',
    '\\approx': '≈', '\\equiv': '≡', '\\sim': '∼',
    '\\to': '→', '\\rightarrow': '→', '\\leftarrow': '←', '\\Rightarrow': '⇒', '\\Leftrightarrow': '⇔',
    '\\in': '∈', '\\notin': '∉', '\\subset': '⊂', '\\subseteq': '⊆', '\\cup': '∪', '\\cap': '∩',
    '\\forall': '∀', '\\exists': '∃', '\\emptyset': '∅', '\\partial': '∂', '\\nabla': '∇',
    '\\int': '∫', '\\sum': '∑', '\\prod': '∏', '\\lim': 'lim',
    '\\sin': 'sin', '\\cos': 'cos', '\\tan': 'tan', '\\ln': 'ln', '\\log': 'log', '\\exp': 'exp',
    '\\quad': '  ', '\\qquad': '    ', '\\,': ' ', '\\;': ' ', '\\left': '', '\\right': '',
    '\\mathbb{R}': 'ℝ', '\\mathbb{N}': 'ℕ', '\\mathbb{Z}': 'ℤ', '\\mathbb{Q}': 'ℚ', '\\mathbb{C}': 'ℂ',
  };
  const TEX_SYMS_SORTED = Object.entries(TEX_SYMS).sort((a, b) => b[0].length - a[0].length);

  function replaceTexSyms(str) {
    let out = String(str || '');
    for (const [k, v] of TEX_SYMS_SORTED) {
      if (out.includes(k)) out = out.split(k).join(v);
    }
    return out;
  }

  function readBraced(s, idx) {
    while (idx < s.length && s[idx] === ' ') idx++;
    if (s[idx] === '{') {
      let depth = 0, start = idx + 1;
      for (let i = idx; i < s.length; i++) {
        if (s[i] === '{') depth++;
        else if (s[i] === '}') {
          depth--;
          if (depth === 0) return [s.slice(start, i), i + 1];
        }
      }
      return [s.slice(start), s.length];
    }
    if (s[idx] === '\\') {
      let j = idx + 1;
      while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
      return [s.slice(idx, j), j];
    }
    return [s[idx] || '', idx + 1];
  }

  function parseMathNodes(raw) {
    const s = String(raw || '').trim();
    const nodes = [];
    let i = 0, buf = '';
    const flushBuf = () => {
      if (buf) { nodes.push({ k: 'txt', v: replaceTexSyms(buf) }); buf = ''; }
    };
    while (i < s.length) {
      if (s.startsWith('\\frac', i)) {
        flushBuf();
        const [num, i1] = readBraced(s, i + 5);
        const [den, i2] = readBraced(s, i1);
        nodes.push({ k: 'frac', num: parseMathNodes(num), den: parseMathNodes(den) });
        i = i2;
        continue;
      }
      if (s.startsWith('\\sqrt', i)) {
        flushBuf();
        let j = i + 5, deg = '';
        if (s[j] === '[') {
          const endB = s.indexOf(']', j);
          if (endB > j) { deg = s.slice(j + 1, endB); j = endB + 1; }
        }
        const [body, i2] = readBraced(s, j);
        nodes.push({ k: 'sqrt', deg: replaceTexSyms(deg), body: parseMathNodes(body) });
        i = i2;
        continue;
      }
      if (s.startsWith('\\mathbb{', i)) {
        flushBuf();
        const [ch, i2] = readBraced(s, i + 7);
        const bb = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ' }[ch.trim()] || ch;
        nodes.push({ k: 'txt', v: bb });
        i = i2;
        continue;
      }
      if (s[i] === '^' || s[i] === '_') {
        flushBuf();
        const isSup = s[i] === '^';
        const [arg, i2] = readBraced(s, i + 1);
        const prev = nodes[nodes.length - 1];
        if (prev && prev.k === 'script') {
          if (isSup) prev.sup = parseMathNodes(arg);
          else prev.sub = parseMathNodes(arg);
        } else if (prev) {
          nodes[nodes.length - 1] = { k: 'script', base: prev, sup: isSup ? parseMathNodes(arg) : null, sub: !isSup ? parseMathNodes(arg) : null };
        } else {
          nodes.push({ k: 'script', base: { k: 'txt', v: '' }, sup: isSup ? parseMathNodes(arg) : null, sub: !isSup ? parseMathNodes(arg) : null });
        }
        i = i2;
        continue;
      }
      if (s[i] === '\\') {
        let j = i + 1;
        while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
        const cmd = s.slice(i, j);
        if (TEX_SYMS[cmd]) {
          if (['\\int', '\\sum', '\\prod'].includes(cmd)) {
            flushBuf();
            nodes.push({ k: 'bigop', v: TEX_SYMS[cmd] });
          } else {
            buf += TEX_SYMS[cmd];
          }
          i = j;
          continue;
        }
        buf += s[i++];
        continue;
      }
      if (s[i] === '{' || s[i] === '}') { i++; continue; }
      buf += s[i++];
    }
    flushBuf();
    return nodes;
  }

  function measureMathList(ctx, nodes, fs) {
    let w = 0, asc = fs * 0.85, desc = fs * 0.3;
    for (const nd of nodes) {
      const m = measureMathNode(ctx, nd, fs);
      w += m.w;
      if (m.asc > asc) asc = m.asc;
      if (m.desc > desc) desc = m.desc;
    }
    return { w, asc, desc, h: asc + desc };
  }
  function measureMathNode(ctx, nd, fs) {
    if (nd.k === 'txt') {
      ctx.font = `italic 600 ${fs}px "Cambria Math", "Times New Roman", "Plus Jakarta Sans", serif`;
      return { w: ctx.measureText(nd.v).width, asc: fs * 0.82, desc: fs * 0.28 };
    }
    if (nd.k === 'bigop') {
      const bfs = Math.round(fs * 1.45);
      ctx.font = `600 ${bfs}px "Cambria Math", "Times New Roman", serif`;
      return { w: ctx.measureText(nd.v).width + 4, asc: bfs * 0.72, desc: bfs * 0.32 };
    }
    if (nd.k === 'frac') {
      const subFs = Math.max(11, Math.round(fs * 0.8));
      const mn = measureMathList(ctx, nd.num, subFs);
      const md = measureMathList(ctx, nd.den, subFs);
      const w = Math.max(mn.w, md.w) + 14;
      const asc = mn.h + 7 + fs * 0.25;
      const desc = md.h + 5 - fs * 0.15;
      return { w, asc: Math.max(fs * 0.9, asc), desc: Math.max(fs * 0.4, desc), mn, md, subFs };
    }
    if (nd.k === 'sqrt') {
      const mb = measureMathList(ctx, nd.body, fs);
      const radW = Math.round(fs * 0.75) + (nd.deg ? 8 : 0);
      return { w: radW + mb.w + 8, asc: mb.asc + 7, desc: mb.desc + 2, mb, radW };
    }
    if (nd.k === 'script') {
      const mb = measureMathNode(ctx, nd.base, fs);
      const sfs = Math.max(10, Math.round(fs * 0.68));
      const mSup = nd.sup ? measureMathList(ctx, nd.sup, sfs) : null;
      const mSub = nd.sub ? measureMathList(ctx, nd.sub, sfs) : null;
      const sw = Math.max(mSup ? mSup.w : 0, mSub ? mSub.w : 0) + 2;
      const asc = Math.max(mb.asc, mSup ? (fs * 0.45 + mSup.asc) : mb.asc);
      const desc = Math.max(mb.desc, mSub ? (fs * 0.22 + mSub.desc) : mb.desc);
      return { w: mb.w + sw, asc, desc, mb, mSup, mSub, sfs };
    }
    return { w: 0, asc: fs * 0.8, desc: fs * 0.25 };
  }
  function drawMathList(ctx, nodes, x, baselineY, fs, color) {
    let cx = x;
    for (const nd of nodes) {
      cx += drawMathNode(ctx, nd, cx, baselineY, fs, color);
    }
    return cx - x;
  }
  function drawMathNode(ctx, nd, x, baselineY, fs, color) {
    const m = measureMathNode(ctx, nd, fs);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    if (nd.k === 'txt') {
      ctx.font = `italic 600 ${fs}px "Cambria Math", "Times New Roman", "Plus Jakarta Sans", serif`;
      ctx.fillText(nd.v, x, baselineY);
      return m.w;
    }
    if (nd.k === 'bigop') {
      const bfs = Math.round(fs * 1.45);
      ctx.font = `600 ${bfs}px "Cambria Math", "Times New Roman", serif`;
      ctx.fillText(nd.v, x + 2, baselineY + Math.round(fs * 0.14));
      return m.w;
    }
    if (nd.k === 'frac') {
      const midY = baselineY - fs * 0.3;
      const nx = x + (m.w - m.mn.w) / 2;
      const dx = x + (m.w - m.md.w) / 2;
      drawMathList(ctx, nd.num, nx, midY - 6 - m.mn.desc, m.subFs, color);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 3, midY);
      ctx.lineTo(x + m.w - 3, midY);
      ctx.stroke();
      drawMathList(ctx, nd.den, dx, midY + 5 + m.md.asc, m.subFs, color);
      return m.w;
    }
    if (nd.k === 'sqrt') {
      const topY = baselineY - m.mb.asc - 4;
      const botY = baselineY + m.mb.desc;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(x + 2, baselineY - fs * 0.3);
      ctx.lineTo(x + m.radW * 0.38, botY - 1);
      ctx.lineTo(x + m.radW * 0.88, topY);
      ctx.lineTo(x + m.w - 2, topY);
      ctx.stroke();
      if (nd.deg) {
        ctx.font = `700 ${Math.max(9, Math.round(fs * 0.55))}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(nd.deg, x + 1, baselineY - fs * 0.45);
      }
      drawMathList(ctx, nd.body, x + m.radW + 2, baselineY, fs, color);
      return m.w;
    }
    if (nd.k === 'script') {
      drawMathNode(ctx, nd.base, x, baselineY, fs, color);
      if (nd.sup) drawMathList(ctx, nd.sup, x + m.mb.w + 1, baselineY - fs * 0.44, m.sfs, color);
      if (nd.sub) drawMathList(ctx, nd.sub, x + m.mb.w + 1, baselineY + fs * 0.28, m.sfs, color);
      return m.w;
    }
    return 0;
  }

  /* ==================== RICH DOCUMENT PARSER (HEADINGS, COLORS, EQUATIONS, TABLES, CURVES, LISTS, CALLOUTS) ==================== */
  function parseInlineRuns(text, defaultColor, defaultBold = false, defaultItalic = false) {
    // Splits inline text into styled spans: bold, italic, color (recursive!), inline math ($...$)
    const runs = [];
    const rx = /(\[color:(#[0-9a-fA-F]{3,6})\]([\s\S]*?)\[\/color\]|\[(red|rouge|blue|bleu|green|vert|gold|or|orange|purple|violet|teal)\]([\s\S]*?)\[\/\4\]|\*\*([^*]+)\*\*|\*([^*]+)\*|\$([^$\n]+)\$)/gi;
    let last = 0, m;
    while ((m = rx.exec(text)) !== null) {
      if (m.index > last) runs.push({ text: text.slice(last, m.index), color: defaultColor, bold: defaultBold, italic: defaultItalic });
      if (m[2]) {
        runs.push(...parseInlineRuns(m[3], m[2], defaultBold, defaultItalic));
      } else if (m[4]) {
        const col = INLINE_COLORS[m[4].toLowerCase()] || defaultColor;
        runs.push(...parseInlineRuns(m[5], col, true, defaultItalic));
      } else if (m[6]) {
        runs.push(...parseInlineRuns(m[6], defaultColor, true, defaultItalic));
      } else if (m[7]) {
        runs.push(...parseInlineRuns(m[7], defaultColor, defaultBold, true));
      } else if (m[8]) {
        runs.push({ text: replaceTexSyms(m[8]), color: '#1e3a8a', bold: false, italic: true, math: true, rawMath: m[8] });
      }
      last = rx.lastIndex;
    }
    if (last < text.length) runs.push({ text: text.slice(last), color: defaultColor, bold: defaultBold, italic: defaultItalic });
    return runs.length ? runs : [{ text: '', color: defaultColor, bold: defaultBold, italic: defaultItalic }];
  }

  function parseCurveSpec(rawSpec) {
    // Supports: [courbe: f(x)=x^2-2*x; g(x)=x+1; xmin=-4; xmax=6; ymin=-4; ymax=8; titre=Étude de f]
    // Or points: [courbe: (0,1),(1,3),(2,2.5),(3,5); titre=Évolution]
    const parts = String(rawSpec || '').split(';').map(x => x.trim()).filter(Boolean);
    const cfg = { fns: [], pts: [], xmin: -5, xmax: 5, ymin: null, ymax: null, title: 'Représentation Graphique' };
    const palette = ['#2563eb', '#dc2626', '#059669', '#7c3aed', '#d97706'];
    for (const p of parts) {
      const mOpt = p.match(/^(xmin|xmax|ymin|ymax|titre|title)\s*=\s*(.+)$/i);
      if (mOpt) {
        const k = mOpt[1].toLowerCase();
        const v = mOpt[2].trim();
        if (k === 'titre' || k === 'title') cfg.title = v;
        else { const n = parseFloat(v.replace(',', '.')); if (Number.isFinite(n)) cfg[k] = n; }
        continue;
      }
      // Point pairs: (x,y),(x2,y2)
      const ptMatches = [...p.matchAll(/\(\s*([-+]?\d+(?:[.,]\d+)?)\s*[,;]\s*([-+]?\d+(?:[.,]\d+)?)\s*\)/g)];
      if (ptMatches.length >= 2) {
        cfg.pts = ptMatches.map(pm => [parseFloat(pm[1].replace(',', '.')), parseFloat(pm[2].replace(',', '.'))]);
        continue;
      }
      // Function expression(s), optionally comma-separated
      const subExprs = p.split(/\s*,\s*(?=[a-zA-Z]\s*\(x\)\s*=|y\s*=)/);
      for (const se of subExprs) {
        const eqIdx = se.indexOf('=');
        const label = eqIdx > 0 ? se.trim() : `f(x) = ${se.trim()}`;
        const rhs = eqIdx > 0 ? se.slice(eqIdx + 1).trim() : se.trim();
        if (rhs) cfg.fns.push({ label, fn: compileMathFn(rhs), color: palette[cfg.fns.length % palette.length] });
      }
    }
    if (!cfg.fns.length && !cfg.pts.length) {
      cfg.fns.push({ label: 'f(x) = x²', fn: compileMathFn('x^2'), color: '#2563eb' });
    }
    if (cfg.xmin >= cfg.xmax) { cfg.xmin = -5; cfg.xmax = 5; }
    return cfg;
  }

  function parseDocumentBlocks(text) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    const blocks = [];
    let i = 0;
    while (i < lines.length) {
      const raw = lines[i];
      const tr = raw.trim();
      if (!tr) { blocks.push({ kind: 'gap' }); i++; continue; }

      // Curve block: [courbe: ...]
      const mCurve = tr.match(/^\[(?:courbe|graph|graphique)\s*:\s*([\s\S]+?)\]$/i);
      if (mCurve) {
        blocks.push({ kind: 'curve', spec: parseCurveSpec(mCurve[1]) });
        i++;
        continue;
      }

      // Block math equation: $$ ... $$ (single-line or multi-line)
      if (tr.startsWith('$$')) {
        let eq = tr.slice(2);
        if (eq.endsWith('$$') && eq.length >= 2) {
          eq = eq.slice(0, -2).trim();
          i++;
        } else {
          const acc = [eq];
          i++;
          while (i < lines.length) {
            const ln = lines[i];
            if (ln.trim().endsWith('$$')) {
              acc.push(ln.trim().slice(0, -2));
              i++;
              break;
            }
            acc.push(ln);
            i++;
          }
          eq = acc.join(' ').trim();
        }
        if (eq) blocks.push({ kind: 'eq', expr: eq });
        continue;
      }

      // Table block: consecutive lines starting with '|'
      if (tr.startsWith('|') && tr.includes('|', 1)) {
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          const rowStr = lines[i].trim().replace(/^\||\|$/g, '');
          const cells = rowStr.split('|').map(c => c.trim());
          // Skip markdown separator row |---|---|
          if (!cells.every(c => /^:?-{2,}:?$/.test(c))) rows.push(cells);
          i++;
        }
        if (rows.length) blocks.push({ kind: 'table', rows });
        continue;
      }

      // Callout box: consecutive lines starting with '>'
      if (tr.startsWith('>')) {
        const clines = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          clines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        blocks.push({ kind: 'callout', text: clines.join('\n') });
        continue;
      }

      // Headings
      if (tr.startsWith('### ')) { blocks.push({ kind: 'h3', text: tr.slice(4).trim() }); i++; continue; }
      if (tr.startsWith('## ')) { blocks.push({ kind: 'h2', text: tr.slice(3).trim() }); i++; continue; }
      if (tr.startsWith('# ')) { blocks.push({ kind: 'h1', text: tr.slice(2).trim() }); i++; continue; }

      // Ordered list item (1. / 2) / I. / a))
      const mOrd = tr.match(/^((?:\d+|[IVXLCDM]+|[a-z])[\.\)])\s+(.+)$/);
      if (mOrd) { blocks.push({ kind: 'ol', num: mOrd[1], text: mOrd[2] }); i++; continue; }

      // Unordered bullet
      const mUl = tr.match(/^[-•*]\s+(.+)$/);
      if (mUl) { blocks.push({ kind: 'ul', text: mUl[1] }); i++; continue; }

      // Normal paragraph line
      blocks.push({ kind: 'p', text: tr });
      i++;
    }
    return blocks;
  }

  function wrapStyledRuns(ctx, runs, maxW, fontSize) {
    // Word-wrap inline styled runs into visual lines of tokens
    const lines = [];
    let curLine = [], curW = 0;
    const setFont = r => {
      const style = r.italic ? 'italic ' : '';
      const weight = r.bold ? '800 ' : '500 ';
      ctx.font = `${style}${weight}${fontSize}px ${r.math ? '"Cambria Math","Times New Roman",serif' : '"Plus Jakarta Sans","Cairo",sans-serif'}`;
    };
    for (const r of runs) {
      setFont(r);
      const chunks = String(r.text || '').split(/(\s+)/);
      for (const ch of chunks) {
        if (!ch) continue;
        const cw = ctx.measureText(ch).width;
        if (curW + cw > maxW && curLine.length && ch.trim()) {
          lines.push(curLine);
          curLine = [];
          curW = 0;
        }
        if (!curLine.length && !ch.trim()) continue;
        curLine.push({ ...r, text: ch, w: cw });
        curW += cw;
      }
    }
    if (curLine.length) lines.push(curLine);
    return lines;
  }

  function drawStyledLines(ctx, lines, x, startY, lineH, fontSize, maxW = 0) {
    let y = startY;
    for (const ln of lines) {
      const joined = ln.map(tk => tk.text || '').join('');
      const hasArabic = /[\u0600-\u06FF]/.test(joined);
      if (hasArabic) {
        const first = ln.find(tk => (tk.text || '').trim()) || ln[0] || {};
        const style = first.italic ? 'italic ' : '';
        const weight = first.bold ? '800 ' : '500 ';
        const lineW = maxW || ln.reduce((s, tk) => s + (tk.w || 0), 0);
        ctx.save();
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.font = `${style}${weight}${fontSize}px "Cairo","Plus Jakarta Sans",sans-serif`;
        ctx.fillStyle = first.color || '#0f172a';
        ctx.fillText(joined.trim(), x + lineW, y);
        ctx.restore();
      } else {
        let cx = x;
        for (const tk of ln) {
          const style = tk.italic ? 'italic ' : '';
          const weight = tk.bold ? '800 ' : '500 ';
          ctx.font = `${style}${weight}${fontSize}px ${tk.math ? '"Cambria Math","Times New Roman",serif' : '"Plus Jakarta Sans","Cairo",sans-serif'}`;
          ctx.fillStyle = tk.color || '#0f172a';
          ctx.fillText(tk.text, cx, y);
          cx += tk.w;
        }
      }
      y += lineH;
    }
    return y;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawCurveBox(ctx, spec, x, y, w, h, th) {
    // Card background
    drawRoundedRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = th.border;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Title
    ctx.fillStyle = th.primary;
    ctx.font = '800 13.5px "Plus Jakarta Sans","Cairo",sans-serif';
    ctx.fillText('📈 ' + (spec.title || 'Courbe'), x + 14, y + 22);

    const plotX = x + 46, plotY = y + 36, plotW = w - 66, plotH = h - 72;
    let xmin = spec.xmin, xmax = spec.xmax;
    if (spec.pts.length) {
      const xs = spec.pts.map(p => p[0]);
      xmin = Math.min(...xs) - 0.5;
      xmax = Math.max(...xs) + 0.5;
      if (xmax <= xmin) { xmin -= 1; xmax += 1; }
    }
    // Sample functions to auto-compute ymin/ymax when not given
    const samples = 240;
    const series = spec.fns.map(f => {
      const arr = [];
      for (let s = 0; s <= samples; s++) {
        const xv = xmin + (xmax - xmin) * (s / samples);
        const yv = f.fn(xv);
        arr.push([xv, Number.isFinite(yv) && Math.abs(yv) < 1e5 ? yv : NaN]);
      }
      return { ...f, arr };
    });
    let ymin = spec.ymin, ymax = spec.ymax;
    if (ymin === null || ymax === null) {
      const allY = [];
      series.forEach(sr => sr.arr.forEach(pt => { if (Number.isFinite(pt[1])) allY.push(pt[1]); }));
      spec.pts.forEach(pt => { if (Number.isFinite(pt[1])) allY.push(pt[1]); });
      if (allY.length) {
        allY.sort((a, b) => a - b);
        const lo = allY[Math.floor(allY.length * 0.03)];
        const hi = allY[Math.min(allY.length - 1, Math.ceil(allY.length * 0.97))];
        const pad = Math.max(1, (hi - lo) * 0.14);
        if (ymin === null) ymin = Math.floor(lo - pad);
        if (ymax === null) ymax = Math.ceil(hi + pad);
      } else { ymin = -5; ymax = 5; }
    }
    if (ymax <= ymin) { ymin -= 2; ymax += 2; }

    const toPxX = vx => plotX + ((vx - xmin) / (xmax - xmin)) * plotW;
    const toPxY = vy => plotY + plotH - ((vy - ymin) / (ymax - ymin)) * plotH;

    // Plot box white bg
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(plotX, plotY, plotW, plotH);

    // Grid lines
    const niceStep = span => {
      const raw = span / 6;
      const pow = Math.pow(10, Math.floor(Math.log10(Math.max(1e-6, raw))));
      const n = raw / pow;
      return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
    };
    const sx = niceStep(xmax - xmin), sy = niceStep(ymax - ymin);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '600 10.5px "Plus Jakarta Sans",sans-serif';
    ctx.fillStyle = '#64748b';
    for (let gx = Math.ceil(xmin / sx) * sx; gx <= xmax + 1e-9; gx += sx) {
      const px = toPxX(gx);
      ctx.beginPath(); ctx.moveTo(px, plotY); ctx.lineTo(px, plotY + plotH); ctx.stroke();
      const lbl = Math.abs(gx) < 1e-9 ? '0' : Number(gx.toFixed(2)).toString();
      ctx.fillText(lbl, px - 6, plotY + plotH + 14);
    }
    for (let gy = Math.ceil(ymin / sy) * sy; gy <= ymax + 1e-9; gy += sy) {
      const py = toPxY(gy);
      ctx.beginPath(); ctx.moveTo(plotX, py); ctx.lineTo(plotX + plotW, py); ctx.stroke();
      const lbl = Math.abs(gy) < 1e-9 ? '0' : Number(gy.toFixed(2)).toString();
      ctx.fillText(lbl, x + 8, py + 4);
    }

    // X & Y Axes with arrowheads
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    if (ymin <= 0 && ymax >= 0) {
      const y0 = toPxY(0);
      ctx.beginPath(); ctx.moveTo(plotX, y0); ctx.lineTo(plotX + plotW, y0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(plotX + plotW - 6, y0 - 4); ctx.lineTo(plotX + plotW, y0); ctx.lineTo(plotX + plotW - 6, y0 + 4); ctx.stroke();
    }
    if (xmin <= 0 && xmax >= 0) {
      const x0 = toPxX(0);
      ctx.beginPath(); ctx.moveTo(x0, plotY + plotH); ctx.lineTo(x0, plotY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 - 4, plotY + 6); ctx.lineTo(x0, plotY); ctx.lineTo(x0 + 4, plotY + 6); ctx.stroke();
    }

    // Clip to plot box and stroke curves
    ctx.save();
    ctx.beginPath();
    ctx.rect(plotX, plotY, plotW, plotH);
    ctx.clip();
    for (const sr of series) {
      ctx.strokeStyle = sr.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      let started = false, prevY = NaN;
      for (const [xv, yv] of sr.arr) {
        if (!Number.isFinite(yv)) { started = false; continue; }
        const px = toPxX(xv), py = toPxY(yv);
        if (started && Math.abs(py - prevY) > plotH * 0.85) started = false;
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
        prevY = py;
      }
      ctx.stroke();
    }
    if (spec.pts.length) {
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      spec.pts.forEach(([xv, yv], idx) => {
        const px = toPxX(xv), py = toPxY(yv);
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      spec.pts.forEach(([xv, yv]) => {
        const px = toPxX(xv), py = toPxY(yv);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
      });
    }
    ctx.restore();

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(plotX, plotY, plotW, plotH);

    // Legend row at bottom of curve box
    let lx = plotX;
    const ly = y + h - 10;
    ctx.font = '700 11.5px "Plus Jakarta Sans",sans-serif';
    for (const sr of series) {
      ctx.fillStyle = sr.color;
      ctx.fillRect(lx, ly - 8, 14, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(sr.label, lx + 18, ly - 2);
      lx += 28 + ctx.measureText(sr.label).width;
    }
  }

  /* ==================== BRANDED PROTECTED CANVAS ENGINE (CENTRE L'EXCELLENCE TEMPLATE) ==================== */
  function paintProtectedCanvas(canvas, opts) {
    if (!canvas) return;
    const {
      headerTag, title, bodyText, imageUrl, pageLabel, docCode, authorName,
      theme = 'navy', spacing = 'normal', isDocPage = false, watermark = '',
      onPainted = null,
    } = opts || {};
    const th = themeMeta(theme);
    const spMul = spacing === 'wide' ? 1.32 : (spacing === 'compact' ? 0.85 : 1.0);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(660, Math.min(920, (canvas.parentElement?.clientWidth || 840) - 8));
    const padX = 36, innerW = W - padX * 2;
    const ctx = canvas.getContext('2d');
    const blocks = parseDocumentBlocks(bodyText || '');
    const baseFs = 15.5;
    const baseLH = Math.round(24 * spMul);

    // Pre-measure every block accurately so canvas height fits perfectly
    function layoutBlocks() {
      const items = [];
      let y = 132; // Below framed top Centre l'Excellence header banner
      for (const blk of blocks) {
        if (blk.kind === 'gap') { y += Math.round(10 * spMul); continue; }
        if (blk.kind === 'h1') {
          y += Math.round(8 * spMul);
          const lines = wrapStyledRuns(ctx, [{ text: blk.text, bold: true, color: '#ffffff' }], innerW - 28, 17);
          const h = lines.length * 24 + 18;
          items.push({ ...blk, y, h, lines });
          y += h + Math.round(12 * spMul);
        } else if (blk.kind === 'h2') {
          y += Math.round(6 * spMul);
          const lines = wrapStyledRuns(ctx, [{ text: blk.text, bold: true, color: th.accent }], innerW, 16.5);
          const h = lines.length * 23 + 8;
          items.push({ ...blk, y, h, lines });
          y += h + Math.round(8 * spMul);
        } else if (blk.kind === 'h3') {
          const lines = wrapStyledRuns(ctx, [{ text: blk.text, bold: true, color: th.primary }], innerW, 15.5);
          const h = lines.length * 22 + 4;
          items.push({ ...blk, y, h, lines });
          y += h + Math.round(6 * spMul);
        } else if (blk.kind === 'callout') {
          const runs = parseInlineRuns(blk.text, '#0f172a');
          const lines = wrapStyledRuns(ctx, runs, innerW - 34, 15);
          const h = lines.length * baseLH + 22;
          items.push({ ...blk, y, h, lines });
          y += h + Math.round(12 * spMul);
        } else if (blk.kind === 'eq') {
          const nodes = parseMathNodes(blk.expr);
          const fs = 19;
          const m = measureMathList(ctx, nodes, fs);
          const h = Math.max(52, Math.round(m.h + 28));
          items.push({ ...blk, y, h, nodes, m, fs });
          y += h + Math.round(14 * spMul);
        } else if (blk.kind === 'table') {
          const colCount = Math.max(...blk.rows.map(r => r.length), 1);
          const colW = innerW / colCount;
          const rowLayouts = blk.rows.map((row, ri) => {
            const cellLines = [];
            let maxLines = 1;
            for (let ci = 0; ci < colCount; ci++) {
              const cellTxt = row[ci] || '';
              const cRuns = parseInlineRuns(cellTxt, ri === 0 ? '#ffffff' : '#0f172a');
              if (ri === 0) cRuns.forEach(r => { r.bold = true; r.color = '#ffffff'; });
              const ls = wrapStyledRuns(ctx, cRuns, Math.max(40, colW - 16), 13.5);
              if (ls.length > maxLines) maxLines = ls.length;
              cellLines.push(ls);
            }
            return { cellLines, rowH: maxLines * 20 + 16 };
          });
          const h = rowLayouts.reduce((s, r) => s + r.rowH, 0);
          items.push({ ...blk, y, h, colCount, colW, rowLayouts });
          y += h + Math.round(14 * spMul);
        } else if (blk.kind === 'curve') {
          const h = 268;
          items.push({ ...blk, y, h });
          y += h + Math.round(14 * spMul);
        } else if (blk.kind === 'ol' || blk.kind === 'ul') {
          const runs = parseInlineRuns(blk.text, '#0f172a');
          const lines = wrapStyledRuns(ctx, runs, innerW - 34, baseFs);
          const h = lines.length * baseLH;
          items.push({ ...blk, y, h, lines });
          y += h + Math.round(5 * spMul);
        } else {
          const runs = parseInlineRuns(blk.text, '#0f172a');
          const lines = wrapStyledRuns(ctx, runs, innerW, baseFs);
          const h = lines.length * baseLH;
          items.push({ ...blk, y, h, lines });
          y += h + Math.round(5 * spMul);
        }
      }
      return { items, endY: y };
    }

    const finalize = loadedImg => {
      const { items, endY } = layoutBlocks();
      let imgDrawW = 0, imgDrawH = 0;
      if (loadedImg && loadedImg.width > 0) {
        const maxImgH = isDocPage ? 1080 : 500;
        const scale = Math.min(innerW / loadedImg.width, maxImgH / loadedImg.height, 1.35);
        imgDrawW = Math.round(loadedImg.width * scale);
        imgDrawH = Math.round(loadedImg.height * scale);
      }
      const footerZone = 84; // Room for official bottom-right stamp box + security strip
      const H = Math.max(480, endY + (imgDrawH ? imgDrawH + 26 : 0) + footerZone);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      canvas._ceMeta = { W, H, dpr, opts };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Official paper sheet + double framed border
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.strokeStyle = th.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(15, 15, W - 30, H - 30);

      // 2. TOP HEADER BANNER BOX (Official Centre l'Excellence framed header matching sketch!)
      const hx = 24, hy = 22, hw = W - 48, hh = 88;
      drawRoundedRect(ctx, hx, hy, hw, hh, 12);
      const grad = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      grad.addColorStop(0, th.primary);
      grad.addColorStop(1, th.accent);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Official logo inside top-left of header banner
      let txStart = hx + 18;
      if (_brandLogo && _brandLogo.complete && _brandLogo.naturalWidth > 0) {
        ctx.save();
        drawRoundedRect(ctx, hx + 14, hy + 14, 60, 60, 10);
        ctx.clip();
        ctx.fillStyle = '#fff';
        ctx.fillRect(hx + 14, hy + 14, 60, 60);
        ctx.drawImage(_brandLogo, hx + 14, hy + 14, 60, 60);
        ctx.restore();
        txStart = hx + 86;
      }

      // Eyebrow + Title + Author inside top banner
      ctx.fillStyle = th.tag;
      ctx.font = '800 11px "Plus Jakarta Sans","Cairo",sans-serif';
      ctx.fillText(`CENTRE L'EXCELLENCE  ·  ${String(headerTag || 'DOCUMENT PROTÉGÉ').slice(0, 56)}`, txStart, hy + 27);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 19px "Plus Jakarta Sans","Cairo",sans-serif';
      ctx.fillText(String(title || '').slice(0, 54), txStart, hy + 53);

      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '600 11.5px "Plus Jakarta Sans","Cairo",sans-serif';
      ctx.fillText(`${authorName ? '👨‍🏫 ' + authorName + '  ·  ' : ''}${docCode ? 'Réf. ' + docCode : 'Document Officiel'}`, txStart, hy + 74);

      // Page number badge at top-right of banner
      if (pageLabel) {
        ctx.font = '800 12px "Plus Jakarta Sans",sans-serif';
        const plW = ctx.measureText(pageLabel).width + 22;
        drawRoundedRect(ctx, hx + hw - plW - 14, hy + 14, plW, 28, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(pageLabel, hx + hw - plW - 3, hy + 32);
      }

      // 3. Paint all structured document blocks
      for (const it of items) {
        if (it.kind === 'h1') {
          drawRoundedRect(ctx, padX, it.y, innerW, it.h, 9);
          ctx.fillStyle = th.primary;
          ctx.fill();
          ctx.fillStyle = th.tag;
          ctx.fillRect(padX, it.y + 4, 5, it.h - 8);
          drawStyledLines(ctx, it.lines, padX + 16, it.y + 24, 24, 17);
        } else if (it.kind === 'h2') {
          drawStyledLines(ctx, it.lines, padX, it.y + 20, 23, 16.5);
          ctx.strokeStyle = th.border;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(padX, it.y + it.h); ctx.lineTo(padX + innerW, it.y + it.h); ctx.stroke();
        } else if (it.kind === 'h3') {
          drawStyledLines(ctx, it.lines, padX, it.y + 18, 22, 15.5);
        } else if (it.kind === 'callout') {
          drawRoundedRect(ctx, padX, it.y, innerW, it.h, 10);
          ctx.fillStyle = th.soft;
          ctx.fill();
          ctx.strokeStyle = th.border;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = th.accent;
          ctx.fillRect(padX, it.y + 3, 5, it.h - 6);
          drawStyledLines(ctx, it.lines, padX + 18, it.y + 26, baseLH, 15);
        } else if (it.kind === 'eq') {
          drawRoundedRect(ctx, padX, it.y, innerW, it.h, 11);
          ctx.fillStyle = th.soft;
          ctx.fill();
          ctx.strokeStyle = th.border;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          let eqFs = it.fs;
          let eqM = it.m;
          if (eqM.w > innerW - 36 && eqM.w > 0) {
            eqFs = Math.max(10.5, eqFs * ((innerW - 36) / eqM.w));
            eqM = measureMathList(ctx, it.nodes, eqFs);
          }
          const eqX = padX + Math.max(18, (innerW - eqM.w) / 2);
          const baseY = it.y + Math.round((it.h - eqM.h) / 2 + eqM.asc);
          drawMathList(ctx, it.nodes, eqX, baseY, eqFs, th.primary);
        } else if (it.kind === 'table') {
          let ry = it.y;
          it.rowLayouts.forEach((rl, ri) => {
            ctx.fillStyle = ri === 0 ? th.primary : (ri % 2 === 1 ? '#ffffff' : th.soft);
            ctx.fillRect(padX, ry, innerW, rl.rowH);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1;
            ctx.strokeRect(padX, ry, innerW, rl.rowH);
            for (let ci = 0; ci < it.colCount; ci++) {
              const cx = padX + ci * it.colW;
              if (ci > 0) {
                ctx.beginPath(); ctx.moveTo(cx, ry); ctx.lineTo(cx, ry + rl.rowH); ctx.stroke();
              }
              drawStyledLines(ctx, rl.cellLines[ci], cx + 8, ry + 20, 20, 13.5);
            }
            ry += rl.rowH;
          });
        } else if (it.kind === 'curve') {
          drawCurveBox(ctx, it.spec, padX, it.y, innerW, it.h, th);
        } else if (it.kind === 'ol') {
          ctx.fillStyle = th.accent;
          ctx.font = '800 14.5px "Plus Jakarta Sans",sans-serif';
          ctx.fillText(it.num, padX + 2, it.y + 18);
          drawStyledLines(ctx, it.lines, padX + 32, it.y + 18, baseLH, baseFs);
        } else if (it.kind === 'ul') {
          ctx.fillStyle = th.accent;
          ctx.beginPath();
          ctx.arc(padX + 10, it.y + 13, 3.6, 0, Math.PI * 2);
          ctx.fill();
          drawStyledLines(ctx, it.lines, padX + 24, it.y + 18, baseLH, baseFs);
        } else {
          drawStyledLines(ctx, it.lines, padX, it.y + 18, baseLH, baseFs);
        }
      }

      // 4. Optional diagram / photo / converted PDF page framed cleanly inside document
      if (loadedImg && imgDrawW > 0) {
        const ix = Math.round((W - imgDrawW) / 2);
        const iy = endY + 8;
        ctx.drawImage(loadedImg, ix, iy, imgDrawW, imgDrawH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(ix, iy, imgDrawW, imgDrawH);
      }

      // 5. BOTTOM-RIGHT OFFICIAL STAMP BOX (Matches Chamss's bottom-right box sketch!)
      const bxW = 226, bxH = 52;
      const bxX = W - 26 - bxW, bxY = H - 22 - bxH;
      drawRoundedRect(ctx, bxX, bxY, bxW, bxH, 10);
      ctx.fillStyle = th.soft;
      ctx.fill();
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      let sTx = bxX + 12;
      if (_brandLogo && _brandLogo.complete && _brandLogo.naturalWidth > 0) {
        ctx.save();
        drawRoundedRect(ctx, bxX + 8, bxY + 8, 36, 36, 7);
        ctx.clip();
        ctx.drawImage(_brandLogo, bxX + 8, bxY + 8, 36, 36);
        ctx.restore();
        sTx = bxX + 52;
      }
      ctx.fillStyle = th.primary;
      ctx.font = '800 12px "Plus Jakarta Sans","Cairo",sans-serif';
      ctx.fillText("Centre l'Excellence", sTx, bxY + 22);
      ctx.fillStyle = th.accent;
      ctx.font = '700 10.5px "Plus Jakarta Sans",sans-serif';
      ctx.fillText(`${pageLabel || 'Page 1'}  ·  ${docCode || 'Officiel'}`, sTx, bxY + 39);

      // Bottom-left copyright & security notice
      ctx.fillStyle = '#64748b';
      ctx.font = '700 10.5px "Plus Jakarta Sans",sans-serif';
      ctx.fillText("🛡️ Document Protégé · © 2027 Centre l'Excellence", 26, H - 42);
      ctx.font = '600 10px "Plus Jakarta Sans",sans-serif';
      ctx.fillText("Capture d'écran, photo, impression et copie strictement interdites.", 26, H - 26);

      // 6. BURNT-IN HIGH-DENSITY FORENSIC WATERMARK (ism · Add · CIN · Num · Date+Secondes) + ANTI-CAMERA MOIRÉ HAIRLINES
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.34);
      // Anti-camera subtle diagonal micro-hairlines (comfortable to human eye, disrupts phone-camera clean capture)
      ctx.strokeStyle = 'rgba(30, 58, 138, 0.045)';
      ctx.lineWidth = 1;
      for (let ml = -W - H; ml <= W + H; ml += 16) {
        ctx.beginPath(); ctx.moveTo(ml, -H); ctx.lineTo(ml, H); ctx.stroke();
      }
      const wmText = `🛡️ ${watermark || "Centre l'Excellence"}`;
      const jitterX = Math.round((Math.random() - 0.5) * 26);
      ctx.font = '800 12.5px "Plus Jakarta Sans", monospace';
      for (let wy = -H; wy <= H; wy += 76) {
        const alt = (Math.abs(Math.round(wy / 76)) % 2 === 1);
        ctx.fillStyle = alt ? 'rgba(185, 28, 28, 0.14)' : 'rgba(15, 23, 42, 0.15)';
        for (let wx = -W; wx <= W; wx += 430) {
          ctx.fillText(wmText, wx + jitterX + (alt ? 180 : 0), wy);
        }
      }
      ctx.restore();

      if (typeof onPainted === 'function') onPainted(W, H);
    };

    if (imageUrl) {
      const im = new Image();
      im.onload = () => finalize(im);
      im.onerror = () => finalize(null);
      im.src = imageUrl;
    } else {
      finalize(null);
    }
  }

  /* ==================== ANTI-SCREENSHOT & ANTI-PHONE-PHOTO SPOTLIGHT SHIELD (MULTI-CANVAS) ==================== */
  const _shields = {};

  function stopSpotlightShield() {
    Object.keys(_shields).forEach(k => {
      try { if (_shields[k]?.raf) cancelAnimationFrame(_shields[k].raf); } catch {}
      delete _shields[k];
    });
  }

  function wipeAllReaderCanvases() {
    ['drm-slide-canvas', 'drm-ex-canvas', 'drm-corr-canvas'].forEach(id => {
      const cv = document.getElementById(id);
      if (!cv) return;
      try {
        const ctx = cv.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, cv.width, cv.height);
      } catch {}
    });
  }

  function mountSpotlightShield(canvasId, shieldId, bandRatio = 0.24) {
    const docCv = document.getElementById(canvasId);
    const shCv = document.getElementById(shieldId);
    if (!docCv || !shCv || !_reader) return;
    if (_shields[shieldId]?.raf) { try { cancelAnimationFrame(_shields[shieldId].raf); } catch {} delete _shields[shieldId]; }
    const isStaff = !!(curUser() && ['admin', 'prof'].includes(curUser().role));
    const shieldEnabled = !isStaff || _reader.spotlightOn !== false;

    const W = docCv._ceMeta?.W || parseInt(docCv.style.width, 10) || 820;
    const H = docCv._ceMeta?.H || parseInt(docCv.style.height, 10) || 520;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    shCv.width = Math.round(W * dpr);
    shCv.height = Math.round(H * dpr);
    shCv.style.width = W + 'px';
    shCv.style.height = H + 'px';
    shCv.style.display = shieldEnabled ? 'block' : 'none';
    if (!shieldEnabled) return;

    const bandH = Math.max(142, Math.min(205, Math.round(H * bandRatio)));
    const st = {
      canvasId, shieldId, W, H, dpr, bandH,
      y: Math.min(H - bandH / 2, Math.max(bandH / 2, Math.round(H * 0.35))),
      targetY: Math.min(H - bandH / 2, Math.max(bandH / 2, Math.round(H * 0.35))),
      pointerActive: true,
      tick: 0,
      raf: null,
    };
    _shields[shieldId] = st;

    const ctx = shCv.getContext('2d');
    const slider = document.getElementById('drm-spot-slider');
    if (slider) {
      slider.min = '0';
      slider.max = '100';
      const pct = Math.round(((st.y - bandH / 2) / Math.max(1, H - bandH)) * 100);
      slider.value = String(Math.max(0, Math.min(100, pct)));
    }

    function drawShieldFrame() {
      if (_shields[shieldId] !== st || !_reader) return;
      st.tick++;
      st.y += (st.targetY - st.y) * 0.24;
      ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
      ctx.clearRect(0, 0, st.W, st.H);

      const wmLive = _reader.watermark || "Centre l'Excellence";
      const half = st.bandH / 2;
      const topEnd = Math.max(0, st.y - half);
      const botStart = Math.min(st.H, st.y + half);

      if (!st.pointerActive) {
        ctx.fillStyle = 'rgba(4, 9, 22, 0.96)';
        ctx.fillRect(0, 0, st.W, st.H);
        ctx.fillStyle = '#93c5fd';
        ctx.font = '800 16px "Plus Jakarta Sans","Cairo",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🛡️ Déplacez la souris / le doigt sur le document pour lire', st.W / 2, st.H / 2 - 10);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 12px monospace';
        ctx.fillText(wmLive, st.W / 2, st.H / 2 + 18);
        ctx.textAlign = 'left';
      } else {
        if (topEnd > 0) {
          const gTop = ctx.createLinearGradient(0, Math.max(0, topEnd - 24), 0, topEnd);
          gTop.addColorStop(0, 'rgba(4, 9, 22, 0.965)');
          gTop.addColorStop(1, 'rgba(4, 9, 22, 0.08)');
          ctx.fillStyle = 'rgba(4, 9, 22, 0.965)';
          ctx.fillRect(0, 0, st.W, Math.max(0, topEnd - 24));
          ctx.fillStyle = gTop;
          ctx.fillRect(0, Math.max(0, topEnd - 24), st.W, 24);
        }
        if (botStart < st.H) {
          const gBot = ctx.createLinearGradient(0, botStart, 0, Math.min(st.H, botStart + 24));
          gBot.addColorStop(0, 'rgba(4, 9, 22, 0.08)');
          gBot.addColorStop(1, 'rgba(4, 9, 22, 0.965)');
          ctx.fillStyle = gBot;
          ctx.fillRect(0, botStart, st.W, 24);
          ctx.fillStyle = 'rgba(4, 9, 22, 0.965)';
          ctx.fillRect(0, Math.min(st.H, botStart + 24), st.W, Math.max(0, st.H - botStart - 24));
        }

        ctx.strokeStyle = 'rgba(59, 130, 246, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, topEnd); ctx.lineTo(st.W, topEnd); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, botStart); ctx.lineTo(st.W, botStart); ctx.stroke();

        const driftX = ((st.tick * 0.45) % 260) - 130;
        ctx.save();
        ctx.font = '800 11px monospace';
        ctx.fillStyle = 'rgba(220, 38, 38, 0.20)';
        ctx.fillText(`🔒 ${wmLive}`, 20 + Math.abs(driftX) * 0.4, st.y - 12);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.20)';
        ctx.fillText(`🛡️ ${wmLive}`, Math.max(20, st.W - 460 - Math.abs(driftX) * 0.4), st.y + 34);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
        for (let wy = 42; wy < st.H; wy += 90) {
          if (wy > topEnd - 10 && wy < botStart + 10) continue;
          ctx.fillText(`🛡️ ${wmLive}`, 28 + ((wy % 180 === 0) ? 60 : 0), wy);
        }
        ctx.restore();
      }
      st.raf = requestAnimationFrame(drawShieldFrame);
    }

    const updateFromClientY = clientY => {
      const rect = shCv.getBoundingClientRect();
      if (!rect.height) return;
      const relY = ((clientY - rect.top) / rect.height) * st.H;
      st.pointerActive = true;
      st.targetY = Math.max(st.bandH / 2, Math.min(st.H - st.bandH / 2, relY));
      if (slider) {
        const pct = Math.round(((st.targetY - st.bandH / 2) / Math.max(1, st.H - st.bandH)) * 100);
        slider.value = String(Math.max(0, Math.min(100, pct)));
      }
    };

    shCv.onmousemove = ev => updateFromClientY(ev.clientY);
    shCv.onmouseenter = ev => updateFromClientY(ev.clientY);
    shCv.onmouseleave = () => {
      if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
        st.pointerActive = false;
      }
    };
    shCv.ontouchstart = ev => {
      if (ev.touches && ev.touches[0]) updateFromClientY(ev.touches[0].clientY);
    };
    shCv.ontouchmove = ev => {
      if (ev.touches && ev.touches[0]) {
        updateFromClientY(ev.touches[0].clientY);
      }
    };
    shCv.ontouchcancel = () => {
      showDrmBlackout("Capture ou geste système détecté sur mobile — Lecture masquée par sécurité.", true);
    };

    st.raf = requestAnimationFrame(drawShieldFrame);
  }

  window.moveSpotlightSlider = function moveSpotlightSlider(val) {
    const pct = Math.max(0, Math.min(100, Number(val) || 0)) / 100;
    Object.values(_shields).forEach(st => {
      st.pointerActive = true;
      const span = Math.max(0, st.H - st.bandH);
      st.targetY = st.bandH / 2 + pct * span;
    });
  };

  window.toggleStaffSpotlight = function toggleStaffSpotlight() {
    if (!_reader) return;
    const me = curUser();
    if (!me || !['admin', 'prof'].includes(me.role)) return; // Locked ON for students!
    _reader.spotlightOn = !_reader.spotlightOn;
    renderReaderActiveView();
  };

  /* ==================== PROTECTED ANTI-CAPTURE READER ==================== */
  let _drmCleanup = null;
  let _wmTimer = null;
  let _devToolsTimer = null;

  function reportCaptureAttempt(cid, reason) {
    if (!cid) return;
    fetch(`/api/courses/${encodeURIComponent(cid)}/security-alert`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    }).catch(() => {});
  }

  function showDrmBlackout(reasonText, permanentWarn = false) {
    wipeAllReaderCanvases();
    const ov = document.getElementById('drm-blackout');
    const msg = document.getElementById('drm-blackout-msg');
    if (msg && reasonText) msg.textContent = reasonText;
    if (ov) ov.classList.add('open');
    const vid = document.getElementById('drm-video-el');
    if (vid && !vid.paused) { try { vid.pause(); } catch {} }
    if (permanentWarn && _reader?.course?.id) {
      reportCaptureAttempt(_reader.course.id, reasonText || 'capture_attempt');
    }
  }

  // Native Android 14+ ScreenCaptureCallback bridge hook
  window.__onNativeScreenshotAttempt = function () {
    if (_reader) {
      showDrmBlackout("Tentative de capture d'écran mobile détectée et bloquée (incident enregistré).", true);
    }
  };

  window.resumeDrmReader = function resumeDrmReader() {
    const ov = document.getElementById('drm-blackout');
    if (ov) ov.classList.remove('open');
    if (_reader) renderReaderActiveView();
  };

  function activateCourseDrm(cid) {
    deactivateCourseDrm();
    document.body.classList.add('course-drm-active');
    if (window.ExcellenceNative && typeof window.ExcellenceNative.setScreenProtected === 'function') {
      try { window.ExcellenceNative.setScreenProtected(true); } catch {}
    }
    const onKeyDown = ev => {
      const k = (ev.key || '').toLowerCase();
      const ctrl = ev.ctrlKey || ev.metaKey;
      const bad =
        ev.key === 'PrintScreen' ||
        ev.keyCode === 44 ||
        ev.key === 'F12' ||
        (ctrl && ['p', 's', 'u', 'c', 'a'].includes(k)) ||
        (ctrl && ev.shiftKey && ['i', 'j', 'c', 's', '3', '4', '5'].includes(k));
      if (bad) {
        ev.preventDefault();
        ev.stopPropagation();
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText("Contenu protégé — Centre l'Excellence").catch(() => {}); } catch {}
        showDrmBlackout("Capture d'écran, impression et copie strictement interdites (incident enregistré).", true);
        return false;
      }
      if (ev.key === 'ArrowDown' && Object.keys(_shields).length) {
        ev.preventDefault();
        Object.values(_shields).forEach(st => { st.pointerActive = true; st.targetY = Math.min(st.H - st.bandH / 2, st.targetY + 55); });
      } else if (ev.key === 'ArrowUp' && Object.keys(_shields).length) {
        ev.preventDefault();
        Object.values(_shields).forEach(st => { st.pointerActive = true; st.targetY = Math.max(st.bandH / 2, st.targetY - 55); });
      } else if (ev.key === 'ArrowRight' && _reader?.tab === 'slides') { readerStepSlide(1); }
      else if (ev.key === 'ArrowLeft' && _reader?.tab === 'slides') { readerStepSlide(-1); }
      else if (ev.key === 'Escape') { closeProtectedCourse(); }
    };
    const onKeyUp = ev => {
      if (ev.key === 'PrintScreen' || ev.keyCode === 44) {
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('').catch(() => {}); } catch {}
        showDrmBlackout("Tentative de capture d'écran détectée et bloquée (incident enregistré).", true);
      }
    };
    const onBlock = ev => { ev.preventDefault(); return false; };
    const onBlur = () => {
      showDrmBlackout("Lecture masquée par sécurité (fenêtre inactive ou outil de capture détecté).", false);
    };
    const onVis = () => {
      if (document.hidden) showDrmBlackout("Lecture masquée — Revenez sur l'application pour reprendre.", false);
    };
    const onBeforePrint = () => {
      showDrmBlackout("Impression bloquée par la protection anti-fuite.", true);
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('contextmenu', onBlock, true);
    window.addEventListener('copy', onBlock, true);
    window.addEventListener('cut', onBlock, true);
    window.addEventListener('dragstart', onBlock, true);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('beforeprint', onBeforePrint);

    // Drift floating watermark & video badge every 2.5s
    _wmTimer = setInterval(() => {
      if (!_reader) return;
      const liveWm = _reader.watermark || "Centre l'Excellence";
      const wm = document.getElementById('drm-float-wm');
      if (wm) {
        const dx = Math.round((Math.random() - 0.5) * 42);
        const dy = Math.round((Math.random() - 0.5) * 34);
        wm.style.transform = `rotate(-18deg) translate(${dx}px, ${dy}px)`;
        wm.innerHTML = Array(6).fill(`<span>🛡️ ${esc(liveWm)}</span>`).join('');
      }
      const vwm = document.getElementById('drm-video-wm');
      if (vwm) {
        vwm.textContent = `🛡️ ${liveWm}`;
        vwm.style.top = (10 + Math.round(Math.random() * 58)) + '%';
        vwm.style.left = (4 + Math.round(Math.random() * 28)) + '%';
      }
    }, 2500);

    // Detect docked DevTools on desktop for students
    const isStu = curUser()?.role === 'client';
    if (isStu) {
      _devToolsTimer = setInterval(() => {
        if (!_reader) return;
        const dw = Math.abs(window.outerWidth - window.innerWidth);
        const dh = Math.abs(window.outerHeight - window.innerHeight);
        if (dw > 220 || dh > 220) {
          showDrmBlackout("Outils développeur détectés — Fermez l'inspecteur pour reprendre la lecture.", true);
        }
      }, 2200);
    }

    _drmCleanup = () => {
      stopSpotlightShield();
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('contextmenu', onBlock, true);
      window.removeEventListener('copy', onBlock, true);
      window.removeEventListener('cut', onBlock, true);
      window.removeEventListener('dragstart', onBlock, true);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('beforeprint', onBeforePrint);
      if (_wmTimer) { clearInterval(_wmTimer); _wmTimer = null; }
      if (_devToolsTimer) { clearInterval(_devToolsTimer); _devToolsTimer = null; }
      document.body.classList.remove('course-drm-active');
    };
  }

  function deactivateCourseDrm() {
    if (_drmCleanup) { try { _drmCleanup(); } catch {} _drmCleanup = null; }
  }

  window.editActiveReaderCourse = function editActiveReaderCourse() {
    if (!_reader?.course?.id) return;
    const id = _reader.course.id;
    closeProtectedCourse();
    openCourseEditorModal(id);
  };

  window.closeProtectedCourse = function closeProtectedCourse() {
    deactivateCourseDrm();
    _reader = null;
    const el = document.getElementById('course-drm-overlay');
    if (el) el.remove();
  };

  function extractEmbedVideo(url) {
    const u = String(url || '').trim();
    if (!u) return null;
    if (u.startsWith('data:video/') || /\.(mp4|webm|ogg)(\?|$)/i.test(u)) return { kind: 'html5', src: u };
    let m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1&disablekb=1&fs=0` };
    m = u.match(/vimeo\.com\/(\d+)/);
    if (m) return { kind: 'iframe', src: `https://player.vimeo.com/video/${m[1]}?title=0&byline=0&portrait=0` };
    return { kind: 'html5', src: u };
  }

  window.openProtectedCourse = async function openProtectedCourse(cid) {
    const me = curUser();
    if (!me) { openLoginFloat(); return; }
    if (me.role === 'client' && me.payment_suspended) {
      toast("Compte suspendu — réglez votre paiement pour accéder aux cours.", 'err');
      return;
    }
    try {
      const data = await api(`courses/${encodeURIComponent(cid)}`);
      const c = data.course;
      const slides = c.slides || [];
      const steps = (c.correction_steps && c.correction_steps.length) ? c.correction_steps : (c.correction_text ? [c.correction_text] : []);
      const defaultTab = slides.length ? 'slides' : ((c.exercises_text || steps.length) ? 'ex' : 'video');
      _reader = {
        course: c,
        watermark: data.watermark || `${me.name} · ${me.email}`,
        canEdit: !!data.can_edit,
        spotlightOn: true, // Always ON by default (and permanently locked ON for students!)
        tab: defaultTab,
        slideIdx: 0,
        zoom: 1,
        revealedSteps: 0,
        quizAnswers: {},
        triggeredCheckpoints: new Set(),
      };
      mountReaderShell();
      activateCourseDrm(c.id);
      renderReaderActiveView();
    } catch {}
  };

  function mountReaderShell() {
    let ov = document.getElementById('course-drm-overlay');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'course-drm-overlay';
    ov.className = 'drm-overlay';
    const c = _reader.course;
    const cm = catMeta(c.category);
    const hasSlides = (c.slides || []).length > 0;
    const hasEx = !!((c.exercises_text || '').trim() || (c.correction_text || '').trim() || (c.correction_steps || []).length);
    const hasVid = !!((c.video_url || '').trim() || (c.quiz || []).length);
    const liveWm = _reader.watermark || "Centre l'Excellence";
    ov.innerHTML = `
      <div class="drm-shell" oncontextmenu="return false">
        <div class="drm-topbar">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <span class="drm-shield-badge">🛡️ ANTI-CAPTURE & ANTI-PHOTO ACTIF</span>
            <strong style="color:#fff;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.title)}</strong>
            <span class="color-chip" style="background:${cm.color};font-size:11px">${esc(c.matiere)} · ${esc(c.niveau)}</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            ${_reader.canEdit ? `<button type="button" class="btn sm soft" onclick="editActiveReaderCourse()">✏️ Modifier</button>` : ''}
            <button type="button" class="btn sm bad" onclick="closeProtectedCourse()">✕ Fermer</button>
          </div>
        </div>
        <div class="drm-tabs">
          ${hasSlides ? `<button id="drm-t-slides" type="button" class="${_reader.tab === 'slides' ? 'on' : ''}" onclick="setReaderTab('slides')">📖 Cours (${(c.slides || []).length} p.)</button>` : ''}
          ${hasEx ? `<button id="drm-t-ex" type="button" class="${_reader.tab === 'ex' ? 'on' : ''}" onclick="setReaderTab('ex')">✍️ Exercices & Correction</button>` : ''}
          ${hasVid ? `<button id="drm-t-video" type="button" class="${_reader.tab === 'video' ? 'on' : ''}" onclick="setReaderTab('video')">🎬 Vidéo & Quiz Interactif${(c.quiz || []).length ? ` (${c.quiz.length})` : ''}</button>` : ''}
          <div style="margin-left:auto;font-size:11px;color:#94a3b8;display:flex;align-items:center;gap:6px">
            <span>🔒 ID : ${esc(liveWm.slice(0, 58))}</span>
          </div>
        </div>
        <div class="drm-stage">
          <div id="drm-float-wm" class="drm-float-wm" data-no-i18n="1" aria-hidden="true">${Array(6).fill(`<span>🛡️ ${esc(liveWm)}</span>`).join('')}</div>
          <div id="drm-content" class="drm-content"></div>
        </div>
        <div id="drm-blackout" class="drm-blackout">
          <div class="drm-blackout-box">
            <div style="font-size:48px;margin-bottom:10px">🛡️</div>
            <h3 style="margin:0 0 8px;color:#fff">Protection Anti-Capture & Anti-Photo Active</h3>
            <p id="drm-blackout-msg" style="color:#cbd5e1;font-size:14px;margin:0 0 18px">Contenu masqué par sécurité (capture d'écran, photo, impression et téléchargement interdits).</p>
            <button type="button" class="btn brand lg" onclick="resumeDrmReader()">▶ Reprendre la lecture protégée</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(ov);
  }

  window.setReaderTab = function setReaderTab(tab) {
    if (!_reader) return;
    _reader.tab = tab;
    ['slides', 'ex', 'video'].forEach(k => {
      const b = document.getElementById('drm-t-' + k);
      if (b) b.classList.toggle('on', k === tab);
    });
    renderReaderActiveView();
  };

  window.readerStepSlide = function readerStepSlide(delta) {
    if (!_reader) return;
    const total = (_reader.course.slides || []).length;
    if (!total) return;
    _reader.slideIdx = Math.max(0, Math.min(total - 1, _reader.slideIdx + delta));
    renderReaderActiveView();
  };

  window.readerZoom = function readerZoom(delta) {
    if (!_reader) return;
    _reader.zoom = Math.max(0.75, Math.min(1.4, Math.round((_reader.zoom + delta) * 100) / 100));
    const stage = document.getElementById('drm-page-stage');
    if (stage) stage.style.transform = `scale(${_reader.zoom})`;
    const zl = document.getElementById('drm-zoom-lbl');
    if (zl) zl.textContent = Math.round(_reader.zoom * 100) + '%';
  };

  window.revealNextCorrStep = function revealNextCorrStep(all = false) {
    if (!_reader) return;
    const c = _reader.course;
    const steps = (c.correction_steps && c.correction_steps.length) ? c.correction_steps : (c.correction_text ? [c.correction_text] : []);
    _reader.revealedSteps = all ? steps.length : Math.min(steps.length, _reader.revealedSteps + 1);
    renderReaderActiveView();
  };

  window.answerCourseQuiz = function answerCourseQuiz(qIdx, optIdx) {
    if (!_reader) return;
    _reader.quizAnswers[qIdx] = optIdx;
    renderReaderActiveView();
  };

  function renderReaderActiveView() {
    stopSpotlightShield();
    const box = document.getElementById('drm-content');
    if (!box || !_reader) return;
    const c = _reader.course;
    const isStaff = !!(curUser() && ['admin', 'prof'].includes(curUser().role));
    const liveWm = _reader.watermark || "Centre l'Excellence";

    if (_reader.tab === 'slides') {
      const slides = c.slides || [];
      const sl = slides[_reader.slideIdx] || { title: c.title, text: c.preview_text };
      box.innerHTML = `
        <div class="drm-toolbar">
          <button type="button" class="btn sm soft" ${_reader.slideIdx <= 0 ? 'disabled' : ''} onclick="readerStepSlide(-1)">◀ Page préc.</button>
          <span style="color:#fff;font-weight:700;font-size:13.5px">Page ${_reader.slideIdx + 1} / ${Math.max(1, slides.length)}</span>
          <button type="button" class="btn sm soft" ${_reader.slideIdx >= slides.length - 1 ? 'disabled' : ''} onclick="readerStepSlide(1)">Page suiv. ▶</button>
          <span class="drm-spot-pill">🔦 Bande Anti-Photo Active</span>
          ${isStaff ? `<button type="button" class="btn sm ghost" style="color:#fbbf24" onclick="toggleStaffSpotlight()">${_reader.spotlightOn ? '👁️ Vue complète (Prof)' : '🔦 Réactiver Bande'}</button>` : ''}
          <div style="margin-left:auto;display:flex;gap:6px;align-items:center">
            <button type="button" class="btn sm ghost" style="color:#fff" onclick="readerZoom(-0.15)">−</button>
            <span id="drm-zoom-lbl" style="color:#cbd5e1;font-size:12px;min-width:38px;text-align:center">${Math.round(_reader.zoom * 100)}%</span>
            <button type="button" class="btn sm ghost" style="color:#fff" onclick="readerZoom(0.15)">+</button>
          </div>
        </div>
        ${(!isStaff || _reader.spotlightOn) ? `
          <div class="drm-slider-bar">
            <span>🔦 Glisser pour lire :</span>
            <input id="drm-spot-slider" type="range" min="100" max="500" value="180" oninput="moveSpotlightSlider(this.value)">
          </div>` : ''}
        <div class="drm-canvas-wrap">
          <div id="drm-page-stage" class="drm-page-stage" style="transform:scale(${_reader.zoom});transform-origin:top center">
            <canvas id="drm-slide-canvas" class="drm-canvas"></canvas>
            <canvas id="drm-shield-canvas" class="drm-shield-canvas"></canvas>
          </div>
        </div>`;
      paintProtectedCanvas(document.getElementById('drm-slide-canvas'), {
        headerTag: `${(c.matiere || '').toUpperCase()} · ${(c.niveau || '').toUpperCase()}`,
        title: sl.title || c.title,
        bodyText: sl.text || '',
        imageUrl: sl.image || '',
        pageLabel: `Page ${_reader.slideIdx + 1} / ${Math.max(1, slides.length)}`,
        docCode: c.doc_code || '',
        authorName: c.author_name || '',
        theme: sl.theme || 'navy',
        spacing: sl.spacing || 'normal',
        isDocPage: !!sl.is_doc_page,
        watermark: liveWm,
        onPainted: () => mountSpotlightShield('drm-slide-canvas', 'drm-shield-canvas', 0.24),
      });
      return;
    }

    if (_reader.tab === 'ex') {
      const steps = (c.correction_steps && c.correction_steps.length) ? c.correction_steps : (c.correction_text ? [c.correction_text] : []);
      const revealed = steps.slice(0, _reader.revealedSteps);
      box.innerHTML = `
        <div class="drm-toolbar">
          <span class="drm-spot-pill">🔦 Protection Anti-Photo Active</span>
          ${isStaff ? `<button type="button" class="btn sm ghost" style="color:#fbbf24" onclick="toggleStaffSpotlight()">${_reader.spotlightOn ? '👁️ Vue complète (Prof)' : '🔦 Réactiver Bande'}</button>` : ''}
        </div>
        ${(!isStaff || _reader.spotlightOn) ? `
          <div class="drm-slider-bar">
            <span>🔦 Glisser pour lire :</span>
            <input id="drm-spot-slider" type="range" min="100" max="500" value="180" oninput="moveSpotlightSlider(this.value)">
          </div>` : ''}
        <div class="drm-canvas-wrap" style="flex-direction:column;align-items:center;gap:18px">
          ${c.exercises_text ? `<div class="drm-page-stage"><canvas id="drm-ex-canvas" class="drm-canvas"></canvas><canvas id="drm-ex-shield" class="drm-shield-canvas"></canvas></div>` : ''}
          ${steps.length ? `
            <div style="width:100%;max-width:880px;background:rgba(15,23,42,.85);border:1px solid rgba(52,211,153,.35);border-radius:16px;padding:16px">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px">
                <strong style="color:#4ade80;font-size:15px">✅ Correction Interactive (${revealed.length} / ${steps.length} étape${steps.length > 1 ? 's' : ''} révélée${revealed.length > 1 ? 's' : ''})</strong>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  ${revealed.length < steps.length ? `<button type="button" class="btn sm ok" onclick="revealNextCorrStep(false)">👁️ Révéler l'étape ${revealed.length + 1}</button>` : ''}
                  ${revealed.length < steps.length ? `<button type="button" class="btn sm soft" onclick="revealNextCorrStep(true)">Tout révéler</button>` : ''}
                </div>
              </div>
              ${revealed.length
                ? `<div class="drm-page-stage"><canvas id="drm-corr-canvas" class="drm-canvas"></canvas><canvas id="drm-corr-shield" class="drm-shield-canvas"></canvas></div>`
                : `<p style="color:#94a3b8;font-size:13.5px;margin:0">Essayez d'abord de résoudre l'exercice par vous-même, puis cliquez sur « Révéler l'étape 1 » pour afficher la correction protégée pas à pas.</p>`}
            </div>` : ''}
        </div>`;
      if (c.exercises_text) {
        paintProtectedCanvas(document.getElementById('drm-ex-canvas'), {
          headerTag: `${(c.matiere || '').toUpperCase()} · EXERCICES PROTÉGÉS`,
          title: `Exercices — ${c.title}`,
          bodyText: c.exercises_text,
          pageLabel: 'Énoncé',
          docCode: c.doc_code || '',
          authorName: c.author_name || '',
          theme: 'gold',
          watermark: liveWm,
          onPainted: () => mountSpotlightShield('drm-ex-canvas', 'drm-ex-shield', 0.25),
        });
      }
      if (revealed.length) {
        const corrBody = revealed.map((s, idx) => `## Étape ${idx + 1}\n${s}`).join('\n\n');
        paintProtectedCanvas(document.getElementById('drm-corr-canvas'), {
          headerTag: `${(c.matiere || '').toUpperCase()} · CORRECTION OFFICIELLE`,
          title: `Correction (${revealed.length}/${steps.length})`,
          bodyText: corrBody,
          pageLabel: 'Corrigé',
          docCode: c.doc_code || '',
          authorName: c.author_name || '',
          theme: 'emerald',
          watermark: liveWm,
          onPainted: () => mountSpotlightShield('drm-corr-canvas', 'drm-corr-shield', 0.25),
        });
      }
      return;
    }

    // Video + Interactive Checkpoints Quiz Tab
    const emb = extractEmbedVideo(c.video_url);
    const quiz = c.quiz || [];
    const answeredCount = Object.keys(_reader.quizAnswers).length;
    const score = quiz.reduce((n, q, idx) => n + (_reader.quizAnswers[idx] === q.ans ? 1 : 0), 0);
    box.innerHTML = `
      <div style="width:100%;max-width:920px;margin:0 auto;display:flex;flex-direction:column;gap:18px">
        ${emb ? `
          <div class="drm-video-box" oncontextmenu="return false">
            ${emb.kind === 'iframe'
              ? `<iframe src="${esc(emb.src)}" allow="accelerometer; autoplay; encrypted-media; gyroscope" allowfullscreen="false" referrerpolicy="no-referrer"></iframe>`
              : `<video id="drm-video-el" src="${esc(emb.src)}" controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture playsinline oncontextmenu="return false"></video>`}
            <div id="drm-video-wm" class="drm-video-wm">🛡️ ${esc(liveWm)}</div>
          </div>` : ''}
        <div id="drm-video-popup"></div>
        ${quiz.length ? `
          <div style="background:rgba(15,23,42,.88);border:1px solid rgba(148,163,184,.25);border-radius:16px;padding:18px">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px">
              <strong style="color:#fff;font-size:15.5px">🧩 Questions Interactives du Cours (${quiz.length})</strong>
              <span class="chip ${answeredCount === quiz.length && score === quiz.length ? 'ok' : 'gold'}">Score : ${score} / ${quiz.length}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:14px">
              ${quiz.map((q, idx) => {
                const picked = _reader.quizAnswers[idx];
                const isDone = picked !== undefined;
                return `
                  <div style="background:rgba(30,41,59,.78);border:1px solid rgba(148,163,184,.18);border-radius:12px;padding:14px">
                    <div style="color:#fff;font-weight:700;font-size:14px;margin-bottom:10px">
                      ${q.at_sec ? `<span class="chip gold" style="margin-right:6px">⏱ ${Math.floor(q.at_sec / 60)}:${String(q.at_sec % 60).padStart(2, '0')}</span>` : ''}
                      ${idx + 1}. ${esc(q.q)}
                    </div>
                    <div style="display:grid;gap:8px">
                      ${(q.opts || []).map((opt, oi) => {
                        let cls = 'drm-qopt';
                        if (isDone) {
                          if (oi === q.ans) cls += ' right';
                          else if (oi === picked) cls += ' wrong';
                        }
                        return `<button type="button" class="${cls}" onclick="answerCourseQuiz(${idx},${oi})">${String.fromCharCode(65 + oi)}. ${esc(opt)}</button>`;
                      }).join('')}
                    </div>
                    ${isDone && q.exp ? `<div style="margin-top:10px;padding:8px 11px;border-radius:8px;background:rgba(37,99,235,.18);color:#bfdbfe;font-size:12.5px">💡 ${esc(q.exp)}</div>` : ''}
                  </div>`;
              }).join('')}
            </div>
          </div>` : ''}
      </div>`;

    const vid = document.getElementById('drm-video-el');
    if (vid && quiz.some(q => q.at_sec > 0)) {
      vid.addEventListener('timeupdate', () => {
        if (!_reader) return;
        const t = Math.floor(vid.currentTime);
        quiz.forEach((q, idx) => {
          if (q.at_sec > 0 && t >= q.at_sec && !_reader.triggeredCheckpoints.has(idx) && _reader.quizAnswers[idx] === undefined) {
            _reader.triggeredCheckpoints.add(idx);
            try { vid.pause(); } catch {}
            toast(`🧩 Pause interactive (${Math.floor(q.at_sec / 60)}:${String(q.at_sec % 60).padStart(2, '0')}) — Répondez à la question #${idx + 1} ci-dessous !`);
          }
        });
      });
    }
  }

  /* ==================== UNIVERSAL DOCUMENT IMPORTER (WORD .docx/.doc + PDF -> PROTECTED PAGES + IMAGES) ==================== */
  let _pdfJsPromise = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (_pdfJsPromise) return _pdfJsPromise;
    _pdfJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          resolve(window.pdfjsLib);
        } else reject(new Error('PDF.js indisponible'));
      };
      s.onerror = () => { _pdfJsPromise = null; reject(new Error('Impossible de charger le convertisseur PDF')); };
      document.head.appendChild(s);
    });
    return _pdfJsPromise;
  }

  window.editorImportDocument = async function editorImportDocument(e) {
    syncSlidesFromDom();
    const files = Array.from(e.target.files || []);
    if (!files.length || !_editorState) return;
    const statusEl = document.getElementById('ed-import-status');
    const setSt = msg => { if (statusEl) statusEl.innerHTML = msg; };

    try {
      let addedCount = 0;
      for (const file of files) {
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        if (ext === 'pdf' || file.type === 'application/pdf') {
          // Convert PDF locally into non-downloadable Canvas JPEG pages (raw PDF NEVER uploaded!)
          setSt(`<span class="chip brand">⏳ Conversion protégée du PDF « ${esc(file.name)} » en pages sécurisées…</span>`);
          const pdfjs = await loadPdfJs();
          const buf = await file.arrayBuffer();
          const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
          const maxPages = Math.min(pdf.numPages, 18);
          const baseName = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
          let firstText = '';
          for (let p = 1; p <= maxPages; p++) {
            setSt(`<span class="chip brand">⏳ Conversion PDF protégée : page ${p} / ${maxPages}…</span>`);
            const page = await pdf.getPage(p);
            const vp0 = page.getViewport({ scale: 1 });
            const scale = Math.min(1.65, 920 / Math.max(1, vp0.width));
            const vp = page.getViewport({ scale });
            const cv = document.createElement('canvas');
            cv.width = Math.round(vp.width);
            cv.height = Math.round(vp.height);
            await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
            const imgData = cv.toDataURL('image/jpeg', 0.80);
            if (p === 1) {
              try {
                const tc = await page.getTextContent();
                firstText = tc.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim().slice(0, 260);
              } catch {}
            }
            _editorState.slides.push({
              title: `${baseName} — Page ${p}`,
              text: '',
              image: imgData,
              theme: 'navy',
              spacing: 'normal',
              is_doc_page: true,
            });
            addedCount++;
          }
          const tInp = document.querySelector('#course-editor-form input[name="title"]');
          if (tInp && !tInp.value.trim()) tInp.value = baseName;
          const pInp = document.querySelector('#course-editor-form textarea[name="preview_text"]');
          if (pInp && !pInp.value.trim() && firstText) pInp.value = firstText;
        } else if (['docx', 'doc', 'rtf', 'txt', 'md'].includes(ext)) {
          // Send to server-side pure-Python parser -> structured formatted slides (colors, headings, equations, tables, images!)
          setSt(`<span class="chip brand">⏳ Analyse & mise en page de « ${esc(file.name)} » (couleurs, tableaux, équations)…</span>`);
          const dataUrl = await new Promise((res, rej) => {
            const rd = new FileReader();
            rd.onload = () => res(rd.result);
            rd.onerror = () => rej(new Error('Lecture fichier impossible'));
            rd.readAsDataURL(file);
          });
          const resp = await api('courses/import-doc', 'POST', { filename: file.name, data_b64: dataUrl });
          if (resp.slides && resp.slides.length) {
            // Remove blank initial default slide if untouched
            if (_editorState.slides.length === 1 && !_editorState.slides[0].text && !_editorState.slides[0].image) {
              _editorState.slides = [];
            }
            resp.slides.forEach(s => {
              _editorState.slides.push({
                title: s.title || `Page ${_editorState.slides.length + 1}`,
                text: s.text || '',
                image: s.image || '',
                theme: s.theme || 'navy',
                spacing: s.spacing || 'normal',
                is_doc_page: false,
              });
              addedCount++;
            });
            const tInp = document.querySelector('#course-editor-form input[name="title"]');
            if (tInp && !tInp.value.trim() && resp.title) tInp.value = resp.title;
            const pInp = document.querySelector('#course-editor-form textarea[name="preview_text"]');
            if (pInp && !pInp.value.trim() && resp.preview_text) pInp.value = resp.preview_text;
          }
        } else if (file.type.startsWith('image/')) {
          setSt(`<span class="chip brand">⏳ Compression protégée de « ${esc(file.name)} »…</span>`);
          const att = await compressImageFile(file, 1100, 0.80);
          if (_editorState.slides.length === 1 && !_editorState.slides[0].text && !_editorState.slides[0].image) {
            _editorState.slides[0].image = att.data;
            _editorState.slides[0].title = file.name.replace(/\.[^.]+$/, '');
          } else {
            _editorState.slides.push({
              title: file.name.replace(/\.[^.]+$/, ''),
              text: '',
              image: att.data,
              theme: 'navy',
              spacing: 'normal',
              is_doc_page: false,
            });
          }
          addedCount++;
        } else {
          toast(`Format non pris en charge : ${file.name}`, 'err');
        }
      }
      // Trim empty starter slide if we imported real pages
      if (addedCount > 0 && _editorState.slides.length > addedCount && !_editorState.slides[0].text && !_editorState.slides[0].image) {
        _editorState.slides.shift();
      }
      renderEditorSlides();
      setSt(`<span class="chip ok">✅ ${addedCount} page(s) convertie(s) en document protégé Centre l'Excellence (sans téléchargement PDF/Word)</span>`);
      toast(`✅ ${addedCount} page(s) importée(s) et mise(s) en forme !`);
    } catch (err) {
      setSt(`<span class="chip bad">⚠️ ${esc(err?.message || 'Erreur lors de la conversion')}</span>`);
      toast(err?.message || "Erreur d'importation", 'err');
    } finally {
      e.target.value = '';
    }
  };

  /* ==================== COURSE STUDIO MANAGER & RICH EDITOR (PROF & ADMIN ONLY) ==================== */
  window.renderCourseManagerPanel = function renderCourseManagerPanel(isAdmin = true) {
    setTimeout(async () => {
      await refreshCoursesList(false);
      const el = document.getElementById('course-mgr-list');
      if (el) el.innerHTML = renderCourseManagerList(isAdmin);
    }, 30);
    return `
      <div class="card" style="margin-top:${isAdmin ? '0' : '22px'};margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px">
          <div>
            <h3 style="margin:0 0 4px">📚 Studio de Cours, Exercices, Corrections & Vidéos (Protégé Anti-Capture)</h3>
            <p style="color:var(--muted);font-size:13px;margin:0">Importez Word (.docx/.doc), PDF, Images ou Vidéos : conversion automatique en document officiel Centre l'Excellence (couleurs, équations, tableaux, courbes, numérotation) avec bouclier anti-capture et anti-photo.</p>
          </div>
          <button type="button" class="btn brand" onclick="openCourseEditorModal()">+ Ajouter un cours / document</button>
        </div>
        <div id="course-mgr-list">${renderCourseManagerList(isAdmin)}</div>
      </div>`;
  };

  function renderCourseManagerList(isAdmin) {
    const items = COURSES_DATA.items || [];
    const list = isAdmin ? items : items.filter(c => c.can_edit);
    if (!list.length) {
      return `<div style="text-align:center;padding:28px 14px;color:var(--muted);border:1px dashed var(--line);border-radius:12px">
        Aucun cours publié pour l'instant. Cliquez sur <b>« + Ajouter un cours / document »</b> pour créer ou importer votre premier cours protégé !
      </div>`;
    }
    return `<div class="grid-3">${list.map(c => courseCardHtml(c, 'manage')).join('')}</div>`;
  }

  window.openCourseEditorModal = async function openCourseEditorModal(existingId = null) {
    const me = curUser();
    if (!me || !['admin', 'prof'].includes(me.role)) {
      toast("Accès réservé aux professeurs et à l'administration", 'err');
      return;
    }
    let cur = null;
    if (existingId) {
      try {
        const res = await api(`courses/${encodeURIComponent(existingId)}`);
        cur = res.course;
      } catch { return; }
    }
    _editorState = {
      id: cur?.id || null,
      slides: (cur?.slides && cur.slides.length)
        ? cur.slides.map(s => ({ theme: 'navy', spacing: 'normal', is_doc_page: false, ...s }))
        : [{ title: 'I. Introduction', text: '', image: '', theme: 'navy', spacing: 'normal', is_doc_page: false }],
      quiz: (cur?.quiz || []).map(q => ({ ...q, opts: [...(q.opts || ['', '', ''])] })),
      video_url: cur?.video_url || '',
    };
    const stepsText = (cur?.correction_steps && cur.correction_steps.length)
      ? cur.correction_steps.join('\n---\n')
      : (cur?.correction_text || '');
    openFloatWindow(cur ? `Modifier le cours : ${cur.title}` : '📚 Studio Document & Cours Protégé — Centre l\'Excellence', `
      <form id="course-editor-form" class="form-grid" onsubmit="saveCourseEditor(event)">
        <div class="field full" style="background:linear-gradient(135deg,rgba(37,99,235,.08),rgba(245,158,11,.08));border:1.5px dashed rgba(37,99,235,.4);border-radius:14px;padding:14px">
          <div style="font-weight:800;font-size:14px;color:var(--navy);margin-bottom:4px">📥 Importer Word (.docx / .doc), PDF, Texte ou Images → Document Officiel Protégé</div>
          <div style="font-size:12px;color:var(--muted);margin-bottom:10px">Les fichiers Word et PDF sont convertis automatiquement en pages Canvas protégées avec l'en-tête et le cachet <b>Centre l'Excellence</b> (le fichier original n'est JAMAIS téléchargeable par les élèves !).</div>
          <label class="att-dropzone" style="padding:11px;cursor:pointer">
            📄 <span>Choisir fichier(s) : Word (.docx, .doc), PDF (.pdf), Texte (.txt/.md/.rtf) ou Images (.jpg/.png)</span>
            <input type="file" multiple accept=".docx,.doc,.pdf,.txt,.md,.rtf,image/*" style="display:none" onchange="editorImportDocument(event)">
          </label>
          <div id="ed-import-status" style="margin-top:8px"></div>
        </div>

        <div class="field full"><label>Titre du cours / exercice / document *</label><input name="title" required value="${esc(cur?.title || '')}" placeholder="Ex: Les Suites Numériques — Cours, Tableaux, Courbes & Exercices"></div>
        <div class="field"><label>Catégorie *</label>
          <select name="category" required>
            ${COURSE_CATS.map(cm => `<option value="${cm.id}" ${(cur?.category || 'cours') === cm.id ? 'selected' : ''}>${cm.label}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Niveau / Branche *</label><select name="niveau" required>${levelSelectOptionsHtml(cur?.niveau || '')}</select></div>
        <div class="field"><label>Matière *</label>
          <select name="matiere" required>
            ${SUBJECT_CHOICES.map(s => `<option value="${esc(s)}" ${(cur?.matiere || '') === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Groupe (optionnel)</label><input name="groupe" value="${esc(cur?.groupe || '')}" placeholder="Laisser vide = tous les groupes"></div>
        <div class="field full">
          <label>Aperçu public (visible sur l'Accueil — court résumé sans les détails)</label>
          <textarea name="preview_text" rows="2" placeholder="Court aperçu affiché sur la page d'accueil...">${esc(cur?.preview_text || '')}</textarea>
          <label style="display:inline-flex;align-items:center;gap:8px;margin-top:6px;font-weight:600;cursor:pointer">
            <input type="checkbox" name="show_on_home" ${(cur?.show_on_home !== false) ? 'checked' : ''} style="width:auto"> Afficher l'aperçu public sur la page d'Accueil
          </label>
        </div>

        <div class="field full" style="background:rgba(37,99,235,.04);border:1px solid rgba(37,99,235,.22);border-radius:14px;padding:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
            <div>
              <strong style="color:var(--navy)">📖 Pages du Document Protégé (Couleur · Format · Ordre · Équations · Tableaux · Courbes · Numérotation)</strong>
            </div>
            <button type="button" class="btn sm ok" onclick="editorAddSlide()">+ Ajouter une page</button>
          </div>
          <div id="ed-slides-box"></div>
        </div>

        <div class="field full">
          <label>✍️ Exercices d'application (supporte équations $$...$$, tableaux |...| et courbes [courbe:...])</label>
          <textarea name="exercises_text" rows="4" placeholder="1. Soit f(x) = x² - 2x...&#10;$$\\frac{f(x)-f(0)}{x}$$">${esc(cur?.exercises_text || '')}</textarea>
        </div>
        <div class="field full">
          <label>✅ Correction détaillée étape par étape (séparez chaque étape par --- sur une nouvelle ligne)</label>
          <textarea name="correction_steps_raw" rows="4" placeholder="Étape 1 : Calculer la dérivée...&#10;$$f'(x) = 2x - 2$$&#10;---&#10;Étape 2 : Tableau de variation...">${esc(stepsText)}</textarea>
        </div>

        <div class="field full" style="background:rgba(147,51,234,.05);border:1px solid rgba(147,51,234,.22);border-radius:14px;padding:14px">
          <strong style="color:var(--navy);display:block;margin-bottom:8px">🎬 Vidéo Interactive & Questions Quiz</strong>
          <div class="form-grid" style="margin-bottom:10px">
            <div class="field full">
              <label>Lien vidéo (YouTube non répertorié / Vimeo / MP4) OU importer un court extrait MP4/WebM (&lt; 3.5 Mo)</label>
              <input id="ed-video-url" name="video_url" value="${esc(cur?.video_url?.startsWith('data:') ? '' : (cur?.video_url || ''))}" placeholder="https://www.youtube.com/watch?v=... ou https://...">
            </div>
            <div class="field full">
              <label class="att-dropzone" style="padding:10px">🎬 <span>Importer un extrait vidéo (MP4 / WebM max 2.5 Mo)</span><input type="file" accept="video/mp4,video/webm" style="display:none" onchange="editorPickVideo(event)"></label>
              <div id="ed-video-status">${cur?.video_url?.startsWith('data:video/') ? '<span class="chip ok">✓ Extrait vidéo intégré</span>' : ''}</div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <span style="font-size:13px;font-weight:700">🧩 Questions Quiz Interactives (pauses pendant la vidéo / évaluation)</span>
            <button type="button" class="btn sm soft" onclick="editorAddQuiz()">+ Ajouter une question</button>
          </div>
          <div id="ed-quiz-box"></div>
        </div>

        <div class="field full" style="justify-content:end">
          <button type="submit" class="btn brand lg">🛡️ Enregistrer & Publier (Protégé)</button>
        </div>
      </form>`, 'lg');
    renderEditorSlides();
    renderEditorQuiz();
  };

  function syncSlidesFromDom() {
    if (!_editorState) return;
    _editorState.slides.forEach((sl, idx) => {
      const t = document.getElementById(`ed-sl-t-${idx}`);
      const x = document.getElementById(`ed-sl-x-${idx}`);
      const th = document.getElementById(`ed-sl-th-${idx}`);
      const sp = document.getElementById(`ed-sl-sp-${idx}`);
      if (t) sl.title = t.value;
      if (x) sl.text = x.value;
      if (th) sl.theme = th.value;
      if (sp) sl.spacing = sp.value;
    });
  }

  function renderEditorSlides() {
    const box = document.getElementById('ed-slides-box');
    if (!box || !_editorState) return;
    box.innerHTML = _editorState.slides.map((sl, idx) => `
      <div style="background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <strong style="font-size:13px;color:var(--navy)">📄 Page ${idx + 1} / ${_editorState.slides.length}</strong>
            ${idx > 0 ? `<button type="button" class="btn sm ghost" style="padding:2px 7px" title="Monter (Ordre)" onclick="editorMoveSlide(${idx},-1)">↑</button>` : ''}
            ${idx < _editorState.slides.length - 1 ? `<button type="button" class="btn sm ghost" style="padding:2px 7px" title="Descendre (Ordre)" onclick="editorMoveSlide(${idx},1)">↓</button>` : ''}
            <select id="ed-sl-th-${idx}" style="width:auto;padding:3px 7px;font-size:11.5px">
              ${Object.entries(DOC_THEMES).map(([k, v]) => `<option value="${k}" ${(sl.theme || 'navy') === k ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
            <select id="ed-sl-sp-${idx}" style="width:auto;padding:3px 7px;font-size:11.5px">
              <option value="normal" ${(sl.spacing || 'normal') === 'normal' ? 'selected' : ''}>Espace : Normal</option>
              <option value="wide" ${sl.spacing === 'wide' ? 'selected' : ''}>Espace : Aéré</option>
              <option value="compact" ${sl.spacing === 'compact' ? 'selected' : ''}>Espace : Compact</option>
            </select>
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn sm soft" onclick="editorPreviewSlide(${idx})">👁️ Aperçu Page</button>
            ${_editorState.slides.length > 1 ? `<button type="button" class="btn sm bad" onclick="editorRemoveSlide(${idx})">✕</button>` : ''}
          </div>
        </div>
        <input id="ed-sl-t-${idx}" value="${esc(sl.title || '')}" placeholder="Titre de la page (ex: I. Définition et Propriétés)" style="width:100%;margin-bottom:8px">
        <div class="ed-fmt-bar">
          <button type="button" onclick="editorInsertFmt(${idx},'h1')">H1 Titre</button>
          <button type="button" onclick="editorInsertFmt(${idx},'h2')">H2 Section</button>
          <button type="button" onclick="editorInsertFmt(${idx},'bold')"><b>G</b></button>
          <button type="button" onclick="editorInsertFmt(${idx},'italic')"><i>I</i></button>
          <button type="button" onclick="editorInsertFmt(${idx},'red')" style="color:#dc2626">🎨 Rouge</button>
          <button type="button" onclick="editorInsertFmt(${idx},'blue')" style="color:#1d4ed8">🎨 Bleu</button>
          <button type="button" onclick="editorInsertFmt(${idx},'green')" style="color:#15803d">🎨 Vert</button>
          <button type="button" onclick="editorInsertFmt(${idx},'callout')">📌 Encadré</button>
          <button type="button" onclick="editorInsertFmt(${idx},'list')">1. Liste</button>
          <button type="button" onclick="editorInsertFmt(${idx},'eq')">∑ Équation</button>
          <button type="button" onclick="editorInsertFmt(${idx},'table')">📊 Tableau</button>
          <button type="button" onclick="editorInsertFmt(${idx},'curve')">📈 Courbe</button>
        </div>
        <textarea id="ed-sl-x-${idx}" rows="5" placeholder="Contenu structuré (# Titre, **gras**, [red]couleur[/red], $$\\frac{a}{b}$$, | Tableau |, [courbe: f(x)=x^2])..." style="width:100%;margin-bottom:8px;font-family:ui-monospace,Consolas,monospace;font-size:12.5px">${esc(sl.text || '')}</textarea>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="btn sm ghost" style="cursor:pointer;margin:0">🖼️ Ajouter schéma / image<input type="file" accept="image/*" style="display:none" onchange="editorPickSlideImg(event,${idx})"></label>
          ${sl.image ? `<span class="chip ok">✓ ${sl.is_doc_page ? 'Page PDF convertie protégée' : 'Image protégée jointe'}</span> <button type="button" class="btn sm bad" onclick="editorClearSlideImg(${idx})">Retirer</button>` : ''}
        </div>
      </div>`).join('');
  }

  window.editorInsertFmt = function editorInsertFmt(idx, kind) {
    const ta = document.getElementById(`ed-sl-x-${idx}`);
    if (!ta) return;
    const s = ta.selectionStart || 0, e = ta.selectionEnd || 0;
    const sel = ta.value.slice(s, e);
    const snippets = {
      h1: `\n# ${sel || '1. Titre Principal'}\n`,
      h2: `\n## ${sel || '1.1 Sous-section'}\n`,
      bold: `**${sel || 'texte important'}**`,
      italic: `*${sel || 'remarque'}*`,
      red: `[red]${sel || 'Attention : point clé'}[/red]`,
      blue: `[blue]${sel || 'Définition'}[/blue]`,
      green: `[green]${sel || 'Propriété vérifiée'}[/green]`,
      callout: `\n> **Théorème / Définition :** ${sel || 'Énoncé encadré mis en valeur.'}\n`,
      list: `\n1. Premier point\n2. Deuxième point\n3. Troisième point\n`,
      eq: `\n$$${sel || '\\Delta = b^2 - 4ac, \\quad x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}'}$$\n`,
      table: `\n| x | -∞ | 0 | +∞ |\n| f'(x) | - | 0 | + |\n| f(x) | ↘ | min | ↗ |\n`,
      curve: `\n[courbe: f(x)=x^2-2*x; xmin=-3; xmax=5; titre=Courbe représentative de f]\n`,
    };
    const ins = snippets[kind] || '';
    ta.value = ta.value.slice(0, s) + ins + ta.value.slice(e);
    ta.focus();
    ta.selectionStart = ta.selectionEnd = s + ins.length;
    syncSlidesFromDom();
  };

  window.editorMoveSlide = function editorMoveSlide(idx, delta) {
    syncSlidesFromDom();
    const nIdx = idx + delta;
    if (nIdx < 0 || nIdx >= _editorState.slides.length) return;
    const tmp = _editorState.slides[idx];
    _editorState.slides[idx] = _editorState.slides[nIdx];
    _editorState.slides[nIdx] = tmp;
    renderEditorSlides();
  };

  window.editorPreviewSlide = function editorPreviewSlide(idx) {
    syncSlidesFromDom();
    const sl = _editorState?.slides?.[idx];
    if (!sl) return;
    const form = document.getElementById('course-editor-form');
    const mat = form?.querySelector('[name="matiere"]')?.value || 'MATIÈRE';
    const niv = form?.querySelector('[name="niveau"]')?.value || 'NIVEAU';
    let pv = document.getElementById('ed-live-preview-ov');
    if (pv) pv.remove();
    pv = document.createElement('div');
    pv.id = 'ed-live-preview-ov';
    pv.style.cssText = 'position:fixed;inset:0;z-index:10090;background:rgba(2,6,23,.9);display:flex;flex-direction:column;align-items:center;overflow:auto;padding:20px';
    pv.innerHTML = `
      <div style="width:100%;max-width:920px;display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <strong style="color:#fff">👁️ Aperçu officiel Centre l'Excellence — Page ${idx + 1} / ${_editorState.slides.length}</strong>
        <button type="button" class="btn sm bad" onclick="document.getElementById('ed-live-preview-ov').remove()">✕ Fermer l'aperçu</button>
      </div>
      <div style="width:100%;max-width:920px;display:flex;justify-content:center">
        <canvas id="ed-preview-canvas" class="drm-canvas"></canvas>
      </div>`;
    document.body.appendChild(pv);
    const me = curUser();
    paintProtectedCanvas(document.getElementById('ed-preview-canvas'), {
      headerTag: `${mat.toUpperCase()} · ${niv.toUpperCase()}`,
      title: sl.title || `Page ${idx + 1}`,
      bodyText: sl.text || '',
      imageUrl: sl.image || '',
      pageLabel: `Page ${idx + 1} / ${_editorState.slides.length}`,
      docCode: 'APERÇU',
      authorName: me?.name || "Équipe Excellence",
      theme: sl.theme || 'navy',
      spacing: sl.spacing || 'normal',
      isDocPage: !!sl.is_doc_page,
      watermark: `${me?.name || 'Aperçu'} · ${me?.email || "Centre l'Excellence"}`,
    });
  };

  window.editorAddSlide = function editorAddSlide() {
    syncSlidesFromDom();
    _editorState.slides.push({ title: `Page ${_editorState.slides.length + 1}`, text: '', image: '', theme: 'navy', spacing: 'normal', is_doc_page: false });
    renderEditorSlides();
  };
  window.editorRemoveSlide = function editorRemoveSlide(idx) {
    syncSlidesFromDom();
    _editorState.slides.splice(idx, 1);
    renderEditorSlides();
  };
  window.editorClearSlideImg = function editorClearSlideImg(idx) {
    syncSlidesFromDom();
    if (_editorState.slides[idx]) { _editorState.slides[idx].image = ''; _editorState.slides[idx].is_doc_page = false; }
    renderEditorSlides();
  };
  window.editorPickSlideImg = async function editorPickSlideImg(e, idx) {
    syncSlidesFromDom();
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
      toast('Pour un PDF, utilisez le bouton « Importer Word / PDF » tout en haut pour le convertir en pages protégées !', 'err');
      e.target.value = '';
      return;
    }
    try {
      const att = await compressImageFile(file, 1100, 0.78);
      _editorState.slides[idx].image = att.data;
      _editorState.slides[idx].is_doc_page = false;
      renderEditorSlides();
      toast('Image ajoutée en mode protégé Canvas ✅');
    } catch {
      toast("Impossible de charger l'image", 'err');
    }
  };
  window.editorPickVideo = function editorPickVideo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) { toast('Format MP4 ou WebM uniquement', 'err'); return; }
    if (file.size > 2.5 * 1024 * 1024) {
      toast('Extrait trop lourd (max 2.5 Mo). Pour une longue vidéo, collez un lien YouTube non répertorié !', 'err');
      return;
    }
    const rd = new FileReader();
    rd.onload = () => {
      _editorState.video_url = rd.result;
      const inp = document.getElementById('ed-video-url');
      if (inp) inp.value = '';
      const st = document.getElementById('ed-video-status');
      if (st) st.innerHTML = `<span class="chip ok">✓ Vidéo chargée (${(file.size / 1024 / 1024).toFixed(1)} Mo)</span>`;
    };
    rd.readAsDataURL(file);
  };

  function syncQuizFromDom() {
    if (!_editorState) return;
    _editorState.quiz.forEach((q, idx) => {
      const qq = document.getElementById(`ed-q-txt-${idx}`);
      const at = document.getElementById(`ed-q-sec-${idx}`);
      const an = document.getElementById(`ed-q-ans-${idx}`);
      const ex = document.getElementById(`ed-q-exp-${idx}`);
      if (qq) q.q = qq.value;
      if (at) q.at_sec = Number(at.value || 0);
      if (an) q.ans = Number(an.value || 0);
      if (ex) q.exp = ex.value;
      q.opts = [0, 1, 2, 3].map(oi => (document.getElementById(`ed-q-o-${idx}-${oi}`)?.value || '').trim()).filter(Boolean);
    });
  }
  function renderEditorQuiz() {
    const box = document.getElementById('ed-quiz-box');
    if (!box || !_editorState) return;
    if (!_editorState.quiz.length) {
      box.innerHTML = `<div style="font-size:12.5px;color:var(--muted)">Aucune question interactive ajoutée (optionnel).</div>`;
      return;
    }
    box.innerHTML = _editorState.quiz.map((q, idx) => `
      <div style="background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <strong style="font-size:13px">Question #${idx + 1}</strong>
          <div style="display:flex;gap:8px;align-items:center">
            <label style="font-size:11.5px;color:var(--muted)">Pause à (sec) :</label>
            <input id="ed-q-sec-${idx}" type="number" min="0" value="${q.at_sec || 0}" style="width:74px;padding:4px 8px">
            <button type="button" class="btn sm bad" onclick="editorRemoveQuiz(${idx})">✕</button>
          </div>
        </div>
        <input id="ed-q-txt-${idx}" value="${esc(q.q || '')}" placeholder="Question interactive..." style="width:100%;margin-bottom:8px">
        <div class="grid-2" style="gap:6px;margin-bottom:8px">
          ${[0, 1, 2, 3].map(oi => `<input id="ed-q-o-${idx}-${oi}" value="${esc((q.opts || [])[oi] || '')}" placeholder="Choix ${String.fromCharCode(65 + oi)}${oi < 2 ? ' *' : ' (optionnel)'}">`).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <label style="font-size:12px;font-weight:700">Bonne réponse :</label>
          <select id="ed-q-ans-${idx}" style="width:auto">
            ${['A', 'B', 'C', 'D'].map((l, oi) => `<option value="${oi}" ${(q.ans || 0) === oi ? 'selected' : ''}>Choix ${l}</option>`).join('')}
          </select>
          <input id="ed-q-exp-${idx}" value="${esc(q.exp || '')}" placeholder="Explication affichée après réponse..." style="flex:1;min-width:180px">
        </div>
      </div>`).join('');
  }
  window.editorAddQuiz = function editorAddQuiz() {
    syncQuizFromDom();
    _editorState.quiz.push({ at_sec: 0, q: '', opts: ['', '', ''], ans: 0, exp: '' });
    renderEditorQuiz();
  };
  window.editorRemoveQuiz = function editorRemoveQuiz(idx) {
    syncQuizFromDom();
    _editorState.quiz.splice(idx, 1);
    renderEditorQuiz();
  };

  window.saveCourseEditor = async function saveCourseEditor(e) {
    e.preventDefault();
    if (!_editorState) return;
    syncSlidesFromDom();
    syncQuizFromDom();
    const o = Object.fromEntries(new FormData(e.target));
    const urlInp = (o.video_url || '').trim();
    const finalVideo = urlInp || (_editorState.video_url?.startsWith('data:video/') ? _editorState.video_url : '');
    const payload = {
      title: o.title,
      category: o.category,
      niveau: o.niveau,
      matiere: o.matiere,
      groupe: o.groupe || '',
      preview_text: o.preview_text || '',
      show_on_home: !!e.target.querySelector('input[name="show_on_home"]')?.checked,
      slides: _editorState.slides.filter(s => s.title || s.text || s.image),
      exercises_text: o.exercises_text || '',
      correction_steps: (o.correction_steps_raw || '').trim(),
      video_url: finalVideo,
      quiz: _editorState.quiz.filter(q => q.q && (q.opts || []).length >= 2),
    };
    const btn = e.target.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Publication protégée…'; }
    try {
      if (_editorState.id) {
        await api(`courses/${encodeURIComponent(_editorState.id)}`, 'PUT', payload);
        toast('Cours mis à jour avec succès ✅');
      } else {
        await api('courses', 'POST', payload);
        toast('Cours protégé publié avec succès ✅');
      }
      closeModal();
      await refreshCoursesList(true);
      const mgr = document.getElementById('course-mgr-list');
      if (mgr) mgr.innerHTML = renderCourseManagerList(curUser()?.role === 'admin');
    } catch (err) {
      toast(err?.message || "Impossible d'enregistrer le cours", 'err');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🛡️ Enregistrer & Publier (Protégé)'; }
    }
  };

  window.deleteCourseItem = async function deleteCourseItem(cid, title) {
    if (!confirm(`Supprimer définitivement le cours « ${title} » ?`)) return;
    try {
      await api(`courses/${encodeURIComponent(cid)}`, 'DELETE');
      toast('Cours supprimé');
      await refreshCoursesList(true);
      const mgr = document.getElementById('course-mgr-list');
      if (mgr) mgr.innerHTML = renderCourseManagerList(curUser()?.role === 'admin');
    } catch (err) {
      toast(err?.message || 'Erreur lors de la suppression', 'err');
    }
  };
})();
