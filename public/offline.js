/* Centre l'Excellence — Offline-First IndexedDB Cache & Auto-Sync Outbox Engine */
(function () {
  const DB_NAME = 'ce_offline_v1';
  const DB_VER = 1;
  const STORE_CACHE = 'api_cache';
  const STORE_OUTBOX = 'outbox';
  const USER_KEY = 'ce_user_cache_v1';
  const LS_CACHE_KEY = 'ce_offline_cache_fb_v1';
  const LS_OUTBOX_KEY = 'ce_offline_outbox_fb_v1';
  const MAX_CACHE_ENTRIES = 180;

  let _db = null;
  let _dbPromise = null;
  let _lsFallback = false;
  let _isOnline = (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') ? navigator.onLine : true;
  let _syncing = false;
  let _pendingCount = 0;
  let _lastSyncOkAt = 0;
  let _offlineToastShown = false;
  let _probing = false;
  let _barTimer = null;

  function curUser() {
    try { return (typeof U !== 'undefined' && U) ? U : (window.U || null); } catch { return window.U || null; }
  }
  function currentScope() {
    const u = curUser();
    return (u && u.id) ? String(u.id) : 'anon';
  }
  function isPublicPath(path) {
    const p = String(path || '').split('?')[0].replace(/^\/+/, '');
    return p === 'public' || p === 'courses' || p === 'stats/live';
  }
  function cacheKey(path, scope) {
    return `${scope}:${String(path || '').replace(/^\/+/, '')}`;
  }
  function safeToast(msg, type = 'ok') {
    if (typeof window.toast === 'function') window.toast(msg, type);
  }
  function lsRead(k, fb) {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch { return fb; }
  }
  function lsWrite(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  }

  function openDb() {
    if (_dbPromise) return _dbPromise;
    if (typeof indexedDB === 'undefined') {
      _lsFallback = true;
      _dbPromise = Promise.resolve(null);
      return _dbPromise;
    }
    _dbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_CACHE)) {
            db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
            db.createObjectStore(STORE_OUTBOX, { keyPath: 'qid' });
          }
        };
        req.onsuccess = () => { _db = req.result; resolve(_db); };
        req.onerror = () => { _lsFallback = true; resolve(null); };
      } catch {
        _lsFallback = true;
        resolve(null);
      }
    });
    return _dbPromise;
  }

  async function idbGet(storeName, key) {
    const db = await openDb();
    if (!db || _lsFallback) {
      const m = lsRead(storeName === STORE_CACHE ? LS_CACHE_KEY : LS_OUTBOX_KEY, {});
      return m[key] || null;
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const rq = tx.objectStore(storeName).get(key);
        rq.onsuccess = () => resolve(rq.result || null);
        rq.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  async function idbPut(storeName, val) {
    const db = await openDb();
    if (!db || _lsFallback) {
      const lk = storeName === STORE_CACHE ? LS_CACHE_KEY : LS_OUTBOX_KEY;
      const pk = storeName === STORE_CACHE ? 'key' : 'qid';
      const m = lsRead(lk, {});
      m[val[pk]] = val;
      lsWrite(lk, m);
      return true;
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(val);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch { resolve(false); }
    });
  }
  async function idbDel(storeName, key) {
    const db = await openDb();
    if (!db || _lsFallback) {
      const lk = storeName === STORE_CACHE ? LS_CACHE_KEY : LS_OUTBOX_KEY;
      const m = lsRead(lk, {});
      delete m[key];
      lsWrite(lk, m);
      return true;
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch { resolve(false); }
    });
  }
  async function idbAll(storeName) {
    const db = await openDb();
    if (!db || _lsFallback) {
      const m = lsRead(storeName === STORE_CACHE ? LS_CACHE_KEY : LS_OUTBOX_KEY, {});
      return Object.values(m);
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const rq = tx.objectStore(storeName).getAll();
        rq.onsuccess = () => resolve(Array.isArray(rq.result) ? rq.result : []);
        rq.onerror = () => resolve([]);
      } catch { resolve([]); }
    });
  }

  function saveUser(u) {
    try {
      if (!u || !u.id) { localStorage.removeItem(USER_KEY); return; }
      const slim = {
        id: u.id, email: u.email, name: u.name, role: u.role, teacher_id: u.teacher_id || null,
        blocked: !!u.blocked, phone: u.phone || '', is_owner: !!u.is_owner,
        phone_verified: !!u.phone_verified, cin: u.cin || '',
        has_cin_photo: !!u.has_cin_photo, has_cin_back: !!u.has_cin_back,
        cin_status: u.cin_status || '', needs_kyc: !!u.needs_kyc,
        payment_suspended: !!u.payment_suspended, payment_alert_3d: !!u.payment_alert_3d,
        payment_credit: +u.payment_credit || 0, payment_deadline: u.payment_deadline || null,
        avatar: u.avatar || '',
      };
      localStorage.setItem(USER_KEY, JSON.stringify(slim));
    } catch {}
  }
  function loadUser() {
    try {
      const u = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
      return (u && u.id && u.role) ? u : null;
    } catch { return null; }
  }

  async function cacheGet(path, allowPublicFallback = true) {
    const cleanP = String(path || '').replace(/^\/+/, '');
    const scope = currentScope();
    const hit = await idbGet(STORE_CACHE, cacheKey(cleanP, scope));
    if (hit && hit.data !== undefined) return hit.data;
    if (allowPublicFallback && scope !== 'public') {
      const pubHit = await idbGet(STORE_CACHE, cacheKey(cleanP, 'public'));
      if (pubHit && pubHit.data !== undefined) return pubHit.data;
    }
    return null;
  }

  async function cacheSet(path, data) {
    if (data === undefined || data === null) return;
    const cleanP = String(path || '').replace(/^\/+/, '');
    const scope = isPublicPath(cleanP) ? 'public' : currentScope();
    const entry = {
      key: cacheKey(cleanP, scope),
      uid: scope,
      path: cleanP,
      data,
      savedAt: Date.now(),
    };
    await idbPut(STORE_CACHE, entry);
    // Keep cache compact (evict oldest entries beyond MAX_CACHE_ENTRIES)
    try {
      const all = await idbAll(STORE_CACHE);
      if (all.length > MAX_CACHE_ENTRIES) {
        all.sort((a, b) => (a.savedAt || 0) - (b.savedAt || 0));
        const drop = all.slice(0, all.length - MAX_CACHE_ENTRIES);
        for (const it of drop) await idbDel(STORE_CACHE, it.key);
      }
    } catch {}
  }

  async function clearPrivateData(uid) {
    try { localStorage.removeItem(USER_KEY); } catch {}
    const caches = await idbAll(STORE_CACHE);
    for (const c of caches) {
      if (c.uid !== 'public') await idbDel(STORE_CACHE, c.key);
    }
    if (uid) {
      const box = await idbAll(STORE_OUTBOX);
      for (const q of box) {
        if (q.uid === uid) await idbDel(STORE_OUTBOX, q.qid);
      }
    }
    await refreshPendingCount();
    renderBar();
  }

  const ONLINE_ONLY_PREFIXES = [
    'login', 'logout', 'signup', 'password', 'reset/', 'verify/', 'call/',
    'backup/', 'courses/import-doc', 'push/', 'fcm/', 'ping', 'upload',
    'messaging/test', 'sheets/sync', 'admin/users/create',
  ];
  const QUEUEABLE_PREFIXES = [
    'chat', 'chat/read', 'groups/', 'prof/session', 'prof/attendance',
    'prof/request_session', 'c/', 'act/', 'site', 'orders', 'messages',
    'gifts/claim', 'account/avatar', 'courses', 'notifications/', 'sync-resolved',
  ];

  function isQueueableWrite(path, method) {
    const m = String(method || 'GET').toUpperCase();
    if (!['POST', 'PUT', 'DELETE'].includes(m)) return false;
    const p = String(path || '').split('?')[0].replace(/^\/+/, '');
    if (ONLINE_ONLY_PREFIXES.some(pref => p === pref || p.startsWith(pref))) return false;
    return QUEUEABLE_PREFIXES.some(pref => p === pref || p.startsWith(pref));
  }

  async function getOutboxItems() {
    const scope = currentScope();
    const all = await idbAll(STORE_OUTBOX);
    return all
      .filter(it => it && (it.uid === scope || it.uid === 'anon'))
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }
  async function getOutboxCount() {
    return (await getOutboxItems()).length;
  }
  async function refreshPendingCount() {
    _pendingCount = await getOutboxCount();
    return _pendingCount;
  }

  function registerBgSync() {
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      navigator.serviceWorker.ready
        .then(reg => reg.sync && reg.sync.register('ce-outbox-sync'))
        .catch(() => {});
    }
  }

  async function enqueue(path, method, body, label = '') {
    const qid = `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const item = {
      qid,
      uid: currentScope(),
      path: String(path || '').replace(/^\/+/, ''),
      method: String(method || 'POST').toUpperCase(),
      body: body === undefined ? null : body,
      label: label || path,
      createdAt: Date.now(),
      retries: 0,
    };
    await idbPut(STORE_OUTBOX, item);
    await refreshPendingCount();
    registerBgSync();
    renderBar();
    return { ok: 1, _offline_queued: true, _qid: qid };
  }

  function renderBar() {
    const el = document.getElementById('offline-bar');
    if (!el) return;
    const justSynced = _isOnline && !_syncing && _pendingCount === 0 && (Date.now() - _lastSyncOkAt < 3800);
    if (_isOnline && !_syncing && _pendingCount === 0 && !justSynced) {
      el.className = '';
      el.innerHTML = '';
      return;
    }
    if (_syncing) {
      el.className = 'offline-bar syncing';
      el.innerHTML = `<span>🔄 Synchronisation en cours (${_pendingCount})…</span>`;
      return;
    }
    if (!_isOnline) {
      const pend = _pendingCount > 0 ? ` · <b>${_pendingCount} en attente</b>` : '';
      el.className = 'offline-bar offline';
      el.innerHTML = `<span>📴 Mode Hors Ligne — Données locales disponibles${pend}</span><button type="button" onclick="OfflineSync.probeAndSync(true)">↻ Tester</button>`;
      return;
    }
    if (_pendingCount > 0) {
      el.className = 'offline-bar pending';
      el.innerHTML = `<span>⏳ ${_pendingCount} action(s) en attente de synchronisation</span><button type="button" onclick="OfflineSync.flushOutbox(true)">↻ Synchroniser</button>`;
      return;
    }
    if (justSynced) {
      el.className = 'offline-bar synced';
      el.innerHTML = `<span>✅ Connexion rétablie — Tout est synchronisé !</span>`;
      if (_barTimer) clearTimeout(_barTimer);
      _barTimer = setTimeout(renderBar, 4000);
    }
  }

  function setOnlineState(online) {
    const next = !!online;
    const changed = (next !== _isOnline);
    _isOnline = next;
    if (!next && changed) {
      _offlineToastShown = false;
    }
    if (next && !changed) {
      renderBar();
      return;
    }
    renderBar();
    if (next && changed) {
      _offlineToastShown = false;
      setTimeout(() => { flushOutbox(true); }, 250);
    }
  }

  function notifyOfflineReadOnce() {
    if (_offlineToastShown) return;
    _offlineToastShown = true;
    safeToast('📴 Mode hors ligne — affichage des données en cache', 'ok');
  }

  async function flushOutbox(announce = true) {
    if (_syncing) return;
    const items = await getOutboxItems();
    _pendingCount = items.length;
    if (!items.length) {
      renderBar();
      if (_isOnline && typeof window.syncResolvedToServer === 'function') {
        try { await window.syncResolvedToServer(); } catch {}
      }
      return;
    }
    _syncing = true;
    renderBar();
    let synced = 0;
    let stopOffline = false;
    for (const item of items) {
      try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 18000);
        const r = await fetch('/api/' + item.path, {
          method: item.method,
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: item.body != null ? JSON.stringify(item.body) : undefined,
          signal: ctrl.signal,
        });
        clearTimeout(tid);
        if (r.ok) {
          await idbDel(STORE_OUTBOX, item.qid);
          synced++;
          continue;
        }
        if (r.status === 401) {
          safeToast('Session expirée — reconnectez-vous pour synchroniser vos actions', 'err');
          break;
        }
        if (r.status >= 400 && r.status < 500) {
          const d = await r.json().catch(() => ({}));
          await idbDel(STORE_OUTBOX, item.qid);
          safeToast(d.error || `Action refusée (${item.label})`, 'err');
          continue;
        }
        // 5xx -> retry later
        item.retries = (item.retries || 0) + 1;
        await idbPut(STORE_OUTBOX, item);
        stopOffline = true;
        break;
      } catch {
        item.retries = (item.retries || 0) + 1;
        await idbPut(STORE_OUTBOX, item);
        stopOffline = true;
        break;
      }
    }
    _syncing = false;
    await refreshPendingCount();
    if (stopOffline) {
      _isOnline = false;
      renderBar();
      return;
    }
    _isOnline = true;
    if (typeof window.syncResolvedToServer === 'function') {
      try { await window.syncResolvedToServer(); } catch {}
    }
    if (synced > 0) {
      _lastSyncOkAt = Date.now();
      if (announce) safeToast(`✅ ${synced} action(s) synchronisée(s) avec succès !`, 'ok');
      if (typeof window.refreshActiveViewAfterSync === 'function') {
        try { window.refreshActiveViewAfterSync(); } catch {}
      }
    }
    renderBar();
  }

  async function probeAndSync(announce = false) {
    if (_probing) return _isOnline;
    _probing = true;
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 4000);
      const r = await fetch('/manifest.json?_chk=' + Date.now(), { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(tid);
      if (r.ok) {
        const wasOff = !_isOnline;
        _isOnline = true;
        await refreshPendingCount();
        if (wasOff || _pendingCount > 0) {
          await flushOutbox(announce || wasOff);
          if (wasOff && _pendingCount === 0 && typeof window.refreshActiveViewAfterSync === 'function') {
            _lastSyncOkAt = Date.now();
            try { window.refreshActiveViewAfterSync(); } catch {}
          }
        }
        renderBar();
        return true;
      }
    } catch {} finally {
      _probing = false;
    }
    _isOnline = false;
    renderBar();
    return false;
  }

  let _prewarmedFor = '';
  async function prewarmUserCache(force = false) {
    if (!_isOnline) return;
    const u = curUser();
    const key = u ? `${u.id}:${u.role}` : 'anon';
    if (!force && _prewarmedFor === key) return;
    _prewarmedFor = key;
    const getSave = async p => {
      try {
        const r = await fetch('/api/' + p, { credentials: 'same-origin', headers: { 'Accept': 'application/json' } });
        if (r.ok) {
          const d = await r.json();
          await cacheSet(p, d);
        }
      } catch {}
    };
    await getSave('courses');
    if (!u) return;
    if (u.role === 'client') {
      await getSave('my');
      await getSave('student/portal');
      await getSave('chat');
      await getSave('groups');
    } else if (u.role === 'prof') {
      const mth = (typeof month !== 'undefined' && month) ? month : new Date().toISOString().slice(0, 7);
      await getSave(`prof/dashboard?month=${encodeURIComponent(mth)}`);
      await getSave('chat');
      await getSave('groups');
    } else if (u.role === 'admin') {
      await getSave('admin/all');
    }
  }

  // Connectivity & Lifecycle listeners
  window.addEventListener('online', () => probeAndSync(true));
  window.addEventListener('offline', () => setOnlineState(false));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (!_isOnline || _pendingCount > 0)) probeAndSync(false);
  });
  window.__onNativeNetworkChange = online => {
    if (online) probeAndSync(true);
    else setOnlineState(false);
  };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.type === 'RUN_OFFLINE_SYNC') probeAndSync(true);
    });
  }
  setInterval(() => {
    if (!_isOnline || _pendingCount > 0) probeAndSync(false);
  }, 15000);

  // Initial state check
  if (window.ExcellenceNative && typeof window.ExcellenceNative.isOnline === 'function') {
    try { _isOnline = !!window.ExcellenceNative.isOnline(); } catch {}
  }
  refreshPendingCount().then(() => renderBar());

  window.OfflineSync = {
    get isOnline() { return _isOnline; },
    get pendingCount() { return _pendingCount; },
    saveUser,
    loadUser,
    clearPrivateData,
    cacheGet,
    cacheSet,
    isQueueableWrite,
    enqueue,
    getOutboxItems,
    getOutboxCount,
    flushOutbox,
    probeAndSync,
    prewarmUserCache,
    setOnlineState,
    notifyOfflineReadOnce,
    renderBar,
  };
})();
