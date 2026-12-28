/* Centre l'Excellence — Protected Interactive Course Studio & Anti-Capture Canvas Reader (Adobe DRM Style) */
(function () {
  const COURSE_CATS = [
    { id: 'cours', label: '📖 Cours', color: '#2563eb' },
    { id: 'exercice', label: '✍️ Exercice', color: '#d97706' },
    { id: 'correction', label: '✅ Correction', color: '#16a34a' },
    { id: 'video', label: '🎬 Vidéo Interactive', color: '#9333ea' },
    { id: 'fiche', label: '⚡ Fiche Résumé', color: '#0891b2' },
  ];
  function catMeta(id) {
    return COURSE_CATS.find(c => c.id === id) || COURSE_CATS[0];
  }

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
      const r = await fetch('/api/courses', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } });
      if (r.ok) {
        COURSES_DATA = await r.json();
        if (reRenderHome && typeof currentPage === 'function') {
          const pg = currentPage().pg;
          const box = document.getElementById('home-courses-slot');
          if (pg === 'home' && box) box.innerHTML = renderHomeCoursesInner();
        }
      }
    } catch {}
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
          <p class="sec-sub">Découvrez un aperçu libre ci-dessous. L'accès complet détaillé (pages protégées, exercices, corrections étape par étape et vidéos interactives) est réservé exclusivement aux élèves connectés.</p>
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
          <p style="color:var(--muted);font-size:14px;max-width:560px;margin:0 auto 14px">Nos professeurs publient ici des cours interactifs sécurisés (sans PDF téléchargeable, protégés contre les captures d'écran). Connectez-vous avec votre compte élève pour accéder au contenu détaillé dès sa publication.</p>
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
            <p style="color:var(--muted);font-size:13px;margin:0">Lecture interactive haute sécurité : sans PDF téléchargeable, filigrane nominatif et blocage anti-capture d'écran.</p>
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
          <input value="${esc(_stuQ)}" placeholder="Rechercher un cours, matière…" oninput="setStuCourseFilter('q',this.value)" style="flex:1;min-width:190px;padding:8px 12px;border:1px solid var(--line);border-radius:10px">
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
    if (el) el.innerHTML = renderStudentCoursesInner();
  };

  /* ==================== PROTECTED ANTI-CAPTURE READER (ADOBE DRM CANVAS SHIELD) ==================== */
  let _drmCleanup = null;
  let _wmTimer = null;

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
    const ov = document.getElementById('drm-blackout');
    const msg = document.getElementById('drm-blackout-msg');
    if (!ov) return;
    if (msg && reasonText) msg.textContent = reasonText;
    ov.classList.add('open');
    // Pause any playing HTML5 video during blackout
    const vid = document.getElementById('drm-video-el');
    if (vid && !vid.paused) { try { vid.pause(); } catch {} }
    if (permanentWarn && _reader?.course?.id) {
      reportCaptureAttempt(_reader.course.id, reasonText || 'capture_key');
    }
  }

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
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('Contenu protégé — Centre l\'Excellence'); } catch {}
        showDrmBlackout("Capture d'écran, impression et copie strictement interdites (incident enregistré).", true);
        return false;
      }
      if (ev.key === 'ArrowRight' && _reader?.tab === 'slides') { readerStepSlide(1); }
      else if (ev.key === 'ArrowLeft' && _reader?.tab === 'slides') { readerStepSlide(-1); }
      else if (ev.key === 'Escape') { closeProtectedCourse(); }
    };
    const onKeyUp = ev => {
      if (ev.key === 'PrintScreen' || ev.keyCode === 44) {
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(''); } catch {}
        showDrmBlackout("Tentative de capture d'écran détectée et bloquée (incident enregistré).", true);
      }
    };
    const onBlock = ev => { ev.preventDefault(); return false; };
    const onBlur = () => {
      // Catches Windows Snipping Tool / Win+Shift+S / macOS screen grabber losing window focus!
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

    // Slowly drift floating watermark so it cannot be masked or cropped out
    _wmTimer = setInterval(() => {
      const wm = document.getElementById('drm-float-wm');
      if (wm) {
        const dx = Math.round((Math.random() - 0.5) * 34);
        const dy = Math.round((Math.random() - 0.5) * 28);
        wm.style.transform = `translate(${dx}px, ${dy}px)`;
      }
    }, 3500);

    _drmCleanup = () => {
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
      document.body.classList.remove('course-drm-active');
      if (window.ExcellenceNative && typeof window.ExcellenceNative.setScreenProtected === 'function') {
        try { window.ExcellenceNative.setScreenProtected(false); } catch {}
      }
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

  function wrapCanvasLines(ctx, text, maxW) {
    const out = [];
    const paras = String(text || '').replace(/\r/g, '').split('\n');
    for (const p of paras) {
      if (!p.trim()) { out.push(''); continue; }
      const words = p.split(/\s+/);
      let line = '';
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxW && line) {
          out.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
    }
    return out;
  }

  function paintProtectedCanvas(canvas, { headerTag, title, bodyText, imageUrl, pageLabel, watermark }) {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(680, Math.min(920, (canvas.parentElement?.clientWidth || 820) - 8));
    const padX = 36, innerW = W - padX * 2;
    const ctx = canvas.getContext('2d');
    ctx.font = '16px "Plus Jakarta Sans", "Cairo", sans-serif';
    const lines = wrapCanvasLines(ctx, bodyText || '', innerW);
    const lineH = 26;
    const textH = lines.length * lineH;

    const finalize = loadedImg => {
      let imgDrawW = 0, imgDrawH = 0;
      if (loadedImg && loadedImg.width > 0) {
        const scale = Math.min(innerW / loadedImg.width, 460 / loadedImg.height, 1);
        imgDrawW = Math.round(loadedImg.width * scale);
        imgDrawH = Math.round(loadedImg.height * scale);
      }
      const H = Math.max(420, 128 + textH + (imgDrawH ? imgDrawH + 28 : 0) + 54);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Paper background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      // Top dark navy header bar
      const grad = ctx.createLinearGradient(0, 0, W, 76);
      grad.addColorStop(0, '#0b162c');
      grad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 76);

      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 12px "Plus Jakarta Sans", "Cairo", sans-serif';
      ctx.fillText(headerTag || "CENTRE L'EXCELLENCE · DOCUMENT PROTÉGÉ", padX, 27);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 20px "Plus Jakarta Sans", "Cairo", sans-serif';
      ctx.fillText(String(title || '').slice(0, 72), padX, 56);

      if (pageLabel) {
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        const pw = ctx.measureText(pageLabel).width;
        ctx.fillText(pageLabel, W - padX - pw, 27);
      }

      // Body text (drawn as pixels — impossible to copy/select!)
      let y = 110;
      ctx.fillStyle = '#0f172a';
      ctx.font = '500 16px "Plus Jakarta Sans", "Cairo", sans-serif';
      for (const ln of lines) {
        if (ln) ctx.fillText(ln, padX, y);
        y += lineH;
      }

      // Optional slide diagram/board image painted directly into canvas bitmap (no <img> tag!)
      if (loadedImg && imgDrawW > 0) {
        const ix = Math.round((W - imgDrawW) / 2);
        ctx.drawImage(loadedImg, ix, y + 10, imgDrawW, imgDrawH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.strokeRect(ix, y + 10, imgDrawW, imgDrawH);
      }

      // Footer notice
      ctx.fillStyle = '#64748b';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("🛡️ Lecture sécurisée Centre l'Excellence — Téléchargement, impression et capture strictement interdits", padX, H - 18);

      // BURNT-IN REPEATING DIAGONAL PERSONAL WATERMARK (directly into bitmap pixels!)
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.36);
      ctx.font = '700 13px "Plus Jakarta Sans", monospace';
      ctx.fillStyle = 'rgba(30, 58, 138, 0.13)';
      const wmLine = `🛡️ ${watermark || "Centre l'Excellence"} · PROPRIÉTÉ EXCLUSIVE`;
      const jitterX = Math.round((Math.random() - 0.5) * 30);
      for (let wy = -H; wy <= H; wy += 95) {
        for (let wx = -W; wx <= W; wx += 440) {
          ctx.fillText(wmLine, wx + jitterX + ((wy % 190 === 0) ? 0 : 180), wy);
        }
      }
      ctx.restore();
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

  function extractEmbedVideo(url) {
    const u = String(url || '').trim();
    if (!u) return null;
    if (u.startsWith('data:video/') || /\.(mp4|webm|ogg)(\?|$)/i.test(u)) {
      return { kind: 'html5', src: u };
    }
    // YouTube
    let m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) {
      return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1&disablekb=1&fs=0` };
    }
    // Vimeo
    m = u.match(/vimeo\.com\/(\d+)/);
    if (m) {
      return { kind: 'iframe', src: `https://player.vimeo.com/video/${m[1]}?title=0&byline=0&portrait=0` };
    }
    return { kind: 'html5', src: u };
  }

  window.openProtectedCourse = async function openProtectedCourse(cid) {
    const me = curUser();
    if (!me) { openLoginFloat(); return; }
    try {
      const data = await api(`courses/${encodeURIComponent(cid)}`);
      const c = data.course;
      const slides = c.slides || [];
      const steps = (c.correction_steps && c.correction_steps.length)
        ? c.correction_steps
        : (c.correction_text ? [c.correction_text] : []);
      const defaultTab = slides.length ? 'slides' : ((c.exercises_text || steps.length) ? 'ex' : 'video');
      _reader = {
        course: c,
        watermark: data.watermark || `${me.name} · ${me.email}`,
        canEdit: !!data.can_edit,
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
    ov.innerHTML = `
      <div class="drm-shell" oncontextmenu="return false">
        <div class="drm-topbar">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <span class="drm-shield-badge">🛡️ LECTURE PROTÉGÉE · ANTI-CAPTURE</span>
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
          <div style="margin-left:auto;font-size:11.5px;color:#94a3b8;display:flex;align-items:center;gap:6px">
            <span>🔒 Filigrane : ${esc(_reader.watermark.slice(0, 42))}</span>
          </div>
        </div>
        <div class="drm-stage">
          <div id="drm-float-wm" class="drm-float-wm" aria-hidden="true">${Array(6).fill(`<span>🛡️ ${esc(_reader.watermark)}</span>`).join('')}</div>
          <div id="drm-content" class="drm-content"></div>
        </div>
        <div id="drm-blackout" class="drm-blackout">
          <div class="drm-blackout-box">
            <div style="font-size:48px;margin-bottom:10px">🛡️</div>
            <h3 style="margin:0 0 8px;color:#fff">Protection Anti-Capture Active</h3>
            <p id="drm-blackout-msg" style="color:#cbd5e1;font-size:14px;margin:0 0 18px">Contenu masqué par sécurité (capture d'écran, impression et téléchargement interdits).</p>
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
    const cv = document.getElementById('drm-slide-canvas');
    if (cv) cv.style.transform = `scale(${_reader.zoom})`;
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
    const box = document.getElementById('drm-content');
    if (!box || !_reader) return;
    const c = _reader.course;

    if (_reader.tab === 'slides') {
      const slides = c.slides || [];
      const sl = slides[_reader.slideIdx] || { title: c.title, text: c.preview_text };
      box.innerHTML = `
        <div class="drm-toolbar">
          <button type="button" class="btn sm soft" ${_reader.slideIdx <= 0 ? 'disabled' : ''} onclick="readerStepSlide(-1)">◀ Page préc.</button>
          <span style="color:#fff;font-weight:700;font-size:13.5px">Page ${_reader.slideIdx + 1} / ${Math.max(1, slides.length)}</span>
          <button type="button" class="btn sm soft" ${_reader.slideIdx >= slides.length - 1 ? 'disabled' : ''} onclick="readerStepSlide(1)">Page suiv. ▶</button>
          <div style="margin-left:auto;display:flex;gap:6px;align-items:center">
            <button type="button" class="btn sm ghost" style="color:#fff" onclick="readerZoom(-0.15)">−</button>
            <span id="drm-zoom-lbl" style="color:#cbd5e1;font-size:12px;min-width:38px;text-align:center">${Math.round(_reader.zoom * 100)}%</span>
            <button type="button" class="btn sm ghost" style="color:#fff" onclick="readerZoom(0.15)">+</button>
          </div>
        </div>
        <div class="drm-canvas-wrap">
          <canvas id="drm-slide-canvas" class="drm-canvas" style="transform:scale(${_reader.zoom});transform-origin:top center"></canvas>
        </div>`;
      paintProtectedCanvas(document.getElementById('drm-slide-canvas'), {
        headerTag: `${(c.matiere || '').toUpperCase()} · ${(c.niveau || '').toUpperCase()} · COURS PROTÉGÉ`,
        title: sl.title || c.title,
        bodyText: sl.text || '',
        imageUrl: sl.image || '',
        pageLabel: `Page ${_reader.slideIdx + 1} / ${Math.max(1, slides.length)}`,
        watermark: _reader.watermark,
      });
      return;
    }

    if (_reader.tab === 'ex') {
      const steps = (c.correction_steps && c.correction_steps.length)
        ? c.correction_steps
        : (c.correction_text ? [c.correction_text] : []);
      const revealed = steps.slice(0, _reader.revealedSteps);
      box.innerHTML = `
        <div class="drm-canvas-wrap" style="flex-direction:column;align-items:center;gap:18px">
          ${c.exercises_text ? `<canvas id="drm-ex-canvas" class="drm-canvas"></canvas>` : ''}
          ${steps.length ? `
            <div style="width:100%;max-width:860px;background:rgba(15,23,42,.85);border:1px solid rgba(52,211,153,.35);border-radius:16px;padding:16px">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px">
                <strong style="color:#4ade80;font-size:15px">✅ Correction Interactive (${revealed.length} / ${steps.length} étape${steps.length > 1 ? 's' : ''} révélée${revealed.length > 1 ? 's' : ''})</strong>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  ${revealed.length < steps.length ? `<button type="button" class="btn sm ok" onclick="revealNextCorrStep(false)">👁️ Révéler l'étape ${revealed.length + 1}</button>` : ''}
                  ${revealed.length < steps.length ? `<button type="button" class="btn sm soft" onclick="revealNextCorrStep(true)">Tout révéler</button>` : ''}
                </div>
              </div>
              ${revealed.length
                ? `<canvas id="drm-corr-canvas" class="drm-canvas"></canvas>`
                : `<p style="color:#94a3b8;font-size:13.5px;margin:0">Essayez d'abord de résoudre l'exercice par vous-même, puis cliquez sur « Révéler l'étape 1 » pour afficher la correction protégée pas à pas.</p>`}
            </div>` : ''}
        </div>`;
      if (c.exercises_text) {
        paintProtectedCanvas(document.getElementById('drm-ex-canvas'), {
          headerTag: `${(c.matiere || '').toUpperCase()} · EXERCICES PROTÉGÉS`,
          title: `Exercices — ${c.title}`,
          bodyText: c.exercises_text,
          pageLabel: 'Énoncé',
          watermark: _reader.watermark,
        });
      }
      if (revealed.length) {
        const corrBody = revealed.map((s, idx) => `━━ Étape ${idx + 1} ━━\n${s}`).join('\n\n');
        paintProtectedCanvas(document.getElementById('drm-corr-canvas'), {
          headerTag: `${(c.matiere || '').toUpperCase()} · CORRECTION OFFICIELLE PROTÉGÉE`,
          title: `Correction (${revealed.length}/${steps.length})`,
          bodyText: corrBody,
          pageLabel: 'Corrigé',
          watermark: _reader.watermark,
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
            <div class="drm-video-wm">🛡️ ${esc(_reader.watermark)}</div>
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

    // Wire interactive timestamped pause-and-quiz checkpoints on HTML5 video!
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

  /* ==================== COURSE STUDIO MANAGER (PROF & ADMIN ONLY) ==================== */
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
            <h3 style="margin:0 0 4px">📚 Partage de Cours, Exercices, Corrections & Vidéos Interactives (Protégé)</h3>
            <p style="color:var(--muted);font-size:13px;margin:0">Réservé aux Professeurs et à l'Administration. Aucun PDF téléchargeable : tout est rendu en format protégé anti-capture avec filigrane élève.</p>
          </div>
          <button type="button" class="btn brand" onclick="openCourseEditorModal()">+ Ajouter un cours / vidéo</button>
        </div>
        <div id="course-mgr-list">${renderCourseManagerList(isAdmin)}</div>
      </div>`;
  };

  function renderCourseManagerList(isAdmin) {
    const items = COURSES_DATA.items || [];
    const list = isAdmin ? items : items.filter(c => c.can_edit);
    if (!list.length) {
      return `<div style="text-align:center;padding:28px 14px;color:var(--muted);border:1px dashed var(--line);border-radius:12px">
        Aucun cours publié pour l'instant. Cliquez sur <b>« + Ajouter un cours / vidéo »</b> pour créer votre premier cours interactif protégé !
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
      slides: (cur?.slides && cur.slides.length) ? cur.slides.map(s => ({ ...s })) : [{ title: '1. Introduction', text: '', image: '' }],
      quiz: (cur?.quiz || []).map(q => ({ ...q, opts: [...(q.opts || ['', '', ''])] })),
      video_url: cur?.video_url || '',
    };
    const stepsText = (cur?.correction_steps && cur.correction_steps.length)
      ? cur.correction_steps.join('\n---\n')
      : (cur?.correction_text || '');
    openFloatWindow(cur ? `Modifier le cours : ${cur.title}` : '📚 Nouveau Cours / Vidéo Interactive Protégé', `
      <form id="course-editor-form" class="form-grid" onsubmit="saveCourseEditor(event)">
        <div class="field full"><label>Titre du cours / exercice / vidéo *</label><input name="title" required value="${esc(cur?.title || '')}" placeholder="Ex: Les Suites Numériques — Cours + Exercices corrigés"></div>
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
          <textarea name="preview_text" rows="2" placeholder="Court aperçu affiché sur la page d'accueil pour donner envie...">${esc(cur?.preview_text || '')}</textarea>
          <label style="display:inline-flex;align-items:center;gap:8px;margin-top:6px;font-weight:600;cursor:pointer">
            <input type="checkbox" name="show_on_home" ${(cur?.show_on_home !== false) ? 'checked' : ''} style="width:auto"> Afficher l'aperçu public sur la page d'Accueil
          </label>
        </div>

        <div class="field full" style="background:rgba(37,99,235,.05);border:1px solid rgba(37,99,235,.22);border-radius:14px;padding:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
            <strong style="color:var(--navy)">📖 Pages / Slides Protégées (Canvas anti-capture · Sans PDF)</strong>
            <button type="button" class="btn sm ok" onclick="editorAddSlide()">+ Ajouter une page</button>
          </div>
          <div id="ed-slides-box"></div>
        </div>

        <div class="field full">
          <label>✍️ Exercices d'application (affichés sur Canvas protégé)</label>
          <textarea name="exercises_text" rows="4" placeholder="Écrivez les exercices ici...">${esc(cur?.exercises_text || '')}</textarea>
        </div>
        <div class="field full">
          <label>✅ Correction détaillée étape par étape (séparez chaque étape par --- sur une nouvelle ligne)</label>
          <textarea name="correction_steps_raw" rows="4" placeholder="Étape 1 : Calculer u1 et u2...&#10;---&#10;Étape 2 : Montrer par récurrence...">${esc(stepsText)}</textarea>
        </div>

        <div class="field full" style="background:rgba(147,51,234,.05);border:1px solid rgba(147,51,234,.22);border-radius:14px;padding:14px">
          <strong style="color:var(--navy);display:block;margin-bottom:8px">🎬 Vidéo Interactive & Questions Quiz</strong>
          <div class="form-grid" style="margin-bottom:10px">
            <div class="field full">
              <label>Lien vidéo (YouTube non répertorié / Vimeo / MP4) OU importer un court extrait MP4/WebM (&lt; 3.5 Mo)</label>
              <input id="ed-video-url" name="video_url" value="${esc(cur?.video_url?.startsWith('data:') ? '' : (cur?.video_url || ''))}" placeholder="https://www.youtube.com/watch?v=... ou https://...">
            </div>
            <div class="field full">
              <label class="att-dropzone" style="padding:10px">🎬 <span>Importer un court extrait vidéo (MP4 / WebM max 3.5 Mo — PAS de PDF)</span><input type="file" accept="video/mp4,video/webm" style="display:none" onchange="editorPickVideo(event)"></label>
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
      if (t) sl.title = t.value;
      if (x) sl.text = x.value;
    });
  }
  function renderEditorSlides() {
    const box = document.getElementById('ed-slides-box');
    if (!box || !_editorState) return;
    box.innerHTML = _editorState.slides.map((sl, idx) => `
      <div style="background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong style="font-size:13px">Page ${idx + 1}</strong>
          ${_editorState.slides.length > 1 ? `<button type="button" class="btn sm bad" onclick="editorRemoveSlide(${idx})">✕</button>` : ''}
        </div>
        <input id="ed-sl-t-${idx}" value="${esc(sl.title || '')}" placeholder="Titre de la page (ex: I. Théorème fondamental)" style="width:100%;margin-bottom:8px">
        <textarea id="ed-sl-x-${idx}" rows="3" placeholder="Contenu détaillé de cette page (texte, formules, propriétés)..." style="width:100%;margin-bottom:8px">${esc(sl.text || '')}</textarea>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="btn sm ghost" style="cursor:pointer;margin:0">🖼️ Ajouter schéma / photo tableau (pas de PDF)<input type="file" accept="image/*" style="display:none" onchange="editorPickSlideImg(event,${idx})"></label>
          ${sl.image ? `<span class="chip ok">✓ Image protégée jointe</span> <button type="button" class="btn sm bad" onclick="editorClearSlideImg(${idx})">Retirer</button>` : ''}
        </div>
      </div>`).join('');
  }
  window.editorAddSlide = function editorAddSlide() {
    syncSlidesFromDom();
    _editorState.slides.push({ title: `Page ${_editorState.slides.length + 1}`, text: '', image: '' });
    renderEditorSlides();
  };
  window.editorRemoveSlide = function editorRemoveSlide(idx) {
    syncSlidesFromDom();
    _editorState.slides.splice(idx, 1);
    renderEditorSlides();
  };
  window.editorClearSlideImg = function editorClearSlideImg(idx) {
    syncSlidesFromDom();
    if (_editorState.slides[idx]) _editorState.slides[idx].image = '';
    renderEditorSlides();
  };
  window.editorPickSlideImg = async function editorPickSlideImg(e, idx) {
    syncSlidesFromDom();
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
      toast('Les fichiers PDF sont désactivés pour empêcher le téléchargement. Importez une image ou écrivez le texte.', 'err');
      e.target.value = '';
      return;
    }
    try {
      const att = await compressImageFile(file, 1100, 0.78);
      _editorState.slides[idx].image = att.data;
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
    if (file.size > 3.5 * 1024 * 1024) {
      toast('Extrait trop lourd (max 3.5 Mo). Pour une longue vidéo, collez un lien YouTube non répertorié !', 'err');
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
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🛡️ Enregistrer & Publier (Protégé)'; }
    }
  };

  window.deleteCourseItem = async function deleteCourseItem(cid, title) {
    if (!confirm(`Supprimer définitivement le cours « ${title} » ?`)) return;
    await api(`courses/${encodeURIComponent(cid)}`, 'DELETE');
    toast('Cours supprimé');
    await refreshCoursesList(true);
    const mgr = document.getElementById('course-mgr-list');
    if (mgr) mgr.innerHTML = renderCourseManagerList(curUser()?.role === 'admin');
  };
})();
