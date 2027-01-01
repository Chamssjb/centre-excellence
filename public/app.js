/* Centre l'Excellence — Premium PWA Web App with Floating Windows & Phone/PC Mode */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jse = s => esc(JSON.stringify(String(s ?? '')));
const safeUrl = u => {
  const s = String(u ?? '').trim();
  if (!s) return '';
  if (/^data:(image\/(png|jpeg|jpg|webp|gif)|application\/pdf);base64,/i.test(s)) return s;
  if (/^(\/(?!\/)|https?:\/\/)/i.test(s)) return s;
  return '';
};
const fmt = n => (+n || 0).toFixed(3) + ' DT';
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const sum = a => a.reduce((s, x) => s + (+x.amount || 0), 0);

// Crisp Lucide-style SVG icons
const IC = {
  home: '<svg class="ic" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  book: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  cart: '<svg class="ic" viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
  bell: '<svg class="ic" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  pin: '<svg class="ic" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  phone: '<svg class="ic" viewBox="0 0 24 24"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
  pc: '<svg class="ic" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
  call: '<svg class="ic" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  mail: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
  clock: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  search: '<svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  x: '<svg class="ic" viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  check: '<svg class="ic" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
  arrow: '<svg class="ic" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
  user: '<svg class="ic" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  logout: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  dash: '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
  users: '<svg class="ic" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  cal: '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  wallet: '<svg class="ic" viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
  gear: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>',
  file: '<svg class="ic" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
  award: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>',
  print: '<svg class="ic" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
  dl: '<svg class="ic" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  msg: '<svg class="ic" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  gift: '<svg class="ic" viewBox="0 0 24 24"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>',
  game: '<svg class="ic" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/></svg>',
  moon: '<svg class="ic" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  sun: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
  sheet: '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
  send: '<svg class="ic" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
  eye: '<svg class="ic" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  clip: '<svg class="ic" viewBox="0 0 24 24"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
  img: '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
  activity: '<svg class="ic" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
  shield: '<svg class="ic" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>',
  help: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
};

// App State
let S = {}, P = [], PROGS = [], TIPS = [], TESTIS = [], FAQS = [], STATS = {}, U = null, VAPID_PUB = '';
let LIVE = { online_count: 1, views_total: 0, views_today: 0, unique_today: 0, product_views: {}, online_users: [], by_page: [], by_day: [] };
let PENDING_ATT = { chat: null, adminChat: null, contact: null, reg: null };
let NOTIFS = { items: [], unread: 0 }, notifOpen = false, cartOpen = false;
let cart = JSON.parse(localStorage.getItem('cart') || '{}');
let A = {}, atab = 'dash', tsel = '', month = today().slice(0, 7);
let PORTAL = null, stab = 'emp', chatTimer = null, adminChatThread = '', presenceTimer = null;
let sesTab = 'live', sesFilter = 'month', absEleveFilter = 'all', absEleveQ = '';
let finFilter = 'all', finQ = '';
let ttView = 'grid', ttLevel = 'Tous', ttWeekOffset = 0, ttMonthStr = today().slice(0, 7);
let usrQ = '', tutoStep = 0, _actBusy = {}, pendingInscription = false, inscAuthMode = 'signup', adminBranchSel = '', selectedChildId = '', adminAvailRoom = '', callLogFilter = 'all';
let VERIFY_STATE = {
  email: { val: '', token: '', challenge: '', demoCode: '', pending: false },
  phone: { val: '', token: '', challenge: '', demoCode: '', pending: false },
};
function resetVerifyState() {
  VERIFY_STATE = {
    email: { val: '', token: '', challenge: '', demoCode: '', pending: false },
    phone: { val: '', token: '', challenge: '', demoCode: '', pending: false },
  };
}
function isValidNameClient(v) { return /^[A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF' -]{2,60}$/.test(String(v || '').trim()); }
function isValidEmailClient(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim().toLowerCase()); }
function normPhoneClient(v) {
  let d = String(v || '').trim().replace(/[^0-9+]/g, '');
  if (d.startsWith('00216')) d = '+216' + d.slice(5);
  else if (d.startsWith('216') && d.length === 11) d = '+' + d;
  else if (d.length === 8 && '24579'.includes(d[0])) d = '+216' + d;
  return d;
}
function isValidPhoneClient(v) {
  const p = normPhoneClient(v);
  return /^\+216[24579]\d{7}$/.test(p) || /^\+?\d{8,15}$/.test(p);
}
function isVerifiedFor(kind, val) {
  const st = VERIFY_STATE[kind];
  if (!st || !st.token) return false;
  const nv = kind === 'email' ? String(val || '').trim().toLowerCase() : normPhoneClient(val);
  return st.val === nv;
}
function renderVerifyBox(kind, prefix) {
  const box = document.getElementById(`${prefix}-${kind}-vbox`);
  const inp = document.getElementById(`${prefix}-${kind}-inp`);
  if (!box || !inp) return;
  const val = inp.value.trim();
  const st = VERIFY_STATE[kind];
  if (isVerifiedFor(kind, val)) {
    box.innerHTML = `<span class="chip ok" style="margin-top:6px">${IC.check} ${kind === 'email' ? 'Email vérifié' : 'Numéro vérifié'}</span>`;
    return;
  }
  if (st.pending && st.val === (kind === 'email' ? val.toLowerCase() : normPhoneClient(val))) {
    box.innerHTML = `
      <div class="verify-otp-box">
        ${st.sent
          ? `<div style="font-size:12.5px;color:var(--ok);font-weight:700;margin-bottom:6px">✓ Code envoyé ${kind === 'email' ? 'à votre adresse email' : 'par SMS sur votre numéro'} ! Vérifiez votre ${kind === 'email' ? 'boîte de réception (ou spams)' : 'téléphone'}.</div>`
          : `<div style="font-size:12px;color:var(--muted);margin-bottom:6px">Mode démo (${kind === 'email' ? 'SMTP' : 'SMS'} non configuré) — Code : <b style="color:var(--brand);letter-spacing:2px;font-size:14px">${esc(st.demoCode)}</b> <button type="button" class="btn sm ghost" style="padding:2px 7px;font-size:11px;margin-left:4px" onclick="document.getElementById('${prefix}-${kind}-code').value=${jse(st.demoCode)}">Remplir</button></div>`}
        <div style="display:flex;gap:6px">
          <input id="${prefix}-${kind}-code" maxlength="6" placeholder="Code à 6 chiffres" style="flex:1;padding:7px 10px">
          <button type="button" class="btn sm ok" onclick="confirmVerifyCode(${jse(kind)},${jse(prefix)})">Confirmer</button>
        </div>
      </div>`;
    return;
  }
  box.innerHTML = `<div style="font-size:11.5px;color:var(--muted);margin-top:4px">Cliquez sur <b>Vérifier</b> pour valider ${kind === 'email' ? 'votre email' : 'votre numéro'}.</div>`;
}
function onVerifyInputChange(kind, prefix, val) {
  const nv = kind === 'email' ? String(val || '').trim().toLowerCase() : normPhoneClient(val);
  if (VERIFY_STATE[kind].val !== nv) {
    VERIFY_STATE[kind] = { val: '', token: '', challenge: '', demoCode: '', pending: false };
  }
  renderVerifyBox(kind, prefix);
}
async function sendVerifyCode(kind, prefix) {
  const inp = document.getElementById(`${prefix}-${kind}-inp`);
  if (!inp) return;
  const val = inp.value.trim();
  if (kind === 'email' && !isValidEmailClient(val)) { toast('Adresse email invalide (ex: nom@domaine.com)', 'err'); inp.focus(); return; }
  if (kind === 'phone' && !isValidPhoneClient(val)) { toast('Numéro invalide (ex: 22 123 456 ou +216 55 123 456)', 'err'); inp.focus(); return; }
  const res = await api('verify/send', 'POST', { kind, value: val });
  VERIFY_STATE[kind] = { val: res.normalized, token: '', challenge: res.challenge, demoCode: res.demo_code || '', sent: !!res.sent, pending: true };
  renderVerifyBox(kind, prefix);
  toast(res.sent ? `Code envoyé ${kind === 'email' ? 'sur votre email' : 'par SMS'} !` : `Code généré en mode démo (${kind === 'email' ? 'SMTP' : 'SMS'} non configuré)`);
}
async function confirmVerifyCode(kind, prefix) {
  const inp = document.getElementById(`${prefix}-${kind}-inp`);
  const codeInp = document.getElementById(`${prefix}-${kind}-code`);
  if (!inp || !codeInp) return;
  const code = codeInp.value.trim();
  if (code.length !== 6) { toast('Entrez le code à 6 chiffres', 'err'); return; }
  const res = await api('verify/check', 'POST', { kind, value: inp.value.trim(), code, challenge: VERIFY_STATE[kind].challenge });
  VERIFY_STATE[kind] = { val: res.normalized, token: res.token, challenge: '', demoCode: '', pending: false };
  renderVerifyBox(kind, prefix);
  toast(kind === 'email' ? 'Email vérifié avec succès !' : 'Numéro vérifié avec succès !');
}
function verifyFieldHtml(kind, prefix, name, label, defaultVal, placeholder, useSelf = true) {
  const isMail = kind === 'email';
  const val = defaultVal || (useSelf ? (isMail ? (U?.email || '') : (U?.phone || '')) : '');
  const needVerify = isMail ? !!S?.require_email_verify : (S?.require_phone_verify !== false);
  if (!needVerify) {
    const cleanLabel = String(label || '').replace(/\s*\(vérification requise\)/i, '');
    return `<div class="field ${isMail ? 'full' : ''}">
      <label>${cleanLabel}</label>
      <input id="${prefix}-${kind}-inp" type="${isMail ? 'email' : 'tel'}" name="${name}" required value="${esc(val)}" placeholder="${esc(placeholder)}">
    </div>`;
  }
  return `<div class="field ${isMail ? 'full' : ''}">
    <label>${label}</label>
    <div style="display:flex;gap:6px">
      <input id="${prefix}-${kind}-inp" type="${isMail ? 'email' : 'tel'}" name="${name}" required value="${esc(val)}" placeholder="${esc(placeholder)}" oninput="onVerifyInputChange(${jse(kind)},${jse(prefix)},this.value)" style="flex:1">
      <button type="button" class="btn sm soft" onclick="sendVerifyCode(${jse(kind)},${jse(prefix)})">Vérifier</button>
    </div>
    <div id="${prefix}-${kind}-vbox"><div style="font-size:11.5px;color:var(--muted);margin-top:4px">Vérification ${isMail ? 'Email' : 'SMS'} obligatoire avant l'envoi.</div></div>
  </div>`;
}
function validateRegPayload(o, matieres) {
  if (!isValidNameClient(o.nom)) { toast("Nom de l'élève invalide (lettres uniquement, 2+ caractères)", 'err'); return false; }
  if (o.prenom && !isValidNameClient(o.prenom)) { toast("Prénom invalide (lettres uniquement, 2+ caractères)", 'err'); return false; }
  if (o.parent && !isValidNameClient(o.parent)) { toast("Nom du parent invalide (lettres uniquement, 2+ caractères)", 'err'); return false; }
  if (o.naissance && (o.naissance > today() || o.naissance < '1990-01-01')) { toast("Date de naissance invalide", 'err'); return false; }
  if (!o.niveau) { toast('Veuillez choisir un niveau / branche', 'err'); return false; }
  if (!matieres) { toast('Veuillez sélectionner au moins une matière', 'err'); return false; }
  if (!isValidPhoneClient(o.tel)) { toast('Numéro de téléphone invalide (ex: 22 123 456)', 'err'); return false; }
  const em = (o.email || U?.email || '').trim();
  if (!isValidEmailClient(em)) { toast('Adresse email invalide', 'err'); return false; }
  if (!(U && U.role === 'admin')) {
    if (S?.require_phone_verify !== false && !isVerifiedFor('phone', o.tel)) { toast('Veuillez vérifier votre numéro par SMS (bouton Vérifier)', 'err'); return false; }
    if (S?.require_email_verify && !isVerifiedFor('email', em)) { toast('Veuillez vérifier votre adresse email (bouton Vérifier)', 'err'); return false; }
  }
  return true;
}

const LEVEL_GROUPS = [
  { group: 'École (Primaire)', items: ['1ère Primaire', '2ème Primaire', '3ème Primaire', '4ème Primaire', '5ème Primaire', '6ème Primaire'] },
  { group: 'Collège', items: ['7ème Année', '8ème Année', '9ème Année'] },
  { group: 'Lycée', items: ['1ère Secondaire', '2ème Secondaire', '3ème Secondaire'] },
  { group: 'Baccalauréat', items: ['Bac Maths', 'Bac Sciences Exp.', 'Bac Technique', 'Bac Éco & Gestion', 'Bac Informatique', 'Bac Lettres'] },
  { group: 'Langues', items: ['Langues — Débutant', 'Langues — Intermédiaire', 'Langues — Avancé'] },
];
const SUBJECT_CHOICES = [
  'Mathématiques', 'Physique-Chimie', 'Sciences (SVT)', 'Informatique',
  'Économie & Gestion', 'Technique', 'Éveil / Soutien Primaire', 'Histoire-Géo', 'Philosophie',
  'Français', 'Anglais', 'Arabe', 'Allemand', 'Espagnol', 'Italien',
];
function getBranchSubjectsMap() {
  if (S && S.branch_subjects && typeof S.branch_subjects === 'object' && Object.keys(S.branch_subjects).length) {
    return S.branch_subjects;
  }
  const fb = {};
  LEVEL_GROUPS.forEach(g => g.items.forEach(it => { fb[it] = SUBJECT_CHOICES; }));
  return fb;
}
function levelSelectOptionsHtml(selected = '') {
  const bsMap = getBranchSubjectsMap();
  const known = new Set();
  let html = `<option value="">— Choisir une branche / niveau (obligatoire) —</option>`;
  LEVEL_GROUPS.forEach(g => {
    const items = g.items.filter(it => it in bsMap || !Object.keys(bsMap).length);
    if (!items.length) return;
    items.forEach(it => known.add(it));
    html += `<optgroup label="${esc(g.group)}">${items.map(it => `<option value="${esc(it)}" ${it === selected ? 'selected' : ''}>${esc(it)}</option>`).join('')}</optgroup>`;
  });
  const extras = Object.keys(bsMap).filter(k => !known.has(k));
  if (extras.length) {
    html += `<optgroup label="Autres branches (Admin)">${extras.map(it => `<option value="${esc(it)}" ${it === selected ? 'selected' : ''}>${esc(it)}</option>`).join('')}</optgroup>`;
  }
  return html;
}
function subjectCheckboxesHtml(preselected = '', niveau = '') {
  if (!niveau) {
    return `<div style="padding:10px 12px;border-radius:10px;border:1px dashed var(--line);color:var(--muted);font-size:13px">Choisissez d'abord un niveau / branche ci-dessus pour afficher ses matières.</div>`;
  }
  const bsMap = getBranchSubjectsMap();
  const list = bsMap[niveau] || SUBJECT_CHOICES;
  const pre = String(preselected || '').toLowerCase();
  return `<div class="subj-checks">${list.map(s => {
    const chk = pre && pre.includes(s.toLowerCase().split(' ')[0]) ? 'checked' : '';
    return `<label class="subj-pill"><input type="checkbox" name="matiere_opt" value="${esc(s)}" ${chk}><span>${esc(s)}</span></label>`;
  }).join('')}</div>`;
}
function onBranchLevelChange(sel, boxId, preselected = '') {
  const box = document.getElementById(boxId);
  if (box) box.innerHTML = subjectCheckboxesHtml(preselected, sel.value);
}
function collectCheckedSubjects(form) {
  return [...form.querySelectorAll('input[name="matiere_opt"]:checked')].map(el => el.value).join(', ');
}
let guestId = localStorage.getItem('ce_guest') || ('g-' + Math.random().toString(36).slice(2, 8));
localStorage.setItem('ce_guest', guestId);

// ==================== PERSISTENT STATE RECONCILIATION (Prevents Serverless Reset) ====================
function getResolvedStore() {
  try {
    const raw = JSON.parse(localStorage.getItem('ce_resolved_v1') || '{}');
    return {
      read_notifs: Array.isArray(raw.read_notifs) ? raw.read_notifs : [],
      deleted_notifs: Array.isArray(raw.deleted_notifs) ? raw.deleted_notifs : [],
      resolved_docs: raw.resolved_docs && typeof raw.resolved_docs === 'object' ? raw.resolved_docs : {},
      deleted_docs: raw.deleted_docs && typeof raw.deleted_docs === 'object' ? raw.deleted_docs : {},
      read_chats: raw.read_chats && typeof raw.read_chats === 'object' && !Array.isArray(raw.read_chats) ? raw.read_chats : {},
      read_chat_ids: Array.isArray(raw.read_chat_ids) ? raw.read_chat_ids : [],
      sent_chats: Array.isArray(raw.sent_chats) ? raw.sent_chats : [],
      blocked_users: raw.blocked_users && typeof raw.blocked_users === 'object' ? raw.blocked_users : {},
    };
  } catch {
    return { read_notifs: [], read_sigs: [], deleted_notifs: [], resolved_docs: {}, deleted_docs: {}, read_chats: {}, read_chat_ids: [], sent_chats: [], blocked_users: {} };
  }
}
function saveResolvedStore(st) {
  try { localStorage.setItem('ce_resolved_v1', JSON.stringify(st)); } catch {}
}
function rememberReadNotif(ids, items = []) {
  const st = getResolvedStore();
  st.read_sigs = st.read_sigs || [];
  const idList = Array.isArray(ids) ? ids : [ids];
  idList.forEach(id => { if (id && !st.read_notifs.includes(id)) st.read_notifs.push(id); });
  (items || []).forEach(n => {
    if (n && n.title) {
      const sig = n.title + '|' + (n.body || '');
      if (!st.read_sigs.includes(sig)) st.read_sigs.push(sig);
    }
  });
  st.read_notifs = st.read_notifs.slice(-200);
  st.read_sigs = st.read_sigs.slice(-200);
  saveResolvedStore(st);
}
function rememberDeletedNotif(ids) {
  const st = getResolvedStore();
  (Array.isArray(ids) ? ids : [ids]).forEach(id => { if (id && !st.deleted_notifs.includes(id)) st.deleted_notifs.push(id); });
  st.deleted_notifs = st.deleted_notifs.slice(-200);
  saveResolvedStore(st);
}
function rememberResolvedDoc(kind, id, status) {
  if (!kind || !id || !status) return;
  const st = getResolvedStore();
  st.resolved_docs[kind] = st.resolved_docs[kind] || {};
  st.resolved_docs[kind][id] = status;
  saveResolvedStore(st);
}
function rememberDeletedDoc(kind, id) {
  if (!kind || !id) return;
  const st = getResolvedStore();
  st.deleted_docs[kind] = st.deleted_docs[kind] || [];
  if (!st.deleted_docs[kind].includes(id)) st.deleted_docs[kind].push(id);
  saveResolvedStore(st);
}
function rememberReadChat(threadId, msgIds = []) {
  if (!threadId) return;
  const st = getResolvedStore();
  st.read_chats = st.read_chats && !Array.isArray(st.read_chats) ? st.read_chats : {};
  st.read_chats[threadId] = new Date(Date.now() + 60000).toISOString().slice(0, 19).replace('T', ' ');
  st.read_chat_ids = Array.isArray(st.read_chat_ids) ? st.read_chat_ids : [];
  (msgIds || []).forEach(id => { if (id && !st.read_chat_ids.includes(id)) st.read_chat_ids.push(id); });
  st.read_chat_ids = st.read_chat_ids.slice(-300);
  saveResolvedStore(st);
}
function rememberSentChat(msg) {
  if (!msg || !msg.id) return;
  const st = getResolvedStore();
  st.sent_chats = Array.isArray(st.sent_chats) ? st.sent_chats : [];
  if (!st.sent_chats.some(x => x.id === msg.id)) st.sent_chats.push(msg);
  st.sent_chats = st.sent_chats.slice(-60);
  saveResolvedStore(st);
}
function rememberBlockedUser(uid, blocked) {
  if (!uid) return;
  const st = getResolvedStore();
  st.blocked_users = st.blocked_users || {};
  st.blocked_users[uid] = blocked ? 1 : 0;
  saveResolvedStore(st);
}
let _syncingResolved = false;
async function syncResolvedToServer() {
  if (!U || _syncingResolved) return;
  const st = getResolvedStore();
  const hasAny = st.read_notifs.length || (st.read_sigs || []).length || st.deleted_notifs.length || Object.keys(st.read_chats || {}).length || (st.read_chat_ids || []).length || (st.sent_chats || []).length || Object.keys(st.resolved_docs).length || Object.keys(st.deleted_docs).length || Object.keys(st.blocked_users || {}).length;
  if (!hasAny) return;
  _syncingResolved = true;
  try {
    await fetch('/api/sync-resolved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(st),
    });
  } catch {}
  _syncingResolved = false;
}
function reconcileNotifs(data) {
  const st = getResolvedStore();
  const delSet = new Set(st.deleted_notifs || []);
  const readSet = new Set(st.read_notifs || []);
  const sigSet = new Set(st.read_sigs || []);
  let needSync = false;
  const items = [];
  for (const n of (data?.items || [])) {
    if (delSet.has(n.id)) { needSync = true; continue; }
    const sig = (n.title || '') + '|' + (n.body || '');
    if (!n.read && (readSet.has(n.id) || sigSet.has(sig))) {
      needSync = true;
      items.push({ ...n, read: 1 });
    } else {
      items.push(n);
    }
  }
  if (needSync) syncResolvedToServer();
  return { items, unread: items.filter(x => !x.read).length };
}
function reconcileAdminData(d) {
  const st = getResolvedStore();
  let needSync = false;
  for (const kind of ['registrations', 'messages', 'orders', 'session_requests']) {
    const mp = st.resolved_docs[kind] || {};
    const dels = new Set(st.deleted_docs[kind] || []);
    d[kind] = (d[kind] || []).filter(item => {
      if (dels.has(item.id)) { needSync = true; return false; }
      return true;
    }).map(item => {
      if (mp[item.id] && (item.status === 'attente' || item.status === 'nouveau')) {
        needSync = true;
        return { ...item, status: mp[item.id] };
      }
      return item;
    });
  }
  for (const [kind, ids] of Object.entries(st.deleted_docs || {})) {
    if (['registrations', 'messages', 'orders', 'session_requests'].includes(kind)) continue;
    if (Array.isArray(d[kind]) && ids.length) {
      const dels = new Set(ids);
      const before = d[kind].length;
      d[kind] = d[kind].filter(x => !dels.has(x.id));
      if (d[kind].length !== before) needSync = true;
    }
  }
  const readChatMap = (st.read_chats && !Array.isArray(st.read_chats)) ? st.read_chats : {};
  const readChatIds = new Set(st.read_chat_ids || []);
  if (Array.isArray(d.chats)) {
    const existingIds = new Set(d.chats.map(c => c.id));
    for (const sc of (st.sent_chats || [])) {
      if (sc && sc.id && !existingIds.has(sc.id)) {
        d.chats.push(sc);
        existingIds.add(sc.id);
        needSync = true;
      }
    }
    d.chats = d.chats.map(c => {
      if (c.sender_role === 'client' && !c.read_admin) {
        const readAt = readChatMap[c.thread];
        if (readChatIds.has(c.id) || (readAt && (c.at || '') <= readAt)) {
          needSync = true;
          return { ...c, read_admin: true };
        }
      }
      return c;
    });
  }
  const blkMap = st.blocked_users || {};
  if (Array.isArray(d.users) && Object.keys(blkMap).length) {
    d.users = d.users.map(u => {
      if (u.id in blkMap && !!u.blocked !== !!blkMap[u.id]) {
        needSync = true;
        return { ...u, blocked: blkMap[u.id] ? 1 : 0 };
      }
      return u;
    });
  }
  if (needSync) syncResolvedToServer();
  return d;
}

// ==================== ATTACHMENTS (Images & PDF) + LIGHTBOX ====================
function compressImageFile(file, maxDim = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture impossible'));
    reader.onload = () => {
      if (file.type === 'application/pdf' || file.type === 'image/gif') {
        resolve({ name: file.name, type: file.type, data: reader.result });
        return;
      }
      const img = new Image();
      img.onerror = () => resolve({ name: file.name, type: file.type, data: reader.result });
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const data = cv.toDataURL(outType, quality);
        resolve({ name: file.name, type: outType, data });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
async function pickAttachment(e, slot, previewId) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
    toast('Format accepté : image (JPG, PNG, WEBP) ou PDF', 'err');
    e.target.value = '';
    return;
  }
  if (file.size > 6 * 1024 * 1024) {
    toast('Fichier trop lourd (max 6 Mo)', 'err');
    e.target.value = '';
    return;
  }
  try {
    const att = await compressImageFile(file);
    PENDING_ATT[slot] = att;
    renderAttachmentPreview(slot, previewId);
  } catch {
    toast('Impossible de charger la pièce jointe', 'err');
  }
}
function renderAttachmentPreview(slot, previewId) {
  const el = document.getElementById(previewId);
  if (!el) return;
  const att = PENDING_ATT[slot];
  if (!att) { el.innerHTML = ''; return; }
  const isImg = (att.type || '').startsWith('image/');
  el.innerHTML = `
    <div class="att-preview-pill">
      ${isImg ? `<img src="${esc(safeUrl(att.data))}" alt="Aperçu">` : `<span class="att-pdf-ic">PDF</span>`}
      <span class="att-name">${esc(att.name)}</span>
      <button type="button" class="att-rm" onclick="clearAttachment(${jse(slot)},${jse(previewId)})" title="Retirer">×</button>
    </div>`;
}
function clearAttachment(slot, previewId) {
  PENDING_ATT[slot] = null;
  const el = document.getElementById(previewId);
  if (el) el.innerHTML = '';
}
function renderAttachmentHtml(att, compact = false) {
  if (!att || !att.data) return '';
  const url = safeUrl(att.data);
  if (!url) return '';
  const isImg = (att.type || '').startsWith('image/') || String(url).startsWith('data:image/');
  if (isImg) {
    return `<div class="att-wrap ${compact ? 'compact' : ''}">
      <img class="att-img" src="${esc(url)}" alt="${esc(att.name || 'Image')}" onclick="openLightbox(this.src, ${jse(att.name || 'Image jointe')})">
    </div>`;
  }
  return `<a class="att-file-link" href="${esc(url)}" download="${esc(att.name || 'document.pdf')}">${IC.clip} ${esc(att.name || 'Pièce jointe (PDF)')}</a>`;
}
function openLightbox(src, title = 'Aperçu image') {
  const url = safeUrl(src);
  if (!url) return;
  const lb = document.createElement('div');
  lb.className = 'lightbox-bg';
  lb.onclick = ev => { if (ev.target === lb) lb.remove(); };
  lb.innerHTML = `
    <div class="lightbox-card">
      <div class="lightbox-head">
        <span>${esc(title)}</span>
        <div style="display:flex;gap:8px">
          <a class="btn sm ghost" href="${esc(url)}" download="${esc(title)}">${IC.dl} Télécharger</a>
          <button class="btn sm bad" onclick="this.closest('.lightbox-bg').remove()">${IC.x}</button>
        </div>
      </div>
      <img src="${esc(url)}" alt="${esc(title)}">
    </div>`;
  document.body.appendChild(lb);
}

// ==================== PRESENCE (ONLINE USERS) & VIEWS TRACKING ====================
const PAGE_LABELS = {
  home: 'Accueil', store: 'Bibliothèque', inscription: 'Inscription', contact: 'Contact',
  student: 'Espace Élève', account: 'Mon Compte', prof: 'Espace Prof', admin: 'Administration', login: 'Connexion'
};
async function pingPresence(isView = false, customPage = '', targetId = '') {
  try {
    const pg = customPage || PAGE_LABELS[currentPage().pg] || 'Accueil';
    const r = await fetch('/api/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sid: U ? ('u-' + U.id) : guestId,
        page: pg,
        device: viewMode === 'phone' ? 'Mobile' : 'PC',
        is_view: !!isView,
        target_id: targetId || ''
      })
    });
    if (r.ok) {
      const d = await r.json();
      LIVE = { ...LIVE, ...d };
      const pill = document.getElementById('nav-live-pill');
      if (pill) pill.innerHTML = `<span class="online-dot"></span><span>${LIVE.online_count || 1}</span>`;
    }
  } catch {}
}

// Dark / Light Theme
let darkMode = localStorage.getItem('ce_theme') === 'dark';
function applyTheme() { document.body.classList.toggle('dark', darkMode); }
function toggleTheme() { darkMode = !darkMode; localStorage.setItem('ce_theme', darkMode ? 'dark' : 'light'); applyTheme(); renderNav(); toast(darkMode ? 'Mode sombre activé' : 'Mode clair activé'); }
applyTheme();
let storeQ = '', storeCat = 'Tous', prefillProg = null;
let authMode = 'in', resetState = { step: 1, email: '', demoCode: '' };
let uploadedImg = '';

// ==================== AUTO-RESOLUTION ENGINE (Exact Screen Detection) ====================
let manualViewMode = localStorage.getItem('view_mode_manual') || '';
let viewMode = 'pc';

function adaptResolution() {
  const vv = window.visualViewport;
  const vw = Math.round(vv ? vv.width : window.innerWidth);
  const vh = Math.round(vv ? vv.height : window.innerHeight);
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const isRealPhone = vw <= 900 || (isTouch && vw <= 1024);

  document.documentElement.style.setProperty('--vw', vw + 'px');
  document.documentElement.style.setProperty('--vh', vh + 'px');

  // Auto-select optimal mode for the exact device screen (unless PC user manually toggled)
  viewMode = isRealPhone ? 'phone' : (manualViewMode || 'pc');

  document.body.classList.toggle('mode-phone', viewMode === 'phone');
  document.body.classList.toggle('mode-pc', viewMode !== 'phone');
  document.body.classList.toggle('is-real-phone', isRealPhone);
  document.body.classList.toggle('dev-xs', vw <= 360);
  document.body.classList.toggle('dev-sm', vw > 360 && vw <= 430);
  document.body.classList.toggle('dev-md', vw > 430 && vw <= 900);
  document.body.classList.toggle('dev-lg', vw > 900);
}

function setViewMode(m) {
  manualViewMode = m;
  localStorage.setItem('view_mode_manual', m);
  adaptResolution();
  renderNav();
  renderBottomNav();
  renderDock();
  toast(m === 'phone' ? 'Mode Téléphone activé' : 'Mode PC activé');
}

adaptResolution();
window.addEventListener('resize', () => { adaptResolution(); });
window.addEventListener('orientationchange', () => { setTimeout(adaptResolution, 120); });
if (window.visualViewport) window.visualViewport.addEventListener('resize', adaptResolution);

// ==================== BACKGROUND NOTIFICATIONS & PWA ====================
let deferredPrompt = null, swReg = null;
const notifiedIds = new Set(JSON.parse(localStorage.getItem('notified_ids') || '[]'));
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true ||
  document.referrer.includes('android-app://');
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

if ('serviceWorker' in navigator) {
  let _swReloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (_swReloaded) return;
    _swReloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register('/sw.js').then(reg => { swReg = reg; reg.update().catch(() => {}); }).catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data && e.data.type === 'NAVIGATE' && e.data.link) {
      location.hash = e.data.link;
      route();
    }
  });
}

async function requestBgNotifs() {
  if (!('Notification' in window)) {
    toast('Notifications système non supportées sur ce navigateur', 'err');
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    toast('Notifications en arrière-plan activées !');
    registerWebPush().catch(() => {});
    showSystemNotification("Centre l'Excellence", "Les notifications en arrière-plan sont maintenant actives.", '#/');
  } else {
    toast('Permission refusée dans les paramètres du navigateur', 'err');
  }
  renderNav();
}

function showSystemNotification(title, body, link = '#/') {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body, icon: '/img/icon-192.png', badge: '/img/icon-192.png', data: { link }, tag: title + body };
  if (swReg && swReg.showNotification) {
    swReg.showNotification(title, opts).catch(() => {});
  } else {
    try {
      const n = new Notification(title, opts);
      n.onclick = () => { window.focus(); if (link) { location.hash = link; route(); } n.close(); };
    } catch {}
  }
}

function dispatchNewBgNotifs(items) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  let changed = false;
  for (const n of items) {
    if (!n.read && !notifiedIds.has(n.id)) {
      notifiedIds.add(n.id);
      changed = true;
      showSystemNotification(n.title, n.body, n.link || '#/');
    }
  }
  if (changed) {
    const arr = [...notifiedIds].slice(-80);
    localStorage.setItem('notified_ids', JSON.stringify(arr));
  }
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredPrompt = e;
  renderInstallGate();
  renderDock();
});
window.addEventListener('appinstalled', () => {
  localStorage.setItem('pwa_installed', '1');
  deferredPrompt = null;
  $('#install-root').innerHTML = '';
  toast("Application Centre l'Excellence installée !");
  renderDock();
});

function shouldShowInstallGate() {
  if (window.ExcellenceNative) return false;
  if (!isStandalone() && localStorage.getItem('pwa_installed') !== '1') return 'install';
  if ('Notification' in window && Notification.permission === 'default' && localStorage.getItem('notif_gate_done') !== '1') return 'notif';
  return false;
}

function renderInstallGate(force = false) {
  const gate = force ? 'install' : shouldShowInstallGate();
  if (!gate) {
    $('#install-root').innerHTML = '';
    return;
  }
  if (gate === 'notif') {
    $('#install-root').innerHTML = `
      <div class="install-gate">
        <div class="install-card">
          <img class="install-icon" src="/img/icon-192.png" alt="Centre l'Excellence">
          <span class="chip gold" style="margin-bottom:10px">Autorisation obligatoire</span>
          <h2 class="serif" style="font-size:25px;color:var(--navy);margin-bottom:8px">Activer les notifications</h2>
          <p style="color:var(--muted);font-size:14px;margin:0 0 20px">Pour recevoir les alertes de <b>paiement & échéances</b>, <b>absences</b>, <b>réponses du chat</b> et <b>commandes</b> en temps réel, autorisez les notifications.</p>
          <button class="btn brand lg" style="width:100%;margin-bottom:10px" onclick="allowMandatoryNotifs()">${IC.bell} Autoriser les notifications maintenant</button>
        </div>
      </div>`;
    return;
  }
  const canPrompt = !!deferredPrompt;
  const ios = isIOS();
  $('#install-root').innerHTML = `
    <div class="install-gate">
      <div class="install-card">
        <img class="install-icon" src="/img/icon-192.png" alt="Centre l'Excellence">
        <span class="chip gold" style="margin-bottom:10px">Étape 1 / 2 · Installation requise</span>
        <h2 class="serif" style="font-size:26px;color:var(--navy);margin-bottom:8px">Centre l'Excellence</h2>
        <p style="color:var(--muted);font-size:14px;margin:0">Installez l'application officielle sur votre appareil pour profiter du mode Phone/PC, du chat en direct et des notifications.</p>
        <div class="install-perks">
          <div class="install-perk">${IC.bell} Notifications live</div>
          <div class="install-perk">${IC.phone} Mode Phone & PC</div>
          <div class="install-perk">${IC.msg} Chat en direct</div>
          <div class="install-perk">${IC.check} Accès en 1 clic</div>
        </div>
        ${canPrompt ? `
          <button class="btn brand lg" style="width:100%;margin-bottom:12px" onclick="triggerInstall()">${IC.dl} Installer l'application maintenant</button>
        ` : ios ? `
          <div class="install-steps">
            <strong>Installation sur iPhone / iPad (Safari) :</strong>
            <ol>
              <li>Appuyez sur le bouton <b>Partager</b> (en bas de l'écran).</li>
              <li>Sélectionnez <b>« Sur l'écran d'accueil »</b> puis <b>Ajouter</b>.</li>
            </ol>
          </div>
          <button class="btn brand lg" style="width:100%;margin-bottom:10px" onclick="confirmManualInstall()">J'ai installé l'application</button>
        ` : `
          <div class="install-steps">
            <strong>Comment installer sur cet appareil :</strong>
            <ol>
              <li>Chrome / Edge PC : cliquez sur l'icône <b>Installer</b> dans la barre d'adresse (ou Menu ⋮ → <b>Installer l'application</b>).</li>
              <li>Android : Menu ⋮ → <b>Installer l'application</b>.</li>
            </ol>
          </div>
          <button class="btn brand lg" style="width:100%;margin-bottom:10px" onclick="confirmManualInstall()">J'ai installé l'application / Continuer</button>
        `}
        ${force ? `<button class="btn ghost sm" onclick="$('#install-root').innerHTML=''">Fermer</button>` : ''}
      </div>
    </div>`;
}

async function allowMandatoryNotifs() {
  if (!('Notification' in window)) {
    localStorage.setItem('notif_gate_done', '1');
    renderInstallGate();
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    localStorage.setItem('notif_gate_done', '1');
    $('#install-root').innerHTML = '';
    toast('Notifications autorisées !');
    registerWebPush().catch(() => {});
    showSystemNotification("Centre l'Excellence", "Notifications activées avec succès !", '#/');
  } else if (perm === 'denied') {
    localStorage.setItem('notif_gate_done', '1');
    $('#install-root').innerHTML = '';
    toast('Notifications bloquées par le navigateur (activables dans les paramètres)', 'err');
  }
}

async function triggerInstall() {
  if (!deferredPrompt) { renderInstallGate(true); return; }
  deferredPrompt.prompt();
  const res = await deferredPrompt.userChoice;
  if (res.outcome === 'accepted') {
    localStorage.setItem('pwa_installed', '1');
    deferredPrompt = null;
    toast("Application installée !");
    renderInstallGate();
  } else {
    toast("Installation requise pour continuer", 'err');
  }
}
function confirmManualInstall() {
  localStorage.setItem('pwa_installed', '1');
  renderInstallGate();
}

// ==================== API & UTILITIES (With Timeout & Crash Guard) ====================
window.addEventListener('error', ev => {
  console.error('App error:', ev.error || ev.message);
});
window.addEventListener('unhandledrejection', ev => {
  console.error('Unhandled promise:', ev.reason);
});

async function api(path, method = 'GET', body) {
  const m = String(method || 'GET').toUpperCase();
  const OS = window.OfflineSync;
  const canQueue = OS && OS.isQueueableWrite(path, m);

  // Instant offline read from IndexedDB cache when known offline
  if (m === 'GET' && OS && !OS.isOnline) {
    const cached = await OS.cacheGet(path);
    if (cached !== null) {
      OS.notifyOfflineReadOnce();
      return cached;
    }
  }
  // Instant offline write enqueue when known offline
  if (canQueue && !OS.isOnline) {
    const q = await OS.enqueue(path, m, body, path);
    toast('📴 Hors ligne — Enregistré localement, synchro auto dès le retour de la connexion');
    return q;
  }

  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), m === 'GET' ? 12000 : 22000);
  let r;
  try {
    r = await fetch('/api/' + path, {
      method: m,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
  } catch (e) {
    clearTimeout(tid);
    if (OS) OS.setOnlineState(false);
    if (m === 'GET' && OS) {
      const cached = await OS.cacheGet(path);
      if (cached !== null) {
        OS.notifyOfflineReadOnce();
        return cached;
      }
    }
    if (canQueue) {
      const q = await OS.enqueue(path, m, body, path);
      toast('📴 Hors ligne — Enregistré localement, synchro auto dès le retour de la connexion');
      return q;
    }
    const msg = (m !== 'GET' && OS && !canQueue)
      ? 'Connexion internet requise pour cette action'
      : (e && e.name === 'AbortError' ? 'Connexion lente, veuillez réessayer' : 'Erreur réseau — vérifiez votre connexion');
    toast(msg, 'err');
    throw new Error(msg);
  }
  clearTimeout(tid);
  if (OS) OS.setOnlineState(true);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    toast(d.error || 'Une erreur est survenue', 'err');
    throw new Error(d.error || 'Error');
  }
  if (m === 'GET' && OS) {
    OS.cacheSet(path, d);
  }
  return d;
}

window.refreshActiveViewAfterSync = function refreshActiveViewAfterSync() {
  try {
    const { pg } = currentPage();
    if (pg === 'admin' && U && U.role === 'admin') {
      loadAll().then(() => renderAdmin()).catch(() => {});
    } else if (pg === 'prof' && U && (U.role === 'prof' || U.role === 'admin')) {
      profPage().catch(() => {});
    } else if (pg === 'account' && U) {
      accountPage().catch(() => {});
    } else if (pg === 'student' && U) {
      studentHubPage().catch(() => {});
    }
    if (typeof refreshCoursesList === 'function') refreshCoursesList(pg === 'home').catch(() => {});
    if (U) refreshNotifs().catch(() => {});
    if (document.getElementById('chat-msgs')) refreshChatWidget().catch(() => {});
  } catch {}
};

function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = (type === 'ok' ? IC.check : IC.x) + `<span>${esc(msg)}</span>`;
  $('#toast-root').append(el);
  setTimeout(() => el.remove(), 3400);
}

const fd = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
const saveCart = () => localStorage.setItem('cart', JSON.stringify(cart));
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);

let _notifBusy = false;
async function refreshNotifs() {
  if (!U || _notifBusy) return;
  _notifBusy = true;
  try {
    const r = await fetch('/api/notifications', { headers: { 'Accept': 'application/json' } });
    if (!r.ok) return;
    const raw = await r.json();
    NOTIFS = reconcileNotifs(raw);
    updateNotifBadge();
    dispatchNewBgNotifs(NOTIFS.items || []);
  } catch {} finally {
    _notifBusy = false;
  }
}
function updateNotifBadge() {
  const b = $('#notif-badge');
  if (!b) return;
  b.style.display = NOTIFS.unread > 0 ? 'grid' : 'none';
  b.textContent = NOTIFS.unread > 9 ? '9+' : NOTIFS.unread;
}

// Draggable Floating Windows (on PC mode)
function openFloatWindow(title, bodyHtml, size = '') {
  $('#modal-root').innerHTML = `
    <div class="modal-bg" onclick="if(event.target===this)closeModal()">
      <div class="float-win ${size}" id="active-win">
        <div class="win-bar" id="win-drag-handle">
          <div class="win-dots"><i class="r" onclick="closeModal()" title="Fermer"></i><i class="y"></i><i class="g"></i></div>
          <div class="win-title">${esc(title)}</div>
          <button class="icon-btn" style="width:30px;height:30px;border-radius:8px" onclick="closeModal()">${IC.x}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>
    </div>`;
  initDrag($('#active-win'), $('#win-drag-handle'));
}
function closeModal() { if (chatTimer) { clearInterval(chatTimer); chatTimer = null; } $('#modal-root').innerHTML = ''; }

function initDrag(win, handle) {
  if (!win || !handle || viewMode === 'phone') return;
  let dx = 0, dy = 0, ox = 0, oy = 0, dragging = false;
  handle.addEventListener('mousedown', e => {
    if (e.target.closest('button') || e.target.classList.contains('r')) return;
    dragging = true; dx = e.clientX - ox; dy = e.clientY - oy;
    const onMove = ev => {
      if (!dragging) return;
      ox = ev.clientX - dx; oy = ev.clientY - dy;
      win.style.transform = `translate(${ox}px, ${oy}px)`;
    };
    const onUp = () => { dragging = false; window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  });
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); closeCart(); if (notifOpen) { notifOpen = false; renderNav(); } }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && U && U.role === 'admin') { e.preventDefault(); openAdminSearch(); }
});
document.addEventListener('click', e => {
  if (notifOpen && !e.target.closest('.notif-wrap')) { notifOpen = false; renderNav(); }
});

// ==================== BOOT & ROUTING ====================
async function fetchPublicWithRetry(retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch('/api/public', { headers: { 'Accept': 'application/json' } });
      if (r.ok) return await r.json();
    } catch {}
    if (i < retries) await new Promise(res => setTimeout(res, 700 * (i + 1)));
  }
  return await api('public');
}

async function boot() {
  renderInstallGate();
  const OS = window.OfflineSync;
  // Instant 0ms render from local cache (including cached user session!) while fresh data loads
  let renderedFast = false;
  try {
    if (!U && OS) {
      const cu = OS.loadUser();
      if (cu) U = cu;
    }
    const cached = JSON.parse(localStorage.getItem('ce_pub_cache_v1') || 'null');
    if (cached && cached.site && cached.products) {
      S = cached.site; P = cached.products; PROGS = cached.programs || []; TIPS = cached.tips || [];
      TESTIS = cached.testimonials || []; FAQS = cached.faq || []; STATS = cached.stats || {};
      if (cached.live) LIVE = { ...LIVE, ...cached.live };
      document.title = S.name || "Centre l'Excellence";
      route();
      renderedFast = true;
    }
  } catch {}
  if (OS) OS.renderBar();
  const nativeOffline = window.ExcellenceNative && typeof window.ExcellenceNative.isOnline === 'function' && !window.ExcellenceNative.isOnline();
  if ((!navigator.onLine || nativeOffline) && renderedFast) {
    if (OS) OS.setOnlineState(false);
    setInterval(refreshNotifs, 15000);
    if (!presenceTimer) presenceTimer = setInterval(() => pingPresence(false), 35000);
    return;
  }
  try {
    const d = await fetchPublicWithRetry(2);
    S = d.site || {}; P = d.products || []; PROGS = d.programs || []; TIPS = d.tips || [];
    TESTIS = d.testimonials || []; FAQS = d.faq || []; STATS = d.stats || {}; U = d.user;
    VAPID_PUB = d.vapid_public_key || '';
    if (d.live) LIVE = { ...LIVE, ...d.live };
    if (OS) {
      OS.setOnlineState(true);
      OS.saveUser(U);
      OS.cacheSet('public', d);
    }
    try { localStorage.setItem('ce_pub_cache_v1', JSON.stringify({ site: S, products: P, programs: PROGS, tips: TIPS, testimonials: TESTIS, faq: FAQS, stats: STATS, live: LIVE })); } catch {}
    // Clamp cart quantities to current stock
    Object.keys(cart).forEach(id => {
      const p = P.find(x => x.id === id);
      if (!p || p.stock <= 0) delete cart[id];
      else if (cart[id] > p.stock) cart[id] = p.stock;
    });
    saveCart();
    document.title = S.name || "Centre l'Excellence";
    if (d.blocked_notice) toast("Votre compte a été bloqué par l'administration.", 'err');
    route();
    (async () => {
      try { if (OS) await OS.flushOutbox(true); } catch {}
      try { if (U) await syncResolvedToServer(); } catch {}
      try { await refreshNotifs(); } catch {}
      try { if (U) await registerWebPush(); } catch {}
      try {
        if (U && window._pendingNativeCall) {
          const pc = window._pendingNativeCall;
          window._pendingNativeCall = null;
          window.onNativeCallAction(pc.action, pc.callId);
        } else if (U) {
          pollIncomingCall();
        }
      } catch {}
    })();
    if (OS) setTimeout(() => OS.prewarmUserCache(), 1500);
    setInterval(refreshNotifs, 15000);
    if (!presenceTimer) presenceTimer = setInterval(() => pingPresence(false), 35000);
  } catch (e) {
    if (OS) OS.setOnlineState(false);
    if (!renderedFast) {
      $('#view').innerHTML = '<div class="wrap" style="padding:80px 20px;text-align:center"><h2>Connexion au serveur impossible</h2><p style="color:var(--muted);margin:10px 0 18px">Vérifiez votre connexion internet ou réessayez dans quelques secondes.</p><button class="btn brand" onclick="location.reload()">Réessayer</button></div>';
    }
  }
}
addEventListener('hashchange', () => { notifOpen = false; closeModal(); route(); });

function currentPage() {
  const h = (location.hash.slice(2) || '').split('/');
  return { pg: h[0] || 'home', sub: h[1] || '' };
}

function route() {
  const { pg, sub } = currentPage();
  renderNav(pg);
  renderBottomNav(pg);
  renderFooter(pg);
  renderDock();
  pingPresence(true);
  scrollTo(0, 0);
  const V = $('#view');
  if (pg === 'home') V.innerHTML = homePage();
  else if (pg === 'store') V.innerHTML = storePage();
  else if (pg === 'student') { if (sub) stab = sub; studentHubPage(); }
  else if (pg === 'inscription') V.innerHTML = inscriptionPage();
  else if (pg === 'contact') V.innerHTML = `<div class="wrap"><section class="sec">${locationSection()}</section></div>`;
  else if (pg === 'login') V.innerHTML = loginPage();
  else if (pg === 'account') U ? accountPage() : (location.hash = '#/login');
  else if (pg === 'prof') (U && (U.role === 'prof' || U.role === 'admin')) ? profPage() : (location.hash = '#/login');
  else if (pg === 'admin') {
    if (U && U.role === 'admin') { if (sub) atab = sub; adminPage(); }
    else location.hash = '#/login';
  } else V.innerHTML = homePage();
}

function renderNav(pg = currentPage().pg) {
  const link = (p, label) => `<a href="#/${p}" class="${(p === '' ? pg === 'home' : pg === p) ? 'on' : ''}">${label}</a>`;
  const cnt = cartCount();
  let authHtml = `<button class="btn sm brand" onclick="openLoginFloat()">${IC.user} Connexion</button>`;
  if (U) {
    const dest = U.role === 'admin' ? '#/admin' : U.role === 'prof' ? '#/prof' : '#/account';
    const label = U.role === 'admin' ? 'Admin' : U.role === 'prof' ? 'Prof' : U.name.split(' ')[0];
    authHtml = `
      <div class="notif-wrap">
        <button class="icon-btn" onclick="toggleNotifs(event)" title="Notifications">
          ${IC.bell}
          <span id="notif-badge" class="badge-dot" style="display:${NOTIFS.unread ? 'grid' : 'none'}">${NOTIFS.unread > 9 ? '9+' : NOTIFS.unread}</span>
        </button>
        ${notifOpen ? notifDropdown() : ''}
      </div>
      <a class="btn sm ${pg === 'admin' || pg === 'prof' || pg === 'account' ? 'brand' : 'soft'}" href="${dest}" style="gap:6px">${avatarHtml(U.avatar, U.name, 22, 'nav-av')} <span>${esc(label)}</span></a>
      <button class="icon-btn" onclick="logout()" title="Déconnexion">${IC.logout}</button>`;
  }
  $('#nav').innerHTML = `
    <header class="nav">
      <div class="nav-in">
        <a class="brand" href="#/"><img class="brand-logo" src="/img/logo.jpg" alt="Logo"><span>${esc(S.name || "Centre l'Excellence")}</span></a>
        <nav class="nav-links">
          ${link('', 'Accueil')}
          ${U && U.role === 'client' ? link('student', 'Espace Parent & Jeux') : ''}
          ${link('store', 'Bibliothèque')}
          ${link('inscription', 'Inscription')}
          ${link('contact', 'Contact')}
        </nav>
        <div class="nav-actions">
          ${window.langSwitcherHtml ? window.langSwitcherHtml(true) : ''}
          <a id="nav-live-pill" class="nav-live-pill" href="${U && U.role === 'admin' ? '#/admin/live' : '#/contact'}" title="${LIVE.online_count || 1} utilisateur(s) connecté(s) · ${LIVE.views_total || 0} vues"><span class="online-dot"></span><span>${LIVE.online_count || 1}</span></a>
          <button class="icon-btn" onclick="toggleTheme()" title="Mode sombre / clair">${darkMode ? IC.sun : IC.moon}</button>
          <div class="mode-switch" title="Changer de mode d'affichage">
            <button class="${viewMode === 'pc' ? 'on' : ''}" onclick="setViewMode('pc')">${IC.pc}<span>PC</span></button>
            <button class="${viewMode === 'phone' ? 'on' : ''}" onclick="setViewMode('phone')">${IC.phone}<span>Phone</span></button>
          </div>
          <button class="icon-btn nav-cart-btn" onclick="openCart()" title="Mon panier">
            ${IC.cart}
            ${cnt ? `<span class="badge-dot gold">${cnt}</span>` : ''}
          </button>
          ${authHtml}
        </div>
      </div>
    </header>`;
}

function renderBottomNav(pg = currentPage().pg) {
  const dest = !U ? '#/login' : U.role === 'admin' ? '#/admin' : U.role === 'prof' ? '#/prof' : '#/account';
  const lbl = !U ? 'Compte' : U.role === 'admin' ? 'Admin' : U.role === 'prof' ? 'Prof' : 'Compte';
  $('#bottom-nav').innerHTML = `
    <nav class="bottom-nav">
      <a href="#/" class="${pg === 'home' ? 'on' : ''}">${IC.home}<span>Accueil</span></a>
      ${U && U.role === 'client'
        ? `<a href="#/student" class="${pg === 'student' ? 'on' : ''}">${IC.game}<span>Jeux</span></a>`
        : `<a href="#/inscription" class="${pg === 'inscription' ? 'on' : ''}">${IC.file}<span>Inscrire</span></a>`}
      <a href="#/store" class="${pg === 'store' ? 'on' : ''}">${IC.book}<span>Biblio</span></a>
      <a href="#/contact" class="${pg === 'contact' ? 'on' : ''}">${IC.pin}<span>Contact</span></a>
      <a href="${dest}" class="${['login', 'account', 'prof', 'admin'].includes(pg) ? 'on' : ''}">${IC.user}<span>${lbl}</span></a>
    </nav>`;
}

function renderDock() {
  const cnt = cartCount();
  $('#dock-root').innerHTML = `
    <div class="float-dock noprint">
      <button class="dock-btn gold" onclick="openChat()" title="Chat en direct">${IC.msg}<span class="lbl">Chat</span></button>
      <button class="dock-btn" onclick="openQuickInscription()" title="Inscription rapide">${IC.file}<span class="lbl">Inscription</span></button>
      <button class="dock-btn" onclick="openCart()" title="Panier">${IC.cart}<span class="lbl">Panier${cnt ? ' (' + cnt + ')' : ''}</span></button>
      <button class="dock-btn" onclick="openQuickContact()" title="Contact">${IC.pin}<span class="lbl">Contact</span></button>
      <button class="dock-btn" onclick="startTutorial(true)" title="Tutoriel d'utilisation">${IC.help}<span class="lbl">Guide</span></button>
      ${!isStandalone() ? `<button class="dock-btn" onclick="renderInstallGate(true)" title="Installer l'app">${IC.dl}<span class="lbl">App</span></button>` : ''}
    </div>`;
}

/* ==================== LIVE CHAT WIDGET ==================== */
async function openChat() {
  if (U && U.role === 'admin') { location.hash = '#/admin/chat'; return; }
  PENDING_ATT.chat = null;
  openFloatWindow("Chat & Groupes — Centre l'Excellence", `
    ${U ? `<div class="pills" style="margin-bottom:10px">
      <button type="button" class="on" onclick="openChat()">💬 Chat Privé (Centre)</button>
      <button type="button" onclick="openClassGroupsModal()">👥 Groupes de Classe</button>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap">
      <span id="client-adm-status" class="online-pill off">● Vérification…</span>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${U.role === 'prof' ? `<button id="prof-owner-call-btn" class="btn sm gold" onclick="startVoiceCall('__owner__','👑 Propriétaire')">👑 ${IC.call} Appeler le Propriétaire</button>` : ''}
        <button id="client-call-btn" class="btn sm ok" onclick="startVoiceCall()">${IC.call} ${U.role === 'prof' ? "Appeler l'Administration" : 'Appel vocal avec le centre'}</button>
      </div>
    </div>` : ''}
    <div class="chat-box">
      <div class="chat-msgs" id="chat-msgs"><p style="color:var(--muted);text-align:center">Chargement…</p></div>
      <div id="chat-att-prev"></div>
      <form class="chat-form" onsubmit="sendChatMsg(event)">
        ${!U ? '<input name="name" placeholder="Votre nom" style="max-width:115px">' : ''}
        <label class="icon-btn att-trigger" title="Joindre une image ou PDF">
          ${IC.clip}
          <input type="file" accept="image/*,application/pdf" style="display:none" onchange="pickAttachment(event,'chat','chat-att-prev')">
        </label>
        <input name="text" placeholder="Message ou image..." autocomplete="off">
        <button class="btn brand sm">${IC.send}</button>
      </form>
    </div>`, 'sm');
  if (chatTimer) { clearInterval(chatTimer); chatTimer = null; }
  await refreshChatWidget();
  chatTimer = setInterval(refreshChatWidget, 4000);
}
function sortChatMsgs(arr) {
  const seen = new Set();
  const out = [];
  for (const m of (arr || [])) {
    if (!m || (m.id && seen.has(m.id))) continue;
    if (m.id) seen.add(m.id);
    out.push(m);
  }
  return out.sort((a, b) => {
    const ka = (a.at || '') + '|' + String(a.ts || 0).padStart(16, '0');
    const kb = (b.at || '') + '|' + String(b.ts || 0).padStart(16, '0');
    return ka.localeCompare(kb);
  });
}
async function refreshChatWidget() {
  const box = $('#chat-msgs'); if (!box) return;
  try {
    const q = U ? '' : '?guest=' + encodeURIComponent(guestId);
    const d = await api('chat' + q);
    const msgs = sortChatMsgs(d.messages || []);
    const stEl = document.getElementById('client-adm-status');
    const cBtn = document.getElementById('client-call-btn');
    if (stEl) {
      stEl.className = 'online-pill ' + (d.admin_online ? 'on' : 'off');
      stEl.textContent = d.admin_online ? '● Centre en ligne' : '● Centre hors ligne';
    }
    if (cBtn) {
      cBtn.disabled = false;
      cBtn.style.opacity = '1';
      cBtn.title = d.admin_online ? 'Appeler le centre' : 'Appeler le centre (notification si en veille)';
    }
    const ownBtn = document.getElementById('prof-owner-call-btn');
    if (ownBtn) {
      ownBtn.title = d.owner_online ? 'Propriétaire en ligne — Appel direct' : 'Propriétaire hors ligne / en veille';
    }
    const welcome = `<div class="bubble them"><b>Centre l'Excellence</b><br>Bonjour ! Posez-nous vos questions ou envoyez-nous une image (reçu, photo, document). Nous vous répondons en direct.<small>Accueil</small></div>`;
    box.innerHTML = welcome + msgs.map(m => `
      <div class="bubble ${m.call_event ? 'call-ev ' + m.call_event : (m.sender_role === 'client' ? 'me' : 'them')} ${m._pending ? 'pending-sync' : ''}">
        ${!m.call_event && m.sender_role === 'admin' ? '<b>Centre l\'Excellence</b><br>' : ''}
        ${m.text ? `<div>${esc(m.text)}</div>` : ''}
        ${renderAttachmentHtml(m.attachment)}
        <small>${m._pending ? '⏳ En attente de connexion' : `${esc(m.at || '')} ${!m.call_event && m.sender_role === 'client' && U ? receiptHtml(m.read_admin) : ''}`}</small>
      </div>`).join('');
    box.scrollTop = box.scrollHeight;
  } catch {}
}
let _clientChatBusy = false;
async function sendChatMsg(e) {
  e.preventDefault();
  if (_clientChatBusy) return;
  const o = Object.fromEntries(new FormData(e.target));
  const att = PENDING_ATT.chat;
  if (!o.text && !att) { toast('Écrivez un message ou joignez une image', 'err'); return; }
  _clientChatBusy = true;
  const btn = e.target.querySelector('button');
  if (btn) btn.disabled = true;
  try {
    e.target.querySelector('input[name="text"]').value = '';
    const fIn = e.target.querySelector('input[type="file"]');
    if (fIn) fIn.value = '';
    clearAttachment('chat', 'chat-att-prev');
    const res = await api('chat', 'POST', { text: o.text || '', guest: guestId, name: o.name, attachment: att || undefined });
    if (res && res._offline_queued) {
      const box = $('#chat-msgs');
      if (box) {
        const div = document.createElement('div');
        div.className = 'bubble me pending-sync';
        div.innerHTML = `${o.text ? `<div>${esc(o.text)}</div>` : ''}${renderAttachmentHtml(att)}<small>⏳ En attente de connexion</small>`;
        box.appendChild(div);
        box.scrollTop = box.scrollHeight;
      }
      if (window.OfflineSync) {
        const qp = U ? 'chat' : 'chat?guest=' + encodeURIComponent(guestId);
        const curC = (await OfflineSync.cacheGet(qp)) || { messages: [] };
        curC.messages = [...(curC.messages || []), {
          id: res._qid, sender_role: 'client', sender_name: U?.name || o.name || 'Moi',
          text: o.text || '', attachment: att || undefined, at: nowTunisDate().toISOString().slice(0, 19).replace('T', ' '), ts: Date.now() / 1000, _pending: true,
        }];
        await OfflineSync.cacheSet(qp, curC);
      }
    } else {
      await refreshChatWidget();
    }
  } finally {
    _clientChatBusy = false;
    if (btn) btn.disabled = false;
  }
}

function notifDropdown() {
  const hasRead = NOTIFS.items.some(n => n.read);
  const bgPerm = ('Notification' in window) ? Notification.permission : 'unsupported';
  const bgBar = bgPerm === 'granted'
    ? `<div class="bg-notif-bar"><span style="color:var(--ok);font-weight:700">● Push arrière-plan actif</span><button class="btn sm ghost" onclick="testWebPushNow()">Tester</button></div>`
    : bgPerm !== 'unsupported'
      ? `<div class="bg-notif-bar"><span style="color:var(--muted)">Recevoir en arrière-plan</span><button class="btn sm brand" onclick="requestBgNotifs()">Autoriser</button></div>`
      : '';
  const rows = NOTIFS.items.map(n => `
    <div class="notif-item ${n.read ? '' : 'unread'}" onclick="clickNotif(${jse(n.id)},${jse(n.link || '')})">
      ${n.read ? '' : '<span class="notif-dot"></span>'}
      <div style="flex:1;min-width:0"><h5>${esc(n.title)}</h5><p>${esc(n.body)}</p><time>${esc(n.created_at)}</time></div>
      <button class="icon-btn" style="width:26px;height:26px;border-radius:7px;flex-shrink:0" title="Supprimer" onclick="event.stopPropagation();deleteNotif(${jse(n.id)})">${IC.x}</button>
    </div>`).join('') || '<div style="padding:28px;text-align:center;color:var(--muted);font-size:13.5px">Aucune notification</div>';
  return `<div class="notif-pop" onclick="event.stopPropagation()">
    <div class="notif-head">
      <strong>Notifications</strong>
      <div style="display:flex;gap:6px">
        ${NOTIFS.unread ? `<button class="btn sm ghost" onclick="markAllRead()">Tout lire</button>` : ''}
        ${hasRead ? `<button class="btn sm bad" onclick="deleteReadNotifs()">Effacer lues</button>` : ''}
      </div>
    </div>
    ${bgBar}
    <div class="notif-list">${rows}</div>
  </div>`;
}
async function toggleNotifs(e) { e.stopPropagation(); notifOpen = !notifOpen; if (notifOpen) await refreshNotifs(); renderNav(); }
async function clickNotif(id, link) {
  const found = (NOTIFS.items || []).find(x => x.id === id);
  rememberReadNotif(id, found ? [found] : []);
  const d = await api('notifications/read', 'POST', { id });
  if (d.items) NOTIFS = reconcileNotifs(d);
  notifOpen = false;
  renderNav();
  if (link) { location.hash = link; route(); }
}
async function markAllRead() {
  rememberReadNotif((NOTIFS.items || []).map(x => x.id), NOTIFS.items || []);
  const d = await api('notifications/read', 'POST', { all: true });
  if (d.items) NOTIFS = reconcileNotifs(d);
  renderNav();
  toast('Toutes les notifications marquées comme lues');
}
async function deleteNotif(id) {
  rememberDeletedNotif(id);
  const d = await api('notifications/delete', 'POST', { id });
  if (d.items) NOTIFS = reconcileNotifs(d);
  renderNav();
  toast('Notification supprimée');
}
async function deleteReadNotifs() {
  rememberDeletedNotif((NOTIFS.items || []).filter(x => x.read).map(x => x.id));
  const d = await api('notifications/delete', 'POST', { read_only: true });
  if (d.items) NOTIFS = reconcileNotifs(d);
  renderNav();
  toast('Notifications lues supprimées');
}

function renderFooter(pg) {
  if (pg === 'admin') { $('#foot').innerHTML = ''; return; }
  $('#foot').innerHTML = `
    <footer class="site-foot">
      <div class="wrap">
        <div class="foot-grid">
          <div>
            <div class="brand" style="color:#fff;margin-bottom:12px"><img class="brand-logo" src="/img/logo.jpg" alt="Logo"><span>${esc(S.name)}</span></div>
            <p style="font-size:14px;max-width:360px">${esc(S.about)}</p>
          </div>
          <div>
            <h4>Navigation</h4>
            <a href="#/">Accueil</a>
            <a href="#/store">Bibliothèque en ligne</a>
            <a href="#/inscription">Inscription élève</a>
            <a href="#/contact">Localisation & Horaires</a>
          </div>
          <div>
            <h4>Contact</h4>
            <a href="tel:${esc(S.phone)}">${esc(S.phone)}</a>
            <a href="mailto:${esc(S.email)}">${esc(S.email)}</a>
            <p style="font-size:13.5px;margin:8px 0 0">${esc(S.address)}<br>${esc(S.hours)}</p>
          </div>
        </div>
        <div class="foot-copy" style="flex-direction:column;gap:8px;align-items:center;text-align:center">
          <div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center;align-items:center">
            <span>© 2027 <b>Centre l'Excellence</b>. All Rights Reserved.</span>
            <a href="#/login" style="color:#94a3b8">Accès Administration & Professeurs</a>
          </div>
          <div style="font-size:12.5px;color:#cbd5e1;display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center">
            <span>App développée par <b style="color:#fbbf24">Chamss Eddine Jbeniany</b></span>
            <span>·</span>
            <a href="mailto:chamssjb@gmail.com" style="color:#93c5fd">chamssjb@gmail.com</a>
            <span>·</span>
            <a href="tel:+21621312947" style="color:#93c5fd">+216 21 312 947</a>
            <span>·</span>
            <a target="_blank" rel="noopener" href="https://wa.me/21621312947" style="color:#4ade80">WhatsApp</a>
          </div>
        </div>
      </div>
    </footer>`;
}

async function logout() {
  const prevUid = U?.id || '';
  cleanupCall();
  stopRingtone();
  if (typeof stopCallVibration === 'function') stopCallVibration();
  if (typeof clearSwCallNotif === 'function') clearSwCallNotif();
  try { await unsubscribeWebPush(); } catch {}
  try { await api('logout', 'POST'); } catch {}
  if (window.OfflineSync) { try { await OfflineSync.clearPrivateData(prevUid); } catch {} }
  U = null; A = {}; PORTAL = null; NOTIFS = { items: [], unread: 0 };
  if (typeof renderMandatoryKycGate === 'function') renderMandatoryKycGate();
  if (typeof renderPaymentSuspendGate === 'function') renderPaymentSuspendGate();
  toast('Déconnecté');
  location.hash = '#/';
  route();
}
window.doLogout = logout;

/* ==================== FLOATING QUICK WINDOWS ==================== */
function openQuickInscription(matiere = '') {
  prefillProg = matiere ? { matiere } : null;
  if (U && U.role === 'admin') {
    location.hash = '#/admin/stu';
    route();
    return;
  }
  location.hash = '#/inscription';
  route();
}

function contactChannelsHtml() {
  const wa = (S.whatsapp || S.phone || '').replace(/[^0-9]/g, '');
  return `<div class="contact-channels">
    ${wa ? `<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent("Bonjour Centre l'Excellence, j'aimerais avoir des informations.")}">${IC.msg} WhatsApp</a>` : ''}
    <a class="btn sm brand" href="tel:${esc(S.phone)}">${IC.call} Appeler</a>
    <a class="btn sm ghost" href="mailto:${esc(S.email)}">${IC.mail} Email</a>
    <a class="btn sm ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(S.map || '')}">${IC.pin} Itinéraire</a>
  </div>`;
}

function contactFormHtml(isModal = false) {
  const pid = isModal ? 'contact-modal-att-prev' : 'contact-att-prev';
  return `<form class="form-grid" onsubmit="sendContact(event, ${isModal ? 'true' : 'false'})">
    <div class="field"><label>Votre nom *</label><input name="nom" required value="${esc(U?.name || '')}" placeholder="Nom complet"></div>
    <div class="field"><label>Téléphone *</label><input name="tel" required placeholder="+216 ..."></div>
    <div class="field"><label>Email (optionnel)</label><input type="email" name="email" value="${esc(U?.email || '')}" placeholder="vous@exemple.com"></div>
    <div class="field"><label>Sujet</label><input name="sujet" placeholder="Tarifs, horaires, bibliothèque..."></div>
    <div class="field full"><label>Votre message *</label><textarea name="message" required placeholder="Écrivez votre question ici..."></textarea></div>
    <div class="field full">
      <label>Pièce jointe (image, capture, reçu — optionnel)</label>
      <label class="att-dropzone">${IC.img} <span>Joindre une image ou PDF</span><input type="file" accept="image/*,application/pdf" style="display:none" onchange="pickAttachment(event,'contact',${jse(pid)})"></label>
      <div id="${pid}"></div>
    </div>
    <div class="field full"><button class="btn brand lg" style="width:100%">Envoyer le message ${IC.arrow}</button></div>
  </form>`;
}

async function sendContact(e, isModal = false) {
  const f = e.target;
  const payload = { ...fd(e), attachment: PENDING_ATT.contact || undefined };
  await api('contact', 'POST', payload);
  f.reset();
  clearAttachment('contact', isModal ? 'contact-modal-att-prev' : 'contact-att-prev');
  if (isModal) closeModal();
  await refreshNotifs();
  toast('Message envoyé ! Notre équipe vous répondra très vite.');
}

function openQuickContact() {
  openFloatWindow("Contacter Centre l'Excellence", `
    ${contactChannelsHtml()}
    <div class="info-list" style="margin:0 0 18px">
      <div class="info-item"><div class="info-ic">${IC.pin}</div><div><strong>Adresse</strong><br>${esc(S.address)}</div></div>
      <div class="info-item"><div class="info-ic">${IC.clock}</div><div><strong>Horaires</strong><br>${esc(S.hours)}</div></div>
    </div>
    <h4 style="margin-bottom:10px;color:var(--navy)">Envoyer un message direct</h4>
    ${contactFormHtml(true)}`, 'sm');
}

function openLoginFloat() {
  pendingInscription = false;
  authMode = 'in';
  openFloatWindow("Connexion — Centre l'Excellence", loginInnerHtml(true), 'sm');
}

/* ==================== PUBLIC PAGES ==================== */
function homePage() {
  const featured = P.slice(0, 3);
  return `
    <section class="hero">
      <img class="hero-bg" src="${esc(S.hero_image || '/img/hero.jpg')}" alt="${esc(S.name)}">
      <div class="hero-overlay"></div>
      <div class="hero-in">
        <div>
          <span class="pill">${IC.award} Inscriptions ouvertes · Année scolaire</span>
          <h1 class="serif">${esc(S.name)}</h1>
          <p class="lead">${esc(S.slogan)}</p>
          <div class="hero-ctas">
            <button class="btn lg gold" onclick="openQuickInscription()">Inscrire un élève ${IC.arrow}</button>
            <a class="btn lg ghost" style="background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.3)" href="#/store">${IC.book} Bibliothèque</a>
          </div>
        </div>
        <div class="hero-card">
          <div style="font-size:12.5px;font-weight:700;color:#fcd34d;text-transform:uppercase;letter-spacing:.09em">Centre de référence</div>
          <p style="color:#e2e8f0;font-size:14.5px;margin:8px 0 0">Groupes réduits, suivi d'assiduité rigoureux et ressources pédagogiques exclusives dans une seule application.</p>
          <div class="hero-kpis">
            <div class="hero-kpi"><b>${STATS.students || 6}+</b><span>Élèves actifs</span></div>
            <div class="hero-kpi"><b>${STATS.teachers || 3}</b><span>Professeurs experts</span></div>
            <div class="hero-kpi"><b>${STATS.products || P.length}</b><span>Manuels & Packs</span></div>
            <div class="hero-kpi"><b>100%</b><span>Suivi des absences</span></div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <div class="eyebrow">Nos programmes</div>
            <h2>Des cours conçus pour la réussite</h2>
            <p class="sec-sub">Cliquez sur « S'inscrire » : la fenêtre flottante d'inscription s'ouvre pré-remplie.</p>
          </div>
          <a class="btn ghost" href="#/inscription">Formulaire complet ${IC.arrow}</a>
        </div>
        <div class="grid-4">
          ${PROGS.map(pr => `
            <div class="card lift prog-card">
              <div><span class="chip">${esc(pr.level)}</span></div>
              <h3 style="font-size:18px;color:var(--navy)">${esc(pr.title)}</h3>
              <p>${esc(pr.desc)}</p>
              <div class="prog-foot">
                <span>${esc(pr.schedule)}</span>
                <button class="btn sm soft" onclick="openQuickInscription(${jse(pr.matiere)})">S'inscrire</button>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </section>

    ${window.renderHomeCoursesSection ? renderHomeCoursesSection() : ''}

    <section class="sec alt">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <div class="eyebrow">Bibliothèque du centre</div>
            <h2>Manuels & Packs de révision</h2>
            <p class="sec-sub">Photos, descriptions complètes et commande directe sans compte obligatoire.</p>
          </div>
          <a class="btn brand" href="#/store">Toute la bibliothèque ${IC.arrow}</a>
        </div>
        <div class="grid-3">${featured.map(productCard).join('')}</div>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <div class="eyebrow">Notre pédagogie</div>
            <h2>Une méthode éprouvée, étape par étape</h2>
            <p class="sec-sub">${esc(S.about)}</p>
          </div>
        </div>
        <div class="pillar-grid">
          <div class="card lift">
            <div class="pillar-num">01</div>
            <h3 style="margin-bottom:8px;color:var(--navy)">Diagnostic & Groupes de niveau</h3>
            <p style="margin:0;color:var(--muted);font-size:14px">Chaque élève intègre un groupe homogène de 12 élèves maximum pour reprendre les bases et viser l'excellence.</p>
          </div>
          <div class="card lift">
            <div class="pillar-num">02</div>
            <h3 style="margin-bottom:8px;color:var(--navy)">Assiduité & Transparence totale</h3>
            <p style="margin:0;color:var(--muted);font-size:14px">Présences et absences sont enregistrées à chaque séance pour les élèves comme pour les enseignants.</p>
          </div>
          <div class="card lift">
            <div class="pillar-num">03</div>
            <h3 style="margin-bottom:8px;color:var(--navy)">Supports exclusifs & Examens blancs</h3>
            <p style="margin:0;color:var(--muted);font-size:14px">Nos séries d'exercices et packs de la bibliothèque accompagnent les cours avec des devoirs chronométrés.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec alt">
      <div class="wrap">
        <div class="sec-head">
          <div>
            <div class="eyebrow">Conseils de réussite</div>
            <h2>Nos recommandations pour mieux réviser</h2>
            <p class="sec-sub">Des méthodes concrètes appliquées par nos meilleurs élèves tout au long de l'année.</p>
          </div>
        </div>
        <div class="grid-4">
          ${TIPS.map(t => `
            <div class="card lift tip-card">
              <span class="chip gold" style="align-self:flex-start">${esc(t.tag)}</span>
              <h3 style="font-size:16.5px;color:var(--navy)">${esc(t.title)}</h3>
              <p>${esc(t.text)}</p>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <section class="sec">
      <div class="wrap">
        <div class="sec-head">
          <div><div class="eyebrow">Témoignages</div><h2>La confiance des parents et des élèves</h2></div>
        </div>
        <div class="grid-3">
          ${TESTIS.map(t => `
            <div class="card lift quote-card">
              <blockquote>« ${esc(t.quote)} »</blockquote>
              <div class="quote-author">
                <div class="avatar">${esc(t.name.split(' ').map(w => w[0]).slice(0, 2).join(''))}</div>
                <div><strong style="font-size:14px;color:var(--navy)">${esc(t.name)}</strong><br><small style="color:var(--muted)">${esc(t.role)}</small></div>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <section class="sec alt">
      <div class="wrap">
        <div class="sec-head" style="justify-content:center;text-align:center">
          <div><div class="eyebrow">Questions fréquentes</div><h2>Tout savoir avant de nous rejoindre</h2></div>
        </div>
        <div class="faq-list">
          ${FAQS.map((f, idx) => `<details class="faq-item" ${idx === 0 ? 'open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}
        </div>
      </div>
    </section>

    <section class="sec"><div class="wrap">${locationSection()}</div></section>`;
}

function productCard(p) {
  const pv = (LIVE.product_views && LIVE.product_views[p.id]) || 0;
  return `
    <div class="card lift prod-card">
      <div class="prod-img-wrap" onclick="openProduct(${jse(p.id)})">
        <img src="${esc(p.image || '/img/book-maths.jpg')}" alt="${esc(p.title)}" loading="lazy">
        <span class="prod-cat">${esc(p.category || 'Bibliothèque')}</span>
        ${pv > 0 ? `<span class="prod-views">${IC.eye} ${pv}</span>` : ''}
      </div>
      <div class="prod-body">
        <div>${p.level ? `<span class="chip gold">${esc(p.level)}</span>` : ''}</div>
        <div class="prod-title" onclick="openProduct(${jse(p.id)})">${esc(p.title)}</div>
        <p class="prod-desc">${esc(p.description || 'Ouvrage pédagogique sélectionné par nos professeurs.')}</p>
        <div class="prod-foot">
          <div class="price">${fmt(p.price)}<small class="${p.stock > 0 ? '' : 'out'}">${p.stock > 0 ? 'En stock (' + p.stock + ')' : 'Rupture'}</small></div>
          <div style="display:flex;gap:6px">
            <button class="btn sm ghost" onclick="openProduct(${jse(p.id)})">Détails</button>
            <button class="btn sm brand" ${p.stock > 0 ? '' : 'disabled'} onclick="addCart(${jse(p.id)})">${IC.cart} Ajouter</button>
          </div>
        </div>
      </div>
    </div>`;
}

function openProduct(id) {
  const p = P.find(x => x.id === id);
  if (!p) return;
  pingPresence(true, 'product', p.id);
  const pv = ((LIVE.product_views && LIVE.product_views[p.id]) || 0) + 1;
  openFloatWindow(p.title, `
    <div class="prod-modal-grid">
      <img src="${esc(p.image || '/img/book-maths.jpg')}" alt="${esc(p.title)}">
      <div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <span class="chip">${esc(p.category || 'Bibliothèque')}</span>
          ${p.level ? `<span class="chip gold">${esc(p.level)}</span>` : ''}
          <span class="chip">${IC.eye} ${pv} vue${pv > 1 ? 's' : ''}</span>
        </div>
        <div class="price" style="font-size:28px;margin-bottom:14px">${fmt(p.price)}
          <small class="${p.stock > 0 ? '' : 'out'}">${p.stock > 0 ? 'Disponible au centre (' + p.stock + ' exemplaires)' : 'Momentanément épuisé'}</small>
        </div>
        <p style="color:var(--muted);font-size:14.5px;margin:0 0 22px">${esc(p.description || 'Manuel pédagogique officiel disponible au retrait au centre.')}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn brand lg" ${p.stock > 0 ? '' : 'disabled'} onclick="addCart(${jse(p.id)});closeModal();openCart()">${IC.cart} Ajouter au panier</button>
          <button class="btn ghost lg" onclick="closeModal()">Fermer</button>
        </div>
        <p style="font-size:12.5px;color:var(--muted);margin-top:16px">Retrait et paiement à l'accueil du centre (${esc(S.address)}).</p>
      </div>
    </div>`);
}

function storePage() {
  const cats = ['Tous', ...new Set(P.map(p => p.category || 'Général'))];
  const filtered = P.filter(p => {
    const okCat = storeCat === 'Tous' || (p.category || 'Général') === storeCat;
    const q = storeQ.toLowerCase();
    return okCat && (!q || (p.title + ' ' + (p.description || '') + ' ' + (p.level || '')).toLowerCase().includes(q));
  });
  return `
    <div class="wrap"><section class="sec">
      <div class="sec-head">
        <div>
          <div class="eyebrow">Boutique & Ressources</div>
          <h2>Bibliothèque ${esc(S.name)}</h2>
          <p class="sec-sub">Commandez en ligne (connexion facultative), payez et récupérez au centre.</p>
        </div>
        <button class="btn gold" onclick="openCart()">${IC.cart} Mon panier (${cartCount()})</button>
      </div>
      <div class="filter-bar">
        <div class="search-box">${IC.search}<input placeholder="Rechercher un manuel, niveau, matière..." value="${esc(storeQ)}" oninput="storeQ=this.value;updateStoreGrid()"></div>
        <div class="pills">${cats.map(c => `<button class="${storeCat === c ? 'on' : ''}" onclick="storeCat=${jse(c)};route()">${esc(c)}</button>`).join('')}</div>
      </div>
      <div id="store-grid" class="grid-3">${filtered.map(productCard).join('') || '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--muted)">Aucun ouvrage trouvé.</div>'}</div>
    </section></div>`;
}
function updateStoreGrid() {
  const g = $('#store-grid'); if (!g) return;
  const q = storeQ.toLowerCase();
  const filtered = P.filter(p => (storeCat === 'Tous' || (p.category || 'Général') === storeCat) && (!q || (p.title + ' ' + (p.description || '') + ' ' + (p.level || '')).toLowerCase().includes(q)));
  g.innerHTML = filtered.map(productCard).join('') || '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--muted)">Aucun résultat.</div>';
}

/* ==================== CART DRAWER ==================== */
function addCart(id) {
  const p = P.find(x => x.id === id);
  if (!p) return;
  if ((cart[id] || 0) >= p.stock) { toast('Stock maximum atteint', 'err'); return; }
  cart[id] = (cart[id] || 0) + 1;
  saveCart(); renderNav(); renderDock();
  if (cartOpen) renderCartDrawer();
  toast('Ajouté au panier');
}
function qtyCart(id, delta) {
  const p = P.find(x => x.id === id);
  const next = (cart[id] || 0) + delta;
  if (next <= 0) delete cart[id];
  else if (p && next <= p.stock) cart[id] = next;
  saveCart(); renderNav(); renderDock(); renderCartDrawer();
}
let cartPromo = null;
function openCart() { cartOpen = true; renderCartDrawer(); }
function closeCart() { cartOpen = false; if (!cartCount()) cartPromo = null; $('#drawer-root').innerHTML = ''; }
async function applyCartPromo(subtotal) {
  const inp = document.getElementById('cart-promo-inp');
  const code = (inp?.value || '').trim().toUpperCase();
  if (!code) { toast('Entrez un code promo', 'err'); return; }
  try {
    const r = await api('promo/validate', 'POST', { code, scope: 'store', amount: subtotal });
    cartPromo = { code: r.code, label: r.label, discount: r.discount, kind: r.kind, value: r.value };
    toast(`Code ${r.code} appliqué (${r.label}) !`);
    renderCartDrawer();
  } catch (err) {
    cartPromo = null;
    toast(err?.message || 'Code promo invalide', 'err');
    renderCartDrawer();
  }
}
function clearCartPromo() { cartPromo = null; renderCartDrawer(); }
function renderCartDrawer() {
  const ids = Object.keys(cart).filter(id => P.find(p => p.id === id));
  let subtotal = 0;
  const rows = ids.map(id => {
    const p = P.find(x => x.id === id);
    const sub = p.price * cart[id]; subtotal += sub;
    return `<div class="cart-row">
      <img src="${esc(p.image || '/img/book-maths.jpg')}" alt="">
      <div style="flex:1;min-width:0">
        <div style="font-weight:700;font-size:14px;color:var(--navy)">${esc(p.title)}</div>
        <div style="font-size:13px;color:var(--muted)">${fmt(p.price)} × ${cart[id]} = <b>${fmt(sub)}</b></div>
      </div>
      <div class="qty-ctrl">
        <button onclick="qtyCart(${jse(id)},-1)">−</button>
        <span>${cart[id]}</span>
        <button onclick="qtyCart(${jse(id)},1)">+</button>
      </div>
    </div>`;
  }).join('');
  let disc = 0;
  if (cartPromo && subtotal > 0) {
    disc = cartPromo.kind === 'percent' ? Math.round(subtotal * Math.min(cartPromo.value, 100)) / 100 : Math.min(subtotal, cartPromo.value);
    disc = Math.round(disc * 1000) / 1000;
  } else if (subtotal <= 0) {
    cartPromo = null;
  }
  const finalTotal = Math.max(0, Math.round((subtotal - disc) * 1000) / 1000);
  $('#drawer-root').innerHTML = `
    <div class="backdrop" onclick="if(event.target===this)closeCart()">
      <div class="drawer">
        <div class="drawer-head"><h3>Mon panier (${cartCount()})</h3><button class="icon-btn" onclick="closeCart()">${IC.x}</button></div>
        <div class="drawer-body">${ids.length ? rows : `<div style="text-align:center;padding:48px 16px;color:var(--muted)">Votre panier est vide.<br><br><a class="btn brand sm" href="#/store" onclick="closeCart()">Parcourir la bibliothèque</a></div>`}</div>
        ${ids.length ? `
          <div class="drawer-foot">
            <div style="display:flex;gap:6px;margin-bottom:10px">
              <input id="cart-promo-inp" placeholder="🏷️ Code promo (optionnel)" value="${esc(cartPromo?.code || '')}" style="flex:1;text-transform:uppercase;padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-size:13px">
              ${cartPromo
                ? `<button type="button" class="btn bad sm" onclick="clearCartPromo()">✕</button>`
                : `<button type="button" class="btn soft sm" onclick="applyCartPromo(${subtotal})">Appliquer</button>`}
            </div>
            ${cartPromo ? `<div style="display:flex;justify-content:space-between;font-size:13.5px;color:var(--ok);font-weight:700;margin-bottom:6px">
              <span>Remise Promo (${esc(cartPromo.code)} · ${esc(cartPromo.label)})</span><span>-${fmt(disc)}</span>
            </div>` : ''}
            <div style="display:flex;justify-content:space-between;font-size:17px;font-weight:800;margin-bottom:14px">
              <span>Total à payer au centre</span><span>${fmt(finalTotal)}</span>
            </div>
            <form onsubmit="submitOrder(event)" class="form-grid" style="grid-template-columns:1fr;gap:10px">
              <input name="nom" required placeholder="Votre nom complet" value="${esc(U?.name || '')}">
              <input name="tel" required placeholder="Numéro de téléphone" value="${esc(U?.phone || '')}">
              <button class="btn brand lg" style="width:100%">Confirmer la commande</button>
            </form>
          </div>` : ''}
      </div>
    </div>`;
}
async function submitOrder(e) {
  const o = fd(e);
  const items = Object.entries(cart).map(([pid, qty]) => ({ pid, qty }));
  const res = await api('orders', 'POST', { ...o, items, promo_code: cartPromo?.code || '' });
  cart = {}; cartPromo = null; saveCart(); closeCart(); renderNav(); renderDock(); await refreshNotifs();
  toast(res.discount > 0 ? `Commande confirmée ! Remise appliquée : -${fmt(res.discount)}` : 'Commande confirmée ! Passez au centre pour payer et retirer.');
}

/* ==================== INSCRIPTION & LOCATION ==================== */
function inscriptionPage() {
  if (!U || U.role !== 'admin') {
    return `
      <div class="wrap"><section class="sec">
        <div class="card" style="max-width:560px;margin:28px auto;text-align:center;padding:34px 24px">
          <span class="chip brand" style="margin-bottom:12px">Inscriptions au Centre</span>
          <h2 class="serif" style="margin-bottom:10px">Inscription réservée à l'administration</h2>
          <p style="color:var(--muted);margin:0 0 20px;line-height:1.6">L'inscription des élèves et la création des comptes <b>@excellence.tn</b> s'effectuent exclusivement par l'administration du centre.<br>Contactez-nous ou passez à l'accueil pour inscrire votre enfant.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <a class="btn brand" href="#/contact">📍 Nous contacter</a>
            <a class="btn ghost" href="#/login">🔐 Connexion</a>
          </div>
        </div>
      </section></div>`;
  }
  setTimeout(() => { location.hash = '#/admin/stu'; }, 0);
  return '<div class="wrap" style="padding:60px;text-align:center;color:var(--muted)">Redirection vers Admin → Élèves…</div>';
}
async function sendReg(e, isModal = false) {
  e.preventDefault();
  const f = e.target;
  const matieres = collectCheckedSubjects(f);
  const o = Object.fromEntries(new FormData(f));
  if (!validateRegPayload(o, matieres)) return;
  const payload = {
    ...o, matieres,
    email_verify_token: VERIFY_STATE.email.token,
    phone_verify_token: VERIFY_STATE.phone.token,
    attachment: PENDING_ATT.reg || undefined
  };
  await api('inscription', 'POST', payload);
  resetVerifyState();
  f.reset();
  clearAttachment('reg', isModal ? 'reg-modal-att-prev' : 'reg-page-att-prev');
  if (isModal) closeModal();
  await refreshNotifs();
  toast('Élève inscrit ! Demande envoyée à l\'administration.');
  if (!isModal && U && U.role === 'client') { location.hash = '#/account'; route(); }
}

function locationSection() {
  return `
    <div class="sec-head">
      <div><div class="eyebrow">Contact & Localisation</div><h2>Contactez-nous ou visitez le centre</h2>
      <p class="sec-sub">Une question sur les cours, les horaires ou la bibliothèque ? Écrivez-nous directement ou appelez-nous.</p></div>
    </div>
    <div class="loc-grid" style="margin-bottom:24px">
      <div class="card">
        <h3 style="font-size:21px;color:var(--navy);margin-bottom:10px">${esc(S.name)}</h3>
        ${contactChannelsHtml()}
        <div class="info-list">
          <div class="info-item"><div class="info-ic">${IC.pin}</div><div><strong>Adresse</strong><br>${esc(S.address)}</div></div>
          <div class="info-item"><div class="info-ic">${IC.call}</div><div><strong>Téléphone</strong><br><a href="tel:${esc(S.phone)}">${esc(S.phone)}</a></div></div>
          <div class="info-item"><div class="info-ic">${IC.mail}</div><div><strong>Email</strong><br><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></div></div>
          <div class="info-item"><div class="info-ic">${IC.clock}</div><div><strong>Horaires</strong><br>${esc(S.hours)}</div></div>
        </div>
      </div>
      <div class="card">
        <h3 style="font-size:20px;color:var(--navy);margin-bottom:14px">Envoyer un message au centre</h3>
        ${contactFormHtml(false)}
      </div>
    </div>
    <iframe class="map" style="min-height:320px" loading="lazy" src="https://www.google.com/maps?q=${encodeURIComponent(S.map || '')}&output=embed"></iframe>`;
}

/* ==================== AUTH & RESET PASSWORD ==================== */
function switchAuthMode(m, inModal) {
  authMode = m;
  if (m === 'reset' || m === 'in') resetState = { step: 1, email: '', demoCode: '' };
  if (inModal) {
    const title = m === 'reset' ? 'Réinitialiser le mot de passe' : m === 'up' ? 'Créer un compte' : "Connexion — Centre l'Excellence";
    openFloatWindow(title, loginInnerHtml(true), 'sm');
  } else {
    route();
  }
}
function loginInnerHtml(inModal = false) {
  return `
    <div style="text-align:center;margin-bottom:14px">
      <h3 style="margin:0 0 4px">Connexion sécurisée</h3>
      <p style="color:var(--muted);font-size:12.5px;margin:0">Accédez à votre espace personnel.</p>
    </div>
    <form class="form-grid" style="grid-template-columns:1fr" onsubmit="doLogin(event)">
      <div class="field"><label>Identifiant *</label><input type="email" name="email" required autocomplete="username"></div>
      <div class="field"><label>Mot de passe *</label><input type="password" name="password" required minlength="6" autocomplete="current-password"></div>
      <button class="btn brand lg">Se connecter</button>
    </form>
    <div style="margin-top:14px;text-align:center;font-size:11.5px;color:var(--muted);line-height:1.5">
      🔒 Connexion chiffrée AES-256 · Protection anti-intrusion active.<br>
      Inscription ou mot de passe oublié ? Contactez l'administration du centre.
    </div>`;
}
function loginPage() {
  if (U) {
    const dest = U.role === 'admin' ? '#/admin' : U.role === 'prof' ? '#/prof' : '#/account';
    setTimeout(() => { location.hash = dest; }, 0);
    return '<div class="wrap" style="padding:60px 20px;text-align:center;color:var(--muted)">Redirection vers votre espace…</div>';
  }
  return `<div class="auth-wrap"><div class="card">${loginInnerHtml(false)}</div></div>`;
}
let _authBusy = false;
async function doLogin(e) {
  e.preventDefault();
  if (_authBusy) return;
  _authBusy = true;
  const btn = e.target.querySelector('button[type="submit"], button:not([type])');
  if (btn) { btn.disabled = true; btn.dataset.orig = btn.textContent; btn.textContent = 'Connexion…'; }
  try {
    const d = await api('login', 'POST', Object.fromEntries(new FormData(e.target)));
    await finishLogin(d.user, false);
  } finally {
    _authBusy = false;
    if (btn) { btn.disabled = false; btn.textContent = btn.dataset.orig || 'Se connecter'; }
  }
}
window.updateExcellenceIdPreview = function updateExcellenceIdPreview(name, boxId) {
  const el = document.getElementById(boxId);
  if (!el) return;
  const slug = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 40);
  el.innerHTML = slug ? `🆔 Identifiant de connexion : <code style="background:rgba(37,99,235,.12);padding:2px 7px;border-radius:6px">${esc(slug)}@excellence.tn</code>` : '';
};
async function doSignup(e) {
  e.preventDefault();
  if (_authBusy) return;
  const o = Object.fromEntries(new FormData(e.target));
  const needSms = S?.require_phone_verify !== false;
  if (needSms && !isVerifiedFor('phone', o.phone)) {
    toast('Veuillez vérifier votre numéro de téléphone par SMS (bouton Vérifier)', 'err');
    return;
  }
  const cleanCin = String(o.cin || '').replace(/\D+/g, '');
  if (!/^\d{8}$/.test(cleanCin)) {
    toast("Numéro de Carte d'Identité (CIN) invalide (8 chiffres requis)", 'err');
    return;
  }
  if (!_pendingCinPhoto) {
    toast("Veuillez joindre la photo de votre Carte d'Identité (CIN)", 'err');
    return;
  }
  _authBusy = true;
  const btn = e.target.querySelector('button[type="submit"], button:not([type])');
  if (btn) { btn.disabled = true; btn.dataset.orig = btn.textContent; btn.textContent = 'Création…'; }
  try {
    const res = await api('signup', 'POST', { ...o, cin: cleanCin, cin_photo: _pendingCinPhoto, phone_verify_token: VERIFY_STATE.phone.token });
    const loginEmail = res.login_email || o.email;
    _pendingCinPhoto = '';
    resetVerifyState();
    const d = await api('login', 'POST', { email: loginEmail, password: o.password });
    await finishLogin(d.user, true);
    toast(`✅ Votre identifiant de connexion : ${loginEmail}`);
  } finally {
    _authBusy = false;
    if (btn) { btn.disabled = false; btn.textContent = btn.dataset.orig || 'Créer mon compte vérifié'; }
  }
}
async function quickLogin(email, password) {
  if (_authBusy) return;
  _authBusy = true;
  try {
    const d = await api('login', 'POST', { email, password });
    await finishLogin(d.user, false);
  } finally {
    _authBusy = false;
  }
}
async function finishLogin(user, isNewAccount = false) {
  U = user; PORTAL = null; closeModal();
  if (window.OfflineSync) {
    OfflineSync.saveUser(U);
    setTimeout(() => OfflineSync.prewarmUserCache(true), 1200);
  }
  toast('Bienvenue ' + U.name);
  const target = (pendingInscription && U.role === 'client')
    ? '#/inscription'
    : (U.role === 'admin' ? '#/admin' : U.role === 'prof' ? '#/prof' : '#/account');
  pendingInscription = false;
  if (location.hash === target) route();
  else location.hash = target;
  refreshNotifs().catch(() => {});
  pingPresence(false).catch(() => {});
  registerWebPush().catch(() => {});
  setTimeout(() => pollIncomingCall(), 300);
  setTimeout(() => renderPaymentSuspendGate(), 320);
  setTimeout(() => renderMandatoryKycGate(), 350);
  if (isNewAccount) setTimeout(() => maybeStartTutorial(), 550);
}
async function reqReset(e, inModal) {
  const o = fd(e);
  const btn = e.target.querySelector('button');
  if (btn) { btn.disabled = true; btn.textContent = 'Envoi en cours…'; }
  try {
    const d = await api('reset/request', 'POST', o);
    resetState = {
      step: 2,
      email: o.email,
      phone: o.phone || '',
      demoCode: d.demo_code || '',
      emailSent: !!d.email_sent,
      smsSent: !!d.sms_sent,
      maskedPhone: d.masked_phone || '',
    };
    const msg = (d.email_sent && d.sms_sent)
      ? 'Code envoyé par Gmail et SMS !'
      : d.email_sent ? 'Code envoyé par Gmail !'
      : d.sms_sent ? 'Code envoyé par SMS !'
      : 'Code généré (mode démo)';
    toast(msg);
    inModal ? openFloatWindow("Réinitialisation", loginInnerHtml(true), 'sm') : route();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Envoyer le code (Gmail / SMS)'; }
  }
}
async function confirmReset(e, inModal) {
  const o = fd(e);
  await api('reset/confirm', 'POST', { email: resetState.email, code: o.code, password: o.password });
  authMode = 'in'; resetState = { step: 1, email: '', demoCode: '' };
  toast('Mot de passe réinitialisé !');
  inModal ? openFloatWindow("Connexion", loginInnerHtml(true), 'sm') : route();
}

/* ==================== STUDENT HUB (EMPLOI, EXAMENS, CADEAUX, JEUX) ==================== */
async function studentHubPage() {
  try { PORTAL = await api('student/portal'); } catch { PORTAL = { authorized: false, children: [], pending_regs: [], timetable: [], exams: [], gifts: [], claims: [] }; }
  renderStudentHub();
}

window.renderStudentHub = function renderStudentHub() {
  // Games & Gifts strictly restricted to logged-in Parents / Clients (role === 'client')
  if (!U || U.role !== 'client') {
    const isAdm = U && U.role === 'admin';
    $('#view').innerHTML = `
      <div class="wrap"><section class="sec">
        <div class="card" style="max-width:540px;margin:30px auto;text-align:center;padding:38px 26px">
          <span class="chip gold" style="margin-bottom:12px">Accès réservé aux Parents / Élèves</span>
          <h2 class="serif" style="margin-bottom:10px">${isAdm ? 'Espace réservé aux Parents' : 'Connectez-vous pour accéder aux Jeux & Suivi'}</h2>
          <p style="color:var(--muted);margin:0 0 22px">${isAdm
            ? "Les jeux et récompenses sont réservés aux comptes Parents / Élèves. En tant qu'administrateur, gérez le centre depuis votre tableau de bord."
            : "L'emploi du temps, le suivi des examens, les jeux (3 niveaux × 30 questions) et les cadeaux sont réservés aux comptes Parents / Élèves connectés."}</p>
          ${isAdm
            ? `<a class="btn brand lg" href="#/admin">Aller à l'Administration</a>`
            : `<button class="btn brand lg" onclick="openLoginFloat()">${IC.user} Connexion Espace Parent</button>`}
        </div>
      </section></div>`;
    return;
  }
  // Lock everything (Emploi du temps, Examens, Jeux, Cadeaux) until Admin approves at least 1 child!
  if (!PORTAL || !PORTAL.authorized) {
    const pend = PORTAL?.pending_regs || [];
    $('#view').innerHTML = `
      <div class="wrap"><section class="sec">
        <div class="card" style="max-width:580px;margin:30px auto;text-align:center;padding:40px 28px">
          <span class="chip bad" style="margin-bottom:12px">${IC.shield} Accès bloqué — En attente d'autorisation</span>
          <h2 class="serif" style="margin-bottom:10px">Validation de l'administration requise</h2>
          <p style="color:var(--muted);margin:0 0 18px;font-size:14.5px">
            L'accès à <b>l'Emploi du temps</b>, au <b>Suivi des Examens</b>, aux <b>Jeux Éducatifs</b> et aux <b>Cadeaux</b> est bloqué tant que l'administration n'a pas encore accepté l'inscription de votre élève.
          </p>
          ${pend.length ? `
            <div style="text-align:left;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:20px">
              <div style="font-size:12px;font-weight:800;color:var(--muted);margin-bottom:6px">DEMANDE(S) EN ATTENTE :</div>
              ${pend.map(r => `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0"><span><b>${esc(r.prenom + ' ' + r.nom)}</b> · ${esc(r.niveau)}</span><span class="chip gold">En attente</span></div>`).join('')}
            </div>` : ''}
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <a class="btn brand" href="#/contact">📍 Contacter le centre</a>
            <a class="btn soft" href="#/account">Voir Mon Compte</a>
            <button class="btn ghost" onclick="studentHubPage()">↻ Vérifier l'autorisation</button>
          </div>
        </div>
      </section></div>`;
    return;
  }
  const gs = window.GameState;
  const pts = gs ? gs.data.points : 0;
  const compCount = gs ? gs.data.completed.length : 0;
  const tabs = [
    ['cours', IC.book, 'Cours & Vidéos'],
    ['emp', IC.cal, 'Emploi du temps'],
    ['exam', IC.file, 'Suivi Examens'],
    ['cadeau', IC.gift, 'Cadeaux (' + pts + ' pts)'],
    ['jeux', IC.game, 'Jeux · 3 Niveaux (' + compCount + '/3)'],
  ];
  let content = '';
  if (stab === 'cours') content = window.renderStudentCoursesTab ? renderStudentCoursesTab() : '';
  else if (stab === 'emp') content = renderTimetableTab();
  else if (stab === 'exam') content = renderExamsTab();
  else if (stab === 'cadeau') content = renderGiftsTab();
  else content = renderGamesTab();

  $('#view').innerHTML = `
    <div class="wrap"><section class="sec">
      <div class="sec-head">
        <div>
          <div class="eyebrow">Espace Parent & Élève</div>
          <h2>Suivi Scolaire, Cadeaux & Jeux</h2>
          <p class="sec-sub">Consultez votre emploi du temps, vos examens, relevez les 3 défis de 30 questions (0 erreur) et gagnez des cadeaux !</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <a class="btn sm ghost" href="#/account">${IC.wallet} Mes Paiements</a>
          <div class="chip gold" style="padding:8px 14px;font-size:13.5px">${IC.award} ${pts} Points Excellence</div>
        </div>
      </div>
      <div class="hub-tabs">
        ${tabs.map(([k, ic, lbl]) => `<a href="#/student/${k}" class="${stab === k ? 'on' : ''}">${ic}<span>${lbl}</span></a>`).join('')}
      </div>
      ${content}
    </section></div>`;
};

const TT_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

function normDayName(d) {
  const raw = String(d || '').trim();
  const s = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const map = {
    lundi: 'Lundi', lun: 'Lundi', monday: 'Lundi', mon: 'Lundi', 'الإثنين': 'Lundi', 'الاثنين': 'Lundi', 'إثنين': 'Lundi', 'اثنين': 'Lundi',
    mardi: 'Mardi', mar: 'Mardi', tuesday: 'Mardi', tue: 'Mardi', 'الثلاثاء': 'Mardi', 'ثلاثاء': 'Mardi',
    mercredi: 'Mercredi', mer: 'Mercredi', wednesday: 'Mercredi', wed: 'Mercredi', 'الأربعاء': 'Mercredi', 'الاربعاء': 'Mercredi', 'أربعاء': 'Mercredi', 'اربعاء': 'Mercredi',
    jeudi: 'Jeudi', jeu: 'Jeudi', thursday: 'Jeudi', thu: 'Jeudi', 'الخميس': 'Jeudi', 'خميس': 'Jeudi',
    vendredi: 'Vendredi', ven: 'Vendredi', friday: 'Vendredi', fri: 'Vendredi', 'الجمعة': 'Vendredi', 'جمعة': 'Vendredi',
    samedi: 'Samedi', sam: 'Samedi', saturday: 'Samedi', sat: 'Samedi', 'السبت': 'Samedi', 'سبت': 'Samedi',
    dimanche: 'Dimanche', dim: 'Dimanche', sunday: 'Dimanche', sun: 'Dimanche', 'الأحد': 'Dimanche', 'الاحد': 'Dimanche', 'أحد': 'Dimanche', 'احد': 'Dimanche',
  };
  return map[s] || map[raw] || raw;
}

function parseTimeRangeMin(t) {
  const matches = [...String(t || '').matchAll(/(\d{1,2})(?:\s*[:h]\s*(\d{2}))?/gi)];
  if (!matches.length) return null;
  const toM = m => (+m[1]) * 60 + (+(m[2] || 0));
  const st = toM(matches[0]);
  const en = matches.length >= 2 ? toM(matches[1]) : st + 90;
  return [st, Math.max(st + 15, en)];
}

function timeRangesOverlap(a, b) {
  if (String(a || '').trim() === String(b || '').trim()) return true;
  const ra = parseTimeRangeMin(a), rb = parseTimeRangeMin(b);
  if (!ra || !rb) return false;
  return ra[0] < rb[1] && rb[0] < ra[1];
}

function ttTimeSortKey(t) {
  const r = parseTimeRangeMin(t);
  return r ? r[0] : 9999;
}

function colorFor(map, text, fallback = '#1e3a8a') {
  if (!text || !map) return fallback;
  const low = String(text).trim().toLowerCase();
  for (const [k, v] of Object.entries(map)) {
    if (k.toLowerCase() === low) return v;
  }
  for (const [k, v] of Object.entries(map)) {
    const kl = k.toLowerCase();
    if (low.includes(kl) || kl.includes(low)) return v;
  }
  return fallback;
}
function subjectColor(subj) { return colorFor(S.subject_colors, subj, '#1e3a8a'); }
function levelColor(lvl) { return colorFor(S.level_colors, lvl, '#d97706'); }
function subjBadge(subj) { return `<span class="color-chip" style="background:${subjectColor(subj)}">${esc(subj || '—')}</span>`; }
function lvlBadge(lvl) { return `<span class="color-chip" style="background:${levelColor(lvl)}">${esc(lvl || '—')}</span>`; }

function getWeekDates(offsetWeeks = 0) {
  const now = new Date();
  const dow = (now.getDay() + 6) % 7; // 0 = Mon
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow + offsetWeeks * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const lbl = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
    return { day: TT_DAYS[i], iso, lbl, isToday: iso === today() };
  });
}

function timetableSlotsForDate(tt, isoDate, sessions = []) {
  const dt = new Date(isoDate + 'T12:00:00');
  const dayName = TT_DAYS[(dt.getDay() + 6) % 7];
  const fromTt = (tt || []).filter(x => x.date ? x.date === isoDate : normDayName(x.day) === dayName);
  const fromSes = (sessions || []).filter(s => s.date === isoDate).map(s => ({
    id: s.id, day: dayName, date: s.date,
    time: `${s.start_time || '17:00'} – ${s.end_time || calcEndTimeClient(s.start_time, s.hours)}`,
    subject: s.subject || 'Séance',
    teacher: nameOf(A.teachers || [], s.teacher),
    level: s.level || 'Séance',
    room: s.room || 'Salle 1',
    isSession: true,
  }));
  return [...fromTt, ...fromSes].sort((a, b) => ttTimeSortKey(a.time) - ttTimeSortKey(b.time));
}

function openTimetableDayModal(isoDate, isAdmin = false) {
  const raw = isAdmin ? (A.timetable || []) : (PORTAL?.timetable || []);
  const tt = ttLevel === 'Tous' ? raw : raw.filter(x => x.level === ttLevel);
  const slots = timetableSlotsForDate(tt, isoDate, isAdmin ? (A.sessions || []) : []);
  const dt = new Date(isoDate + 'T12:00:00');
  const dayName = TT_DAYS[(dt.getDay() + 6) % 7];
  openFloatWindow(`Emploi du temps — ${dayName} ${isoDate}`, `
    ${slots.length ? slots.map(s => {
      const sc = subjectColor(s.subject);
      return `<div class="tt-slot" style="border-left-color:${sc};background:${sc}16;margin-bottom:10px;padding:10px 12px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <strong style="color:${sc};font-size:14px">${esc(s.subject)}</strong>
          <span class="chip">${esc(s.time)}</span>
        </div>
        <div class="tt-meta" style="margin:4px 0">${esc(s.teacher)}</div>
        <div class="tt-tags">
          ${lvlBadge(s.level)}
          <span class="chip">${esc(s.room || '—')}</span>
          ${s.date ? '<span class="chip gold">Date précise</span>' : '<span class="chip gray">Hebdomadaire</span>'}
          ${isAdmin && s.id && !s.isSession ? `<button class="btn sm bad" style="margin-left:auto" onclick="closeModal();delDoc('timetable',${jse(s.id)})">Supprimer</button>` : ''}
        </div>
      </div>`;
    }).join('') : '<p style="color:var(--muted)">Aucun cours prévu ce jour.</p>'}
    ${isAdmin ? `<div style="margin-top:14px;display:flex;justify-content:flex-end"><button class="btn brand sm" onclick="quickAddTimetableForDate(${jse(isoDate)})">+ Ajouter un créneau ce jour</button></div>` : ''}
  `, 'sm');
}

function quickAddTimetableForDate(isoDate) {
  closeModal();
  const dt = new Date(isoDate + 'T12:00:00');
  const dayName = TT_DAYS[(dt.getDay() + 6) % 7];
  const f = document.getElementById('adm-tt-form');
  if (!f) return;
  if (f.day) f.day.value = dayName;
  if (f.date) f.date.value = isoDate;
  f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  toast(`Formulaire pré-rempli pour le ${dayName} ${isoDate}`);
}

function adminPickTimetableCell(day, time, isoDate = '', room = '') {
  const rooms = getRooms();
  const selRoom = room || adminAvailRoom || rooms[0] || 'Salle 1';
  openFloatWindow(`Ajouter sur l'emploi — ${day} · ${time}`, `
    <form class="form-grid" onsubmit="submitAdminTimetableModal(event)">
      <div class="field"><label>Jour *</label><select name="day" required>${TT_DAYS.map(d => `<option value="${d}" ${d === day ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
      <div class="field"><label>Horaire *</label><input name="time" required value="${esc(time)}"></div>
      <div class="field"><label>Date précise (optionnel)</label><input type="date" name="date" value="${esc(isoDate || '')}"></div>
      <div class="field"><label>Salle *</label><select name="room">${rooms.map(r => `<option value="${esc(r)}" ${r === selRoom ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></div>
      <div class="field"><label>Matière *</label><input name="subject" required placeholder="Ex: Mathématiques"></div>
      <div class="field"><label>Professeur *</label><input name="teacher" list="tt-profs-m" required placeholder="Prof..."><datalist id="tt-profs-m">${(A.teachers || []).map(t => `<option value="${esc(t.nom)}">`).join('')}</datalist></div>
      <div class="field"><label>Niveau / Branche *</label><select name="level" required>${levelSelectOptionsHtml()}</select></div>
      <div class="field"><label>Élève spécifique (optionnel)</label><select name="student_id"><option value="">— Tout le niveau —</option>${(A.students || []).map(st => `<option value="${esc(st.id)}">${esc(st.nom)} (${esc(st.niveau || '')})</option>`).join('')}</select></div>
      <div class="field full"><button class="btn brand lg" style="width:100%">Ajouter à l'emploi du temps</button></div>
    </form>`);
}

async function submitAdminTimetableModal(e) {
  const o = fd(e);
  closeModal();
  await mut(() => api('c/timetable', 'POST', o), 'Créneau ajouté à l\'emploi du temps !');
}

function timetableTableHtml(rawTt, isAdmin = false) {
  const all = (rawTt || []).map(x => ({ ...x, day: normDayName(x.day) }));
  const levels = ['Tous', ...new Set(all.map(x => x.level).filter(Boolean))];
  if (!levels.includes(ttLevel)) ttLevel = 'Tous';
  const tt = ttLevel === 'Tous' ? all : all.filter(x => x.level === ttLevel);

  const rerender = isAdmin ? 'renderAdmin()' : 'renderStudentHub()';
  const effView = isAdmin ? ttView : 'grid';
  const controls = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        ${isAdmin ? `<div class="pills">
          <button class="${effView === 'grid' ? 'on' : ''}" onclick="ttView='grid';${rerender}">Semaine</button>
          <button class="${effView === 'month' ? 'on' : ''}" onclick="ttView='month';${rerender}">Mois</button>
          <button class="${effView === 'list' ? 'on' : ''}" onclick="ttView='list';${rerender}">Liste</button>
        </div>` : '<span class="chip brand">Emploi de cette semaine uniquement</span>'}
        ${levels.length > 1 ? `<select onchange="ttLevel=this.value;${rerender}" style="padding:7px 10px;font-size:13px">${levels.map(lv => `<option value="${esc(lv)}" ${lv === ttLevel ? 'selected' : ''}>${esc(lv)}</option>`).join('')}</select>` : ''}
      </div>
      <button class="btn sm ghost" onclick="printTimetable(${isAdmin ? 'true' : 'false'})">${IC.print} Imprimer</button>
    </div>`;

  if (effView === 'month') {
    const [yr, mo] = ttMonthStr.split('-').map(Number);
    const first = new Date(yr, mo - 1, 1);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const startPad = (first.getDay() + 6) % 7; // Mon=0
    const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    const shiftM = delta => {
      const d = new Date(yr, mo - 1 + delta, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    };
    const cells = [];
    for (let i = 0; i < startPad; i++) cells.push('<div class="cal-cell empty"></div>');
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const iso = `${yr}-${String(mo).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      const slots = timetableSlotsForDate(tt, iso, isAdmin ? (A.sessions || []) : []);
      const isT = iso === today();
      cells.push(`
        <div class="cal-cell ${isT ? 'today' : ''}" onclick="openTimetableDayModal(${jse(iso)},${isAdmin ? 'true' : 'false'})">
          <div class="cal-day-num"><span>${dayNum}</span>${slots.length ? `<small>${slots.length}</small>` : ''}</div>
          <div class="cal-pills">
            ${slots.slice(0, 3).map(s => {
              const sc = subjectColor(s.subject);
              return `<div class="cal-pill" style="background:${sc}20;border-left:3px solid ${sc};color:${sc}"><b>${esc((s.time || '').slice(0, 5))}</b> ${esc(s.subject)}</div>`;
            }).join('')}
            ${slots.length > 3 ? `<div class="cal-more">+${slots.length - 3} autre(s)</div>` : ''}
          </div>
        </div>`);
    }
    return `<div class="card">${controls}
      <div class="cal-nav">
        <button class="btn sm ghost" onclick="ttMonthStr=${jse(shiftM(-1))};${rerender}">‹ Mois préc.</button>
        <strong>${monthNames[mo - 1]} ${yr}</strong>
        <div style="display:flex;gap:6px">
          <button class="btn sm soft" onclick="ttMonthStr=today().slice(0,7);${rerender}">Aujourd'hui</button>
          <button class="btn sm ghost" onclick="ttMonthStr=${jse(shiftM(1))};${rerender}">Mois suiv. ›</button>
        </div>
      </div>
      <div class="cal-grid-wrap">
        <div class="cal-head">${TT_DAYS.map(d => `<div>${d.slice(0, 3)}</div>`).join('')}</div>
        <div class="cal-grid">${cells.join('')}</div>
      </div>
    </div>`;
  }

  if (!tt.length) {
    return `<div class="card">${controls}<p style="color:var(--muted);margin:8px 0">Aucun créneau dans l'emploi du temps.</p></div>`;
  }

  if (effView === 'list') {
    const sorted = [...tt].sort((a, b) => {
      const da = TT_DAYS.indexOf(a.day), db = TT_DAYS.indexOf(b.day);
      if (da !== db) return (da === -1 ? 99 : da) - (db === -1 ? 99 : db);
      return ttTimeSortKey(a.time) - ttTimeSortKey(b.time);
    });
    return `<div class="card">${controls}
      <div class="tbl"><table>
        <tr><th>Jour / Date</th><th>Horaire</th><th>Matière</th><th>Professeur</th><th>Niveau</th><th>Salle</th>${isAdmin ? '<th></th>' : ''}</tr>
        ${sorted.map(s => `<tr>
          <td><b>${esc(s.day)}</b>${s.date ? `<br><small style="color:var(--brand)">${esc(s.date)}</small>` : ''}</td>
          <td style="white-space:nowrap;color:var(--brand);font-weight:700">${esc(s.time)}</td>
          <td>${subjBadge(s.subject)}</td>
          <td>${esc(s.teacher)}</td>
          <td>${lvlBadge(s.level)}</td>
          <td><span class="chip">${esc(s.room || '—')}</span></td>
          ${isAdmin ? `<td><button class="btn sm bad" onclick="delDoc('timetable',${jse(s.id)})">${IC.x}</button></td>` : ''}
        </tr>`).join('')}
      </table></div>
    </div>`;
  }

  // Weekly Matrix Table (Rows = Time Slots, Columns = Days of selected week)
  const weekDays = getWeekDates(isAdmin ? ttWeekOffset : 0);
  const weekIsos = new Set(weekDays.map(w => w.iso));
  const linkedSids = new Set(tt.map(x => x.session_id).filter(Boolean));
  const sesForWeek = isAdmin ? (A.sessions || []).filter(s => s.date && weekIsos.has(s.date) && !linkedSids.has(s.id)).map(s => {
    const dt = new Date(s.date + 'T12:00:00');
    const st = String(s.start_time || '17:00');
    const en = String(s.end_time || calcEndTimeClient(st, s.hours));
    return {
      id: s.id, day: TT_DAYS[(dt.getDay() + 6) % 7], date: s.date,
      time: `${st.replace(':', 'h')} – ${en.replace(':', 'h')}`,
      subject: s.subject || 'Séance', teacher: nameOf(A.teachers || [], s.teacher),
      level: s.level || 'Séance', room: s.room || 'Salle 1', isSession: true,
    };
  }) : [];
  const weekTt = [...tt.filter(x => !x.date || weekIsos.has(x.date)), ...sesForWeek];
  const hasSunday = weekTt.some(s => s.day === 'Dimanche');
  const days = hasSunday ? weekDays : weekDays.slice(0, 6);
  const times = [...new Set(weekTt.map(s => s.time))].sort((a, b) => ttTimeSortKey(a) - ttTimeSortKey(b));

  return `<div class="card">${controls}
    <div class="cal-nav">
      ${isAdmin ? `<button class="btn sm ghost" onclick="ttWeekOffset--;${rerender}">‹ Semaine préc.</button>` : '<span></span>'}
      <strong>Cette semaine : du ${weekDays[0].lbl} au ${weekDays[6].lbl}</strong>
      ${isAdmin ? `<div style="display:flex;gap:6px">
        ${ttWeekOffset !== 0 ? `<button class="btn sm soft" onclick="ttWeekOffset=0;${rerender}">Cette semaine</button>` : ''}
        <button class="btn sm ghost" onclick="ttWeekOffset++;${rerender}">Semaine suiv. ›</button>
      </div>` : '<span></span>'}
    </div>
    <div class="tbl">
      <table class="tt-matrix">
        <thead>
          <tr><th style="width:115px">Horaire</th>${days.map(d => `<th class="${d.isToday ? 'tt-today-th' : ''}">${d.day}<br><small style="font-weight:600;opacity:.8">${d.lbl}</small></th>`).join('')}</tr>
        </thead>
        <tbody>
          ${times.map(tm => `
            <tr>
              <td class="tt-hour-col">${esc(tm)}</td>
              ${days.map(d => {
                const slots = weekTt.filter(x => (x.date ? x.date === d.iso : x.day === d.day) && x.time === tm);
                if (!slots.length) return isAdmin
                  ? `<td><button type="button" class="avail-free" style="width:100%" onclick="adminPickTimetableCell(${jse(d.day)},${jse(tm)},${jse(d.iso)})">+ Libre</button></td>`
                  : `<td><div class="tt-empty">—</div></td>`;
                return `<td>${slots.map(s => {
                  const sc = subjectColor(s.subject);
                  return `
                  <div class="tt-slot" style="border-left-color:${sc};background:${sc}16">
                    <strong style="color:${sc}">${esc(s.subject)}</strong>
                    <div class="tt-meta">${esc(s.teacher)}</div>
                    <div class="tt-tags">
                      ${lvlBadge(s.level)}
                      <span class="chip">${esc(s.room || '—')}</span>
                      ${s.date ? '<span class="chip gold" style="font-size:10px">Ponctuel</span>' : ''}
                      ${isAdmin && s.id && !s.isSession ? `<button class="btn sm bad" style="padding:2px 6px;font-size:10px;margin-left:auto" onclick="delDoc('timetable',${jse(s.id)})">✕</button>` : ''}
                    </div>
                  </div>`;
                }).join('')}</td>`;
              }).join('')}
            </tr>`).join('') || '<tr><td colspan="7" style="color:var(--muted);padding:18px;text-align:center">Aucun créneau sur cette semaine.</td></tr>'}
        </tbody>
      </table>
    </div>
  </div>`;
}

function printTimetable(isAdmin = false) {
  const raw = isAdmin ? (A.timetable || []) : (PORTAL?.timetable || []);
  const linkedSids = new Set(raw.map(x => x.session_id).filter(Boolean));
  const sesRows = isAdmin ? (A.sessions || []).filter(s => s.date && !linkedSids.has(s.id)).map(s => {
    const dt = new Date(s.date + 'T12:00:00');
    const st = String(s.start_time || '17:00');
    const en = String(s.end_time || calcEndTimeClient(st, s.hours));
    return {
      day: TT_DAYS[(dt.getDay() + 6) % 7], date: s.date,
      time: `${st.replace(':', 'h')} – ${en.replace(':', 'h')}`,
      subject: s.subject || 'Séance', teacher: nameOf(A.teachers || [], s.teacher),
      level: s.level || 'Séance', room: s.room || 'Salle 1',
    };
  }) : [];
  const all = [...raw.map(x => ({ ...x, day: normDayName(x.day) })), ...sesRows];
  const tt = ttLevel === 'Tous' ? all : all.filter(x => x.level === ttLevel);
  const hasSunday = tt.some(s => s.day === 'Dimanche');
  const days = hasSunday ? TT_DAYS : TT_DAYS.slice(0, 6);
  const times = [...new Set(tt.map(s => s.time))].sort((a, b) => ttTimeSortKey(a) - ttTimeSortKey(b));
  const w = window.open('');
  if (!w) { toast('Autorisez les fenêtres popup pour imprimer', 'err'); return; }
  w.document.write(`<!DOCTYPE html><html><head><title>Emploi du temps — ${esc(S.name)}</title><style>body{font-family:Segoe UI,sans-serif;max-width:1050px;margin:24px auto;color:#0f172a}header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0b162c;padding-bottom:12px;margin-bottom:18px}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#0b162c;color:#fff;padding:9px;border:1px solid #0b162c}td{border:1px solid #cbd5e1;padding:8px;vertical-align:top}.hr{background:#f1f5f9;font-weight:700;text-align:center;white-space:nowrap}.slot{background:#eff6ff;border-left:3px solid #1e3a8a;padding:6px;margin-bottom:4px;border-radius:4px}</style></head>
  <body><header><div style="display:flex;align-items:center;gap:12px"><img src="/img/logo.jpg" style="width:46px;height:46px;border-radius:10px"><div><h1 style="margin:0;font-size:20px">${esc(S.name)} — Emploi du temps</h1><small>${esc(ttLevel === 'Tous' ? 'Tous les niveaux' : ttLevel)} · ${esc(S.address)}</small></div></div><div>${today()}</div></header>
  <table><tr><th>Horaire</th>${days.map(d => `<th>${d}</th>`).join('')}</tr>
  ${times.map(tm => `<tr><td class="hr">${esc(tm)}</td>${days.map(d => {
    const slots = tt.filter(x => x.day === d && x.time === tm);
    return `<td>${slots.map(s => `<div class="slot"><b>${esc(s.subject)}</b><br>${esc(s.teacher)}<br><small>${esc(s.level || '')} · ${esc(s.room || '')}${s.date ? ' · ' + esc(s.date) : ''}</small></div>`).join('') || '—'}</td>`;
  }).join('')}</tr>`).join('')}</table></body></html>`);
  w.document.close(); w.print();
}

function renderTimetableTab() {
  const ch = PORTAL?.children || [];
  if (!ch.length) return timetableTableHtml(PORTAL?.timetable || [], false);
  if (!selectedChildId || !ch.some(c => c.id === selectedChildId)) selectedChildId = ch[0].id;
  const activeChild = ch.find(c => c.id === selectedChildId) || ch[0];
  const childTt = Array.isArray(activeChild.timetable) ? activeChild.timetable : (PORTAL?.timetable || []);
  const header = `
    <div class="card" style="margin-bottom:14px;padding:12px 16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span style="font-size:13px;color:var(--muted);font-weight:700">${ch.length > 1 ? 'Choisir un enfant :' : 'Emploi du temps de :'}</span>
        <div class="pills">
          ${ch.map(c => `<button class="${c.id === activeChild.id ? 'on' : ''}" onclick="selectedChildId=${jse(c.id)};renderStudentHub()">${esc(c.nom)} · ${esc(c.niveau || '')}</button>`).join('')}
        </div>
      </div>
      ${activeChild.matieres ? `<small style="color:var(--muted)">Matières : <b>${esc(activeChild.matieres)}</b></small>` : ''}
    </div>`;
  return header + timetableTableHtml(childTt, false);
}

function renderExamsTab() {
  const ex = PORTAL?.exams || [];
  const upcoming = ex.filter(e => e.status === 'À venir');
  const graded = ex.filter(e => e.note !== null && e.note !== undefined);
  const avg = graded.length ? (graded.reduce((s, e) => s + (+e.note), 0) / graded.length).toFixed(2) : '—';
  return `
    <div class="kpi-grid">
      <div class="kpi gold"><span>Examens à venir</span><b>${upcoming.length}</b></div>
      <div class="kpi ok"><span>Examens corrigés</span><b>${graded.length}</b></div>
      <div class="kpi"><span>Moyenne générale</span><b>${avg}${graded.length ? ' / 20' : ''}</b></div>
    </div>
    <div class="card" style="margin-bottom:20px">
      <h3 style="margin-bottom:14px">Prochains Examens & Devoirs</h3>
      <div class="tbl"><table>
        <tr><th>Date</th><th>Matière</th><th>Type</th><th>Salle & Horaire</th><th>Consignes</th></tr>
        ${upcoming.map(e => `<tr><td><b>${e.date}</b></td><td>${esc(e.subject)}</td><td><span class="chip gold">${esc(e.type)}</span></td><td>${esc(e.room)}</td><td style="color:var(--muted)">${esc(e.comment || '—')}</td></tr>`).join('') || '<tr><td colspan="5">Aucun examen prévu</td></tr>'}
      </table></div>
    </div>
    <div class="card">
      <h3 style="margin-bottom:14px">Résultats & Notes</h3>
      <div class="tbl"><table>
        <tr><th>Date</th><th>Matière</th><th>Type</th><th>Note</th><th>Appréciation</th></tr>
        ${graded.map(e => `<tr><td>${e.date}</td><td><b>${esc(e.subject)}</b></td><td>${esc(e.type)}</td>
          <td><span class="chip ${e.note >= 14 ? 'ok' : e.note >= 10 ? 'gold' : 'bad'}">${e.note} / 20</span></td>
          <td style="color:var(--muted)">${esc(e.comment || '—')}</td></tr>`).join('') || '<tr><td colspan="5">Aucune note</td></tr>'}
      </table></div>
    </div>`;
}

function renderGiftsTab() {
  const gs = window.GameState;
  const gifts = PORTAL?.gifts || [];
  const localClaims = JSON.parse(localStorage.getItem('ce_claims_v1') || '[]');
  const allClaims = [...(PORTAL?.claims || []), ...localClaims.filter(lc => !(PORTAL?.claims || []).some(c => c.code === lc.code))];
  return `
    <div class="grid-3" style="margin-bottom:24px">
      ${gifts.map(g => {
        const unlocked = gs && gs.data.completed.includes(g.level);
        const claimed = allClaims.find(c => c.gift_id === g.id);
        return `<div class="card lift prod-card">
          <div class="prod-img-wrap" style="cursor:default">
            <img src="${esc(g.image)}" alt="${esc(g.title)}">
            <span class="prod-cat">Niveau ${g.level} · ${g.points} pts</span>
          </div>
          <div class="prod-body">
            <div><span class="chip ${unlocked ? 'ok' : 'gray'}">${unlocked ? 'Débloqué !' : 'Terminez le Niveau ' + g.level + ' (30/30)'}</span></div>
            <div class="prod-title" style="cursor:default">${esc(g.title)}</div>
            <p class="prod-desc" style="-webkit-line-clamp:3">${esc(g.desc)}</p>
            <div class="prod-foot">
              ${claimed
                ? `<span class="voucher-code">${esc(claimed.code)}</span>`
                : unlocked
                  ? `<button class="btn ok" style="width:100%" onclick="openClaimGift(${jse(g.id)},${jse(g.title)})">${IC.gift} Réclamer ce cadeau</button>`
                  : `<a class="btn soft" style="width:100%" href="#/student/jeux">${IC.game} Jouer au Niveau ${g.level}</a>`}
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>
    ${allClaims.length ? `
      <div class="card"><h3 style="margin-bottom:14px">Mes bons cadeaux obtenus</h3><div class="tbl"><table>
        <tr><th>Date</th><th>Cadeau</th><th>Code de retrait</th><th>Statut</th></tr>
        ${allClaims.map(c => `<tr><td>${c.date}</td><td><b>${esc(c.gift_title)}</b></td><td><span class="voucher-code">${esc(c.code)}</span></td><td><span class="chip ok">${esc(c.status)}</span></td></tr>`).join('')}
      </table></div></div>` : ''}`;
}

function openClaimGift(giftId, title) {
  openFloatWindow('Réclamer votre cadeau', `
    <p style="margin:0 0 16px;color:var(--muted)">Félicitations ! Remplissez vos coordonnées pour générer votre bon de retrait officiel pour : <strong>${esc(title)}</strong>.</p>
    <form class="form-grid" style="grid-template-columns:1fr" onsubmit="submitGiftClaim(event,${jse(giftId)})">
      <div class="field"><label>Nom complet *</label><input name="nom" required value="${esc(U?.name || '')}"></div>
      <div class="field"><label>Téléphone *</label><input name="tel" required placeholder="+216 ..."></div>
      <button class="btn ok lg">Générer mon bon cadeau ${IC.gift}</button>
    </form>`, 'sm');
}

async function submitGiftClaim(e, giftId) {
  const o = fd(e);
  const res = await api('gifts/claim', 'POST', { gift_id: giftId, nom: o.nom, tel: o.tel });
  const localClaims = JSON.parse(localStorage.getItem('ce_claims_v1') || '[]');
  if (res.claim) {
    localClaims.push(res.claim);
    localStorage.setItem('ce_claims_v1', JSON.stringify(localClaims));
    if (PORTAL) PORTAL.claims = [...(PORTAL.claims || []), res.claim];
  }
  closeModal();
  await refreshNotifs();
  toast('Cadeau validé ! Code : ' + (res.claim?.code || ''));
  renderStudentHub();
}

function renderGamesTab() {
  const gs = window.GameState;
  const levels = window.GAME_LEVELS || [];
  if (!gs || !levels.length) return '<div class="card">Chargement des jeux…</div>';

  // Active Quiz View
  if (gs.activeLevel) {
    const lvl = levels.find(l => l.id === gs.activeLevel);
    const idx = gs.data.progress[lvl.id] || 0;
    const done = idx >= lvl.questions.length;
    if (done) {
      return `
        <div class="card quiz-box" style="text-align:center;padding:38px 26px">
          <span class="chip ok" style="margin-bottom:12px">30 / 30 — Sans aucune faute !</span>
          <h2 class="serif" style="font-size:30px;color:var(--navy);margin-bottom:10px">Niveau ${lvl.id} réussi !</h2>
          <p style="color:var(--muted);margin:0 0 22px">Vous avez remporté <b>+${lvl.rewardPoints} Points Excellence</b> et débloqué votre cadeau : <b>${esc(lvl.giftLabel)}</b>.</p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
            <a class="btn ok lg" href="#/student/cadeau">${IC.gift} Réclamer mon cadeau</a>
            <button class="btn ghost lg" onclick="GameState.exitLevel()">Retour aux niveaux</button>
          </div>
        </div>`;
    }
    const q = lvl.questions[idx];
    const pct = Math.round((idx / lvl.questions.length) * 100);
    const letters = ['A', 'B', 'C', 'D'];
    return `
      <div class="card quiz-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
          <div>
            <span class="chip">${esc(lvl.name)}</span>
            <span class="chip bad" style="margin-left:6px">1 erreur = Reset complet</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <strong>Question ${idx + 1} / ${lvl.questions.length}</strong>
            <button class="btn sm ghost" onclick="GameState.exitLevel()">Quitter</button>
          </div>
        </div>
        <div class="prog-bar"><div class="prog-fill" style="width:${pct}%"></div></div>
        ${gs.lastFail ? `
          <div class="fail-alert">
            <strong>Échec à la question ${gs.lastFail.questionNum} — Niveau réinitialisé à la question 1/30 !</strong><br>
            <small>Question : « ${esc(gs.lastFail.questionText)} » · Votre réponse : <s>${esc(gs.lastFail.chosen)}</s> · Bonne réponse : <b>${esc(gs.lastFail.correct)}</b></small>
          </div>` : ''}
        <div class="quiz-q">${esc(q.q)}</div>
        <div class="quiz-opts">
          ${q.o.map((opt, i) => `
            <button class="quiz-opt" onclick="GameState.answer(${i})">
              <span class="quiz-letter">${letters[i]}</span>
              <span>${esc(opt)}</span>
            </button>`).join('')}
        </div>
      </div>`;
  }

  // Level Selection Grid
  return `
    <div class="card" style="margin-bottom:20px;background:linear-gradient(135deg,var(--navy),var(--brand));color:#fff">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px">
        <div>
          <span class="pill" style="margin-bottom:8px">${IC.game} Défi Zéro Erreur</span>
          <h3 style="font-size:22px;color:#fff;margin-bottom:4px">3 Niveaux · 30 Questions par niveau</h3>
          <p style="margin:0;color:#cbd5e1;font-size:14px">Attention : une seule mauvaise réponse réinitialise immédiatement toutes les questions du niveau en cours à 1/30 !</p>
        </div>
        <div style="text-align:right">
          <div style="font-size:28px;font-weight:800;color:var(--gold-bright)">${gs.data.points || 0} pts</div>
          <small style="color:#cbd5e1">${gs.data.completed.length} / 3 niveaux validés</small>
        </div>
      </div>
    </div>
    <div class="grid-3">
      ${levels.map(lvl => {
        const done = gs.data.completed.includes(lvl.id);
        const prog = done ? 30 : (gs.data.progress[lvl.id] || 0);
        const pct = Math.round((prog / 30) * 100);
        const att = gs.data.attempts[lvl.id] || 0;
        return `<div class="card lift" style="display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span class="chip ${done ? 'ok' : 'gold'}">${done ? 'Validé 30/30 ✓' : '30 Questions'}</span>
            <small style="color:var(--muted)">+${lvl.rewardPoints} pts</small>
          </div>
          <h3 style="font-size:19px;color:var(--navy)">${esc(lvl.name)}</h3>
          <p style="margin:0;font-size:13.5px;color:var(--muted)">${esc(lvl.subtitle)}</p>
          <div style="font-size:12.5px;color:var(--navy);font-weight:700">Cadeau : ${esc(lvl.giftLabel)}</div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)">
              <span>Progression : <b>${prog} / 30</b></span>
              <span>Resets : ${att}</span>
            </div>
            <div class="prog-bar"><div class="prog-fill ${done ? 'ok' : ''}" style="width:${pct}%"></div></div>
          </div>
          <button class="btn ${done ? 'ghost' : 'brand'}" style="margin-top:auto" onclick="GameState.startLevel(${lvl.id})">
            ${done ? 'Rejouer le niveau' : prog > 0 ? 'Continuer (Q' + (prog + 1) + '/30)' : 'Commencer le Niveau ' + lvl.id}
          </button>
        </div>`;
      }).join('')}
    </div>`;
}

/* ==================== CLIENT ACCOUNT (PAYMENTS, CREDIT, DEADLINE, PASS) ==================== */
function daysDiff(dateStr) {
  if (!dateStr) return null;
  const diff = Math.ceil((new Date(dateStr + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 86400000);
  return diff;
}
function copyText(txt, lbl = 'Copié !') {
  navigator.clipboard?.writeText(txt).then(() => toast(lbl)).catch(() => toast(txt));
}
async function accountPage() {
  $('#view').innerHTML = '<div class="wrap" style="padding:70px 20px;text-align:center;color:var(--muted)">Chargement de votre espace…</div>';
  let d;
  try {
    d = await api('my');
  } catch {
    $('#view').innerHTML = '<div class="wrap" style="padding:70px 20px;text-align:center"><h3>Chargement impossible</h3><p style="color:var(--muted);margin:10px 0 18px">Vérifiez votre connexion internet et réessayez.</p><button class="btn brand" onclick="accountPage()">↻ Réessayer</button></div>';
    return;
  }
  const b = d.billing || { status: 'payé', paid_total: 0, credit: 0, unpaid_count: 0, next_deadline: null };
  if (b.suspended) { U.payment_suspended = true; U.payment_credit = b.credit; U.payment_deadline = b.next_deadline; renderPaymentSuspendGate(); }
  const dlDays = daysDiff(b.next_deadline);
  const bannerCls = b.credit <= 0 ? 'ok' : ((dlDays !== null && dlDays <= 3) ? 'due' : 'warn');
  const dlLabel = !b.next_deadline ? 'Aucune échéance en attente'
    : dlDays < 0 ? `EN RETARD de ${Math.abs(dlDays)} jour(s) (${b.next_deadline}) — Suspension automatique à J+3`
    : dlDays === 0 ? `⚠️ Échéance AUJOURD'HUI (${b.next_deadline})`
    : dlDays <= 3 ? `⚠️ ALERTE : Date limite dans ${dlDays} jour(s) (${b.next_deadline}) !`
    : `Date limite dans ${dlDays} jour(s) (${b.next_deadline})`;

  $('#view').innerHTML = `<div class="wrap"><section class="sec">
    <div class="sec-head">
      <div><div class="eyebrow">Espace Parent / Client</div><h2>Bonjour, ${esc(U.name)}</h2><div style="font-size:12.5px;color:var(--muted);margin-top:2px">🆔 Identifiant de connexion : <b>${esc(U.email)}</b></div></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn gold" href="#/student/jeux">${IC.game} Jeux & Cadeaux</a>
        <a class="btn soft" href="#/student/emp">${IC.cal} Emploi & Examens</a>
        <button class="btn ghost" onclick="openSecurityLockModal()">🔒 PIN / Face ID</button>
        <button class="btn brand" onclick="openChat()">${IC.msg} Chat Centre</button>
      </div>
    </div>

    <div class="pay-banner ${bannerCls}">
      <div>
        <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;opacity:.85">Situation de paiement</div>
        <h2 style="color:#fff;font-size:28px;margin:4px 0">${b.credit <= 0 ? 'Paiements à jour ✓' : 'Crédit restant : ' + fmt(b.credit)}</h2>
        <div style="font-size:14px;opacity:.92">${b.credit <= 0 ? 'Toutes vos factures sont réglées. Merci !' : `${b.unpaid_count} facture(s) impayée(s) · <b>${dlLabel}</b>`}</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:12px;opacity:.85">Total déjà payé</div>
        <div style="font-size:24px;font-weight:800">${fmt(b.paid_total)}</div>
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:22px">
      <div class="card">
        <h3 style="margin-bottom:12px">Modes de paiement acceptés</h3>
        <div class="info-list" style="margin:0 0 14px">
          <div class="info-item"><div class="info-ic">💵</div><div><strong>Espèces au centre</strong><br><small style="color:var(--muted)">À l'accueil (${esc(S.address)}) · ${esc(S.hours)}. Validation immédiate + reçu officiel.</small></div></div>
          <div class="info-item"><div class="info-ic">💳</div><div><strong>Carte Bancaire</strong><br><small style="color:var(--muted)">Paiement par carte bancaire (TPE au centre ou demande de règlement ci-dessous).</small></div></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn sm brand" onclick="requestCardPayment('Carte Bancaire')">💳 Régler par Carte Bancaire</button>
          <button class="btn sm ghost" onclick="openChat()">${IC.msg} Contacter la direction</button>
        </div>
      </div>

      <div class="member-pass">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="/img/logo.jpg" style="width:42px;height:42px;border-radius:10px;border:1px solid rgba(251,191,36,.5)">
            <div><strong style="font-size:15px">${esc(S.name)}</strong><br><small style="color:#cbd5e1">Carte Membre Officielle</small></div>
          </div>
          <span class="chip ${b.credit <= 0 ? 'ok' : 'gold'}">${b.credit <= 0 ? 'À JOUR' : 'CRÉDIT'}</span>
        </div>
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
          ${avatarHtml(U.avatar, U.name, 52)}
          <div>
            <div style="font-size:21px;font-weight:800;margin-bottom:2px">${esc(U.name)}</div>
            <div style="font-size:13px;color:#cbd5e1">${esc(U.email)} · ID #${esc(U.id.toUpperCase())}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px solid rgba(255,255,255,.15);font-size:12.5px">
          <span>Points Jeux : <b style="color:var(--gold-bright)">${window.GameState ? window.GameState.data.points : 0} pts</b></span>
          <span>Échéance : <b>${b.next_deadline || 'OK'}</b></span>
        </div>
      </div>
    </div>

    ${d.referral ? (() => {
      const rf = d.referral;
      const shareTxt = `Rejoins ${S.name || "Centre l'Excellence"} avec mon code parrainage *${rf.code}* et bénéficie de -${rf.filleul_pct}% sur ton inscription !`;
      const waUrl = `https://wa.me/?text=${encodeURIComponent(shareTxt)}`;
      return `<div class="card" style="margin-bottom:22px;border:1.5px solid rgba(245,158,11,.35);background:linear-gradient(135deg,rgba(245,158,11,.08),rgba(37,99,235,.04))">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div style="min-width:220px;flex:1">
            <div style="font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--gold-dark,#b45309)">🎁 Programme Parrainage</div>
            <h3 style="margin:4px 0 6px">Parrainez un ami & gagnez <b>${fmt(rf.bonus_dt)}</b> !</h3>
            <p style="margin:0;color:var(--muted);font-size:13px">Votre ami obtient <b>-${rf.filleul_pct}%</b> sur son inscription et vous recevez <b>${fmt(rf.bonus_dt)}</b> de réduction dès son inscription.</p>
            <div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap;font-size:12.5px">
              <span class="chip ok">👥 ${rf.count} filleul(s)</span>
              <span class="chip gold">💰 Bonus gagné : ${fmt(rf.total_bonus)}</span>
            </div>
          </div>
          <div style="text-align:center;min-width:210px">
            <div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:4px">MON CODE PARRAINAGE</div>
            <div style="font-family:monospace;font-size:20px;font-weight:900;letter-spacing:2px;color:var(--brand);background:var(--card);border:2px dashed rgba(37,99,235,.4);border-radius:12px;padding:8px 16px;margin-bottom:10px">${esc(rf.code)}</div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <button type="button" class="btn sm brand" onclick="copyText(${jse(rf.code)},'Code parrainage copié !')">📋 Copier</button>
              <a class="btn sm ok" href="${waUrl}" target="_blank" rel="noopener">📤 WhatsApp</a>
            </div>
          </div>
        </div>
      </div>`;
    })() : ''}

    <div class="card" style="margin-bottom:22px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
        <div>
          <h3>Mes enfants inscrits (${(d.children || []).length})</h3>
          <small style="color:var(--muted)">Suivez l'assiduité et les séances de vos enfants. L'ajout d'un nouvel élève s'effectue uniquement par l'administration.</small>
        </div>
      </div>
      <div class="grid-3">
        ${(d.children || []).map(ch => `
          <div class="card" style="padding:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <strong style="font-size:16px;color:var(--navy)">${esc(ch.nom)}</strong>
              ${lvlBadge(ch.niveau)}
            </div>
            <div style="font-size:13px;color:var(--muted);margin-bottom:10px">Mensualité : <b>${fmt(ch.fee)}</b></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <span class="chip ${ch.absences ? 'bad' : 'ok'}">${ch.absences || 0} abs</span>
              <span class="chip ${ch.retards ? 'gold' : 'gray'}">${ch.retards || 0} ret</span>
            </div>
          </div>`).join('') || "<p style=\"color:var(--muted);margin:0\">Aucun élève encore lié à ce compte. Contactez l'administration du centre.</p>"}
      </div>
    </div>

    <div class="card" style="margin-bottom:22px">
      <h3 style="margin-bottom:14px">Mes factures, crédits & échéances</h3>
      <div class="tbl"><table>
        <tr><th>N°</th><th>Date</th><th>Désignation</th><th>Échéance (Deadline)</th><th>Montant</th><th>Statut</th><th></th></tr>
        ${(d.invoices || []).map(i => {
          const dd = daysDiff(i.deadline);
          return `<tr>
            <td><b>${i.no}</b></td><td>${i.date}</td><td>${esc(i.label)}</td>
            <td>${i.paid ? '—' : `<span class="chip ${dd !== null && dd < 0 ? 'bad' : 'gold'}">${esc(i.deadline || '—')}</span>`}</td>
            <td><b>${fmt(i.amount)}</b></td>
            <td><span class="chip ${i.paid ? 'ok' : 'bad'}">${i.paid ? 'Payée' : 'Impayée (Crédit)'}</span></td>
            <td><button class="btn sm ghost" onclick="printClientInv(${jse(i.no)},${jse(i.date)},${jse(i.client)},${jse(i.label)},${i.amount},${i.paid ? 'true' : 'false'})">${IC.print}</button></td>
          </tr>`;
        }).join('') || '<tr><td colspan="7" style="color:var(--muted)">Aucune facture enregistrée</td></tr>'}
      </table></div>
    </div>

    <div class="grid-2">
      <div class="card"><h3 style="margin-bottom:14px">Mes commandes bibliothèque</h3><div class="tbl"><table>
        <tr><th>Date</th><th>Articles</th><th>Total</th><th>Statut</th></tr>
        ${d.orders.map(o => `<tr><td>${o.date}</td><td>${o.items.map(i => esc(i.title) + ' ×' + i.qty).join('<br>')}</td><td><b>${fmt(o.total || o.items.reduce((s, i) => s + i.qty * i.price, 0))}</b></td><td>${badge(o.status)}</td></tr>`).join('') || '<tr><td colspan="4" style="color:var(--muted)">Aucune commande</td></tr>'}
      </table></div></div>
      <div class="card"><h3 style="margin-bottom:14px">Mes demandes d'inscription</h3><div class="tbl"><table>
        <tr><th>Date</th><th>Élève</th><th>Niveau</th><th>Statut</th></tr>
        ${d.registrations.map(r => `<tr><td>${r.date}</td><td>${esc((r.prenom || '') + ' ' + (r.nom || ''))}</td><td>${esc(r.niveau)}</td><td>${badge(r.status)}</td></tr>`).join('') || '<tr><td colspan="4" style="color:var(--muted)">Aucune inscription</td></tr>'}
      </table></div></div>
    </div>
    <div class="grid-2" style="margin-top:22px">
      ${profilePhotoCardHtml()}
      <div class="card">
        <h3 style="margin-bottom:8px">Sonnerie d'appel vocal</h3>
        <p style="color:var(--muted);font-size:13px;margin:0 0 12px">Choisissez votre sonnerie préférée pour les appels du centre.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <select id="usr-ringtone-sel" style="flex:1;min-width:170px" onchange="saveRingtonePref(this.value,false)">
            ${RINGTONES.map(r => `<option value="${r.id}" ${r.id === getActiveRingtone() ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
          </select>
          <button type="button" class="btn sm soft" onclick="previewRingtone(document.getElementById('usr-ringtone-sel').value)">▶ Tester</button>
          <button type="button" class="btn sm ghost" onclick="stopRingtone()">■ Stop</button>
        </div>
      </div>
    </div>
    <div style="margin-top:22px">${pwCard()}</div>
  </section></div>`;
}
function openAddChildModal() {
  if (U && U.role === 'admin') { location.hash = '#/admin/stu'; route(); return; }
  toast("L'ajout d'un enfant / élève est réservé exclusivement à l'administration du centre.", 'err');
}
async function submitAddChild(e) {
  if (e && e.preventDefault) e.preventDefault();
  toast("L'ajout d'un enfant / élève est réservé exclusivement à l'administration du centre.", 'err');
}

function printClientInv(no, dt, client, label, amount, paid) {
  const w = window.open('');
  if (!w) { toast('Autorisez les fenêtres popup pour imprimer', 'err'); return; }
  w.document.write(`<!DOCTYPE html><html><head><title>Reçu ${esc(no)}</title><style>body{font-family:Segoe UI,sans-serif;max-width:720px;margin:40px auto;color:#0f172a}header{display:flex;justify-content:space-between;border-bottom:2px solid #0b162c;padding-bottom:16px;margin-bottom:24px}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left}</style></head>
  <body><header><div style="display:flex;align-items:center;gap:12px"><img src="/img/logo.jpg" style="width:48px;height:48px;border-radius:10px"><div><h1 style="margin:0">${esc(S.name)}</h1><div>${esc(S.address)} · ${esc(S.phone)}</div></div></div><div style="text-align:right"><h2>Facture ${esc(no)}</h2><div>Date : ${esc(dt)}</div></div></header>
  <p>Client : <strong>${esc(client)}</strong></p><table><tr><th>Désignation</th><th>Montant</th></tr><tr><td>${esc(label)}</td><td>${fmt(amount)}</td></tr></table><p>Statut : <b>${paid ? 'PAYÉE' : 'À PAYER (CRÉDIT)'}</b></p></body></html>`);
  w.document.close(); w.print();
}
function pwCard() {
  if (!U || U.role !== 'admin') {
    return `<div class="card"><h3 style="margin-bottom:8px">🔒 Sécurité du mot de passe</h3>
      <p style="color:var(--muted);font-size:13.5px;margin:0;line-height:1.6">Pour votre sécurité, la modification du mot de passe est gérée exclusivement par l'administration du centre. Contactez l'accueil si vous souhaitez le changer.</p></div>`;
  }
  return `<div class="card"><h3 style="margin-bottom:14px">Sécurité — Changer le mot de passe</h3>
    <form class="form-grid" onsubmit="chPw(event)">
      <div class="field"><label>Mot de passe actuel</label><input type="password" name="old" required></div>
      <div class="field"><label>Nouveau mot de passe (6+)</label><input type="password" name="new" minlength="6" required></div>
      <div class="field" style="justify-content:end"><button class="btn brand">Mettre à jour</button></div>
    </form></div>`;
}
async function chPw(e) { const f = e.target; await api('password', 'POST', fd(e)); f.reset(); toast('Mot de passe modifié'); }

function normAtt(v) { return (v === true || v === 'present') ? 'present' : v === 'retard' ? 'retard' : 'absent'; }
function tStatusTag(s) {
  const st = s.t_status || (s.tp ? 'present' : 'absent');
  if (st === 'pending') return '<span class="chip gray">En attente</span>';
  if (st === 'retard') return `<span class="chip gold">Retard${s.t_late ? ' +' + s.t_late + 'm' : ''}</span>`;
  return st === 'present' ? '<span class="chip ok">Présent</span>' : `<span class="chip bad">${s.auto_absent ? 'Absent (Auto 15m)' : 'Absent'}</span>`;
}
function getRooms() {
  return (S.rooms && S.rooms.length) ? S.rooms : ['Salle 1', 'Salle 2', 'Salle 3', 'Labo Physique', 'Grande Salle'];
}
function calcEndTimeClient(startTime, hours) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(startTime || '17:00'));
  const hh = m ? +m[1] : 17, mm = m ? +m[2] : 0;
  const tot = (hh * 60 + mm + Math.round((+hours || 1.5) * 60)) % 1440;
  return String(Math.floor(tot / 60)).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0');
}
function nowTunisDate() {
  // Always align client-side calculations with UTC+1 (Tunisia)
  const utcMs = Date.now() + new Date().getTimezoneOffset() * 60000;
  return new Date(utcMs + 3600000);
}
function getSessionLiveInfo(s) {
  const stTime = s.start_time || '17:00';
  const hrs = +s.hours || 1.5;
  const enTime = s.end_time || calcEndTimeClient(stTime, hrs);
  const dp = String(s.date || today()).split('-').map(Number);
  const tp = stTime.split(':').map(Number);
  const startMs = new Date(dp[0], (dp[1] || 1) - 1, dp[2] || 1, tp[0] || 17, tp[1] || 0, 0).getTime();
  const endMs = startMs + Math.round(hrs * 3600000);
  const now = nowTunisDate().getTime();
  const elapsedMin = (now - startMs) / 60000;
  const remMin = Math.max(0, Math.ceil((endMs - now) / 60000));
  const durMin = Math.max(1, Math.round(hrs * 60));
  let state = 'upcoming';
  if (now >= startMs && now <= endMs) state = 'live';
  else if (now > endMs) state = 'ended';
  const pct = state === 'live' ? Math.min(100, Math.max(0, Math.round(((now - startMs) / (endMs - startMs)) * 100))) : (state === 'ended' ? 100 : 0);
  const callOpen = !s.attendance_done && elapsedMin >= 0 && elapsedMin <= 15;
  const callMinsLeft = callOpen ? Math.max(0, Math.ceil(15 - elapsedMin)) : 0;
  return { state, startTime: stTime, endTime: enTime, elapsedMin, remMin, durMin, pct, callOpen, callMinsLeft };
}
function fmtRem(min) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h}h ${m}min` : `${h}h`;
}
function liveSessionsHtml() {
  const rooms = getRooms();
  const liveList = (A.sessions || []).map(s => ({ s, info: getSessionLiveInfo(s) })).filter(x => x.info.state === 'live');
  const busyMap = {};
  liveList.forEach(x => { if (x.s.room) busyMap[x.s.room.toLowerCase()] = x; });
  return `
    <div class="card" style="margin-bottom:20px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
        <h3 style="display:flex;align-items:center;gap:10px">Séances en cours & Salles <span class="live-pulse">${liveList.length} en direct</span></h3>
        <small style="color:var(--muted)">${rooms.length} salle(s) · ${liveList.length} occupée(s) · ${Math.max(0, rooms.length - Object.keys(busyMap).length)} libre(s)</small>
      </div>
      ${liveList.length ? `
        <div class="grid-2" style="margin-bottom:16px">
          ${liveList.map(({ s, info }) => `
            <div class="live-ses-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <span class="live-pulse">EN COURS</span>
                <span class="chip">${esc(s.room || 'Salle 1')}</span>
              </div>
              <strong style="font-size:15.5px;color:var(--navy)">${esc(s.subject || 'Cours')}</strong>
              <div style="font-size:13px;color:var(--muted)">${esc(nameOf(A.teachers, s.teacher))} · <b>${info.startTime} – ${info.endTime}</b> · Reste <b style="color:var(--ok)">${fmtRem(info.remMin)}</b></div>
              <div class="prog-bar" style="margin:2px 0"><div class="prog-fill ok" style="width:${info.pct}%"></div></div>
            </div>`).join('')}
        </div>` : '<p style="color:var(--muted);font-size:13.5px;margin:0 0 14px">Aucune séance en cours à cet instant.</p>'}
      <div class="room-grid">
        ${rooms.map(r => {
          const hit = busyMap[r.toLowerCase()];
          return `<div class="room-card ${hit ? 'busy' : 'free'}">
            <span class="room-status">${hit ? '● Occupée' : '● Libre'}</span>
            <strong>${esc(r)}</strong>
            <small style="color:var(--muted)">${hit ? `${esc(hit.s.subject)} · reste ${fmtRem(hit.info.remMin)}` : 'Disponible'}</small>
          </div>`;
        }).join('')}
      </div>
    </div>`;
}
function isInCurrentWeek(dateStr) {
  const now = nowTunisDate();
  const day = (now.getDay() + 6) % 7; // Monday = 0
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 23, 59, 59);
  const p = String(dateStr || '').split('-').map(Number);
  if (p.length !== 3) return false;
  const d = new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
  return d >= mon && d <= sun;
}

function parentAlertsModal(alerts) {
  if (!alerts || !alerts.length) return;
  openFloatWindow('Alertes Parents envoyées (Notif + Chat + Tél/Gmail)', `
    <p style="margin:0 0 14px;color:var(--muted);font-size:13.5px">Les notifications et messages <b>Chat en direct</b> ont été envoyés automatiquement aux parents connectés. Vous pouvez aussi envoyer par <b>WhatsApp</b> ou <b>Gmail</b> en 1 clic :</p>
    ${alerts.map(a => {
      const wa = (a.tel || '').replace(/[^0-9]/g, '');
      const mailto = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(a.email || '')}&su=${encodeURIComponent("Centre l'Excellence — Alerte " + a.status + " (" + a.student + ")")}&body=${encodeURIComponent(a.message)}`;
      return `<div class="alert-item">
        <div>
          <span class="chip ${a.status === 'absent' ? 'bad' : 'gold'}">${a.status === 'absent' ? 'ABSENT' : 'RETARD'}</span>
          <strong style="margin-left:6px">${esc(a.student)}</strong><br>
          <small style="color:var(--muted)">${esc(a.tel || '—')}${a.email ? ' · ' + esc(a.email) : ''}</small>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${wa ? `<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(a.message)}">WhatsApp</a>` : ''}
          ${a.tel ? `<a class="btn sm ghost" href="sms:${esc(a.tel)}?body=${encodeURIComponent(a.message)}">SMS</a>` : ''}
          <a class="btn sm brand" target="_blank" rel="noopener" href="${mailto}">Gmail</a>
        </div>
      </div>`;
    }).join('')}`, 'sm');
}

function attendanceFormHtml(students, isProf, defaultSubj = '') {
  const rooms = getRooms();
  const nowT = nowTunisDate();
  const defTime = String(nowT.getHours()).padStart(2, '0') + ':' + String(nowT.getMinutes()).padStart(2, '0');
  if (isProf) {
    // Teacher submits ONLY student attendance; teacher's own status is marked automatically!
    return `
      <div class="demo-box" style="margin-bottom:14px">Votre présence / retard est marqué(e) <b>automatiquement</b> selon l'heure d'enregistrement (≤ 5 min = Présent, 5–15 min = Retard, &gt; 15 min = Absent auto).</div>
      <div style="font-size:13px;font-weight:700;margin-bottom:10px">Appel des élèves (Présent / Retard / Absent) :</div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px">
        ${students.map(s => `
          <div class="att-row">
            <div><b>${esc(s.nom)}</b> <small style="color:var(--muted)">${esc(s.niveau || '')}</small></div>
            <div class="att-pills">
              <label><input type="radio" name="st_${s.id}" value="present" checked><span>Présent</span></label>
              <label><input type="radio" name="st_${s.id}" value="retard"><span>Retard</span></label>
              <label><input type="radio" name="st_${s.id}" value="absent"><span>Absent</span></label>
            </div>
          </div>`).join('') || '<span style="color:var(--muted)">Aucun élève inscrit.</span>'}
      </div>
      <button class="btn brand lg" style="width:100%">Valider l'appel & Envoyer les alertes</button>`;
  }
  return `
    <div class="form-grid" style="margin-bottom:16px">
      <div class="field"><label>Date *</label><input type="date" name="date" value="${today()}" required></div>
      <div class="field"><label>Heure début *</label><input type="time" name="start_time" value="${defTime}" required></div>
      <div class="field"><label>Durée (h) *</label><input type="number" step="0.25" min="0.5" name="hours" value="1.5" required></div>
      <div class="field"><label>Salle *</label><select name="room" required>${rooms.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select></div>
      <div class="field"><label>Professeur *</label><select name="teacher" required>${A.teachers.map(t => `<option value="${t.id}">${esc(t.nom)}</option>`).join('')}</select></div>
      <div class="field"><label>Matière / Groupe</label><input name="subject" id="ses-subj" value="${esc(defaultSubj)}" placeholder="Ex: Maths Bac Gr.1"></div>
      <div class="field"><label>Niveau / Branche (tarif prof)</label><select name="level">${levelSelectOptionsHtml()}</select></div>
      <div class="field"><label>Statut Professeur</label>
        <select name="t_status" onchange="this.form.t_late.style.display=this.value==='retard'?'block':'none'">
          <option value="pending">En attente (appel prof 15 min)</option>
          <option value="present">Présent (à l'heure)</option>
          <option value="retard">En retard</option>
          <option value="absent">Absent</option>
        </select>
      </div>
      <div class="field"><label>Retard Prof (min)</label><input type="number" name="t_late" min="0" value="0" style="display:none"></div>
    </div>
    <details style="margin-bottom:16px;border:1px solid var(--line);border-radius:12px;padding:10px 14px">
      <summary style="cursor:pointer;font-weight:700;font-size:13.5px;color:var(--navy)">Faire l'appel des élèves maintenant (optionnel)</summary>
      <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px">
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700"><input type="checkbox" name="do_att"> Enregistrer aussi les présences/absences ci-dessous</label>
        ${students.map(s => `
          <div class="att-row">
            <div><b>${esc(s.nom)}</b> <small style="color:var(--muted)">${esc(s.niveau || '')}</small></div>
            <div class="att-pills">
              <label><input type="radio" name="st_${s.id}" value="present" checked><span>Présent</span></label>
              <label><input type="radio" name="st_${s.id}" value="retard"><span>Retard</span></label>
              <label><input type="radio" name="st_${s.id}" value="absent"><span>Absent</span></label>
            </div>
          </div>`).join('') || '<span style="color:var(--muted)">Aucun élève inscrit.</span>'}
      </div>
    </details>
    <button class="btn brand lg">Planifier / Enregistrer la séance</button>`;
}

let PROF_DATA = null, profAvailRoom = '';
function nextDateForWeekday(dayName) {
  const idx = TT_DAYS.indexOf(normDayName(dayName));
  if (idx === -1) return today();
  const now = nowTunisDate();
  const curIdx = (now.getDay() + 6) % 7;
  const diff = (idx - curIdx + 7) % 7 || 7;
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}-${String(target.getDate()).padStart(2, '0')}`;
}
function extractStartHHMM(timeRange) {
  const m = /(\d{1,2})\s*[:h]\s*(\d{2})/i.exec(String(timeRange || ''));
  return m ? (String(+m[1]).padStart(2, '0') + ':' + m[2]) : '17:00';
}
function renderProfAvailabilityGrid() {
  const rooms = PROF_DATA?.rooms || getRooms();
  if (!profAvailRoom || !rooms.includes(profAvailRoom)) profAvailRoom = rooms[0] || 'Salle 1';
  const slots = (PROF_DATA?.availability_slots || []).map(x => ({ ...x, day: normDayName(x.day) }));
  const roomSlots = slots.filter(x => (x.room || '').toLowerCase() === profAvailRoom.toLowerCase());
  const defaultTimes = ['09h00 – 11h00', '15h00 – 16h30', '16h30 – 18h00', '17h00 – 18h30', '17h30 – 19h00'];
  const times = [...new Set([...defaultTimes, ...roomSlots.map(x => x.time).filter(Boolean)])].sort((a, b) => ttTimeSortKey(a) - ttTimeSortKey(b));
  const hasSunday = roomSlots.some(x => x.day === 'Dimanche');
  const days = hasSunday ? TT_DAYS : TT_DAYS.slice(0, 6);
  return `
    <div class="card" style="margin-bottom:22px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
        <div>
          <h3>Disponibilité des Salles (Emploi du temps)</h3>
          <small style="color:var(--muted)">Les créneaux des autres professeurs apparaissent uniquement comme <b>Occupée</b>. Cliquez sur un créneau <b>Libre</b> pour demander une séance.</small>
        </div>
        <select onchange="profAvailRoom=this.value;renderProfPageBody()" style="padding:8px 12px;font-weight:700">
          ${rooms.map(r => `<option value="${esc(r)}" ${r === profAvailRoom ? 'selected' : ''}>${esc(r)}</option>`).join('')}
        </select>
      </div>
      <div class="tbl">
        <table class="tt-matrix">
          <thead><tr><th style="width:115px">Horaire</th>${days.map(d => `<th>${d}</th>`).join('')}</tr></thead>
          <tbody>
            ${times.map(tm => `
              <tr>
                <td class="tt-hour-col">${esc(tm)}</td>
                ${days.map(d => {
                  const hit = roomSlots.find(x => x.day === d && (x.time === tm || timeRangesOverlap(x.time, tm)));
                  if (!hit) {
                    return `<td><button type="button" class="avail-free" onclick="pickProfSlot(${jse(d)},${jse(tm)},${jse(profAvailRoom)})">● Libre<br><small>+ Demander</small></button></td>`;
                  }
                  if (hit.mine) {
                    const sc = subjectColor(hit.subject);
                    return `<td><div class="avail-mine" style="border-left-color:${sc}"><strong style="color:${sc}">${esc(hit.subject)}</strong><br>${lvlBadge(hit.level)}<br><small style="color:var(--muted)">${esc(hit.time)}</small></div></td>`;
                  }
                  return `<td><div class="avail-busy">● Occupée<br><small style="opacity:.8">${esc(hit.time)}</small></div></td>`;
                }).join('')}
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}
function pickProfSlot(day, timeRange, room) {
  const f = $('#prof-req-form');
  if (!f) return;
  f.date.value = nextDateForWeekday(day);
  f.start_time.value = extractStartHHMM(timeRange);
  f.room.value = room;
  f.notes.value = `Créneau choisi : ${day} (${timeRange}) — ${room}`;
  f.scrollIntoView({ behavior: 'smooth', block: 'center' });
  toast(`Créneau sélectionné : ${day} ${timeRange} (${room})`);
}
async function profPage() {
  $('#view').innerHTML = '<div class="wrap" style="padding:70px 20px;text-align:center;color:var(--muted)">Chargement de l\'Espace Professeur…</div>';
  try {
    const q = `prof/dashboard?month=${month}` + (U.role === 'admin' && tsel ? '&teacher=' + tsel : '');
    PROF_DATA = await api(q);
    renderProfPageBody();
  } catch {
    $('#view').innerHTML = '<div class="wrap" style="padding:70px 20px;text-align:center"><h3>Impossible de charger l\'Espace Professeur</h3><p style="color:var(--muted);margin:10px 0 18px">Vérifiez votre connexion internet et réessayez.</p><button class="btn brand" onclick="profPage()">↻ Réessayer</button></div>';
  }
}
function renderProfPageBody() {
  const s = PROF_DATA.summary;
  const mySes = PROF_DATA.my_sessions || [];
  const myReqs = PROF_DATA.my_requests || [];
  const rooms = PROF_DATA.rooms || getRooms();
  $('#view').innerHTML = `<div class="wrap"><section class="sec">
    ${teacherView(s, false)}

    <div class="card" style="margin-top:18px;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border:1.5px solid rgba(245,158,11,.35);background:linear-gradient(135deg,rgba(245,158,11,.06),rgba(37,99,235,.04))">
      <div>
        <div style="font-weight:800;font-size:15px">📞 Ligne Directe — Direction & Administration</div>
        <div style="font-size:12.5px;color:var(--muted)">Appels directs autorisés pour les professeurs uniquement</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn sm gold" onclick="startVoiceCall('__owner__','👑 Propriétaire')">👑 ${IC.call} Appeler le Propriétaire</button>
        <button class="btn sm ok" onclick="startVoiceCall('','Administration — Centre l\\'Excellence')">${IC.call} Appeler l'Administration</button>
        <button class="btn sm soft" onclick="openChat()">${IC.msg} Chat</button>
      </div>
    </div>

    <div class="card" style="margin-top:22px;margin-bottom:22px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
        <div>
          <h3>Mes séances (Appel dans les 15 min)</h3>
          <small style="color:var(--muted)">L'appel ouvre à l'heure de début pendant 15 min. Passé ce délai, votre absence est enregistrée automatiquement.</small>
        </div>
      </div>
      <div class="tbl"><table>
        <tr><th>Date & Heure</th><th>Salle</th><th>Matière</th><th>Durée</th><th>Appel & Statut</th></tr>
        ${mySes.map(ses => {
          let actBtn = '';
          if (ses.window_state === 'open') actBtn = `<button class="btn sm ok" onclick="openProfCallModal(${jse(ses.id)})">● Faire l'appel (${ses.minutes_left} min)</button>`;
          else if (ses.window_state === 'upcoming') actBtn = `<span class="chip">Ouvre à ${esc(ses.start_time)}</span>`;
          else if (ses.window_state === 'closed') actBtn = `<span class="chip bad">Délai 15m dépassé</span>`;
          else actBtn = `<span class="chip ok">Appel fait ✓</span> ${tStatusTag(ses)}`;
          return `<tr>
            <td><b>${ses.date}</b><br><small style="color:var(--muted)">${esc(ses.start_time)} – ${esc(ses.end_time)}</small></td>
            <td><span class="chip">${esc(ses.room)}</span></td>
            <td>${subjBadge(ses.subject)}</td>
            <td>${ses.hours} h</td>
            <td>${actBtn}</td>
          </tr>`;
        }).join('') || '<tr><td colspan="5" style="color:var(--muted)">Aucune séance assignée par l\'administration.</td></tr>'}
      </table></div>
    </div>

    ${renderProfAvailabilityGrid()}

    <div class="grid-2">
      <div class="card">
        <h3 style="margin-bottom:6px">Demander une nouvelle séance</h3>
        <p style="color:var(--muted);font-size:13px;margin:0 0 14px">Sélectionnez un créneau libre dans le tableau ci-dessus ou remplissez ce formulaire. L'administration validera ou refusera votre demande (1 seule demande en attente à la fois).</p>
        ${myReqs.some(r => r.status === 'attente') ? `<div style="background:#fef3c7;border:1px solid #f59e0b;color:#92400e;padding:12px 14px;border-radius:10px;font-size:13.5px;margin-bottom:14px"><b>Demande en cours :</b> Vous avez déjà une demande en attente de validation. Vous pourrez en envoyer une nouvelle dès que l'administration aura accepté ou refusé celle-ci.</div>` : ''}
        <form id="prof-req-form" class="form-grid" onsubmit="submitProfRequest(event)">
          <div class="field"><label>Date *</label><input type="date" name="date" value="${today()}" required></div>
          <div class="field"><label>Heure début *</label><input type="time" name="start_time" value="17:00" required></div>
          <div class="field"><label>Durée (h) *</label><input type="number" step="0.25" min="0.5" name="hours" value="1.5" required></div>
          <div class="field"><label>Salle souhaitée</label><select name="room">${rooms.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select></div>
          <div class="field"><label>Niveau / Branche</label><select name="level">${levelSelectOptionsHtml()}</select></div>
          <div class="field"><label>Matière / Groupe *</label><input name="subject" required value="${esc(s.teacher.matiere || '')}"></div>
          <div class="field full"><label>Remarques</label><textarea name="notes" placeholder="Motif ou niveau du groupe..."></textarea></div>
          <div class="field full"><button class="btn brand lg" ${myReqs.some(r => r.status === 'attente') ? 'disabled style="width:100%;opacity:.55;cursor:not-allowed"' : 'style="width:100%"'}>${myReqs.some(r => r.status === 'attente') ? 'Demande déjà en attente' : "Envoyer la demande à l'Admin"}</button></div>
        </form>
      </div>
      <div class="card">
        <h3 style="margin-bottom:14px">Mes demandes envoyées (${myReqs.length})</h3>
        <div class="tbl"><table>
          <tr><th>Date & Heure</th><th>Matière</th><th>Salle</th><th>Statut</th></tr>
          ${myReqs.map(r => `<tr>
            <td><b>${r.date}</b><br><small style="color:var(--muted)">${esc(r.start_time)} (${r.hours}h)</small></td>
            <td>${subjBadge(r.subject)}</td>
            <td>${esc(r.room || '—')}</td>
            <td>${badge(r.status)}</td>
          </tr>`).join('') || '<tr><td colspan="4" style="color:var(--muted)">Aucune demande envoyée.</td></tr>'}
        </table></div>
      </div>
    </div>

    ${window.renderCourseManagerPanel ? renderCourseManagerPanel(false) : ''}
    <div style="margin-top:22px">${profilePhotoCardHtml()}</div>
  </section></div>`;
}
function openProfCallModal(sesId) {
  const ses = (PROF_DATA?.my_sessions || []).find(x => x.id === sesId);
  if (!ses) return;
  openFloatWindow(`Appel : ${ses.subject} (${ses.start_time})`, `
    <form onsubmit="submitProfAttendance(event,${jse(sesId)})">
      ${attendanceFormHtml(PROF_DATA?.students || [], true, ses.subject)}
    </form>`);
}
async function submitProfAttendance(e, sesId) {
  e.preventDefault();
  const f = new FormData(e.target), att = {};
  (PROF_DATA?.students || []).forEach(s => att[s.id] = f.get('st_' + s.id) || 'present');
  const res = await api('prof/attendance', 'POST', { session_id: sesId, att });
  closeModal();
  toast('Appel enregistré ! Votre présence a été marquée automatiquement.');
  await profPage();
  if (res.alerts && res.alerts.length) parentAlertsModal(res.alerts);
}
async function submitProfRequest(e) {
  const o = fd(e);
  await api('prof/request_session', 'POST', o);
  e.target.reset();
  toast('Demande envoyée à l\'administration pour validation !');
  await profPage();
}
function teacherView(s, adm) {
  const tAv = s.teacher.avatar || (!adm && U ? U.avatar : '') || lookupUserAvatar('', s.teacher.nom);
  const byLvl = Array.isArray(s.by_level) ? s.by_level : [];
  return `
    <div class="main-head">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
        ${avatarHtml(tAv, s.teacher.nom, 54)}
        <div><div class="eyebrow">Espace Professeur</div><h2>${esc(s.teacher.nom)}</h2>
        <p style="color:var(--muted);margin:4px 0 6px">${esc(s.teacher.matiere || 'Enseignant')} · Tarif standard : <b>${fmt(s.teacher.rate)}/h</b></p>
        ${teacherRateChipsHtml(s.teacher)}</div>
      </div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
        <input type="month" value="${s.month}" onchange="month=this.value;${adm ? 'renderAdmin()' : 'profPage()'}">
        ${adm ? `<button class="btn ghost sm" onclick="openEditTeacherModal(${jse(s.teacher.id)})">💰 Tarifs / Niveau</button>` : ''}
        ${adm ? `<button class="btn ok" onclick="paySal(${jse(s.teacher.id)})">Payer le reste (${fmt(Math.max(0, s.due - s.paid))})</button>` : ''}
      </div>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><span>Séances</span><b>${s.sessions.length}</b></div>
      <div class="kpi"><span>Heures enseignées</span><b>${s.hours} h</b></div>
      <div class="kpi"><span>Élèves différents</span><b>${s.students}</b></div>
      <div class="kpi ok"><span>Présences élèves</span><b>${s.present}</b></div>
      <div class="kpi gold"><span>Retards élèves</span><b>${s.retard || 0}</b></div>
      <div class="kpi bad"><span>Absences élèves</span><b>${s.absent}</b></div>
      <div class="kpi gold"><span>Retards / Abs. Prof</span><b>${s.t_retards || 0} / ${s.t_absences || 0}</b></div>
      <div class="kpi"><span>Salaire dû / Payé</span><b>${fmt(s.due)}</b><small style="color:var(--ok)">Payé : ${fmt(s.paid)}</small></div>
    </div>
    ${byLvl.length ? `<div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:12px">Récapitulatif Salaire par Niveau</h3><div class="tbl"><table>
      <tr><th>Niveau</th><th>Séances</th><th>Heures comptées</th><th>Tarif/h</th><th>Sous-total</th></tr>
      ${byLvl.map(r => `<tr>
        <td><b>${esc(r.level || 'Standard')}</b></td>
        <td>${r.sessions}</td>
        <td>${r.hours} h</td>
        <td><b>${fmt(r.rate)}/h</b></td>
        <td style="color:var(--ok);font-weight:800">${fmt(r.amount)}</td>
      </tr>`).join('')}
    </table></div></div>` : ''}
    <div class="card"><h3 style="margin-bottom:14px">Détail des séances (${s.month})</h3><div class="tbl"><table>
      <tr><th>Date</th><th>Matière</th><th>Niveau</th><th>H</th><th>Tarif/h</th><th>Montant</th><th>Prof</th><th>Présents</th><th>Retards</th><th>Absents</th></tr>
      ${s.sessions.map(x => `<tr><td>${x.date}</td><td><b>${esc(x.subject || 'Cours')}</b></td><td>${x.level ? `<span class="chip">${esc(x.level)}</span>` : '—'}</td><td>${x.hours} h</td>
      <td>${fmt(x.rate != null ? x.rate : s.teacher.rate)}</td>
      <td style="font-weight:700;color:var(--brand)">${fmt(x.amount != null ? x.amount : ((x.tp && x.t_status !== 'absent') ? x.hours * s.teacher.rate : 0))}</td>
      <td>${tStatusTag(x)}</td>
      <td>${(x.present || []).map(esc).join(', ') || '—'}</td>
      <td style="color:var(--gold);font-weight:600">${(x.retard || []).map(esc).join(', ') || '—'}</td>
      <td style="color:var(--bad);font-weight:600">${(x.absent || []).map(esc).join(', ') || '—'}</td></tr>`).join('') || '<tr><td colspan="10" style="color:var(--muted)">Aucune séance ce mois-ci.</td></tr>'}
    </table></div></div>`;
}

/* ==================== ADMIN PANEL ==================== */
function badge(s) {
  const c = s === 'payée' || s === 'acceptée' ? 'ok' : s === 'attente' ? 'gold' : 'bad';
  return `<span class="chip ${c}">${esc(s)}</span>`;
}
const nameOf = (arr, id) => (arr.find(a => a.id === id) || {}).nom || '—';

let _adminLoadedAt = 0;
async function loadAll() {
  const raw = await api('admin/all');
  const d = reconcileAdminData(raw);
  ['students', 'teachers', 'sessions', 'products', 'orders', 'registrations', 'invoices', 'payments', 'expenses', 'messages', 'claims', 'chats', 'timetable', 'session_requests', 'promos', 'referrals', 'courses'].forEach(k => { A[k] = d[k] || []; });
  A.chat_contacts = d.chat_contacts || [];
  A.online_user_ids = d.online_user_ids || [];
  A.users = d.users || [];
  A.calls = d.calls || [];
  A.audit_logs = d.audit_logs || [];
  A.messaging_status = d.messaging_status || {};
  if (d.analytics) { A.analytics = d.analytics; LIVE = { ...LIVE, ...d.analytics }; }
  if (d.site) S = d.site;
  P = A.products;
  _adminLoadedAt = Date.now();
  if (d.notifications) { NOTIFS = reconcileNotifs(d.notifications); updateNotifBadge(); dispatchNewBgNotifs(NOTIFS.items || []); }
}
async function adminPage(forceReload = false) {
  try {
    if (!forceReload && Array.isArray(A.students) && _adminLoadedAt > 0) {
      await renderAdmin();
      if (Date.now() - _adminLoadedAt > 15000) {
        loadAll().then(() => { if (currentPage().pg === 'admin') renderAdmin(); }).catch(() => {});
      }
      return;
    }
    if (!Array.isArray(A.students)) {
      $('#view').innerHTML = '<div class="wrap" style="padding:70px 20px;text-align:center;color:var(--muted)">Chargement de l\'espace Admin…</div>';
    }
    await loadAll();
    await renderAdmin();
  } catch (e) {
    $('#view').innerHTML = '<div class="wrap" style="padding:70px 20px;text-align:center"><h3>Impossible de charger l\'administration</h3><p style="color:var(--muted);margin:10px 0 18px">Vérifiez votre connexion internet et réessayez.</p><button class="btn brand" onclick="adminPage(true)">↻ Réessayer</button></div>';
  }
}
async function mut(fn, msg) {
  try {
    await fn();
    if (!(window.OfflineSync && !OfflineSync.isOnline)) {
      await loadAll();
    }
    await renderAdmin();
    renderNav();
    if (msg) toast(msg);
  } catch {}
}

async function renderAdminKeepFocus(inputId) {
  await renderAdmin();
  const el = document.getElementById(inputId);
  if (el) {
    el.focus();
    const len = el.value.length;
    try { el.setSelectionRange(len, len); } catch {}
  }
}
async function renderAdmin() {
  const pReg = A.registrations.filter(r => r.status === 'attente').length;
  const pOrd = A.orders.filter(o => o.status === 'attente').length;
  const pMsg = A.messages.filter(m => m.status === 'nouveau').length;
  const pChat = A.chats.filter(c => c.sender_role === 'client' && !c.read_admin).length;
  const pBlk = (A.users || []).filter(u => u.blocked).length;
  const pMiss = (A.calls || []).filter(c => c.status === 'missed' || c.status === 'busy').length;
  const groups = [
    {
      label: 'Général & Contacts',
      items: [
        ['dash', IC.dash, 'Tableau de bord', 0],
        ['live', IC.activity, 'Connectés & Vues', (A.analytics?.online_count ?? LIVE.online_count) || 0],
        ['chat', IC.msg, 'Chat en direct', pChat],
        ['calls', IC.call, 'Journal des Appels', pMiss],
        ['msg', IC.mail, 'Messages clients', pMsg],
        ['reg', IC.file, 'Inscriptions', pReg],
        ['usr', IC.shield, 'Utilisateurs & Blocage', pBlk],
      ],
    },
    {
      label: 'Pédagogie',
      items: [
        ['courses', IC.book, 'Cours & Vidéos', (A.courses || []).length],
        ['stu', IC.users, 'Élèves', 0],
        ['tea', IC.award, 'Professeurs', 0],
        ['ses', IC.cal, 'Séances & Absences', 0],
        ['tsp', IC.user, 'Espace Professeur', 0],
      ],
    },
    {
      label: 'Finance & Boutique',
      items: [
        ['fin', IC.wallet, 'Financement', 0],
        ['promo', IC.gift || IC.wallet, 'Promo & Parrainage', (A.referrals || []).filter(r => r.status === 'en_attente').length],
        ['lib', IC.book, 'Bibliothèque', pOrd],
        ['sheets', IC.sheet, 'Sheets Auto', 0],
        ['set', IC.gear, 'Paramètres', 0],
      ],
    },
    ...(U?.is_owner ? [{
      label: '👑 Propriétaire (Chamss)',
      items: [
        ['owner', IC.shield || IC.gear, 'Direction & Admins', 0],
      ],
    }] : []),
  ];
  const allItems = groups.flatMap(g => g.items);
  const cur = allItems.find(x => x[0] === atab) || allItems[0];
  const totalBadges = pReg + pOrd + pMsg + pChat;
  window._admGroups = groups;

  $('#view').innerHTML = `
    <div class="adm-mob-bar noprint">
      <div class="adm-mob-top">
        <div style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:14.5px;color:var(--navy)">${cur[1]}<span>${cur[2]}</span></div>
        <button class="btn sm brand" onclick="openAdminMenu()">☰ Menu Admin${totalBadges ? ` (${totalBadges})` : ''}</button>
      </div>
      <div class="adm-quick-grid">
        <a href="#/admin/dash" class="${atab === 'dash' ? 'on' : ''}">Accueil</a>
        <a href="#/admin/stu" class="${atab === 'stu' ? 'on' : ''}">Élèves</a>
        <a href="#/admin/ses" class="${atab === 'ses' ? 'on' : ''}">Absences</a>
        <a href="#/admin/fin" class="${atab === 'fin' ? 'on' : ''}">Finance</a>
      </div>
    </div>
    <div class="dash">
      <aside class="side">
        ${groups.map(g => `<div class="side-lbl">${g.label}</div>${g.items.map(([k, ic, label, cnt]) => `<a href="#/admin/${k}" class="${atab === k ? 'on' : ''}">${ic}<span>${label}</span>${cnt ? `<span class="cnt">${cnt}</span>` : ''}</a>`).join('')}`).join('')}
      </aside>
      <div class="main" id="am"></div>
    </div>`;
  $('#am').innerHTML = await AV[atab]();
  if (atab === 'chat') {
    const cm = document.getElementById('adm-chat-msgs');
    if (cm) cm.scrollTop = cm.scrollHeight;
  }
}

function openAdminMenu() {
  const groups = window._admGroups || [];
  openFloatWindow('Menu Administration', groups.map(g => `
    <div style="font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:12px 0 8px">${g.label}</div>
    <div class="adm-menu-grid">
      ${g.items.map(([k, ic, label, cnt]) => `
        <a href="#/admin/${k}" onclick="closeModal()" class="adm-menu-tile ${atab === k ? 'on' : ''}">
          ${ic}<span>${label}</span>${cnt ? `<span class="cnt">${cnt}</span>` : ''}
        </a>`).join('')}
    </div>`).join(''), 'sm');
}

const AV = {
  dash() {
    const inc = sum(A.payments), exp = sum(A.expenses), imp = sum(A.invoices.filter(i => !i.paid));
    const pReg = A.registrations.filter(r => r.status === 'attente').length;
    const pOrd = A.orders.filter(o => o.status === 'attente').length;
    const an = A.analytics || LIVE;
    const onlineUsers = an.online_users || [];
    return `
      <div class="main-head"><div><div class="eyebrow">Vue d'ensemble</div><h2>Tableau de bord</h2></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm ghost" onclick="openAdminSearch()">${IC.search} Recherche (Ctrl+K)</button><a class="btn sm soft" href="#/admin/live">${IC.activity} Connectés (${an.online_count || 1})</a><a class="btn sm soft" href="#/admin/sheets">${IC.sheet} Sheets</a><a class="btn sm brand" href="#/admin/ses">+ Séance</a><a class="btn sm gold" href="#/admin/fin">+ Facture</a></div></div>
      <div class="kpi-grid">
        <div class="kpi click ok" onclick="location.hash='#/admin/live'"><span><em class="online-dot" style="margin-right:5px"></em>En ligne</span><b>${an.online_count || 1}</b></div>
        <div class="kpi click" onclick="location.hash='#/admin/live'"><span>${IC.eye} Vues (${an.views_today || 0} auj.)</span><b>${an.views_total || 0}</b></div>
        <div class="kpi click" onclick="location.hash='#/admin/stu'"><span>Élèves</span><b>${A.students.length}</b></div>
        <div class="kpi click" onclick="location.hash='#/admin/tea'"><span>Professeurs</span><b>${A.teachers.length}</b></div>
        <div class="kpi click gold" onclick="location.hash='#/admin/reg'"><span>Inscriptions attente</span><b>${pReg}</b></div>
        <div class="kpi click gold" onclick="location.hash='#/admin/lib'"><span>Commandes attente</span><b>${pOrd}</b></div>
        <div class="kpi click ok" onclick="location.hash='#/admin/fin'"><span>Recettes</span><b>${fmt(inc)}</b></div>
        <div class="kpi click bad" onclick="location.hash='#/admin/fin'"><span>Impayés</span><b>${fmt(imp)}</b></div>
      </div>
      <div class="grid-2" style="margin-bottom:20px">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
            <h3 style="display:flex;align-items:center;gap:8px"><span class="online-dot"></span> Utilisateurs connectés (${an.online_count || 0})</h3>
            <a href="#/admin/live" style="font-size:13px;font-weight:700">Détails →</a>
          </div>
          <div class="online-list">
            ${onlineUsers.slice(0, 5).map(ou => {
              const ini = (ou.name || 'V').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
              const rCls = ou.role === 'admin' ? 'bad' : ou.role === 'prof' ? 'gold' : ou.role === 'client' ? 'ok' : '';
              return `<div class="online-row">
                <div class="online-av">${esc(ini)}<i class="online-dot"></i></div>
                <div style="flex:1;min-width:0">
                  <b>${esc(ou.name)}</b> <span class="chip ${rCls}" style="font-size:10.5px;padding:1px 7px">${esc(ou.role)}</span>
                  <div style="font-size:12px;color:var(--muted)">${esc(ou.page)} · ${esc(ou.device)}</div>
                </div>
                <small style="color:var(--ok);font-weight:700;white-space:nowrap">${ou.seconds_ago < 15 ? 'À l\'instant' : ou.seconds_ago + 's'}</small>
              </div>`;
            }).join('') || '<p style="color:var(--muted);font-size:13.5px;margin:0">Vous êtes actuellement connecté.</p>'}
          </div>
        </div>
        <div class="card">
          <h3 style="margin-bottom:14px">Aperçu financier visuel</h3>
          ${financeChartHtml(inc, exp, imp)}
        </div>
      </div>
      ${liveSessionsHtml()}
      <div class="grid-2">
        <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3>Dernières inscriptions</h3><a href="#/admin/reg" style="font-size:13px;font-weight:700">Tout voir →</a></div>
          <div class="tbl"><table><tr><th>Élève</th><th>Niveau</th><th>Statut</th></tr>
          ${[...A.registrations].reverse().slice(0, 5).map(r => `<tr><td><b>${esc(r.prenom + ' ' + r.nom)}</b>${r.attachment ? ' 📎' : ''}<br><small style="color:var(--muted)">${esc(r.tel)}</small></td><td>${esc(r.niveau)}</td><td>${badge(r.status)}</td></tr>`).join('') || '<tr><td colspan="3">Aucune</td></tr>'}</table></div>
        </div>
        <div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3>Dernières commandes</h3><a href="#/admin/lib" style="font-size:13px;font-weight:700">Tout voir →</a></div>
          <div class="tbl"><table><tr><th>Client</th><th>Total</th><th>Statut</th></tr>
          ${[...A.orders].reverse().slice(0, 5).map(o => `<tr><td><b>${esc(o.client)}</b><br><small style="color:var(--muted)">${o.date}</small></td><td>${fmt(o.total || o.items.reduce((s, i) => s + i.qty * i.price, 0))}</td><td>${badge(o.status)}</td></tr>`).join('') || '<tr><td colspan="3">Aucune</td></tr>'}</table></div>
        </div>
      </div>`;
  },
  live() {
    const an = A.analytics || LIVE;
    const onlineUsers = an.online_users || [];
    const byPage = an.by_page || [];
    const byDay = an.by_day || [];
    const maxPage = Math.max(1, ...byPage.map(x => x.count));
    const maxDay = Math.max(1, ...byDay.map(x => x.count));
    const pviews = an.product_views || {};
    const topProds = [...A.products].map(p => ({ ...p, views: pviews[p.id] || 0 })).sort((a, b) => b.views - a.views);
    return `
      <div class="main-head">
        <div><div class="eyebrow">Audience en temps réel</div><h2>Utilisateurs connectés & Vues</h2></div>
        <button class="btn sm brand" onclick="adminPage()">↻ Actualiser</button>
      </div>
      <div class="kpi-grid">
        <div class="kpi ok"><span><em class="online-dot" style="margin-right:5px"></em>Connectés maintenant</span><b>${an.online_count || 1}</b></div>
        <div class="kpi"><span>Vues totales</span><b>${an.views_total || 0}</b></div>
        <div class="kpi gold"><span>Vues aujourd'hui</span><b>${an.views_today || 0}</b></div>
        <div class="kpi"><span>Visiteurs uniques (auj.)</span><b>${an.unique_today || 0}</b></div>
      </div>
      <div class="grid-2" style="margin-bottom:20px">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
            <h3 style="display:flex;align-items:center;gap:8px"><span class="online-dot"></span> Utilisateurs actifs (90 dernières sec.)</h3>
            <span class="chip ok">${onlineUsers.length} en ligne</span>
          </div>
          <div class="online-list">
            ${onlineUsers.map(ou => {
              const ini = (ou.name || 'V').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
              const rCls = ou.role === 'admin' ? 'bad' : ou.role === 'prof' ? 'gold' : ou.role === 'client' ? 'ok' : '';
              return `<div class="online-row">
                <div class="online-av">${esc(ini)}<i class="online-dot"></i></div>
                <div style="flex:1;min-width:0">
                  <b>${esc(ou.name)}</b> <span class="chip ${rCls}" style="font-size:11px">${esc(ou.role)}</span>
                  <div style="font-size:12.5px;color:var(--muted)">Page : <b>${esc(ou.page)}</b> · ${esc(ou.device)}${ou.email ? ' · ' + esc(ou.email) : ''}</div>
                </div>
                <small style="color:var(--ok);font-weight:700;white-space:nowrap">${ou.seconds_ago < 15 ? 'En direct' : 'Il y a ' + ou.seconds_ago + 's'}</small>
              </div>`;
            }).join('') || '<p style="color:var(--muted)">Aucun autre utilisateur actif.</p>'}
          </div>
        </div>
        <div class="card">
          <h3 style="margin-bottom:14px">Vues des 7 derniers jours</h3>
          <div class="vbar-chart">
            ${byDay.map(d => {
              const h = Math.max(6, Math.round((d.count / maxDay) * 125));
              return `<div class="vbar-group" title="${d.day} : ${d.count} vues (${d.unique} uniques)">
                <small style="font-size:11px;font-weight:700;color:var(--navy)">${d.count}</small>
                <div class="vbar-pair"><div class="vbar" style="height:${h}px;width:24px;background:linear-gradient(180deg,#2563eb,#1e3a8a)"></div></div>
                <span class="vbar-lbl">${d.day.slice(5)}</span>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3 style="margin-bottom:14px">Vues par page</h3>
          <div class="chart-bars">
            ${byPage.map(x => `
              <div class="chart-row">
                <strong>${esc(x.page)}</strong>
                <div class="chart-track"><div class="chart-fill" style="width:${Math.round((x.count / maxPage) * 100)}%;background:linear-gradient(90deg,var(--brand),#3b82f6)"></div></div>
                <strong style="text-align:right">${x.count} vue${x.count > 1 ? 's' : ''}</strong>
              </div>`).join('') || '<p style="color:var(--muted)">Aucune vue enregistrée pour le moment.</p>'}
          </div>
        </div>
        <div class="card">
          <h3 style="margin-bottom:14px">Ouvrages les plus consultés</h3>
          <div class="tbl"><table>
            <tr><th>Livre / Pack</th><th>Stock</th><th>Vues</th></tr>
            ${topProds.map(p => `<tr><td><b>${esc(p.title)}</b></td><td>${p.stock}</td><td><span class="chip">${IC.eye} ${p.views}</span></td></tr>`).join('') || '<tr><td colspan="3">Aucun produit</td></tr>'}
          </table></div>
        </div>
      </div>`;
  },
  chat() {
    const threads = {};
    sortChatMsgs(A.chats).forEach(c => {
      const t = c.thread || 'guest';
      if (!threads[t]) threads[t] = { id: t, name: c.sender_role === 'client' ? c.sender_name : ((A.chat_contacts || []).find(u => u.id === t)?.name || ('Client ' + t)), msgs: [], unread: 0 };
      if (c.sender_role === 'client' && c.sender_name) threads[t].name = c.sender_name;
      if (c.sender_role === 'client' && !c.read_admin) threads[t].unread++;
      threads[t].msgs.push(c);
    });
    const list = Object.values(threads).sort((a, b) => {
      const la = a.msgs[a.msgs.length - 1], lb = b.msgs[b.msgs.length - 1];
      return ((lb?.at || '') + '|' + (lb?.ts || 0)).localeCompare((la?.at || '') + '|' + (la?.ts || 0));
    });
    if (!adminChatThread || !threads[adminChatThread]) adminChatThread = list[0]?.id || '';
    const active = threads[adminChatThread];
    // Mark active thread read silently without causing a re-render loop
    if (active && active.unread > 0) {
      const unreadIds = active.msgs.filter(c => c.sender_role === 'client' && !c.read_admin).map(c => c.id);
      rememberReadChat(active.id, unreadIds);
      active.msgs.forEach(c => { c.read_admin = true; });
      active.unread = 0;
      fetch('/api/chat/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ thread: active.id }) }).catch(() => {});
    }
    return `<div class="main-head"><h2>Chat en direct & Groupes de Classe</h2><div style="display:flex;gap:8px;flex-wrap:wrap">${!U?.is_owner ? `<button class="btn sm gold" onclick="startVoiceCall('__owner__','👑 Propriétaire')">👑 ${IC.call} Appeler le Propriétaire</button>` : ''}<button class="btn sm ok" onclick="openClassGroupsModal()">👥 Groupes de Classe</button><button class="btn sm brand" onclick="openNewAdminChat()">+ Nouvelle conversation</button></div></div>
      <div class="card"><div class="chat-split">
        <div>
          <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:10px">CONVERSATIONS (${list.length})</div>
          ${list.map(t => {
            const isOn = (A.online_user_ids || []).includes(t.id);
            const tAv = lookupUserAvatar(t.id, t.name);
            return `<div class="thread-item ${t.id === adminChatThread ? 'on' : ''}" onclick="selectAdminChat(${jse(t.id)})">
            <div style="display:flex;align-items:center;gap:9px;min-width:0">${avatarHtml(tAv, t.name, 32)}<div style="min-width:0"><b><span class="dot-live ${isOn ? 'on' : 'off'}" title="${isOn ? 'En ligne' : 'Hors ligne'}"></span>${esc(t.name)}</b><br><small style="color:var(--muted)">${esc((t.msgs[t.msgs.length - 1]?.text || '').slice(0, 38))}</small></div></div>
            ${t.unread ? `<span class="thread-badge">${t.unread}</span>` : ''}
          </div>`;
          }).join('') || '<p style="color:var(--muted)">Aucune conversation.</p>'}
        </div>
        <div class="chat-box" style="height:460px">
          ${active ? (() => {
            const actOn = (A.online_user_ids || []).includes(active.id);
            const hasAcc = (A.chat_contacts || []).some(c => c.id === active.id);
            return `
            <div style="padding-bottom:10px;border-bottom:1px solid var(--line);margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                ${avatarHtml(lookupUserAvatar(active.id, active.name), active.name, 32)}
                <b>${esc(active.name)}</b>
                <span class="online-pill ${actOn ? 'on' : 'off'}">${actOn ? '● En ligne' : '● Hors ligne'}</span>
                <small style="color:var(--muted)">(${active.msgs.length} messages)</small>
                ${hasAcc ? `<button class="btn sm ${actOn ? 'ok' : 'soft'}" onclick="startVoiceCall(${jse(active.id)},${jse(active.name)})">${IC.call} ${actOn ? 'Appel vocal' : 'Appeler'}</button>` : ''}
              </div>
              ${active.unread ? `<button class="btn sm ghost" onclick="markChatThreadRead(${jse(active.id)})">Marquer lu</button>` : '<span class="chip ok">Lu</span>'}
            </div>`;
          })() : ''}
          ${active ? `
            <div class="chat-msgs" id="adm-chat-msgs">${active.msgs.map(m => `<div class="bubble ${m.call_event ? 'call-ev ' + m.call_event : (m.sender_role === 'admin' ? 'me' : 'them')} ${m._pending ? 'pending-sync' : ''}">${m.text ? `<div>${esc(m.text)}</div>` : ''}${renderAttachmentHtml(m.attachment)}<small>${m._pending ? '⏳ En attente de connexion' : `${esc(m.sender_name)} · ${esc(m.at || '')} ${!m.call_event && m.sender_role === 'admin' ? receiptHtml(m.read_client) : ''}`}</small></div>`).join('')}</div>
            <div id="adm-chat-att-prev"></div>
            <form class="chat-form" onsubmit="sendAdminChat(event,${jse(active.id)})">
              <label class="icon-btn att-trigger" title="Joindre une image ou PDF">
                ${IC.clip}
                <input type="file" accept="image/*,application/pdf" style="display:none" onchange="pickAttachment(event,'adminChat','adm-chat-att-prev')">
              </label>
              <input name="text" placeholder="Répondre à ${esc(active.name)} ou joindre une image...">
              <button class="btn brand sm">${IC.send} Envoyer</button>
            </form>` : '<p style="color:var(--muted)">Sélectionnez ou démarrez une conversation.</p>'}
        </div>
      </div></div>`;
  },
  calls() {
    const all = A.calls || [];
    const missed = all.filter(c => c.status === 'missed');
    const busy = all.filter(c => c.status === 'busy');
    const done = all.filter(c => c.status === 'answered' || c.status === 'active');
    const list = callLogFilter === 'missed' ? missed : callLogFilter === 'busy' ? busy : callLogFilter === 'done' ? done : all;
    const fmtDur = s => {
      const n = +s || 0;
      if (!n) return '—';
      const m = Math.floor(n / 60), r = n % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    };
    const stChip = c => c.status === 'missed' ? '<span class="chip bad">Appel manqué</span>'
      : c.status === 'busy' ? '<span class="chip gold">Reçu en communication</span>'
      : c.status === 'active' ? '<span class="live-pulse">En cours</span>'
      : `<span class="chip ok">Effectué (${fmtDur(c.duration)})</span>`;
    return `<div class="main-head"><h2>Journal des Appels vocaux</h2><div style="display:flex;gap:8px;flex-wrap:wrap">${!U?.is_owner ? `<button class="btn sm gold" onclick="startVoiceCall('__owner__','👑 Propriétaire')">👑 ${IC.call} Appeler le Propriétaire</button>` : ''}<button class="btn sm brand" onclick="adminPage(true)">↻ Actualiser</button></div></div>
      <div class="kpi-grid">
        <div class="kpi bad"><span>Appels manqués</span><b>${missed.length}</b></div>
        <div class="kpi gold"><span>Reçus en communication</span><b>${busy.length}</b></div>
        <div class="kpi ok"><span>Appels effectués</span><b>${done.length}</b></div>
        <div class="kpi"><span>Total appels</span><b>${all.length}</b></div>
      </div>
      <div class="card">
        <div class="pills" style="margin-bottom:14px">
          <button class="${callLogFilter === 'all' ? 'on' : ''}" onclick="callLogFilter='all';renderAdmin()">Tous (${all.length})</button>
          <button class="${callLogFilter === 'missed' ? 'on' : ''}" onclick="callLogFilter='missed';renderAdmin()">Manqués (${missed.length})</button>
          <button class="${callLogFilter === 'busy' ? 'on' : ''}" onclick="callLogFilter='busy';renderAdmin()">En communication (${busy.length})</button>
          <button class="${callLogFilter === 'done' ? 'on' : ''}" onclick="callLogFilter='done';renderAdmin()">Effectués (${done.length})</button>
        </div>
        <div class="tbl"><table>
          <tr><th>Date & Heure</th><th>Interlocuteur</th><th>Direction</th><th>Statut & Durée</th><th>Actions</th></tr>
          ${list.map(c => {
            const peerId = c.peer_id || c.thread;
            const isOn = (A.online_user_ids || []).includes(peerId === '__owner__' ? ((A.users || []).find(u => u.is_owner)?.id || '') : peerId);
            const dir = c.initiator === 'owner' ? '<span class="chip gold">👑 Propriétaire ↗</span>'
              : c.initiator === 'admin' ? '<span class="chip">↗ Sortant (Admin)</span>'
              : c.initiator === 'admin_to_owner' ? '<span class="chip gold">🛡️ Admin → Propriétaire</span>'
              : c.initiator === 'prof_to_owner' ? '<span class="chip gold">🎓 Prof → Propriétaire</span>'
              : c.initiator === 'prof' ? '<span class="chip brand">↘ Professeur</span>'
              : '<span class="chip brand">↘ Entrant</span>';
            const peerLabel = peerId === '__owner__' ? '👑 Propriétaire' : (c.name || 'Client');
            const canCallBack = peerId && peerId !== U?.id;
            return `<tr>
              <td style="white-space:nowrap"><b>${esc(c.at || '—')}</b></td>
              <td><b><span class="dot-live ${isOn ? 'on' : 'off'}"></span>${esc(c.name || 'Client')}</b></td>
              <td>${dir}</td>
              <td>${stChip(c)}</td>
              <td style="white-space:nowrap">
                ${canCallBack ? `<button class="btn sm ok" onclick="startVoiceCall(${jse(peerId)},${jse(peerLabel)})">${IC.call} Rappeler</button>` : ''}
                ${peerId !== '__owner__' ? `<button class="btn sm soft" onclick="adminChatThread=${jse(c.thread)};location.hash='#/admin/chat'">${IC.msg} Chat</button>` : ''}
              </td>
            </tr>`;
          }).join('') || '<tr><td colspan="5" style="color:var(--muted)">Aucun appel enregistré dans cette catégorie.</td></tr>'}
        </table></div>
      </div>`;
  },
  owner() {
    if (!U?.is_owner) return '<div class="card"><p style="color:var(--bad)">Accès réservé exclusivement au Propriétaire (Chamss).</p></div>';
    const admins = (A.users || []).filter(u => u.role === 'admin');
    const logs = A.audit_logs || [];
    return `<div class="main-head">
        <div><div class="eyebrow">Espace Exclusif Propriétaire</div><h2>👑 Direction Propriétaire — Chamss</h2></div>
        <button class="btn brand sm" onclick="openCreateAdminModal()">+ Ajouter un Admin</button>
      </div>
      <div style="margin-bottom:20px">${profilePhotoCardHtml()}</div>
      <div class="card" style="margin-bottom:20px;border:1.5px solid rgba(245,158,11,.35)">
        <h3 style="margin-bottom:6px">🛡️ Administrateurs (séparés sous le Propriétaire)</h3>
        <p style="color:var(--muted);font-size:13px;margin:0 0 14px">Les administrateurs secondaires ne peuvent pas voir ton mot de passe, ni modifier les clés API, ni exporter la sauvegarde complète, ni accéder à ce journal.</p>
        <div class="tbl"><table>
          <tr><th>Administrateur</th><th>Identifiant</th><th>Mot de passe</th><th>Statut</th><th>Contrôle Propriétaire</th></tr>
          ${admins.map(u => {
            const pwVal = u.password_plain || '';
            return `<tr>
              <td><div style="display:flex;align-items:center;gap:8px">${avatarHtml(u.avatar, u.name, 30)}<span><b>${u.is_owner ? '👑 ' : '🛡️ '}${esc(u.name)}</b> ${u.is_owner ? '<span class="chip gold">Propriétaire</span>' : '<span class="chip brand">Admin secondaire</span>'}</span></div></td>
              <td style="color:var(--muted)">${esc(u.email)}</td>
              <td>${pwVal ? `<code id="pw-own-${esc(u.id)}" data-pw="${esc(pwVal)}" data-shown="0" style="background:rgba(37,99,235,.1);padding:2px 6px;border-radius:6px">••••••••</code> <button type="button" class="btn sm ghost" style="padding:2px 6px;font-size:11px" onclick="const e=document.getElementById('pw-own-${esc(u.id)}');e.textContent=e.dataset.shown==='1'?'••••••••':e.dataset.pw;e.dataset.shown=e.dataset.shown==='1'?'0':'1'">👁️</button>` : '<span style="color:var(--muted)">—</span>'}</td>
              <td>${u.blocked ? '<span class="chip bad">Suspendu</span>' : '<span class="chip ok">Actif</span>'}</td>
              <td style="display:flex;gap:6px;flex-wrap:wrap">
                ${!u.is_owner ? `<button class="btn sm ${u.online ? 'ok' : 'soft'}" onclick="startVoiceCall(${jse(u.id)},${jse(u.name)})">${IC.call} Appeler</button>` : ''}
                <button class="btn sm brand" onclick="openEditUserModal(${jse(u.id)})">✏️ Modifier</button>
                <button class="btn sm ghost" onclick="adminChangeUserPw(${jse(u.id)},${jse(u.name)})">🔑 MDP</button>
                ${!u.is_owner ? `
                  ${u.blocked ? `<button class="btn sm ok" onclick="toggleBlockUser(${jse(u.id)},false)">Réactiver</button>` : `<button class="btn sm bad" onclick="toggleBlockUser(${jse(u.id)},true)">Bloquer</button>`}
                  <button class="btn sm bad" onclick="deleteAdminUser(${jse(u.id)},${jse(u.name)})">🗑️</button>` : '<span style="color:var(--muted);font-size:12px;align-self:center">Protégé</span>'}
              </td>
            </tr>`;
          }).join('')}
        </table></div>
      </div>
      <div class="card">
        <h3 style="margin-bottom:10px">🔒 Journal d'Audit Sécurité (${logs.length} événements)</h3>
        <div class="tbl"><table>
          <tr><th>Date / Heure</th><th>Acteur</th><th>Action</th><th>Détail</th><th>IP</th></tr>
          ${logs.slice(0, 60).map(l => `<tr>
            <td style="white-space:nowrap;font-size:12px;color:var(--muted)">${esc(l.at || '')}</td>
            <td><b>${esc(l.actor_name || '')}</b><br><small style="color:var(--muted)">${esc(l.actor_email || '')}</small></td>
            <td><span class="chip ${String(l.action).includes('fail') || String(l.action).includes('delete') ? 'bad' : (String(l.action).includes('cin') ? 'gold' : 'brand')}">${esc(l.action || '')}</span></td>
            <td style="font-size:12.5px">${esc(l.detail || '')}</td>
            <td style="font-size:11.5px;color:var(--muted)">${esc(l.ip || '')}</td>
          </tr>`).join('') || '<tr><td colspan="5" style="color:var(--muted)">Aucun événement enregistré.</td></tr>'}
        </table></div>
      </div>`;
  },
  promo() {
    const promos = A.promos || [];
    const refs = A.referrals || [];
    const activeP = promos.filter(p => p.active !== false).length;
    const totalUses = promos.reduce((n, p) => n + Number(p.used || 0), 0);
    const pendRefs = refs.filter(r => r.status === 'en_attente');
    const pendBonus = pendRefs.reduce((n, r) => n + Number(r.bonus_dt || 0), 0);
    const scopeLbl = sc => sc === 'store' ? 'Bibliothèque' : sc === 'inscription' ? 'Inscriptions' : 'Tous';
    return `<div class="main-head"><div><div class="eyebrow">Fidélisation & Croissance</div><h2>🎁 Codes Promo & Parrainage</h2></div></div>
      <div class="kpi-grid">
        <div class="kpi ok"><span>Codes Promo Actifs</span><b>${activeP}</b></div>
        <div class="kpi"><span>Utilisations Promo</span><b>${totalUses}</b></div>
        <div class="kpi gold"><span>Total Parrainages</span><b>${refs.length}</b></div>
        <div class="kpi bad"><span>Bonus en attente</span><b>${fmt(pendBonus)}</b></div>
      </div>
      <div class="card" style="margin-bottom:20px;border:1.5px solid rgba(245,158,11,.35)">
        <h3 style="margin-bottom:6px">⚙️ Règles du Programme Parrainage</h3>
        <p style="color:var(--muted);font-size:13px;margin:0 0 12px">Définissez automatiquement la réduction accordée au nouvel élève (filleul) et la prime offerte au parrain.</p>
        <form class="form-grid" onsubmit="saveReferralCfg(event)">
          <div class="field"><label>Bonus Parrain (DT)</label><input type="number" step="0.5" min="0" name="referral_bonus_dt" value="${esc(S.referral_bonus_dt ?? 15)}"></div>
          <div class="field"><label>Remise Filleul (%)</label><input type="number" step="1" min="0" max="80" name="referral_filleul_pct" value="${esc(S.referral_filleul_pct ?? 10)}"></div>
          <div class="field" style="justify-content:end"><button class="btn gold">Enregistrer les règles</button></div>
        </form>
      </div>
      <div class="card" style="margin-bottom:20px">
        <h3 style="margin-bottom:12px">🏷️ Créer un Code Promo</h3>
        <form class="form-grid" onsubmit="addDoc(event,'promos')">
          <div class="field"><label>Code Promo *</label><input name="code" required minlength="3" maxlength="30" placeholder="Ex: BAC2027" style="text-transform:uppercase"></div>
          <div class="field"><label>Type de remise</label><select name="kind"><option value="percent">Pourcentage (%)</option><option value="fixed">Montant fixe (DT)</option></select></div>
          <div class="field"><label>Valeur * (% ou DT)</label><input type="number" step="0.1" min="0.1" name="value" required value="10"></div>
          <div class="field"><label>Applicable sur</label><select name="scope"><option value="all">Tout (Boutique + Inscriptions)</option><option value="store">Bibliothèque uniquement</option><option value="inscription">Inscriptions uniquement</option></select></div>
          <div class="field"><label>Limite utilisations (0 = illimité)</label><input type="number" min="0" name="max_uses" value="0"></div>
          <div class="field"><label>Date d'expiration (optionnel)</label><input type="date" name="expires"></div>
          <div class="field" style="justify-content:end"><button class="btn brand">Créer le code promo</button></div>
        </form>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3 style="margin-bottom:12px">Codes Promo (${promos.length})</h3>
          <div class="tbl"><table>
            <tr><th>Code</th><th>Remise</th><th>Portée</th><th>Usage</th><th>Expiration</th><th>Statut</th><th>Actions</th></tr>
            ${promos.map(p => `<tr>
              <td><code style="background:rgba(37,99,235,.1);padding:2px 7px;border-radius:6px;font-weight:800">${esc(p.code)}</code></td>
              <td><b>-${esc(p.value)}${p.kind === 'percent' ? '%' : ' DT'}</b></td>
              <td>${scopeLbl(p.scope)}</td>
              <td>${Number(p.used || 0)}${Number(p.max_uses || 0) > 0 ? ' / ' + p.max_uses : ' / ∞'}</td>
              <td style="font-size:12px;color:var(--muted)">${esc(p.expires || '—')}</td>
              <td><span class="chip ${p.active !== false ? 'ok' : 'gray'}">${p.active !== false ? 'Actif' : 'Inactif'}</span></td>
              <td style="display:flex;gap:5px;flex-wrap:wrap">
                <button class="btn sm ghost" onclick="act('toggle_promo',${jse(p.id)})">${p.active !== false ? 'Pause' : 'Activer'}</button>
                <button class="btn sm bad" onclick="delDoc('promos',${jse(p.id)})">Suppr</button>
              </td>
            </tr>`).join('') || '<tr><td colspan="7" style="color:var(--muted)">Aucun code promo créé.</td></tr>'}
          </table></div>
        </div>
        <div class="card">
          <h3 style="margin-bottom:12px">Historique des Parrainages (${refs.length})</h3>
          <div class="tbl"><table>
            <tr><th>Date</th><th>Parrain (Code)</th><th>Filleul</th><th>Bonus</th><th>Statut</th><th>Action</th></tr>
            ${refs.map(r => `<tr>
              <td style="font-size:12px;color:var(--muted)">${esc(r.date || '')}</td>
              <td><b>${esc(r.referrer_name || '')}</b><br><small style="color:var(--muted);font-family:monospace">${esc(r.code || '')}</small></td>
              <td>${esc(r.referred_name || '')}</td>
              <td><b>${fmt(r.bonus_dt)}</b></td>
              <td><span class="chip ${r.status === 'appliqué' ? 'ok' : 'gold'}">${r.status === 'appliqué' ? 'Appliqué' : 'En attente'}</span></td>
              <td>${r.status === 'appliqué' ? '—' : `<button class="btn sm ok" onclick="act('apply_referral_bonus',${jse(r.id)})">🎁 Appliquer bonus</button>`}</td>
            </tr>`).join('') || '<tr><td colspan="6" style="color:var(--muted)">Aucun parrainage enregistré.</td></tr>'}
          </table></div>
        </div>
      </div>`;
  },
  async sheets() {
    let shData = { sheets: [], webhook_url: '', updated_at: '' };
    try { shData = await api('admin/sheets'); } catch {}
    const list = shData.sheets || [];
    const gsScript = `function doPost(e){var d=JSON.parse(e.postData.contents);var ss=SpreadsheetApp.getActiveSpreadsheet();var sh=ss.getSheetByName(d.sheet)||ss.insertSheet(d.sheet);sh.clearContents();sh.appendRow(d.cols);d.rows.forEach(function(r){sh.appendRow(r);});return ContentService.createTextOutput('OK');}`;
    return `<div class="main-head">
        <div><div class="eyebrow">Classement Automatique par Nature</div><h2>📊 Sheets Auto (Excel & Google Sheets)</h2></div>
        <a class="btn brand" href="/api/admin/sheets/export?cat=all" download>${IC.dl} Télécharger Excel Complet (7 onglets)</a>
      </div>
      <div class="card" style="margin-bottom:20px">
        <p style="color:var(--muted);font-size:13.5px;margin:0 0 14px">Chaque ajout sur le site (Élève, Groupe, Emploi, Séance, Facture, Paiement, Prof, Absence, Appel) est <b>classé automatiquement</b> dans sa feuille dédiée ci-dessous.</p>
        <div class="kpi-grid">
          ${list.map(s => `<div class="kpi" style="text-align:left">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <span style="font-size:13px;font-weight:800">${s.icon} ${esc(s.title)}</span>
              <span class="chip brand">${s.count} ligne(s)</span>
            </div>
            <div style="display:flex;gap:6px;margin-top:8px">
              <a class="btn sm ok" href="/api/admin/sheets/export?cat=${encodeURIComponent(s.id)}" download>📥 CSV</a>
              <button type="button" class="btn sm ghost" onclick="previewAutoSheet(${jse(s.id)})">👁️ Aperçu</button>
            </div>
          </div>`).join('')}
        </div>
      </div>
      ${U?.is_owner ? `<div class="card" style="margin-bottom:20px;border:1.5px solid rgba(16,185,129,.35)">
        <h3 style="margin-bottom:6px">🔗 Auto-Sync temps réel vers Google Sheets (100% Gratuit · Propriétaire)</h3>
        <p style="color:var(--muted);font-size:12.5px;margin:0 0 12px">Collez l'URL de votre Web App Google Apps Script pour que chaque ajout sur le site remplisse automatiquement vos onglets Google Sheets en direct.</p>
        <form class="form-grid" onsubmit="saveSheetsWebhook(event)">
          <div class="field full"><label>URL Webhook Google Apps Script (https://script.google.com/macros/s/.../exec)</label><input name="sheets_webhook_url" value="${esc(shData.webhook_url || S.sheets_webhook_url || '')}" placeholder="https://script.google.com/macros/s/.../exec"></div>
          <div class="field" style="flex-direction:row;gap:8px;align-items:end">
            <button class="btn ok">Enregistrer Auto-Sync</button>
            <button type="button" class="btn ghost sm" onclick="copyText(${jse(gsScript)},'Script Google Apps Script copié !')">📋 Copier Script Google Sheets</button>
          </div>
        </form>
      </div>` : ''}
      <div class="grid-2" style="margin-bottom:20px">
        <div class="card">
          <h3 style="margin-bottom:8px">Importer un Sheet CSV</h3>
          <p style="color:var(--muted);font-size:13.5px;margin:0 0 14px">Importez en masse depuis Excel (enregistré en <b>.csv</b>).</p>
          <div style="margin-bottom:12px;padding:12px;border:1px dashed var(--line);border-radius:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>1. Importer Élèves</strong><button class="btn sm ghost" onclick="downloadTemplate('students')">Modèle CSV</button></div>
            <input type="file" accept=".csv,text/csv" onchange="importCsvFile(event,'students')">
          </div>
          <div style="margin-bottom:12px;padding:12px;border:1px dashed var(--line);border-radius:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>2. Importer Factures / Finance</strong><button class="btn sm ghost" onclick="downloadTemplate('invoices')">Modèle CSV</button></div>
            <input type="file" accept=".csv,text/csv" onchange="importCsvFile(event,'invoices')">
          </div>
          <div style="margin-bottom:12px;padding:12px;border:1px dashed var(--line);border-radius:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>3. Importer Emploi du temps</strong><button class="btn sm ghost" onclick="downloadTemplate('timetable')">Modèle CSV</button></div>
            <input type="file" accept=".csv,text/csv" onchange="importCsvFile(event,'timetable')">
          </div>
          <div style="padding:12px;border:1px dashed var(--line);border-radius:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>4. Importer Séances</strong><button class="btn sm ghost" onclick="downloadTemplate('sessions')">Modèle CSV</button></div>
            <input type="file" accept=".csv,text/csv" onchange="importCsvFile(event,'sessions')">
          </div>
        </div>
      </div>`;
  },
  msg() {
    return `<div class="main-head"><h2>Messages & Contacts clients</h2></div>
      <div class="card"><div class="tbl"><table>
        <tr><th>Date</th><th>Client</th><th>Sujet & Message</th><th>Statut</th><th>Actions</th></tr>
        ${[...A.messages].reverse().map(m => {
          const wa = (m.tel || '').replace(/[^0-9]/g, '');
          return `<tr>
            <td>${m.date}</td>
            <td><b>${esc(m.nom)}</b><br><small style="color:var(--muted)">${esc(m.tel)}${m.email ? ' · ' + esc(m.email) : ''}</small></td>
            <td><b>${esc(m.sujet || 'Message')}</b><br><span style="color:var(--muted)">${esc(m.message)}</span>${renderAttachmentHtml(m.attachment, true)}</td>
            <td><span class="chip ${m.status === 'traité' ? 'ok' : 'gold'}">${esc(m.status)}</span></td>
            <td style="white-space:nowrap">
              ${wa ? `<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/${wa}">WhatsApp</a> ` : ''}
              <a class="btn sm ghost" href="tel:${esc(m.tel)}">Appeler</a>
              ${m.status !== 'traité' ? ` <button class="btn sm ok" onclick="act('mark_message',${jse(m.id)})">Traité</button>` : ''}
              <button class="btn sm bad" onclick="delDoc('messages',${jse(m.id)})">${IC.x}</button>
            </td>
          </tr>`;
        }).join('') || '<tr><td colspan="5" style="color:var(--muted)">Aucun message client</td></tr>'}
      </table></div></div>`;
  },
  reg() {
    return `<div class="main-head"><h2>Demandes d'inscription</h2></div>
      <div class="card"><div class="tbl"><table>
        <tr><th>Date</th><th>Élève</th><th>Niveau & Matières</th><th>Parent / Tél</th><th>Statut</th><th>Actions</th></tr>
        ${[...A.registrations].reverse().map(r => `<tr>
          <td>${r.date}</td><td><b>${esc(r.prenom + ' ' + r.nom)}</b>${r.notes ? `<br><small style="color:var(--muted)">${esc(r.notes)}</small>` : ''}${renderAttachmentHtml(r.attachment, true)}</td>
          <td>${esc(r.niveau)}<br><small style="color:var(--muted)">${esc(r.matieres || '')}</small></td>
          <td>${esc(r.parent)}<br><small style="color:var(--muted)">${esc(r.tel)}</small></td>
          <td>${badge(r.status)}</td>
          <td>${r.status === 'attente' ? `<button class="btn sm ok" onclick="act('accept_reg',${jse(r.id)})">Accepter</button> <button class="btn sm bad" onclick="act('reject_reg',${jse(r.id)})">Refuser</button>` : '—'} <button class="btn sm ghost" title="Supprimer" onclick="delDoc('registrations',${jse(r.id)})">${IC.x}</button></td>
        </tr>`).join('') || '<tr><td colspan="6">Aucune demande</td></tr>'}
      </table></div></div>`;
  },
  usr() {
    const q = usrQ.toLowerCase();
    const users = (A.users || []).filter(u => !q || (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q) || (u.phone || '').toLowerCase().includes(q) || (u.role || '').toLowerCase().includes(q));
    const roleChip = u => u.is_owner ? '<span class="chip gold">👑 Propriétaire</span>' : u.role === 'admin' ? '<span class="chip brand">Admin</span>' : u.role === 'prof' ? '<span class="chip gold">Professeur</span>' : '<span class="chip">Parent / Client</span>';
    return `<div class="main-head">
        <h2>Gestion des Utilisateurs, Admins & Blocage</h2>
        ${U?.is_owner ? '<button class="btn brand sm" onclick="openCreateAdminModal()">+ Ajouter un Admin</button>' : ''}
      </div>
      <div class="card">
        <div class="filter-bar">
          <input id="adm-usr-q" placeholder="Rechercher par nom, email, téléphone ou rôle..." value="${esc(usrQ)}" oninput="usrQ=this.value;renderAdminKeepFocus('adm-usr-q')">
        </div>
        <div class="tbl"><table>
          <tr><th>Utilisateur</th><th>Identifiant</th><th>Mot de passe (Admin)</th><th>Téléphone & CIN</th><th>Rôle</th><th>Statut</th><th>Actions (Admin)</th></tr>
          ${users.map(u => {
            const canEditAcc = (!u.is_owner && u.role !== 'admin') || U?.is_owner;
            const canEditPw = !u.is_owner || U?.is_owner;
            const canBlock = !u.is_owner && u.id !== U?.id && (u.role !== 'admin' || U?.is_owner);
            const pwVal = u.password_plain || '';
            return `<tr>
            <td><div style="display:flex;align-items:center;gap:8px">${avatarHtml(u.avatar, u.name, 30)}<b><span class="dot-live ${u.online ? 'on' : 'off'}" title="${u.online ? 'En ligne' : 'Hors ligne'}"></span>${esc(u.name)}</b></div></td>
            <td style="color:var(--muted);font-size:12.5px">${esc(u.email)}</td>
            <td style="font-size:12.5px">
              ${pwVal ? `<code id="pw-u-${esc(u.id)}" data-pw="${esc(pwVal)}" data-shown="0" style="background:rgba(37,99,235,.1);padding:2px 6px;border-radius:6px">••••••••</code> <button type="button" class="btn sm ghost" style="padding:2px 6px;font-size:11px" onclick="toggleRevealPw(${jse(u.id)})">👁️</button> <button type="button" class="btn sm ghost" style="padding:2px 6px;font-size:11px" onclick="copyText(${jse(pwVal)},'Mot de passe copié !')">📋</button>` : '<span style="color:var(--muted)">—</span>'}
            </td>
            <td style="font-size:12.5px">
              <div>${esc(u.phone || '—')} ${u.phone_verified ? '<span class="chip ok" style="padding:1px 6px;font-size:10px">✓ SMS</span>' : '<span class="chip gold" style="padding:1px 6px;font-size:10px">Non vérifié</span>'}</div>
              ${u.cin ? `<div style="margin-top:3px;color:var(--muted)">CIN : <b>${esc(u.cin)}</b> ${u.has_cin_photo ? `<button type="button" class="btn sm ghost" style="padding:2px 7px;font-size:11px;margin-left:4px" onclick="viewUserCinPhoto(${jse(u.id)})">🪪 Voir CIN</button>` : ''}</div>` : ''}
            </td>
            <td>${roleChip(u)}</td>
            <td>${u.blocked ? '<span class="chip bad">Bloqué</span>' : '<span class="chip ok">Actif</span>'}</td>
            <td style="display:flex;gap:6px;flex-wrap:wrap">
              ${u.id !== U?.id ? `<button class="btn sm ${u.is_owner ? 'gold' : (u.online ? 'ok' : 'soft')}" onclick="startVoiceCall(${jse(u.is_owner ? '__owner__' : u.id)},${jse(u.is_owner ? '👑 Propriétaire' : u.name)})">${u.is_owner ? '👑 ' : ''}${IC.call} Appeler</button>` : ''}
              ${canEditAcc ? `<button class="btn sm brand" onclick="openEditUserModal(${jse(u.id)})">✏️ ${u.role === 'admin' ? 'Modifier Admin' : 'Modifier / Rôle'}</button>` : ''}
              ${canEditPw ? `<button class="btn sm ghost" onclick="adminChangeUserPw(${jse(u.id)},${jse(u.name)})">🔑 MDP</button>` : ''}
              ${canBlock
                ? (u.blocked
                  ? `<button class="btn sm ok" onclick="toggleBlockUser(${jse(u.id)},false)">Débloquer</button>`
                  : `<button class="btn sm bad" onclick="toggleBlockUser(${jse(u.id)},true)">Bloquer</button>`)
                : '<span style="color:var(--muted);font-size:12px;align-self:center">Protégé</span>'}
            </td>
          </tr>`;
          }).join('') || '<tr><td colspan="7" style="color:var(--muted)">Aucun utilisateur trouvé.</td></tr>'}
        </table></div>
      </div>`;
  },
  stu() {
    return `<div class="main-head"><h2>Élèves (Inscription Admin uniquement)</h2><button class="btn gold sm" onclick="monthly()">Générer factures du mois</button></div>
      <div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:6px">Inscrire un élève & Générer son compte automatiquement</h3>
        <p style="color:var(--muted);font-size:12.5px;margin:0 0 14px">Crée automatiquement l'identifiant <code>nom.prenom@excellence.tn</code>, le mot de passe officiel et vérifie obligatoirement la <b>Carte d'Identité (CIN Recto + Verso)</b> avant validation.</p>
        <form class="form-grid" onsubmit="addStudentAdmin(event)">
          <div class="field"><label>Nom et prénom de l'élève *</label><input name="nom" required minlength="2" placeholder="Ex: Ahmed Ben Ali"></div>
          <div class="field"><label>Cycle & Niveau / Branche *</label><select name="niveau" required>${levelSelectOptionsHtml()}</select></div>
          <div class="field"><label>Groupe de classe *</label><input name="groupe" required value="Groupe 1" placeholder="Ex: Groupe 1, Groupe A..."></div>
          ${verifyFieldHtml('phone', 'stu', 'tel', 'Téléphone réel * (vérification SMS requise)', '', '+216 21 312 947', false)}
          <div class="field"><label>Numéro CIN (8 chiffres réels) *</label><input name="cin" required maxlength="8" minlength="8" pattern="[0-9]{8}" inputmode="numeric" placeholder="09123456"></div>
          <div class="field"><label>Mensualité (DT)</label><input type="number" step="0.001" name="fee" value="0"></div>
          <div class="field"><label>🎁 Code Parrainage (optionnel)</label><input name="referral_code" placeholder="PAR-XXXXXX" style="text-transform:uppercase"></div>
          <div class="field"><label>🏷️ Code Promo (optionnel)</label><input name="promo_code" placeholder="EX: BAC2027" style="text-transform:uppercase"></div>
          <div class="field full" style="background:rgba(37,99,235,.05);border:1px solid rgba(37,99,235,.22);border-radius:14px;padding:14px">
            <div style="font-weight:800;font-size:13.5px;color:var(--navy);margin-bottom:4px">🪪 Vérification stricte de la Carte d'Identité (CIN Recto + Verso obligatoire)</div>
            <div style="font-size:12px;color:var(--muted);margin-bottom:12px">Contrôle automatique : format carte réelle, netteté, présence de texte/détails, détection anti-objet (arbre, roche, flou, écran vide) et contrôle Recto ≠ Verso.</div>
            <div class="grid-2" style="gap:12px">
              <div>
                <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:6px">1. CIN Recto (Face / Wejh) *</label>
                <label class="att-dropzone">${IC.img} <span>Photographier / choisir CIN Recto (Face)</span><input id="stu-cin-front-inp" type="file" accept="image/*" onchange="pickCinPhoto(event,'stu-cin-front-prev','front')" style="display:none"></label>
                <div id="stu-cin-front-prev">${_pendingCinPhoto ? `<div style="margin-top:8px;display:flex;align-items:center;gap:10px"><img src="${_pendingCinPhoto}" style="height:52px;border-radius:8px;border:1px solid var(--line)"><span class="chip ok">✅ CIN Recto vérifiée</span></div>` : ''}</div>
              </div>
              <div>
                <label style="display:block;font-size:12.5px;font-weight:700;margin-bottom:6px">2. CIN Verso (Dos / 9fee) *</label>
                <label class="att-dropzone">${IC.img} <span>Photographier / choisir CIN Verso (Dos)</span><input id="stu-cin-back-inp" type="file" accept="image/*" onchange="pickCinPhoto(event,'stu-cin-back-prev','back')" style="display:none"></label>
                <div id="stu-cin-back-prev">${_pendingCinBack ? `<div style="margin-top:8px;display:flex;align-items:center;gap:10px"><img src="${_pendingCinBack}" style="height:52px;border-radius:8px;border:1px solid var(--line)"><span class="chip ok">✅ CIN Verso vérifiée</span></div>` : ''}</div>
              </div>
            </div>
          </div>
          <div class="field full" style="justify-content:end"><button type="submit" class="btn brand lg">✅ Vérifier CIN & Ajouter l'Élève</button></div>
        </form>
      </div>
      <div class="card"><div class="tbl"><table>
        <tr><th>N° / Élève</th><th>Niveau & Groupe</th><th>Tél & CIN</th><th>Mensualité</th><th>Abs. / Ret.</th><th>Impayés</th><th>Actions</th></tr>
        ${A.students.map(s => {
          const ab = A.sessions.reduce((n, x) => n + (x.att && s.id in x.att && normAtt(x.att[s.id]) === 'absent' ? 1 : 0), 0);
          const rt = A.sessions.reduce((n, x) => n + (x.att && s.id in x.att && normAtt(x.att[s.id]) === 'retard' ? 1 : 0), 0);
          const imp = sum(A.invoices.filter(i => !i.paid && (i.student_id === s.id || i.client === s.nom)));
          const linkedU = (A.users || []).find(u => u.id === s.user_id);
          const hasCinImg = !!(s.has_cin || linkedU?.has_cin_photo);
          return `<tr>
            <td><span class="chip gray" style="font-size:10.5px;margin-right:4px">E${String(s.enroll_num || 1).padStart(3, '0')}</span><a href="#" onclick="openStudent(${jse(s.id)});return false" style="font-weight:700">${esc(s.nom)}</a>${s.user_id ? ' <span class="chip ok">Compte actif</span>' : ''}</td>
            <td><b>${esc(s.niveau || '—')}</b><br><small style="color:var(--muted)">👥 ${esc(s.groupe || 'Groupe 1')}</small></td>
            <td>${esc(s.tel || '—')}${s.cin ? `<br><small style="color:var(--muted)">🪪 ${esc(s.cin)}</small>` : ''}</td>
            <td>${fmt(s.fee)}</td>
            <td><span class="chip ${ab ? 'bad' : 'ok'}">${ab} abs</span> <span class="chip ${rt ? 'gold' : 'gray'}">${rt} ret</span></td>
            <td style="color:${imp ? 'var(--bad)' : 'var(--ok)'};font-weight:700">${fmt(imp)}</td>
            <td>${hasCinImg && s.user_id ? `<button class="btn sm ghost" onclick="viewUserCinPhoto(${jse(s.user_id)})">🪪 CIN</button> ` : ''}<button class="btn sm soft" onclick="openStudent(${jse(s.id)})">Dossier</button> <button class="btn sm bad" onclick="delDoc('students',${jse(s.id)})">Suppr</button></td>
          </tr>`;
        }).join('')}
      </table></div></div>`;
  },
  courses() {
    return `<div class="main-head"><h2>Cours, Exercices & Vidéos Protégés</h2><button class="btn brand sm" onclick="openCourseEditorModal()">+ Publier un cours</button></div>
      ${window.renderCourseManagerPanel ? renderCourseManagerPanel(true) : ''}`;
  },
  tea() {
    return `<div class="main-head"><h2>Professeurs</h2></div>
      <div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:14px">Ajouter un professeur</h3>
        <form class="form-grid" onsubmit="addTeacher(event)">
          <div class="field"><label>Nom complet *</label><input name="nom" required></div>
          <div class="field"><label>Matière</label><input name="matiere"></div>
          <div class="field"><label>Téléphone</label><input name="tel"></div>
          <div class="field"><label>Tarif standard/h (DT) *</label><input type="number" step="0.001" name="rate" required></div>
          <div class="field"><label>Email connexion (optionnel)</label><input type="email" name="email"></div>
          <div class="field"><label>Mot de passe (6+)</label><input type="password" name="password" minlength="6"></div>
          <div class="field full">
            <div class="lr-box">
              <strong style="font-size:13px">💰 Tarifs par niveau (DT/h) — optionnel (vide = tarif standard)</strong>
              <div class="lr-grid">
                ${TEACHER_RATE_LEVELS.map(lv => `<div class="field"><label>${esc(lv)}</label><input type="number" step="0.001" min="0" name="lr_${esc(lv)}" placeholder="Standard"></div>`).join('')}
              </div>
            </div>
          </div>
          <div class="field" style="justify-content:end"><button class="btn brand">Ajouter</button></div>
        </form>
      </div>
      <div class="card"><div class="tbl"><table>
        <tr><th>Nom</th><th>Matière</th><th>Tél</th><th>Tarifs/h (par niveau)</th><th>Compte</th><th>Actions</th></tr>
        ${A.teachers.map(t => `<tr><td><div style="display:flex;align-items:center;gap:8px">${avatarHtml(lookupUserAvatar('', t.nom), t.nom, 30)}<b>${esc(t.nom)}</b></div></td><td>${esc(t.matiere || '—')}</td><td>${esc(t.tel || '—')}</td><td>${teacherRateChipsHtml(t)}</td>
        <td>${t.email ? `<span class="chip ok">${esc(t.email)}</span>` : '<span class="chip gray">—</span>'}</td>
        <td style="white-space:nowrap"><button class="btn sm ghost" onclick="openEditTeacherModal(${jse(t.id)})">💰 Tarifs</button> <button class="btn sm brand" onclick="tsel=${jse(t.id)};location.hash='#/admin/tsp'">Espace Prof</button> <button class="btn sm bad" onclick="delDoc('teachers',${jse(t.id)})">Suppr</button></td></tr>`).join('')}
      </table></div></div>`;
  },
  ses() {
    const pReqs = (A.session_requests || []).filter(r => r.status === 'attente').length;
    const subtabs = `
      <div class="ses-subtabs">
        <button class="${sesTab === 'live' ? 'on' : ''}" onclick="sesTab='live';renderAdmin()">Planning & Direct</button>
        <button class="${sesTab === 'emploi' ? 'on' : ''}" onclick="sesTab='emploi';renderAdmin()">Emploi du temps</button>
        <button class="${sesTab === 'eleves' ? 'on' : ''}" onclick="sesTab='eleves';renderAdmin()">Absences Élèves</button>
        <button class="${sesTab === 'profs' ? 'on' : ''}" onclick="sesTab='profs';renderAdmin()">Absences & Retards Profs</button>
        <button class="${sesTab === 'demandes' ? 'on' : ''}" onclick="sesTab='demandes';renderAdmin()">Demandes Profs ${pReqs ? `<span class="cnt">${pReqs}</span>` : ''}</button>
      </div>`;

    if (sesTab === 'emploi') {
      const rooms = getRooms();
      return `<div class="main-head"><h2>Emploi du temps (Tableau)</h2></div>${subtabs}
        <div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:14px">Ajouter un créneau à l'emploi du temps (Semaine / Mois)</h3>
          <form id="adm-tt-form" class="form-grid" onsubmit="addDoc(event,'timetable')">
            <div class="field"><label>Jour *</label><select name="day" required>${TT_DAYS.map(d => `<option value="${d}">${d}</option>`).join('')}</select></div>
            <div class="field"><label>Date précise (optionnel · sinon chaque semaine)</label><input type="date" name="date" onchange="if(this.value){const d=new Date(this.value+'T12:00:00');this.form.day.value=TT_DAYS[(d.getDay()+6)%7];}"></div>
            <div class="field"><label>Horaire *</label><input name="time" required placeholder="Ex: 17h00 – 18h30"></div>
            <div class="field"><label>Matière *</label><input name="subject" required placeholder="Ex: Mathématiques"></div>
            <div class="field"><label>Professeur *</label><input name="teacher" list="tt-profs" required placeholder="Prof..."><datalist id="tt-profs">${A.teachers.map(t => `<option value="${esc(t.nom)}">`).join('')}</datalist></div>
            <div class="field"><label>Niveau</label><input name="level" placeholder="Ex: Bac Maths"></div>
            <div class="field"><label>Salle</label><select name="room">${rooms.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select></div>
            <div class="field"><label>Élève spécifique (optionnel)</label><select name="student_id"><option value="">— Tout le niveau —</option>${A.students.map(st => `<option value="${esc(st.id)}">${esc(st.nom)} (${esc(st.niveau || '')})</option>`).join('')}</select></div>
            <div class="field" style="justify-content:end"><button class="btn brand">Ajouter au tableau</button></div>
          </form>
        </div>
        ${timetableTableHtml(A.timetable || [], true)}`;
    }

    if (sesTab === 'eleves') {
      const q = absEleveQ.toLowerCase();
      const rows = [];
      [...A.sessions].reverse().forEach(x => {
        Object.entries(x.att || {}).forEach(([sid, val]) => {
          const st = normAtt(val);
          if (st === 'present') return;
          if (absEleveFilter !== 'all' && absEleveFilter !== st) return;
          const sObj = A.students.find(a => a.id === sid);
          const sName = sObj ? sObj.nom : sid;
          if (q && !sName.toLowerCase().includes(q)) return;
          const tel = sObj?.tel || '', email = sObj?.parent_email || '';
          const msgTxt = `Alerte ${st === 'absent' ? 'Absence' : 'Retard'} — ${sName} (${x.subject}, ${x.date} ${x.start_time || ''}).`;
          const wa = tel.replace(/[^0-9]/g, '');
          const mail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent("Centre l'Excellence — " + sName)}&body=${encodeURIComponent(msgTxt)}`;
          rows.push(`<tr>
            <td><b>${x.date}</b><br><small style="color:var(--muted)">${esc(x.start_time || '17:00')}</small></td>
            <td><a href="#" onclick="openStudent(${jse(sid)});return false"><b>${esc(sName)}</b></a><br><small style="color:var(--muted)">${esc(tel)}</small></td>
            <td>${esc(x.subject || '—')}<br><small style="color:var(--muted)">${esc(x.room || '—')}</small></td>
            <td>${esc(nameOf(A.teachers, x.teacher))}</td>
            <td><span class="chip ${st === 'absent' ? 'bad' : 'gold'}">${st === 'absent' ? 'Absent' : 'Retard'}</span></td>
            <td style="white-space:nowrap">${wa ? `<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(msgTxt)}">WA</a> ` : ''}<a class="btn sm brand" target="_blank" rel="noopener" href="${mail}">Gmail</a></td>
          </tr>`);
        });
      });
      return `<div class="main-head"><h2>Absences & Retards — Élèves</h2></div>${subtabs}
        <div class="card">
          <div class="filter-bar">
            <div class="search-box">${IC.search}<input id="adm-ses-q" placeholder="Rechercher un élève..." value="${esc(absEleveQ)}" oninput="absEleveQ=this.value;renderAdminKeepFocus('adm-ses-q')"></div>
            <div class="pills">
              <button class="${absEleveFilter === 'all' ? 'on' : ''}" onclick="absEleveFilter='all';renderAdmin()">Tous (${rows.length})</button>
              <button class="${absEleveFilter === 'absent' ? 'on' : ''}" onclick="absEleveFilter='absent';renderAdmin()">Absents</button>
              <button class="${absEleveFilter === 'retard' ? 'on' : ''}" onclick="absEleveFilter='retard';renderAdmin()">Retards</button>
            </div>
          </div>
          <div class="tbl"><table>
            <tr><th>Date & Heure</th><th>Élève</th><th>Matière & Salle</th><th>Professeur</th><th>Statut</th><th>Alerte Parent</th></tr>
            ${rows.join('') || '<tr><td colspan="6" style="color:var(--muted)">Aucune absence ou retard élève.</td></tr>'}
          </table></div>
        </div>`;
    }

    if (sesTab === 'profs') {
      return `<div class="main-head"><h2>Absences & Retards — Professeurs</h2></div>${subtabs}
        <div class="card"><div class="tbl"><table>
          <tr><th>Date & Heure</th><th>Professeur</th><th>Matière & Salle</th><th>Statut Prof</th><th>Mode</th><th>Heures comptées</th><th>Action</th></tr>
          ${[...A.sessions].reverse().map(x => {
            const st = x.t_status || (x.tp ? 'present' : 'absent');
            const mode = x.att_mode === 'auto_15min' ? 'Auto (15 min dépassé)' : x.att_mode === 'auto_appel' ? 'Auto (appel prof)' : 'Admin';
            const counted = (x.tp && st !== 'absent') ? x.hours + ' h' : '0 h';
            return `<tr>
              <td><b>${x.date}</b><br><small style="color:var(--muted)">${esc(x.start_time || '17:00')} – ${esc(x.end_time || calcEndTimeClient(x.start_time, x.hours))}</small></td>
              <td><a href="#" onclick="tsel=${jse(x.teacher)};location.hash='#/admin/tsp';return false"><b>${esc(nameOf(A.teachers, x.teacher))}</b></a></td>
              <td>${esc(x.subject || '—')}<br><small style="color:var(--muted)">${esc(x.room || 'Salle 1')}</small></td>
              <td>${tStatusTag(x)}</td>
              <td><span class="chip gray">${mode}</span></td>
              <td><b>${counted}</b></td>
              <td><button class="btn sm ghost" onclick="openOverrideProfStatus(${jse(x.id)})">Modifier</button></td>
            </tr>`;
          }).join('') || '<tr><td colspan="7" style="color:var(--muted)">Aucune séance enregistrée.</td></tr>'}
        </table></div></div>`;
    }

    if (sesTab === 'demandes') {
      return `<div class="main-head"><h2>Demandes de séances (Professeurs)</h2></div>${subtabs}
        <div class="card"><div class="tbl"><table>
          <tr><th>Date & Heure</th><th>Professeur</th><th>Matière</th><th>Salle</th><th>Durée</th><th>Statut</th><th>Actions</th></tr>
          ${[...(A.session_requests || [])].reverse().map(r => `<tr>
            <td><b>${r.date}</b><br><small style="color:var(--muted)">${esc(r.start_time || '17:00')}</small></td>
            <td><b>${esc(r.teacher_name || nameOf(A.teachers, r.teacher))}</b></td>
            <td>${esc(r.subject)}${r.notes ? `<br><small style="color:var(--muted)">${esc(r.notes)}</small>` : ''}</td>
            <td><span class="chip">${esc(r.room || '—')}</span></td>
            <td>${r.hours} h</td>
            <td>${badge(r.status)}</td>
            <td style="white-space:nowrap">${r.status === 'attente' ? `<button class="btn sm ok" onclick="act('accept_session_req',${jse(r.id)})">Accepter</button> <button class="btn sm bad" onclick="act('reject_session_req',${jse(r.id)})">Refuser</button>` : '—'}</td>
          </tr>`).join('') || '<tr><td colspan="7" style="color:var(--muted)">Aucune demande en attente.</td></tr>'}
        </table></div></div>`;
    }

    // Default: 'live' tab (Ongoing sessions + Room occupancy + Create session + Weekly/Monthly planning table)
    const filtered = [...A.sessions].filter(x => {
      if (sesFilter === 'week') return isInCurrentWeek(x.date);
      if (sesFilter === 'month') return (x.date || '').startsWith(month);
      return true;
    }).sort((a, b) => ((b.date || '') + (b.start_time || '')).localeCompare((a.date || '') + (a.start_time || '')));

    return `<div class="main-head"><h2>Séances, Salles & Planning</h2></div>${subtabs}
      ${liveSessionsHtml()}
      <div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:14px">Planifier une séance (Admin)</h3>
        <form onsubmit="addSes(event)">${attendanceFormHtml(A.students, false)}</form>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <h3>Planning des séances (${filtered.length})</h3>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <div class="pills">
              <button class="${sesFilter === 'week' ? 'on' : ''}" onclick="sesFilter='week';renderAdmin()">Cette semaine</button>
              <button class="${sesFilter === 'month' ? 'on' : ''}" onclick="sesFilter='month';renderAdmin()">Ce mois</button>
              <button class="${sesFilter === 'all' ? 'on' : ''}" onclick="sesFilter='all';renderAdmin()">Toutes</button>
            </div>
            ${sesFilter === 'month' ? `<input type="month" value="${month}" onchange="month=this.value;renderAdmin()" style="padding:6px 10px">` : ''}
          </div>
        </div>
        <div class="tbl"><table>
          <tr><th>Date & Heure</th><th>Salle</th><th>Professeur</th><th>Matière</th><th>État</th><th>Appel</th><th>Actions</th></tr>
          ${filtered.map(x => {
            const info = getSessionLiveInfo(x);
            const stateChip = info.state === 'live' ? '<span class="live-pulse">En cours</span>' : info.state === 'upcoming' ? '<span class="chip">À venir</span>' : '<span class="chip gray">Terminée</span>';
            const callChip = x.attendance_done ? '<span class="chip ok">Fait</span>' : '<span class="chip gold">En attente</span>';
            return `<tr>
              <td><b>${x.date}</b><br><small style="color:var(--muted)">${info.startTime} – ${info.endTime} (${x.hours}h)</small></td>
              <td><span class="chip">${esc(x.room || 'Salle 1')}</span></td>
              <td><a href="#" onclick="tsel=${jse(x.teacher)};location.hash='#/admin/tsp';return false">${esc(nameOf(A.teachers, x.teacher))}</a></td>
              <td><b>${esc(x.subject || '—')}</b>${x.level ? `<br><small style="color:var(--muted)">${esc(x.level)}</small>` : ''}</td>
              <td>${stateChip}</td>
              <td>${callChip} ${tStatusTag(x)}</td>
              <td style="white-space:nowrap">${(x.alerts && x.alerts.length) ? `<button class="btn sm soft" onclick="showSesAlerts(${jse(x.id)})">Alertes (${x.alerts.length})</button> ` : ''}<button class="btn sm bad" onclick="delDoc('sessions',${jse(x.id)})">${IC.x}</button></td>
            </tr>`;
          }).join('') || '<tr><td colspan="7" style="color:var(--muted)">Aucune séance sur cette période.</td></tr>'}
        </table></div>
      </div>`;
  },
  async tsp() {
    if (!tsel || !A.teachers.find(t => t.id === tsel)) tsel = (A.teachers[0] || {}).id || '';
    if (!tsel) return `<div class="main-head"><h2>Espace Professeur</h2></div><div class="card">Ajoutez un professeur.</div>`;
    const s = await api(`summary?teacher=${tsel}&month=${month}`);
    return `<div class="card" style="margin-bottom:20px;padding:14px 20px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      <strong>Professeur :</strong>
      <select onchange="tsel=this.value;renderAdmin()">${A.teachers.map(t => `<option value="${t.id}" ${t.id === tsel ? 'selected' : ''}>${esc(t.nom)}</option>`).join('')}</select>
    </div>${teacherView(s, true)}`;
  },
  lib() {
    return `<div class="main-head"><h2>Bibliothèque & Commandes</h2></div>
      <div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:14px">Ajouter un produit</h3>
        <form class="form-grid" onsubmit="addProduct(event)">
          <div class="field"><label>Titre *</label><input name="title" required></div>
          <div class="field"><label>Catégorie</label><input name="category"></div>
          <div class="field"><label>Niveau</label><input name="level"></div>
          <div class="field"><label>Prix (DT) *</label><input type="number" step="0.001" name="price" required></div>
          <div class="field"><label>Stock</label><input type="number" name="stock" value="10"></div>
          <div class="field"><label>Photo</label><input type="file" accept="image/*" onchange="uploadFile(event,'prod-img-prev')"></div>
          <div class="field full"><label>Description</label><textarea name="description"></textarea></div>
          <div class="field full" style="flex-direction:row;align-items:center;gap:14px"><button class="btn brand">Ajouter</button><img id="prod-img-prev" class="thumb" style="display:none"></div>
        </form>
      </div>
      <div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:14px">Catalogue (${A.products.length})</h3><div class="tbl"><table>
        <tr><th>Photo</th><th>Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Actions</th></tr>
        ${A.products.map(p => `<tr><td><img class="thumb" src="${esc(p.image || '/img/book-maths.jpg')}"></td>
          <td><b>${esc(p.title)}</b></td><td><span class="chip">${esc(p.category || '—')}</span></td><td><b>${fmt(p.price)}</b></td>
          <td><span class="chip ${p.stock <= 5 ? 'bad' : 'ok'}">${p.stock}</span></td>
          <td><button class="btn sm soft" onclick="restock(${jse(p.id)})">+ Stock</button> <button class="btn sm bad" onclick="delDoc('products',${jse(p.id)})">${IC.x}</button></td></tr>`).join('')}
      </table></div></div>
      <div class="card"><h3 style="margin-bottom:14px">Commandes</h3><div class="tbl"><table>
        <tr><th>Date</th><th>Client</th><th>Articles</th><th>Total</th><th>Statut</th><th>Actions</th></tr>
        ${[...A.orders].reverse().map(o => `<tr><td>${o.date}</td><td><b>${esc(o.client)}</b><br><small style="color:var(--muted)">${esc(o.tel)}</small></td>
          <td>${o.items.map(i => esc(i.title) + ' ×' + i.qty).join('<br>')}</td><td><b>${fmt(o.total || o.items.reduce((s, i) => s + i.qty * i.price, 0))}</b></td><td>${badge(o.status)}</td>
          <td>${o.status === 'attente' ? `<button class="btn sm ok" onclick="act('pay_order',${jse(o.id)})">Encaisser</button> <button class="btn sm bad" onclick="act('cancel_order',${jse(o.id)})">Annuler</button>` : ''}
          ${o.invoice_id ? `<button class="btn sm ghost" onclick="printInv(${jse(o.invoice_id)})">${IC.print} ${esc(o.invoice_no || 'Facture')}</button>` : ''}</td></tr>`).join('')}
      </table></div></div>`;
  },
  fin() {
    const inc = sum(A.payments), exp = sum(A.expenses), imp = sum(A.invoices.filter(i => !i.paid));
    const billed = inc + imp;
    const recRate = billed > 0 ? Math.round((inc / billed) * 100) : 100;
    const margin = inc > 0 ? Math.round(((inc - exp) / inc) * 100) : 0;

    // Expense breakdown by category
    const cats = { 'Salaires Profs': 0, 'Loyer': 0, 'STEG / Internet / Charges': 0, 'Autres': 0 };
    A.expenses.forEach(e => {
      const lb = (e.label || '').toLowerCase();
      if (e.teacher || lb.includes('salaire')) cats['Salaires Profs'] += +e.amount || 0;
      else if (lb.includes('loyer')) cats['Loyer'] += +e.amount || 0;
      else if (lb.includes('steg') || lb.includes('fibre') || lb.includes('internet') || lb.includes('facture') || lb.includes('eau')) cats['STEG / Internet / Charges'] += +e.amount || 0;
      else cats['Autres'] += +e.amount || 0;
    });

    const filteredInvs = [...A.invoices].reverse().filter(i => {
      if (finFilter === 'paid' && !i.paid) return false;
      if (finFilter === 'unpaid' && i.paid) return false;
      if (finFilter === 'late' && (i.paid || (daysDiff(i.deadline) === null || daysDiff(i.deadline) >= 0))) return false;
      const q = finQ.toLowerCase();
      return !q || (i.no + ' ' + i.client + ' ' + i.label).toLowerCase().includes(q);
    });

    return `<div class="main-head"><h2>Financement & Analytique</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn ghost sm" onclick="printFinanceReport()">${IC.print} Bilan Financier</button>
          <button class="btn gold sm" onclick="monthly()">Facturer les mensualités</button>
        </div>
      </div>
      <div class="kpi-grid">
        <div class="kpi ok"><span>Recettes encaissées</span><b>${fmt(inc)}</b></div>
        <div class="kpi"><span>Dépenses totales</span><b>${fmt(exp)}</b></div>
        <div class="kpi ${inc - exp >= 0 ? 'ok' : 'bad'}"><span>Solde Net</span><b>${fmt(inc - exp)}</b></div>
        <div class="kpi bad"><span>Impayés / Crédits</span><b>${fmt(imp)}</b></div>
        <div class="kpi"><span>Taux recouvrement</span><b>${recRate}%</b></div>
        <div class="kpi ${margin >= 0 ? 'ok' : 'bad'}"><span>Marge nette</span><b>${margin}%</b></div>
      </div>
      <div class="fin-charts-grid">
        <div class="card"><h3 style="margin-bottom:14px">Répartition Financière</h3>${financeDonutHtml(inc, exp, imp)}</div>
        <div class="card"><h3 style="margin-bottom:14px">Recettes vs Dépenses par mois</h3>${financeMonthlyBarsHtml()}</div>
      </div>
      <div class="card" style="margin-bottom:20px">
        <h3 style="margin-bottom:12px">Dépenses par catégorie</h3>
        <div class="chart-bars">
          ${Object.entries(cats).map(([k, v]) => `<div class="chart-row">
            <strong style="color:var(--muted)">${esc(k)}</strong>
            <div class="chart-track"><div class="chart-fill" style="width:${exp > 0 ? Math.round((v / exp) * 100) : 0}%;background:var(--brand)"></div></div>
            <strong style="text-align:right">${fmt(v)}</strong>
          </div>`).join('')}
        </div>
      </div>
      <div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:14px">Nouvelle facture</h3>
        <form class="form-grid" onsubmit="newInv(event)">
          <div class="field"><label>Client / Élève *</label><input name="client" list="cl" required><datalist id="cl">${A.students.map(s => `<option value="${esc(s.nom)}">`).join('')}</datalist></div>
          <div class="field"><label>Désignation *</label><input name="label" required></div>
          <div class="field"><label>Montant (DT) *</label><input type="number" step="0.001" name="amount" required></div>
          <div class="field"><label>Échéance (Deadline)</label><input type="date" name="deadline" value="${today()}"></div>
          <div class="field" style="justify-content:end"><button class="btn brand">Créer</button></div>
        </form>
      </div>
      <div class="card" style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <h3>Factures (${filteredInvs.length})</h3>
          <div class="pills">
            <button class="${finFilter === 'all' ? 'on' : ''}" onclick="finFilter='all';renderAdmin()">Toutes</button>
            <button class="${finFilter === 'paid' ? 'on' : ''}" onclick="finFilter='paid';renderAdmin()">Payées</button>
            <button class="${finFilter === 'unpaid' ? 'on' : ''}" onclick="finFilter='unpaid';renderAdmin()">Impayées</button>
            <button class="${finFilter === 'late' ? 'on' : ''}" onclick="finFilter='late';renderAdmin()">En retard</button>
          </div>
        </div>
        <div class="search-box" style="margin-bottom:14px">${IC.search}<input id="adm-fin-q" placeholder="Rechercher par N°, client, désignation..." value="${esc(finQ)}" oninput="finQ=this.value;renderAdminKeepFocus('adm-fin-q')"></div>
        <div class="tbl"><table>
          <tr><th>N°</th><th>Date / Éch.</th><th>Client</th><th>Désignation</th><th>Montant</th><th>Statut</th><th>Actions</th></tr>
          ${filteredInvs.map(i => `<tr>
            <td><b>${i.no}</b></td>
            <td>${i.date}${!i.paid && i.deadline ? `<br><small style="color:var(--bad)">Éch: ${esc(i.deadline)}</small>` : ''}</td>
            <td>${esc(i.client)}</td><td>${esc(i.label)}</td><td><b>${fmt(i.amount)}</b></td>
            <td><span class="chip ${i.paid ? 'ok' : 'bad'}">${i.paid ? 'Payée' : 'Impayée'}</span></td>
            <td style="white-space:nowrap">${i.paid ? '' : `<button class="btn sm ok" onclick="act('pay_invoice',${jse(i.id)})">Encaisser</button> <button class="btn sm gold" onclick="remindInvoice(${jse(i.id)})">Relancer</button> `}<button class="btn sm ghost" onclick="printInv(${jse(i.id)})">${IC.print}</button></td>
          </tr>`).join('') || '<tr><td colspan="7" style="color:var(--muted)">Aucune facture trouvée.</td></tr>'}
        </table></div>
      </div>
      <div class="grid-2">
        <div class="card"><h3 style="margin-bottom:14px">Dépenses</h3>
          <form class="form-grid" style="margin-bottom:14px" onsubmit="addDoc(event,'expenses')">
            <div class="field"><input name="label" required placeholder="Loyer, STEG..."></div>
            <div class="field"><input type="number" step="0.001" name="amount" required placeholder="Montant DT"></div>
            <button class="btn brand sm">Ajouter</button>
          </form>
          <div class="tbl"><table><tr><th>Date</th><th>Libellé</th><th>Montant</th></tr>
          ${[...A.expenses].reverse().map(e => `<tr><td>${e.date || '—'}</td><td>${esc(e.label)}</td><td><b>${fmt(e.amount)}</b></td></tr>`).join('')}</table></div>
        </div>
        <div class="card"><h3 style="margin-bottom:14px">Paiements reçus</h3><div class="tbl"><table><tr><th>Date</th><th>Libellé</th><th>Montant</th></tr>
          ${[...A.payments].reverse().map(p => `<tr><td>${p.date}</td><td>${esc(p.label)}</td><td style="color:var(--ok);font-weight:700">+${fmt(p.amount)}</td></tr>`).join('')}</table></div>
        </div>
      </div>`;
  },
  set() {
    const rooms = getRooms();
    const sCols = S.subject_colors || {};
    const lCols = S.level_colors || {};
    const smsOn = S?.require_phone_verify !== false;
    const mailOn = !!S?.require_email_verify;
    return `<div class="main-head"><h2>Paramètres</h2></div>
      <div style="margin-bottom:20px">${profilePhotoCardHtml()}</div>
      <div class="card" style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <h3 style="margin:0 0 4px">🌐 Langue de l'application</h3>
            <p style="color:var(--muted);font-size:13px;margin:0">Français · العربية (RTL) · English</p>
          </div>
          ${window.langSwitcherHtml ? window.langSwitcherHtml(false) : ''}
        </div>
      </div>

      <div class="card" style="margin-bottom:20px;border:1px solid ${smsOn ? 'rgba(22,163,74,.35)' : 'var(--line)'}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <h3 style="margin:0 0 4px">📱 Vérification du numéro par SMS (Code OTP)</h3>
            <p style="color:var(--muted);font-size:13px;margin:0">Activez ou désactivez en 1 clic l'obligation de vérifier le numéro de téléphone par SMS lors de l'ajout d'un élève et de la vérification d'identité.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <span class="chip ${smsOn ? 'ok' : 'gray'}">${smsOn ? '✅ SMS : Activée' : '⏸️ SMS : Désactivée'}</span>
            <button type="button" class="btn ${smsOn ? 'bad' : 'ok'}" onclick="toggleOtpVerify('phone')">
              ${smsOn ? '⏸️ Désactiver Vérif. SMS' : '✅ Activer Vérif. SMS'}
            </button>
            <button type="button" class="btn sm ${mailOn ? 'ok' : 'ghost'}" onclick="toggleOtpVerify('email')">
              ${mailOn ? '✅ Vérif. Email : Active' : '⏸️ Vérif. Email : Off'}
            </button>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <h3>Salles d'enseignement (${rooms.length})</h3>
          <button class="btn sm ok" onclick="addRoomInline()">+ Ajouter une salle</button>
        </div>
        <div id="rooms-editor">
          ${rooms.map((r, idx) => `
            <div class="room-edit-row">
              <input id="room-inp-${idx}" value="${esc(r)}" data-old="${esc(r)}">
              <button type="button" class="btn sm brand" onclick="renameRoomAt(${idx})">Modifier</button>
              ${rooms.length > 1 ? `<button type="button" class="btn sm bad" onclick="deleteRoomAt(${idx})">${IC.x}</button>` : ''}
            </div>`).join('')}
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:20px">
        <div class="card">
          <h3 style="margin-bottom:12px">Couleurs des Matières</h3>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px">
            ${Object.entries(sCols).map(([k, v]) => `
              <div class="color-edit-row">
                <input type="color" value="${esc(v)}" onchange="updateColorEntry('subject_colors',${jse(k)},this.value)">
                <span class="color-chip" style="background:${esc(v)}">${esc(k)}</span>
                <button type="button" class="btn sm bad" style="margin-left:auto" onclick="deleteColorEntry('subject_colors',${jse(k)})">${IC.x}</button>
              </div>`).join('')}
          </div>
          <form class="chat-form" onsubmit="addColorEntry(event,'subject_colors')">
            <input name="name" required placeholder="Nouvelle matière...">
            <input type="color" name="color" value="#2563eb" style="width:44px;padding:3px">
            <button class="btn sm brand">+</button>
          </form>
        </div>

        <div class="card">
          <h3 style="margin-bottom:12px">Couleurs des Niveaux</h3>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px">
            ${Object.entries(lCols).map(([k, v]) => `
              <div class="color-edit-row">
                <input type="color" value="${esc(v)}" onchange="updateColorEntry('level_colors',${jse(k)},this.value)">
                <span class="color-chip" style="background:${esc(v)}">${esc(k)}</span>
                <button type="button" class="btn sm bad" style="margin-left:auto" onclick="deleteColorEntry('level_colors',${jse(k)})">${IC.x}</button>
              </div>`).join('')}
          </div>
          <form class="chat-form" onsubmit="addColorEntry(event,'level_colors')">
            <input name="name" required placeholder="Nouveau niveau...">
            <input type="color" name="color" value="#d97706" style="width:44px;padding:3px">
            <button class="btn sm brand">+</button>
          </form>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px">
          <div>
            <h3>Branches & Matières (Formulaire d'inscription)</h3>
            <p style="color:var(--muted);font-size:13px;margin:4px 0 0">Définissez exactement quelles matières apparaissent pour chaque branche / niveau lors de l'inscription.</p>
          </div>
        </div>
        ${(() => {
          const bs = getBranchSubjectsMap();
          const bKeys = Object.keys(bs);
          if (!adminBranchSel || !bs[adminBranchSel]) adminBranchSel = bKeys[0] || '';
          const curSubs = bs[adminBranchSel] || [];
          return `
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
              <select onchange="adminBranchSel=this.value;renderAdmin()" style="min-width:220px;font-weight:700">
                ${bKeys.map(k => `<option value="${esc(k)}" ${k === adminBranchSel ? 'selected' : ''}>${esc(k)} (${(bs[k] || []).length} matières)</option>`).join('')}
              </select>
              <form class="chat-form" style="flex:1;min-width:220px;margin:0" onsubmit="addNewBranch(event)">
                <input name="branch" required placeholder="Ajouter une nouvelle branche (ex: Bac Sport)...">
                <button class="btn sm ghost">+ Branche</button>
              </form>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;padding:12px;background:var(--bg);border:1px solid var(--line);border-radius:10px">
              ${curSubs.map(sub => `<span class="chip brand" style="display:inline-flex;align-items:center;gap:6px">${esc(sub)} <button type="button" style="border:none;background:none;color:inherit;cursor:pointer;font-weight:800;padding:0 2px" onclick="removeBranchSubject(${jse(adminBranchSel)},${jse(sub)})">×</button></span>`).join('') || '<span style="color:var(--muted);font-size:13px">Aucune matière pour cette branche.</span>'}
            </div>
            <form class="chat-form" onsubmit="addBranchSubject(event,${jse(adminBranchSel)})">
              <input name="subject" required placeholder="Ajouter une matière à ${esc(adminBranchSel)}...">
              <button class="btn sm brand">+ Ajouter matière</button>
            </form>`;
        })()}
      </div>

      <div class="card" style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px">
          <div>
            <h3>Sonnerie d'appel vocal</h3>
            <p style="color:var(--muted);font-size:13px;margin:4px 0 0">Choisissez la sonnerie jouée lors des appels vocaux entrants et testez-la en direct.</p>
          </div>
          <span class="chip brand">Active : ${esc((RINGTONES.find(r => r.id === getActiveRingtone()) || RINGTONES[0]).label)}</span>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <select id="adm-ringtone-sel" style="min-width:220px;font-weight:700" onchange="saveRingtonePref(this.value,true)">
            ${RINGTONES.map(r => `<option value="${r.id}" ${r.id === getActiveRingtone() ? 'selected' : ''}>${esc(r.label)}</option>`).join('')}
          </select>
          <button type="button" class="btn sm soft" onclick="previewRingtone(document.getElementById('adm-ringtone-sel').value)">▶ Tester la sonnerie</button>
          <button type="button" class="btn sm ghost" onclick="stopRingtone()">■ Stop</button>
        </div>
      </div>

      ${renderSecurityLockCard()}
      ${U?.is_owner ? `<div class="card" style="margin-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <div>
            <h3>Envoi GRATUIT des codes (Gmail SMTP & SMS TextBee Android · Propriétaire)</h3>
            <p style="color:var(--muted);font-size:13px;margin:4px 0 0">Utilisé pour <b>Mot de passe oublié</b> et <b>Vérification inscription</b>. Gmail SMTP = 500 emails/jour gratuits (avec Mot de passe d'application Google). <b>TextBee.dev</b> = vrais SMS +216 gratuits via votre téléphone Android (50 SMS/jour gratuits).</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="chip ${A.messaging_status?.email_ready ? 'ok' : 'gold'}">Gmail : ${A.messaging_status?.email_ready ? 'Actif' : 'Mode démo'}</span>
            <span class="chip ${A.messaging_status?.textbee_ready ? 'ok' : (A.messaging_status?.sms_ready ? 'ok' : 'gold')}">SMS : ${A.messaging_status?.textbee_ready ? 'TextBee Actif' : (A.messaging_status?.sms_ready ? 'Actif' : 'Mode démo')}</span>
          </div>
        </div>
        <form class="form-grid" onsubmit="saveMessagingConfig(event)">
          <div class="field"><label>Serveur SMTP (Gmail : smtp.gmail.com)</label><input name="smtp_host" value="${esc(A.messaging_status?.smtp_host || 'smtp.gmail.com')}"></div>
          <div class="field"><label>Port SMTP (587)</label><input name="smtp_port" value="${esc(A.messaging_status?.smtp_port || '587')}"></div>
          <div class="field"><label>Email Gmail (ex: chamssjb@gmail.com)</label><input name="smtp_user" value="${esc(A.messaging_status?.smtp_user || '')}" placeholder="chamssjb@gmail.com"></div>
          <div class="field"><label>Mot de passe d'application Gmail (16 lettres)</label><input type="password" name="smtp_pass" placeholder="Laisser vide pour ne pas modifier"></div>
          <div class="field"><label>TextBee API Key (SMS gratuit Android)</label><input type="password" name="textbee_key" placeholder="${A.messaging_status?.textbee_ready ? 'Configuré (laisser vide pour garder)' : 'Clé API depuis textbee.dev'}"></div>
          <div class="field"><label>TextBee Device ID (ID de votre téléphone)</label><input name="textbee_device" value="${esc(A.messaging_status?.textbee_device || '')}" placeholder="Optionnel ou ID appareil TextBee"></div>
          <div class="field" style="justify-content:end"><button class="btn brand">Enregistrer Gmail / TextBee</button></div>
        </form>
        <div style="margin-top:12px;padding-top:12px;border-top:1px dashed var(--line);display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button type="button" class="btn ghost sm" onclick="testMessagingCfg('email')">📧 Tester Gmail</button>
          <button type="button" class="btn ghost sm" onclick="testMessagingCfg('sms')">📱 Tester SMS TextBee</button>
          <button type="button" class="btn sm ${S?.require_phone_verify !== false ? 'ok' : 'ghost'}" onclick="toggleOtpVerify('phone')">
            ${S?.require_phone_verify !== false ? '✅ Vérif. SMS Numéro : Active' : '⏸️ Vérif. SMS Numéro : Désactivée'}
          </button>
          <button type="button" class="btn sm ${S?.require_email_verify ? 'ok' : 'ghost'}" onclick="toggleOtpVerify('email')">
            ${S?.require_email_verify ? '✅ Vérif. Email : Active' : '⏸️ Vérif. Email : Désactivée'}
          </button>
        </div>
      </div>

      <div class="card" style="margin-bottom:20px">
        <h3 style="margin-bottom:8px">Sauvegarde & Synchronisation (Local ↔ En ligne)</h3>
        <p style="color:var(--muted);font-size:13.5px;margin:0 0 14px">Exportez toutes vos données (élèves, profs, séances, factures, paiements, emploi du temps) en un fichier JSON, restaurez-les sur votre serveur local ou en ligne, ou utilisez <code>python sync_local.py pull / push</code>.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <button class="btn brand" onclick="downloadFullBackup()">${IC.dl} Télécharger sauvegarde complète (.json)</button>
          <label class="btn ghost" style="cursor:pointer;margin:0">Restaurer sauvegarde (.json)<input type="file" accept=".json,application/json" style="display:none" onchange="restoreFullBackup(event)"></label>
        </div>
      </div>` : ''}

      <div class="card" style="margin-bottom:20px"><h3 style="margin-bottom:14px">Informations publiques</h3>
        <form class="form-grid" onsubmit="saveSite(event)">
          ${[['name', 'Nom'], ['slogan', 'Slogan'], ['address', 'Adresse'], ['map', 'Google Maps'], ['phone', 'Téléphone'], ['whatsapp', 'WhatsApp (ex: 21671245800)'], ['email', 'Email'], ['hours', 'Horaires']].map(([k, l]) => `<div class="field"><label>${l}</label><input name="${k}" value="${esc(S[k] || '')}"></div>`).join('')}
          <div class="field"><label>Photo Hero</label><input type="file" accept="image/*" onchange="uploadFile(event,'hero-prev')"></div>
          <div class="field full"><label>À propos</label><textarea name="about">${esc(S.about)}</textarea></div>
          <div class="field full" style="flex-direction:row;align-items:center;gap:14px"><button class="btn brand">Enregistrer</button><img id="hero-prev" class="thumb" src="${esc(S.hero_image || '/img/hero.jpg')}"></div>
        </form>
      </div>${pwCard()}`;
  }
};

function openStudent(id) {
  const s = A.students.find(x => x.id === id);
  if (!s) return;
  const sess = A.sessions.filter(x => x.att && id in x.att);
  const invs = A.invoices.filter(i => i.student_id === id || i.client === s.nom);
  openFloatWindow(`Dossier élève : ${s.nom}`, `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 16px">
      <p style="color:var(--muted);margin:0">${esc(s.niveau || '')} · ${esc(s.tel || '')}${s.cin ? ` · CIN <b>${esc(s.cin)}</b>` : ''} · Mensualité <b>${fmt(s.fee)}</b></p>
      ${s.user_id ? `<button type="button" class="btn sm soft" onclick="viewUserCinPhoto(${jse(s.user_id)})">🪪 Voir CIN (Recto + Verso)</button>` : ''}
    </div>
    <h4 style="margin-bottom:10px">Assiduité (${sess.length} séances)</h4>
    <div class="tbl" style="margin-bottom:20px"><table><tr><th>Date</th><th>Matière</th><th>Professeur</th><th>Statut</th></tr>
    ${sess.map(x => { const st = normAtt(x.att[id]); return `<tr><td>${x.date}</td><td>${esc(x.subject || '—')}</td><td>${esc(nameOf(A.teachers, x.teacher))}</td><td><span class="chip ${st === 'present' ? 'ok' : st === 'retard' ? 'gold' : 'bad'}">${st === 'present' ? 'Présent' : st === 'retard' ? 'Retard' : 'Absent'}</span></td></tr>`; }).join('') || '<tr><td colspan="4">Aucune séance</td></tr>'}</table></div>
    <h4 style="margin-bottom:10px">Factures liées (${invs.length})</h4>
    <div class="tbl"><table><tr><th>N°</th><th>Désignation</th><th>Montant</th><th>Statut</th><th></th></tr>
    ${invs.map(i => `<tr><td><b>${i.no}</b></td><td>${esc(i.label)}</td><td>${fmt(i.amount)}</td><td><span class="chip ${i.paid ? 'ok' : 'bad'}">${i.paid ? 'Payée' : 'Impayée'}</span></td><td>${i.paid ? '' : `<button class="btn sm ok" onclick="act('pay_invoice',${jse(i.id)});closeModal()">Encaisser</button> `}<button class="btn sm ghost" onclick="printInv(${jse(i.id)})">Imprimer</button></td></tr>`).join('') || '<tr><td colspan="5">Aucune facture</td></tr>'}</table></div>`);
}

async function uploadFile(e, prevId) {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    const res = await api('upload', 'POST', { data: reader.result });
    uploadedImg = res.url;
    const img = $('#' + prevId);
    if (img) { img.src = res.url; img.style.display = 'block'; }
    toast('Image téléchargée');
  };
  reader.readAsDataURL(file);
}

const ACT_STATUS_MAP = {
  accept_reg: ['registrations', 'acceptée'],
  reject_reg: ['registrations', 'refusée'],
  mark_message: ['messages', 'traité'],
  pay_order: ['orders', 'payée'],
  cancel_order: ['orders', 'annulée'],
  accept_session_req: ['session_requests', 'acceptée'],
  reject_session_req: ['session_requests', 'refusée'],
};
const act = async (a, id) => {
  const key = a + ':' + id;
  if (_actBusy[key]) return;
  _actBusy[key] = true;
  try {
    if (ACT_STATUS_MAP[a]) {
      const [kind, st] = ACT_STATUS_MAP[a];
      rememberResolvedDoc(kind, id, st);
      if (Array.isArray(A[kind])) {
        const it = A[kind].find(x => x.id === id);
        if (it) it.status = st;
      }
    }
    await mut(() => api('act/' + a, 'POST', { id }), 'Action effectuée');
  } finally {
    delete _actBusy[key];
  }
};
async function toggleBlockUser(uid, blocked) {
  if (!U || U.role !== 'admin') return;
  rememberBlockedUser(uid, blocked);
  const uObj = (A.users || []).find(x => x.id === uid);
  if (uObj) uObj.blocked = blocked ? 1 : 0;
  await mut(() => api('admin/users/' + uid + '/block', 'POST', { blocked }), blocked ? 'Utilisateur bloqué' : 'Utilisateur débloqué');
}
async function adminChangeUserPw(uid, name) {
  const pw = prompt(`Nouveau mot de passe pour ${name} (6 caractères minimum) :`);
  if (!pw) return;
  if (pw.length < 6) { toast('6 caractères minimum requis', 'err'); return; }
  await mut(() => api('admin/users/' + uid + '/password', 'POST', { password: pw }), `Mot de passe de ${name} mis à jour !`);
}
function openEditUserModal(uid) {
  const u = (A.users || []).find(x => x.id === uid);
  if (!u) return;
  openFloatWindow(u.role === 'admin' ? 'Modifier compte Administrateur' : 'Modifier compte & rôle', `
    <form class="form-grid" style="grid-template-columns:1fr" onsubmit="submitEditUser(event,${jse(uid)})">
      <div class="field"><label>Nom complet *</label><input name="name" required value="${esc(u.name)}"></div>
      <div class="field"><label>Email *</label><input type="email" name="email" required value="${esc(u.email)}"></div>
      <div class="field"><label>Téléphone réel (+216...)</label><input type="tel" name="phone" value="${esc(u.phone || '')}" placeholder="+216 ..."></div>
      ${U?.is_owner && !u.is_owner ? `
        <div class="field"><label>Rôle du compte</label>
          <select name="role">
            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>🛡️ Administrateur</option>
            <option value="prof" ${u.role === 'prof' ? 'selected' : ''}>👨‍🏫 Professeur</option>
            <option value="client" ${u.role === 'client' ? 'selected' : ''}>👤 Parent / Client</option>
          </select>
        </div>` : `<input type="hidden" name="role" value="${esc(u.role)}">`}
      <div class="field"><label>Nouveau mot de passe (laisser vide pour ne pas changer)</label><input type="password" name="password" minlength="6" placeholder="••••••••"></div>
      <button class="btn brand lg">Enregistrer les modifications</button>
    </form>`, 'sm');
}
async function submitEditUser(e, uid) {
  const o = fd(e);
  await mut(() => api('admin/users/' + uid + '/edit', 'POST', o), 'Compte mis à jour avec succès !');
  closeModal();
}
function openCreateAdminModal() {
  openFloatWindow('Créer un nouveau compte Administrateur', `
    <form class="form-grid" style="grid-template-columns:1fr" onsubmit="submitCreateAdmin(event)">
      <div class="field"><label>Nom complet *</label><input name="name" required placeholder="Ex: Direction Centre"></div>
      <div class="field"><label>Email *</label><input type="email" name="email" required placeholder="admin2@excellence.tn"></div>
      <div class="field"><label>Téléphone réel (+216...)</label><input type="tel" name="phone" placeholder="+216 21 312 947"></div>
      <div class="field"><label>Mot de passe (6+ caractères) *</label><input type="password" name="password" required minlength="6" placeholder="••••••••"></div>
      <input type="hidden" name="role" value="admin">
      <button class="btn brand lg">Créer l'Administrateur</button>
    </form>`, 'sm');
}
async function submitCreateAdmin(e) {
  const o = fd(e);
  await mut(() => api('admin/users/create', 'POST', o), 'Nouveau compte Admin créé !');
  closeModal();
}
const addDoc = async (e, k) => { const o = fd(e); await mut(() => api('c/' + k, 'POST', o), 'Ajouté avec succès'); };
async function addProduct(e) { const o = fd(e); if (uploadedImg) o.image = uploadedImg; uploadedImg = ''; await mut(() => api('c/products', 'POST', o), 'Produit ajouté'); }
function delDoc(k, id) {
  openFloatWindow('Confirmer la suppression', `
    <p style="margin:0 0 20px;color:var(--muted)">Voulez-vous vraiment supprimer cet élément ? Cette action est irréversible.</p>
    <div style="display:flex;gap:10px;justify-content:flex-end">
      <button class="btn ghost" onclick="closeModal()">Annuler</button>
      <button class="btn bad" onclick="confirmDelete(${jse(k)},${jse(id)})">Supprimer</button>
    </div>`, 'sm');
}
async function confirmDelete(k, id) {
  closeModal();
  rememberDeletedDoc(k, id);
  await mut(() => api('c/' + k + '/' + id, 'DELETE'), 'Élément supprimé');
}
const monthly = async () => { let n = 0; await mut(async () => { n = (await api('act/monthly', 'POST', {})).created; }); toast(n + ' facture(s) générée(s)'); };
const newInv = e => { const o = fd(e); return mut(() => api('act/invoice', 'POST', o), 'Facture créée'); };
const paySal = t => mut(() => api('act/pay_salary', 'POST', { teacher: t, month }), 'Salaire enregistré');
function restock(id) {
  const p = A.products.find(x => x.id === id);
  if (!p) return;
  openFloatWindow('Ajouter du stock', `
    <p style="margin:0 0 14px"><strong>${esc(p.title)}</strong><br><small style="color:var(--muted)">Stock actuel : ${p.stock}</small></p>
    <form onsubmit="submitRestock(event,${jse(id)})" class="form-grid" style="grid-template-columns:1fr">
      <div class="field"><label>Quantité à ajouter</label><input type="number" name="qty" min="1" value="10" required></div>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button type="button" class="btn ghost" onclick="closeModal()">Annuler</button>
        <button class="btn brand">Mettre à jour</button>
      </div>
    </form>`, 'sm');
}
async function submitRestock(e, id) {
  const o = fd(e);
  const p = A.products.find(x => x.id === id);
  closeModal();
  if (p && +o.qty > 0) {
    await mut(() => api('c/products/' + id, 'PUT', { stock: (+p.stock || 0) + (+o.qty) }), 'Stock mis à jour');
  }
}
function showSesAlerts(id) {
  const s = A.sessions.find(x => x.id === id);
  if (s && s.alerts) parentAlertsModal(s.alerts);
}
async function addSes(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  const doAtt = f.has('do_att');
  const att = {};
  if (doAtt) A.students.forEach(s => att[s.id] = f.get('st_' + s.id) || 'present');
  let res;
  await mut(async () => {
    res = await api('prof/session', 'POST', {
      date: f.get('date'), start_time: f.get('start_time'), room: f.get('room'),
      teacher: f.get('teacher'), subject: f.get('subject'), level: f.get('level') || '', hours: +f.get('hours'),
      t_status: f.get('t_status'), t_late: +(f.get('t_late') || 0),
      attendance_done: doAtt, att
    });
  }, doAtt ? 'Séance enregistrée & alertes envoyées' : 'Séance planifiée');
  if (res && res.alerts && res.alerts.length) parentAlertsModal(res.alerts);
}
function openOverrideProfStatus(sesId) {
  const s = A.sessions.find(x => x.id === sesId);
  if (!s) return;
  openFloatWindow('Modifier statut professeur', `
    <p style="margin:0 0 12px"><b>${esc(nameOf(A.teachers, s.teacher))}</b> · ${esc(s.subject)} (${s.date})</p>
    <form class="form-grid" style="grid-template-columns:1fr" onsubmit="submitOverrideProfStatus(event,${jse(sesId)})">
      <div class="field"><label>Statut</label><select name="t_status"><option value="present" ${s.t_status === 'present' ? 'selected' : ''}>Présent</option><option value="retard" ${s.t_status === 'retard' ? 'selected' : ''}>En retard</option><option value="absent" ${s.t_status === 'absent' ? 'selected' : ''}>Absent</option></select></div>
      <div class="field"><label>Minutes de retard</label><input type="number" name="t_late" min="0" value="${s.t_late || 0}"></div>
      <button class="btn brand">Enregistrer</button>
    </form>`, 'sm');
}
async function submitOverrideProfStatus(e, sesId) {
  const o = fd(e);
  closeModal();
  await mut(() => api('c/sessions/' + sesId, 'PUT', { t_status: o.t_status, t_late: +o.t_late || 0, tp: o.t_status !== 'absent', att_mode: 'admin' }), 'Statut professeur mis à jour');
}
async function saveRooms(e) {
  const o = fd(e);
  S = await api('site', 'PUT', { rooms_count: +o.rooms_count, rooms: o.rooms });
  toast('Salles enregistrées !');
  renderAdmin();
}
async function renameRoomAt(idx) {
  const inp = $('#room-inp-' + idx);
  if (!inp) return;
  const oldName = inp.dataset.old, newName = inp.value.trim();
  if (!newName) { toast('Nom de salle requis', 'err'); return; }
  const rooms = [...getRooms()];
  rooms[idx] = newName;
  S = await api('site', 'PUT', { rooms_count: rooms.length, rooms, room_renames: { [oldName]: newName } });
  await loadAll();
  toast(`Salle modifiée : ${newName}`);
  renderAdmin();
}
async function addRoomInline() {
  const rooms = [...getRooms()];
  rooms.push('Salle ' + (rooms.length + 1));
  S = await api('site', 'PUT', { rooms_count: rooms.length, rooms });
  toast('Nouvelle salle ajoutée !');
  renderAdmin();
}
async function deleteRoomAt(idx) {
  const rooms = getRooms().filter((_, i) => i !== idx);
  if (!rooms.length) return;
  S = await api('site', 'PUT', { rooms_count: rooms.length, rooms });
  toast('Salle supprimée');
  renderAdmin();
}
async function updateColorEntry(mapKey, key, hex) {
  const mp = { ...(S[mapKey] || {}), [key]: hex };
  S = await api('site', 'PUT', { [mapKey]: mp });
  toast(`Couleur mise à jour : ${key}`);
  renderAdmin();
}
async function addColorEntry(e, mapKey) {
  const o = fd(e);
  const mp = { ...(S[mapKey] || {}), [o.name.trim()]: o.color };
  S = await api('site', 'PUT', { [mapKey]: mp });
  toast(`Couleur ajoutée : ${o.name}`);
  renderAdmin();
}
async function deleteColorEntry(mapKey, key) {
  const mp = { ...(S[mapKey] || {}) };
  delete mp[key];
  S = await api('site', 'PUT', { [mapKey]: mp });
  toast('Couleur supprimée');
  renderAdmin();
}
async function addBranchSubject(e, branch) {
  const o = fd(e);
  const sub = (o.subject || '').trim();
  if (!branch || !sub) return;
  const cur = { ...getBranchSubjectsMap() };
  const list = [...(cur[branch] || [])];
  if (!list.includes(sub)) list.push(sub);
  cur[branch] = list;
  S = await api('site', 'PUT', { branch_subjects: cur });
  toast(`Matière "${sub}" ajoutée à ${branch}`);
  renderAdmin();
}
async function removeBranchSubject(branch, sub) {
  const cur = { ...getBranchSubjectsMap() };
  const list = (cur[branch] || []).filter(x => x !== sub);
  if (!list.length) { toast('Gardez au moins 1 matière par branche', 'err'); return; }
  cur[branch] = list;
  S = await api('site', 'PUT', { branch_subjects: cur });
  toast(`Matière retirée de ${branch}`);
  renderAdmin();
}
async function addNewBranch(e) {
  const o = fd(e);
  const b = (o.branch || '').trim();
  if (!b) return;
  const cur = { ...getBranchSubjectsMap() };
  if (!cur[b]) cur[b] = ['Mathématiques', 'Français', 'Anglais'];
  adminBranchSel = b;
  S = await api('site', 'PUT', { branch_subjects: cur });
  toast(`Branche "${b}" ajoutée`);
  renderAdmin();
}
async function saveReferralCfg(e) {
  const o = fd(e);
  S = await api('site', 'PUT', {
    referral_bonus_dt: Number(o.referral_bonus_dt || 0),
    referral_filleul_pct: Number(o.referral_filleul_pct || 0),
  });
  toast('Règles de parrainage enregistrées !');
  renderAdmin();
}
async function saveMessagingConfig(e) {
  const o = fd(e);
  await mut(() => api('admin/messaging', 'PUT', o), 'Configuration Gmail / SMS TextBee enregistrée !');
}
async function toggleOtpVerify(kind = 'phone') {
  if (kind === 'phone') {
    const next = !(S?.require_phone_verify !== false);
    S = await api('site', 'PUT', { require_phone_verify: next });
    if (A) A.site = S;
    toast(next ? '✅ Vérification SMS du numéro activée !' : '⏸️ Vérification SMS désactivée.');
  } else {
    const next = !S?.require_email_verify;
    S = await api('site', 'PUT', { require_email_verify: next });
    if (A) A.site = S;
    toast(next ? '✅ Vérification Email activée !' : '⏸️ Vérification Email désactivée.');
  }
  renderAdmin();
}
async function testMessagingCfg(kind) {
  const def = kind === 'email' ? (A.messaging_status?.smtp_user || 'chamssjb@gmail.com') : (S.phone || '+21621312947');
  const target = prompt(kind === 'email' ? 'Adresse Gmail de destination pour le test :' : 'Numéro de téléphone (+216...) pour tester le SMS TextBee :', def);
  if (!target) return;
  try {
    const r = await api('admin/messaging/test', 'POST', { kind, target });
    toast(r.message || 'Test réussi !');
  } catch (err) {
    toast(err.message || 'Erreur lors du test', 'err');
  }
}
async function downloadFullBackup() {
  const snap = await api('backup/export');
  const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `centre-excellence-backup-${today()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Sauvegarde complète téléchargée !');
}
async function restoreFullBackup(e) {
  const file = e.target.files[0]; if (!file) return;
  try {
    const snap = JSON.parse(await file.text());
    await api('backup/restore', 'POST', snap);
    localStorage.removeItem('ce_resolved_v1');
    await loadAll();
    toast('Sauvegarde restaurée avec succès !');
    renderAdmin();
  } catch { toast('Fichier de sauvegarde invalide', 'err'); }
  e.target.value = '';
}
async function remindInvoice(id) {
  let res;
  await mut(async () => { res = await api('act/remind_invoice', 'POST', { id }); }, 'Rappel envoyé (Notif + Chat)');
  if (res && res.alert) parentAlertsModal([res.alert]);
}
async function saveSite(e) { const o = fd(e); if (uploadedImg) { o.hero_image = uploadedImg; uploadedImg = ''; } S = await api('site', 'PUT', o); document.title = S.name; toast('Paramètres enregistrés'); renderNav('admin'); }

function printInv(id) {
  const i = A.invoices.find(x => x.id === id); if (!i) return;
  const w = window.open('');
  if (!w) { toast('Autorisez les fenêtres popup pour imprimer', 'err'); return; }
  w.document.write(`<!DOCTYPE html><html><head><title>Facture ${i.no}</title><style>body{font-family:Segoe UI,sans-serif;max-width:720px;margin:40px auto;color:#0f172a}header{display:flex;justify-content:space-between;border-bottom:2px solid #0b162c;padding-bottom:16px;margin-bottom:24px}h1{margin:0;color:#0b162c}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left}th{background:#f1f5f9}.st{display:inline-block;padding:6px 14px;border-radius:99px;font-weight:700;background:${i.paid ? '#d1fae5;color:#065f46' : '#fee2e2;color:#991b1b'}}</style></head>
  <body><header><div style="display:flex;align-items:center;gap:14px"><img src="/img/logo.jpg" style="width:54px;height:54px;border-radius:12px;object-fit:cover"><div><h1>${esc(S.name)}</h1><div>${esc(S.address)}<br>${esc(S.phone)} · ${esc(S.email)}</div></div></div><div style="text-align:right"><h2>Facture ${i.no}</h2><div>Date : ${i.date}</div></div></header>
  <p>Facturé à : <strong>${esc(i.client)}</strong></p>
  <table><tr><th>Désignation</th><th style="text-align:right">Montant</th></tr><tr><td>${esc(i.label)}</td><td style="text-align:right">${fmt(i.amount)}</td></tr><tr><th>Total</th><th style="text-align:right">${fmt(i.amount)}</th></tr></table>
  <p>Statut : <span class="st">${i.paid ? 'PAYÉE' : 'À PAYER'}</span></p></body></html>`);
  w.document.close(); w.print();
}

/* ==================== SHEETS (CSV/EXCEL), FINANCE CHART, CHAT & QUICK SEARCH ==================== */
function financeChartHtml(inc, exp, imp) {
  const max = Math.max(inc, exp, imp, 1);
  const row = (lbl, val, color) => `<div class="chart-row">
    <strong style="color:var(--muted)">${lbl}</strong>
    <div class="chart-track"><div class="chart-fill" style="width:${Math.round((val / max) * 100)}%;background:${color}"></div></div>
    <strong style="text-align:right">${fmt(val)}</strong>
  </div>`;
  return `<div class="chart-bars">${row('Recettes', inc, '#059669')}${row('Dépenses', exp, '#d97706')}${row('Impayés', imp, '#dc2626')}</div>`;
}

function financeDonutHtml(inc, exp, imp) {
  const total = Math.max(inc + exp + imp, 1);
  const r = 58, C = 2 * Math.PI * r;
  const seg = (val, off, color) => {
    const len = (val / total) * C;
    return `<circle cx="76" cy="76" r="${r}" fill="none" stroke="${color}" stroke-width="20" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 76 76)"/>`;
  };
  const l1 = (inc / total) * C, l2 = (exp / total) * C;
  return `<div class="donut-wrap">
    <svg width="152" height="152" viewBox="0 0 152 152">
      <circle cx="76" cy="76" r="${r}" fill="none" stroke="var(--line)" stroke-width="20"/>
      ${seg(inc, 0, '#059669')}${seg(exp, l1, '#d97706')}${seg(imp, l1 + l2, '#dc2626')}
      <text x="76" y="72" text-anchor="middle" font-size="11" fill="var(--muted)" font-weight="700">SOLDE</text>
      <text x="76" y="90" text-anchor="middle" font-size="13" fill="var(--ink)" font-weight="800">${Math.round(inc - exp)} DT</text>
    </svg>
    <div class="donut-legend">
      <div class="donut-leg-item"><span class="donut-dot" style="background:#059669"></span><span>Recettes : <b>${fmt(inc)}</b></span></div>
      <div class="donut-leg-item"><span class="donut-dot" style="background:#d97706"></span><span>Dépenses : <b>${fmt(exp)}</b></span></div>
      <div class="donut-leg-item"><span class="donut-dot" style="background:#dc2626"></span><span>Impayés : <b>${fmt(imp)}</b></span></div>
    </div>
  </div>`;
}

function financeMonthlyBarsHtml() {
  const byM = {};
  (A.payments || []).forEach(p => { const m = (p.date || '').slice(0, 7); if (m) { byM[m] = byM[m] || { inc: 0, exp: 0 }; byM[m].inc += +p.amount || 0; } });
  (A.expenses || []).forEach(e => { const m = (e.date || '').slice(0, 7); if (m) { byM[m] = byM[m] || { inc: 0, exp: 0 }; byM[m].exp += +e.amount || 0; } });
  const months = Object.keys(byM).sort().slice(-6);
  if (!months.length) return '<p style="color:var(--muted)">Aucune donnée mensuelle.</p>';
  const max = Math.max(...months.flatMap(m => [byM[m].inc, byM[m].exp]), 1);
  return `<div class="vbar-chart">
    ${months.map(m => `
      <div class="vbar-group">
        <div class="vbar-pair">
          <div class="vbar" style="height:${Math.round((byM[m].inc / max) * 125)}px;background:#059669" title="Recettes ${fmt(byM[m].inc)}"></div>
          <div class="vbar" style="height:${Math.round((byM[m].exp / max) * 125)}px;background:#d97706" title="Dépenses ${fmt(byM[m].exp)}"></div>
        </div>
        <span class="vbar-lbl">${m}</span>
      </div>`).join('')}
  </div>
  <div style="display:flex;gap:14px;font-size:12px;margin-top:8px;justify-content:center;color:var(--muted)">
    <span><b style="color:#059669">■</b> Recettes</span><span><b style="color:#d97706">■</b> Dépenses</span>
  </div>`;
}

function printFinanceReport() {
  const inc = sum(A.payments), exp = sum(A.expenses), imp = sum(A.invoices.filter(i => !i.paid));
  const w = window.open('');
  if (!w) { toast('Autorisez les fenêtres popup pour imprimer', 'err'); return; }
  w.document.write(`<!DOCTYPE html><html><head><title>Bilan Financier</title><style>body{font-family:Segoe UI,sans-serif;max-width:780px;margin:30px auto;color:#0f172a}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px}th{background:#f1f5f9}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:16px 0}.box{border:1px solid #cbd5e1;padding:12px;border-radius:8px}</style></head>
  <body><div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0b162c;padding-bottom:12px"><img src="/img/logo.jpg" style="width:48px;height:48px;border-radius:10px"><div><h1 style="margin:0">${esc(S.name)} — Bilan Financier</h1><small>${today()} · ${esc(S.address)}</small></div></div>
  <div class="grid"><div class="box">Recettes<br><b>${fmt(inc)}</b></div><div class="box">Dépenses<br><b>${fmt(exp)}</b></div><div class="box">Solde Net<br><b>${fmt(inc - exp)}</b></div><div class="box">Impayés<br><b>${fmt(imp)}</b></div></div>
  <h3>Factures (${A.invoices.length})</h3><table><tr><th>N°</th><th>Date</th><th>Client</th><th>Désignation</th><th>Montant</th><th>Statut</th></tr>${A.invoices.map(i => `<tr><td>${i.no}</td><td>${i.date}</td><td>${esc(i.client)}</td><td>${esc(i.label)}</td><td>${fmt(i.amount)}</td><td>${i.paid ? 'Payée' : 'Impayée'}</td></tr>`).join('')}</table>
  <h3>Dépenses (${A.expenses.length})</h3><table><tr><th>Date</th><th>Libellé</th><th>Montant</th></tr>${A.expenses.map(e => `<tr><td>${e.date || '—'}</td><td>${esc(e.label)}</td><td>${fmt(e.amount)}</td></tr>`).join('')}</table></body></html>`);
  w.document.close(); w.print();
}

async function selectAdminChat(threadId) {
  adminChatThread = threadId;
  await markChatThreadRead(threadId);
}
async function markChatThreadRead(threadId) {
  const msgIds = (A.chats || []).filter(c => c.thread === threadId && c.sender_role === 'client').map(c => c.id);
  rememberReadChat(threadId, msgIds);
  const hasUnread = A.chats.some(c => c.thread === threadId && c.sender_role === 'client' && !c.read_admin);
  A.chats.forEach(c => { if (c.thread === threadId) c.read_admin = true; });
  if (hasUnread) {
    await fetch('/api/chat/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ thread: threadId }) }).catch(() => {});
  }
  renderAdmin();
}
function openNewAdminChat() {
  const contacts = A.chat_contacts || [];
  openFloatWindow('Nouvelle conversation', `
    <form class="form-grid" style="grid-template-columns:1fr" onsubmit="submitNewAdminChat(event)">
      <div class="field"><label>Destinataire (${U?.is_owner ? 'Admin / Professeur / Parent' : 'Parent / Professeur'})</label>
        <select name="thread" required>
          ${contacts.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(c.role === 'admin' ? 'Admin' : c.role === 'prof' ? 'Prof' : 'Parent/Client')} · ${esc(c.email)})</option>`).join('') || '<option value="">Aucun contact</option>'}
        </select>
      </div>
      <div class="field"><label>Message *</label><textarea name="text" required placeholder="Écrivez votre message..."></textarea></div>
      <button class="btn brand lg">${IC.send} Envoyer & Ouvrir le chat</button>
    </form>`, 'sm');
}
async function submitNewAdminChat(e) {
  const o = fd(e);
  if (!o.thread) return;
  adminChatThread = o.thread;
  closeModal();
  await mut(() => api('chat', 'POST', { thread: o.thread, text: o.text }), 'Conversation démarrée !');
}

let _adminChatBusy = false;
async function sendAdminChat(e, threadId) {
  e.preventDefault();
  if (_adminChatBusy) return;
  const o = Object.fromEntries(new FormData(e.target));
  const att = PENDING_ATT.adminChat;
  if (!o.text && !att) { toast('Écrivez un message ou joignez une image', 'err'); return; }
  _adminChatBusy = true;
  const btn = e.target.querySelector('button');
  if (btn) btn.disabled = true;
  try {
    const msgIds = (A.chats || []).filter(c => c.thread === threadId && c.sender_role === 'client').map(c => c.id);
    rememberReadChat(threadId, msgIds);
    clearAttachment('adminChat', 'adm-chat-att-prev');
    await mut(async () => {
      const res = await api('chat', 'POST', { thread: threadId, text: o.text || '', attachment: att || undefined });
      if (res && res._offline_queued) {
        const fake = {
          id: res._qid, thread: threadId, sender_name: U?.name || "Centre l'Excellence",
          sender_role: 'admin', text: o.text || '', attachment: att || undefined,
          at: nowTunisDate().toISOString().slice(0, 19).replace('T', ' '), ts: Date.now() / 1000, read_admin: true, read_client: false, _pending: true,
        };
        if (Array.isArray(A.chats)) A.chats.push(fake);
        return;
      }
      if (res && res.message) rememberSentChat(res.message);
    }, window.OfflineSync && !OfflineSync.isOnline ? 'Message mis en attente (hors ligne)' : 'Réponse envoyée');
  } finally {
    _adminChatBusy = false;
    if (btn) btn.disabled = false;
  }
}

// ==================== FIRST-LOGIN INTERACTIVE TUTORIAL ====================
function getTutorialSteps() {
  const role = U ? U.role : 'guest';
  if (role === 'admin') {
    return [
      { title: "Bienvenue dans l'Espace Admin", desc: "Pilotez tout Centre l'Excellence depuis un seul tableau de bord moderne.", tips: ["Suivez les connectés en direct, recettes, impayés et absences.", "Utilisez le bouton ☰ Menu Admin sur mobile pour naviguer en 1 clic."] },
      { title: "Inscriptions, Messages & Chat direct", desc: "Répondez aux parents en temps réel et validez les demandes.", tips: ["Acceptez ou refusez les inscriptions : l'élève est ajouté automatiquement.", "Le Chat en direct marque les conversations lues automatiquement et supporte images/PDF."] },
      { title: "Emploi du temps (Semaine & Mois) & Salles", desc: "Organisez vos cours par semaine ou par mois avec vos couleurs.", tips: ["Basculez entre Semaine, Mois et Liste dans Séances → Emploi du temps.", "Les profs voient uniquement les salles Libres/Occupées pour demander des séances."] },
      { title: "Financement & Sheets Excel/CSV", desc: "Facturation mensuelle, dépenses, graphiques et import/export CSV.", tips: ["Générez toutes les factures du mois en 1 clic.", "Exportez ou importez vos élèves, finances et emplois du temps en CSV."] },
      { title: "Sécurité, Couleurs & Sauvegarde", desc: "Personnalisez votre centre et protégez les accès.", tips: ["Bloquez ou débloquez un utilisateur dans Utilisateurs & Blocage.", "Modifiez les salles, les couleurs Matières/Niveaux et sauvegardez la base dans Paramètres."] },
    ];
  }
  if (role === 'prof') {
    return [
      { title: "Bienvenue dans votre Espace Professeur", desc: "Consultez vos heures, vos élèves et vos prochaines séances.", tips: ["Retrouvez votre récapitulatif mensuel d'heures et de séances."] },
      { title: "Appel & Absences (Règle des 15 min)", desc: "Faites l'appel en 1 clic dès le début de votre séance.", tips: ["Valider l'appel enregistre automatiquement votre présence.", "Les parents reçoivent immédiatement une alerte en cas d'absence ou de retard."] },
      { title: "Disponibilité des Salles & Demandes", desc: "Proposez de nouvelles séances sur les créneaux libres.", tips: ["La grille affiche les salles Libres (vert) et Occupées sans exposer les autres cours.", "Cliquez sur une case Libre pour pré-remplir et envoyer votre demande à l'Admin."] },
      { title: "Notifications & Chat direct", desc: "Restez connecté avec l'administration en temps réel.", tips: ["Cliquez sur la cloche en haut pour voir vos alertes et validations de séances."] },
    ];
  }
  return [
    { title: "Bienvenue sur Centre l'Excellence !", desc: "Votre espace Parent & Élève pour tout suivre en temps réel.", tips: ["Consultez l'état des paiements, crédits et échéances dans Mon Compte.", "Suivez les absences, emplois du temps et factures de vos enfants en direct."] },
    { title: "Emploi du temps (Semaine & Mois) & Examens", desc: "Ne ratez plus aucun cours ni devoir.", tips: ["Affichez l'emploi du temps par Semaine, par Mois ou en Liste dans Espace Parent & Jeux.", "Suivez les notes et dates d'examens de vos enfants."] },
    { title: "Jeux Éducatifs (3 Niveaux) & Cadeaux", desc: "Apprenez en vous amusant et gagnez des récompenses !", tips: ["3 niveaux de 30 questions chacun : terminez un niveau pour débloquer un cadeau.", "Réclamez vos bons cadeaux directement dans l'onglet Cadeaux."] },
    { title: "Chat en direct & Bibliothèque", desc: "Échangez avec le centre et commandez vos manuels.", tips: ["Utilisez le bouton Chat en bas pour envoyer un message ou un justificatif (photo/PDF).", "Commandez des livres et packs de révision dans la Bibliothèque."] },
  ];
}

function maybeStartTutorial() {
  if (!U) return;
  const key = 'ce_tuto_v1_' + U.id;
  if (localStorage.getItem(key)) return;
  startTutorial(false);
}

function startTutorial(force = false) {
  tutoStep = 0;
  renderTutorialModal();
}

function renderTutorialModal() {
  const steps = getTutorialSteps();
  const s = steps[tutoStep] || steps[0];
  const pct = Math.round(((tutoStep + 1) / steps.length) * 100);
  openFloatWindow(`Tutoriel — Étape ${tutoStep + 1} / ${steps.length}`, `
    <div class="tuto-card">
      <div class="tuto-prog"><div style="width:${pct}%"></div></div>
      <div class="tuto-dots">${steps.map((_, i) => `<span class="${i === tutoStep ? 'on' : i < tutoStep ? 'done' : ''}"></span>`).join('')}</div>
      <h3 class="serif" style="font-size:21px;color:var(--navy);margin:12px 0 8px">${esc(s.title)}</h3>
      <p style="color:var(--muted);font-size:14px;margin:0 0 14px">${esc(s.desc)}</p>
      <ul class="tuto-list">${s.tips.map(t => `<li>${IC.check} <span>${esc(t)}</span></li>`).join('')}</ul>
      <div class="tuto-foot">
        <button class="btn sm ghost" onclick="finishTutorial()">Passer</button>
        <div style="display:flex;gap:8px">
          ${tutoStep > 0 ? `<button class="btn sm soft" onclick="prevTutoStep()">‹ Précédent</button>` : ''}
          ${tutoStep < steps.length - 1
            ? `<button class="btn sm brand" onclick="nextTutoStep()">Suivant ›</button>`
            : `<button class="btn sm ok" onclick="finishTutorial()">${IC.check} Commencer</button>`}
        </div>
      </div>
    </div>`, 'sm');
}
function nextTutoStep() { tutoStep++; renderTutorialModal(); }
function prevTutoStep() { if (tutoStep > 0) tutoStep--; renderTutorialModal(); }
function finishTutorial() {
  if (U) localStorage.setItem('ce_tuto_v1_' + U.id, '1');
  closeModal();
  toast('Tutoriel terminé ! Vous pouvez le revoir à tout moment via le bouton Guide.');
}

function downloadCsv(filename, headers, rows) {
  const escCsv = v => {
    let s = String(v ?? '');
    if (s && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const lines = [headers.map(escCsv).join(';'), ...rows.map(r => r.map(escCsv).join(';'))];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Sheet téléchargé : ' + filename);
}

function exportSheet(kind) {
  const dt = today();
  if (kind === 'students') {
    downloadCsv(`eleves-excellence-${dt}.csv`,
      ['Nom', 'Niveau', 'Téléphone', 'Email Parent', 'Mensualité (DT)', 'Absences', 'Retards', 'Impayés (DT)'],
      A.students.map(s => [
        s.nom, s.niveau || '', s.tel || '', s.parent_email || '', s.fee || 0,
        A.sessions.reduce((n, x) => n + (x.att && s.id in x.att && normAtt(x.att[s.id]) === 'absent' ? 1 : 0), 0),
        A.sessions.reduce((n, x) => n + (x.att && s.id in x.att && normAtt(x.att[s.id]) === 'retard' ? 1 : 0), 0),
        sum(A.invoices.filter(i => !i.paid && (i.student_id === s.id || i.client === s.nom)))
      ]));
  } else if (kind === 'invoices') {
    downloadCsv(`finance-factures-${dt}.csv`,
      ['N°', 'Date', 'Échéance', 'Client', 'Désignation', 'Montant (DT)', 'Statut'],
      A.invoices.map(i => [i.no, i.date, i.deadline || '', i.client, i.label, i.amount, i.paid ? 'Payée' : 'Impayée']));
  } else if (kind === 'cashflow') {
    const rows = [
      ...A.payments.map(p => [p.date, 'Recette', p.label, p.amount]),
      ...A.expenses.map(e => [e.date || '', 'Dépense', e.label, -Math.abs(+e.amount || 0)]),
    ];
    downloadCsv(`bilan-financier-${dt}.csv`, ['Date', 'Type', 'Libellé', 'Montant (DT)'], rows);
  } else if (kind === 'timetable') {
    downloadCsv(`emploi-du-temps-${dt}.csv`,
      ['Jour', 'Horaire', 'Matière', 'Professeur', 'Niveau', 'Salle'],
      A.timetable.map(t => [t.day, t.time, t.subject, t.teacher, t.level, t.room]));
  } else if (kind === 'sessions') {
    downloadCsv(`seances-${dt}.csv`,
      ['Date', 'Début', 'Fin', 'Durée (h)', 'Salle', 'Professeur', 'Matière', 'Statut Prof', 'Retard Prof (min)'],
      A.sessions.map(s => [s.date, s.start_time || '', s.end_time || '', s.hours, s.room || '', nameOf(A.teachers, s.teacher), s.subject, s.t_status || '', s.t_late || 0]));
  } else if (kind === 'teachers') {
    downloadCsv(`professeurs-${dt}.csv`,
      ['Nom', 'Matière', 'Téléphone', 'Tarif/h (DT)', 'Email'],
      A.teachers.map(t => [t.nom, t.matiere || '', t.tel || '', t.rate || 0, t.email || '']));
  }
}

function downloadTemplate(kind) {
  if (kind === 'students') {
    downloadCsv('modele-eleves.csv', ['nom', 'niveau', 'tel', 'mensualite'],
      [['Amine Tounsi', 'Bac Maths', '+216 98 000 111', '140'], ['Salma Kefi', '3ème Sciences', '+216 55 000 222', '120']]);
  } else if (kind === 'timetable') {
    downloadCsv('modele-emploi.csv', ['jour', 'heure', 'matiere', 'prof', 'niveau', 'salle'],
      [['Lundi', '17h00 – 18h30', 'Mathématiques', 'Prof. Karim Belhaj', 'Bac Maths', 'Salle 1'], ['Mardi', '16h00 – 17h30', 'Physique', 'Prof. Amira Jaziri', '3ème Sciences', 'Labo Physique']]);
  } else if (kind === 'sessions') {
    downloadCsv('modele-seances.csv', ['date', 'heure', 'prof', 'matiere', 'duree', 'salle'],
      [[today(), '17:00', 'Prof. Karim Belhaj', 'Maths Bac — Révision', '1.5', 'Salle 1'], [today(), '18:30', 'Prof. Amira Jaziri', 'Chimie — Exercices', '2', 'Labo Physique']]);
  } else {
    downloadCsv('modele-factures.csv', ['client', 'designation', 'montant', 'statut', 'deadline'],
      [['Youssef Ben Ali', 'Mensualité Janvier', '140', 'impayée', today()], ['Nour Trabelsi', 'Pack Révision', '35', 'payée', today()]]);
  }
}

function parseCsvText(txt) {
  const lines = txt.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];
  const sep = lines[0].includes(';') ? ';' : ',';
  const splitLine = l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
  const headers = splitLine(lines[0]).map(h => h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  return lines.slice(1).map(l => {
    const cols = splitLine(l);
    const obj = {};
    headers.forEach((h, i) => obj[h] = cols[i] ?? '');
    return obj;
  });
}

async function importCsvFile(e, kind) {
  const file = e.target.files[0]; if (!file) return;
  const txt = await file.text();
  const rows = parseCsvText(txt);
  if (!rows.length) { toast('Fichier CSV vide ou format invalide', 'err'); return; }
  let res;
  await mut(async () => { res = await api('import/' + kind, 'POST', { rows }); });
  toast(`${res.imported || 0} ligne(s) importée(s) avec succès !`);
  e.target.value = '';
}

function openAdminSearch() {
  openFloatWindow('Recherche rapide (Ctrl+K)', `
    <input id="adm-q" placeholder="Chercher un élève, professeur, facture..." style="width:100%;margin-bottom:14px" oninput="runAdminSearch(this.value)" autofocus>
    <div id="adm-q-res" style="display:flex;flex-direction:column;gap:8px;max-height:320px;overflow-y:auto"></div>`, 'sm');
  setTimeout(() => { $('#adm-q')?.focus(); runAdminSearch(''); }, 50);
}
function runAdminSearch(q) {
  const box = $('#adm-q-res'); if (!box) return;
  const s = (q || '').toLowerCase();
  const hits = [
    ...(A.students || []).filter(x => !s || x.nom.toLowerCase().includes(s)).slice(0, 5).map(x => `<button class="quiz-opt" onclick="closeModal();openStudent(${jse(x.id)})"><span class="chip">Élève</span><span>${esc(x.nom)} (${esc(x.niveau || '')})</span></button>`),
    ...(A.teachers || []).filter(x => !s || x.nom.toLowerCase().includes(s)).slice(0, 4).map(x => `<button class="quiz-opt" onclick="closeModal();tsel=${jse(x.id)};location.hash='#/admin/tsp'"><span class="chip gold">Prof</span><span>${esc(x.nom)}</span></button>`),
    ...(A.invoices || []).filter(x => !s || (x.no + ' ' + x.client + ' ' + x.label).toLowerCase().includes(s)).slice(0, 4).map(x => `<button class="quiz-opt" onclick="closeModal();printInv(${jse(x.id)})"><span class="chip ${x.paid ? 'ok' : 'bad'}">${x.no}</span><span>${esc(x.client)} · ${fmt(x.amount)}</span></button>`),
  ];
  box.innerHTML = hits.join('') || '<p style="color:var(--muted);text-align:center">Aucun résultat</p>';
}

boot();

// ==================== PROFILE AVATARS & PER-LEVEL TEACHER RATES ====================
function isSafeAvatar(src) {
  return typeof src === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,/.test(src);
}
function lookupUserAvatar(uid, name = '') {
  if (U && uid && (U.id === uid || (uid === '__owner__' && U.is_owner)) && isSafeAvatar(U.avatar)) return U.avatar;
  const lists = [A.users || [], A.chat_contacts || []];
  for (const arr of lists) {
    if (uid === '__owner__') {
      const own = arr.find(x => x.is_owner && isSafeAvatar(x.avatar));
      if (own) return own.avatar;
    }
    if (uid) {
      const hit = arr.find(x => x.id === uid && isSafeAvatar(x.avatar));
      if (hit) return hit.avatar;
    }
    if (name) {
      const low = String(name).trim().toLowerCase();
      const hit = arr.find(x => String(x.name || '').trim().toLowerCase() === low && isSafeAvatar(x.avatar));
      if (hit) return hit.avatar;
    }
  }
  return '';
}
function avatarHtml(avatar, name = '', size = 34, extraCls = '') {
  const px = Math.max(18, Number(size) || 34);
  const fs = Math.max(10, Math.round(px * 0.38));
  const inner = isSafeAvatar(avatar)
    ? `<img src="${esc(avatar)}" alt="${esc(name || '')}">`
    : esc(initialsOf(name || 'CE'));
  return `<span class="user-av ${extraCls}" style="width:${px}px;height:${px}px;font-size:${fs}px">${inner}</span>`;
}
function callAvatarInner(peerId, name) {
  const av = lookupUserAvatar(peerId, name);
  return isSafeAvatar(av) ? `<img src="${esc(av)}" alt="">` : esc(initialsOf(name));
}
function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    const rd = new FileReader();
    rd.onerror = () => reject(new Error('Lecture image impossible'));
    rd.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format image invalide'));
      img.onload = () => {
        const size = 192;
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - side) / 2);
        const sy = Math.max(0, (img.height - side) / 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(c.toDataURL('image/jpeg', 0.80));
      };
      img.src = String(rd.result || '');
    };
    rd.readAsDataURL(file);
  });
}
function profilePhotoCardHtml() {
  if (!U) return '';
  return `<div class="card">
    <h3 style="margin-bottom:8px">Photo de profil</h3>
    <div class="profile-photo-row">
      ${avatarHtml(U.avatar, U.name, 74)}
      <div style="flex:1;min-width:170px">
        <div style="font-size:13px;color:var(--muted);margin-bottom:10px">Visible sur votre compte, la navigation, le chat et les appels vocaux.</div>
        <div class="profile-photo-actions">
          <label class="btn sm brand" style="cursor:pointer">
            📷 ${U.avatar ? 'Changer la photo' : 'Ajouter une photo'}
            <input type="file" accept="image/*" style="display:none" onchange="uploadMyAvatar(event)">
          </label>
          ${U.avatar ? `<button type="button" class="btn sm bad" onclick="removeMyAvatar()">Supprimer</button>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}
async function uploadMyAvatar(ev) {
  const file = ev.target?.files?.[0];
  if (!file) return;
  try {
    toast('Compression de la photo…');
    const dataUrl = await compressAvatarFile(file);
    const res = await api('account/avatar', 'POST', { avatar: dataUrl });
    U.avatar = res.avatar || dataUrl;
    if (Array.isArray(A.users)) {
      const hit = A.users.find(x => x.id === U.id);
      if (hit) hit.avatar = U.avatar;
    }
    renderNav();
    const pg = currentPage().pg;
    if (pg === 'admin') renderAdmin();
    else if (pg === 'prof') renderProfPageBody();
    else if (pg === 'account') accountPage();
    toast('Photo de profil enregistrée !');
  } catch (e) {
    toast(e?.message || "Impossible d'enregistrer la photo", 'err');
  } finally {
    if (ev.target) ev.target.value = '';
  }
}
async function removeMyAvatar() {
  try {
    await api('account/avatar', 'POST', { avatar: '' });
    U.avatar = '';
    if (Array.isArray(A.users)) {
      const hit = A.users.find(x => x.id === U.id);
      if (hit) hit.avatar = '';
    }
    renderNav();
    const pg = currentPage().pg;
    if (pg === 'admin') renderAdmin();
    else if (pg === 'prof') renderProfPageBody();
    else if (pg === 'account') accountPage();
    toast('Photo de profil supprimée');
  } catch (e) {
    toast(e?.message || 'Erreur lors de la suppression', 'err');
  }
}

const TEACHER_RATE_LEVELS = ['Primaire', 'Collège', '1ère Secondaire', '2ème Secondaire', '3ème Secondaire', 'Baccalauréat', 'Langues'];
function teacherRateChipsHtml(t) {
  const lr = (t && t.level_rates && typeof t.level_rates === 'object') ? t.level_rates : {};
  const entries = Object.entries(lr).filter(([, v]) => +v > 0);
  const std = `<span class="rate-chip std">Std: ${fmt(t?.rate || 0)}/h</span>`;
  return `<div class="rate-chips">${std}${entries.map(([k, v]) => `<span class="rate-chip">${esc(k)}: ${fmt(v)}/h</span>`).join('')}</div>`;
}
function collectLevelRatesFromForm(form) {
  const out = {};
  TEACHER_RATE_LEVELS.forEach(lv => {
    const el = form.querySelector(`[name="lr_${lv}"]`);
    const val = el ? parseFloat(el.value) : NaN;
    if (!Number.isNaN(val) && val > 0) out[lv] = val;
  });
  form.querySelectorAll('.lr-extra-row').forEach(row => {
    const kEl = row.querySelector('select, input[data-k]');
    const vEl = row.querySelector('input[data-v]');
    const k = kEl ? String(kEl.value || '').trim() : '';
    const v = vEl ? parseFloat(vEl.value) : NaN;
    if (k && !Number.isNaN(v) && v > 0) out[k] = v;
  });
  return out;
}
async function addTeacher(e) {
  e.preventDefault();
  const f = e.target;
  const fdObj = Object.fromEntries(new FormData(f).entries());
  const payload = {
    nom: fdObj.nom, matiere: fdObj.matiere, tel: fdObj.tel, rate: +fdObj.rate || 0,
    email: fdObj.email || '', password: fdObj.password || '',
    level_rates: collectLevelRatesFromForm(f),
  };
  await mut(() => api('c/teachers', 'POST', payload), 'Professeur ajouté avec tarifs par niveau');
}
function addTeacherRateRow(level = '', val = '') {
  const box = document.getElementById('tea-lr-extras');
  if (!box) return;
  const row = document.createElement('div');
  row.className = 'lr-extra-row';
  row.innerHTML = `<select data-k="1">${levelSelectOptionsHtml(level)}</select>
    <input type="number" step="0.001" min="0" data-v="1" value="${esc(val)}" placeholder="DT/h">
    <button type="button" class="btn sm bad" onclick="this.parentElement.remove()">${IC.x}</button>`;
  box.appendChild(row);
}
function openEditTeacherModal(tid) {
  const t = (A.teachers || []).find(x => x.id === tid);
  if (!t) return;
  const lr = (t.level_rates && typeof t.level_rates === 'object') ? t.level_rates : {};
  const extraEntries = Object.entries(lr).filter(([k, v]) => !TEACHER_RATE_LEVELS.includes(k) && +v > 0);
  openFloatWindow(`Tarifs & Profil — ${t.nom}`, `
    <form class="form-grid" onsubmit="submitEditTeacher(event,${jse(tid)})">
      <div class="field"><label>Nom complet *</label><input name="nom" value="${esc(t.nom || '')}" required></div>
      <div class="field"><label>Matière</label><input name="matiere" value="${esc(t.matiere || '')}"></div>
      <div class="field"><label>Téléphone</label><input name="tel" value="${esc(t.tel || '')}"></div>
      <div class="field"><label>Tarif standard/h (DT) *</label><input type="number" step="0.001" min="0" name="rate" value="${esc(t.rate ?? 0)}" required></div>
      <div class="field full">
        <div class="lr-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:13px">💰 Tarifs par niveau (DT/h)</strong>
            <button type="button" class="btn sm soft" onclick="addTeacherRateRow()">+ Branche précise</button>
          </div>
          <div class="lr-grid">
            ${TEACHER_RATE_LEVELS.map(lv => `<div class="field"><label>${esc(lv)}</label><input type="number" step="0.001" min="0" name="lr_${esc(lv)}" value="${lr[lv] ? esc(lr[lv]) : ''}" placeholder="Standard"></div>`).join('')}
          </div>
          <div id="tea-lr-extras">
            ${extraEntries.map(([k, v]) => `<div class="lr-extra-row"><select data-k="1">${levelSelectOptionsHtml(k)}</select><input type="number" step="0.001" min="0" data-v="1" value="${esc(v)}" placeholder="DT/h"><button type="button" class="btn sm bad" onclick="this.parentElement.remove()">${IC.x}</button></div>`).join('')}
          </div>
        </div>
      </div>
      <div class="field full" style="display:flex;justify-content:flex-end;gap:8px;flex-direction:row">
        <button type="button" class="btn ghost" onclick="closeModal()">Annuler</button>
        <button class="btn brand">Enregistrer les tarifs</button>
      </div>
    </form>`, 'md');
}
async function submitEditTeacher(e, tid) {
  e.preventDefault();
  const f = e.target;
  const payload = {
    nom: f.nom.value, matiere: f.matiere.value, tel: f.tel.value, rate: +f.rate.value || 0,
    level_rates: collectLevelRatesFromForm(f),
  };
  closeModal();
  await mut(() => api('c/teachers/' + tid, 'PUT', payload), 'Tarifs professeur mis à jour !');
}

// ==================== VOICE CALL (WebRTC with STUN + multi-port TURN + Trickle ICE) ====================
const RTC_CFG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'turn:global.relay.metered.ca:80', username: 'e8dd65b92f6dde43c1220266', credential: 'uWdWNmkhvyqTWLDy' },
    { urls: 'turn:global.relay.metered.ca:80?transport=tcp', username: 'e8dd65b92f6dde43c1220266', credential: 'uWdWNmkhvyqTWLDy' },
    { urls: 'turn:global.relay.metered.ca:443', username: 'e8dd65b92f6dde43c1220266', credential: 'uWdWNmkhvyqTWLDy' },
    { urls: 'turn:global.relay.metered.ca:443?transport=tcp', username: 'e8dd65b92f6dde43c1220266', credential: 'uWdWNmkhvyqTWLDy' },
    { urls: 'turns:global.relay.metered.ca:443?transport=tcp', username: 'e8dd65b92f6dde43c1220266', credential: 'uWdWNmkhvyqTWLDy' },
    { urls: 'turn:standard.relay.metered.ca:443?transport=tcp', username: 'e8dd65b92f6dde43c1220266', credential: 'uWdWNmkhvyqTWLDy' },
  ],
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require',
  iceCandidatePoolSize: 6,
};
let _iceCfgFetched = false;
async function refreshIceConfig() {
  if (_iceCfgFetched || !U) return;
  try {
    const r = await fetch('/api/call/ice').then(x => x.ok ? x.json() : null);
    if (r && Array.isArray(r.iceServers) && r.iceServers.length) {
      RTC_CFG.iceServers = r.iceServers;
      _iceCfgFetched = true;
    }
  } catch {}
}
let CALL = null;
const CALL_DISMISSED = new Set();

function receiptHtml(seen) {
  return `<span class="rcpt ${seen ? 'seen' : ''}">${seen ? '✓✓ Vu' : '✓ Envoyé'}</span>`;
}
// ==================== RINGTONE ENGINE (Web Audio API) & FLOATING CALL WINDOW ====================
const RINGTONES = [
  { id: 'marimba', label: 'Marimba Moderne' },
  { id: 'classic', label: 'Classique Douce' },
  { id: 'crystal', label: 'Cristal Élégant' },
  { id: 'zen', label: 'Zen Piano' },
  { id: 'digital', label: 'Téléphone Classique' },
  { id: 'silent', label: 'Silencieux' },
];
let _ringCtx = null, _ringTimer = null, _vibTimer = null, _wakeLock = null, _activeIncomingId = null, _activeIncomingMeta = null;

function startCallVibration() {
  stopCallVibration();
  if (!('vibrate' in navigator)) return;
  try { navigator.vibrate([500, 250, 500, 250, 700]); } catch {}
  _vibTimer = setInterval(() => { try { navigator.vibrate([500, 250, 500, 250, 700]); } catch {} }, 2400);
}
function stopCallVibration() {
  if (_vibTimer) { clearInterval(_vibTimer); _vibTimer = null; }
  if ('vibrate' in navigator) { try { navigator.vibrate(0); } catch {} }
}
async function acquireWakeLock() {
  if (!('wakeLock' in navigator) || _wakeLock) return;
  try { _wakeLock = await navigator.wakeLock.request('screen'); } catch {}
}
function releaseWakeLock() {
  if (_wakeLock) { try { _wakeLock.release(); } catch {} _wakeLock = null; }
}
function notifySwIncomingCall(inc) {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready.then(reg => {
    const sw = reg.active || navigator.serviceWorker.controller;
    if (sw) sw.postMessage({
      type: 'INCOMING_CALL_NOTIF',
      title: `📞 Appel vocal — ${inc.name || "Centre l'Excellence"}`,
      body: 'Appel vocal entrant — Appuyez pour répondre',
      call_id: inc.id,
      link: U && U.role === 'admin' ? '#/admin/chat' : '#/account'
    });
  }).catch(() => {});
}
function clearSwCallNotif() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready.then(reg => {
    const sw = reg.active || navigator.serviceWorker.controller;
    if (sw) sw.postMessage({ type: 'CLEAR_CALL_NOTIF' });
  }).catch(() => {});
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', ev => {
    const d = ev.data || {};
    if (d.type === 'POLL_CALL_NOW') {
      pollIncomingCall();
    } else if (d.type === 'CALL_ACTION' && d.call_id) {
      if (d.action === 'decline') declineIncomingCall(d.call_id);
      else if (d.action === 'answer' && _activeIncomingMeta && _activeIncomingMeta.id === d.call_id) {
        acceptIncomingCall(_activeIncomingMeta.id, _activeIncomingMeta.name, window.__incomingOffers?.[d.call_id]);
      } else {
        pollIncomingCall();
      }
    }
  });
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && U) pollIncomingCall();
});

function getActiveRingtone() {
  return localStorage.getItem('ce_ringtone') || (S && S.ringtone) || 'marimba';
}
async function saveRingtonePref(id, saveAsSiteDefault = false) {
  localStorage.setItem('ce_ringtone', id);
  previewRingtone(id);
  if (saveAsSiteDefault && U && U.role === 'admin') {
    try { S = await api('site', 'PUT', { ringtone: id }); } catch {}
    toast('Sonnerie enregistrée dans les paramètres !');
    renderAdmin();
  } else {
    toast('Sonnerie enregistrée !');
  }
}
function _audioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!_ringCtx || _ringCtx.state === 'closed') _ringCtx = new AC();
  if (_ringCtx.state === 'suspended') _ringCtx.resume().catch(() => {});
  return _ringCtx;
}
// Auto-unlock browser audio on first user tap/click so incoming calls ALWAYS ring loudly inside the app!
['pointerdown', 'touchstart', 'keydown'].forEach(evt => {
  document.addEventListener(evt, () => {
    try { const c = _audioCtx(); if (c && c.state === 'suspended') c.resume().catch(() => {}); } catch {}
  }, { once: true, passive: true });
});
function _playNote(ctx, freq, start, dur, type = 'sine', vol = 0.16) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}
function playRingtoneOnce(id = getActiveRingtone()) {
  if (id === 'silent') return;
  const ctx = _audioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + 0.02;
  if (id === 'marimba') {
    [[523.25, 0], [659.25, .14], [783.99, .28], [1046.5, .42], [783.99, .62], [1046.5, .78]].forEach(([f, o]) => _playNote(ctx, f, t + o, .22, 'triangle', .18));
  } else if (id === 'classic') {
    [[587.33, 0], [783.99, .18], [587.33, .45], [783.99, .63]].forEach(([f, o]) => _playNote(ctx, f, t + o, .26, 'sine', .16));
  } else if (id === 'crystal') {
    [[880, 0], [1108.73, .13], [1318.51, .26], [1760, .42]].forEach(([f, o]) => _playNote(ctx, f, t + o, .35, 'sine', .14));
  } else if (id === 'zen') {
    [[392, 0], [493.88, .22], [587.33, .44], [783.99, .70]].forEach(([f, o]) => _playNote(ctx, f, t + o, .48, 'sine', .15));
  } else if (id === 'digital') {
    _playNote(ctx, 440, t, .42, 'sine', .14); _playNote(ctx, 480, t, .42, 'sine', .14);
    _playNote(ctx, 440, t + .58, .42, 'sine', .14); _playNote(ctx, 480, t + .58, .42, 'sine', .14);
  }
}
function playRingbackOnce() {
  const ctx = _audioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + 0.02;
  _playNote(ctx, 425, t, .9, 'sine', .08);
}
let _ringAudioEl = null, _ringWavCache = {};
function buildRingWavUrl(id = 'marimba') {
  if (_ringWavCache[id]) return _ringWavCache[id];
  const sr = 8000, secs = 1.8, n = Math.floor(sr * secs);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, n * 2, true);
  const patterns = {
    marimba: [[523.25, 0, .18], [659.25, .18, .36], [783.99, .36, .54], [1046.5, .54, .82], [783.99, .86, 1.04], [1046.5, 1.06, 1.35]],
    classic: [[587.33, 0, .25], [783.99, .26, .55], [587.33, .70, .95], [783.99, .96, 1.30]],
    crystal: [[880, 0, .22], [1108.73, .18, .44], [1318.51, .36, .66], [1760, .54, 1.05]],
    zen: [[392, 0, .35], [493.88, .30, .68], [587.33, .60, 1.00], [783.99, .90, 1.45]],
    digital: [[440, 0, .42], [480, 0, .42], [440, .62, 1.04], [480, .62, 1.04]],
  };
  const notes = patterns[id] || patterns.marimba;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let s = 0;
    for (const [f, a, b] of notes) {
      if (t >= a && t <= b) {
        const env = Math.min(1, (t - a) * 35) * Math.min(1, (b - t) * 16);
        s += Math.sin(2 * Math.PI * f * t) * env * 0.52;
      }
    }
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true);
  }
  const url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  _ringWavCache[id] = url;
  return url;
}
function forcePlayRingtoneNow() {
  const btn = document.getElementById('ring-unmute-btn');
  if (btn) btn.style.display = 'none';
  try { const c = _audioCtx(); if (c && c.state === 'suspended') c.resume().catch(() => {}); } catch {}
  if (_ringAudioEl) _ringAudioEl.play().catch(() => {});
  playRingtoneOnce(getActiveRingtone());
}
function startRingtone(mode = 'incoming') {
  stopRingtone();
  if (mode === 'outgoing') {
    playRingbackOnce();
    _ringTimer = setInterval(playRingbackOnce, 3000);
  } else {
    const id = getActiveRingtone();
    if (id === 'silent') return;
    playRingtoneOnce(id);
    _ringTimer = setInterval(() => playRingtoneOnce(id), 2200);
    // Also play real HTML5 <audio> WAV matching selected ringtone for iOS/Android speakers!
    try {
      if (!_ringAudioEl) {
        _ringAudioEl = document.createElement('audio');
        _ringAudioEl.id = 'ring-audio';
        _ringAudioEl.loop = true;
        _ringAudioEl.playsInline = true;
        document.body.appendChild(_ringAudioEl);
      }
      _ringAudioEl.src = buildRingWavUrl(id);
      _ringAudioEl.currentTime = 0;
      const p = _ringAudioEl.play();
      if (p && p.catch) {
        p.catch(() => {
          const btn = document.getElementById('ring-unmute-btn');
          if (btn) btn.style.display = 'inline-flex';
        });
      }
    } catch {}
  }
}
function stopRingtone() {
  if (_ringTimer) { clearInterval(_ringTimer); _ringTimer = null; }
  if (_ringAudioEl) { try { _ringAudioEl.pause(); _ringAudioEl.currentTime = 0; } catch {} }
}
function previewRingtone(id) {
  stopRingtone();
  playRingtoneOnce(id);
}

function initialsOf(name) {
  return String(name || 'CE').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || 'CE';
}
let _callMinimized = false;
function toggleCallMinimize() {
  _callMinimized = !_callMinimized;
  const ov = document.getElementById('call-overlay');
  const win = document.getElementById('call-float-win');
  if (ov) ov.className = _callMinimized ? '' : 'ringing-screen';
  if (win) win.className = 'call-float-win' + (_callMinimized ? '' : ' ringing-center');
}
function callOverlay(html, winTitle = "Appel vocal — Centre l'Excellence", fullscreenRing = true) {
  let el = document.getElementById('call-overlay');
  if (!el) { el = document.createElement('div'); el.id = 'call-overlay'; document.body.appendChild(el); }
  if (!html) { _callMinimized = false; el.className = ''; el.innerHTML = ''; return; }
  const isFull = fullscreenRing && !_callMinimized;
  el.className = isFull ? 'ringing-screen' : '';
  el.innerHTML = `
    <div class="call-float-win ${isFull ? 'ringing-center' : ''}" id="call-float-win">
      <div class="call-win-bar" id="call-drag-handle">
        <div class="win-dots"><i class="r" onclick="CALL ? hangupCall() : (_activeIncomingId && declineIncomingCall(_activeIncomingId))" title="Fermer"></i><i class="y" onclick="toggleCallMinimize()" title="Réduire / Agrandir"></i><i class="g" onclick="toggleCallMinimize()" title="Plein écran"></i></div>
        <div class="call-win-title">${esc(winTitle)}</div>
        <button type="button" onclick="toggleCallMinimize()" style="background:none;border:none;color:#cbd5e1;font-size:12px;cursor:pointer;padding:2px 6px" title="Réduire / Plein écran">${isFull ? '🗕' : '⛶'}</button>
      </div>
      <div class="call-win-body">${html}</div>
    </div>`;
  if (!isFull) initDrag(document.getElementById('call-float-win'), document.getElementById('call-drag-handle'));
}
function callTimerText() {
  if (!CALL || !CALL.startedAt) return '';
  const s = Math.floor((Date.now() - CALL.startedAt) / 1000);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function applySpeakerMode(on) {
  const want = !!on;
  if (CALL) CALL.speaker = want;
  const audio = document.getElementById('call-audio');
  if (window.ExcellenceNative && typeof window.ExcellenceNative.setSpeakerMode === 'function') {
    try { window.ExcellenceNative.setSpeakerMode(want); } catch {}
    return true;
  }
  // Browser fallback: switch audio output sink when supported (Chrome/Edge Android & Desktop)
  if (audio && typeof audio.setSinkId === 'function' && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
    navigator.mediaDevices.enumerateDevices().then(devs => {
      const outs = devs.filter(d => d.kind === 'audiooutput');
      if (!outs.length) return;
      const target = want
        ? (outs.find(d => /speaker|haut|loud/i.test(d.label || '')) || outs[outs.length - 1])
        : (outs.find(d => /earpiece|communications|headset|bluetooth|default/i.test(d.label || '')) || outs[0]);
      if (target && target.deviceId) audio.setSinkId(target.deviceId).catch(() => {});
    }).catch(() => {});
  }
  return false;
}
function resetNativeAudio() {
  if (window.ExcellenceNative && typeof window.ExcellenceNative.resetAudioMode === 'function') {
    try { window.ExcellenceNative.resetAudioMode(); } catch {}
  }
}
function toggleSpeakerCall() {
  if (!CALL) return;
  const next = !CALL.speaker;
  applySpeakerMode(next);
  // Update button immediately in place for zero-flicker feel
  const btn = document.getElementById('call-spk-btn');
  if (btn) {
    btn.className = 'call-round ' + (next ? 'spk-on' : 'soft');
    btn.innerHTML = `<span>${next ? '🔊' : '🔈'}</span><small>${next ? 'HP Actif' : 'Haut-parleur'}</small>`;
  } else {
    renderCallUi(CALL.connected ? ('En communication · ' + callTimerText()) : 'Appel en cours…');
  }
  toast(next ? '🔊 Haut-parleur activé' : '🔈 Mode écouteur normal');
}
function toggleRecordCall() {
  if (!CALL || !CALL.connected || !U || U.role !== 'admin') return;
  if (CALL.recording) {
    stopCallRecording();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const dest = ctx.createMediaStreamDestination();
    if (CALL.stream && CALL.stream.getAudioTracks().length) {
      ctx.createMediaStreamSource(CALL.stream).connect(dest);
    }
    if (CALL.remoteStream && CALL.remoteStream.getAudioTracks().length) {
      ctx.createMediaStreamSource(CALL.remoteStream).connect(dest);
    }
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');
    const rec = mime ? new MediaRecorder(dest.stream, { mimeType: mime }) : new MediaRecorder(dest.stream);
    const recPeerName = String(CALL?.name || 'client');
    const chunks = [];
    rec.ondataavailable = ev => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
    rec.onstop = () => {
      try { ctx.close(); } catch {}
      if (!chunks.length) return;
      const blob = new Blob(chunks, { type: mime || 'audio/webm' });
      const safeName = `appel-${recPeerName.replace(/[^a-zA-Z0-9_-]/g, '_')}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.webm`;
      if (window.ExcellenceNative && typeof window.ExcellenceNative.saveRecording === 'function') {
        const rd = new FileReader();
        rd.onloadend = () => {
          const ok = window.ExcellenceNative.saveRecording(String(rd.result || ''), safeName);
          toast(ok ? 'Enregistrement sauvegardé dans Téléchargements/CentreExcellence' : 'Erreur de sauvegarde', ok ? 'ok' : 'err');
        };
        rd.readAsDataURL(blob);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = safeName; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast('Enregistrement téléchargé : ' + safeName);
      }
    };
    rec.start(1000);
    CALL.recorder = rec;
    CALL.recCtx = ctx;
    CALL.recording = true;
    renderCallUi('En communication · ' + callTimerText());
    toast('Enregistrement de la conversation démarré');
  } catch (e) {
    toast("Impossible d'enregistrer sur cet appareil", 'err');
  }
}
function stopCallRecording() {
  if (!CALL || !CALL.recorder) return;
  CALL.recording = false;
  try { if (CALL.recorder.state !== 'inactive') CALL.recorder.stop(); } catch {}
  CALL.recorder = null;
  if (CALL.connected) renderCallUi('En communication · ' + callTimerText());
}

function renderCallUi(status) {
  if (!CALL) { callOverlay(''); return; }
  const isLive = !!CALL.connected;
  const isAdm = !!(U && U.role === 'admin');
  const wave = isLive && !CALL.muted ? '<div class="call-wave"><i></i><i></i><i></i><i></i><i></i></div>' : '';
  const recBadge = CALL.recording ? '<div class="rec-live-pill">● ENREGISTREMENT</div>' : '';
  const muteBtn = isLive
    ? `<button class="call-round ${CALL.muted ? 'muted' : 'soft'}" onclick="toggleMuteCall()" title="${CALL.muted ? 'Activer le micro' : 'Couper le micro'}">
         <span>${CALL.muted ? '🔇' : '🎙️'}</span><small>${CALL.muted ? 'Muet' : 'Micro'}</small>
       </button>` : '';
  const spkBtn = `<button id="call-spk-btn" class="call-round ${CALL.speaker ? 'spk-on' : 'soft'}" onclick="toggleSpeakerCall()" title="Basculer écouteur / haut-parleur">
      <span>${CALL.speaker ? '🔊' : '🔈'}</span><small>${CALL.speaker ? 'HP Actif' : 'Haut-parleur'}</small>
    </button>`;
  const recBtn = (isLive && isAdm)
    ? `<button class="call-round ${CALL.recording ? 'rec-on' : 'soft'}" onclick="toggleRecordCall()" title="Enregistrer la conversation (Admin)">
         <span>${CALL.recording ? '⏹' : '⏺'}</span><small>${CALL.recording ? 'Stop Rec' : 'Record'}</small>
       </button>` : '';
  const waitBanner = (CALL.waitingCaller && isLive) ? `
    <div class="call-wait-banner">
      <div style="font-size:12px;font-weight:700">⏳ En attente : ${esc(CALL.waitingCaller.name)}</div>
      <div style="display:flex;gap:6px;margin-top:6px;justify-content:center">
        <button type="button" class="btn sm ok" onclick="switchToWaitingCall(${jse(CALL.waitingCaller.id)},${jse(CALL.waitingCaller.name)},window.__incomingOffers[${jse(CALL.waitingCaller.id)}])">📞 Prendre</button>
        <button type="button" class="btn sm bad" onclick="declineWaitingCall(${jse(CALL.waitingCaller.id)})">✕ Refuser</button>
      </div>
    </div>` : '';
  callOverlay(`
    ${recBadge}
    ${waitBanner}
    <div class="call-avatar ${isLive ? 'live' : 'ring'}">${callAvatarInner(CALL.peerId, CALL.name)}</div>
    <div class="call-name">${esc(CALL.name || "Centre l'Excellence")}</div>
    <div class="call-status" id="call-status">${esc(status)}</div>
    ${wave}
    <div class="call-actions">
      ${muteBtn}
      ${spkBtn}
      ${recBtn}
      <button class="call-round hang" onclick="hangupCall()" title="Raccrocher">
        <span>${IC.call}</span><small>Raccrocher</small>
      </button>
    </div>`, isLive ? 'En communication' : (CALL.waiting ? 'En attente' : 'Appel vocal'));
}
function waitIceComplete(pc, ms = 2400) {
  return new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    let settled = false, hasRelay = false, hasSrflx = false, srflxTimer = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (srflxTimer) clearTimeout(srflxTimer);
      pc.removeEventListener('icegatheringstatechange', chk);
      pc.removeEventListener('icecandidate', onCand);
      res();
    };
    const chk = () => { if (pc.iceGatheringState === 'complete') finish(); };
    const onCand = ev => {
      if (!ev.candidate) { finish(); return; }
      const c = ev.candidate.candidate || '';
      if (c.includes('srflx') && !hasSrflx) {
        hasSrflx = true;
        if (hasRelay) { setTimeout(finish, 60); return; }
        srflxTimer = setTimeout(finish, 1500);
      }
      if (c.includes('relay') && !hasRelay) {
        hasRelay = true;
        setTimeout(finish, hasSrflx ? 60 : 180);
      }
    };
    pc.addEventListener('icegatheringstatechange', chk);
    pc.addEventListener('icecandidate', onCand);
    setTimeout(finish, ms);
  });
}
function flushLocalIce() {
  if (!CALL || !CALL.id || !CALL._outIceQueue || !CALL._outIceQueue.length) return;
  const batch = CALL._outIceQueue.splice(0, 25);
  const cid = CALL.id;
  fetch('/api/call/ice', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: cid, candidates: batch }),
  }).catch(() => {});
  if (CALL._outIceQueue.length) {
    CALL._iceFlushTimer = setTimeout(flushLocalIce, 220);
  }
}
function queueLocalIce(cand) {
  if (!CALL || !cand) return;
  CALL._outIceQueue = CALL._outIceQueue || [];
  if (CALL._outIceQueue.length < 45) CALL._outIceQueue.push(cand.toJSON ? cand.toJSON() : cand);
  if (!CALL.id) return;
  if (CALL._iceFlushTimer) clearTimeout(CALL._iceFlushTimer);
  CALL._iceFlushTimer = setTimeout(flushLocalIce, 160);
}
function flushPendingRemoteIce() {
  if (!CALL || !CALL.pc || !CALL.pc.remoteDescription || !CALL._pendingRemIce || !CALL._pendingRemIce.length) return;
  const list = CALL._pendingRemIce.splice(0);
  list.forEach(c => {
    try { CALL.pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {}); } catch {}
  });
}
function applyRemoteIceList(rawJson) {
  if (!CALL || !CALL.pc || !rawJson) return;
  let arr = [];
  try { arr = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson; } catch { return; }
  if (!Array.isArray(arr) || !arr.length) return;
  CALL._addedIce = CALL._addedIce || new Set();
  CALL._pendingRemIce = CALL._pendingRemIce || [];
  arr.forEach(c => {
    if (!c || !c.candidate || CALL._addedIce.has(c.candidate)) return;
    CALL._addedIce.add(c.candidate);
    if (CALL.pc.remoteDescription) {
      try { CALL.pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {}); } catch {}
    } else {
      CALL._pendingRemIce.push(c);
    }
  });
}
function ensureCallAudioEl() {
  let audio = document.getElementById('call-audio');
  if (!audio) {
    audio = document.createElement('audio');
    audio.id = 'call-audio';
    audio.autoplay = true;
    audio.playsInline = true;
    audio.muted = false;
    audio.volume = 1.0;
    document.body.appendChild(audio);
  }
  return audio;
}
function markCallConnected() {
  if (!CALL || CALL.connected) return;
  stopRingtone(); stopCallVibration(); clearSwCallNotif(); acquireWakeLock();
  applySpeakerMode(!!CALL.speaker);
  setTimeout(() => { if (CALL && CALL.connected) applySpeakerMode(!!CALL.speaker); }, 350);
  setTimeout(() => { if (CALL && CALL.connected) applySpeakerMode(!!CALL.speaker); }, 950);
  CALL.waiting = false;
  CALL.connected = true;
  CALL.startedAt = CALL.startedAt || Date.now();
  renderCallUi('En communication · 00:00');
}
async function newCallPeer() {
  const audio = ensureCallAudioEl();
  // Unlock audio playback inside user gesture (critical for iOS Safari / Android WebView)
  try { audio.play().catch(() => {}); } catch {}
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const pc = new RTCPeerConnection(RTC_CFG);
  stream.getTracks().forEach(t => pc.addTrack(t, stream));
  pc.onicecandidate = ev => {
    if (ev.candidate) queueLocalIce(ev.candidate);
  };
  pc.ontrack = ev => {
    const remStream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
    if (CALL) CALL.remoteStream = remStream;
    audio.srcObject = remStream;
    audio.muted = false;
    audio.volume = 1.0;
    audio.play().catch(() => {});
    // Re-enforce selected speaker/earpiece route right after WebRTC audio track begins playing
    if (CALL) applySpeakerMode(!!CALL.speaker);
    // Audio stream arrived -> mark connected immediately instead of staying stuck on "Connexion..."
    markCallConnected();
  };
  const checkConn = () => {
    if (!CALL) return;
    const cs = pc.connectionState;
    const is = pc.iceConnectionState;
    if (cs === 'connected' || is === 'connected' || is === 'completed') {
      if (CALL._failTimer) { clearTimeout(CALL._failTimer); CALL._failTimer = null; }
      if (CALL.connected) {
        const stEl = document.getElementById('call-status');
        if (stEl) stEl.textContent = 'En communication · ' + callTimerText();
      } else {
        markCallConnected();
      }
    } else if (cs === 'failed' || is === 'failed' || cs === 'disconnected' || is === 'disconnected') {
      const stEl = document.getElementById('call-status');
      if (stEl && CALL.connected) stEl.textContent = 'Reconnexion audio…';
      if ((cs === 'failed' || is === 'failed') && !CALL._iceRetried && typeof pc.restartIce === 'function') {
        CALL._iceRetried = true;
        try { pc.restartIce(); } catch {}
      }
      if (!CALL._failTimer) {
        CALL._failTimer = setTimeout(() => {
          if (!CALL || !CALL.pc) return;
          const cs2 = CALL.pc.connectionState;
          const is2 = CALL.pc.iceConnectionState;
          CALL._failTimer = null;
          if (cs2 === 'failed' || is2 === 'failed' || cs2 === 'disconnected' || is2 === 'disconnected') {
            endCallLocal('Connexion perdue');
          }
        }, 12000);
      }
    } else if (cs === 'closed') {
      endCallLocal('Appel terminé');
    }
  };
  pc.onconnectionstatechange = checkConn;
  pc.oniceconnectionstatechange = checkConn;
  return { pc, stream };
}
let _answeringCall = false;
function cleanupCall() {
  _answeringCall = false;
  if (CALL && CALL.recording) stopCallRecording();
  stopRingtone();
  stopCallVibration();
  releaseWakeLock();
  clearSwCallNotif();
  resetNativeAudio();
  _activeIncomingId = null;
  _activeIncomingMeta = null;
  if (!CALL) return;
  clearInterval(CALL.poll); clearTimeout(CALL.poll); clearInterval(CALL.tick);
  if (CALL._failTimer) { clearTimeout(CALL._failTimer); CALL._failTimer = null; }
  if (CALL._iceFlushTimer) { clearTimeout(CALL._iceFlushTimer); CALL._iceFlushTimer = null; }
  try { CALL.stream && CALL.stream.getTracks().forEach(t => t.stop()); } catch {}
  try { CALL.pc && CALL.pc.close(); } catch {}
  const a = document.getElementById('call-audio'); if (a) a.srcObject = null;
  CALL = null;
}
function endCallLocal(msg) {
  const name = CALL?.name;
  const pid = CALL?.peerId || '';
  cleanupCall();
  callOverlay(`<div class="call-avatar">${callAvatarInner(pid, name)}</div><div class="call-name">${esc(name || '')}</div><div class="call-status">${esc(msg || 'Appel terminé')}</div>`, 'Appel terminé');
  setTimeout(() => { if (!CALL) callOverlay(''); }, 2200);
}
async function hangupCall() {
  if (!CALL) return;
  const id = CALL.id;
  if (id) { try { await fetch('/api/call/end', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); } catch {} }
  endCallLocal('Appel terminé');
}
window.addEventListener('pagehide', () => {
  if (CALL && CALL.id && navigator.sendBeacon) {
    try { navigator.sendBeacon('/api/call/end', new Blob([JSON.stringify({ id: CALL.id })], { type: 'application/json' })); } catch {}
  }
});
function toggleMuteCall() {
  if (!CALL || !CALL.stream) return;
  CALL.muted = !CALL.muted;
  CALL.stream.getAudioTracks().forEach(t => { t.enabled = !CALL.muted; });
  renderCallUi('En communication · ' + callTimerText());
}
function startCallTimers() {
  CALL.tick = setInterval(() => {
    const el = document.getElementById('call-status');
    if (el && CALL && CALL.connected) el.textContent = 'En communication · ' + callTimerText();
  }, 1000);
}
async function startVoiceCall(threadId = '', name = '') {
  if (!U) { toast('Connectez-vous pour passer un appel vocal', 'err'); return; }
  if (CALL || _answeringCall) { toast('Un appel est déjà en cours', 'err'); return; }
  if (!navigator.mediaDevices || !window.RTCPeerConnection) { toast("Appel vocal non supporté par ce navigateur", 'err'); return; }
  try {
    closeModal();
    // Immediately lock CALL and show UI on first tap
    CALL = { pc: null, stream: null, peerId: threadId || '', name: name || (U.role === 'admin' ? 'Client' : "Centre l'Excellence"), role: 'caller', startedAt: 0, connected: false, waiting: false, muted: false, speaker: false, recording: false, _outIceQueue: [], _addedIce: new Set(), _pendingRemIce: [] };
    refreshIceConfig();
    renderCallUi('Préparation audio…');
    const { pc, stream } = await newCallPeer();
    if (!CALL) { stream.getTracks().forEach(t => t.stop()); pc.close(); return; }
    CALL.pc = pc; CALL.stream = stream;
    applySpeakerMode(false);
    renderCallUi('Appel en cours…');
    startRingtone('outgoing');
    await pc.setLocalDescription(await pc.createOffer());
    await waitIceComplete(pc);
    const res = await api('call/start', 'POST', { offer: JSON.stringify(pc.localDescription), thread: threadId });
    if (!CALL) return;
    CALL.id = res.id;
    flushLocalIce();
    if (res.waiting) {
      CALL.waiting = true;
      stopRingtone();
      renderCallUi('⏳ En attente — Le centre est en communication…');
    }
    acquireWakeLock();
    startCallTimers();
    const t0 = Date.now();
    let _busyPoll = false;
    const pollCallerOnce = async () => {
      if (!CALL || _busyPoll) return;
      const maxWait = CALL.waiting ? 180000 : 48000;
      if (!CALL.connected && Date.now() - t0 > maxWait) { await hangupCall(); toast("Pas de réponse", 'err'); return; }
      _busyPoll = true;
      try {
        const r = await fetch('/api/call/poll?id=' + CALL.id).then(x => x.json());
        const c = r.call;
        if (!c || ['ended', 'missed', 'answered', 'busy'].includes(c.status)) {
          if (CALL) endCallLocal(CALL.connected ? 'Appel terminé' : (c?.status === 'busy' ? 'Appel refusé / occupé' : 'Appel manqué / sans réponse'));
          return;
        }
        if (CALL.waiting && c.status === 'ringing') {
          CALL.waiting = false;
          startRingtone('outgoing');
          renderCallUi('📞 Sonnerie en cours…');
        }
        if (c.answer && CALL.pc && CALL.pc.signalingState === 'have-local-offer') {
          stopRingtone();
          CALL.waiting = false;
          renderCallUi('Connexion audio…');
          await CALL.pc.setRemoteDescription(JSON.parse(c.answer));
          flushPendingRemoteIce();
        }
        if (c.callee_ice) applyRemoteIceList(c.callee_ice);
      } catch {} finally {
        _busyPoll = false;
        if (CALL) {
          // Ultra-fast 300ms poll while ringing (single-RPC ~170ms on Supabase!), 2500ms once connected!
          CALL.poll = setTimeout(pollCallerOnce, (!CALL.connected && !CALL.waiting) ? 300 : 2500);
        }
      }
    };
    CALL.poll = setTimeout(pollCallerOnce, 250);
  } catch (e) {
    cleanupCall(); callOverlay('');
    if (!String(e?.message || '').includes('hors ligne')) {
      toast(e?.message || "Impossible d'accéder au micro (autorisez-le dans le navigateur)", 'err');
    }
  }
}
async function acceptIncomingCall(id, name, offerStr) {
  if (CALL || _answeringCall) return;
  _answeringCall = true;
  CALL_DISMISSED.add(id); // Never let pollIncomingCall re-open the ringing screen for this call!
  stopRingtone();
  stopCallVibration();
  clearSwCallNotif();
  const incPeerId = _activeIncomingMeta?.caller_id || '';
  _activeIncomingId = null;
  _activeIncomingMeta = null;
  acquireWakeLock();
  // Lock CALL immediately & update UI in 0ms so user NEVER has to tap 2-4 times!
  CALL = { id, pc: null, stream: null, peerId: incPeerId, name: name || 'Appel vocal', role: 'callee', startedAt: 0, connected: false, waiting: false, muted: false, speaker: false, recording: false, waitingCaller: null, _outIceQueue: [], _addedIce: new Set(), _pendingRemIce: [] };
  refreshIceConfig();
  renderCallUi('Connexion en cours…');
  try {
    const { pc, stream } = await newCallPeer();
    if (!CALL || CALL.id !== id) { stream.getTracks().forEach(t => t.stop()); pc.close(); return; }
    CALL.pc = pc; CALL.stream = stream;
    applySpeakerMode(false);
    await pc.setRemoteDescription(JSON.parse(offerStr));
    flushPendingRemoteIce();
    await pc.setLocalDescription(await pc.createAnswer());
    await waitIceComplete(pc);
    await api('call/answer', 'POST', { id, answer: JSON.stringify(pc.localDescription) });
    flushLocalIce();
    _answeringCall = false;
    startCallTimers();
    let _busyPoll = false;
    CALL.poll = setInterval(async () => {
      if (!CALL || _busyPoll) return;
      _busyPoll = true;
      try {
        const r = await fetch('/api/call/poll?id=' + CALL.id).then(x => x.json());
        if (!r.call || ['ended', 'missed', 'answered', 'busy'].includes(r.call.status)) {
          endCallLocal('Appel terminé');
          return;
        }
        if (r.call.caller_ice) applyRemoteIceList(r.call.caller_ice);
        if (U?.role === 'admin' && Array.isArray(r.waiting_calls)) {
          window.__incomingOffers = window.__incomingOffers || {};
          r.waiting_calls.forEach(wc => { window.__incomingOffers[wc.id] = wc.offer; });
          const nextW = r.waiting_calls.find(wc => !CALL_DISMISSED.has(wc.id)) || null;
          const prevId = CALL.waitingCaller?.id || null;
          if ((nextW?.id || null) !== prevId) {
            CALL.waitingCaller = nextW;
            if (CALL.connected) renderCallUi('En communication · ' + callTimerText());
          }
        }
      } catch {} finally { _busyPoll = false; }
    }, 2000);
  } catch (e) {
    cleanupCall(); callOverlay('');
    toast(e?.message || "Impossible de répondre à l'appel (micro requis)", 'err');
  }
}
async function switchToWaitingCall(waitId, waitName, waitOffer) {
  if (!waitId || !waitOffer) return;
  const oldId = CALL?.id;
  cleanupCall();
  if (oldId) { try { await fetch('/api/call/end', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: oldId }) }); } catch {} }
  acceptIncomingCall(waitId, waitName, waitOffer);
}
async function declineWaitingCall(waitId) {
  CALL_DISMISSED.add(waitId);
  if (CALL) {
    CALL.waitingCaller = null;
    if (CALL.connected) renderCallUi('En communication · ' + callTimerText());
  }
  try { await fetch('/api/call/end', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: waitId }) }); } catch {}
}
async function declineIncomingCall(id) {
  stopRingtone();
  stopCallVibration();
  releaseWakeLock();
  clearSwCallNotif();
  _activeIncomingId = null;
  _activeIncomingMeta = null;
  CALL_DISMISSED.add(id);
  callOverlay('');
  try { await fetch('/api/call/end', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); } catch {}
}
let _pollingCall = false;
async function pollIncomingCall() {
  // Keep polling even when tab/PWA is in background (document.hidden) so a connected phone still wakes & rings!
  if (!U || CALL || _answeringCall || _pollingCall) return;
  _pollingCall = true;
  try {
    const r = await fetch('/api/call/poll').then(x => x.ok ? x.json() : null);
    // CRITICAL: Re-check after await fetch! If user tapped Répondre while fetch was in flight, DO NOT overwrite the active call screen!
    if (!U || CALL || _answeringCall) return;
    window.__incomingOffers = window.__incomingOffers || {};
    (r?.incoming || []).forEach(c => { window.__incomingOffers[c.id] = c.offer; });
    const inc = (r?.incoming || []).find(c => !CALL_DISMISSED.has(c.id));
    if (!inc) {
      if (!CALL && _activeIncomingId) {
        stopRingtone(); stopCallVibration(); releaseWakeLock(); clearSwCallNotif();
        _activeIncomingId = null; _activeIncomingMeta = null; callOverlay('');
      }
      return;
    }
    if (_activeIncomingId === inc.id) return;
    _activeIncomingId = inc.id;
    _activeIncomingMeta = { id: inc.id, name: inc.name || 'Appel entrant', caller_id: inc.caller_id || '' };
    acquireWakeLock();
    startRingtone('incoming');
    startCallVibration();
    // Only send OS notification if app is in background; when app is open, RING full-screen inside the app like WhatsApp!
    if (document.hidden) notifySwIncomingCall(inc);
    callOverlay(`
      <div class="call-incoming"></div>
      <div class="call-avatar ring">${callAvatarInner(inc.caller_id || '', inc.name)}</div>
      <div class="call-name">${esc(inc.name || 'Appel entrant')}</div>
      <div class="call-status" style="color:#4ade80;font-weight:700">📞 Appel vocal entrant…</div>
      <button id="ring-unmute-btn" type="button" class="btn sm gold" style="display:none;margin:10px auto 0" onclick="forcePlayRingtoneNow()">🔊 Activer le son</button>
      <div class="call-wave"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="call-actions">
        <button class="call-round ans" onclick="acceptIncomingCall(${jse(inc.id)},${jse(inc.name || '')},window.__incomingOffers[${jse(inc.id)}])">
          <span>${IC.call}</span><small>Répondre</small>
        </button>
        <button class="call-round hang" onclick="declineIncomingCall(${jse(inc.id)})">
          <span>${IC.x}</span><small>Raccrocher</small>
        </button>
      </div>`, 'Appel vocal entrant', true);
  } catch {} finally {
    _pollingCall = false;
  }
}
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)));
}
async function registerNativeFcm() {
  if (!U || !window.ExcellenceNative || typeof window.ExcellenceNative.getFcmToken !== 'function') return;
  try {
    const tok = window.ExcellenceNative.getFcmToken();
    if (tok) {
      await fetch('/api/fcm/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok }) });
    }
  } catch {}
}
window.onNativeFcmToken = function(tok) {
  if (U && tok) {
    fetch('/api/fcm/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok }) }).catch(() => {});
  }
};
let _nativeCallAnswering = false;
window.onNativeCallAction = async function(action, callId) {
  if (!callId) return;
  if (!U) { window._pendingNativeCall = { action, callId }; return; }
  if (action === 'decline') { await declineIncomingCall(callId); return; }
  if (action === 'answer') {
    _nativeCallAnswering = true;
    CALL_DISMISSED.add(callId);
    try {
      const r = await fetch('/api/call/poll?id=' + encodeURIComponent(callId)).then(x => x.ok ? x.json() : null);
      if (r && r.call && r.call.offer && r.call.status === 'ringing') {
        await acceptIncomingCall(r.call.id, r.call.name || "Centre l'Excellence", r.call.offer);
      }
    } catch {} finally {
      _nativeCallAnswering = false;
    }
  }
};

async function registerWebPush() {
  registerNativeFcm().catch(() => {});
  if (!U || !VAPID_PUB || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
  if ('Notification' in window && Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUB),
      });
    }
    if (sub) {
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub.toJSON()),
      });
    }
  } catch {}
}
async function unsubscribeWebPush() {
  if (window.ExcellenceNative && typeof window.ExcellenceNative.clearFcmToken === 'function') {
    try { window.ExcellenceNative.clearFcmToken(); } catch {}
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await sub.unsubscribe();
  } catch {}
}
async function testWebPushNow() {
  await registerWebPush();
  const r = await api('push/test', 'POST', {});
  if (r.sent > 0) toast('Push envoyé sur votre téléphone !');
  else toast('Aucun appareil abonné (autorisez les notifications puis réessayez)', 'err');
}

setInterval(pollIncomingCall, 2200);

// Handle cold-launch from a killed app when user taps an incoming call notification (?call_id=...&call_action=...)
(function handleColdCallLaunch() {
  try {
    const sp = new URLSearchParams(location.search);
    const cid = sp.get('call_id');
    const act = sp.get('call_action') || 'open';
    if (!cid) return;
    history.replaceState(null, '', location.pathname + location.hash);
    const tryHandle = async (tries = 0) => {
      if (!U) { if (tries < 20) setTimeout(() => tryHandle(tries + 1), 300); return; }
      if (act === 'decline') { declineIncomingCall(cid); return; }
      try {
        const r = await fetch('/api/call/poll?id=' + encodeURIComponent(cid)).then(x => x.ok ? x.json() : null);
        const c = r?.call;
        if (c && c.status === 'ringing' && c.offer) {
          if (act === 'answer') acceptIncomingCall(c.id, c.name || 'Appel vocal', c.offer);
          else pollIncomingCall();
        }
      } catch {}
    };
    setTimeout(() => tryHandle(0), 250);
  } catch {}
})();

// Admin chat tab: live refresh (without wiping what is being typed)
setInterval(async () => {
  if (!U || U.role !== 'admin' || atab !== 'chat' || document.hidden) return;
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#am')) return;
  try { await loadAll(); await renderAdmin(); } catch {}
}, 10000);

/* ==================== APP LOCK: CODE PIN + FACE ID / EMPREINTE (NATIVE + WEBAUTHN) ==================== */
let _lockBuf = '', _lockShown = false, _lastActivityAt = Date.now();
let _pinSetupMode = null, _pinSetupFirst = '', _pinSetupBuf = '';
let _nativeBioResolve = null;

function _lockKey(uid) { return 'ce_applock_v1_' + (uid || U?.id || 'anon'); }
function getLockCfg(uid) {
  try { return JSON.parse(localStorage.getItem(_lockKey(uid)) || '{}'); } catch { return {}; }
}
function saveLockCfg(cfg, uid) {
  try { localStorage.setItem(_lockKey(uid), JSON.stringify(cfg)); } catch {}
}
function hasNativeBiometric() {
  try { return !!(window.ExcellenceNative && typeof window.ExcellenceNative.authenticateBiometric === 'function'); } catch { return false; }
}
function hasWebAuthnBiometric() {
  return !!(window.PublicKeyCredential && navigator.credentials);
}
window.__onNativeBiometricResult = function(ok, err) {
  const fn = _nativeBioResolve;
  _nativeBioResolve = null;
  if (fn) fn({ ok: !!ok, err: err || '' });
};
function requestNativeBiometric(title, subtitle) {
  return new Promise(res => {
    _nativeBioResolve = res;
    try {
      window.ExcellenceNative.authenticateBiometric(title || "Centre l'Excellence", subtitle || 'Confirmez avec votre empreinte ou Face ID');
    } catch {
      _nativeBioResolve = null;
      res({ ok: false, err: '' });
    }
  });
}
async function hashPin(pin, uid) {
  const raw = new TextEncoder().encode((uid || U?.id || '') + '::ce-pin::' + String(pin));
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', raw);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = ((h << 5) - h + raw[i]) | 0;
  return 'fb_' + Math.abs(h).toString(16);
}
function b64uToBytes(s) {
  const pad = '='.repeat((4 - s.length % 4) % 4);
  const bin = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
function bytesToB64u(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

window.renderSecurityLockCard = function renderSecurityLockCard() {
  if (!U) return '';
  const cfg = getLockCfg();
  const hasPin = !!cfg.pinHash;
  const hasBio = !!(cfg.bioCredId || cfg.nativeBio);
  return `<div class="card sec-lock-card">
    <div class="sec-lock-head">
      <div>
        <h3 style="margin:0 0 4px">🔒 Verrouillage Code PIN & Face ID / Empreinte</h3>
        <p style="color:var(--muted);font-size:13px;margin:0">Verrouille automatiquement l'app si l'écran s'éteint ou après <b>60 secondes</b> d'inactivité. Données chiffrées AES-256.</p>
      </div>
      <div class="sec-lock-chips">
        <span class="chip ${hasPin ? 'ok' : 'gold'}">🔢 PIN : ${hasPin ? 'Actif' : 'Inactif'}</span>
        <span class="chip ${hasBio ? 'ok' : 'gold'}">🧬 Face ID / Empreinte : ${hasBio ? 'Actif' : 'Inactif'}</span>
      </div>
    </div>
    <div class="sec-lock-actions">
      <button type="button" class="btn brand" onclick="setupAppPin()">🔢 ${hasPin ? 'Modifier le Code PIN' : 'Activer le Code PIN'}</button>
      <button type="button" class="btn ok" onclick="setupAppBiometric()">🧬 ${hasBio ? 'Biométrie activée ✓' : 'Activer Face ID / Empreinte'}</button>
      ${(hasPin || hasBio) ? `<button type="button" class="btn ghost" onclick="showAppLock(true)">🔒 Verrouiller maintenant</button>` : ''}
      ${(hasPin || hasBio) ? `<button type="button" class="btn bad" onclick="disableAppLock()">✕ Désactiver</button>` : ''}
    </div>
  </div>`;
};

window.openSecurityLockModal = function openSecurityLockModal() {
  openFloatWindow('Sécurité PIN & Face ID', renderSecurityLockCard(), 'sm');
};

const _PIN_SUBS = { 1: '', 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ', 0: '' };
function _pinPadHtml(tapFn, backFn, leftBtnHtml = '') {
  return `<div class="pin-pad">
    ${[1,2,3,4,5,6,7,8,9].map(n => `<button type="button" class="pin-key" onclick="${tapFn}('${n}')"><b>${n}</b><span>${_PIN_SUBS[n]}</span></button>`).join('')}
    ${leftBtnHtml || '<span class="pin-spacer"></span>'}
    <button type="button" class="pin-key" onclick="${tapFn}('0')"><b>0</b><span></span></button>
    <button type="button" class="pin-key pin-alt" onclick="${backFn}()">⌫</button>
  </div>`;
}

function renderPinSetupModal() {
  const stepTitle = _pinSetupMode === 'step1' ? 'Choisissez votre Code PIN (4 chiffres)' : 'Confirmez votre Code PIN';
  const stepSub = _pinSetupMode === 'step1' ? 'Ce code sera demandé à chaque reprise ou après 60s d\'inactivité.' : 'Saisissez le même code à 4 chiffres une deuxième fois.';
  openFloatWindow('Configuration du Code PIN', `
    <div class="pin-setup-wrap">
      <div class="pin-setup-title">${stepTitle}</div>
      <div class="pin-setup-sub">${stepSub}</div>
      <div class="pin-dots setup" id="ce-setup-dots">${Array.from({ length: 4 }, (_, i) => `<span class="${i < _pinSetupBuf.length ? 'filled' : ''}"></span>`).join('')}</div>
      ${_pinPadHtml('pinSetupTap', 'pinSetupBack')}
    </div>`, 'sm');
}

window.setupAppPin = function setupAppPin() {
  if (!U) return;
  _pinSetupMode = 'step1';
  _pinSetupFirst = '';
  _pinSetupBuf = '';
  renderPinSetupModal();
};

window.pinSetupTap = async function pinSetupTap(d) {
  if (_pinSetupBuf.length >= 4) return;
  _pinSetupBuf += d;
  document.querySelectorAll('#ce-setup-dots span').forEach((s, i) => s.classList.toggle('filled', i < _pinSetupBuf.length));
  if (_pinSetupBuf.length < 4) return;
  if (_pinSetupMode === 'step1') {
    _pinSetupFirst = _pinSetupBuf;
    _pinSetupBuf = '';
    _pinSetupMode = 'step2';
    setTimeout(renderPinSetupModal, 140);
  } else {
    if (_pinSetupBuf !== _pinSetupFirst) {
      const dots = document.getElementById('ce-setup-dots');
      if (dots) { dots.classList.add('shake'); setTimeout(() => dots.classList.remove('shake'), 400); }
      _pinSetupBuf = '';
      setTimeout(() => document.querySelectorAll('#ce-setup-dots span').forEach(s => s.classList.remove('filled')), 220);
      toast('Les deux codes PIN ne correspondent pas', 'err');
      return;
    }
    const cfg = getLockCfg();
    cfg.pinHash = await hashPin(_pinSetupBuf, U.id);
    cfg.pinLen = 4;
    cfg.enabled = true;
    saveLockCfg(cfg);
    _pinSetupMode = null; _pinSetupFirst = ''; _pinSetupBuf = '';
    closeModal();
    toast('🔒 Code PIN activé avec succès !');
    if (location.hash.startsWith('#/admin')) renderAdmin();
  }
};
window.pinSetupBack = function pinSetupBack() {
  _pinSetupBuf = _pinSetupBuf.slice(0, -1);
  document.querySelectorAll('#ce-setup-dots span').forEach((s, i) => s.classList.toggle('filled', i < _pinSetupBuf.length));
};

window.setupAppBiometric = async function setupAppBiometric() {
  if (!U) return;
  if (hasNativeBiometric()) {
    const res = await requestNativeBiometric("Activer Face ID / Empreinte", "Confirmez votre identité pour activer le déverrouillage biométrique");
    if (!res.ok) { toast(res.err || 'Vérification biométrique annulée', 'err'); return; }
    const cfg = getLockCfg();
    cfg.nativeBio = true;
    cfg.enabled = true;
    saveLockCfg(cfg);
    toast('🧬 Empreinte / Face ID activé avec succès !');
    if (location.hash.startsWith('#/admin')) renderAdmin();
    else if ($('#active-win')) openSecurityLockModal();
    return;
  }
  if (hasWebAuthnBiometric()) {
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userId = new TextEncoder().encode(U.id);
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "Centre l'Excellence", id: location.hostname },
          user: { id: userId, name: U.email, displayName: U.name },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
          timeout: 60000,
        }
      });
      if (!cred) return;
      const cfg = getLockCfg();
      cfg.bioCredId = bytesToB64u(cred.rawId);
      cfg.enabled = true;
      saveLockCfg(cfg);
      toast('🧬 Face ID / Empreinte activé !');
      if (location.hash.startsWith('#/admin')) renderAdmin();
      else if ($('#active-win')) openSecurityLockModal();
    } catch (e) {
      toast('Face ID / Empreinte annulé ou non configuré sur cet appareil', 'err');
    }
    return;
  }
  toast("Mettez à jour l'APK Android (ou ouvrez dans Chrome/Safari) pour activer l'Empreinte / Face ID.", 'err');
};

window.disableAppLock = function disableAppLock() {
  if (!confirm('Désactiver le verrouillage PIN et Face ID sur cet appareil ?')) return;
  localStorage.removeItem(_lockKey());
  toast('Verrouillage désactivé');
  if (location.hash.startsWith('#/admin')) renderAdmin();
  else closeModal();
};

window.showAppLock = function showAppLock(manual = false) {
  if (!U || _lockShown) return;
  if ((CALL || _answeringCall || _nativeCallAnswering) && !manual) return; // Never block an active or incoming answered voice call!
  const cfg = getLockCfg();
  const hasBio = !!(cfg.nativeBio || cfg.bioCredId);
  if (!cfg.enabled || (!cfg.pinHash && !hasBio)) return;
  _lockShown = true;
  _lockBuf = '';
  let ov = document.getElementById('ce-lock-screen');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'ce-lock-screen';
    document.body.appendChild(ov);
  }
  const len = cfg.pinLen || 4;
  const bioKeyBtn = hasBio ? `<button type="button" class="pin-key pin-alt pin-bio-ic" onclick="unlockWithBiometric()" title="Face ID / Empreinte">🧬</button>` : '';
  ov.innerHTML = `
    <div class="lock-box">
      <div class="lock-badge">🔒 SÉCURITÉ ACTIVE</div>
      <img src="/img/logo.jpg" class="lock-logo" alt="Logo">
      <h3>Application verrouillée</h3>
      <p class="lock-user">${esc(U.name)}<br><small>${esc(U.email)}</small></p>
      ${cfg.pinHash ? `
        <div class="pin-dots" id="ce-pin-dots">${Array.from({ length: len }, () => '<span></span>').join('')}</div>
        ${_pinPadHtml('pinTap', 'pinBack', bioKeyBtn)}` : ''}
      ${hasBio ? `<button type="button" class="lock-bio-btn" onclick="unlockWithBiometric()">🧬 Déverrouiller avec Face ID / Empreinte</button>` : ''}
      <button type="button" class="lock-logout-btn" onclick="unlockByLogout()">Se déconnecter</button>
    </div>`;
  ov.classList.add('open');
  if (hasBio && !manual) setTimeout(() => unlockWithBiometric(), 350);
};

window.pinTap = async function pinTap(d) {
  const cfg = getLockCfg();
  const len = cfg.pinLen || 4;
  if (_lockBuf.length >= len) return;
  _lockBuf += d;
  updatePinDots();
  if (_lockBuf.length === len) {
    const h = await hashPin(_lockBuf, U?.id);
    if (h === cfg.pinHash) {
      hideAppLock();
    } else {
      const dots = document.getElementById('ce-pin-dots');
      if (dots) { dots.classList.add('shake'); setTimeout(() => dots.classList.remove('shake'), 420); }
      _lockBuf = '';
      setTimeout(updatePinDots, 250);
      toast('Code PIN incorrect', 'err');
    }
  }
};
window.pinBack = function pinBack() { _lockBuf = _lockBuf.slice(0, -1); updatePinDots(); };
function updatePinDots() {
  const spans = document.querySelectorAll('#ce-pin-dots span');
  spans.forEach((s, i) => s.classList.toggle('filled', i < _lockBuf.length));
}
window.unlockWithBiometric = async function unlockWithBiometric() {
  const cfg = getLockCfg();
  if (cfg.nativeBio && hasNativeBiometric()) {
    const res = await requestNativeBiometric("Centre l'Excellence", "Déverrouillez avec votre empreinte ou Face ID");
    if (res.ok) hideAppLock();
    return;
  }
  if (cfg.bioCredId && hasWebAuthnBiometric()) {
    try {
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rpId: location.hostname,
          allowCredentials: [{ type: 'public-key', id: b64uToBytes(cfg.bioCredId) }],
          userVerification: 'required',
          timeout: 60000,
        }
      });
      if (assertion) hideAppLock();
    } catch {}
  }
};
function hideAppLock() {
  _lockShown = false;
  _lockBuf = '';
  _lastActivityAt = Date.now();
  const ov = document.getElementById('ce-lock-screen');
  if (ov) ov.classList.remove('open');
}
window.unlockByLogout = async function unlockByLogout() {
  hideAppLock();
  try { await doLogout(); } catch { location.reload(); }
};

// Track user activity for 60-second auto-lock
function _touchActivity() { _lastActivityAt = Date.now(); }
['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(ev => window.addEventListener(ev, _touchActivity, { passive: true }));
setInterval(() => {
  if (!U || _lockShown || CALL || document.hidden) return;
  if (Date.now() - _lastActivityAt >= 60000) showAppLock(false);
}, 5000);

// Lock immediately whenever screen turns off or user leaves & returns to app
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && U && !CALL && !_answeringCall && !_nativeCallAnswering) showAppLock(false);
});
window.__onNativeScreenResume = () => { if (U && !CALL && !_answeringCall && !_nativeCallAnswering) showAppLock(false); };
setTimeout(() => { if (U && !CALL && !_answeringCall && !_nativeCallAnswering) showAppLock(false); }, 900);

/* ==================== PRE-ENTRY PERMISSIONS GATE (NOTIFICATIONS, ARRIÈRE-PLAN, MICRO, PLEIN ÉCRAN) ==================== */
let _permGateSkipped = false;
function _getNativePerms() {
  if (!window.ExcellenceNative || typeof window.ExcellenceNative.getPermissionStatus !== 'function') return null;
  try { return JSON.parse(window.ExcellenceNative.getPermissionStatus()); } catch { return null; }
}
async function _getWebPerms() {
  const notifOk = !('Notification' in window) || Notification.permission === 'granted';
  let micOk = false;
  try {
    if (navigator.permissions && navigator.permissions.query) {
      const st = await navigator.permissions.query({ name: 'microphone' });
      micOk = st.state === 'granted';
    }
  } catch {}
  return { notifications: notifOk, mic: micOk, battery: true, fullscreen: true, web: true };
}
window.renderPermissionsGate = async function renderPermissionsGate(force = false) {
  if (_permGateSkipped && !force) return;
  if (localStorage.getItem('ce_perm_gate_done') === '1' && !force) {
    // On Native Android, still re-check if any critical permission is missing
    const np = _getNativePerms();
    if (!np || (np.notifications && np.mic && np.battery && np.fullscreen)) return;
  }
  const np = _getNativePerms();
  const perms = np || await _getWebPerms();
  const allOk = np
    ? (perms.notifications && perms.mic && perms.battery && perms.fullscreen)
    : perms.notifications;
  let ov = document.getElementById('ce-perm-gate');
  if (allOk && !force) {
    localStorage.setItem('ce_perm_gate_done', '1');
    if (ov) ov.classList.remove('open');
    return;
  }
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'ce-perm-gate';
    document.body.appendChild(ov);
  }
  const rows = [
    {
      key: 'notifications', icon: '🔔', title: 'Notifications',
      sub: 'Recevoir les messages, absences et alertes même app fermée',
      ok: !!perms.notifications,
    },
    {
      key: 'mic', icon: '🎙️', title: 'Microphone',
      sub: 'Passer et recevoir les appels vocaux et messages vocaux',
      ok: !!perms.mic,
    },
  ];
  if (np) {
    rows.push(
      {
        key: 'battery', icon: '🔋', title: 'Arrière-plan (Batterie)',
        sub: 'Empêcher Android de fermer l’app en arrière-plan',
        ok: !!perms.battery,
      },
      {
        key: 'fullscreen', icon: '📞', title: 'Appels plein écran',
        sub: 'Faire sonner les appels entrants sur écran verrouillé',
        ok: !!perms.fullscreen,
      }
    );
  }
  const doneCount = rows.filter(r => r.ok).length;
  ov.innerHTML = `
    <div class="perm-box">
      <img src="/img/logo.jpg" class="lock-logo" alt="Logo">
      <div class="lock-badge">AUTORISATIONS REQUISES · ${doneCount}/${rows.length}</div>
      <h3>Configuration rapide avant d'entrer</h3>
      <p class="perm-sub">Autorisez l'arrière-plan, les notifications et le micro pour recevoir vos appels et alertes sans aucun retard.</p>
      <div class="perm-list">
        ${rows.map(r => `
          <div class="perm-row ${r.ok ? 'ok' : ''}">
            <div class="perm-ic">${r.icon}</div>
            <div class="perm-info">
              <b>${r.title}</b>
              <small>${r.sub}</small>
            </div>
            ${r.ok
              ? '<span class="perm-ok-pill">✓ OK</span>'
              : `<button type="button" class="btn sm brand" onclick="askSinglePerm(${jse(r.key)})">Autoriser</button>`}
          </div>`).join('')}
      </div>
      ${allOk
        ? `<button type="button" class="btn ok lg" style="width:100%;margin-top:14px" onclick="finishPermGate()">✅ Entrer dans l'application</button>`
        : `<button type="button" class="btn brand lg" style="width:100%;margin-top:14px" onclick="askAllPerms()">⚡ Autoriser tout maintenant</button>
           <button type="button" class="lock-logout-btn" style="margin-top:12px" onclick="skipPermGate()">Continuer plus tard</button>`}
    </div>`;
  ov.classList.add('open');
};

window.askSinglePerm = async function askSinglePerm(kind) {
  if (window.ExcellenceNative && typeof window.ExcellenceNative.requestPermission === 'function') {
    window.ExcellenceNative.requestPermission(kind);
    setTimeout(() => renderPermissionsGate(false), 900);
    return;
  }
  if (kind === 'notifications' && 'Notification' in window) {
    try {
      const p = await Notification.requestPermission();
      if (p === 'granted') registerWebPush().catch(() => {});
    } catch {}
  } else if (kind === 'mic' && navigator.mediaDevices) {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach(t => t.stop());
    } catch {}
  }
  renderPermissionsGate(false);
};

window.askAllPerms = async function askAllPerms() {
  if (window.ExcellenceNative && typeof window.ExcellenceNative.requestPermission === 'function') {
    window.ExcellenceNative.requestPermission('all');
    setTimeout(() => renderPermissionsGate(false), 1000);
    return;
  }
  await askSinglePerm('notifications');
  await askSinglePerm('mic');
  renderPermissionsGate(false);
};

window.finishPermGate = function finishPermGate() {
  localStorage.setItem('ce_perm_gate_done', '1');
  const ov = document.getElementById('ce-perm-gate');
  if (ov) ov.classList.remove('open');
  if (U) registerWebPush().catch(() => {});
};
window.skipPermGate = function skipPermGate() {
  _permGateSkipped = true;
  localStorage.setItem('ce_perm_gate_done', '1');
  const ov = document.getElementById('ce-perm-gate');
  if (ov) ov.classList.remove('open');
};
window.__onNativePermissionsUpdated = () => {
  const ov = document.getElementById('ce-perm-gate');
  if (ov && ov.classList.contains('open')) renderPermissionsGate(false);
};
setTimeout(() => renderPermissionsGate(false), 500);

/* ==================== MANDATORY KYC GATE (SMS + CIN) FOR EXISTING ACCOUNTS & STRICT CIN VERIFIER ==================== */
let _pendingCinPhoto = '', _pendingCinBack = '', _cinFrontSig = '', _cinBackSig = '';
function _dhashHamming(a, b) {
  if (!a || !b || a.length !== b.length) return 64;
  let dist = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) dist++;
  return dist;
}
function isValidCinClient(val) {
  const c = String(val || '').replace(/\D+/g, '');
  if (!/^\d{8}$/.test(c)) return false;
  if (new Set(c.split('')).size <= 2) return false;
  if (['12345678', '87654321', '01234567', '76543210'].includes(c)) return false;
  return true;
}
function analyzeCinCanvas(img, sideLabel) {
  const w0 = img.width || 0, h0 = img.height || 0;
  const ratio = Math.max(w0, h0) / Math.max(1, Math.min(w0, h0));
  if (Math.min(w0, h0) < 220 || Math.max(w0, h0) < 340) {
    return { ok: false, reason: `Image CIN (${sideLabel}) trop petite (${w0}×${h0}). Approchez la carte pour une photo nette.` };
  }
  if (ratio < 1.20 || ratio > 2.15) {
    return { ok: false, reason: `Format invalide pour une CIN (${sideLabel}, ratio ${ratio.toFixed(2)}). Cadrez la carte rectangulaire en entier.` };
  }
  const sw = 180, sh = Math.max(90, Math.round(180 * (h0 / Math.max(1, w0))));
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, sw, sh);
  const d = ctx.getImageData(0, 0, sw, sh).data;
  let greenPx = 0, blueSkyPx = 0, lightCardPx = 0, darkInkPx = 0, highSatPx = 0, lumSum = 0;
  const total = sw * sh;
  const lum = new Uint8Array(total);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const y = (0.299 * r + 0.587 * g + 0.114 * b) | 0;
    lum[p] = y; lumSum += y;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx > 0 ? (mx - mn) / mx : 0;
    if (g > r + 14 && g > b + 12 && g > 50) greenPx++;
    if (b > r + 24 && b > g + 10 && b > 90) blueSkyPx++;
    if (y > 120 && Math.abs(r - g) < 42 && Math.abs(g - b) < 48) lightCardPx++;
    if (y < 90) darkInkPx++;
    if (sat > 0.58 && mx > 70) highSatPx++;
  }
  // Gradient edges + Laplacian focus sharpness + horizontal text-row bands inside card core
  let edgeSum = 0, lapSum = 0, lapCnt = 0;
  const bandRows = 10;
  const bandHits = new Int32Array(bandRows);
  const x0 = Math.floor(sw * 0.08), x1 = Math.floor(sw * 0.92);
  const y0 = Math.floor(sh * 0.08), y1 = Math.floor(sh * 0.92);
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const idx = y * sw + x;
      const gx = Math.abs(lum[idx + 1] - lum[idx - 1]);
      const gy = Math.abs(lum[idx + sw] - lum[idx - sw]);
      if (gx + gy > 32) {
        edgeSum++;
        if (x >= x0 && x < x1 && y >= y0 && y < y1) {
          const bIdx = Math.min(bandRows - 1, Math.floor(((y - y0) / Math.max(1, y1 - y0)) * bandRows));
          bandHits[bIdx]++;
        }
      }
      if (x >= x0 && x < x1 && y >= y0 && y < y1) {
        const lap = Math.abs(4 * lum[idx] - lum[idx - 1] - lum[idx + 1] - lum[idx - sw] - lum[idx + sw]);
        lapSum += lap; lapCnt++;
      }
    }
  }
  const avgLum = lumSum / total;
  const greenRatio = greenPx / total;
  const blueSkyRatio = blueSkyPx / total;
  const lightRatio = lightCardPx / total;
  const darkInkRatio = darkInkPx / total;
  const highSatRatio = highSatPx / total;
  const edgeRatio = edgeSum / total;
  const sharpness = lapCnt ? (lapSum / lapCnt) : 0;
  const minHitsPerBand = Math.max(4, Math.floor((x1 - x0) * 0.04));
  let activeBands = 0;
  for (let k = 0; k < bandRows; k++) if (bandHits[k] >= minHitsPerBand) activeBands++;

  if (greenRatio > 0.18) {
    return { ok: false, reason: `Photo refusée (${sideLabel}) : végétation / arbre détecté — photographiez une vraie CIN !` };
  }
  if (blueSkyRatio > 0.42) {
    return { ok: false, reason: `Photo refusée (${sideLabel}) : ciel ou fond bleu détecté — cadrez uniquement la Carte d'Identité.` };
  }
  if (highSatRatio > 0.36) {
    return { ok: false, reason: `Photo refusée (${sideLabel}) : objet coloré / image non officielle détectée (pas une CIN).` };
  }
  if (avgLum < 65 || avgLum > 246 || lightRatio < 0.20) {
    return { ok: false, reason: `Photo refusée (${sideLabel}) : éclairage insuffisant ou surface de CIN non détectée (roche / fond sombre).` };
  }
  if (sharpness < 12.5) {
    return { ok: false, reason: `Photo refusée (${sideLabel}) : image trop floue (netteté ${sharpness.toFixed(0)}). Stabilisez l'appareil et refaites la photo.` };
  }
  if (edgeRatio < 0.045 || darkInkRatio < 0.014 || activeBands < 4) {
    return { ok: false, reason: `Photo refusée (${sideLabel}) : structure de Carte d'Identité / lignes de texte non détectées (image vide ou faux document).` };
  }
  // Compute 64-bit Perceptual Difference Hash (9x8 dHash) to reliably catch same side even if slightly tilted/re-shot!
  const dc = document.createElement('canvas'); dc.width = 9; dc.height = 8;
  const dctx = dc.getContext('2d'); dctx.drawImage(img, 0, 0, 9, 8);
  const dd = dctx.getImageData(0, 0, 9, 8).data;
  let sig = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const i1 = (row * 9 + col) * 4, i2 = (row * 9 + col + 1) * 4;
      const l1 = dd[i1] * 0.299 + dd[i1 + 1] * 0.587 + dd[i1 + 2] * 0.114;
      const l2 = dd[i2] * 0.299 + dd[i2 + 1] * 0.587 + dd[i2 + 2] * 0.114;
      sig += l1 > l2 ? '1' : '0';
    }
  }
  const score = Math.min(99, Math.max(82, Math.round(70 + Math.min(15, sharpness * 0.35) + Math.min(14, activeBands * 1.4))));
  return { ok: true, sig, score, activeBands, sharpness: Math.round(sharpness) };
}
window.pickCinPhoto = function pickCinPhoto(e, prevId, side = 'front') {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { toast('Veuillez choisir une image de la CIN', 'err'); return; }
  const sideLabel = side === 'back' ? 'Verso / Dos' : 'Recto / Face';
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const chk = analyzeCinCanvas(img, sideLabel);
      const pv = document.getElementById(prevId);
      if (!chk.ok) {
        if (side === 'back') { _pendingCinBack = ''; _cinBackSig = ''; } else { _pendingCinPhoto = ''; _cinFrontSig = ''; }
        if (pv) pv.innerHTML = `<div style="margin-top:6px;color:#ef4444;background:rgba(239,68,68,.09);border:1px solid rgba(239,68,68,.28);border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">❌ ${esc(chk.reason)}</div>`;
        toast(chk.reason, 'err');
        return;
      }
      const otherSig = side === 'back' ? _cinFrontSig : _cinBackSig;
      if (otherSig && _dhashHamming(chk.sig, otherSig) <= 10) {
        if (side === 'back') { _pendingCinBack = ''; _cinBackSig = ''; } else { _pendingCinPhoto = ''; _cinFrontSig = ''; }
        const msg = 'Recto (Face) et Verso (Dos) sont identiques ou trop similaires — photographiez bien les 2 faces différentes de la CIN !';
        if (pv) pv.innerHTML = `<div style="margin-top:6px;color:#ef4444;background:rgba(239,68,68,.09);border:1px solid rgba(239,68,68,.28);border-radius:10px;padding:8px 10px;font-size:12px;font-weight:700">❌ ${msg}</div>`;
        toast(msg, 'err');
        return;
      }
      const maxW = 960;
      const scale = img.width > maxW ? (maxW / img.width) : 1;
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * scale);
      cv.height = Math.round(img.height * scale);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      const dataUrl = cv.toDataURL('image/jpeg', 0.80);
      if (side === 'back') { _pendingCinBack = dataUrl; _cinBackSig = chk.sig; }
      else { _pendingCinPhoto = dataUrl; _cinFrontSig = chk.sig; }
      if (pv) pv.innerHTML = `<div style="margin-top:8px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><img src="${dataUrl}" style="height:56px;border-radius:8px;border:2px solid #16a34a"><div><span class="chip ok">✅ CIN ${sideLabel} vérifiée (${chk.score}%)</span><div style="font-size:11px;color:var(--muted);margin-top:3px">Format carte OK · Netteté OK · Texte détecté</div></div></div>`;
      toast(`CIN ${sideLabel} vérifiée (${chk.score}%) ✅`);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
};

window.viewUserCinPhoto = async function viewUserCinPhoto(uid) {
  try {
    const d = await api('admin/users/' + uid + '/cin-photo');
    openFloatWindow(`Carte d'Identité — ${d.name || ''}`, `
      <div style="text-align:center">
        <div style="font-size:14px;margin-bottom:12px">Numéro CIN : <b>${esc(d.cin || '—')}</b> · <span class="chip ${d.cin_status === 'approved' ? 'ok' : (d.cin_status === 'rejected' ? 'bad' : 'gold')}">${esc(d.cin_status || 'En attente')}</span></div>
        <div class="grid-2" style="gap:12px;margin-bottom:14px">
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:6px">Recto (Wejh)</div>
            ${d.photo && safeUrl(d.photo) ? `<img src="${esc(safeUrl(d.photo))}" style="width:100%;max-height:42vh;object-fit:contain;border-radius:12px;border:1px solid var(--line)">` : '<p style="color:var(--muted)">Non fourni</p>'}
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:6px">Verso (9fee)</div>
            ${d.photo_back && safeUrl(d.photo_back) ? `<img src="${esc(safeUrl(d.photo_back))}" style="width:100%;max-height:42vh;object-fit:contain;border-radius:12px;border:1px solid var(--line)">` : '<p style="color:var(--muted)">Non fourni</p>'}
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="btn ok sm" onclick="reviewUserCin(${jse(uid)},'approved')">✅ Approuver CIN</button>
          <button type="button" class="btn bad sm" onclick="reviewUserCin(${jse(uid)},'rejected')">❌ Rejeter (redemander)</button>
        </div>
      </div>`, 'md');
  } catch (e) {
    toast(e?.message || 'Impossible de charger la CIN', 'err');
  }
};
window.reviewUserCin = async function reviewUserCin(uid, status) {
  await mut(() => api('admin/users/' + uid + '/cin-review', 'POST', { status }), status === 'approved' ? 'CIN approuvée !' : 'CIN rejetée — l\'utilisateur devra la reprendre');
  closeModal();
};
window.deleteAdminUser = async function deleteAdminUser(uid, name) {
  if (!confirm(`Supprimer définitivement le compte ${name} ?`)) return;
  await mut(() => api('admin/users/' + uid, 'DELETE'), `Compte ${name} supprimé.`);
};
window.saveSheetsWebhook = async function saveSheetsWebhook(e) {
  const o = fd(e);
  S = await api('site', 'PUT', { sheets_webhook_url: o.sheets_webhook_url || '' });
  toast('Auto-Sync Google Sheets enregistré !');
  renderAdmin();
};
window.previewAutoSheet = async function previewAutoSheet(cat) {
  const d = await api('admin/sheets');
  const sh = (d.sheets || []).find(s => s.id === cat);
  if (!sh) return;
  openFloatWindow(`${sh.icon} ${sh.title} (${sh.count} lignes)`, `
    <div style="margin-bottom:10px;display:flex;justify-content:flex-end">
      <a class="btn sm ok" href="/api/admin/sheets/export?cat=${encodeURIComponent(sh.id)}" download>📥 Télécharger CSV</a>
    </div>
    <div class="tbl"><table>
      <tr>${sh.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>
      ${sh.preview.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${sh.cols.length}" style="color:var(--muted)">Aucune donnée encore.</td></tr>`}
    </table></div>`, 'md');
};

window.renderMandatoryKycGate = function renderMandatoryKycGate() {
  let ov = document.getElementById('ce-kyc-gate');
  if (!U || !U.needs_kyc) {
    if (ov) ov.classList.remove('open');
    return;
  }
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'ce-kyc-gate';
    document.body.appendChild(ov);
  }
  _pendingCinPhoto = ''; _pendingCinBack = ''; _cinFrontSig = ''; _cinBackSig = '';
  const needSms = !U.phone_verified && (S?.require_phone_verify !== false);
  const phoneLocked = !!(U.phone_verified && U.phone);
  ov.innerHTML = `
    <div class="perm-box" style="max-width:460px;text-align:left;margin:auto">
      <div style="text-align:center">
        <img src="/img/logo.jpg" class="lock-logo" alt="Logo">
        <div class="lock-badge">VÉRIFICATION OBLIGATOIRE · CIN RECTO + VERSO</div>
        <h3>Confirmez votre identité réelle</h3>
        <p class="perm-sub">${U.cin_status === 'rejected' ? '<b style="color:#fca5a5">⚠️ Votre précédente photo a été rejetée.</b> Reprenez des photos nettes de votre vraie CIN (Recto & Verso).' : (needSms ? 'Vérifiez votre numéro par SMS et photographiez votre <b>vraie Carte d\'Identité (Wejh & 9fee)</b>. Tout document faux/objet est rejeté automatiquement.' : 'Complétez votre numéro de téléphone réel et photographiez votre <b>vraie Carte d\'Identité (Recto & Verso)</b>.')}</p>
      </div>
      <form class="form-grid" style="grid-template-columns:1fr" onsubmit="submitMandatoryKyc(event)">
        ${needSms
          ? verifyFieldHtml('phone', 'kyc', 'phone', 'Téléphone réel * (vérification SMS obligatoire)', U.phone || '', '+216 21 312 947')
          : phoneLocked
            ? `<div class="field"><label>Téléphone vérifié</label><input name="phone" value="${esc(U.phone || '')}" readonly style="opacity:.8"></div>`
            : `<div class="field"><label>Téléphone réel *</label><input type="tel" name="phone" required value="${esc(U.phone || '')}" placeholder="+216 21 312 947"></div>`}
        <div class="field"><label>Numéro Carte d'Identité (CIN — 8 chiffres) *</label><input name="cin" required maxlength="8" inputmode="numeric" value="${esc(U.cin || '')}" placeholder="Ex: 09123456"></div>
        <div class="field">
          <label>1. Photo CIN Recto (Wejh) *</label>
          <label class="att-dropzone">${IC.img} <span>Photographier / choisir CIN Recto (Wejh)</span><input type="file" accept="image/*" onchange="pickCinPhoto(event,'kyc-cin-prev','front')" style="display:none"></label>
          <div id="kyc-cin-prev">${U.has_cin_photo && U.cin_status !== 'rejected' ? '<span class="chip ok" style="margin-top:6px">✓ Recto déjà enregistré</span>' : ''}</div>
        </div>
        <div class="field">
          <label>2. Photo CIN Verso (9fee) *</label>
          <label class="att-dropzone">${IC.img} <span>Photographier / choisir CIN Verso (9fee)</span><input type="file" accept="image/*" onchange="pickCinPhoto(event,'kyc-cin-back-prev','back')" style="display:none"></label>
          <div id="kyc-cin-back-prev">${U.has_cin_back && U.cin_status !== 'rejected' ? '<span class="chip ok" style="margin-top:6px">✓ Verso déjà enregistré</span>' : ''}</div>
        </div>
        <button class="btn ok lg" style="width:100%">✅ Valider mon identité (Recto + Verso)</button>
      </form>
      <div style="text-align:center;margin-top:12px">
        <button type="button" class="lock-logout-btn" onclick="doLogout()">Se déconnecter</button>
      </div>
    </div>`;
  ov.classList.add('open');
};

window.submitMandatoryKyc = async function submitMandatoryKyc(e) {
  e.preventDefault();
  const o = Object.fromEntries(new FormData(e.target));
  const rawPhone = String(o.phone || U?.phone || '').trim();
  if (!isValidPhoneClient(rawPhone)) {
    toast('Numéro de téléphone réel obligatoire (ex: +216 21 312 947 ou 8 chiffres valides)', 'err');
    return;
  }
  const needSms = !U?.phone_verified && (S?.require_phone_verify !== false);
  if (needSms && !isVerifiedFor('phone', rawPhone)) {
    toast('Veuillez vérifier votre numéro par SMS (bouton Vérifier)', 'err');
    return;
  }
  const cleanCin = String(o.cin || '').replace(/\D+/g, '');
  if (!isValidCinClient(cleanCin)) {
    toast("Numéro CIN invalide (8 chiffres réels requis, ex: 09123456)", 'err');
    return;
  }
  if (!_pendingCinPhoto && !(U?.has_cin_photo && U?.cin_status !== 'rejected')) {
    toast("Photo CIN Recto (Wejh) obligatoire et vérifiée", 'err');
    return;
  }
  if (!_pendingCinBack && !(U?.has_cin_back && U?.cin_status !== 'rejected')) {
    toast("Photo CIN Verso (9fee) obligatoire et vérifiée", 'err');
    return;
  }
  const btn = e.target.querySelector('button[type="submit"], button:not([type])');
  if (btn) { btn.disabled = true; btn.textContent = 'Vérification…'; }
  try {
    const res = await api('account/verify-identity', 'POST', {
      phone: rawPhone,
      phone_verify_token: VERIFY_STATE.phone.token,
      cin: cleanCin,
      cin_photo: _pendingCinPhoto,
      cin_photo_back: _pendingCinBack,
    });
    U = res.user;
    _pendingCinPhoto = ''; _pendingCinBack = ''; _cinFrontSig = ''; _cinBackSig = '';
    resetVerifyState();
    renderMandatoryKycGate();
    renderNav();
    toast('✅ Identité (CIN Recto + Verso) vérifiée avec succès !');
    route();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '✅ Valider mon identité (Recto + Verso)'; }
  }
};
setTimeout(() => renderMandatoryKycGate(), 1100);

/* ==================== ADMIN STUDENT AUTO-ACCOUNT, PASSWORD REVEAL, PAYMENT SUSPENSION GATE & CLASS GROUP CHAT ==================== */
window.toggleRevealPw = function toggleRevealPw(uid) {
  const el = document.getElementById('pw-u-' + uid);
  if (!el) return;
  const shown = el.dataset.shown === '1';
  el.textContent = shown ? '••••••••' : el.dataset.pw;
  el.dataset.shown = shown ? '0' : '1';
};

let _addingStudentBusy = false;
window.addStudentAdmin = async function addStudentAdmin(e) {
  const o = fd(e);
  if (_addingStudentBusy) return;
  if (!isValidPhoneClient(o.tel)) {
    toast("Numéro de téléphone réel obligatoire (ex: +216 21 312 947)", 'err');
    return;
  }
  const needSms = S?.require_phone_verify !== false;
  if (needSms && !isVerifiedFor('phone', o.tel)) {
    toast("Veuillez vérifier le numéro de téléphone par SMS (bouton Vérifier) avant d'ajouter l'élève !", 'err');
    return;
  }
  const cleanCin = String(o.cin || '').replace(/\D+/g, '');
  if (!isValidCinClient(cleanCin)) {
    toast("Numéro CIN réel obligatoire (8 chiffres valides, ex: 09123456)", 'err');
    return;
  }
  if (!_pendingCinPhoto) {
    toast("Photo CIN Recto (Face / Wejh) obligatoire et vérifiée !", 'err');
    return;
  }
  if (!_pendingCinBack) {
    toast("Photo CIN Verso (Dos / 9fee) obligatoire et vérifiée !", 'err');
    return;
  }
  if (_cinFrontSig && _cinBackSig && _dhashHamming(_cinFrontSig, _cinBackSig) <= 10) {
    toast("Recto (Face) et Verso (Dos) doivent être deux faces différentes !", 'err');
    return;
  }
  const form = e.target;
  const btn = form ? form.querySelector('button[type="submit"], button:not([type])') : null;
  const origTxt = btn ? btn.textContent : '';
  _addingStudentBusy = true;
  if (btn) { btn.disabled = true; btn.textContent = 'Vérification SMS & CIN…'; }
  try {
    const res = await api('c/students', 'POST', {
      ...o,
      cin: cleanCin,
      cin_photo: _pendingCinPhoto,
      cin_photo_back: _pendingCinBack,
      phone_verify_token: VERIFY_STATE.phone.token,
    });
    _pendingCinPhoto = ''; _pendingCinBack = ''; _cinFrontSig = ''; _cinBackSig = '';
    resetVerifyState();
    if (form) form.reset();
    await loadAll();
    renderAdmin();
    if (res.created_account) {
      const ca = res.created_account;
      const clipTxt = `Centre l'Excellence\nIdentifiant : ${ca.email}\nMot de passe : ${ca.password}${ca.referral_code ? `\nCode Parrainage : ${ca.referral_code}` : ''}`;
      const discHtml = (ca.discounts && ca.discounts.length)
        ? `<div style="margin-top:6px"><span class="chip ok">🏷️ ${esc(ca.discounts.join(' + '))}</span></div>` : '';
      openFloatWindow('✅ Élève inscrit & CIN vérifiée', `
        <div style="text-align:center">
          <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-bottom:10px">
            <span class="chip ok">Inscription N° E${String(ca.enroll_num || 1).padStart(3, '0')}</span>
            <span class="chip ok">🪪 CIN Recto + Verso vérifiée</span>
          </div>
          <p style="color:var(--muted);font-size:13px;margin:0 0 14px">Remettez ces identifiants à l'élève / parent :</p>
          <div style="background:rgba(37,99,235,.08);border:1px solid rgba(37,99,235,.25);border-radius:14px;padding:14px;text-align:left;font-size:14px;line-height:1.8;margin-bottom:14px">
            <div>🆔 Identifiant : <b>${esc(ca.email)}</b></div>
            <div>🔑 Mot de passe : <b style="color:var(--brand);font-family:monospace;font-size:15px">${esc(ca.password)}</b></div>
            ${ca.referral_code ? `<div>🎁 Code Parrainage : <b style="color:#b45309;font-family:monospace">${esc(ca.referral_code)}</b></div>` : ''}
            ${discHtml}
          </div>
          <button type="button" class="btn brand lg" style="width:100%" onclick="copyText(${jse(clipTxt)},'Identifiants copiés !')">📋 Copier les identifiants</button>
        </div>`, 'sm');
    } else {
      toast('Élève ajouté avec succès');
    }
  } finally {
    _addingStudentBusy = false;
    if (btn) { btn.disabled = false; btn.textContent = origTxt || "✅ Vérifier CIN & Ajouter l'Élève"; }
  }
};

window.requestCardPayment = async function requestCardPayment(method = 'Carte Bancaire') {
  try {
    const r = await api('payment/card-request', 'POST', { method });
    toast(r.message || 'Demande envoyée !');
  } catch (e) {
    toast(e?.message || 'Erreur', 'err');
  }
};

window.renderPaymentSuspendGate = function renderPaymentSuspendGate() {
  let ov = document.getElementById('ce-pay-suspend-gate');
  if (!U || U.role !== 'client' || !U.payment_suspended) {
    if (ov) ov.classList.remove('open');
    return;
  }
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'ce-pay-suspend-gate';
    document.body.appendChild(ov);
  }
  ov.innerHTML = `
    <div class="perm-box" style="max-width:440px;border-color:rgba(239,68,68,.55)">
      <img src="/img/logo.jpg" class="lock-logo" alt="Logo">
      <div class="lock-badge" style="background:rgba(239,68,68,.2);color:#fca5a5;border-color:rgba(239,68,68,.45)">🚫 COMPTE SUSPENDU</div>
      <h3>Paiement en retard (+3 jours)</h3>
      <p class="perm-sub">Votre accès à l'application (emploi du temps, chat, groupes, examens, jeux) est temporairement suspendu jusqu'au règlement de votre solde.</p>
      <div style="background:rgba(239,68,68,.14);border:1px solid rgba(248,113,113,.35);border-radius:14px;padding:14px;margin-bottom:16px">
        <div style="font-size:12px;color:#fecaca;text-transform:uppercase;font-weight:700">Montant à régler</div>
        <div style="font-size:28px;font-weight:900;color:#fff;margin:4px 0">${fmt(U.payment_credit || 0)}</div>
        <div style="font-size:12.5px;color:#fecaca">Échéance dépassée : <b>${esc(U.payment_deadline || '')}</b></div>
      </div>
      <div style="display:grid;gap:10px">
        <button type="button" class="btn brand lg" style="width:100%" onclick="requestCardPayment('Carte Bancaire')">💳 Payer par Carte Bancaire</button>
        <button type="button" class="btn ok lg" style="width:100%" onclick="requestCardPayment('Espèces')">💵 Régler en Espèces au centre</button>
      </div>
      <button type="button" class="lock-logout-btn" style="margin-top:14px" onclick="doLogout()">Se déconnecter</button>
    </div>`;
  ov.classList.add('open');
};
setTimeout(() => renderPaymentSuspendGate(), 1050);

let _activeGroupId = '', _groupCache = null;
window.openClassGroupsModal = async function openClassGroupsModal(gid = '') {
  if (!U) { toast('Connectez-vous pour accéder aux groupes', 'err'); return; }
  openFloatWindow('👥 Groupes de Classe', '<p style="text-align:center;color:var(--muted);padding:30px">Chargement des groupes…</p>', 'md');
  try {
    const d = await api('groups');
    _groupCache = d;
    const grps = d.groups || [];
    if (!grps.length) {
      openFloatWindow('👥 Groupes de Classe', '<div style="text-align:center;padding:24px;color:var(--muted)">Aucun groupe de classe assigné pour le moment.<br>Les groupes sont créés automatiquement selon le niveau et le groupe des élèves.</div>', 'sm');
      return;
    }
    _activeGroupId = (gid && grps.some(g => g.id === gid)) ? gid : (_activeGroupId && grps.some(g => g.id === _activeGroupId) ? _activeGroupId : grps[0].id);
    renderClassGroupBody();
  } catch (e) {
    openFloatWindow('👥 Groupes de Classe', `<p style="text-align:center;color:var(--bad);padding:20px">${esc(e?.message || 'Accès refusé')}</p>`, 'sm');
  }
};

function renderClassGroupBody() {
  if (!_groupCache) return;
  const grps = _groupCache.groups || [];
  const active = grps.find(g => g.id === _activeGroupId) || grps[0];
  const msgs = (_groupCache.messages || {})[active.id] || [];
  openFloatWindow(`👥 Groupe : ${active.label}`, `
    ${U?.role !== 'admin' ? `<div class="pills" style="margin-bottom:10px">
      <button type="button" onclick="openChat()">💬 Chat Privé</button>
      <button type="button" class="on" onclick="openClassGroupsModal()">👥 Groupes de Classe</button>
    </div>` : ''}
    <div class="pills" style="margin-bottom:10px;overflow-x:auto;flex-wrap:nowrap">
      ${grps.map(g => `<button type="button" class="${g.id === active.id ? 'on' : ''}" onclick="_activeGroupId=${jse(g.id)};renderClassGroupBody()">👥 ${esc(g.label)} (${g.member_count})</button>`).join('')}
    </div>
    <div style="font-size:11.5px;color:var(--muted);margin-bottom:8px">
      Membres : ${active.members.slice(0, 10).map(m => `<span class="chip ${m.role === 'prof' ? 'gold' : (m.role === 'admin' ? 'brand' : 'gray')}" style="font-size:10.5px;padding:2px 7px;margin:2px">${esc(m.name)}</span>`).join('')}
    </div>
    <div class="chat-box" style="height:360px">
      <div class="chat-msgs" id="grp-chat-msgs">
        ${msgs.map(m => {
          const mine = m.sender_id === U?.id;
          return `<div class="bubble ${mine ? 'me' : 'them'}">
            <div style="font-size:11px;font-weight:800;opacity:.85;margin-bottom:2px">${esc(m.sender_name)}</div>
            ${m.text ? `<div>${esc(m.text)}</div>` : ''}
            ${m.attachment ? renderAttachmentHtml(m.attachment) : ''}
            <span class="meta">${esc((m.at || '').slice(11, 16))}</span>
          </div>`;
        }).join('') || '<p style="text-align:center;color:var(--muted);margin:auto">Bienvenue dans le groupe <b>' + esc(active.label) + '</b> ! Écrivez le premier message.</p>'}
      </div>
      <form class="chat-form" onsubmit="sendClassGroupMsg(event,${jse(active.id)})">
        <input name="text" required placeholder="Message au groupe ${esc(active.label)}..." autocomplete="off">
        <button class="btn brand sm">${IC.send}</button>
      </form>
    </div>`, 'md');
  const box = document.getElementById('grp-chat-msgs');
  if (box) box.scrollTop = box.scrollHeight;
}

window.sendClassGroupMsg = async function sendClassGroupMsg(e, gid) {
  e.preventDefault();
  const inp = e.target.querySelector('input[name="text"]');
  const text = (inp?.value || '').trim();
  if (!text) return;
  inp.value = '';
  const msg = await api('groups/' + gid + '/msg', 'POST', { text });
  if (_groupCache) {
    _groupCache.messages[gid] = (_groupCache.messages[gid] || []).concat([msg]);
    renderClassGroupBody();
  }
};
