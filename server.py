"""Centre l'Excellence - Modern Web App Server (Python stdlib + SQLite, local & Vercel ready)."""
import base64, hashlib, hmac, json, mimetypes, os, re, secrets, smtplib, sqlite3, ssl, threading, time, traceback, urllib.error, urllib.parse, urllib.request, uuid
from concurrent.futures import ThreadPoolExecutor, wait as futures_wait
from datetime import date, datetime, timedelta, timezone
from email.message import EmailMessage
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse
import http.client
try:
    from pywebpush import webpush, WebPushException
    from py_vapid import Vapid
    HAS_WEBPUSH = True
except Exception:
    HAS_WEBPUSH = False
try:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    HAS_CRYPTO = True
except Exception:
    HAS_CRYPTO = False

VAPID_PUBLIC_KEY = os.environ.get('VAPID_PUBLIC_KEY', 'BGjZ_0rJZ78q7Doj82EoYlHFPLACe8F1Vugy7Oy70YW2HCRW2Np7wjxVoZo-MeIb8p2EmKS2drpQtqPiM0GYK6w')
VAPID_PRIVATE_KEY = os.environ.get('VAPID_PRIVATE_KEY', 'U9yUE5PoZOILh0H603btLN3ogfcrDoO8f27YxC2Ew_M')
_VAPID_OBJ = None
if HAS_WEBPUSH and VAPID_PRIVATE_KEY:
    try:
        _VAPID_OBJ = Vapid.from_raw(VAPID_PRIVATE_KEY.encode())
    except Exception as _ve:
        print('VAPID INIT ERR:', _ve)
        _VAPID_OBJ = None

BASE = os.path.dirname(os.path.abspath(__file__))
IS_VERCEL = bool(os.environ.get('VERCEL'))
STATIC = os.path.join(BASE, 'public') if os.path.isdir(os.path.join(BASE, 'public')) else os.path.join(BASE, 'static')
UPLOADS = '/tmp/uploads' if IS_VERCEL else os.path.join(STATIC, 'uploads')
os.makedirs(UPLOADS, exist_ok=True)
DB_PATH = '/tmp/data.db' if IS_VERCEL else os.path.join(BASE, 'data.db')
PORT = int(os.environ.get('PORT', 8000))
HOST = os.environ.get('HOST', '0.0.0.0')
SECRET = os.environ.get('SESSION_SECRET', 'ce-excellence-2026-hmac-key-v2').encode()
KINDS = ['students', 'teachers', 'sessions', 'products', 'orders', 'registrations', 'invoices', 'payments', 'expenses', 'messages', 'claims', 'chats', 'timetable', 'session_requests', 'group_chats', 'audit_logs', 'promos', 'referrals', 'courses']

SUPABASE_URL = os.environ.get('SUPABASE_URL', 'https://abrwmnapsrqrncojhwmt.supabase.co').rstrip('/')
SUPABASE_KEY = os.environ.get('SUPABASE_KEY', 'sb_publishable_DgrwhhhERAYeSfOxCjqDxA_R7kXQSam')
SUPABASE_RPC_SECRET = os.environ.get('SUPABASE_RPC_SECRET', 'ce_sb_9f4a8e2c7d1b6035a9e4c8f2b1d7e6034a5c9b2e8f1d4a7c')
USE_SUPABASE = bool(SUPABASE_URL and SUPABASE_KEY and SUPABASE_RPC_SECRET and (IS_VERCEL or os.environ.get('USE_SUPABASE') == '1'))
DATA_ENC_KEY = hashlib.sha256((os.environ.get('DATA_ENCRYPTION_KEY') or (SUPABASE_RPC_SECRET + '::ce-aes256-v1')).encode()).digest()
_AESGCM = AESGCM(DATA_ENC_KEY) if HAS_CRYPTO else None


def enc_text(plain):
    s = '' if plain is None else str(plain)
    if not s or not _AESGCM:
        return s
    if s.startswith('enc:v1:'):
        return s
    nonce = os.urandom(12)
    ct = _AESGCM.encrypt(nonce, s.encode('utf-8'), None)
    return 'enc:v1:' + base64.urlsafe_b64encode(nonce + ct).decode('ascii')


def dec_text(val):
    if val is None:
        return ''
    s = str(val)
    if not s.startswith('enc:v1:') or not _AESGCM:
        return s
    try:
        raw = base64.urlsafe_b64decode(s[7:].encode('ascii'))
        return _AESGCM.decrypt(raw[:12], raw[12:], None).decode('utf-8')
    except Exception:
        return ''


def enc_doc(doc):
    raw_json = json.dumps(doc, separators=(',', ':'), ensure_ascii=False)
    if not _AESGCM:
        return raw_json
    return json.dumps({'_enc': enc_text(raw_json)}, separators=(',', ':'))


def dec_doc(raw):
    if raw is None:
        return {}
    obj = json.loads(raw) if isinstance(raw, str) else raw
    if isinstance(obj, dict) and '_enc' in obj and len(obj) == 1:
        pt = dec_text(obj['_enc'])
        return json.loads(pt) if pt else {}
    return obj if isinstance(obj, dict) else {}


class _PgCursor:
    def __init__(self, rows):
        self._rows = rows or []

    def fetchone(self):
        return self._rows[0] if self._rows else None

    def fetchall(self):
        return list(self._rows)

    def __iter__(self):
        return iter(self._rows)


class SupabaseDB:
    """Drop-in sqlite3-compatible adapter backed by Supabase Postgres (keep-alive HTTPS + ce_exec RPC)."""

    _UPSERT_META = {
        'docs': ('kind,id', ['kind', 'id', 'json']),
        'settings': ('k', ['k', 'v']),
        'users': ('id', ['id', 'email', 'name', 'role', 'teacher_id', 'salt', 'hash', 'blocked', 'phone', 'is_owner', 'phone_verified', 'cin', 'cin_photo', 'contact_email', 'pw_enc', 'cin_photo_back', 'cin_status', 'avatar']),
        'notifications': ('id', ['id', 'user_id', 'role', 'title', 'body', 'link', 'read', 'created_at']),
        'presence': ('sid', ['sid', 'user_id', 'name', 'email', 'role', 'page', 'device', 'last_seen']),
        'reset_codes': ('email', ['email', 'code', 'exp']),
        'verify_codes': ('target', ['target', 'kind', 'code', 'exp']),
        'push_subs': ('endpoint', ['user_id', 'role', 'endpoint', 'sub_json', 'updated']),
        'fcm_tokens': ('token', ['user_id', 'role', 'token', 'updated']),
    }

    def __init__(self):
        p = urlparse(SUPABASE_URL)
        self._host = p.netloc
        self._conn = None

    def close_conn(self):
        if self._conn is not None:
            try:
                self._conn.close()
            except Exception:
                pass
            self._conn = None

    def _get_conn(self):
        if self._conn is None:
            self._conn = http.client.HTTPSConnection(self._host, timeout=8)
        return self._conn

    def _translate(self, sql, params):
        s = sql.strip()
        s = s.replace(', rowid DESC', '').replace('ORDER BY rowid', 'ORDER BY id')
        if s.upper().startswith('INSERT OR IGNORE INTO '):
            s = 'INSERT INTO ' + s[22:] + ' ON CONFLICT DO NOTHING'
        elif s.upper().startswith('INSERT OR REPLACE INTO '):
            rest = s[23:]
            m = re.match(r'^(\w+)\s*(\([^)]*\))?\s*VALUES\s*(\(.*\))$', rest, re.S | re.I)
            if m:
                tbl = m.group(1).lower()
                cols_part = m.group(2)
                vals_part = m.group(3)
                pk, all_cols = self._UPSERT_META[tbl]
                pk_set = set(pk.split(','))
                if cols_part:
                    used_cols = [c.strip() for c in cols_part.strip('()').split(',') if c.strip()]
                    cols_sql = cols_part
                else:
                    used_cols = list(all_cols)
                    cols_sql = '(' + ','.join(all_cols) + ')'
                upd_cols = [c for c in used_cols if c not in pk_set]
                if upd_cols:
                    upd = ', '.join(f'{c}=EXCLUDED.{c}' for c in upd_cols)
                    s = f'INSERT INTO {tbl}{cols_sql} VALUES{vals_part} ON CONFLICT({pk}) DO UPDATE SET {upd}'
                else:
                    s = f'INSERT INTO {tbl}{cols_sql} VALUES{vals_part} ON CONFLICT({pk}) DO NOTHING'
        out = []
        idx = 0
        p_list = list(params or ())
        out_params = []
        for ch in s:
            if ch == '?':
                val = p_list[idx]
                idx += 1
                if isinstance(val, bool):
                    out.append(f'${idx}::integer')
                    out_params.append('1' if val else '0')
                elif isinstance(val, int):
                    out.append(f'${idx}::integer')
                    out_params.append(str(val))
                elif isinstance(val, float):
                    out.append(f'${idx}::double precision')
                    out_params.append(repr(val))
                elif val is None:
                    out.append(f'${idx}')
                    out_params.append(None)
                else:
                    out.append(f'${idx}')
                    out_params.append(str(val))
            else:
                out.append(ch)
        return ''.join(out), out_params

    def execute(self, sql, params=()):
        pg_sql, pg_params = self._translate(sql, params)
        body = json.dumps({'p_secret': SUPABASE_RPC_SECRET, 'p_sql': pg_sql, 'p_params': pg_params}).encode()
        hdrs = {
            'apikey': SUPABASE_KEY,
            'Authorization': f'Bearer {SUPABASE_KEY}',
            'Content-Type': 'application/json',
            'Connection': 'keep-alive',
        }
        for attempt in range(2):
            try:
                conn = self._get_conn()
                conn.request('POST', '/rest/v1/rpc/ce_exec', body=body, headers=hdrs)
                resp = conn.getresponse()
                raw = resp.read().decode('utf-8', 'ignore')
                if resp.status >= 400:
                    print('SUPABASE SQL ERR:', resp.status, pg_sql[:120], raw[:300])
                    raise RuntimeError(f'Supabase SQL error {resp.status}: {raw[:300]}')
                rows = json.loads(raw or '[]')
                return _PgCursor(rows if isinstance(rows, list) else [])
            except (http.client.HTTPException, OSError):
                try:
                    if self._conn:
                        self._conn.close()
                except Exception:
                    pass
                self._conn = None
                if attempt == 1:
                    raise

    def rpc(self, fn_name, payload):
        body = json.dumps({'p_secret': SUPABASE_RPC_SECRET, **payload}).encode()
        hdrs = {
            'apikey': SUPABASE_KEY,
            'Authorization': f'Bearer {SUPABASE_KEY}',
            'Content-Type': 'application/json',
            'Connection': 'keep-alive',
        }
        for attempt in range(2):
            try:
                conn = self._get_conn()
                conn.request('POST', f'/rest/v1/rpc/{fn_name}', body=body, headers=hdrs)
                resp = conn.getresponse()
                raw = resp.read().decode('utf-8', 'ignore')
                if resp.status >= 400:
                    print('SUPABASE RPC ERR:', fn_name, resp.status, raw[:300])
                    raise RuntimeError(f'Supabase RPC error {resp.status}: {raw[:300]}')
                return json.loads(raw or '{}')
            except (http.client.HTTPException, OSError):
                self.close_conn()
                if attempt == 1:
                    raise

    def executescript(self, _script):
        return None

    def commit(self):
        return None


lock = threading.Lock()
if USE_SUPABASE:
    db = SupabaseDB()
else:
    db = sqlite3.connect(DB_PATH, check_same_thread=False)
    db.row_factory = sqlite3.Row

DEFAULT_SITE = {
    'name': "Centre l'Excellence",
    'slogan': "L'accompagnement scolaire d'élite pour révéler le potentiel de chaque élève.",
    'address': 'Avenue Habib Bourguiba, Tunis',
    'phone': '+216 71 245 800',
    'whatsapp': '21671245800',
    'email': 'contact@excellence.tn',
    'facebook': 'https://facebook.com',
    'instagram': 'https://instagram.com',
    'hours': 'Lun–Sam : 08h00 – 20h00',
    'map': 'Avenue Habib Bourguiba, Tunis',
    'about': "Centre l'Excellence réunit des professeurs agrégés et expérimentés, des groupes réduits (max 12 élèves), un suivi rigoureux des absences en temps réel et une bibliothèque complète de manuels et packs de révision conformes aux programmes officiels tunisiens.",
    'hero_image': '/img/hero.jpg',
    'rooms_count': 5,
    'rooms': ['Salle 1', 'Salle 2', 'Salle 3', 'Labo Physique', 'Grande Salle'],
    'ringtone': 'marimba',
    'subject_colors': {
        'Mathématiques': '#2563eb',
        'Physique-Chimie': '#0891b2',
        'Physique': '#0891b2',
        'Chimie': '#0d9488',
        'Français': '#9333ea',
        'Anglais': '#db2777',
        'SVT': '#16a34a',
        'Bac Blanc': '#d97706',
    },
    'level_colors': {
        '7ème': '#6366f1',
        '8ème': '#8b5cf6',
        '9ème': '#a855f7',
        '1ère secondaire': '#0284c7',
        '2ème Sciences': '#0d9488',
        '3ème Sciences': '#d97706',
        'Bac Maths': '#dc2626',
        'Bac Sciences': '#e11d48',
        'Baccalauréat': '#b91c1c',
    },
    'branch_subjects': {
        '1ère Primaire': ['Éveil / Soutien Primaire', 'Mathématiques', 'Arabe', 'Français'],
        '2ème Primaire': ['Éveil / Soutien Primaire', 'Mathématiques', 'Arabe', 'Français'],
        '3ème Primaire': ['Éveil / Soutien Primaire', 'Mathématiques', 'Arabe', 'Français', 'Anglais'],
        '4ème Primaire': ['Éveil / Soutien Primaire', 'Mathématiques', 'Arabe', 'Français', 'Anglais'],
        '5ème Primaire': ['Éveil / Soutien Primaire', 'Mathématiques', 'Arabe', 'Français', 'Anglais'],
        '6ème Primaire': ['Éveil / Soutien Primaire', 'Mathématiques', 'Arabe', 'Français', 'Anglais'],
        '7ème Année': ['Mathématiques', 'Physique-Chimie', 'Sciences (SVT)', 'Informatique', 'Arabe', 'Français', 'Anglais'],
        '8ème Année': ['Mathématiques', 'Physique-Chimie', 'Sciences (SVT)', 'Informatique', 'Arabe', 'Français', 'Anglais'],
        '9ème Année': ['Mathématiques', 'Physique-Chimie', 'Sciences (SVT)', 'Informatique', 'Arabe', 'Français', 'Anglais'],
        '1ère Secondaire': ['Mathématiques', 'Physique-Chimie', 'Sciences (SVT)', 'Informatique', 'Arabe', 'Français', 'Anglais'],
        '2ème Secondaire': ['Mathématiques', 'Physique-Chimie', 'Sciences (SVT)', 'Informatique', 'Économie & Gestion', 'Technique', 'Français', 'Anglais'],
        '3ème Secondaire': ['Mathématiques', 'Physique-Chimie', 'Sciences (SVT)', 'Informatique', 'Économie & Gestion', 'Technique', 'Français', 'Anglais'],
        'Bac Maths': ['Mathématiques', 'Physique-Chimie', 'Sciences (SVT)', 'Informatique', 'Philosophie', 'Français', 'Anglais'],
        'Bac Sciences Exp.': ['Sciences (SVT)', 'Physique-Chimie', 'Mathématiques', 'Informatique', 'Philosophie', 'Français', 'Anglais'],
        'Bac Technique': ['Technique', 'Mathématiques', 'Physique-Chimie', 'Informatique', 'Philosophie', 'Français', 'Anglais'],
        'Bac Éco & Gestion': ['Économie & Gestion', 'Mathématiques', 'Histoire-Géo', 'Informatique', 'Philosophie', 'Français', 'Anglais'],
        'Bac Informatique': ['Informatique', 'Mathématiques', 'Physique-Chimie', 'Philosophie', 'Français', 'Anglais'],
        'Bac Lettres': ['Arabe', 'Philosophie', 'Histoire-Géo', 'Français', 'Anglais', 'Allemand', 'Espagnol', 'Italien'],
        'Langues — Débutant': ['Français', 'Anglais', 'Allemand', 'Espagnol', 'Italien', 'Arabe'],
        'Langues — Intermédiaire': ['Français', 'Anglais', 'Allemand', 'Espagnol', 'Italien', 'Arabe'],
        'Langues — Avancé': ['Français', 'Anglais', 'Allemand', 'Espagnol', 'Italien', 'Arabe'],
    },
}

DEFAULT_PRODUCTS = [
    {
        'title': 'Manuel Maths 3ème — Cours & Exercices Corrigés',
        'category': 'Mathématiques',
        'level': '3ème Secondaire',
        'price': 18.0,
        'stock': 20,
        'image': '/img/book-maths.jpg',
        'description': 'Programme officiel complet de 3ème secondaire : résumés de cours illustrés, 180 exercices progressifs avec corrigés détaillés et 12 devoirs de synthèse types.',
    },
    {
        'title': "Cahier d'Exercices Physique-Chimie",
        'category': 'Physique-Chimie',
        'level': '2ème & 3ème',
        'price': 12.5,
        'stock': 30,
        'image': '/img/book-physique.jpg',
        'description': 'Fiches méthodes claires, schémas d’expériences et séries d’exercices ciblés sur la mécanique, l’électricité et la chimie organique.',
    },
    {
        'title': 'Pack Révision Bac — Édition Excellence',
        'category': 'Packs Examen',
        'level': 'Baccalauréat',
        'price': 35.0,
        'stock': 15,
        'image': '/img/book-bac.jpg',
        'description': 'Coffret complet 3 volumes (Maths, Physique, Sciences) avec annales des 10 dernières sessions du Baccalauréat corrigées et commentées par nos professeurs.',
    },
]

DEFAULT_PROGRAMS = [
    {'id': 'prog-ecole', 'title': 'École Primaire (1ère à 6ème)', 'level': 'École', 'matiere': 'Éveil / Soutien Primaire, Mathématiques, Arabe, Français',
     'desc': 'Bases solides en lecture, calcul, rédaction et méthodologie pour réussir brillamment tout le cycle primaire.', 'schedule': '2 séances / semaine (3h)'},
    {'id': 'prog-college', 'title': 'Collège (7ème, 8ème & 9ème)', 'level': 'Collège', 'matiere': 'Mathématiques, Physique-Chimie, Sciences (SVT)',
     'desc': 'Consolidation des acquis, exercices types et préparation intensive au concours de la 9ème année.', 'schedule': '2 séances / semaine (3h)'},
    {'id': 'prog-lycee', 'title': 'Lycée (1ère, 2ème & 3ème)', 'level': 'Lycée', 'matiere': 'Mathématiques, Physique-Chimie, Informatique',
     'desc': 'Maîtrise des programmes scientifiques et littéraires et entraînement aux devoirs de contrôle et de synthèse.', 'schedule': '2 séances / semaine (3h)'},
    {'id': 'prog-bac', 'title': 'Préparation Intensive Bac', 'level': 'Baccalauréat', 'matiere': 'Mathématiques, Physique-Chimie, Sciences (SVT)',
     'desc': 'Suivi personnalisé, examens blancs mensuels corrigés et coaching méthodologique jusqu’au jour du Bac.', 'schedule': '6h / semaine + Bac Blanc'},
    {'id': 'prog-lang', 'title': 'Langues & Communication', 'level': 'Langues', 'matiere': 'Français, Anglais, Allemand, Espagnol, Italien, Arabe',
     'desc': 'Expression écrite et orale, grammaire avancée et ateliers de conversation en petits groupes pour tous les âges.', 'schedule': '1 à 2 séances / semaine'},
]

DEFAULT_TIPS = [
    {'tag': 'Méthodologie', 'title': 'La règle des 25 minutes actives', 'text': 'Alternez 25 minutes de révision sans téléphone avec 5 minutes de pause. La concentration reste maximale et la mémorisation double par rapport aux longues séances passives.'},
    {'tag': 'Mathématiques', 'title': 'Refaire sans regarder la correction', 'text': 'Un exercice lu n’est jamais acquis. Refermez le cahier, reprenez une feuille blanche et résolvez l’exercice en entier : c’est l’effort de rappel qui ancre la méthode.'},
    {'tag': 'Examens & Bac', 'title': 'S’entraîner en conditions réelles', 'text': 'Deux semaines avant les devoirs de synthèse, chronométrez-vous sur un sujet complet. Vous apprendrez à gérer votre temps et à éviter le stress le jour J.'},
    {'tag': 'Organisation', 'title': 'Des fiches courtes en fin de semaine', 'text': 'Chaque dimanche, consacrez 30 minutes à résumer les formules et définitions de la semaine sur une fiche A5. En fin de trimestre, vos révisions seront déjà prêtes.'},
]

DEFAULT_TESTIMONIALS = [
    {'name': 'Mme Sonia Ben Ali', 'role': 'Parent d’élève — Bac Maths', 'quote': "Grâce au suivi rigoureux des absences et à la disponibilité de Prof. Karim, mon fils est passé de 11 à 16,5 de moyenne en Mathématiques en un seul trimestre."},
    {'name': 'Youssef T.', 'role': 'Élève — 3ème Sciences', 'quote': "Les petits groupes permettent de poser toutes nos questions sans gêne. Les packs de la bibliothèque m'ont énormément aidé avant les devoirs de synthèse."},
    {'name': 'M. Khaled Mansouri', 'role': 'Parent d’élève — 9ème année', 'quote': "Centre très sérieux, propre et bien organisé. La facturation est transparente et on apprécie vraiment les notifications de suivi."},
]

DEFAULT_FAQ = [
    {'q': 'Est-ce que la création d’un compte est obligatoire pour commander ou s’inscrire ?', 'a': "Non ! L'accès aux informations, à la localisation, à la bibliothèque et au formulaire d'inscription est ouvert à tous. Créer un compte reste optionnel et vous permet de suivre l'état de vos demandes et recevoir des notifications."},
    {'q': 'Comment se déroule le paiement des livres commandés en ligne ?', 'a': "Vous réservez vos ouvrages en ligne gratuitement, puis vous passez les récupérer et régler directement à l'accueil du centre. Une facture officielle Centre l'Excellence vous est remise."},
    {'q': 'Combien d’élèves y a-t-il par groupe ?', 'a': "Nos groupes sont volontairement limités à 12 élèves maximum afin de garantir un accompagnement individuel et un suivi réel de chaque élève."},
    {'q': 'Comment fonctionne le suivi des absences ?', 'a': "À chaque séance, l'appel des élèves et du professeur est enregistré sur la plateforme. L'administration dispose de l'historique complet dans le dossier de chaque élève."},
]

DEFAULT_TIMETABLE = [
    {'day': 'Lundi', 'time': '17h00 – 18h30', 'subject': 'Mathématiques', 'teacher': 'Prof. Karim Belhaj', 'level': 'Bac Maths', 'room': 'Salle A1'},
    {'day': 'Mardi', 'time': '17h30 – 19h00', 'subject': 'Physique-Chimie', 'teacher': 'Prof. Amira Jaziri', 'level': '3ème & Bac', 'room': 'Labo B2'},
    {'day': 'Mercredi', 'time': '15h00 – 16h30', 'subject': 'Français & Méthodologie', 'teacher': 'Prof. Sami Dridi', 'level': 'Collège & Lycée', 'room': 'Salle A2'},
    {'day': 'Jeudi', 'time': '17h00 – 18h30', 'subject': 'Mathématiques — Exercices', 'teacher': 'Prof. Karim Belhaj', 'level': '3ème Sciences', 'room': 'Salle A1'},
    {'day': 'Vendredi', 'time': '16h30 – 18h00', 'subject': 'Physique — Travaux Dirigés', 'teacher': 'Prof. Amira Jaziri', 'level': 'Bac Sciences', 'room': 'Labo B2'},
    {'day': 'Samedi', 'time': '09h00 – 11h00', 'subject': 'Bac Blanc & Coaching', 'teacher': 'Équipe Excellence', 'level': 'Baccalauréat', 'room': 'Grande Salle'},
]

DEFAULT_EXAMS = [
    {'id': 'ex-1', 'date': '2026-12-20', 'subject': 'Mathématiques (Analyse)', 'type': 'Devoir de synthèse', 'room': 'Salle A1 · 09h00', 'status': 'À venir', 'note': None, 'comment': 'Chapitres 1 à 4 — Calculatrice autorisée'},
    {'id': 'ex-2', 'date': '2026-12-24', 'subject': 'Physique-Chimie (Dipôle RC)', 'type': 'Bac Blanc n°1', 'room': 'Grande Salle · 10h00', 'status': 'À venir', 'note': None, 'comment': 'Sujet type examen national (2h)'},
    {'id': 'ex-3', 'date': '2026-12-08', 'subject': 'Mathématiques (Probabilités)', 'type': 'Devoir de contrôle', 'room': 'Salle A1', 'status': 'Corrigé', 'note': 16.5, 'comment': 'Excellent travail, rédaction rigoureuse.'},
    {'id': 'ex-4', 'date': '2026-12-03', 'subject': 'Physique (Électricité)', 'type': 'Devoir de contrôle', 'room': 'Labo B2', 'status': 'Corrigé', 'note': 15.0, 'comment': 'Très bonne maîtrise des lois, attention aux unités.'},
    {'id': 'ex-5', 'date': '2026-11-26', 'subject': 'Français (Essai argumentatif)', 'type': 'Évaluation écrite', 'room': 'Salle A2', 'status': 'Corrigé', 'note': 14.5, 'comment': 'Bon plan structuré et vocabulaire précis.'},
]

DEFAULT_GIFTS = [
    {'id': 'gift-1', 'level': 1, 'points': 100, 'title': "Cahier d'exercices Excellence offert", 'desc': 'Un cahier d’exercices de la bibliothèque offert gratuitement à l’accueil du centre.', 'image': '/img/book-physique.jpg'},
    {'id': 'gift-2', 'level': 2, 'points': 250, 'title': 'Bon de réduction -20% Bibliothèque', 'desc': 'Valable sur tous les manuels et coffrets de révision de la bibliothèque.', 'image': '/img/book-maths.jpg'},
    {'id': 'gift-3', 'level': 3, 'points': 500, 'title': 'Séance de soutien offerte ou Pack Bac -50%', 'desc': 'Récompense ultime pour avoir réussi les 30 questions du Niveau 3 sans aucune faute !', 'image': '/img/book-bac.jpg'},
]


TUNIS_TZ = timezone(timedelta(hours=1))


def now_tunis():
    return datetime.now(TUNIS_TZ)


def now_iso():
    return now_tunis().strftime('%Y-%m-%d %H:%M')


def today():
    return now_tunis().date().isoformat()


def day_offset(days):
    return (now_tunis().date() - timedelta(days=days)).isoformat()


def calc_end_time(start_time, hours):
    st = str(start_time or '17:00').strip()
    m = re.match(r'^(\d{1,2}):(\d{2})$', st)
    hh, mm = (int(m.group(1)), int(m.group(2))) if m else (17, 0)
    total_min = (hh * 60 + mm + int(round(num(hours, 1.5) * 60))) % (24 * 60)
    return '%02d:%02d' % (total_min // 60, total_min % 60)


_FR_DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
_DAY_ALIASES = {
    'lundi': 'Lundi', 'lun': 'Lundi', 'monday': 'Lundi', 'mon': 'Lundi', 'الإثنين': 'Lundi', 'الاثنين': 'Lundi', 'إثنين': 'Lundi', 'اثنين': 'Lundi',
    'mardi': 'Mardi', 'mar': 'Mardi', 'tuesday': 'Mardi', 'tue': 'Mardi', 'الثلاثاء': 'Mardi', 'ثلاثاء': 'Mardi',
    'mercredi': 'Mercredi', 'mer': 'Mercredi', 'wednesday': 'Mercredi', 'wed': 'Mercredi', 'الأربعاء': 'Mercredi', 'الاربعاء': 'Mercredi', 'أربعاء': 'Mercredi', 'اربعاء': 'Mercredi',
    'jeudi': 'Jeudi', 'jeu': 'Jeudi', 'thursday': 'Jeudi', 'thu': 'Jeudi', 'الخميس': 'Jeudi', 'خميس': 'Jeudi',
    'vendredi': 'Vendredi', 'ven': 'Vendredi', 'friday': 'Vendredi', 'fri': 'Vendredi', 'الجمعة': 'Vendredi', 'جمعة': 'Vendredi',
    'samedi': 'Samedi', 'sam': 'Samedi', 'saturday': 'Samedi', 'sat': 'Samedi', 'السبت': 'Samedi', 'سبت': 'Samedi',
    'dimanche': 'Dimanche', 'dim': 'Dimanche', 'sunday': 'Dimanche', 'sun': 'Dimanche', 'الأحد': 'Dimanche', 'الاحد': 'Dimanche', 'أحد': 'Dimanche', 'احد': 'Dimanche',
}


def norm_day_fr(raw_day, date_str=''):
    d_raw = clean(raw_day, 30)
    if d_raw:
        low = d_raw.lower()
        if low in _DAY_ALIASES:
            return _DAY_ALIASES[low]
        for k, v in _DAY_ALIASES.items():
            if low.startswith(k) or k == low:
                return v
    ds = clean(date_str, 10)
    if ds:
        try:
            return _FR_DAYS[date.fromisoformat(ds).weekday()]
        except Exception:
            pass
    return d_raw or 'Lundi'


def parse_session_window(date_str, start_time, hours):
    try:
        d = datetime.strptime(clean(date_str, 10), '%Y-%m-%d').date()
    except Exception:
        d = now_tunis().date()
    st = str(start_time or '17:00').strip()
    m = re.match(r'^(\d{1,2}):(\d{2})$', st)
    hh, mm = (int(m.group(1)), int(m.group(2))) if m else (17, 0)
    hh = max(0, min(23, hh))
    mm = max(0, min(59, mm))
    start_dt = datetime(d.year, d.month, d.day, hh, mm, tzinfo=TUNIS_TZ)
    end_dt = start_dt + timedelta(minutes=int(round(num(hours, 1.5) * 60)))
    return start_dt, end_dt


def normalize_rooms(count, rooms_raw):
    try:
        c = int(num(count, 5))
    except Exception:
        c = 5
    c = max(1, min(50, c))
    if isinstance(rooms_raw, str):
        items = [clean(x, 60) for x in rooms_raw.split(',') if clean(x, 60)]
    elif isinstance(rooms_raw, list):
        items = [clean(x, 60) for x in rooms_raw if clean(x, 60)]
    else:
        items = []
    while len(items) < c:
        idx = len(items) + 1
        candidate = f'Salle {idx}'
        while candidate in items:
            idx += 1
            candidate = f'Salle {idx}'
        items.append(candidate)
    return c, items[:c]


def hash_pw(pw, salt):
    return hashlib.pbkdf2_hmac('sha256', pw.encode(), bytes.fromhex(salt), 200000).hex()


def sign_token(payload):
    raw = base64.urlsafe_b64encode(json.dumps(payload, separators=(',', ':')).encode()).decode().rstrip('=')
    sig = hmac.new(SECRET, raw.encode(), hashlib.sha256).hexdigest()
    return f'{raw}.{sig}'


def verify_token(tok):
    if not tok or '.' not in tok:
        return None
    raw, sig = tok.rsplit('.', 1)
    expected = hmac.new(SECRET, raw.encode(), hashlib.sha256).hexdigest()
    if not secrets.compare_digest(sig, expected):
        return None
    try:
        pad = '=' * (-len(raw) % 4)
        data = json.loads(base64.urlsafe_b64decode(raw + pad).decode())
        if data.get('exp', 0) < time.time():
            return None
        return data
    except Exception:
        return None


def make_excellence_email(name):
    import unicodedata
    ascii_n = unicodedata.normalize('NFKD', str(name or '')).encode('ascii', 'ignore').decode('ascii').lower()
    slug = re.sub(r'[^a-z0-9]+', '.', ascii_n).strip('.')
    if not slug:
        slug = 'client'
    base = slug[:40]
    candidate = f'{base}@excellence.tn'
    idx = 2
    while db.execute('SELECT 1 FROM users WHERE email=?', (candidate,)).fetchone():
        candidate = f'{base}{idx}@excellence.tn'
        idx += 1
    return candidate


def generate_student_password(niveau, enroll_num):
    low = str(niveau or '').lower()
    m = re.search(r'(\d)', low)
    digit = m.group(1) if m else ''
    if 'primaire' in low or 'ecole' in low or 'école' in low:
        cls_code = f"{digit or '1'}p"
    elif 'coll' in low or 'base' in low or digit in ('7', '8', '9'):
        cls_code = f"{digit or '7'}b"
    elif 'bac' in low:
        cls_code = '4s'
    else:
        cls_code = f"{digit or '1'}s"
    return f"as2627-{cls_code}-E{int(enroll_num):03d}"


def next_enroll_num():
    mx = 0
    stus = lst('students')
    for s in stus:
        try:
            mx = max(mx, int(s.get('enroll_num') or 0))
        except Exception:
            pass
    return max(mx, len(stus)) + 1


def evaluate_client_payment(u, send_alerts=True):
    """Return billing summary, 3-day pre-deadline alert, and 3-day overdue auto-suspension for a client."""
    if not u or u.get('role') != 'client':
        return {'status': 'payé', 'paid_total': 0.0, 'credit': 0.0, 'unpaid_count': 0, 'next_deadline': None, 'days_to_deadline': None, 'alert_3d': False, 'suspended': False, 'unpaid_invoices': []}
    all_invs = lst('invoices')
    my_invs = [i for i in all_invs if i.get('user_id') == u['id'] or (i.get('client') or '').lower() == (u.get('name') or '').lower()]
    paid_total = sum(num(i.get('amount')) for i in my_invs if i.get('paid'))
    unpaid = [i for i in my_invs if not i.get('paid')]
    credit = sum(num(i.get('amount')) for i in unpaid)
    dls = sorted([i.get('deadline') or i.get('date') for i in unpaid if i.get('deadline') or i.get('date')])
    next_dl = dls[0] if dls else None
    days_diff = None
    if next_dl:
        try:
            dl_d = date.fromisoformat(next_dl[:10])
            days_diff = (dl_d - now_tunis().date()).days
        except Exception:
            days_diff = None
    alert_3d = bool(credit > 0 and days_diff is not None and days_diff <= 3)
    suspended = bool(credit > 0 and days_diff is not None and days_diff <= -3)
    if send_alerts and credit > 0 and days_diff is not None:
        for inv in unpaid:
            dl_s = inv.get('deadline') or inv.get('date')
            if not dl_s:
                continue
            try:
                dd = (date.fromisoformat(dl_s[:10]) - now_tunis().date()).days
            except Exception:
                continue
            if dd <= 3 and not inv.get('alert_3d_sent'):
                inv['alert_3d_sent'] = True
                put('invoices', inv)
                msg_txt = (
                    f"⚠️ Rappel de paiement ({inv.get('no', '')}) : votre mensualité de {num(inv.get('amount')):.2f} DT "
                    f"arrive à échéance le {dl_s}. Merci de régler en Espèces ou par Carte Bancaire "
                    f"(suspension automatique du compte 3 jours après la date limite)."
                )
                put('chats', {
                    'thread': u['id'], 'sender_name': "Centre l'Excellence", 'sender_role': 'admin',
                    'text': msg_txt, 'at': now_iso(), 'ts': time.time(), 'read_admin': True, 'read_user': False,
                })
                notify('⚠️ Alerte paiement (échéance proche)', msg_txt, '#/account', user_id=u['id'])
            if dd <= -3 and not inv.get('suspend_notice_sent'):
                inv['suspend_notice_sent'] = True
                put('invoices', inv)
                s_txt = (
                    f"🚫 Compte suspendu : la facture {inv.get('no', '')} ({num(inv.get('amount')):.2f} DT, échéance {dl_s}) "
                    f"a dépassé le délai de 3 jours. Réglez en Espèces ou par Carte Bancaire pour réactiver immédiatement votre accès."
                )
                put('chats', {
                    'thread': u['id'], 'sender_name': "Centre l'Excellence", 'sender_role': 'admin',
                    'text': s_txt, 'at': now_iso(), 'ts': time.time(), 'read_admin': True, 'read_user': False,
                })
                notify('🚫 Compte suspendu — Paiement requis', s_txt, '#/account', user_id=u['id'])
    return {
        'status': 'suspendu' if suspended else ('payé' if credit <= 0 else 'crédit'),
        'paid_total': paid_total,
        'credit': credit,
        'unpaid_count': len(unpaid),
        'next_deadline': next_dl,
        'days_to_deadline': days_diff,
        'alert_3d': alert_3d,
        'suspended': suspended,
        'methods': ['Espèces', 'Carte Bancaire'],
        'unpaid_invoices': unpaid,
    }


def user_referral_code(uid):
    if not uid:
        return ''
    h = hashlib.sha256(f'ce-ref-v1::{uid}'.encode()).hexdigest()[:6].upper()
    return f'PAR-{h}'


def find_user_by_referral_code(code):
    c = clean(code, 30).upper()
    if not c:
        return None
    for r in db.execute('SELECT id, name, email, role FROM users').fetchall():
        if user_referral_code(r['id']) == c:
            return dict(r)
    return None


def validate_promo_code(code, scope='all', amount=0.0):
    c = clean(code, 40).upper().replace(' ', '')
    if not c:
        return False, 'Veuillez entrer un code promo', None
    promo = next((p for p in lst('promos') if str(p.get('code') or '').upper() == c), None)
    if not promo:
        return False, 'Code promo introuvable', None
    if promo.get('active') is False:
        return False, 'Ce code promo est désactivé', None
    exp = clean(promo.get('expires'), 10)
    if exp and exp < today():
        return False, f'Ce code promo a expiré le {exp}', None
    mx = int(num(promo.get('max_uses'), 0))
    used = int(num(promo.get('used'), 0))
    if mx > 0 and used >= mx:
        return False, "Ce code promo a atteint sa limite d'utilisations", None
    pscope = clean(promo.get('scope') or 'all', 20).lower()
    if pscope != 'all' and scope != 'all' and pscope != scope:
        lbl = 'la Bibliothèque' if pscope == 'store' else 'les Inscriptions / Mensualités'
        return False, f'Ce code promo est valable uniquement sur {lbl}', None
    amt = max(0.0, num(amount, 0.0))
    kind = clean(promo.get('kind') or 'percent', 15).lower()
    val = max(0.0, num(promo.get('value'), 0.0))
    disc = round(amt * min(val, 100.0) / 100.0, 3) if kind == 'percent' else round(min(amt, val), 3)
    final_tot = max(0.0, round(amt - disc, 3))
    return True, '', {
        'promo': promo,
        'code': c,
        'kind': kind,
        'value': val,
        'discount': disc,
        'final_total': final_tot,
        'label': f'-{val:g}%' if kind == 'percent' else f'-{val:g} DT',
    }


def _group_id(niveau, groupe):
    import unicodedata
    raw = f"{niveau or 'Général'}::{groupe or 'Groupe 1'}"
    asc = unicodedata.normalize('NFKD', raw).encode('ascii', 'ignore').decode('ascii').lower()
    return 'grp-' + re.sub(r'[^a-z0-9]+', '-', asc).strip('-')[:60]


def get_user_class_groups(u):
    """Build class chat groups by (niveau, groupe) including students, their profs, and Admin."""
    students = lst('students')
    teachers = lst('teachers')
    sessions = lst('sessions')
    tmap = {t['id']: t for t in teachers}
    groups_map = {}
    for st in students:
        niv = clean(st.get('niveau') or 'Général', 60)
        grp = clean(st.get('groupe') or 'Groupe 1', 40)
        gid = _group_id(niv, grp)
        g = groups_map.setdefault(gid, {
            'id': gid, 'niveau': niv, 'groupe': grp, 'label': f'{niv} · {grp}',
            'student_ids': set(), 'user_ids': set(), 'teacher_ids': set(), 'members': [],
        })
        g['student_ids'].add(st['id'])
        if st.get('user_id'):
            g['user_ids'].add(st['user_id'])
        g['members'].append({'name': st.get('nom', 'Élève'), 'role': 'client'})
        for tid in (st.get('teacher_ids') or []):
            if tid in tmap:
                g['teacher_ids'].add(tid)
    # Link profs who teach any student in the group (via sessions)
    for ses in sessions:
        tid = ses.get('teacher')
        if not tid or tid not in tmap:
            continue
        att_sids = set((ses.get('att') or {}).keys())
        ses_niv = clean(ses.get('niveau') or '', 60).lower()
        for g in groups_map.values():
            if (att_sids and (att_sids & g['student_ids'])) or (ses_niv and ses_niv == g['niveau'].lower()):
                g['teacher_ids'].add(tid)
    # Attach prof member labels
    for g in groups_map.values():
        for tid in g['teacher_ids']:
            t = tmap.get(tid)
            if t:
                g['members'].append({'name': f"Prof. {t.get('nom', '')}", 'role': 'prof'})
        g['members'].append({'name': "Administration", 'role': 'admin'})
    out = []
    for g in sorted(groups_map.values(), key=lambda x: (x['niveau'], x['groupe'])):
        allowed = False
        if u['role'] == 'admin':
            allowed = True
        elif u['role'] == 'prof':
            tid = u.get('teacher_id')
            allowed = bool(tid and (tid in g['teacher_ids'] or not g['teacher_ids']))
        elif u['role'] == 'client':
            allowed = u['id'] in g['user_ids']
        if allowed:
            out.append({
                'id': g['id'], 'niveau': g['niveau'], 'groupe': g['groupe'], 'label': g['label'],
                'member_count': len(g['members']), 'members': g['members'],
                'user_ids': list(g['user_ids']), 'teacher_ids': list(g['teacher_ids']),
            })
    return out


def sanitize_avatar(raw):
    if raw is None or raw == '':
        return ''
    s = str(raw).strip()
    if not s:
        return ''
    if len(s) > 260_000:
        return None
    m_re = re.match(r'^data:image/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$', s, re.I)
    if not m_re:
        return None
    fmt = 'jpeg' if m_re.group(1).lower() in ('jpeg', 'jpg') else m_re.group(1).lower()
    b64 = re.sub(r'\s+', '', m_re.group(2))
    try:
        dec = base64.b64decode(b64, validate=True)
    except Exception:
        return None
    if not dec or len(dec) > 185_000:
        return None
    return f'data:image/{fmt};base64,{b64}'


def add_user(email, name, role, teacher_id, pw, blocked=0, phone='', is_owner=0, phone_verified=0, cin='', cin_photo='', contact_email='', cin_photo_back='', cin_status='', avatar=''):
    salt = secrets.token_hex(16)
    uid = uuid.uuid4().hex[:10]
    enc_p = enc_text(_norm_tn_phone(phone)) if phone else ''
    enc_c = enc_text(clean(cin, 20)) if cin else ''
    enc_cp = enc_text(cin_photo) if cin_photo else ''
    enc_cb = enc_text(cin_photo_back) if cin_photo_back else ''
    enc_pw = enc_text(pw) if pw else ''
    ce = clean(contact_email, 120).lower()
    cst = clean(cin_status, 20)
    av = sanitize_avatar(avatar) or ''
    blk_i = 1 if blocked else 0
    own_i = 1 if is_owner else 0
    pv_i = 1 if (role == 'admin' or phone_verified) else 0
    db.execute(
        f'INSERT INTO users(id, email, name, role, teacher_id, salt, hash, blocked, phone, is_owner, phone_verified, cin, cin_photo, contact_email, pw_enc, cin_photo_back, cin_status, avatar) VALUES(?,?,?,?,?,?,?,{blk_i},?,{own_i},{pv_i},?,?,?,?,?,?,?)',
        (uid, email.lower().strip(), name, role, teacher_id, salt, hash_pw(pw, salt), enc_p, enc_c, enc_cp, ce, enc_pw, enc_cb, cst, av)
    )
    db.commit()
    return uid


def put(kind, doc):
    doc.setdefault('id', uuid.uuid4().hex[:10])
    db.execute('INSERT OR REPLACE INTO docs VALUES(?,?,?)', (kind, doc['id'], enc_doc(doc)))
    db.commit()
    _cache_clear('docs')
    if kind != 'audit_logs':
        try:
            auto_sync_sheet_for_kind(kind)
        except Exception:
            pass
    return doc


def lst(kind):
    if USE_SUPABASE:
        return lst_all().get(kind, [])
    return [dec_doc(r['json']) for r in db.execute('SELECT json FROM docs WHERE kind=? ORDER BY rowid', (kind,))]


def lst_all():
    cached = _cache_get('docs_all', 6)
    if cached is not None:
        return {k: list(v) for k, v in cached.items()}
    out = {k: [] for k in KINDS}
    for r in db.execute('SELECT kind, json FROM docs ORDER BY rowid').fetchall():
        k = r['kind']
        if k in out:
            out[k].append(dec_doc(r['json']))
    _cache_set('docs_all', out)
    return {k: list(v) for k, v in out.items()}


def get(kind, id):
    if USE_SUPABASE:
        cached = _cache_get('docs_all', 6)
        if cached is not None:
            for item in cached.get(kind, []):
                if item.get('id') == id:
                    return dict(item)
            return None
    r = db.execute('SELECT json FROM docs WHERE kind=? AND id=?', (kind, id)).fetchone()
    return dec_doc(r['json']) if r else None


def rm(kind, id):
    db.execute('DELETE FROM docs WHERE kind=? AND id=?', (kind, id))
    db.commit()
    _cache_clear('docs')


def sanitize_color_map(raw, fallback):
    if not isinstance(raw, dict):
        return dict(fallback)
    out = {}
    for k, v in raw.items():
        kk = clean(k, 60)
        vv = clean(v, 20)
        if kk and re.match(r'^#[0-9a-fA-F]{3,8}$', vv):
            out[kk] = vv
    return out or dict(fallback)


_MEM_CACHE = {}
_LAST_PRESENCE_PRUNE = 0.0
_LAST_AUTO_ABS = 0.0
_LAST_CALL_PRUNE = 0.0


def _cache_get(k, ttl):
    v = _MEM_CACHE.get(k)
    if v and (time.time() - v[0]) < ttl:
        return v[1]
    return None


def _cache_set(k, val):
    _MEM_CACHE[k] = (time.time(), val)
    return val


def _cache_clear(prefix=None):
    if not prefix:
        _MEM_CACHE.clear()
        return
    for k in list(_MEM_CACHE.keys()):
        if k.startswith(prefix):
            _MEM_CACHE.pop(k, None)


def normalize_site_dict(s):
    s = dict(s or {})
    for k, v in DEFAULT_SITE.items():
        s.setdefault(k, v)
    rc, rl = normalize_rooms(s.get('rooms_count', len(s.get('rooms') or []) or 5), s.get('rooms'))
    s['rooms_count'] = rc
    s['rooms'] = rl
    s['require_phone_verify'] = bool(s.get('require_phone_verify', True))
    s['require_email_verify'] = bool(s.get('require_email_verify', False))
    s['referral_bonus_dt'] = num(s.get('referral_bonus_dt'), 15.0)
    s['referral_filleul_pct'] = num(s.get('referral_filleul_pct'), 10.0)
    s['subject_colors'] = sanitize_color_map(s.get('subject_colors'), DEFAULT_SITE['subject_colors'])
    s['level_colors'] = sanitize_color_map(s.get('level_colors'), DEFAULT_SITE['level_colors'])
    bs_raw = s.get('branch_subjects')
    if isinstance(bs_raw, dict) and bs_raw:
        bs_clean = {}
        for bk, bv in bs_raw.items():
            ck = clean(bk, 60)
            if ck and isinstance(bv, list):
                items = [clean(x, 60) for x in bv if clean(x, 60)]
                if items:
                    bs_clean[ck] = items
        s['branch_subjects'] = bs_clean or dict(DEFAULT_SITE['branch_subjects'])
    else:
        s['branch_subjects'] = dict(DEFAULT_SITE['branch_subjects'])
    return s


def site():
    cached = _cache_get('site', 15)
    if cached is not None:
        return dict(cached)
    s = json.loads(db.execute("SELECT v FROM settings WHERE k='site'").fetchone()['v'])
    return dict(_cache_set('site', normalize_site_dict(s)))


def export_snapshot():
    return {
        'version': 1,
        'exported_at': now_iso(),
        'docs': {k: lst(k) for k in KINDS},
        'settings': {r['k']: json.loads(r['v']) for r in db.execute('SELECT k, v FROM settings').fetchall()},
        'users': [dict(r) for r in db.execute('SELECT * FROM users').fetchall()],
        'notifications': [dict(r) for r in db.execute('SELECT * FROM notifications').fetchall()],
    }


def restore_snapshot(snap):
    if not isinstance(snap, dict) or not isinstance(snap.get('docs'), dict):
        raise ValueError('Format de sauvegarde invalide')
    db.execute('DELETE FROM docs')
    for k, arr in snap.get('docs', {}).items():
        if k in KINDS and isinstance(arr, list):
            for doc in arr:
                if isinstance(doc, dict):
                    doc.setdefault('id', uuid.uuid4().hex[:10])
                    db.execute('INSERT OR REPLACE INTO docs VALUES(?,?,?)', (k, doc['id'], enc_doc(doc)))
    if isinstance(snap.get('settings'), dict):
        for k, v in snap['settings'].items():
            db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)', (k, json.dumps(v)))
    if isinstance(snap.get('users'), list) and snap['users']:
        db.execute('DELETE FROM users')
        for u in snap['users']:
            db.execute(
                'INSERT OR REPLACE INTO users(id, email, name, role, teacher_id, salt, hash, blocked, phone, is_owner, phone_verified, cin, cin_photo, contact_email, pw_enc, cin_photo_back, cin_status, avatar) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                (
                    u['id'], u['email'], u['name'], u['role'], u.get('teacher_id'), u['salt'], u['hash'],
                    int(u.get('blocked', 0)), u.get('phone', ''), int(u.get('is_owner', 0)),
                    int(u.get('phone_verified', 0)), u.get('cin', ''), u.get('cin_photo', ''),
                    u.get('contact_email', ''), u.get('pw_enc', ''), u.get('cin_photo_back', ''),
                    u.get('cin_status', ''), u.get('avatar', '')
                )
            )
    if isinstance(snap.get('notifications'), list):
        db.execute('DELETE FROM notifications')
        for n in snap['notifications']:
            db.execute('INSERT OR REPLACE INTO notifications VALUES(?,?,?,?,?,?,?,?)',
                       (n['id'], n.get('user_id'), n.get('role'), n['title'], n['body'], n.get('link', ''), int(n.get('read', 0)), n.get('created_at', now_iso())))
    db.commit()
    _cache_clear()


def num(x, d=0.0):
    try:
        if isinstance(x, str):
            s = x.strip().replace(' ', '').replace(',', '.')
            if not s:
                return d
            return float(s)
        return float(x)
    except (TypeError, ValueError):
        return d


def clean(s, n=600):
    return str(s or '').strip()[:n]


def norm_phone(s):
    digits = re.sub(r'[^0-9+]', '', str(s or '').strip())
    if digits.startswith('00216'):
        digits = '+216' + digits[5:]
    elif digits.startswith('216') and len(digits) == 11:
        digits = '+' + digits
    elif len(digits) == 8 and digits[0] in '234579':
        digits = '+216' + digits
    return digits


def valid_phone(s):
    p = norm_phone(s)
    if not p:
        return False
    # Reject fake repeated or sequential numbers (e.g. 22222222, 12345678, 00000000)
    core = p[4:] if p.startswith('+216') else p.lstrip('+')
    if len(set(core)) <= 2:
        return False
    if core in ('12345678', '87654321', '23456789', '98765432', '20000000', '50000000', '90000000'):
        return False
    if re.fullmatch(r'\+216[234579]\d{7}', p):
        return True
    return bool(re.fullmatch(r'\+[1-9]\d{8,14}', p))


def valid_email(s):
    return bool(re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]{2,}', str(s or '').strip().lower()))


def valid_name(s):
    v = clean(s, 60)
    return len(v) >= 2 and bool(re.fullmatch(r"[A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF' -]{2,60}", v))


def valid_cin(s):
    c = re.sub(r'\D+', '', str(s or '').strip())
    if not re.fullmatch(r'\d{8}', c):
        return False
    if len(set(c)) <= 2 or c in ('12345678', '87654321', '01234567', '76543210'):
        return False
    return True


def sanitize_cin_photo(raw):
    s = str(raw or '').strip()
    if not s or len(s) > 4_000_000:
        return ''
    if not re.match(r'^data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$', s):
        return ''
    return s


def _img_dimensions(raw_bytes):
    # Parse PNG or JPEG dimensions from raw header bytes (pure Python stdlib!)
    try:
        if raw_bytes[:8] == b'\x89PNG\r\n\x1a\n' and len(raw_bytes) >= 24:
            import struct
            w, h = struct.unpack('>II', raw_bytes[16:24])
            return w, h
        if raw_bytes[:2] == b'\xff\xd8':
            i = 2
            n = len(raw_bytes)
            while i < n - 9:
                if raw_bytes[i] != 0xFF:
                    i += 1
                    continue
                marker = raw_bytes[i + 1]
                if marker in (0xC0, 0xC1, 0xC2):
                    h = (raw_bytes[i + 5] << 8) + raw_bytes[i + 6]
                    w = (raw_bytes[i + 7] << 8) + raw_bytes[i + 8]
                    return w, h
                seg_len = (raw_bytes[i + 2] << 8) + raw_bytes[i + 3]
                if seg_len < 2:
                    break
                i += 2 + seg_len
    except Exception:
        pass
    return 0, 0


def validate_cin_image(data_url, side='recto'):
    clean_url = sanitize_cin_photo(data_url)
    if not clean_url:
        return False, f"Photo CIN ({side}) manquante ou format invalide (JPEG/PNG requis)."
    try:
        b64 = clean_url.split(',', 1)[1]
        raw = base64.b64decode(b64, validate=False)
    except Exception:
        return False, f"Photo CIN ({side}) corrompue."
    if len(raw) < 9000:
        return False, f"Photo CIN ({side}) trop petite ou vide ({len(raw)} octets). Photographiez clairement la vraie carte d'identité."
    w, h = _img_dimensions(raw)
    if w > 0 and h > 0:
        if min(w, h) < 200 or max(w, h) < 320:
            return False, f"Résolution CIN ({side}) trop faible ({w}×{h}). Approchez l'appareil pour une photo nette."
        ratio = max(w, h) / max(1, min(w, h))
        if ratio < 1.18 or ratio > 2.20:
            return False, f"Format non reconnu comme Carte d'Identité ({side}, ratio {ratio:.2f}). Cadrez la carte rectangulaire en entier."
        density = len(raw) / float(w * h)
        if density < 0.015:
            return False, f"Photo CIN ({side}) vide ou sans détail (surface unie détectée). Photographiez la vraie CIN."
    return True, {
        'hash': hashlib.sha256(raw).hexdigest(),
        'size': len(raw),
        'w': w,
        'h': h,
        'sample': raw[64:1024],
    }


def validate_cin_pair(front_url, back_url):
    ok_f, res_f = validate_cin_image(front_url, 'Recto / Face')
    if not ok_f:
        return False, res_f
    ok_b, res_b = validate_cin_image(back_url, 'Verso / Dos')
    if not ok_b:
        return False, res_b
    if res_f['hash'] == res_b['hash']:
        return False, "La photo CIN Recto (Face) et Verso (Dos) ne peuvent pas être identiques !"
    if (res_f['w'] == res_b['w'] and res_f['h'] == res_b['h']
            and abs(res_f['size'] - res_b['size']) < 90
            and res_f['sample'] == res_b['sample']):
        return False, "Les photos CIN Recto et Verso semblent identiques — photographiez bien les deux faces différentes !"
    return True, (res_f['hash'], res_b['hash'])


def _course_preview(c):
    slides = c.get('slides') or []
    quiz = c.get('quiz') or []
    corr_steps = c.get('correction_steps') or []
    return {
        'id': c.get('id'),
        'title': c.get('title', ''),
        'category': c.get('category', 'cours'),
        'niveau': c.get('niveau', ''),
        'matiere': c.get('matiere', ''),
        'groupe': c.get('groupe', ''),
        'author_name': c.get('author_name', "Équipe Excellence"),
        'author_id': c.get('author_id', ''),
        'teacher_id': c.get('teacher_id', ''),
        'preview_text': c.get('preview_text', ''),
        'show_on_home': bool(c.get('show_on_home', True)),
        'slides_count': len(slides),
        'has_exercises': bool((c.get('exercises_text') or '').strip()),
        'has_correction': bool((c.get('correction_text') or '').strip() or len(corr_steps) > 0),
        'has_video': bool((c.get('video_url') or '').strip()),
        'quiz_count': len(quiz),
        'created_at': c.get('created_at', ''),
        'updated_at': c.get('updated_at', ''),
        'views': int(num(c.get('views'), 0)),
    }


def _parse_omml_math(el):
    """Convert Word Office Math (OMML m:oMath) XML into clean LaTeX-like formula text."""
    tag = el.tag.split('}')[-1] if '}' in el.tag else el.tag
    if tag == 't':
        return el.text or ''
    if tag == 'f':
        num_el = next((c for c in el if c.tag.endswith('}num')), None)
        den_el = next((c for c in el if c.tag.endswith('}den')), None)
        n_s = _parse_omml_math(num_el).strip() if num_el is not None else ''
        d_s = _parse_omml_math(den_el).strip() if den_el is not None else ''
        return f'\\frac{{{n_s}}}{{{d_s}}}'
    if tag == 'rad':
        deg_el = next((c for c in el if c.tag.endswith('}deg')), None)
        e_el = next((c for c in el if c.tag.endswith('}e')), None)
        dg = _parse_omml_math(deg_el).strip() if deg_el is not None else ''
        body = _parse_omml_math(e_el).strip() if e_el is not None else ''
        return f'\\sqrt[{dg}]{{{body}}}' if dg else f'\\sqrt{{{body}}}'
    if tag == 'sSup':
        e_el = next((c for c in el if c.tag.endswith('}e')), None)
        sup_el = next((c for c in el if c.tag.endswith('}sup')), None)
        return f"{_parse_omml_math(e_el).strip()}^{{{_parse_omml_math(sup_el).strip()}}}" if (e_el is not None and sup_el is not None) else ''
    if tag == 'sSub':
        e_el = next((c for c in el if c.tag.endswith('}e')), None)
        sub_el = next((c for c in el if c.tag.endswith('}sub')), None)
        return f"{_parse_omml_math(e_el).strip()}_{{{_parse_omml_math(sub_el).strip()}}}" if (e_el is not None and sub_el is not None) else ''
    if tag == 'sSubSup':
        e_el = next((c for c in el if c.tag.endswith('}e')), None)
        sub_el = next((c for c in el if c.tag.endswith('}sub')), None)
        sup_el = next((c for c in el if c.tag.endswith('}sup')), None)
        b_s = _parse_omml_math(e_el).strip() if e_el is not None else ''
        sb = _parse_omml_math(sub_el).strip() if sub_el is not None else ''
        sp = _parse_omml_math(sup_el).strip() if sup_el is not None else ''
        return f"{b_s}_{{{sb}}}^{{{sp}}}"
    if tag == 'nary':
        chr_sym = '∫'
        for c in el:
            if c.tag.endswith('}naryPr'):
                for cc in c:
                    if cc.tag.endswith('}chr'):
                        for k, v in cc.attrib.items():
                            if k.endswith('}val') and v:
                                chr_sym = v
        sub_el = next((c for c in el if c.tag.endswith('}sub')), None)
        sup_el = next((c for c in el if c.tag.endswith('}sup')), None)
        e_el = next((c for c in el if c.tag.endswith('}e')), None)
        out = '\\sum' if '∑' in chr_sym else '\\int'
        if sub_el is not None and _parse_omml_math(sub_el).strip():
            out += f"_{{{_parse_omml_math(sub_el).strip()}}}"
        if sup_el is not None and _parse_omml_math(sup_el).strip():
            out += f"^{{{_parse_omml_math(sup_el).strip()}}}"
        if e_el is not None:
            out += ' ' + _parse_omml_math(e_el).strip()
        return out
    return ''.join(_parse_omml_math(c) for c in el)


def _parse_imported_document(filename, raw_bytes):
    """Parse .docx, .doc, .rtf, .txt, .md into clean structured protected slides (never saves raw file!)."""
    import io
    import zipfile
    import xml.etree.ElementTree as ET

    fname = clean(filename, 140)
    ext = (fname.rsplit('.', 1)[-1].lower() if '.' in fname else 'txt')
    base_title = re.sub(r'\.[^.]+$', '', fname).replace('_', ' ').replace('-', ' ').strip() or 'Document de Cours'

    blocks = []  # list of {'kind': 'h1'|'text'|'table'|'img'|'break', 'text': ..., 'image': ...}

    if ext == 'docx':
        try:
            zf = zipfile.ZipFile(io.BytesIO(raw_bytes))
        except Exception:
            return None, 'Fichier Word (.docx) invalide ou corrompu.'
        with zf:
            # Map image relationships rId -> base64 data URI
            img_rels = {}
            if 'word/_rels/document.xml.rels' in zf.namelist():
                try:
                    rels_root = ET.fromstring(zf.read('word/_rels/document.xml.rels'))
                    for rel in rels_root:
                        rid = rel.attrib.get('Id', '')
                        tgt = rel.attrib.get('Target', '')
                        if rid and tgt:
                            clean_tgt = tgt.lstrip('/')
                            media_path = clean_tgt if clean_tgt.startswith('word/') else ('word/' + clean_tgt.lstrip('./'))
                            if media_path in zf.namelist():
                                mext = media_path.rsplit('.', 1)[-1].lower()
                                mime = {'png': 'image/png', 'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'webp': 'image/webp'}.get(mext)
                                if mime:
                                    ibytes = zf.read(media_path)
                                    if 500 <= len(ibytes) <= 1_200_000:
                                        img_rels[rid] = f'data:{mime};base64,' + base64.b64encode(ibytes).decode('ascii')
                except Exception:
                    pass
            if 'word/document.xml' not in zf.namelist():
                return None, 'Contenu document.xml introuvable dans ce fichier Word.'
            xml_info = zf.getinfo('word/document.xml')
            if xml_info.file_size > 12_000_000:
                return None, 'Document Word trop volumineux (max 12 Mo décompressé).'
            root = ET.fromstring(zf.read('word/document.xml'))
            body = next((c for c in root if c.tag.endswith('}body')), root)
            num_counter = {}

            for child in body:
                ctag = child.tag.split('}')[-1] if '}' in child.tag else child.tag
                if ctag == 'p':
                    # Check style (Heading / List)
                    style_val = ''
                    is_list = False
                    num_id = ''
                    has_page_break = False
                    for sub in child:
                        stag = sub.tag.split('}')[-1]
                        if stag == 'pPr':
                            for pp in sub:
                                ptag = pp.tag.split('}')[-1]
                                if ptag == 'pStyle':
                                    for k, v in pp.attrib.items():
                                        if k.endswith('}val'):
                                            style_val = v
                                elif ptag == 'numPr':
                                    is_list = True
                                    for np in pp:
                                        if np.tag.endswith('}numId'):
                                            for k, v in np.attrib.items():
                                                if k.endswith('}val'):
                                                    num_id = v
                                elif ptag == 'pageBreakBefore':
                                    has_page_break = True
                    if has_page_break:
                        blocks.append({'kind': 'break'})

                    parts = []
                    p_imgs = []
                    for sub in child:
                        stag = sub.tag.split('}')[-1]
                        if stag == 'r':
                            # Check run formatting & page break & drawing images
                            bold = italic = False
                            color_hex = ''
                            for rc in sub:
                                rctag = rc.tag.split('}')[-1]
                                if rctag == 'rPr':
                                    for rp in rc:
                                        rpt = rp.tag.split('}')[-1]
                                        if rpt == 'b' and not any(k.endswith('}val') and v in ('0', 'false') for k, v in rp.attrib.items()):
                                            bold = True
                                        elif rpt == 'i' and not any(k.endswith('}val') and v in ('0', 'false') for k, v in rp.attrib.items()):
                                            italic = True
                                        elif rpt == 'color':
                                            for k, v in rp.attrib.items():
                                                if k.endswith('}val') and re.fullmatch(r'[0-9A-Fa-f]{6}', v or ''):
                                                    if v.upper() not in ('000000', '111111', '222222', 'FFFFFF'):
                                                        color_hex = '#' + v.upper()
                                elif rctag == 'br':
                                    if any(k.endswith('}type') and v == 'page' for k, v in rc.attrib.items()):
                                        blocks.append({'kind': 'break'})
                                    else:
                                        parts.append('\n')
                                elif rctag == 't':
                                    txt = rc.text or ''
                                    if txt:
                                        if bold and txt.strip():
                                            txt = f'**{txt}**'
                                        elif italic and txt.strip():
                                            txt = f'*{txt}*'
                                        if color_hex and txt.strip():
                                            txt = f'[color:{color_hex}]{txt}[/color]'
                                        parts.append(txt)
                                elif rctag == 'tab':
                                    parts.append('    ')
                                elif rctag == 'drawing':
                                    for elem in rc.iter():
                                        if elem.tag.endswith('}blip'):
                                            for k, v in elem.attrib.items():
                                                if k.endswith('}embed') and v in img_rels:
                                                    p_imgs.append(img_rels[v])
                        elif stag in ('oMath', 'oMathPara'):
                            eq = _parse_omml_math(sub).strip()
                            if eq:
                                parts.append(f'\n$${eq}$$\n' if stag == 'oMathPara' else f' ${eq}$ ')

                    line = ''.join(parts).strip()
                    sl_low = style_val.lower()
                    if line:
                        if any(k in sl_low for k in ('heading1', 'titre1', 'title')):
                            clean_h = re.sub(r'\[/?color[^\]]*\]|\*{1,2}', '', line).strip()
                            blocks.append({'kind': 'h1', 'text': f'# {clean_h}'})
                        elif any(k in sl_low for k in ('heading2', 'titre2', 'subtitle')):
                            clean_h = re.sub(r'\[/?color[^\]]*\]|\*{1,2}', '', line).strip()
                            blocks.append({'kind': 'text', 'text': f'## {clean_h}'})
                        elif any(k in sl_low for k in ('heading3', 'titre3')):
                            clean_h = re.sub(r'\[/?color[^\]]*\]|\*{1,2}', '', line).strip()
                            blocks.append({'kind': 'text', 'text': f'### {clean_h}'})
                        elif is_list:
                            num_counter[num_id] = num_counter.get(num_id, 0) + 1
                            blocks.append({'kind': 'text', 'text': f"{num_counter[num_id]}. {line}"})
                        else:
                            blocks.append({'kind': 'text', 'text': line})
                    for im_u in p_imgs:
                        blocks.append({'kind': 'img', 'image': im_u})

                elif ctag == 'tbl':
                    t_rows = []
                    for tr in child:
                        if not tr.tag.endswith('}tr'):
                            continue
                        cells = []
                        for tc in tr:
                            if not tc.tag.endswith('}tc'):
                                continue
                            c_txt = ' '.join(
                                (t.text or '') for t in tc.iter() if t.tag.endswith('}t')
                            ).strip().replace('|', '/')
                            cells.append(c_txt or '—')
                        if cells:
                            t_rows.append('| ' + ' | '.join(cells) + ' |')
                    if t_rows:
                        blocks.append({'kind': 'table', 'text': '\n'.join(t_rows)})

    elif ext == 'rtf':
        txt = raw_bytes.decode('latin-1', 'ignore')
        txt = re.sub(r"\\'([0-9a-fA-F]{2})", lambda m: bytes.fromhex(m.group(1)).decode('cp1252', 'ignore'), txt)
        txt = re.sub(r'\\par\b', '\n', txt)
        txt = re.sub(r'\\[a-zA-Z]+-?\d* ?', '', txt)
        txt = re.sub(r'[{}]', '', txt)
        for ln in txt.splitlines():
            if ln.strip():
                blocks.append({'kind': 'text', 'text': ln.strip()})

    elif ext == 'doc':
        # Legacy binary .doc: extract readable UTF-16LE / Latin-1 text runs cleanly
        extracted = []
        try:
            u16 = raw_bytes.decode('utf-16-le', 'ignore')
            chunks = re.findall(r'[A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF0-9][A-Za-zÀ-ÖØ-öø-ÿ\u0600-\u06FF0-9 ,.;:!?()\[\]{}=+\-*/^%°\'\"«»\n\r]{12,}', u16)
            extracted = [c.strip() for c in chunks if len(c.strip()) >= 12]
        except Exception:
            pass
        if not extracted:
            lat = raw_bytes.decode('cp1252', 'ignore')
            chunks = re.findall(r'[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 ,.;:!?()=+\-*/^%°\'\"]{14,}', lat)
            extracted = [c.strip() for c in chunks if len(c.strip()) >= 14]
        for ch in extracted[:120]:
            for ln in ch.splitlines():
                if ln.strip():
                    blocks.append({'kind': 'text', 'text': ln.strip()})
        if not blocks:
            return None, 'Ancien format .doc binaire non lisible. Enregistrez-le en .docx (Word moderne) ou PDF puis importez-le.'

    else:
        # .txt / .md
        try:
            txt = raw_bytes.decode('utf-8')
        except Exception:
            txt = raw_bytes.decode('cp1252', 'ignore')
        for ln in txt.replace('\r', '').splitlines():
            s_ln = ln.strip()
            if s_ln == '---PAGE---' or s_ln == '\f':
                blocks.append({'kind': 'break'})
            elif s_ln.startswith('# '):
                blocks.append({'kind': 'h1', 'text': s_ln})
            else:
                blocks.append({'kind': 'text', 'text': ln})

    # Paginate blocks cleanly into ordered, well-spaced protected slides (max 25)
    slides = []
    cur_title = base_title
    cur_lines = []
    cur_img = ''

    def _flush():
        nonlocal cur_lines, cur_img
        txt_joined = '\n'.join(cur_lines).strip()
        if txt_joined or cur_img:
            slides.append({
                'title': cur_title[:120] or f'Page {len(slides) + 1}',
                'text': txt_joined[:7800],
                'image': cur_img,
                'theme': 'navy',
                'spacing': 'normal',
            })
        cur_lines = []
        cur_img = ''

    for blk in blocks:
        if len(slides) >= 25:
            break
        k = blk['kind']
        if k == 'break':
            _flush()
        elif k == 'h1':
            if cur_lines or cur_img:
                _flush()
            cur_title = blk['text'].lstrip('#').strip() or f'Section {len(slides) + 1}'
            cur_lines.append(blk['text'])
        elif k == 'img':
            if cur_img:
                _flush()
            cur_img = blk['image']
        else:
            t_b = blk.get('text', '')
            if len(cur_lines) >= 20 or sum(len(x) for x in cur_lines) + len(t_b) > 2200:
                _flush()
                cur_title = f"{base_title} — Suite (Page {len(slides) + 1})"
            cur_lines.append(t_b)
    _flush()

    if not slides:
        return None, 'Aucun contenu texte ou image détecté dans ce fichier.'

    first_plain = re.sub(r'\[/?color[^\]]*\]|\*\*|\*|\$\$?|[#|>]+', '', slides[0]['text']).strip()
    return {
        'title': base_title,
        'slides': slides,
        'preview_text': (first_plain[:260] if first_plain else f'Cours importé ({len(slides)} page(s) protégées)'),
    }, ''


def _sanitize_course_payload(b, u, existing=None):
    title = clean(b.get('title'), 140)
    if len(title) < 2:
        return None, 'Titre du cours obligatoire (2 caractères min.)'
    cat = clean(b.get('category') or 'cours', 24).lower()
    if cat not in ('cours', 'exercice', 'correction', 'video', 'fiche'):
        cat = 'cours'
    niveau = clean(b.get('niveau'), 60)
    matiere = clean(b.get('matiere'), 80)
    groupe = clean(b.get('groupe'), 40)
    preview_text = clean(b.get('preview_text'), 500)
    show_on_home = bool(b.get('show_on_home', True))
    doc_code = clean(b.get('doc_code'), 32)
    if not niveau or not matiere:
        return None, 'Niveau et matière sont obligatoires'

    # Reject raw PDF uploads anywhere (courses must be non-downloadable interactive/canvas content!)
    raw_slides = b.get('slides') or []
    if not isinstance(raw_slides, list):
        raw_slides = []
    slides = []
    for sl in raw_slides[:30]:
        if not isinstance(sl, dict):
            continue
        st = clean(sl.get('title'), 140)
        tx = clean(sl.get('text'), 8000)
        theme = clean(sl.get('theme') or 'navy', 16).lower()
        if theme not in ('navy', 'emerald', 'gold', 'purple', 'ruby'):
            theme = 'navy'
        spacing = clean(sl.get('spacing') or 'normal', 16).lower()
        if spacing not in ('compact', 'normal', 'wide'):
            spacing = 'normal'
        is_doc_page = bool(sl.get('is_doc_page'))
        img_raw = str(sl.get('image') or '').strip()
        if img_raw.startswith('data:application/pdf') or img_raw.lower().endswith('.pdf'):
            return None, 'Les fichiers PDF bruts sont interdits. Utilisez le convertisseur intégré (pages protégées Canvas).'
        img = ''
        if img_raw:
            if len(img_raw) > 2_000_000 or not re.match(r'^data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$', img_raw):
                return None, 'Format image de slide invalide (JPEG/PNG/WEBP < 1.5 Mo).'
            img = img_raw
        if st or tx or img:
            slides.append({'title': st, 'text': tx, 'image': img, 'theme': theme, 'spacing': spacing, 'is_doc_page': is_doc_page})

    exercises_text = clean(b.get('exercises_text'), 8000)
    correction_text = clean(b.get('correction_text'), 8000)
    raw_steps = b.get('correction_steps') or []
    if isinstance(raw_steps, str):
        raw_steps = [x.strip() for x in re.split(r'\n---\n|\r\n---\r\n', raw_steps) if x.strip()]
    correction_steps = [clean(x, 2000) for x in (raw_steps if isinstance(raw_steps, list) else [])[:20] if clean(x, 2000)]

    video_url = str(b.get('video_url') or '').strip()
    if video_url:
        if video_url.lower().endswith('.pdf') or video_url.startswith('data:application/pdf'):
            return None, 'Format PDF interdit dans le champ vidéo.'
        if video_url.startswith('data:video/'):
            if len(video_url) > 4_800_000:
                return None, 'Vidéo intégrée trop lourde (max 3.5 Mo). Pour les longues vidéos, utilisez un lien YouTube non répertorié / Vimeo.'
        elif not re.match(r'^https?://[^\s<>"\']{6,500}$', video_url):
            return None, 'Lien vidéo invalide (utilisez https://... ou importez un court extrait MP4/WebM).'

    raw_quiz = b.get('quiz') or []
    quiz = []
    if isinstance(raw_quiz, list):
        for qit in raw_quiz[:20]:
            if not isinstance(qit, dict):
                continue
            qq = clean(qit.get('q'), 300)
            opts = [clean(x, 160) for x in (qit.get('opts') or [])[:4] if clean(x, 160)]
            if qq and len(opts) >= 2:
                ans = int(num(qit.get('ans'), 0))
                ans = max(0, min(len(opts) - 1, ans))
                at_sec = max(0, int(num(qit.get('at_sec'), 0)))
                quiz.append({'at_sec': at_sec, 'q': qq, 'opts': opts, 'ans': ans, 'exp': clean(qit.get('exp'), 400)})

    if not slides and not exercises_text and not correction_text and not correction_steps and not video_url:
        return None, 'Ajoutez au moins une page de cours, un exercice, une correction ou une vidéo interactive.'

    doc = dict(existing) if existing else {}
    doc.update({
        'title': title,
        'category': cat,
        'niveau': niveau,
        'matiere': matiere,
        'groupe': groupe,
        'preview_text': preview_text or (slides[0]['text'][:220] if slides and slides[0].get('text') else f'{matiere} ({niveau}) — Contenu protégé réservé aux élèves inscrits.'),
        'show_on_home': show_on_home,
        'doc_code': doc_code or (existing.get('doc_code') if existing else f"EXC-{now_tunis().strftime('%Y%m')}-{secrets.randbelow(900) + 100}"),
        'slides': slides,
        'exercises_text': exercises_text,
        'correction_text': correction_text,
        'correction_steps': correction_steps,
        'video_url': video_url,
        'quiz': quiz,
        'updated_at': now_iso(),
    })
    if not existing:
        doc['author_id'] = u['id']
        doc['author_name'] = u['name']
        doc['teacher_id'] = u.get('teacher_id') or ''
        doc['created_at'] = today()
        doc['views'] = 0
    return doc, ''


def log_audit(actor, action, detail='', ip=''):
    try:
        rec = {
            'id': 'aud-' + uuid.uuid4().hex[:8],
            'at': now_iso(),
            'ts': time.time(),
            'actor_name': (actor.get('name') if isinstance(actor, dict) else str(actor or 'Système'))[:60],
            'actor_email': (actor.get('email') if isinstance(actor, dict) else '')[:100],
            'actor_role': ('owner' if isinstance(actor, dict) and actor.get('is_owner') else (actor.get('role') if isinstance(actor, dict) else 'system')),
            'action': clean(action, 60),
            'detail': clean(detail, 260),
            'ip': clean(ip, 50),
        }
        db.execute('INSERT OR REPLACE INTO docs VALUES(?,?,?)', ('audit_logs', rec['id'], enc_doc(rec)))
        db.commit()
    except Exception:
        pass


_KIND_TO_SHEET = {
    'students': 'eleves',
    'group_chats': 'groupes',
    'timetable': 'emploi',
    'sessions': 'emploi',
    'invoices': 'finance',
    'payments': 'finance',
    'expenses': 'finance',
    'teachers': 'profs',
    'orders': 'appels_biblio',
    'products': 'appels_biblio',
}


def build_auto_sheets():
    """Build all 7 live categorized sheets directly from encrypted DB docs."""
    all_d = lst_all()
    stus = all_d.get('students', [])
    teas = all_d.get('teachers', [])
    sess = all_d.get('sessions', [])
    tt = all_d.get('timetable', [])
    invs = all_d.get('invoices', [])
    pays = all_d.get('payments', [])
    exps = all_d.get('expenses', [])
    ords = all_d.get('orders', [])
    gchats = all_d.get('group_chats', [])
    tmap = {t.get('id'): t.get('nom', '') for t in teas}
    smap = {s.get('id'): s.get('nom', '') for s in stus}

    # 1. Eleves
    s_eleves = {
        'id': 'eleves', 'title': 'Élèves & Comptes', 'icon': '🎓',
        'cols': ['N° Inscr.', 'Nom & Prénom', 'Niveau', 'Groupe', 'Téléphone', 'CIN', 'Mensualité (DT)', 'Identifiant'],
        'rows': [[f"E{int(s.get('enroll_num') or idx):03d}", s.get('nom', ''), s.get('niveau', ''), s.get('groupe', 'Groupe 1'), s.get('tel', ''), s.get('cin', ''), num(s.get('fee')), s.get('parent_email', '')] for idx, s in enumerate(stus, 1)],
    }
    # 2. Groupes
    grp_map = {}
    for s in stus:
        key = (s.get('niveau') or 'Général', s.get('groupe') or 'Groupe 1')
        grp_map.setdefault(key, []).append(s.get('nom', ''))
    s_groupes = {
        'id': 'groupes', 'title': 'Groupes de Classe', 'icon': '👥',
        'cols': ['Niveau', 'Groupe', 'Nb Élèves', 'Liste des Élèves', 'Nb Messages'],
        'rows': [[niv, grp, len(names), ', '.join(names), sum(1 for m in gchats if m.get('group_id') == _group_id(niv, grp))] for (niv, grp), names in sorted(grp_map.items())],
    }
    # 3. Emploi & Seances
    emp_rows = [[x.get('day', ''), x.get('time', ''), x.get('room', ''), x.get('subject', ''), x.get('level', ''), x.get('teacher', ''), 'Emploi fixe'] for x in tt]
    for x in sess:
        emp_rows.append([x.get('date', ''), f"{x.get('start_time', '')}-{x.get('end_time', '')}", x.get('room', ''), x.get('subject', ''), x.get('niveau', ''), tmap.get(x.get('teacher'), x.get('teacher', '')), f"Séance ({x.get('hours', 0)}h)"])
    s_emploi = {
        'id': 'emploi', 'title': 'Emploi & Séances', 'icon': '📅',
        'cols': ['Jour / Date', 'Horaire', 'Salle', 'Matière', 'Niveau', 'Professeur', 'Type'],
        'rows': emp_rows,
    }
    # 4. Finance
    fin_rows = []
    for i in invs:
        fin_rows.append(['Facture', i.get('date', ''), i.get('no', ''), i.get('client', ''), i.get('label', ''), num(i.get('amount')), 'Payée' if i.get('paid') else 'Impayée', i.get('method', ''), i.get('deadline', '')])
    for p in pays:
        fin_rows.append(['Paiement', p.get('date', ''), '', '', p.get('label', ''), num(p.get('amount')), 'Encaissé', p.get('method', 'Espèces'), ''])
    for e in exps:
        fin_rows.append(['Dépense', e.get('date', ''), '', '', e.get('label', ''), -abs(num(e.get('amount'))), 'Sortie', '', ''])
    s_finance = {
        'id': 'finance', 'title': 'Finance & Paiements', 'icon': '💰',
        'cols': ['Type', 'Date', 'N°', 'Client', 'Libellé', 'Montant (DT)', 'Statut', 'Mode', 'Échéance'],
        'rows': fin_rows,
    }
    # 5. Profs
    _studs_map_sh = {x.get('id'): x for x in studs}
    _prof_rows = []
    for t in teas:
        _ts = [x for x in sess if x.get('teacher') == t.get('id') and x.get('tp') and x.get('t_status') != 'absent']
        _hrs = round(sum(num(x.get('hours')) for x in _ts), 2)
        _due = 0.0
        for x in _ts:
            _rt, _ = teacher_rate_for_level(t, x.get('level', ''), x.get('subject', ''), x.get('att'), _studs_map_sh)
            _due += num(x.get('hours')) * _rt
        _lr_map = sanitize_level_rates(t.get('level_rates'))
        _lr_str = ' | '.join(f'{k}: {v:g} DT' for k, v in _lr_map.items())
        _prof_rows.append([t.get('nom', ''), t.get('matiere', ''), t.get('tel', ''), num(t.get('rate')), _lr_str, _hrs, round(_due, 3), t.get('email', '')])
    s_profs = {
        'id': 'profs', 'title': 'Professeurs & Salaires', 'icon': '👨‍🏫',
        'cols': ['Nom', 'Matière', 'Téléphone', 'Tarif standard (DT)', 'Tarifs / Niveau', 'Heures', 'Total Dû (DT)', 'Email'],
        'rows': _prof_rows,
    }
    # 6. Absences
    abs_rows = []
    for x in sess:
        if x.get('t_status') in ('absent', 'retard'):
            abs_rows.append([x.get('date', ''), 'Professeur', tmap.get(x.get('teacher'), ''), x.get('subject', ''), x.get('t_status', ''), x.get('t_late', 0)])
        for sid, stv in (x.get('att') or {}).items():
            nv = norm_att(stv)
            if nv in ('absent', 'retard'):
                abs_rows.append([x.get('date', ''), 'Élève', smap.get(sid, sid), x.get('subject', ''), nv, ''])
    s_absences = {
        'id': 'absences', 'title': 'Absences & Retards', 'icon': '📋',
        'cols': ['Date', 'Type', 'Nom', 'Matière', 'Statut', 'Retard (min)'],
        'rows': abs_rows,
    }
    # 7. Appels & Biblio
    ab_rows = [['Commande Biblio', o.get('date', ''), o.get('client', ''), o.get('tel', ''), num(o.get('total')), o.get('status', '')] for o in ords]
    try:
        for c in db.execute('SELECT * FROM calls ORDER BY created DESC LIMIT 100').fetchall():
            at_dt = datetime.fromtimestamp(float(c['created'] or time.time()), TUNIS_TZ).strftime('%Y-%m-%d %H:%M')
            ab_rows.append(['Appel Vocal', at_dt, c['name'], c['initiator'], 0, c['status']])
    except Exception:
        pass
    s_ab = {
        'id': 'appels_biblio', 'title': 'Appels & Bibliothèque', 'icon': '📞',
        'cols': ['Catégorie', 'Date', 'Nom / Client', 'Détail', 'Montant (DT)', 'Statut'],
        'rows': ab_rows,
    }
    return [s_eleves, s_groupes, s_emploi, s_finance, s_profs, s_absences, s_ab]


def sheet_to_csv(sheet):
    import csv, io
    def _safe_csv(val):
        s = str(val if val is not None else '')
        if s and s[0] in ('=', '+', '-', '@', '\t', '\r'):
            return "'" + s
        return s
    buf = io.StringIO()
    w = csv.writer(buf, delimiter=';')
    w.writerow([_safe_csv(c) for c in sheet['cols']])
    for row in sheet['rows']:
        w.writerow([_safe_csv(v) for v in row])
    return '\ufeff' + buf.getvalue()


def sheets_to_excel_xml(sheets):
    import html as _h
    ws_parts = []
    for sh in sheets:
        name = re.sub(r'[\\/*?:\[\]]', '', sh['title'])[:30] or sh['id']
        rows_xml = ['<Row>' + ''.join(f'<Cell><Data ss:Type="String">{_h.escape(str(c))}</Data></Cell>' for c in sh['cols']) + '</Row>']
        for r in sh['rows']:
            cells = []
            for v in r:
                if isinstance(v, (int, float)) and not isinstance(v, bool):
                    cells.append(f'<Cell><Data ss:Type="Number">{v}</Data></Cell>')
                else:
                    cells.append(f'<Cell><Data ss:Type="String">{_h.escape(str(v if v is not None else ""))}</Data></Cell>')
            rows_xml.append('<Row>' + ''.join(cells) + '</Row>')
        ws_parts.append(f'<Worksheet ss:Name="{_h.escape(name)}"><Table>{"".join(rows_xml)}</Table></Worksheet>')
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<?mso-application progid="Excel.Sheet"?>\n'
        '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" '
        'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">'
        + ''.join(ws_parts) + '</Workbook>'
    )


def auto_sync_sheet_for_kind(kind):
    cat = _KIND_TO_SHEET.get(kind)
    if not cat:
        return
    # Local automatic CSV save per category
    if not IS_VERCEL:
        try:
            sdir = os.path.join(BASE, 'sheets_auto')
            os.makedirs(sdir, exist_ok=True)
            sh = next((s for s in build_auto_sheets() if s['id'] == cat), None)
            if sh:
                with open(os.path.join(sdir, f'{cat}.csv'), 'w', encoding='utf-8') as f:
                    f.write(sheet_to_csv(sh))
        except Exception:
            pass
    # Optional Google Sheets Apps Script Webhook (100% free live auto-sync!)
    wh = clean(site().get('sheets_webhook_url'), 400)
    if wh and wh.startswith('https://'):
        sh = next((s for s in build_auto_sheets() if s['id'] == cat), None)
        if sh:
            def _push():
                try:
                    req = urllib.request.Request(
                        wh,
                        data=json.dumps({'sheet': sh['title'], 'category': cat, 'cols': sh['cols'], 'rows': sh['rows'], 'updated_at': now_iso()}).encode(),
                        headers={'Content-Type': 'application/json', 'User-Agent': 'CentreExcellence/1.0'}
                    )
                    urllib.request.urlopen(req, timeout=4).read()
                except Exception:
                    pass
            threading.Thread(target=_push, daemon=True).start()


def check_verify_token(tok, kind, value):
    if not tok:
        return False
    data = verify_token(str(tok))
    if not data or not data.get('verified') or data.get('kind') != kind:
        return False
    expected = clean(value, 120).lower() if kind == 'email' else norm_phone(value)
    return data.get('value') == expected


def get_messaging_cfg():
    saved = {}
    try:
        r = db.execute("SELECT v FROM settings WHERE k='messaging'").fetchone()
        if r:
            saved = dec_doc(r['v'])
    except Exception:
        saved = {}
    def _v(env_k, key, default=''):
        return (os.environ.get(env_k) or saved.get(key) or default).strip()
    return {
        'smtp_host': _v('SMTP_HOST', 'smtp_host', 'smtp.gmail.com'),
        'smtp_port': int(_v('SMTP_PORT', 'smtp_port', '587') or '587'),
        'smtp_user': _v('SMTP_USER', 'smtp_user', ''),
        'smtp_pass': _v('SMTP_PASS', 'smtp_pass', ''),
        'smtp_from': _v('SMTP_FROM', 'smtp_from', ''),
        'resend_key': _v('RESEND_API_KEY', 'resend_key', ''),
        'textbee_key': _v('TEXTBEE_API_KEY', 'textbee_key', ''),
        'textbee_device': _v('TEXTBEE_DEVICE_ID', 'textbee_device', ''),
        'twilio_sid': _v('TWILIO_SID', 'twilio_sid', ''),
        'twilio_token': _v('TWILIO_TOKEN', 'twilio_token', ''),
        'twilio_from': _v('TWILIO_FROM', 'twilio_from', ''),
    }


def send_real_email(to_email, subject, text_body):
    cfg = get_messaging_cfg()
    sender = cfg['smtp_from'] or cfg['smtp_user'] or site().get('email', 'contact@excellence.tn')
    if cfg['resend_key']:
        try:
            payload = json.dumps({'from': sender, 'to': [to_email], 'subject': subject, 'text': text_body}).encode()
            req = urllib.request.Request(
                'https://api.resend.com/emails', data=payload,
                headers={'Authorization': f"Bearer {cfg['resend_key']}", 'Content-Type': 'application/json'}
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                if 200 <= resp.status < 300:
                    return True, ''
        except Exception as e:
            return False, f'Erreur Resend: {e}'
    if cfg['smtp_user'] and cfg['smtp_pass']:
        try:
            msg = EmailMessage()
            msg['Subject'] = subject
            msg['From'] = sender
            msg['To'] = to_email
            msg.set_content(text_body)
            port = cfg['smtp_port']
            if port == 465:
                with smtplib.SMTP_SSL(cfg['smtp_host'], port, timeout=10, context=ssl.create_default_context()) as s:
                    s.login(cfg['smtp_user'], cfg['smtp_pass'])
                    s.send_message(msg)
            else:
                with smtplib.SMTP(cfg['smtp_host'], port, timeout=10) as s:
                    s.starttls(context=ssl.create_default_context())
                    s.login(cfg['smtp_user'], cfg['smtp_pass'])
                    s.send_message(msg)
            return True, ''
        except Exception as e:
            return False, f'Erreur SMTP: {e}'
    return False, 'SMTP / Resend non configuré'


def _norm_tn_phone(raw_phone):
    p = re.sub(r'[\s\-\.\(\)]+', '', str(raw_phone or '').strip())
    if not p:
        return ''
    if p.startswith('00'):
        p = '+' + p[2:]
    elif p.startswith('216') and len(p) == 11:
        p = '+' + p
    elif re.fullmatch(r'\d{8}', p):
        p = '+216' + p
    elif not p.startswith('+'):
        p = '+' + p
    return p


def _sms_ascii(text):
    import unicodedata
    s = str(text or '').replace('—', '-').replace('–', '-').replace("’", "'").replace('«', '"').replace('»', '"')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode('ascii')
    return re.sub(r'\s+', ' ', s).strip()[:150]


def send_real_sms(to_phone, text_body):
    cfg = get_messaging_cfg()
    norm_phone = _norm_tn_phone(to_phone)
    clean_body = _sms_ascii(text_body)
    if not norm_phone:
        return False, 'Numéro de téléphone invalide'
    if cfg['textbee_key']:
        endpoints = []
        dev_id = cfg['textbee_device']
        if dev_id:
            endpoints.append((
                f"https://api.textbee.dev/api/v1/gateway/devices/{urllib.parse.quote(dev_id, safe='')}/send-sms",
                {'recipients': [norm_phone], 'message': clean_body, 'simSlotIndex': 0},
            ))
        endpoints.append((
            'https://api.textbee.dev/api/v1/gateway/send-sms',
            {'recipients': [norm_phone], 'message': clean_body, 'simSlotIndex': 0, **({'deviceId': dev_id} if dev_id else {})},
        ))
        last_err = ''
        for url, body_obj in endpoints:
            try:
                req = urllib.request.Request(
                    url,
                    data=json.dumps(body_obj).encode(),
                    headers={
                        'x-api-key': cfg['textbee_key'],
                        'Content-Type': 'application/json',
                        'User-Agent': 'CentreExcellence/1.0',
                    },
                )
                with urllib.request.urlopen(req, timeout=8) as resp:
                    if 200 <= resp.status < 300:
                        return True, ''
            except urllib.error.HTTPError as e:
                last_err = f'Erreur SMS TextBee ({e.code})'
                if e.code == 404 and len(endpoints) > 1:
                    continue
                return False, last_err
            except Exception as e:
                last_err = f'Erreur SMS TextBee: {e}'
                break
        if last_err:
            return False, last_err
    if cfg['twilio_sid'] and cfg['twilio_token'] and cfg['twilio_from']:
        try:
            url = f"https://api.twilio.com/2010-04-01/Accounts/{cfg['twilio_sid']}/Messages.json"
            data = urllib.parse.urlencode({'To': norm_phone, 'From': cfg['twilio_from'], 'Body': text_body}).encode()
            auth = base64.b64encode(f"{cfg['twilio_sid']}:{cfg['twilio_token']}".encode()).decode()
            req = urllib.request.Request(url, data=data, headers={'Authorization': f'Basic {auth}'})
            with urllib.request.urlopen(req, timeout=10) as resp:
                if 200 <= resp.status < 300:
                    return True, ''
        except Exception as e:
            return False, f'Erreur SMS Twilio: {e}'
    return False, 'Fournisseur SMS (TextBee / Twilio) non configuré'


def send_web_push(title, body, link='#/', user_id=None, role=None, extra=None, exclude_owner=False):
    if not HAS_WEBPUSH or not _VAPID_OBJ:
        return 0
    try:
        if user_id:
            rows = db.execute('SELECT endpoint, sub_json FROM push_subs WHERE user_id=?', (user_id,)).fetchall()
        elif role == 'admin' and exclude_owner:
            rows = db.execute(
                "SELECT ps.endpoint, ps.sub_json FROM push_subs ps "
                "JOIN users us ON us.id=ps.user_id "
                "WHERE us.role='admin' AND COALESCE(us.is_owner,0)=0 AND COALESCE(us.blocked,0)=0"
            ).fetchall()
        elif role:
            rows = db.execute('SELECT endpoint, sub_json FROM push_subs WHERE role=?', (role,)).fetchall()
        else:
            return 0
        if not rows:
            return 0
        payload = json.dumps({'title': title, 'body': body, 'link': link, **(extra or {})})
        subs = [(r['endpoint'], json.loads(r['sub_json'])) for r in rows[:8]]
        gone_eps = []
        def _send_one(ep, sub):
            try:
                webpush(
                    subscription_info=sub,
                    data=payload,
                    vapid_private_key=_VAPID_OBJ,
                    vapid_claims={'sub': 'mailto:contact@excellence.tn'},
                    headers={'Urgency': 'high'},
                    ttl=120,
                    timeout=2.5,
                )
                return 1
            except Exception as e:
                print('WEBPUSH ERR:', type(e).__name__, str(e)[:120])
                code = getattr(getattr(e, 'response', None), 'status_code', 0)
                if code in (404, 410):
                    gone_eps.append(ep)
                return 0
        ex = ThreadPoolExecutor(max_workers=min(6, len(subs)))
        futs = [ex.submit(_send_one, ep, sub) for ep, sub in subs]
        done, _ = futures_wait(futs, timeout=2.8)
        ex.shutdown(wait=False)
        sent = sum(f.result() for f in done if not f.exception())
        for ep in gone_eps:
            try:
                db.execute('DELETE FROM push_subs WHERE endpoint=?', (ep,))
            except Exception:
                pass
        return sent
    except Exception as e:
        print('WEBPUSH OUTER ERR:', e)
        return 0


_FCM_ACCESS_CACHE = {'tok': '', 'exp': 0.0}


def _get_fcm_oauth_token(sa):
    if _FCM_ACCESS_CACHE['tok'] and time.time() < _FCM_ACCESS_CACHE['exp'] - 60:
        return _FCM_ACCESS_CACHE['tok']
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding
    now = int(time.time())
    hdr = base64.urlsafe_b64encode(json.dumps({'alg': 'RS256', 'typ': 'JWT'}).encode()).rstrip(b'=')
    clm = base64.urlsafe_b64encode(json.dumps({
        'iss': sa['client_email'],
        'scope': 'https://www.googleapis.com/auth/firebase.messaging',
        'aud': 'https://oauth2.googleapis.com/token',
        'iat': now,
        'exp': now + 3500,
    }).encode()).rstrip(b'=')
    key = serialization.load_pem_private_key(sa['private_key'].encode(), password=None)
    sig = base64.urlsafe_b64encode(key.sign(hdr + b'.' + clm, padding.PKCS1v15(), hashes.SHA256())).rstrip(b'=')
    jwt_str = (hdr + b'.' + clm + b'.' + sig).decode()
    body = urllib.parse.urlencode({'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion': jwt_str}).encode()
    req = urllib.request.Request('https://oauth2.googleapis.com/token', data=body, headers={'Content-Type': 'application/x-www-form-urlencoded'})
    with urllib.request.urlopen(req, timeout=3) as r:
        d = json.loads(r.read().decode())
        _FCM_ACCESS_CACHE['tok'] = d['access_token']
        _FCM_ACCESS_CACHE['exp'] = now + int(d.get('expires_in', 3500))
        return d['access_token']


_LAST_FCM_ERR = ''


def send_fcm_data(data_map, user_id=None, role=None, exclude_owner=False):
    global _LAST_FCM_ERR
    raw_sa = os.environ.get('FCM_SERVICE_ACCOUNT_JSON', '').strip()
    if not raw_sa:
        _LAST_FCM_ERR = 'FCM_SERVICE_ACCOUNT_JSON not set on Vercel'
        return 0
    try:
        sa = json.loads(raw_sa)
        proj = sa.get('project_id')
        if not proj:
            _LAST_FCM_ERR = 'project_id missing in FCM_SERVICE_ACCOUNT_JSON'
            return 0
        if user_id:
            rows = db.execute('SELECT token FROM fcm_tokens WHERE user_id=?', (user_id,)).fetchall()
        elif role == 'admin' and exclude_owner:
            rows = db.execute(
                "SELECT ft.token FROM fcm_tokens ft "
                "JOIN users us ON us.id=ft.user_id "
                "WHERE us.role='admin' AND COALESCE(us.is_owner,0)=0 AND COALESCE(us.blocked,0)=0"
            ).fetchall()
        elif role:
            rows = db.execute('SELECT token FROM fcm_tokens WHERE role=?', (role,)).fetchall()
        else:
            return 0
        if not rows:
            _LAST_FCM_ERR = 'No fcm_tokens registered for target'
            return 0
        access_tok = _get_fcm_oauth_token(sa)
        url = f'https://fcm.googleapis.com/v1/projects/{proj}/messages:send'
        str_data = {str(k): str(v) for k, v in (data_map or {}).items()}
        tokens = [r['token'] for r in rows[:8]]
        gone_toks = []
        errs = []
        def _send_one(tok):
            is_call = (str_data.get('type') == 'incoming_call')
            msg = {'message': {'token': tok, 'data': str_data, 'android': {'priority': 'HIGH', 'ttl': '60s'}}}
            if not is_call and str_data.get('title'):
                # OS-level FCM notification so Android displays it even if the app was completely swiped/closed!
                msg['message']['notification'] = {
                    'title': str_data.get('title', "Centre l'Excellence"),
                    'body': str_data.get('body', ''),
                }
                msg['message']['android']['notification'] = {
                    'channel_id': 'ce_general_v1',
                    'sound': 'default',
                    'default_vibrate_timings': True,
                    'notification_priority': 'PRIORITY_MAX',
                }
            try:
                req = urllib.request.Request(url, data=json.dumps(msg).encode(), headers={'Authorization': f'Bearer {access_tok}', 'Content-Type': 'application/json'})
                with urllib.request.urlopen(req, timeout=2.5):
                    return 1
            except urllib.error.HTTPError as e:
                eb = e.read().decode('utf-8', 'ignore')[:160]
                errs.append(f'HTTP {e.code}: {eb}')
                if e.code in (404, 410):
                    gone_toks.append(tok)
                return 0
            except Exception as e:
                errs.append(str(e)[:120])
                print('FCM SEND ERR:', e)
                return 0
        ex = ThreadPoolExecutor(max_workers=min(6, len(tokens)))
        futs = [ex.submit(_send_one, t) for t in tokens]
        done, _ = futures_wait(futs, timeout=2.8)
        ex.shutdown(wait=False)
        sent = sum(f.result() for f in done if not f.exception())
        _LAST_FCM_ERR = '' if sent > 0 else ('; '.join(errs) or 'timeout')
        for tok in gone_toks:
            try:
                db.execute('DELETE FROM fcm_tokens WHERE token=?', (tok,))
            except Exception:
                pass
        return sent
    except Exception as e:
        _LAST_FCM_ERR = f'{type(e).__name__}: {str(e)[:140]}'
        print('FCM OUTER ERR:', e)
        return 0


def notify(title, body, link='', role=None, user_id=None, nid=None, skip_push=False):
    is_demo = bool(nid)
    nid = nid or uuid.uuid4().hex[:10]
    db.execute('INSERT OR IGNORE INTO notifications VALUES(?,?,?,?,?,?,0,?)',
               (nid, user_id, role, title, body, link, now_iso()))
    db.commit()
    if not is_demo and not skip_push:
        send_fcm_data({'type': 'notification', 'title': title, 'body': body, 'link': link or '#/'}, user_id=user_id, role=role)
        send_web_push(title, body, link or '#/', user_id=user_id, role=role)


def sanitize_attachment(att):
    if not isinstance(att, dict):
        return None
    data = str(att.get('data') or '')
    if not data or len(data) > 4_800_000:
        return None
    if not re.match(r'^data:(image/(png|jpeg|jpg|webp|gif)|application/pdf);base64,[A-Za-z0-9+/=\s]+$', data):
        return None
    return {
        'name': clean(att.get('name'), 120) or 'piece-jointe',
        'type': clean(att.get('type'), 60) or ('application/pdf' if data.startswith('data:application/pdf') else 'image/jpeg'),
        'data': data
    }


def mark_admin_notif_read(link):
    db.execute("UPDATE notifications SET read=1 WHERE role='admin' AND link=? AND read=0", (link,))
    db.commit()


def get_live_analytics(include_users=False):
    global _LAST_PRESENCE_PRUNE
    ck = 'analytics_adm' if include_users else 'analytics_pub'
    cached = _cache_get(ck, 10)
    if cached is not None:
        return cached
    now_ts = time.time()
    cutoff = now_ts - 95
    if now_ts - _LAST_PRESENCE_PRUNE > 300:
        _LAST_PRESENCE_PRUNE = now_ts
        db.execute('DELETE FROM presence WHERE last_seen < ?', (now_ts - 600,))
    online_rows = db.execute(
        'SELECT sid, user_id, name, email, role, page, device, last_seen FROM presence WHERE last_seen >= ? ORDER BY last_seen DESC',
        (cutoff,)
    ).fetchall()
    tday = today()
    vrow = db.execute(
        'SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN day=? THEN 1 ELSE 0 END),0) AS td, COUNT(DISTINCT CASE WHEN day=? THEN sid END) AS uniq FROM views',
        (tday, tday)
    ).fetchone() or {'total': 0, 'td': 0, 'uniq': 0}
    pviews = {
        r['target_id']: r['c']
        for r in db.execute("SELECT target_id, COUNT(*) AS c FROM views WHERE page='product' AND target_id != '' GROUP BY target_id").fetchall()
    }
    res = {
        'online_count': len(online_rows),
        'views_total': vrow['total'],
        'views_today': vrow['td'],
        'unique_today': vrow['uniq'],
        'product_views': pviews,
    }
    if include_users:
        res['online_users'] = [{
            'sid': r['sid'],
            'user_id': r['user_id'],
            'name': r['name'] or 'Visiteur',
            'email': r['email'] or '',
            'role': r['role'] or 'visiteur',
            'page': r['page'] or 'Accueil',
            'device': r['device'] or 'PC',
            'seconds_ago': max(0, int(now_ts - r['last_seen'])),
        } for r in online_rows]
        page_rows = db.execute("SELECT page, COUNT(*) AS c FROM views WHERE page != 'product' GROUP BY page ORDER BY c DESC LIMIT 12").fetchall()
        res['by_page'] = [{'page': r['page'], 'count': r['c']} for r in page_rows]
        min_day = day_offset(6)
        day_rows = {
            r['day']: (r['c'], r['u'])
            for r in db.execute('SELECT day, COUNT(*) AS c, COUNT(DISTINCT sid) AS u FROM views WHERE day >= ? GROUP BY day', (min_day,)).fetchall()
        }
        res['by_day'] = [
            {'day': day_offset(i), 'count': day_rows.get(day_offset(i), (0, 0))[0], 'unique': day_rows.get(day_offset(i), (0, 0))[1]}
            for i in range(6, -1, -1)
        ]
    return _cache_set(ck, res)


def next_no():
    return 'F%s-%04d' % (date.today().year, len(lst('invoices')) + 1)


def make_invoice(client, label, amount, paid, student_id=None, order_id=None, inv_date=None, deadline=None, user_id=None):
    d = inv_date or today()
    if not deadline:
        try:
            dt = datetime.strptime(d, '%Y-%m-%d').date() + timedelta(days=10)
            deadline = dt.isoformat()
        except Exception:
            deadline = today()
    inv = put('invoices', {
        'no': next_no(), 'date': d, 'deadline': deadline, 'client': client, 'label': label,
        'amount': num(amount), 'paid': bool(paid), 'student_id': student_id, 'order_id': order_id, 'user_id': user_id
    })
    if paid:
        put('payments', {'date': d, 'invoice': inv['id'], 'label': inv['no'] + ' - ' + client, 'amount': num(amount)})
    return inv


def seed_demo_data():
    """Populate realistic Tunisian demo students, teachers, sessions, finance, orders & registrations."""
    mth = today()[:7]

    # Demo client user
    client_uid = None
    if not db.execute("SELECT 1 FROM users WHERE email='parent@excellence.tn'").fetchone():
        client_uid = add_user('parent@excellence.tn', 'Sonia Ben Ali', 'client', None, 'client123')
    else:
        client_uid = db.execute("SELECT id FROM users WHERE email='parent@excellence.tn'").fetchone()['id']

    # Demo teachers + accounts (deterministic IDs so Vercel instances stay consistent)
    t_defs = [
        ('tea-1', 'Prof. Karim Belhaj', 'Mathématiques', '+216 98 412 300', 45.0, 'karim@excellence.tn'),
        ('tea-2', 'Prof. Amira Jaziri', 'Physique-Chimie', '+216 55 219 840', 42.0, 'amira@excellence.tn'),
        ('tea-3', 'Prof. Sami Dridi', 'Français & Anglais', '+216 22 604 115', 38.0, 'sami@excellence.tn'),
    ]
    teachers = []
    for tid, nom, mat, tel, rate, email in t_defs:
        t = put('teachers', {'id': tid, 'nom': nom, 'matiere': mat, 'tel': tel, 'rate': rate, 'email': email})
        teachers.append(t)
        if not db.execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone():
            tuid = add_user(email, nom, 'prof', t['id'], 'prof123')
            notify("Bienvenue dans votre Espace Professeur",
                   "Retrouvez ici vos séances, le suivi des présences et votre relevé mensuel.",
                   '#/prof', user_id=tuid, nid=f'notif-demo-prof-{tid}')

    # Demo students (deterministic IDs, link Youssef & Mehdi to parent@excellence.tn)
    s_defs = [
        ('stu-1', 'Youssef Ben Ali', 'Bac Maths', '+216 98 111 201', 140.0, 'parent@excellence.tn', client_uid),
        ('stu-2', 'Nour Trabelsi', '3ème Sciences', '+216 55 320 412', 120.0, 'trabelsi.parent@gmail.com', None),
        ('stu-3', 'Mehdi Gharbi', 'Bac Sciences', '+216 22 874 510', 140.0, 'parent@excellence.tn', client_uid),
        ('stu-4', 'Sarra Mansouri', '9ème Année', '+216 97 540 219', 100.0, 'mansouri.parent@gmail.com', None),
        ('stu-5', 'Aziz Khelifi', '2ème Sciences', '+216 50 612 330', 110.0, 'khelifi.parent@gmail.com', None),
        ('stu-6', 'Ines Bouazizi', 'Bac Maths', '+216 29 445 780', 140.0, 'bouazizi.parent@gmail.com', None),
    ]
    students = [put('students', {'id': sid, 'nom': n, 'niveau': lv, 'tel': tel, 'fee': fee, 'parent_email': pe, 'user_id': puid}) for sid, n, lv, tel, fee, pe, puid in s_defs]

    # Demo sessions in current month (supports 'present', 'retard', 'absent', start_time, end_time, room)
    d1 = mth + '-02'
    d2 = mth + '-05'
    d3 = mth + '-07'
    d4 = mth + '-10'
    d5 = today()
    s0, s1, s2, s3, s4, s5 = [s['id'] for s in students]
    t0, t1, t2 = [t['id'] for t in teachers]

    put('sessions', {'id': 'ses-1', 'date': d1, 'start_time': '17:00', 'end_time': calc_end_time('17:00', 2.0), 'room': 'Salle 1', 'teacher': t0, 'subject': 'Maths Bac — Analyse', 'hours': 2.0, 'tp': True, 't_status': 'present', 't_late': 0, 'attendance_done': True, 'att': {s0: 'present', s2: 'present', s5: 'present'}})
    put('sessions', {'id': 'ses-2', 'date': d2, 'start_time': '17:30', 'end_time': calc_end_time('17:30', 2.0), 'room': 'Labo Physique', 'teacher': t1, 'subject': 'Physique — Électricité', 'hours': 2.0, 'tp': True, 't_status': 'retard', 't_late': 10, 'attendance_done': True, 'att': {s0: 'present', s1: 'absent', s2: 'retard', s4: 'present'}})
    put('sessions', {'id': 'ses-3', 'date': d3, 'start_time': '17:00', 'end_time': calc_end_time('17:00', 2.0), 'room': 'Salle 1', 'teacher': t0, 'subject': 'Maths Bac — Probabilités', 'hours': 2.0, 'tp': True, 't_status': 'present', 't_late': 0, 'attendance_done': True, 'att': {s0: 'present', s2: 'absent', s5: 'present'}})
    put('sessions', {'id': 'ses-4', 'date': d4, 'start_time': '15:00', 'end_time': calc_end_time('15:00', 1.5), 'room': 'Salle 2', 'teacher': t2, 'subject': 'Français — Méthodologie Essai', 'hours': 1.5, 'tp': True, 't_status': 'present', 't_late': 0, 'attendance_done': True, 'att': {s1: 'present', s3: 'retard', s4: 'present'}})
    put('sessions', {'id': 'ses-5', 'date': d5, 'start_time': '09:00', 'end_time': calc_end_time('09:00', 1.5), 'room': 'Labo Physique', 'teacher': t1, 'subject': 'Chimie — Cinétique', 'hours': 1.5, 'tp': True, 't_status': 'present', 't_late': 0, 'attendance_done': True, 'att': {s0: 'present', s1: 'present', s2: 'present', s5: 'absent'}})

    # Live ongoing session for Prof. Karim (inside the 15-min attendance window!)
    live_start = (now_tunis() - timedelta(minutes=3)).strftime('%H:%M')
    put('sessions', {
        'id': 'ses-live', 'date': today(), 'start_time': live_start,
        'end_time': calc_end_time(live_start, 1.5), 'room': 'Salle 1',
        'teacher': t0, 'subject': 'Maths Bac — Séance en direct', 'hours': 1.5,
        'tp': True, 't_status': 'pending', 't_late': 0, 'att': {},
        'attendance_done': False, 'by': 'admin'
    })

    # Demo pending session request from Prof. Amira
    put('session_requests', {
        'id': 'sreq-1', 'date': (now_tunis().date() + timedelta(days=2)).isoformat(),
        'start_time': '16:00', 'hours': 1.5, 'room': 'Labo Physique',
        'teacher': t1, 'teacher_name': 'Prof. Amira Jaziri',
        'subject': 'Physique — Révision Dipôle RC', 'notes': 'Séance supplémentaire avant le devoir de synthèse.',
        'status': 'attente', 'created_at': now_iso()
    })

    # Demo invoices & payments (link parent account Sonia Ben Ali to Youssef & Mehdi for payment tracking demo)
    dl_soon = (date.today() + timedelta(days=4)).isoformat()
    dl_late = (date.today() - timedelta(days=2)).isoformat()
    make_invoice(students[0]['nom'], f'Mensualité {mth}', 140.0, True, student_id=s0, inv_date=d1, deadline=dl_soon, user_id=client_uid)
    make_invoice(students[1]['nom'], f'Mensualité {mth}', 120.0, True, student_id=s1, inv_date=d2, deadline=dl_soon)
    make_invoice(students[2]['nom'], f'Mensualité {mth}', 140.0, False, student_id=s2, inv_date=d2, deadline=dl_soon, user_id=client_uid)
    make_invoice(students[3]['nom'], f'Mensualité {mth}', 100.0, True, student_id=s3, inv_date=d3, deadline=dl_soon)
    make_invoice(students[4]['nom'], f'Mensualité {mth}', 110.0, False, student_id=s4, inv_date=d4, deadline=dl_late)
    make_invoice(students[5]['nom'], f'Mensualité {mth}', 140.0, True, student_id=s5, inv_date=d4, deadline=dl_soon)

    # Demo chat thread
    put('chats', {
        'id': 'chat-1', 'thread': client_uid, 'sender_name': 'Sonia Ben Ali', 'sender_role': 'client',
        'text': "Bonjour ! Est-ce que je peux régler la mensualité de Mehdi samedi matin à l'accueil ?",
        'at': now_iso(), 'read_admin': False
    })
    put('chats', {
        'id': 'chat-2', 'thread': client_uid, 'sender_name': "Centre l'Excellence", 'sender_role': 'admin',
        'text': "Bonjour Mme Sonia ! Oui bien sûr, l'accueil est ouvert samedi de 08h00 à 20h00. Vous pouvez payer en espèces ou via D17.",
        'at': now_iso(), 'read_admin': True
    })

    # Demo expenses (including partial salary for Prof. Karim)
    put('expenses', {'id': 'exp-1', 'date': d1, 'label': f'Loyer du centre ({mth})', 'amount': 450.0})
    put('expenses', {'id': 'exp-2', 'date': d3, 'label': 'Facture STEG & Fibre Optique', 'amount': 95.5})
    put('expenses', {'id': 'exp-3', 'date': d4, 'label': f'Avance salaire Prof. Karim Belhaj {mth}', 'amount': 90.0, 'teacher': t0, 'month': mth})

    # Demo pending registrations (deterministic IDs)
    put('registrations', {
        'id': 'reg-1', 'date': d4, 'status': 'attente', 'user': client_uid,
        'nom': 'Sassi', 'prenom': 'Rania', 'naissance': '2009-04-18', 'niveau': '3ème',
        'matieres': 'Mathématiques, Physique-Chimie', 'parent': 'Sonia Ben Ali', 'tel': '+216 98 111 201',
        'email': 'parent@excellence.tn', 'notes': 'Disponible mercredi après-midi et samedi matin.'
    })
    put('registrations', {
        'id': 'reg-2', 'date': d5, 'status': 'attente', 'user': None,
        'nom': 'Ayari', 'prenom': 'Oussama', 'naissance': '2008-11-05', 'niveau': 'Bac',
        'matieres': 'Pack Bac (Maths, Physique)', 'parent': 'M. Ridha Ayari', 'tel': '+216 52 908 114',
        'email': '', 'notes': 'Souhaite intégrer le groupe Bac Maths.'
    })

    # Demo library orders
    prods = lst('products')
    if len(prods) >= 3:
        inv_ord = make_invoice('Sonia Ben Ali', f"Bibliothèque : {prods[2]['title']} x1", prods[2]['price'], True, inv_date=d3)
        put('orders', {
            'id': 'ord-1', 'date': d3, 'status': 'payée', 'client': 'Sonia Ben Ali', 'tel': '+216 98 111 201',
            'user': client_uid, 'total': prods[2]['price'], 'invoice_id': inv_ord['id'], 'invoice_no': inv_ord['no'],
            'items': [{'pid': prods[2]['id'], 'title': prods[2]['title'], 'qty': 1, 'price': prods[2]['price'], 'image': prods[2].get('image', '')}]
        })
        put('orders', {
            'id': 'ord-2', 'date': d5, 'status': 'attente', 'client': 'Mehdi Gharbi', 'tel': '+216 22 874 510',
            'user': None, 'total': prods[0]['price'] + prods[1]['price'],
            'items': [
                {'pid': prods[0]['id'], 'title': prods[0]['title'], 'qty': 1, 'price': prods[0]['price'], 'image': prods[0].get('image', '')},
                {'pid': prods[1]['id'], 'title': prods[1]['title'], 'qty': 1, 'price': prods[1]['price'], 'image': prods[1].get('image', '')},
            ]
        })

    # Demo client contact messages
    put('messages', {
        'id': 'msg-1', 'date': d4, 'status': 'nouveau', 'nom': 'Mme Leila Haddad',
        'tel': '+216 98 332 104', 'email': 'leila.haddad@exemple.tn',
        'sujet': 'Tarifs groupe Bac Maths',
        'message': "Bonjour, est-ce qu'il reste encore des places dans le groupe de Maths Bac du samedi matin ? Merci de me rappeler."
    })
    put('messages', {
        'id': 'msg-2', 'date': d5, 'status': 'nouveau', 'nom': 'Ahmed Chaabane',
        'tel': '+216 54 710 920', 'email': '',
        'sujet': 'Disponibilité Pack Bac',
        'message': "Bonjour, je souhaite savoir si le Pack Révision Bac est disponible dès aujourd'hui à la bibliothèque du centre."
    })

    # Demo notifications (deterministic IDs so they never duplicate or resurrect)
    notify("2 nouveaux messages clients", "Mme Leila Haddad et Ahmed Chaabane attendent une réponse.", '#/admin/msg', role='admin', nid='notif-demo-msg')
    notify("2 nouvelles inscriptions en attente", "Rania Sassi (3ème) et Oussama Ayari (Bac) attendent validation.", '#/admin/reg', role='admin', nid='notif-demo-reg')
    notify("Nouvelle commande bibliothèque", "Mehdi Gharbi — 2 articles (30.500 DT) à encaisser au centre.", '#/admin/lib', role='admin', nid='notif-demo-ord')
    notify("Factures impayées ce mois", "2 mensualités restent à encaisser (250.000 DT).", '#/admin/fin', role='admin', nid='notif-demo-fin')
    notify("Commande validée & payée", "Votre Pack Révision Bac a été facturé. Merci de votre confiance !", '#/account', user_id=client_uid, nid='notif-demo-client')


def init():
    if not USE_SUPABASE:
        db.executescript('''
    CREATE TABLE IF NOT EXISTS docs(kind TEXT, id TEXT, json TEXT, PRIMARY KEY(kind,id));
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, teacher_id TEXT, salt TEXT, hash TEXT, blocked INTEGER DEFAULT 0, phone TEXT DEFAULT '', is_owner INTEGER DEFAULT 0, phone_verified INTEGER DEFAULT 0, cin TEXT DEFAULT '', cin_photo TEXT DEFAULT '', contact_email TEXT DEFAULT '', pw_enc TEXT DEFAULT '', cin_photo_back TEXT DEFAULT '', cin_status TEXT DEFAULT '', avatar TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT, exp REAL);
    CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY, user_id TEXT, role TEXT, title TEXT, body TEXT, link TEXT, read INTEGER DEFAULT 0, created_at TEXT);
    CREATE TABLE IF NOT EXISTS reset_codes(email TEXT PRIMARY KEY, code TEXT, exp REAL);
    CREATE TABLE IF NOT EXISTS verify_codes(target TEXT PRIMARY KEY, kind TEXT, code TEXT, exp REAL);
    CREATE TABLE IF NOT EXISTS calls(id TEXT PRIMARY KEY, thread TEXT, name TEXT, initiator TEXT, status TEXT, offer TEXT, answer TEXT, created REAL, updated REAL, answered_at REAL DEFAULT 0, ended_at REAL DEFAULT 0, caller_id TEXT DEFAULT '', target_id TEXT DEFAULT '', caller_ice TEXT DEFAULT '[]', callee_ice TEXT DEFAULT '[]');
    CREATE TABLE IF NOT EXISTS push_subs(user_id TEXT, role TEXT, endpoint TEXT PRIMARY KEY, sub_json TEXT, updated REAL);
    CREATE TABLE IF NOT EXISTS fcm_tokens(user_id TEXT, role TEXT DEFAULT 'client', token TEXT PRIMARY KEY, updated REAL);
    CREATE TABLE IF NOT EXISTS presence(sid TEXT PRIMARY KEY, user_id TEXT, name TEXT, email TEXT, role TEXT, page TEXT, device TEXT, last_seen REAL);
    CREATE TABLE IF NOT EXISTS views(id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT, page TEXT, sid TEXT, target_id TEXT, created_at TEXT);
    ''')
        try:
            ccols = [r['name'] for r in db.execute('PRAGMA table_info(calls)').fetchall()]
            if 'caller_id' not in ccols:
                db.execute("ALTER TABLE calls ADD COLUMN caller_id TEXT DEFAULT ''")
            if 'target_id' not in ccols:
                db.execute("ALTER TABLE calls ADD COLUMN target_id TEXT DEFAULT ''")
            if 'caller_ice' not in ccols:
                db.execute("ALTER TABLE calls ADD COLUMN caller_ice TEXT DEFAULT '[]'")
            if 'callee_ice' not in ccols:
                db.execute("ALTER TABLE calls ADD COLUMN callee_ice TEXT DEFAULT '[]'")
        except Exception:
            pass
        try:
            pcols = [r['name'] for r in db.execute('PRAGMA table_info(push_subs)').fetchall()]
            if 'role' not in pcols:
                db.execute("ALTER TABLE push_subs ADD COLUMN role TEXT DEFAULT 'client'")
        except Exception:
            pass
        try:
            cols = [r['name'] for r in db.execute('PRAGMA table_info(users)').fetchall()]
            if 'blocked' not in cols:
                db.execute('ALTER TABLE users ADD COLUMN blocked INTEGER DEFAULT 0')
            if 'phone' not in cols:
                db.execute("ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''")
            if 'is_owner' not in cols:
                db.execute('ALTER TABLE users ADD COLUMN is_owner INTEGER DEFAULT 0')
            if 'phone_verified' not in cols:
                db.execute('ALTER TABLE users ADD COLUMN phone_verified INTEGER DEFAULT 0')
            if 'cin' not in cols:
                db.execute("ALTER TABLE users ADD COLUMN cin TEXT DEFAULT ''")
            if 'cin_photo' not in cols:
                db.execute("ALTER TABLE users ADD COLUMN cin_photo TEXT DEFAULT ''")
            if 'contact_email' not in cols:
                db.execute("ALTER TABLE users ADD COLUMN contact_email TEXT DEFAULT ''")
            if 'pw_enc' not in cols:
                db.execute("ALTER TABLE users ADD COLUMN pw_enc TEXT DEFAULT ''")
            if 'cin_photo_back' not in cols:
                db.execute("ALTER TABLE users ADD COLUMN cin_photo_back TEXT DEFAULT ''")
            if 'cin_status' not in cols:
                db.execute("ALTER TABLE users ADD COLUMN cin_status TEXT DEFAULT ''")
            if 'avatar' not in cols:
                db.execute("ALTER TABLE users ADD COLUMN avatar TEXT DEFAULT ''")
        except Exception:
            pass
    if USE_SUPABASE and db.execute("SELECT 1 FROM settings WHERE k='site'").fetchone():
        return
    if not db.execute("SELECT 1 FROM users WHERE role='admin'").fetchone():
        add_user('chamssjb@gmail.com', 'Chamss Eddine Jbeniany', 'admin', None, 'azel125', phone='+21621312947', is_owner=1)
    if not db.execute("SELECT 1 FROM settings WHERE k='site'").fetchone():
        db.execute("INSERT INTO settings VALUES('site',?)", (json.dumps(DEFAULT_SITE),))
    db.commit()


def norm_att(v):
    if v is True or v == 'present':
        return 'present'
    if v == 'retard':
        return 'retard'
    return 'absent'


def sync_auto_teacher_absences():
    global _LAST_AUTO_ABS
    now_t = time.time()
    if now_t - _LAST_AUTO_ABS < 60:
        return
    _LAST_AUTO_ABS = now_t
    """Auto-mark teacher ABSENT if they did not submit attendance within 15 minutes of session start."""
    now = now_tunis()
    teas = {t['id']: t['nom'] for t in lst('teachers')}
    for s in lst('sessions'):
        if s.get('attendance_done'):
            continue
        if s.get('t_status') != 'pending':
            continue
        start_dt, _ = parse_session_window(s.get('date'), s.get('start_time', '17:00'), s.get('hours', 1.5))
        elapsed_min = (now - start_dt).total_seconds() / 60.0
        if elapsed_min > 15:
            s['t_status'] = 'absent'
            s['tp'] = False
            s['auto_absent'] = True
            s['attendance_done'] = True
            s['att_mode'] = 'auto_15min'
            put('sessions', s)
            t_name = teas.get(s.get('teacher'), 'Professeur')
            notify(
                "Absence Prof automatique (15 min)",
                f"{t_name} n'a pas fait l'appel dans les 15 min ({s.get('subject', '')} · {s.get('date')} {s.get('start_time', '')})",
                '#/admin/ses', role='admin'
            )


def find_room_conflict(date_str, start_time, hours, room, exclude_id=None):
    if not room:
        return None
    new_s, new_e = parse_session_window(date_str, start_time, hours)
    for x in lst('sessions'):
        if exclude_id and x.get('id') == exclude_id:
            continue
        if x.get('date') == date_str and (x.get('room') or '').lower() == room.lower():
            ex_s, ex_e = parse_session_window(x.get('date'), x.get('start_time', '17:00'), x.get('hours', 1.5))
            if new_s < ex_e and ex_s < new_e:
                return x
    return None


def save_session_and_alert(b, actor_role='admin', existing_session=None, att_mode=None):
    """Save or update a session (with present/retard/absent for teacher & students) and dispatch Admin + Parent alerts."""
    if existing_session:
        tid = existing_session.get('teacher')
        subj = existing_session.get('subject') or 'Cours'
        s_date = existing_session.get('date') or today()
        start_time = existing_session.get('start_time') or '17:00'
        hours = num(existing_session.get('hours'), 1.5)
        room = existing_session.get('room') or 'Salle 1'
    else:
        tid = clean(b.get('teacher'), 40)
        subj = clean(b.get('subject'), 120) or ''
        s_date = clean(b.get('date'), 10) or today()
        start_time = clean(b.get('start_time'), 5) or '17:00'
        hours = num(b.get('hours'), 1.5)
        room = clean(b.get('room'), 60) or (site()['rooms'][0] if site().get('rooms') else 'Salle 1')

    t = get('teachers', tid)
    t_name = t['nom'] if t else 'Professeur'
    if not subj:
        subj = t.get('matiere') if t else 'Cours'

    end_time = calc_end_time(start_time, hours)
    raw_att = b.get('att') or {}
    att = {k: norm_att(v) for k, v in raw_att.items()}
    attendance_done = bool(b.get('attendance_done', True if att else False))

    t_status = clean(b.get('t_status'), 20)
    if t_status not in ('present', 'retard', 'absent', 'pending'):
        t_status = ('pending' if not attendance_done else ('present' if b.get('tp', True) else 'absent'))
    tp = t_status != 'absent'
    t_late = int(num(b.get('t_late'), 0)) if t_status == 'retard' else 0

    studs = {s['id']: s for s in lst('students')}
    alerts = []
    abs_names, ret_names = [], []
    if attendance_done:
        for sid, st_val in att.items():
            if st_val in ('absent', 'retard'):
                st = studs.get(sid)
                if not st:
                    continue
                if st_val == 'absent':
                    abs_names.append(st['nom'])
                    msg_txt = f"Alerte Absence — {st['nom']} a été marqué(e) ABSENT(E) à la séance « {subj} » du {s_date} à {start_time} ({room}, {t_name})."
                    title = f"Absence : {st['nom']}"
                else:
                    ret_names.append(st['nom'])
                    msg_txt = f"Alerte Retard — {st['nom']} est arrivé(e) EN RETARD à la séance « {subj} » du {s_date} à {start_time} ({room}, {t_name})."
                    title = f"Retard : {st['nom']}"
                puid = st.get('user_id')
                if not puid and st.get('parent_email'):
                    ur = db.execute('SELECT id FROM users WHERE email=?', (st['parent_email'].lower(),)).fetchone()
                    if ur:
                        puid = ur['id']
                if puid:
                    notify(title, msg_txt, '#/account', user_id=puid)
                    put('chats', {
                        'thread': puid, 'sender_name': f"Centre l'Excellence ({t_name})",
                        'sender_role': 'admin', 'text': msg_txt, 'at': now_iso(), 'read_admin': True
                    })
                alerts.append({
                    'student': st['nom'], 'status': st_val, 'tel': st.get('tel', ''),
                    'email': st.get('parent_email', ''), 'message': msg_txt
                })

    doc_data = {
        'date': s_date, 'start_time': start_time, 'end_time': end_time, 'room': room,
        'teacher': tid, 'subject': subj, 'hours': hours,
        'level': clean(b.get('level') or b.get('niveau') or (existing_session.get('level') if existing_session else ''), 60),
        'tp': tp, 't_status': t_status, 't_late': t_late, 'att': att,
        'attendance_done': attendance_done, 'by': actor_role, 'alerts': alerts,
        'att_mode': att_mode or ('auto_appel' if actor_role == 'prof' else 'admin'),
        'auto_absent': False,
    }
    if existing_session:
        doc_data['id'] = existing_session['id']
        doc_data['submitted_at'] = now_iso()
    doc = put('sessions', doc_data)

    if attendance_done:
        t_lbl = 'Présent' if t_status == 'present' else (f'Retard {t_late}min' if t_status == 'retard' else 'ABSENT')
        parts = [f"{t_name} ({t_lbl}) · {subj} ({room}, {start_time})"]
        if abs_names:
            parts.append('Absents: ' + ', '.join(abs_names))
        if ret_names:
            parts.append('Retards: ' + ', '.join(ret_names))
        notify("Appel enregistré — " + s_date, ' | '.join(parts), '#/admin/ses', role='admin')
    else:
        tu = db.execute('SELECT id FROM users WHERE teacher_id=?', (tid,)).fetchone()
        if tu:
            notify("Nouvelle séance planifiée", f"{s_date} à {start_time} · {subj} ({room}, {hours}h)", '#/prof', user_id=tu['id'])

    if actor_role == 'admin' and attendance_done:
        tu = db.execute('SELECT id FROM users WHERE teacher_id=?', (tid,)).fetchone()
        if tu:
            notify("Séance enregistrée", f"{s_date} à {start_time} · {subj} ({hours}h)", '#/prof', user_id=tu['id'])

    return doc, alerts


def _norm_level_key(s):
    import unicodedata
    txt = unicodedata.normalize('NFKD', str(s or '').strip().lower())
    txt = ''.join(ch for ch in txt if not unicodedata.combining(ch))
    return re.sub(r'\s+', ' ', txt)


def sanitize_level_rates(raw):
    if not isinstance(raw, dict):
        return {}
    out = {}
    for k, v in raw.items():
        kk = clean(k, 60)
        val = num(v, 0.0)
        if kk and val > 0:
            out[kk] = round(val, 3)
    return out


def infer_level_cycle(level_str):
    nk = _norm_level_key(level_str)
    if not nk:
        return ''
    if 'primaire' in nk or re.search(r'\b[1-6]\s*(?:ere|eme)?\s*p\b', nk):
        return 'Primaire'
    if 'college' in nk or re.search(r'\b[789]\s*(?:ere|eme)?\s*(?:annee|base|b)?\b', nk):
        return 'Collège'
    if 'bac' in nk or '4eme sec' in nk or 'terminale' in nk:
        return 'Baccalauréat'
    if '1ere sec' in nk or '1ere annee sec' in nk or re.search(r'\b1\s*sec\b', nk):
        return '1ère Secondaire'
    if '2eme sec' in nk or '2eme annee sec' in nk or re.search(r'\b2\s*sec\b', nk):
        return '2ème Secondaire'
    if '3eme sec' in nk or '3eme annee sec' in nk or re.search(r'\b3\s*sec\b', nk):
        return '3ème Secondaire'
    if 'langue' in nk:
        return 'Langues'
    if 'lycee' in nk or 'secondaire' in nk:
        return 'Lycée'
    return ''


def teacher_rate_for_level(teacher, level='', subject='', att=None, studs_map=None):
    eff_lvl = clean(level, 60)
    if not eff_lvl and att and studs_map:
        counts = {}
        for sid in att.keys():
            st_obj = studs_map.get(sid)
            nv = clean(st_obj.get('niveau') if isinstance(st_obj, dict) else '', 60)
            if nv:
                counts[nv] = counts.get(nv, 0) + 1
        if counts:
            eff_lvl = max(counts.items(), key=lambda kv: kv[1])[0]
    if not eff_lvl and subject:
        eff_lvl = infer_level_cycle(subject)

    lr = sanitize_level_rates(teacher.get('level_rates') if isinstance(teacher, dict) else None)
    norm_lr = {_norm_level_key(k): v for k, v in lr.items()}
    rate = None
    if eff_lvl:
        nk = _norm_level_key(eff_lvl)
        if nk in norm_lr:
            rate = norm_lr[nk]
        else:
            cyc = infer_level_cycle(eff_lvl)
            if cyc and _norm_level_key(cyc) in norm_lr:
                rate = norm_lr[_norm_level_key(cyc)]
            elif cyc in ('1ère Secondaire', '2ème Secondaire', '3ème Secondaire'):
                for fb_k in ('lycee', 'secondaire'):
                    if fb_k in norm_lr:
                        rate = norm_lr[fb_k]
                        break
    if rate is None or rate <= 0:
        rate = num(teacher.get('rate') if isinstance(teacher, dict) else 0.0)
    return round(float(rate), 3), (eff_lvl or 'Standard')


def summary(tid, mth):
    t = get('teachers', tid)
    if not t:
        return None
    studs_full = {s['id']: s for s in lst('students')}
    studs = {sid: s['nom'] for sid, s in studs_full.items()}
    ss = [s for s in lst('sessions') if s['teacher'] == tid and s['date'].startswith(mth)]
    hours = 0.0
    due = 0.0
    by_level_map = {}
    t_retards = sum(1 for s in ss if s.get('t_status') == 'retard')
    t_absences = sum(1 for s in ss if s.get('t_status') == 'absent')
    seen, pres, ret, absn = set(), 0, 0, 0
    out = []
    for s in ss:
        for i, v in s.get('att', {}).items():
            seen.add(i)
            nv = norm_att(v)
            if nv == 'present':
                pres += 1
            elif nv == 'retard':
                ret += 1
            else:
                absn += 1
        eff_rate, eff_lvl = teacher_rate_for_level(t, s.get('level', ''), s.get('subject', ''), s.get('att'), studs_full)
        is_counted = bool(s.get('tp') and s.get('t_status') != 'absent')
        counted_h = num(s['hours']) if is_counted else 0.0
        s_amt = round(counted_h * eff_rate, 3)
        hours += counted_h
        due += s_amt
        bl_key = (eff_lvl, eff_rate)
        bl_row = by_level_map.get(bl_key)
        if not bl_row:
            bl_row = {'level': eff_lvl, 'sessions': 0, 'hours': 0.0, 'rate': eff_rate, 'amount': 0.0}
            by_level_map[bl_key] = bl_row
        bl_row['sessions'] += 1
        bl_row['hours'] = round(bl_row['hours'] + counted_h, 3)
        bl_row['amount'] = round(bl_row['amount'] + s_amt, 3)
        out.append({
            'id': s['id'], 'date': s['date'], 'start_time': s.get('start_time', '17:00'),
            'end_time': s.get('end_time') or calc_end_time(s.get('start_time', '17:00'), s.get('hours', 1.5)),
            'room': s.get('room', 'Salle 1'),
            'subject': s.get('subject', ''), 'hours': s['hours'],
            'level': eff_lvl, 'rate': eff_rate, 'amount': s_amt,
            'tp': s.get('tp'), 't_status': s.get('t_status') or ('present' if s.get('tp') else 'absent'),
            't_late': s.get('t_late', 0), 'alerts': s.get('alerts', []),
            'attendance_done': s.get('attendance_done', bool(s.get('att'))),
            'auto_absent': s.get('auto_absent', False),
            'present': [studs.get(i, '?') for i, v in s.get('att', {}).items() if norm_att(v) == 'present'],
            'retard': [studs.get(i, '?') for i, v in s.get('att', {}).items() if norm_att(v) == 'retard'],
            'absent': [studs.get(i, '?') for i, v in s.get('att', {}).items() if norm_att(v) == 'absent']
        })
    due = round(due, 3)
    hours = round(hours, 3)
    paid = sum(num(e['amount']) for e in lst('expenses') if e.get('teacher') == tid and e.get('month') == mth)
    by_level = sorted(by_level_map.values(), key=lambda r: (-r['amount'], r['level']))
    tu_av = db.execute('SELECT avatar FROM users WHERE teacher_id=?', (tid,)).fetchone()
    return {
        'teacher': {
            'id': t['id'], 'nom': t['nom'], 'matiere': t.get('matiere'),
            'rate': num(t.get('rate')), 'level_rates': sanitize_level_rates(t.get('level_rates')),
            'tel': t.get('tel', ''), 'avatar': (tu_av['avatar'] if tu_av and tu_av['avatar'] else '')
        },
        'month': mth, 'sessions': out, 'hours': hours, 'by_level': by_level, 'students': len(seen),
        'present': pres, 'retard': ret, 'absent': absn, 't_retards': t_retards, 't_absences': t_absences,
        'due': due, 'paid': paid
    }


class H(BaseHTTPRequestHandler):
    server_version = 'Excellence'
    fails = {}

    def log_message(self, *a):
        pass

    def send(self, code, obj, headers=None):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'strict-origin-when-cross-origin')
        self.send_header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
        self.send_header('Permissions-Policy', 'camera=(), geolocation=(self), microphone=(self)')
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('X-Permitted-Cross-Domain-Policies', 'none')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(b)

    def body(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 9_000_000:
            return {'__too_large__': True}
        try:
            return json.loads(self.rfile.read(n) or b'{}')
        except ValueError:
            return {}

    def user(self):
        c = self.headers.get('Cookie', '')
        tok = next((p.split('=', 1)[1] for p in c.split('; ') if p.startswith('sid=')), None)
        if not tok:
            return None
        # Stateless HMAC token (works reliably across Vercel serverless instances)
        data = verify_token(tok)
        if data:
            em = data.get('email', '')
            ukey = 'u:' + em
            d = _cache_get(ukey, 15)
            if d is None:
                r = db.execute('SELECT * FROM users WHERE email=?', (em,)).fetchone()
                d = dict(r) if r else None
                if d:
                    _cache_set(ukey, d)
            if not d:
                return None
            if data.get('pv') and d.get('salt') and not secrets.compare_digest(str(data.get('pv')), str(d.get('salt'))[:8]):
                return None
            if d.get('blocked'):
                self._blocked_user = True
                return None
            return d
        # Fallback to DB session table
        r = db.execute('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.exp>?',
                       (tok, time.time())).fetchone()
        if r:
            d = dict(r)
            if d.get('blocked'):
                self._blocked_user = True
                return None
            return d
        return None

    def pub(self, u):
        cin_plain = dec_text(u.get('cin', ''))
        pv = bool(u.get('phone_verified')) or (u.get('role') == 'admin')
        has_photo = bool(u.get('cin_photo'))
        has_back = bool(u.get('cin_photo_back'))
        cin_st = str(u.get('cin_status') or '')
        pay_info = evaluate_client_payment(u, send_alerts=False) if u.get('role') == 'client' else {'suspended': False, 'alert_3d': False, 'credit': 0, 'next_deadline': None}
        return {
            'id': u['id'],
            'email': u['email'],
            'name': u['name'],
            'role': u['role'],
            'teacher_id': u.get('teacher_id'),
            'blocked': bool(u.get('blocked')),
            'phone': dec_text(u.get('phone', '')),
            'is_owner': bool(u.get('is_owner')),
            'phone_verified': pv,
            'cin': cin_plain,
            'has_cin_photo': has_photo,
            'has_cin_back': has_back,
            'cin_status': cin_st,
            'needs_kyc': bool(u.get('role') != 'admin' and (not pv or not cin_plain or not has_photo or not has_back or cin_st == 'rejected')),
            'payment_suspended': bool(pay_info.get('suspended')),
            'payment_alert_3d': bool(pay_info.get('alert_3d')),
            'payment_credit': float(pay_info.get('credit') or 0),
            'payment_deadline': pay_info.get('next_deadline'),
            'avatar': u.get('avatar') or '',
        }

    def cookie_payload(self, u_pub, salt):
        return {**{k: v for k, v in u_pub.items() if k != 'avatar'}, 'pv': str(salt)[:8], 'exp': time.time() + 7 * 86400}

    def do_GET(self):
        p = urlparse(self.path)
        q = parse_qs(p.query)
        if '_u' in q:
            return self.static('/uploads/' + q['_u'][0])
        if p.path.startswith('/api/') or '_p' in q:
            return self.api('GET', p)
        self.static(p.path)

    def do_POST(self):
        self.api('POST', urlparse(self.path))

    def do_PUT(self):
        self.api('PUT', urlparse(self.path))

    def do_DELETE(self):
        self.api('DELETE', urlparse(self.path))

    def static(self, path):
        if path == '/':
            path = '/index.html'
        if path.startswith('/uploads/'):
            f = os.path.normpath(os.path.join(UPLOADS, path[9:]))
            try:
                in_up = os.path.commonpath([os.path.abspath(UPLOADS), os.path.abspath(f)]) == os.path.abspath(UPLOADS)
            except Exception:
                in_up = False
            if in_up and os.path.isfile(f):
                return self.serve_file(f)
            return self.send(404, {'error': 'Fichier introuvable'})
        f = os.path.normpath(os.path.join(STATIC, path.lstrip('/')))
        try:
            in_st = os.path.commonpath([os.path.abspath(STATIC), os.path.abspath(f)]) == os.path.abspath(STATIC)
        except Exception:
            in_st = False
        if not in_st or not os.path.isfile(f):
            f = os.path.join(STATIC, 'index.html')
        self.serve_file(f)

    def serve_file(self, f):
        with open(f, 'rb') as fp:
            data = fp.read()
        mime = mimetypes.guess_type(f)[0] or 'application/octet-stream'
        if mime.startswith('text/') or mime == 'application/javascript':
            mime += '; charset=utf-8'
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'strict-origin-when-cross-origin')
        self.send_header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
        self.end_headers()
        self.wfile.write(data)

    def api(self, method, p):
        with lock:
            try:
                self.route(method, p)
            except Exception as e:
                print('ERR', method, p.path, type(e).__name__, e)
                traceback.print_exc()
                self.send(500, {'error': f'Erreur serveur ({type(e).__name__})'})
            finally:
                if USE_SUPABASE:
                    db.close_conn()

    def route(self, m, p):
        q = {k: v[0] for k, v in parse_qs(p.query).items()}
        path = q.pop('_p', '').lstrip('/') if '_p' in q else p.path[5:]
        self._blocked_user = False
        u = self.user()

        # ----- PUBLIC -----
        if m == 'GET' and path == 'public':
            hdrs = {'Set-Cookie': 'sid=; Path=/; Max-Age=0'} if self._blocked_user else {}
            if USE_SUPABASE:
                b = db.rpc('ce_public_bundle', {'p_today': today()})
                s_norm = normalize_site_dict(b.get('site'))
                _cache_set('site', s_norm)
                return self.send(200, {
                    'site': s_norm,
                    'products': [dec_doc(p) for p in (b.get('products') or [])],
                    'programs': DEFAULT_PROGRAMS,
                    'tips': DEFAULT_TIPS,
                    'testimonials': DEFAULT_TESTIMONIALS,
                    'faq': DEFAULT_FAQ,
                    'stats': b.get('stats') or {},
                    'live': b.get('live') or {},
                    'user': self.pub(u) if u else None,
                    'blocked_notice': bool(self._blocked_user),
                    'vapid_public_key': VAPID_PUBLIC_KEY if HAS_WEBPUSH else '',
                }, hdrs)
            all_d = lst_all()
            prods = all_d['products']
            return self.send(200, {
                'site': site(),
                'products': prods,
                'programs': DEFAULT_PROGRAMS,
                'tips': DEFAULT_TIPS,
                'testimonials': DEFAULT_TESTIMONIALS,
                'faq': DEFAULT_FAQ,
                'stats': {'products': len(prods), 'teachers': len(all_d['teachers']), 'students': len(all_d['students'])},
                'live': get_live_analytics(include_users=False),
                'user': self.pub(u) if u else None,
                'blocked_notice': bool(self._blocked_user),
                'vapid_public_key': VAPID_PUBLIC_KEY if HAS_WEBPUSH else '',
            }, hdrs)

        if m == 'POST' and path == 'ping':
            b = self.body()
            sid = clean(b.get('sid'), 60) or (u['id'] if u else 'anon-' + uuid.uuid4().hex[:8])
            page = clean(b.get('page'), 80) or 'Accueil'
            device = clean(b.get('device'), 20) or 'PC'
            uname = u['name'] if u else (clean(b.get('name'), 60) or 'Visiteur')
            uemail = u['email'] if u else ''
            urole = u['role'] if u else 'visiteur'
            uid = u['id'] if u else None
            db.execute(
                'INSERT OR REPLACE INTO presence(sid, user_id, name, email, role, page, device, last_seen) VALUES(?,?,?,?,?,?,?,?)',
                (sid, uid, uname, uemail, urole, page, device, time.time())
            )
            if b.get('is_view'):
                target_id = clean(b.get('target_id'), 60)
                db.execute(
                    'INSERT INTO views(day, page, sid, target_id, created_at) VALUES(?,?,?,?,?)',
                    (today(), page, sid, target_id, now_iso())
                )
            db.commit()
            if u and u['role'] == 'admin':
                return self.send(200, {'ok': 1, **get_live_analytics(include_users=True)})
            return self.send(200, {'ok': 1})

        if m == 'GET' and path == 'stats/live':
            return self.send(200, get_live_analytics(include_users=bool(u and u['role'] == 'admin')))

        if m == 'GET' and path == 'me':
            return self.send(200, {'user': self.pub(u) if u else None})

        if m == 'POST' and path == 'login':
            b = self.body()
            ip = self.client_address[0] if self.client_address else '0.0.0.0'
            em_try = clean(b.get('email')).lower()
            rl_key = f'login:{ip}:{em_try}'
            n, t0 = self.fails.get(rl_key, (0, 0))
            if n >= 5 and time.time() - t0 < 600:
                return self.send(429, {'error': 'Trop de tentatives échouées. Compte protégé, réessayez dans 10 minutes.'})
            r = db.execute('SELECT * FROM users WHERE email=?', (em_try,)).fetchone()
            if not r or not secrets.compare_digest(hash_pw(str(b.get('password', '')), r['salt']), r['hash']):
                self.fails[rl_key] = (n + 1, time.time())
                log_audit(em_try, 'login_fail', f'Échec connexion ({n + 1}/5)', ip)
                return self.send(401, {'error': 'Email ou mot de passe incorrect'})
            if dict(r).get('blocked'):
                return self.send(403, {'error': "Votre compte a été bloqué par l'administration."})
            self.fails.pop(rl_key, None)
            u_pub = self.pub(dict(r))
            log_audit(u_pub, 'login_ok', f"Connexion réussie ({u_pub['role']})", ip)
            tok = sign_token(self.cookie_payload(u_pub, r['salt']))
            sec = '; Secure' if IS_VERCEL else ''
            return self.send(200, {'user': u_pub},
                             {'Set-Cookie': f'sid={tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800{sec}'})

        if m == 'POST' and path == 'logout':
            if u:
                db.execute('DELETE FROM presence WHERE user_id=?', (u['id'],))
                db.execute('DELETE FROM push_subs WHERE user_id=?', (u['id'],))
                db.execute('DELETE FROM fcm_tokens WHERE user_id=?', (u['id'],))
            c = self.headers.get('Cookie', '')
            for part in c.split('; '):
                if part.startswith('sid='):
                    db.execute('DELETE FROM sessions WHERE token=?', (part[4:],))
            db.commit()
            return self.send(200, {'ok': 1}, {'Set-Cookie': 'sid=; Path=/; Max-Age=0'})

        if m == 'POST' and path == 'signup':
            if not u or u.get('role') != 'admin':
                return self.send(403, {'error': "La création de compte et l'inscription sont réservées à l'administration du centre."})
            b = self.body()
            personal_email = clean(b.get('email')).lower()
            pw = str(b.get('password', ''))
            name = clean(b.get('name'), 80)
            phone = clean(b.get('phone'), 40)
            cin = re.sub(r'\D+', '', str(b.get('cin') or '').strip())
            cin_photo = sanitize_cin_photo(b.get('cin_photo'))
            if not valid_name(name):
                return self.send(400, {'error': 'Nom et prénom invalides (2 caractères minimum)'})
            if not valid_email(personal_email):
                return self.send(400, {'error': 'Adresse email personnelle invalide'})
            if not valid_phone(phone):
                return self.send(400, {'error': 'Numéro de téléphone réel obligatoire (ex: +216 21 312 947 ou 8 chiffres valides)'})
            need_sms = bool(site().get('require_phone_verify', True))
            if need_sms and not check_verify_token(b.get('phone_verify_token'), 'phone', phone):
                return self.send(400, {'error': 'Veuillez vérifier votre numéro de téléphone par SMS avant de créer votre compte.'})
            if not valid_cin(cin):
                return self.send(400, {'error': "Numéro de Carte d'Identité (CIN) invalide (8 chiffres réels obligatoires)"})
            if not cin_photo:
                return self.send(400, {'error': "Photo de la Carte d'Identité (CIN) obligatoire (format image)"})
            if len(pw) < 6:
                return self.send(400, {'error': 'Le mot de passe doit contenir au moins 6 caractères'})
            login_email = make_excellence_email(name)
            uid = add_user(login_email, name, 'client', None, pw, phone=norm_phone(phone), phone_verified=1 if need_sms else 0, cin=cin, cin_photo=cin_photo, contact_email=personal_email)
            notify("Bienvenue sur Centre l'Excellence",
                   f'Votre compte vérifié est actif ! Identifiant de connexion : {login_email}',
                   '#/account', user_id=uid)
            return self.send(200, {'ok': 1, 'login_email': login_email})

        if m == 'POST' and path == 'account/verify-identity':
            if not u:
                return self.send(401, {'error': 'Connexion requise'})
            b = self.body()
            phone = clean(b.get('phone') or dec_text(u.get('phone', '')), 40)
            cin = re.sub(r'\D+', '', str(b.get('cin') or '').strip())
            cin_photo = sanitize_cin_photo(b.get('cin_photo'))
            cin_photo_back = sanitize_cin_photo(b.get('cin_photo_back'))
            if not valid_phone(phone):
                return self.send(400, {'error': 'Numéro de téléphone réel obligatoire (ex: +216 21 312 947)'})
            need_sms = bool(site().get('require_phone_verify', True))
            already_pv = bool(u.get('phone_verified'))
            if need_sms and not already_pv and not check_verify_token(b.get('phone_verify_token'), 'phone', phone):
                return self.send(400, {'error': 'Veuillez vérifier votre numéro de téléphone par SMS (bouton Vérifier)'})
            if not valid_cin(cin):
                return self.send(400, {'error': "Numéro de Carte d'Identité (CIN) invalide (8 chiffres réels obligatoires)"})
            existing_photo = u.get('cin_photo') or ''
            existing_back = u.get('cin_photo_back') or ''
            h_front, h_back = '', ''
            if cin_photo:
                ok_f, res_f = validate_cin_image(cin_photo, 'Recto / Wejh')
                if not ok_f:
                    return self.send(400, {'error': res_f})
                h_front = res_f['hash']
            elif not existing_photo:
                return self.send(400, {'error': "Photo CIN Recto (Wejh) obligatoire"})
            if cin_photo_back:
                ok_b, res_b = validate_cin_image(cin_photo_back, 'Verso / 9fee')
                if not ok_b:
                    return self.send(400, {'error': res_b})
                h_back = res_b['hash']
            elif not existing_back:
                return self.send(400, {'error': "Photo CIN Verso (9fee) obligatoire"})
            if h_front and h_back and h_front == h_back:
                return self.send(400, {'error': "La photo Recto (Wejh) et Verso (9fee) ne peuvent pas être identiques !"})
            enc_p = enc_text(norm_phone(phone))
            enc_c = enc_text(cin)
            enc_cp = enc_text(cin_photo) if cin_photo else existing_photo
            enc_cb = enc_text(cin_photo_back) if cin_photo_back else existing_back
            db.execute("UPDATE users SET phone=?, phone_verified=1, cin=?, cin_photo=?, cin_photo_back=?, cin_status='verified_auto' WHERE id=?",
                       (enc_p, enc_c, enc_cp, enc_cb, u['id']))
            db.commit()
            _cache_clear('u:')
            log_audit(u, 'cin_verify', f'CIN {cin} (Recto + Verso) vérifiée et chiffrée AES-256')
            fresh = dict(db.execute('SELECT * FROM users WHERE id=?', (u['id'],)).fetchone())
            return self.send(200, {'ok': 1, 'user': self.pub(fresh)})

        # ----- RESET PASSWORD (ADMIN ONLY) -----
        if m == 'POST' and path in ('reset/request', 'reset/confirm'):
            return self.send(403, {'error': "Seule l'administration peut modifier les mots de passe. Contactez le centre."})

        # ----- EMAIL & PHONE VERIFICATION (Stateless + DB OTP, Rate-Limited) -----
        if m == 'POST' and path == 'verify/send':
            b = self.body()
            kind = clean(b.get('kind'), 10).lower()
            raw_val = clean(b.get('value'), 120)
            ip = self.client_address[0] if self.client_address else '0.0.0.0'
            rl_v = f'otp:{ip}:{kind}:{raw_val[:30]}'
            vn, vt0 = self.fails.get(rl_v, (0, 0))
            if vn >= 5 and time.time() - vt0 < 600:
                return self.send(429, {'error': 'Trop de demandes de code. Réessayez dans 10 minutes.'})
            self.fails[rl_v] = (vn + 1 if time.time() - vt0 < 600 else 1, vt0 if time.time() - vt0 < 600 else time.time())
            if kind == 'email':
                if not valid_email(raw_val):
                    return self.send(400, {'error': 'Adresse email invalide (ex: nom@domaine.com)'})
                norm_val = raw_val.lower()
            elif kind == 'phone':
                if not valid_phone(raw_val):
                    return self.send(400, {'error': 'Numéro de téléphone invalide (ex: 22 123 456 ou +216 55 123 456)'})
                norm_val = norm_phone(raw_val)
            else:
                return self.send(400, {'error': 'Type de vérification invalide'})
            code = '%06d' % secrets.randbelow(1_000_000)
            exp = time.time() + 900
            db.execute('INSERT OR REPLACE INTO verify_codes VALUES(?,?,?,?)', (f'{kind}:{norm_val}', kind, code, exp))
            db.commit()
            challenge = sign_token({'kind': kind, 'value': norm_val, 'code': code, 'exp': exp})
            cname = site().get('name', "Centre l'Excellence")
            if kind == 'email':
                sent, err = send_real_email(
                    norm_val,
                    f"{cname} — Code de vérification : {code}",
                    f"Bonjour,\n\nVotre code de vérification {cname} est : {code}\nCe code est valable pendant 15 minutes.\n\nL'équipe {cname}"
                )
            else:
                sent, err = send_real_sms(norm_val, f"Centre Excellence: Code {code} (valable 15 min)")
            res = {'ok': 1, 'sent': sent, 'challenge': challenge, 'normalized': norm_val, 'expires_min': 15}
            if not sent:
                return self.send(400, {'error': f"Impossible d'envoyer le code ({err}). Contactez l'administration."})
            return self.send(200, res)

        if m == 'POST' and path == 'verify/check':
            b = self.body()
            kind = clean(b.get('kind'), 10).lower()
            raw_val = clean(b.get('value'), 120)
            code = clean(b.get('code'), 10)
            challenge = clean(b.get('challenge'), 400)
            norm_val = raw_val.lower() if kind == 'email' else norm_phone(raw_val)
            ok = False
            ch = verify_token(challenge) if challenge else None
            if ch and ch.get('kind') == kind and ch.get('value') == norm_val and secrets.compare_digest(str(ch.get('code', '')), code):
                ok = True
            else:
                rc = db.execute('SELECT * FROM verify_codes WHERE target=?', (f'{kind}:{norm_val}',)).fetchone()
                if rc and rc['exp'] >= time.time() and secrets.compare_digest(rc['code'], code):
                    ok = True
            if not ok:
                return self.send(400, {'error': 'Code de vérification invalide ou expiré'})
            db.execute('DELETE FROM verify_codes WHERE target=?', (f'{kind}:{norm_val}',))
            db.commit()
            vtok = sign_token({'verified': 1, 'kind': kind, 'value': norm_val, 'exp': time.time() + 3600})
            return self.send(200, {'ok': 1, 'verified': True, 'token': vtok, 'normalized': norm_val})

        # ----- GLOBAL PAYMENT SUSPENSION GUARD (Must run BEFORE chat, student/portal, gifts/claim, call/*, groups, courses/*) -----
        if u and u.get('role') == 'client' and (
            path in ('student/portal', 'my/children', 'groups', 'gifts/claim')
            or path.startswith('groups/')
            or path.startswith('courses/')
            or path == 'chat'
            or path.startswith('chat/')
            or path.startswith('call/')
        ):
            pay_chk = evaluate_client_payment(u, send_alerts=True)
            if pay_chk.get('suspended'):
                return self.send(402, {
                    'error': 'Compte suspendu (retard de paiement > 3 jours). Veuillez régler en Espèces ou par Carte Bancaire pour réactiver votre accès.',
                    'payment_suspended': True,
                    'credit': pay_chk.get('credit', 0),
                    'next_deadline': pay_chk.get('next_deadline'),
                })

        # ----- LIVE CHAT (Client / Visitor <-> Admin — Strictly Isolated against IDOR) -----
        if m == 'GET' and path == 'chat':
            all_c = sorted(lst('chats'), key=lambda c: (c.get('at') or '', float(c.get('ts') or 0), c.get('id') or ''))
            if u and u['role'] == 'admin':
                if not q.get('thread'):
                    return self.send(200, {'messages': all_c})
                tid = clean(q.get('thread'), 60)
            elif u:
                # Authenticated non-admins can ONLY ever read their own thread!
                tid = u['id']
            else:
                # Unauthenticated visitors can ONLY read ephemeral guest threads prefixed with 'g-'!
                req_g = clean(q.get('guest'), 40)
                if not req_g.startswith('g-') or len(req_g) < 4:
                    return self.send(200, {'messages': [], 'admin_online': False, 'owner_online': False})
                tid = req_g
            msgs = [c for c in all_c if c.get('thread') == tid]
            if u and u['role'] != 'admin' and tid == u['id']:
                for c_msg in msgs:
                    if c_msg.get('sender_role') == 'admin' and not c_msg.get('read_client'):
                        c_msg['read_client'] = True
                        c_msg['read_client_at'] = now_iso()
                        put('chats', c_msg)
                db.execute("UPDATE notifications SET read=1 WHERE user_id=? AND title='Nouveau message du centre' AND read=0", (u['id'],))
                db.commit()
            is_prof_chat = bool(u and u['role'] == 'prof')
            if is_prof_chat:
                adm_on = bool(
                    db.execute("SELECT 1 FROM presence WHERE role='admin' AND last_seen>?", (time.time() - 120,)).fetchone()
                    or db.execute("SELECT 1 FROM push_subs WHERE role='admin'").fetchone()
                    or db.execute("SELECT 1 FROM fcm_tokens WHERE role='admin'").fetchone()
                )
                own_on = bool(
                    db.execute("SELECT 1 FROM presence p JOIN users us ON us.id=p.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=1 AND p.last_seen>?", (time.time() - 120,)).fetchone()
                    or db.execute("SELECT 1 FROM push_subs ps JOIN users us ON us.id=ps.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=1").fetchone()
                    or db.execute("SELECT 1 FROM fcm_tokens ft JOIN users us ON us.id=ft.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=1").fetchone()
                )
            else:
                adm_on = bool(
                    db.execute("SELECT 1 FROM presence p JOIN users us ON us.id=p.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=0 AND COALESCE(us.blocked,0)=0 AND p.last_seen>?", (time.time() - 120,)).fetchone()
                    or db.execute("SELECT 1 FROM push_subs ps JOIN users us ON us.id=ps.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=0 AND COALESCE(us.blocked,0)=0").fetchone()
                    or db.execute("SELECT 1 FROM fcm_tokens ft JOIN users us ON us.id=ft.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=0 AND COALESCE(us.blocked,0)=0").fetchone()
                )
                own_on = False
            return self.send(200, {'messages': msgs, 'admin_online': adm_on, 'owner_online': own_on})

        if m == 'POST' and path == 'chat':
            b = self.body()
            text = clean(b.get('text'), 800)
            att = sanitize_attachment(b.get('attachment'))
            if not text and not att:
                return self.send(400, {'error': 'Message ou pièce jointe requis'})
            is_adm = bool(u and u['role'] == 'admin')
            if is_adm:
                thread = clean(b.get('thread'), 60)
            elif u:
                thread = u['id']
            else:
                raw_g = clean(b.get('guest'), 40)
                thread = raw_g if raw_g.startswith('g-') and len(raw_g) >= 4 else ('g-' + re.sub(r'[^a-zA-Z0-9_-]', '', raw_g)[:20] or 'g-guest')
            if is_adm and not thread:
                return self.send(400, {'error': 'Destinataire requis'})
            sname = "Centre l'Excellence" if is_adm else (u['name'] if u else clean(b.get('name'), 60) or 'Visiteur')
            # When admin replies, mark all existing messages in this thread as read!
            if is_adm:
                for c_msg in lst('chats'):
                    if c_msg.get('thread') == thread and not c_msg.get('read_admin'):
                        c_msg['read_admin'] = True
                        put('chats', c_msg)
                if not any(c.get('sender_role') == 'client' and not c.get('read_admin') for c in lst('chats')):
                    mark_admin_notif_read('#/admin/chat')
            # Anti-duplicate guard (ignore identical message sent within 6 seconds)
            now_ts = time.time()
            srole = 'admin' if is_adm else 'client'
            for prev in lst('chats'):
                if prev.get('thread') == thread and prev.get('sender_role') == srole and prev.get('text') == text and not att:
                    if abs(now_ts - float(prev.get('ts') or 0)) < 6 or (prev.get('at') == now_iso() and not prev.get('ts')):
                        return self.send(200, {'ok': 1, 'message': prev})
            msg_doc = {
                'thread': thread, 'sender_name': sname, 'sender_role': srole,
                'text': text, 'at': now_iso(), 'ts': now_ts, 'read_admin': is_adm, 'read_client': False
            }
            if att:
                msg_doc['attachment'] = att
            msg = put('chats', msg_doc)
            preview = text[:80] if text else f"📎 {att['name']}"
            if is_adm:
                notify("Nouveau message du centre", preview, '#/account', user_id=thread)
            else:
                notify("Message Chat en direct", f"{sname} : {preview}", '#/admin/chat', role='admin')
            return self.send(200, {'ok': 1, 'message': msg})

        if m == 'POST' and path == 'chat/read':
            if not u or u['role'] != 'admin':
                return self.send(403, {'error': 'Accès refusé'})
            thread = clean(self.body().get('thread'), 60)
            for c_msg in lst('chats'):
                if c_msg.get('thread') == thread and not c_msg.get('read_admin'):
                    c_msg['read_admin'] = True
                    put('chats', c_msg)
            if not any(c.get('sender_role') == 'client' and not c.get('read_admin') for c in lst('chats')):
                mark_admin_notif_read('#/admin/chat')
            return self.send(200, {'ok': 1})

        if m == 'GET' and path == 'student/portal':
            claims = lst('claims')
            if u:
                claims = [c for c in claims if c.get('user') == u['id']]
            if not u or u['role'] != 'client':
                return self.send(200, {
                    'authorized': bool(u and u['role'] == 'admin'),
                    'children': [],
                    'pending_regs': [],
                    'timetable': lst('timetable') if (u and u['role'] == 'admin') else [],
                    'exams': DEFAULT_EXAMS if (u and u['role'] == 'admin') else [],
                    'gifts': DEFAULT_GIFTS if (u and u['role'] == 'admin') else [],
                    'claims': claims
                })
            u_em = (u.get('email') or '').lower()
            my_children = [
                s for s in lst('students')
                if s.get('user_id') == u['id'] or (s.get('parent_email') or '').lower() == u_em
            ]
            pending_regs = [
                r for r in lst('registrations')
                if (r.get('user') == u['id'] or (r.get('email') or '').lower() == u_em) and r.get('status') == 'attente'
            ]
            if not my_children:
                return self.send(200, {
                    'authorized': False,
                    'children': [],
                    'pending_regs': pending_regs,
                    'timetable': [],
                    'exams': [],
                    'gifts': [],
                    'claims': claims
                })
            # Filter timetable so each child has their OWN personal timetable
            def _norm(v):
                return clean(v, 80).lower().replace('ème', 'eme').replace('ère', 'ere').replace('é', 'e').replace('è', 'e')
            def _slot_matches_child(slot, child):
                if slot.get('student_id'):
                    return slot.get('student_id') == child.get('id')
                sl = _norm(slot.get('level'))
                cl = _norm(child.get('niveau'))
                if not sl or not cl:
                    return False
                lvl_ok = (sl == cl) or (cl in sl) or (sl in cl) or (cl.split()[0] == sl.split()[0] and len(cl.split()[0]) >= 3)
                if not lvl_ok:
                    return False
                c_mats = [_norm(x) for x in (child.get('matieres') or '').split(',') if _norm(x)]
                if c_mats:
                    ss = _norm(slot.get('subject'))
                    return any(m in ss or ss in m or (m.split()[0] in ss and len(m.split()[0]) >= 4) for m in c_mats)
                return True
            all_tt = lst('timetable')
            children_out = []
            seen_ids = set()
            my_tt = []
            for ch in my_children:
                ch_copy = dict(ch)
                ch_tt = [slot for slot in all_tt if _slot_matches_child(slot, ch)]
                ch_copy['timetable'] = ch_tt
                children_out.append(ch_copy)
                for sl in ch_tt:
                    if sl.get('id') not in seen_ids:
                        seen_ids.add(sl.get('id'))
                        my_tt.append(sl)
            return self.send(200, {
                'authorized': True,
                'children': children_out,
                'pending_regs': pending_regs,
                'timetable': my_tt,
                'exams': DEFAULT_EXAMS,
                'gifts': DEFAULT_GIFTS,
                'claims': claims
            })

        if m == 'POST' and path == 'gifts/claim':
            if not u:
                return self.send(401, {'error': 'Connexion requise pour réclamer un cadeau.'})
            b = self.body()
            gid = clean(b.get('gift_id'), 40)
            gift = next((g for g in DEFAULT_GIFTS if g['id'] == gid), None)
            nom = clean(b.get('nom') or u['name'], 80)
            tel = clean(b.get('tel') or dec_text(u.get('phone', '')), 30)
            if not gift or not nom or not tel:
                return self.send(400, {'error': 'Cadeau, nom et téléphone requis'})
            if any(c.get('user') == u['id'] and c.get('gift_id') == gift['id'] for c in lst('claims')):
                return self.send(409, {'error': 'Vous avez déjà réclamé ce cadeau.'})
            code = 'CAD-' + secrets.token_hex(3).upper()
            claim = put('claims', {
                'date': today(), 'code': code, 'gift_id': gift['id'], 'gift_title': gift['title'],
                'nom': nom, 'tel': tel, 'user': u['id'], 'status': 'validé'
            })
            notify("Cadeau réclamé", f"{nom} ({tel}) a débloqué : {gift['title']} (Code {code})", '#/admin/dash', role='admin')
            notify("Cadeau confirmé", f"Votre bon {code} pour « {gift['title']} » est prêt au centre !", '#/student/cadeau', user_id=u['id'])
            return self.send(200, {'ok': 1, 'claim': claim})

        if m == 'POST' and path == 'contact':
            b = self.body()
            nom = clean(b.get('nom'), 80)
            tel = clean(b.get('tel'), 30)
            msg = clean(b.get('message'), 1000)
            att = sanitize_attachment(b.get('attachment'))
            if not nom or not tel or (not msg and not att):
                return self.send(400, {'error': 'Nom, téléphone et message requis'})
            doc_msg = {
                'date': today(), 'status': 'nouveau', 'user': u['id'] if u else None,
                'nom': nom, 'tel': tel, 'email': clean(b.get('email'), 120),
                'sujet': clean(b.get('sujet'), 120) or 'Demande d’information', 'message': msg
            }
            if att:
                doc_msg['attachment'] = att
            rec = put('messages', doc_msg)
            notify("Nouveau message client", f"{nom} ({tel}) — {rec['sujet']}" + (" 📎" if att else ""), '#/admin/msg', role='admin')
            return self.send(200, {'ok': 1})

        if m == 'POST' and path == 'inscription':
            if not u or u.get('role') != 'admin':
                return self.send(403, {'error': "L'inscription des élèves est effectuée uniquement par l'administration du centre."})
            b = self.body()
            nom = clean(b.get('nom'), 80)
            prenom = clean(b.get('prenom'), 80)
            tel = clean(b.get('tel'), 30)
            email = clean(b.get('email') or u.get('email'), 120).lower()
            niveau = clean(b.get('niveau'), 60)
            matieres = clean(b.get('matieres'), 260)
            naissance = clean(b.get('naissance'), 20)
            att = sanitize_attachment(b.get('attachment'))
            if not valid_name(nom) or (prenom and not valid_name(prenom)):
                return self.send(400, {'error': "Nom et prénom valides requis (lettres uniquement, 2 caractères min.)"})
            if not valid_phone(tel):
                return self.send(400, {'error': "Numéro de téléphone invalide (ex: 22 123 456 ou +216 55 123 456)"})
            if not valid_email(email):
                return self.send(400, {'error': "Adresse email invalide"})
            if naissance and (naissance > today() or naissance < '1990-01-01'):
                return self.send(400, {'error': "Date de naissance invalide"})
            if not niveau or not matieres:
                return self.send(400, {'error': 'Niveau et au moins une matière sont obligatoires'})
            is_admin = bool(u and u['role'] == 'admin')
            if not is_admin:
                scfg = site()
                if bool(scfg.get('require_email_verify')):
                    if not check_verify_token(b.get('email_verify_token'), 'email', email):
                        return self.send(400, {'error': "Veuillez vérifier votre adresse email avant de valider l'inscription."})
                if bool(scfg.get('require_phone_verify', True)):
                    if not check_verify_token(b.get('phone_verify_token'), 'phone', tel):
                        return self.send(400, {'error': "Veuillez vérifier votre numéro de téléphone par SMS avant de valider l'inscription."})
            reg_doc = {
                'date': today(), 'status': 'acceptée' if is_admin else 'attente', 'user': u['id'] if u else None,
                **{k: clean(b.get(k)) for k in ['nom', 'prenom', 'naissance', 'niveau', 'matieres', 'parent', 'tel', 'email', 'notes']}
            }
            if att:
                reg_doc['attachment'] = att
            rec = put('registrations', reg_doc)
            full = (rec.get('prenom', '') + ' ' + rec['nom']).strip()
            if is_admin:
                puid = None
                em = clean(b.get('email'), 120).lower()
                pw = str(b.get('password', ''))
                if em and '@' in em:
                    existing = db.execute('SELECT id FROM users WHERE email=?', (em,)).fetchone()
                    if existing:
                        puid = existing['id']
                    elif len(pw) >= 6:
                        puid = add_user(em, full, 'client', None, pw)
                put('students', {
                    'nom': full, 'niveau': rec.get('niveau', ''), 'tel': tel, 'fee': num(b.get('fee')),
                    'matieres': rec.get('matieres', ''), 'parent_email': em, 'user_id': puid
                })
                return self.send(200, {'ok': 1, 'direct': True})
            notify("Nouvelle inscription", f"{full} ({rec.get('niveau', '')}) — Tél: {tel}", '#/admin/reg', role='admin')
            if u:
                notify("Inscription envoyée", f"Votre demande pour {full} est en cours d'examen.", '#/account', user_id=u['id'])
            return self.send(200, {'ok': 1})

        if m == 'POST' and path == 'promo/validate':
            b = self.body()
            ok, err, info = validate_promo_code(b.get('code'), clean(b.get('scope') or 'store', 20), num(b.get('amount'), 0))
            if not ok:
                return self.send(400, {'error': err})
            return self.send(200, {
                'ok': 1, 'code': info['code'], 'kind': info['kind'], 'value': info['value'],
                'discount': info['discount'], 'final_total': info['final_total'], 'label': info['label'],
            })

        if m == 'POST' and path == 'orders':
            b = self.body()
            prods = {x['id']: x for x in lst('products')}
            items = []
            for i in b.get('items', [])[:50]:
                pr = prods.get(i.get('pid'))
                q_ = int(num(i.get('qty')))
                if pr and q_ > 0:
                    items.append({'pid': pr['id'], 'title': pr['title'], 'qty': q_, 'price': num(pr['price']), 'image': pr.get('image', '')})
            client = clean(b.get('nom'), 80)
            tel = clean(b.get('tel'), 30)
            if not items or not client or not tel:
                return self.send(400, {'error': 'Panier, nom et téléphone requis'})
            subtotal = sum(i['qty'] * i['price'] for i in items)
            total = subtotal
            promo_code = clean(b.get('promo_code'), 40).upper()
            discount = 0.0
            if promo_code:
                ok_p, err_p, pinfo = validate_promo_code(promo_code, 'store', subtotal)
                if not ok_p:
                    return self.send(400, {'error': err_p})
                discount = pinfo['discount']
                total = pinfo['final_total']
                pr_doc = pinfo['promo']
                pr_doc['used'] = int(num(pr_doc.get('used'), 0)) + 1
                put('promos', pr_doc)
            put('orders', {
                'date': today(), 'status': 'attente', 'client': client, 'tel': tel,
                'user': u['id'] if u else None, 'items': items, 'subtotal': subtotal,
                'promo_code': promo_code, 'discount': discount, 'total': total
            })
            p_note = f' (Code {promo_code} -{discount:.3f} DT)' if discount > 0 else ''
            notify("Nouvelle commande bibliothèque", f"{client} ({tel}) — {len(items)} article(s) · {total:.3f} DT{p_note}", '#/admin/lib', role='admin')
            if u:
                notify("Commande enregistrée", f"Votre commande de {total:.3f} DT{p_note} est en attente de retrait au centre.", '#/account', user_id=u['id'])
            return self.send(200, {'ok': 1, 'total': total, 'discount': discount})

        # ----- PUBLIC COURSES PREVIEW (Never exposes full slides/corrections/videos to guests!) -----
        if m == 'GET' and path == 'courses':
            all_c = sorted(lst('courses'), key=lambda c: (c.get('updated_at') or c.get('created_at') or '', c.get('id') or ''), reverse=True)
            role = u['role'] if u else 'guest'
            my_levels = set()
            if u and role == 'client':
                u_em = (u.get('email') or '').lower()
                for st in lst('students'):
                    if st.get('user_id') == u['id'] or (st.get('parent_email') or '').lower() == u_em:
                        if st.get('niveau'):
                            my_levels.add(st['niveau'].strip().lower())
            items = []
            for c in all_c:
                if role == 'guest' and not c.get('show_on_home', True):
                    continue
                pv = _course_preview(c)
                pv['can_edit'] = bool(u and (role == 'admin' or (role == 'prof' and (c.get('author_id') == u['id'] or (u.get('teacher_id') and c.get('teacher_id') == u.get('teacher_id'))))))
                pv['matches_level'] = bool(not my_levels or (c.get('niveau') or '').strip().lower() in my_levels or any(lv in (c.get('niveau') or '').lower() or (c.get('niveau') or '').lower() in lv for lv in my_levels))
                items.append(pv)
            return self.send(200, {
                'items': items,
                'can_manage': bool(u and role in ('admin', 'prof')),
                'can_open': bool(u and (role in ('admin', 'prof') or len(my_levels) > 0)),
                'logged_in': bool(u),
                'my_levels': list(my_levels),
            })

        # ----- AUTHENTICATED -----
        if not u:
            return self.send(401, {'error': 'Connexion requise'})

        # ----- PUSH SUBSCRIPTION (Cleared on logout so disconnected users never ring) -----
        if m == 'POST' and path == 'push/subscribe':
            b = self.body()
            ep = clean(b.get('endpoint'), 500)
            if ep:
                db.execute('INSERT OR REPLACE INTO push_subs(user_id, role, endpoint, sub_json, updated) VALUES(?,?,?,?,?)',
                           (u['id'], u['role'], ep, json.dumps(b), time.time()))
                db.commit()
            return self.send(200, {'ok': 1})

        if m == 'POST' and path == 'push/unsubscribe':
            db.execute('DELETE FROM push_subs WHERE user_id=?', (u['id'],))
            db.commit()
            return self.send(200, {'ok': 1})

        if m == 'POST' and path == 'push/test':
            fcnt = send_fcm_data({'type': 'notification', 'title': "Centre l'Excellence", 'body': 'Test Notification Android réussi (même écran éteint) !', 'link': '#/'}, user_id=u['id'])
            wcnt = send_web_push("Centre l'Excellence", "Test Push réussi ! Les notifications fonctionnent même app fermée.", '#/', user_id=u['id'])
            return self.send(200, {'ok': 1, 'sent': fcnt + wcnt, 'fcm_sent': fcnt, 'webpush_sent': wcnt, 'fcm_configured': bool(os.environ.get('FCM_SERVICE_ACCOUNT_JSON', '').strip()), 'fcm_err': _LAST_FCM_ERR})

        if m == 'POST' and path == 'fcm/register':
            tok = clean(self.body().get('token'), 400)
            if tok:
                db.execute('INSERT OR REPLACE INTO fcm_tokens(user_id, role, token, updated) VALUES(?,?,?,?)',
                           (u['id'], u['role'], tok, time.time()))
                db.commit()
            return self.send(200, {'ok': 1})

        if m == 'POST' and path == 'fcm/unregister':
            db.execute('DELETE FROM fcm_tokens WHERE user_id=?', (u['id'],))
            db.commit()
            return self.send(200, {'ok': 1})

        # ----- VOICE CALLS (WebRTC signaling + Owner/Admin/Prof/Client Routing + Missed/Busy/Completed Call Log) -----
        if path.startswith('call/'):
            global _LAST_CALL_PRUNE
            now_t = time.time()
            is_owner_u = bool(u.get('is_owner'))

            def _get_owner_user():
                return db.execute(
                    "SELECT id, name, email, role, is_owner FROM users WHERE role='admin' AND COALESCE(is_owner,0)=1 AND COALESCE(blocked,0)=0 ORDER BY id LIMIT 1"
                ).fetchone()

            def _log_call_chat(thread, name, initiator, ev_kind):
                if not thread or initiator in ('admin_to_owner', 'prof_to_owner'):
                    return
                if ev_kind == 'busy':
                    txt = "📞 Appel manqué — Le centre était en communication"
                    srole, sname = 'client', name
                elif initiator == 'owner':
                    txt = "📞 Appel manqué du Propriétaire — Centre l'Excellence"
                    srole, sname = 'admin', "👑 Propriétaire"
                elif initiator == 'admin':
                    txt = "📞 Appel manqué de Centre l'Excellence"
                    srole, sname = 'admin', "Centre l'Excellence"
                else:
                    txt = "📞 Appel manqué (sans réponse)"
                    srole, sname = 'client', name
                put('chats', {
                    'thread': thread, 'sender_name': sname, 'sender_role': srole,
                    'text': txt, 'at': now_iso(), 'ts': time.time(),
                    'read_admin': (srole == 'admin'), 'read_client': False, 'call_event': ev_kind
                })

            def _row_col(row, key, default=''):
                if not row:
                    return default
                try:
                    return row[key] if row[key] is not None else default
                except Exception:
                    return default

            def _is_caller(row):
                cid_u = _row_col(row, 'caller_id', '')
                if cid_u:
                    return cid_u == u['id']
                return (u['role'] == 'admin') == (row['initiator'] in ('admin', 'owner'))

            def _call_display_name(row):
                if _is_caller(row):
                    return row['name']
                init = row['initiator']
                cid_u = _row_col(row, 'caller_id', '')
                cname = ''
                if cid_u:
                    cr = db.execute('SELECT name FROM users WHERE id=?', (cid_u,)).fetchone()
                    cname = cr['name'] if cr else ''
                if init == 'owner':
                    return f"👑 Propriétaire — {cname or 'Direction'}"
                if init == 'admin':
                    return f"🛡️ Admin · {cname}" if u['role'] == 'admin' and cname else "Centre l'Excellence"
                if init == 'admin_to_owner':
                    return f"🛡️ Admin · {cname or row['name']}"
                if init in ('prof_to_owner', 'prof'):
                    return f"🎓 Prof. {cname or row['name']}"
                return row['name']

            def _call_view(row):
                return {
                    'id': row['id'], 'thread': row['thread'], 'name': _call_display_name(row),
                    'initiator': row['initiator'], 'status': row['status'],
                    'offer': row['offer'], 'answer': row['answer'],
                    'caller_ice': _row_col(row, 'caller_ice', '[]'),
                    'callee_ice': _row_col(row, 'callee_ice', '[]'),
                    'caller_id': _row_col(row, 'caller_id', ''), 'target_id': _row_col(row, 'target_id', ''),
                    'is_initiator': _is_caller(row),
                }

            def _call_allowed(row):
                if not row:
                    return False
                c_id = _row_col(row, 'caller_id', '')
                t_id = _row_col(row, 'target_id', '')
                if c_id == u['id'] or t_id == u['id']:
                    return True
                if not t_id:
                    if row['thread'] == u['id']:
                        return True
                    if u['role'] == 'admin':
                        if row['initiator'] == 'client' and is_owner_u:
                            return False
                        return True
                return False

            def _is_online_user(uid=None, role=None, exclude_owner=False):
                cutoff = now_t - 95
                if role == 'admin' and exclude_owner:
                    r_on = db.execute(
                        "SELECT (EXISTS(SELECT 1 FROM presence p JOIN users us ON us.id=p.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=0 AND COALESCE(us.blocked,0)=0 AND p.last_seen>?) "
                        "OR EXISTS(SELECT 1 FROM push_subs ps JOIN users us ON us.id=ps.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=0 AND COALESCE(us.blocked,0)=0) "
                        "OR EXISTS(SELECT 1 FROM fcm_tokens ft JOIN users us ON us.id=ft.user_id WHERE us.role='admin' AND COALESCE(us.is_owner,0)=0 AND COALESCE(us.blocked,0)=0)) AS ok",
                        (cutoff,)
                    ).fetchone()
                    return bool(r_on and r_on['ok'])
                if role:
                    r_on = db.execute(
                        'SELECT (EXISTS(SELECT 1 FROM presence WHERE role=? AND last_seen>?) '
                        'OR EXISTS(SELECT 1 FROM push_subs WHERE role=?) '
                        'OR EXISTS(SELECT 1 FROM fcm_tokens WHERE role=?)) AS ok',
                        (role, cutoff, role, role)
                    ).fetchone()
                    return bool(r_on and r_on['ok'])
                r_on = db.execute(
                    'SELECT (EXISTS(SELECT 1 FROM presence WHERE user_id=? AND last_seen>?) '
                    'OR EXISTS(SELECT 1 FROM push_subs WHERE user_id=?) '
                    'OR EXISTS(SELECT 1 FROM fcm_tokens WHERE user_id=?)) AS ok',
                    (uid, cutoff, uid, uid)
                ).fetchone()
                return bool(r_on and r_on['ok'])

            def _expire_stale_calls(t_now, force=False):
                global _LAST_CALL_PRUNE
                if not force and (t_now - _LAST_CALL_PRUNE) < 8.0:
                    return
                _LAST_CALL_PRUNE = t_now
                db.execute("UPDATE calls SET status='answered', ended_at=updated WHERE status='active' AND updated<?", (t_now - 38,))
                db.execute("UPDATE calls SET status='missed', ended_at=? WHERE status='ringing' AND updated<?", (t_now, t_now - 50))
                db.execute("UPDATE calls SET status='busy', ended_at=? WHERE status='waiting' AND updated<?", (t_now, t_now - 25))

            def _notify_promoted_call(nxt):
                if not nxt:
                    return
                t_uid = nxt.get('target_id') if isinstance(nxt, dict) else _row_col(nxt, 'target_id', '')
                init_p = nxt.get('initiator') if isinstance(nxt, dict) else nxt['initiator']
                excl_own = (init_p == 'client')
                def _pf():
                    if t_uid:
                        send_fcm_data({'type': 'incoming_call', 'call_id': nxt['id'], 'caller_name': nxt['name'], 'thread': nxt['thread']}, user_id=t_uid)
                    else:
                        send_fcm_data({'type': 'incoming_call', 'call_id': nxt['id'], 'caller_name': nxt['name'], 'thread': nxt['thread']}, role='admin', exclude_owner=excl_own)
                def _pw():
                    if t_uid:
                        send_web_push(f"📞 Appel en attente — {nxt['name']}", 'Appel vocal prêt — Appuyez pour répondre', '#/admin/calls', user_id=t_uid, extra={'type': 'incoming_call', 'call_id': nxt['id']})
                    else:
                        send_web_push(f"📞 Appel en attente — {nxt['name']}", 'Appel vocal prêt — Appuyez pour répondre', '#/admin/chat', role='admin', exclude_owner=excl_own, extra={'type': 'incoming_call', 'call_id': nxt['id']})
                ex_p = ThreadPoolExecutor(max_workers=2)
                f1, f2 = ex_p.submit(_pf), ex_p.submit(_pw)
                futures_wait([f1, f2], timeout=1.2)
                ex_p.shutdown(wait=False)

            def _promote_waiting_call(t_now, target_id=''):
                if target_id:
                    has_live = db.execute("SELECT 1 FROM calls WHERE status IN ('active','ringing') AND (caller_id=? OR target_id=?) AND updated>?", (target_id, target_id, t_now - 22)).fetchone()
                    if has_live:
                        return None
                    nxt = db.execute("SELECT * FROM calls WHERE status='waiting' AND target_id=? AND updated>? ORDER BY created ASC LIMIT 1", (target_id, t_now - 25)).fetchone()
                else:
                    has_live = db.execute("SELECT 1 FROM calls WHERE status IN ('active','ringing') AND COALESCE(target_id,'')='' AND updated>?", (t_now - 22,)).fetchone()
                    if has_live:
                        return None
                    nxt = db.execute("SELECT * FROM calls WHERE status='waiting' AND COALESCE(target_id,'')='' AND updated>? ORDER BY created ASC LIMIT 1", (t_now - 25,)).fetchone()
                if not nxt:
                    return None
                db.execute("UPDATE calls SET status='ringing', updated=? WHERE id=?", (t_now, nxt['id']))
                db.commit()
                _notify_promoted_call(nxt)
                return nxt

            if m == 'POST' and path == 'call/start':
                _expire_stale_calls(now_t, force=False)
                b = self.body()
                offer = clean(b.get('offer'), 30000)
                if not offer:
                    return self.send(400, {'error': 'Offre audio manquante'})
                raw_thread = clean(b.get('thread'), 60)
                owner_row = _get_owner_user()
                owner_id = owner_row['id'] if owner_row else ''
                is_waiting = False
                caller_id = u['id']
                target_id = ''
                push_target_uid = None
                push_role = None
                push_exclude_owner = False
                push_caller_label = u['name']
                push_link = '#/account'

                if u['role'] == 'admin':
                    # Owner can call EVERYONE (secondary admins, profs, clients); Secondary Admin can call Owner, profs, clients
                    t_uid = owner_id if raw_thread == '__owner__' else raw_thread
                    target = db.execute('SELECT id, name, role, is_owner, blocked FROM users WHERE id=?', (t_uid,)).fetchone() if t_uid else None
                    if not target:
                        return self.send(400, {'error': 'Destinataire introuvable'})
                    if target['id'] == u['id']:
                        return self.send(400, {'error': 'Vous ne pouvez pas vous appeler vous-même'})
                    target_id = target['id']
                    if is_owner_u:
                        # Owner calling ANYONE (Secondary Admin, Prof, or Client)
                        if not _is_online_user(uid=target_id):
                            cid = uuid.uuid4().hex[:10]
                            db.execute('INSERT INTO calls(id,thread,name,initiator,status,offer,answer,created,updated,answered_at,ended_at,caller_id,target_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                                       (cid, target_id, target['name'], 'owner', 'missed', '', '', now_t, now_t, 0.0, now_t, caller_id, target_id))
                            db.commit()
                            if target['role'] != 'admin':
                                _log_call_chat(target_id, target['name'], 'owner', 'missed')
                            return self.send(409, {'error': f"{target['name']} est hors ligne (déconnecté). Un avis d'appel manqué a été laissé.", 'offline': True})
                        db.execute("UPDATE calls SET status='missed', ended_at=? WHERE caller_id=? AND target_id=? AND status IN ('ringing','waiting')", (now_t, caller_id, target_id))
                        thread, initiator, name = target_id, 'owner', target['name']
                        push_target_uid = target_id
                        push_caller_label = f"👑 Propriétaire — {u['name']}"
                        push_link = '#/admin/calls' if target['role'] == 'admin' else '#/account'
                    elif target['is_owner']:
                        # Secondary Admin calling Owner (ALLOWED!)
                        db.execute("UPDATE calls SET status=CASE WHEN status='active' THEN 'answered' ELSE 'missed' END, ended_at=? WHERE caller_id=? AND target_id=? AND status IN ('active','ringing','waiting')", (now_t, caller_id, target_id))
                        busy_own = db.execute("SELECT id FROM calls WHERE status='active' AND (caller_id=? OR target_id=?) AND updated>?", (target_id, target_id, now_t - 22)).fetchone()
                        if busy_own:
                            is_waiting = True
                        elif not _is_online_user(uid=target_id):
                            cid = uuid.uuid4().hex[:10]
                            db.execute('INSERT INTO calls(id,thread,name,initiator,status,offer,answer,created,updated,answered_at,ended_at,caller_id,target_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                                       (cid, u['id'], f"Admin · {u['name']}", 'admin_to_owner', 'missed', '', '', now_t, now_t, 0.0, now_t, caller_id, target_id))
                            db.commit()
                            return self.send(409, {'error': "Le Propriétaire est actuellement hors ligne. Votre appel manqué a été enregistré.", 'offline': True})
                        thread, initiator, name = u['id'], 'admin_to_owner', f"Admin · {u['name']}"
                        push_target_uid = target_id
                        push_caller_label = f"🛡️ Admin · {u['name']}"
                        push_link = '#/admin/calls'
                    else:
                        # Secondary Admin calling Prof / Client / other Secondary Admin
                        if not _is_online_user(uid=target_id):
                            cid = uuid.uuid4().hex[:10]
                            db.execute('INSERT INTO calls(id,thread,name,initiator,status,offer,answer,created,updated,answered_at,ended_at,caller_id,target_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                                       (cid, target_id, target['name'], 'admin', 'missed', '', '', now_t, now_t, 0.0, now_t, caller_id, target_id))
                            db.commit()
                            if target['role'] != 'admin':
                                _log_call_chat(target_id, target['name'], 'admin', 'missed')
                            return self.send(409, {'error': f"{target['name']} est hors ligne (déconnecté). Un avis d'appel manqué a été laissé dans le chat.", 'offline': True})
                        db.execute("UPDATE calls SET status='missed', ended_at=? WHERE caller_id=? AND target_id=? AND status IN ('ringing','waiting')", (now_t, caller_id, target_id))
                        thread, initiator, name = target_id, 'admin', target['name']
                        push_target_uid = target_id
                        push_caller_label = f"🛡️ Admin · {u['name']}" if target['role'] == 'admin' else "Centre l'Excellence"
                        push_link = '#/admin/calls' if target['role'] == 'admin' else '#/account'

                elif u['role'] == 'prof':
                    # Prof can call Owner (__owner__ or owner_id) OR Administration (default '')
                    wants_owner = bool(raw_thread == '__owner__' or (owner_id and raw_thread == owner_id))
                    if wants_owner:
                        if not owner_row:
                            return self.send(404, {'error': 'Compte Propriétaire introuvable'})
                        target_id = owner_id
                        db.execute("UPDATE calls SET status=CASE WHEN status='active' THEN 'answered' ELSE 'missed' END, ended_at=? WHERE caller_id=? AND status IN ('active','ringing','waiting')", (now_t, caller_id))
                        busy_own = db.execute("SELECT id FROM calls WHERE status='active' AND (caller_id=? OR target_id=?) AND updated>?", (owner_id, owner_id, now_t - 22)).fetchone()
                        if busy_own:
                            is_waiting = True
                        elif not _is_online_user(uid=owner_id):
                            cid = uuid.uuid4().hex[:10]
                            db.execute('INSERT INTO calls(id,thread,name,initiator,status,offer,answer,created,updated,answered_at,ended_at,caller_id,target_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                                       (cid, u['id'], f"Prof. {u['name']}", 'prof_to_owner', 'missed', '', '', now_t, now_t, 0.0, now_t, caller_id, owner_id))
                            db.commit()
                            return self.send(409, {'error': "Le Propriétaire est actuellement hors ligne. Votre appel manqué a été enregistré.", 'offline': True})
                        thread, initiator, name = u['id'], 'prof_to_owner', f"Prof. {u['name']}"
                        push_target_uid = owner_id
                        push_caller_label = f"🎓 Prof. {u['name']}"
                        push_link = '#/admin/calls'
                    elif raw_thread:
                        target = db.execute('SELECT id, name, role, is_owner FROM users WHERE id=?', (raw_thread,)).fetchone()
                        if not target or target['role'] != 'admin':
                            return self.send(403, {'error': "Les professeurs peuvent appeler uniquement le Propriétaire ou l'Administration."})
                        target_id = target['id']
                        db.execute("UPDATE calls SET status=CASE WHEN status='active' THEN 'answered' ELSE 'missed' END, ended_at=? WHERE caller_id=? AND status IN ('active','ringing','waiting')", (now_t, caller_id))
                        if not _is_online_user(uid=target_id):
                            cid = uuid.uuid4().hex[:10]
                            db.execute('INSERT INTO calls(id,thread,name,initiator,status,offer,answer,created,updated,answered_at,ended_at,caller_id,target_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                                       (cid, u['id'], f"Prof. {u['name']}", 'prof_to_owner' if target['is_owner'] else 'prof', 'missed', '', '', now_t, now_t, 0.0, now_t, caller_id, target_id))
                            db.commit()
                            return self.send(409, {'error': f"{target['name']} est actuellement hors ligne.", 'offline': True})
                        thread, initiator, name = u['id'], ('prof_to_owner' if target['is_owner'] else 'prof'), f"Prof. {u['name']}"
                        push_target_uid = target_id
                        push_caller_label = f"🎓 Prof. {u['name']}"
                        push_link = '#/admin/calls'
                    else:
                        # Prof calling general Administration (both Secondary Admins and Owner can answer)
                        db.execute("UPDATE calls SET status=CASE WHEN status='active' THEN 'answered' ELSE 'missed' END, ended_at=? WHERE (caller_id=? OR thread=?) AND status IN ('active','ringing','waiting')", (now_t, caller_id, u['id']))
                        busy_row = db.execute("SELECT id FROM calls WHERE status='active' AND COALESCE(target_id,'')='' AND thread!=? AND updated>?", (u['id'], now_t - 22)).fetchone()
                        if busy_row:
                            is_waiting = True
                        elif not _is_online_user(role='admin'):
                            cid = uuid.uuid4().hex[:10]
                            db.execute('INSERT INTO calls(id,thread,name,initiator,status,offer,answer,created,updated,answered_at,ended_at,caller_id,target_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                                       (cid, u['id'], f"Prof. {u['name']}", 'prof', 'missed', '', '', now_t, now_t, 0.0, now_t, caller_id, ''))
                            db.commit()
                            _log_call_chat(u['id'], f"Prof. {u['name']}", 'prof', 'missed')
                            return self.send(409, {'error': "Le centre est actuellement hors ligne. Votre appel manqué a été enregistré.", 'offline': True})
                        thread, initiator, name = u['id'], 'prof', f"Prof. {u['name']}"
                        push_role = 'admin'
                        push_exclude_owner = False
                        push_caller_label = f"🎓 Prof. {u['name']}"
                        push_link = '#/admin/chat'

                else:
                    # Client / Student: STRICTLY FORBIDDEN from calling Owner! Routes ONLY to Secondary Admins!
                    if raw_thread:
                        if raw_thread == '__owner__' or (owner_id and raw_thread == owner_id):
                            return self.send(403, {'error': "Seuls l'administration et les professeurs peuvent appeler directement le Propriétaire."})
                        tgt_chk = db.execute('SELECT role, is_owner FROM users WHERE id=?', (raw_thread,)).fetchone()
                        if tgt_chk and tgt_chk['is_owner']:
                            return self.send(403, {'error': "Seuls l'administration et les professeurs peuvent appeler directement le Propriétaire."})
                        return self.send(403, {'error': "Vous pouvez appeler uniquement l'administration du centre."})
                    db.execute("UPDATE calls SET status=CASE WHEN status='active' THEN 'answered' ELSE 'missed' END, ended_at=? WHERE (caller_id=? OR thread=?) AND status IN ('active','ringing','waiting')", (now_t, caller_id, u['id']))
                    busy_row = db.execute("SELECT id FROM calls WHERE status='active' AND COALESCE(target_id,'')='' AND thread!=? AND updated>?", (u['id'], now_t - 22)).fetchone()
                    if busy_row:
                        is_waiting = True
                    elif not _is_online_user(role='admin', exclude_owner=True):
                        cid = uuid.uuid4().hex[:10]
                        db.execute('INSERT INTO calls(id,thread,name,initiator,status,offer,answer,created,updated,answered_at,ended_at,caller_id,target_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                                   (cid, u['id'], u['name'], 'client', 'missed', '', '', now_t, now_t, 0.0, now_t, caller_id, ''))
                        db.commit()
                        _log_call_chat(u['id'], u['name'], 'client', 'missed')
                        return self.send(409, {'error': "L'administration est actuellement hors ligne. Votre appel manqué a été enregistré.", 'offline': True})
                    thread, initiator, name = u['id'], 'client', u['name']
                    push_role = 'admin'
                    push_exclude_owner = True
                    push_caller_label = u['name']
                    push_link = '#/admin/chat'

                cid = uuid.uuid4().hex[:10]
                init_status = 'waiting' if is_waiting else 'ringing'
                db.execute('INSERT INTO calls(id,thread,name,initiator,status,offer,answer,created,updated,answered_at,ended_at,caller_id,target_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',
                           (cid, thread, name, initiator, init_status, offer, '', now_t, now_t, 0.0, 0.0, caller_id, target_id))
                db.commit()
                if not is_waiting:
                    def _push_fcm():
                        if push_target_uid:
                            send_fcm_data({'type': 'incoming_call', 'call_id': cid, 'caller_name': push_caller_label, 'thread': thread}, user_id=push_target_uid)
                        elif push_role:
                            send_fcm_data({'type': 'incoming_call', 'call_id': cid, 'caller_name': push_caller_label, 'thread': thread}, role=push_role, exclude_owner=push_exclude_owner)
                    def _push_web():
                        if push_target_uid:
                            send_web_push(f'📞 Appel vocal — {push_caller_label}', 'Appel vocal entrant — Appuyez pour répondre', push_link, user_id=push_target_uid, extra={'type': 'incoming_call', 'call_id': cid})
                        elif push_role:
                            send_web_push(f'📞 Appel vocal — {push_caller_label}', 'Appel vocal entrant — Appuyez pour répondre', push_link, role=push_role, exclude_owner=push_exclude_owner, extra={'type': 'incoming_call', 'call_id': cid})
                    ex_p = ThreadPoolExecutor(max_workers=2)
                    f1, f2 = ex_p.submit(_push_fcm), ex_p.submit(_push_web)
                    futures_wait([f1, f2], timeout=1.5)
                    ex_p.shutdown(wait=False)
                return self.send(200, {'ok': 1, 'id': cid, 'waiting': is_waiting})

            if m == 'GET' and path == 'call/poll':
                cid = clean(q.get('id'), 20)
                if USE_SUPABASE:
                    res = db.rpc('ce_call_poll', {
                        'p_uid': u['id'], 'p_role': u['role'], 'p_cid': cid, 'p_now': now_t,
                        'p_is_owner': 1 if is_owner_u else 0,
                    })
                    if res.get('promoted'):
                        _notify_promoted_call(res['promoted'])
                    if cid:
                        if not res.get('found'):
                            return self.send(404, {'error': 'Appel introuvable'})
                        out_p = {'call': res.get('call')}
                        if u['role'] == 'admin' and res.get('waiting_calls') is not None:
                            out_p['waiting_calls'] = res.get('waiting_calls') or []
                        return self.send(200, out_p)
                    return self.send(200, {'incoming': res.get('incoming') or []})
                _expire_stale_calls(now_t, force=False)
                if cid:
                    row = db.execute('SELECT * FROM calls WHERE id=?', (cid,)).fetchone()
                    if not _call_allowed(row):
                        return self.send(404, {'error': 'Appel introuvable'})
                    if row['status'] in ('ringing', 'active', 'waiting') and (now_t - float(row['updated'] or 0)) >= 3.0:
                        db.execute('UPDATE calls SET updated=? WHERE id=?', (now_t, cid))
                        db.commit()
                    if row['status'] == 'waiting':
                        promoted = _promote_waiting_call(now_t, target_id=_row_col(row, 'target_id', ''))
                        if promoted and promoted['id'] == cid:
                            row = db.execute('SELECT * FROM calls WHERE id=?', (cid,)).fetchone()
                    res_p = {'call': _call_view(row)}
                    if u['role'] == 'admin' and row['status'] == 'active':
                        if is_owner_u:
                            wrows = db.execute("SELECT * FROM calls WHERE status='waiting' AND initiator!='client' AND (target_id=? OR (COALESCE(target_id,'')='' AND initiator='prof')) AND updated>? ORDER BY created ASC LIMIT 3", (u['id'], now_t - 25)).fetchall()
                        else:
                            wrows = db.execute("SELECT * FROM calls WHERE status='waiting' AND (target_id=? OR (COALESCE(target_id,'')='' AND initiator IN ('client','prof'))) AND updated>? ORDER BY created ASC LIMIT 3", (u['id'], now_t - 25)).fetchall()
                        res_p['waiting_calls'] = [_call_view(wr) for wr in wrows]
                    return self.send(200, res_p)
                if u['role'] == 'admin' and is_owner_u:
                    _promote_waiting_call(now_t, target_id=u['id'])
                    rows = db.execute("SELECT * FROM calls WHERE status='ringing' AND COALESCE(caller_id,'')!=? AND initiator!='client' AND (target_id=? OR (COALESCE(target_id,'')='' AND initiator='prof')) AND updated>? ORDER BY created DESC LIMIT 3", (u['id'], u['id'], now_t - 50)).fetchall()
                elif u['role'] == 'admin':
                    _promote_waiting_call(now_t, target_id='')
                    rows = db.execute("SELECT * FROM calls WHERE status='ringing' AND COALESCE(caller_id,'')!=? AND (target_id=? OR (COALESCE(target_id,'')='' AND initiator IN ('client','prof'))) AND updated>? ORDER BY created DESC LIMIT 3", (u['id'], u['id'], now_t - 50)).fetchall()
                else:
                    rows = db.execute("SELECT * FROM calls WHERE status='ringing' AND COALESCE(caller_id,'')!=? AND (target_id=? OR (COALESCE(target_id,'')='' AND initiator IN ('admin','owner') AND thread=?)) AND updated>? ORDER BY created DESC LIMIT 1", (u['id'], u['id'], u['id'], now_t - 50)).fetchall()
                db.commit()
                return self.send(200, {'incoming': [_call_view(r) for r in rows]})

            if m == 'POST' and path == 'call/answer':
                b = self.body()
                row = db.execute('SELECT * FROM calls WHERE id=?', (clean(b.get('id'), 20),)).fetchone()
                if not row or row['status'] not in ('ringing', 'waiting'):
                    return self.send(400, {'error': 'Appel terminé ou indisponible'})
                if row['initiator'] == 'client' and is_owner_u:
                    return self.send(403, {'error': "Seuls l'administration et les professeurs peuvent appeler le Propriétaire."})
                if not _call_allowed(row):
                    return self.send(403, {'error': 'Appel non autorisé'})
                if _is_caller(row):
                    return self.send(400, {'error': 'Vous ne pouvez pas répondre à votre propre appel'})
                if u['role'] == 'admin' and row['status'] == 'waiting':
                    if is_owner_u:
                        db.execute("UPDATE calls SET status='answered', ended_at=?, updated=? WHERE status='active' AND (caller_id=? OR target_id=?) AND id!=?", (now_t, now_t, u['id'], u['id'], row['id']))
                    else:
                        db.execute("UPDATE calls SET status='answered', ended_at=?, updated=? WHERE status='active' AND (caller_id=? OR target_id=? OR COALESCE(target_id,'')='') AND id!=?", (now_t, now_t, u['id'], u['id'], row['id']))
                db.execute("UPDATE calls SET answer=?, status='active', answered_at=?, updated=? WHERE id=?", (clean(b.get('answer'), 30000), now_t, now_t, row['id']))
                db.commit()
                return self.send(200, {'ok': 1})

            if m == 'GET' and path == 'call/ice':
                servers = [
                    {'urls': 'stun:stun.l.google.com:19302'},
                    {'urls': 'stun:stun1.l.google.com:19302'},
                    {'urls': 'stun:stun.cloudflare.com:3478'},
                    {'urls': 'turn:global.relay.metered.ca:80', 'username': 'e8dd65b92f6dde43c1220266', 'credential': 'uWdWNmkhvyqTWLDy'},
                    {'urls': 'turn:global.relay.metered.ca:80?transport=tcp', 'username': 'e8dd65b92f6dde43c1220266', 'credential': 'uWdWNmkhvyqTWLDy'},
                    {'urls': 'turn:global.relay.metered.ca:443', 'username': 'e8dd65b92f6dde43c1220266', 'credential': 'uWdWNmkhvyqTWLDy'},
                    {'urls': 'turn:global.relay.metered.ca:443?transport=tcp', 'username': 'e8dd65b92f6dde43c1220266', 'credential': 'uWdWNmkhvyqTWLDy'},
                    {'urls': 'turns:global.relay.metered.ca:443?transport=tcp', 'username': 'e8dd65b92f6dde43c1220266', 'credential': 'uWdWNmkhvyqTWLDy'},
                    {'urls': 'turn:standard.relay.metered.ca:443?transport=tcp', 'username': 'e8dd65b92f6dde43c1220266', 'credential': 'uWdWNmkhvyqTWLDy'},
                ]
                env_urls = os.environ.get('TURN_URLS', '').strip()
                env_user = os.environ.get('TURN_USER', '').strip()
                env_pass = os.environ.get('TURN_PASS', '').strip()
                if env_urls:
                    custom = [{'urls': x.strip(), **({'username': env_user, 'credential': env_pass} if env_user and env_pass else {})} for x in env_urls.split(',') if x.strip()]
                    if custom:
                        servers = servers[:3] + custom + servers[3:]
                return self.send(200, {'iceServers': servers})

            if m == 'POST' and path == 'call/ice':
                b = self.body()
                cid = clean(b.get('id'), 20)
                row = db.execute('SELECT * FROM calls WHERE id=?', (cid,)).fetchone()
                if not row or not _call_allowed(row) or row['status'] not in ('ringing', 'waiting', 'active'):
                    return self.send(404, {'error': 'Appel introuvable ou terminé'})
                col = 'caller_ice' if _is_caller(row) else 'callee_ice'
                try:
                    existing = json.loads(_row_col(row, col, '[]') or '[]')
                    if not isinstance(existing, list):
                        existing = []
                except Exception:
                    existing = []
                seen = {c.get('candidate') for c in existing if isinstance(c, dict) and c.get('candidate')}
                raw_cands = b.get('candidates')
                if not isinstance(raw_cands, list):
                    raw_cands = [b.get('candidate')] if b.get('candidate') else []
                for cand in raw_cands[:30]:
                    if isinstance(cand, dict) and cand.get('candidate'):
                        cs = str(cand.get('candidate'))[:600]
                        if cs not in seen and len(existing) < 45:
                            seen.add(cs)
                            existing.append({
                                'candidate': cs,
                                'sdpMid': cand.get('sdpMid'),
                                'sdpMLineIndex': cand.get('sdpMLineIndex'),
                            })
                db.execute(f'UPDATE calls SET {col}=?, updated=? WHERE id=?', (json.dumps(existing, separators=(',', ':')), now_t, cid))
                db.commit()
                return self.send(200, {'ok': 1, 'count': len(existing)})

            if m == 'POST' and path == 'call/end':
                b = self.body()
                row = db.execute('SELECT * FROM calls WHERE id=?', (clean(b.get('id'), 20),)).fetchone()
                if not _call_allowed(row):
                    return self.send(404, {'error': 'Appel introuvable'})
                if row['status'] == 'ringing':
                    db.execute("UPDATE calls SET status='missed', ended_at=?, updated=? WHERE id=?", (now_t, now_t, row['id']))
                    db.commit()
                    _log_call_chat(row['thread'], row['name'], row['initiator'], 'missed')
                elif row['status'] == 'waiting':
                    db.execute("UPDATE calls SET status='busy', ended_at=?, updated=? WHERE id=?", (now_t, now_t, row['id']))
                    db.commit()
                    _log_call_chat(row['thread'], row['name'], row['initiator'], 'busy')
                elif row['status'] == 'active':
                    db.execute("UPDATE calls SET status='answered', ended_at=?, updated=? WHERE id=?", (now_t, now_t, row['id']))
                    db.commit()
                    _promote_waiting_call(now_t, target_id=_row_col(row, 'target_id', ''))
                else:
                    db.execute("UPDATE calls SET updated=? WHERE id=?", (now_t, row['id']))
                    db.commit()
                return self.send(200, {'ok': 1})

        if m == 'POST' and path == 'sync-resolved':
            b = self.body()
            read_n = b.get('read_notifs') or []
            read_sigs = set(b.get('read_sigs') or [])
            del_n = b.get('deleted_notifs') or []
            for nid in read_n[:200]:
                db.execute('UPDATE notifications SET read=1 WHERE id=? AND (user_id=? OR role=?)', (clean(nid, 60), u['id'], u['role']))
            if read_sigs:
                for nr in db.execute('SELECT id, title, body FROM notifications WHERE read=0 AND (user_id=? OR role=?)', (u['id'], u['role'])).fetchall():
                    if (nr['title'] + '|' + nr['body']) in read_sigs:
                        db.execute('UPDATE notifications SET read=1 WHERE id=?', (nr['id'],))
            for nid in del_n[:200]:
                db.execute('DELETE FROM notifications WHERE id=? AND (user_id=? OR role=?)', (clean(nid, 60), u['id'], u['role']))
            if u['role'] == 'admin':
                res_docs = b.get('resolved_docs') or {}
                existing_stud_names = {x.get('nom', '').lower() for x in lst('students')}
                for kind in ('registrations', 'messages', 'orders', 'session_requests'):
                    mp = res_docs.get(kind) or {}
                    for did, st in mp.items():
                        cur = get(kind, did)
                        if cur and cur.get('status') in ('attente', 'nouveau') and st in ('acceptée', 'refusée', 'traité', 'payée', 'annulée'):
                            cur['status'] = st
                            put(kind, cur)
                            if kind == 'registrations' and st == 'acceptée':
                                full = (cur.get('prenom', '') + ' ' + cur.get('nom', '')).strip()
                                if full and full.lower() not in existing_stud_names:
                                    put('students', {'nom': full, 'niveau': cur.get('niveau', ''), 'tel': cur.get('tel', ''), 'fee': 0, 'matieres': cur.get('matieres', ''), 'parent_email': cur.get('email', ''), 'user_id': cur.get('user')})
                                    existing_stud_names.add(full.lower())
                del_docs = b.get('deleted_docs') or {}
                for kind, ids in del_docs.items():
                    if kind in KINDS:
                        for did in (ids or [])[:100]:
                            rm(kind, did)
                # Chat messages read state (by message IDs and/or thread timestamps)
                read_chat_ids = set(b.get('read_chat_ids') or [])
                rc_raw = b.get('read_chats') or {}
                rc_map = {th: '9999-99-99' for th in rc_raw} if isinstance(rc_raw, list) else (rc_raw if isinstance(rc_raw, dict) else {})
                if read_chat_ids or rc_map:
                    for c_msg in lst('chats'):
                        if c_msg.get('read_admin'):
                            continue
                        th = c_msg.get('thread')
                        if c_msg.get('id') in read_chat_ids or (th in rc_map and (c_msg.get('at') or '') <= str(rc_map[th])):
                            c_msg['read_admin'] = True
                            put('chats', c_msg)
                # Upsert any chat messages sent by admin that may be missing on a cold container
                existing_chat_ids = {c.get('id') for c in lst('chats')}
                for sc in (b.get('sent_chats') or [])[:60]:
                    if isinstance(sc, dict) and sc.get('id') and sc.get('id') not in existing_chat_ids and sc.get('thread'):
                        put('chats', sc)
                        existing_chat_ids.add(sc['id'])
                # Persist blocked users map across cold starts
                blk_map = b.get('blocked_users') or {}
                if isinstance(blk_map, dict):
                    for buid, bval in list(blk_map.items())[:200]:
                        db.execute("UPDATE users SET blocked=? WHERE id=? AND role != 'admin'", (1 if bval else 0, clean(buid, 60)))
                # Auto-clear admin notifications if all items in that category are now handled
                if not any(c.get('sender_role') == 'client' and not c.get('read_admin') for c in lst('chats')):
                    mark_admin_notif_read('#/admin/chat')
                if not any(x.get('status') == 'nouveau' for x in lst('messages')):
                    mark_admin_notif_read('#/admin/msg')
                if not any(x.get('status') == 'attente' for x in lst('registrations')):
                    mark_admin_notif_read('#/admin/reg')
            db.commit()
            return self.send(200, {'ok': 1})

        if m == 'GET' and path == 'notifications':
            rows = db.execute(
                'SELECT * FROM notifications WHERE user_id=? OR role=? ORDER BY created_at DESC, rowid DESC LIMIT 40',
                (u['id'], u['role'])
            ).fetchall()
            items = [dict(r) for r in rows]
            unread = sum(1 for x in items if not x['read'])
            return self.send(200, {'items': items, 'unread': unread})

        if m == 'POST' and path == 'notifications/read':
            b = self.body()
            if b.get('all'):
                db.execute('UPDATE notifications SET read=1 WHERE user_id=? OR role=?', (u['id'], u['role']))
            elif b.get('id'):
                db.execute('UPDATE notifications SET read=1 WHERE id=? AND (user_id=? OR role=?)', (b['id'], u['id'], u['role']))
            db.commit()
            rows = db.execute(
                'SELECT * FROM notifications WHERE user_id=? OR role=? ORDER BY created_at DESC, rowid DESC LIMIT 40',
                (u['id'], u['role'])
            ).fetchall()
            items = [dict(r) for r in rows]
            return self.send(200, {'ok': 1, 'items': items, 'unread': sum(1 for x in items if not x['read'])})

        if m == 'POST' and path == 'notifications/delete':
            b = self.body()
            if b.get('all'):
                db.execute('DELETE FROM notifications WHERE user_id=? OR role=?', (u['id'], u['role']))
            elif b.get('read_only'):
                db.execute('DELETE FROM notifications WHERE read=1 AND (user_id=? OR role=?)', (u['id'], u['role']))
            elif b.get('id'):
                db.execute('DELETE FROM notifications WHERE id=? AND (user_id=? OR role=?)', (b['id'], u['id'], u['role']))
            db.commit()
            rows = db.execute(
                'SELECT * FROM notifications WHERE user_id=? OR role=? ORDER BY created_at DESC, rowid DESC LIMIT 40',
                (u['id'], u['role'])
            ).fetchall()
            items = [dict(r) for r in rows]
            return self.send(200, {'ok': 1, 'items': items, 'unread': sum(1 for x in items if not x['read'])})

        if m == 'GET' and path == 'my':
            all_invs = lst('invoices')
            all_sess = lst('sessions')
            my_invs = [i for i in all_invs if i.get('user_id') == u['id'] or (i.get('client') or '').lower() == (u['name'] or '').lower()]
            billing = evaluate_client_payment(u, send_alerts=True)
            children = []
            for st in lst('students'):
                if st.get('user_id') == u['id'] or (st.get('parent_email') or '').lower() == (u['email'] or '').lower():
                    ab = sum(1 for x in all_sess if x.get('att') and st['id'] in x['att'] and norm_att(x['att'][st['id']]) == 'absent')
                    rt = sum(1 for x in all_sess if x.get('att') and st['id'] in x['att'] and norm_att(x['att'][st['id']]) == 'retard')
                    children.append({**st, 'absences': ab, 'retards': rt})
            my_refs = [r for r in lst('referrals') if r.get('referrer_id') == u['id']]
            scfg = site()
            return self.send(200, {
                'children': children,
                'orders': [o for o in lst('orders') if o.get('user') == u['id']],
                'registrations': [r for r in lst('registrations') if r.get('user') == u['id']],
                'invoices': my_invs,
                'billing': billing,
                'referral': {
                    'code': user_referral_code(u['id']),
                    'bonus_dt': num(scfg.get('referral_bonus_dt'), 15.0),
                    'filleul_pct': num(scfg.get('referral_filleul_pct'), 10.0),
                    'count': len(my_refs),
                    'total_bonus': sum(num(r.get('bonus_dt')) for r in my_refs),
                    'applied_bonus': sum(num(r.get('bonus_dt')) for r in my_refs if r.get('status') == 'appliqué'),
                    'items': my_refs,
                },
            })

        if m == 'POST' and path == 'payment/card-request':
            b = self.body()
            method = clean(b.get('method') or 'Carte Bancaire', 40)
            if method not in ('Espèces', 'Carte Bancaire'):
                method = 'Carte Bancaire'
            billing = evaluate_client_payment(u, send_alerts=False)
            notify(
                f'💳 Demande de paiement ({method})',
                f"{u['name']} ({u['email']}) souhaite régler {billing['credit']:.2f} DT par {method}.",
                '#/admin/fin', role='admin'
            )
            return self.send(200, {'ok': 1, 'message': f'Demande de règlement par {method} envoyée à la direction !'})

        # ----- PROTECTED DOCUMENT IMPORTER (Word .docx / .doc / .rtf / .txt -> Non-Downloadable Canvas Slides) -----
        if m == 'POST' and path == 'courses/import-doc':
            if u['role'] not in ('admin', 'prof'):
                return self.send(403, {'error': "Seuls les professeurs et l'administration peuvent importer des documents."})
            b = self.body()
            if b.get('__too_large__'):
                return self.send(413, {'error': 'Fichier trop volumineux (max 6 Mo)'})
            fname = clean(b.get('filename'), 140)
            b64 = str(b.get('data_b64') or '').strip()
            if ',' in b64 and b64.startswith('data:'):
                b64 = b64.split(',', 1)[1]
            if not fname or not b64:
                return self.send(400, {'error': 'Fichier manquant'})
            if len(b64) > 8_500_000:
                return self.send(400, {'error': 'Fichier trop volumineux (max 6 Mo)'})
            try:
                raw_bytes = base64.b64decode(b64, validate=False)
            except Exception:
                return self.send(400, {'error': 'Données fichier invalides'})
            parsed, perr = _parse_imported_document(fname, raw_bytes)
            if perr:
                return self.send(400, {'error': perr})
            return self.send(200, {'ok': 1, **parsed})

        # ----- PROTECTED INTERACTIVE COURSES (READ: Students/Profs/Admin | WRITE: Prof & Admin ONLY) -----
        if m == 'POST' and path == 'courses':
            if u['role'] not in ('admin', 'prof'):
                return self.send(403, {'error': "Seuls les professeurs et l'administration peuvent publier des cours."})
            doc, err = _sanitize_course_payload(self.body(), u)
            if err:
                return self.send(400, {'error': err})
            saved = put('courses', doc)
            log_audit(u, 'course_create', f"Cours « {saved['title']} » ({saved['niveau']} · {saved['matiere']})")
            # Notify enrolled students of this level
            niv_l = (saved.get('niveau') or '').strip().lower()
            notified_uids = set()
            for st in lst('students'):
                if st.get('user_id') and st['user_id'] not in notified_uids:
                    sn = (st.get('niveau') or '').strip().lower()
                    if not niv_l or sn == niv_l or niv_l in sn or sn in niv_l:
                        notified_uids.add(st['user_id'])
                        try:
                            notify(f"📚 Nouveau cours : {saved['matiere']}", f"{saved['title']} ({saved['niveau']}) est disponible dans votre espace protégé.", '#/student/cours', user_id=st['user_id'])
                        except Exception:
                            pass
            return self.send(200, {'ok': 1, 'course': _course_preview(saved), 'id': saved['id']})

        if path.startswith('courses/') and len(path.split('/')) == 3 and path.endswith('/security-alert') and m == 'POST':
            cid = clean(path.split('/')[1], 40)
            c = get('courses', cid)
            reason = clean(self.body().get('reason'), 120) or 'capture_attempt'
            title_c = c.get('title', cid) if c else cid
            log_audit(u, 'course_capture_attempt', f"Tentative de capture/impression ({reason}) sur « {title_c} » par {u['name']} ({u['email']})")
            return self.send(200, {'ok': 1})

        if path.startswith('courses/') and len(path.split('/')) == 2:
            cid = clean(path.split('/')[1], 40)
            c = get('courses', cid)
            if not c:
                return self.send(404, {'error': 'Cours introuvable'})
            if m == 'GET':
                if u['role'] == 'client':
                    u_em = (u.get('email') or '').lower()
                    has_child = any(st.get('user_id') == u['id'] or (st.get('parent_email') or '').lower() == u_em for st in lst('students'))
                    if not has_child:
                        return self.send(403, {'error': "Accès réservé aux élèves inscrits au centre. Contactez l'administration."})
                c['views'] = int(num(c.get('views'), 0)) + 1
                try:
                    db.execute('INSERT OR REPLACE INTO docs VALUES(?,?,?)', ('courses', c['id'], enc_doc(c)))
                    db.commit()
                    _cache_clear('docs')
                except Exception:
                    pass
                cin_plain = dec_text(u.get('cin', ''))
                wm_parts = [u.get('name', ''), u.get('email', '')]
                if cin_plain:
                    wm_parts.append(f'CIN {cin_plain}')
                wm_parts.append(now_iso())
                return self.send(200, {
                    'course': c,
                    'watermark': ' · '.join(x for x in wm_parts if x),
                    'can_edit': bool(u['role'] == 'admin' or (u['role'] == 'prof' and (c.get('author_id') == u['id'] or (u.get('teacher_id') and c.get('teacher_id') == u.get('teacher_id'))))),
                })
            if m == 'PUT':
                if u['role'] not in ('admin', 'prof'):
                    return self.send(403, {'error': "Accès réservé aux professeurs et à l'administration."})
                if u['role'] == 'prof' and c.get('author_id') != u['id'] and not (u.get('teacher_id') and c.get('teacher_id') == u.get('teacher_id')):
                    return self.send(403, {'error': 'Vous ne pouvez modifier que vos propres cours.'})
                doc, err = _sanitize_course_payload(self.body(), u, existing=c)
                if err:
                    return self.send(400, {'error': err})
                saved = put('courses', doc)
                log_audit(u, 'course_update', f"Cours modifié : « {saved['title']} »")
                return self.send(200, {'ok': 1, 'course': _course_preview(saved)})
            if m == 'DELETE':
                if u['role'] not in ('admin', 'prof'):
                    return self.send(403, {'error': "Accès réservé aux professeurs et à l'administration."})
                if u['role'] == 'prof' and c.get('author_id') != u['id'] and not (u.get('teacher_id') and c.get('teacher_id') == u.get('teacher_id')):
                    return self.send(403, {'error': 'Vous ne pouvez supprimer que vos propres cours.'})
                rm('courses', cid)
                log_audit(u, 'course_delete', f"Cours supprimé : « {c.get('title', cid)} »")
                return self.send(200, {'ok': 1})

        # ----- CLASS GROUP CHATS (BY NIVEAU + GROUPE WITH PROFS & ADMIN) -----
        if m == 'GET' and path == 'groups':
            grps = get_user_class_groups(u)
            gids = {g['id'] for g in grps}
            all_gm = [c for c in lst('group_chats') if c.get('group_id') in gids]
            all_gm.sort(key=lambda c: (c.get('at') or '', float(c.get('ts') or 0), c.get('id') or ''))
            by_g = {g['id']: [] for g in grps}
            for msg in all_gm:
                by_g.setdefault(msg['group_id'], []).append(msg)
            return self.send(200, {'groups': grps, 'messages': by_g})

        if m == 'POST' and path.startswith('groups/') and path.endswith('/msg'):
            gid = path.split('/')[1]
            grps = get_user_class_groups(u)
            grp = next((g for g in grps if g['id'] == gid), None)
            if not grp:
                return self.send(403, {'error': "Vous n'êtes pas membre de ce groupe de classe."})
            b = self.body()
            txt = clean(b.get('text'), 1200)
            att = sanitize_attachment(b.get('attachment'))
            if not txt and not att:
                return self.send(400, {'error': 'Message vide'})
            msg = put('group_chats', {
                'group_id': gid,
                'sender_id': u['id'],
                'sender_name': ("Centre l'Excellence" if u['role'] == 'admin' else (f"Prof. {u['name']}" if u['role'] == 'prof' else u['name'])),
                'sender_role': u['role'],
                'text': txt,
                'at': now_iso(),
                'ts': time.time(),
                **({'attachment': att} if att else {}),
            })
            preview = txt[:80] if txt else '📎 Pièce jointe'
            if u['role'] != 'admin':
                notify(f"👥 {grp['label']} — {msg['sender_name']}", preview, '#/admin/chat', role='admin')
            return self.send(200, msg)

        if m == 'POST' and path == 'my/children':
            if not u or u.get('role') != 'admin':
                return self.send(403, {'error': "L'ajout d'un enfant / élève est réservé exclusivement à l'administration du centre."})
            b = self.body()
            nom = clean(b.get('nom'), 80)
            prenom = clean(b.get('prenom'), 80)
            niveau = clean(b.get('niveau'), 60)
            matieres = clean(b.get('matieres'), 260)
            tel = clean(b.get('tel'), 30)
            email = clean(b.get('email') or u['email'], 120).lower()
            naissance = clean(b.get('naissance'), 20)
            if not valid_name(nom) or not valid_name(prenom):
                return self.send(400, {'error': "Nom et prénom de l'enfant valides requis (lettres uniquement, 2+ caractères)"})
            if not valid_phone(tel):
                return self.send(400, {'error': "Numéro de téléphone invalide (ex: 22 123 456)"})
            if not valid_email(email):
                return self.send(400, {'error': "Adresse email invalide"})
            if naissance and (naissance > today() or naissance < '1990-01-01'):
                return self.send(400, {'error': "Date de naissance invalide"})
            if not niveau or not matieres:
                return self.send(400, {'error': "Niveau et au moins une matière sont obligatoires"})
            scfg = site()
            if bool(scfg.get('require_email_verify')):
                if not check_verify_token(b.get('email_verify_token'), 'email', email):
                    return self.send(400, {'error': "Veuillez vérifier votre adresse email avant d'ajouter l'enfant."})
            if bool(scfg.get('require_phone_verify', True)):
                if not check_verify_token(b.get('phone_verify_token'), 'phone', tel):
                    return self.send(400, {'error': "Veuillez vérifier votre numéro de téléphone par SMS avant d'ajouter l'enfant."})
            rec = put('registrations', {
                'date': today(), 'status': 'attente', 'user': u['id'],
                'nom': nom, 'prenom': prenom, 'naissance': clean(b.get('naissance'), 20),
                'niveau': niveau,
                'matieres': matieres,
                'parent': u['name'], 'tel': tel, 'email': u['email'],
                'notes': clean(b.get('notes'), 300) or 'Ajouté depuis le compte parent'
            })
            full = (prenom + ' ' + nom).strip()
            notify("Nouvel enfant ajouté (Parent)", f"{u['name']} souhaite inscrire {full} ({rec['niveau']})", '#/admin/reg', role='admin')
            notify("Demande enregistrée", f"L'inscription de {full} a été envoyée à l'administration.", '#/account', user_id=u['id'])
            return self.send(200, {'ok': 1, 'registration': rec})

        if m == 'POST' and path == 'password':
            if u.get('role') != 'admin':
                return self.send(403, {'error': "Modification du mot de passe désactivée. Seule l'administration du centre peut modifier les mots de passe."})
            b = self.body()
            r = db.execute('SELECT * FROM users WHERE id=?', (u['id'],)).fetchone()
            if not secrets.compare_digest(hash_pw(str(b.get('old', '')), r['salt']), r['hash']) or len(str(b.get('new', ''))) < 6:
                return self.send(400, {'error': 'Ancien mot de passe incorrect ou nouveau trop court (6+)'})
            s = secrets.token_hex(16)
            new_pw = str(b['new'])
            db.execute('UPDATE users SET salt=?, hash=?, pw_enc=? WHERE id=?', (s, hash_pw(new_pw, s), enc_text(new_pw), u['id']))
            db.commit()
            _cache_clear('u:')
            fresh_u = dict(db.execute('SELECT * FROM users WHERE id=?', (u['id'],)).fetchone())
            u_pub = self.pub(fresh_u)
            tok = sign_token(self.cookie_payload(u_pub, s))
            sec = '; Secure' if IS_VERCEL else ''
            return self.send(200, {'ok': 1}, {'Set-Cookie': f'sid={tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800{sec}'})

        if m == 'POST' and path == 'account/avatar':
            b = self.body()
            if b.get('__too_large__'):
                return self.send(413, {'error': 'Image trop lourde (max 180 Ko)'})
            av = sanitize_avatar(b.get('avatar', ''))
            if av is None:
                return self.send(400, {'error': 'Image de profil invalide ou trop lourde (JPG/PNG/WEBP, max 180 Ko)'})
            db.execute('UPDATE users SET avatar=? WHERE id=?', (av, u['id']))
            db.commit()
            _cache_clear('u:')
            fresh_u = dict(db.execute('SELECT * FROM users WHERE id=?', (u['id'],)).fetchone())
            return self.send(200, {'ok': 1, 'avatar': av, 'user': self.pub(fresh_u)})

        if m == 'GET' and path == 'summary':
            sync_auto_teacher_absences()
            tid = q.get('teacher') if u['role'] == 'admin' else u['teacher_id']
            if u['role'] not in ('admin', 'prof') or not tid:
                return self.send(403, {'error': 'Accès refusé'})
            s = summary(tid, q.get('month') or today()[:7])
            return self.send(200, s) if s else self.send(404, {'error': 'Introuvable'})

        # ----- TEACHER PORTAL: View own sessions, request sessions, submit attendance within 15 min -----
        if m == 'GET' and path == 'prof/dashboard':
            if u['role'] not in ('prof', 'admin'):
                return self.send(403, {'error': 'Accès refusé'})
            sync_auto_teacher_absences()
            tid = q.get('teacher') if u['role'] == 'admin' else u['teacher_id']
            if not tid:
                return self.send(400, {'error': 'Professeur introuvable'})
            s = summary(tid, q.get('month') or today()[:7])
            if not s:
                return self.send(404, {'error': 'Introuvable'})
            t_nom = s['teacher']['nom']
            all_tt = lst('timetable')
            all_sess = lst('sessions')
            tmap = {t['id']: t.get('nom', '') for t in lst('teachers')}
            def _is_same_teacher(label):
                lv = (label or '').strip().lower()
                tn = (t_nom or '').strip().lower()
                if not tn or not lv:
                    return False
                if lv == tn or lv == f'prof. {tn}' or lv == f'prof {tn}':
                    return True
                return len(tn) >= 3 and tn in lv

            sched = [x for x in all_tt if _is_same_teacher(x.get('teacher')) or x.get('teacher') == 'Équipe Excellence']
            # Anonymized room availability timetable for teacher: combine timetable + scheduled sessions!
            availability_slots = []
            linked_sids = set()
            for x in all_tt:
                if x.get('session_id'):
                    linked_sids.add(x['session_id'])
                d_fr = norm_day_fr(x.get('day', ''), x.get('date', ''))
                is_mine = _is_same_teacher(x.get('teacher'))
                if is_mine:
                    availability_slots.append({
                        'day': d_fr, 'date': x.get('date', ''), 'time': x.get('time', ''), 'room': x.get('room', 'Salle 1'),
                        'occupied': True, 'mine': True, 'subject': x.get('subject', ''), 'level': x.get('level', '')
                    })
                else:
                    availability_slots.append({
                        'day': d_fr, 'date': x.get('date', ''), 'time': x.get('time', ''), 'room': x.get('room', 'Salle 1'),
                        'occupied': True, 'mine': False
                    })
            for ses in all_sess:
                if ses.get('id') in linked_sids or not ses.get('date'):
                    continue
                d_fr = norm_day_fr('', ses.get('date', ''))
                st_t = str(ses.get('start_time') or '17:00')
                en_t = str(ses.get('end_time') or calc_end_time(st_t, ses.get('hours', 1.5)))
                tm_lbl = f"{st_t.replace(':', 'h')} – {en_t.replace(':', 'h')}"
                is_mine = (ses.get('teacher') == tid) or _is_same_teacher(tmap.get(ses.get('teacher'), ''))
                if is_mine:
                    availability_slots.append({
                        'day': d_fr, 'date': ses.get('date', ''), 'time': tm_lbl, 'room': ses.get('room', 'Salle 1'),
                        'occupied': True, 'mine': True, 'subject': ses.get('subject', 'Séance'), 'level': ses.get('niveau', 'Séance')
                    })
                else:
                    availability_slots.append({
                        'day': d_fr, 'date': ses.get('date', ''), 'time': tm_lbl, 'room': ses.get('room', 'Salle 1'),
                        'occupied': True, 'mine': False
                    })
            now = now_tunis()
            my_sessions = []
            for ses in lst('sessions'):
                if ses.get('teacher') != tid:
                    continue
                st_dt, en_dt = parse_session_window(ses.get('date'), ses.get('start_time', '17:00'), ses.get('hours', 1.5))
                elapsed = (now - st_dt).total_seconds() / 60.0
                if ses.get('attendance_done'):
                    w_state = 'done'
                elif elapsed < 0:
                    w_state = 'upcoming'
                elif elapsed <= 15:
                    w_state = 'open'
                else:
                    w_state = 'closed'
                my_sessions.append({
                    **ses,
                    'start_time': ses.get('start_time', '17:00'),
                    'end_time': ses.get('end_time') or calc_end_time(ses.get('start_time', '17:00'), ses.get('hours', 1.5)),
                    'room': ses.get('room', 'Salle 1'),
                    'window_state': w_state,
                    'minutes_left': max(0, int(round(15 - elapsed))) if w_state == 'open' else 0,
                    'minutes_until': max(0, int(round(-elapsed))) if w_state == 'upcoming' else 0,
                })
            my_sessions.sort(key=lambda x: (x.get('date', ''), x.get('start_time', '')), reverse=True)
            my_requests = [r for r in lst('session_requests') if r.get('teacher') == tid]
            my_requests.sort(key=lambda x: x.get('created_at', ''), reverse=True)
            return self.send(200, {
                'summary': s,
                'schedule': sched,
                'availability_slots': availability_slots,
                'my_sessions': my_sessions,
                'my_requests': my_requests,
                'rooms': site()['rooms'],
                'students': [{'id': x['id'], 'nom': x['nom'], 'niveau': x.get('niveau', ''), 'tel': x.get('tel', ''), 'parent_email': x.get('parent_email', '')} for x in lst('students')]
            })

        if m == 'POST' and path == 'prof/request_session':
            if u['role'] != 'prof':
                return self.send(403, {'error': 'Réservé aux professeurs'})
            if any(r.get('teacher') == u['teacher_id'] and r.get('status') == 'attente' for r in lst('session_requests')):
                return self.send(400, {'error': "Vous avez déjà une demande en attente. Attendez la réponse de l'administration avant d'en envoyer une autre."})
            b = self.body()
            s_date = clean(b.get('date'), 10) or today()
            start_time = clean(b.get('start_time'), 5) or '17:00'
            subj = clean(b.get('subject'), 120) or 'Séance supplémentaire'
            hours = num(b.get('hours'), 1.5)
            room = clean(b.get('room'), 60) or (site()['rooms'][0] if site().get('rooms') else 'Salle 1')
            req = put('session_requests', {
                'date': s_date, 'start_time': start_time, 'hours': hours, 'room': room,
                'level': clean(b.get('level') or b.get('niveau'), 60),
                'teacher': u['teacher_id'], 'teacher_name': u['name'], 'subject': subj,
                'notes': clean(b.get('notes'), 300), 'status': 'attente', 'created_at': now_iso()
            })
            notify("Demande de séance (Prof)", f"{u['name']} demande : {subj} le {s_date} à {start_time} ({room})", '#/admin/ses', role='admin')
            return self.send(200, {'ok': 1, 'request': req})

        if m == 'POST' and path == 'prof/attendance':
            if u['role'] not in ('prof', 'admin'):
                return self.send(403, {'error': 'Accès refusé'})
            sync_auto_teacher_absences()
            b = self.body()
            sid = clean(b.get('session_id'), 40)
            s = get('sessions', sid)
            if not s:
                return self.send(404, {'error': 'Séance introuvable'})
            if u['role'] == 'prof':
                if s.get('teacher') != u['teacher_id']:
                    return self.send(403, {'error': 'Cette séance ne vous appartient pas'})
                if s.get('attendance_done'):
                    return self.send(400, {'error': "L'appel a déjà été enregistré pour cette séance."})
                st_dt, _ = parse_session_window(s.get('date'), s.get('start_time', '17:00'), s.get('hours', 1.5))
                elapsed = (now_tunis() - st_dt).total_seconds() / 60.0
                if elapsed < 0:
                    return self.send(403, {'error': f"L'appel ouvre à {s.get('start_time', '17:00')} (pendant 15 minutes)."})
                if elapsed > 15:
                    return self.send(403, {'error': "Délai de 15 minutes dépassé pour faire l'appel. Contactez l'administration."})
                # Auto-mark teacher presence or retard based on elapsed time!
                if elapsed <= 5:
                    t_status, t_late = 'present', 0
                else:
                    t_status, t_late = 'retard', int(round(elapsed))
                att_mode = 'auto_appel'
            else:
                t_status = clean(b.get('t_status'), 20) or s.get('t_status') or 'present'
                t_late = int(num(b.get('t_late'), s.get('t_late', 0)))
                att_mode = 'admin'
            payload = {'att': b.get('att') or {}, 't_status': t_status, 't_late': t_late, 'attendance_done': True}
            doc, alerts = save_session_and_alert(payload, actor_role=u['role'], existing_session=s, att_mode=att_mode)
            return self.send(200, {'ok': 1, 'session': doc, 'alerts': alerts})

        if m == 'POST' and path == 'prof/session':
            if u['role'] != 'admin':
                return self.send(403, {'error': "Seul l'administrateur peut créer une séance. Envoyez une demande de séance."})
            b = self.body()
            s_date = clean(b.get('date'), 10) or today()
            start_time = clean(b.get('start_time'), 5) or '17:00'
            hours = num(b.get('hours'), 1.5)
            room = clean(b.get('room'), 60) or (site()['rooms'][0] if site().get('rooms') else 'Salle 1')
            if not b.get('force'):
                conflict = find_room_conflict(s_date, start_time, hours, room)
                if conflict:
                    return self.send(400, {'error': f"Salle « {room} » déjà occupée le {s_date} ({conflict.get('start_time')}–{conflict.get('end_time')} : {conflict.get('subject')})."})
            doc, alerts = save_session_and_alert(b, actor_role='admin')
            return self.send(200, {'ok': 1, 'session': doc, 'alerts': alerts})

        # ----- ADMIN ONLY -----
        if u['role'] != 'admin':
            return self.send(403, {'error': 'Accès refusé'})

        # Single batched endpoint: 1 single Postgres RPC on Supabase!
        if m == 'GET' and path == 'admin/all':
            if USE_SUPABASE:
                b = db.rpc('ce_admin_bundle', {'p_uid': u['id'], 'p_today': today(), 'p_min_day': day_offset(6)})
                out = {k: [] for k in KINDS}
                for row in (b.get('docs') or []):
                    k = row.get('kind')
                    if k in out:
                        out[k].append(dec_doc(row.get('doc')))
                out['courses'] = [_course_preview(c) for c in out.get('courses', [])]
                out['chats'].sort(key=lambda c: (c.get('at') or '', float(c.get('ts') or 0), c.get('id') or ''))
                s_norm = normalize_site_dict(b.get('site'))
                _cache_set('site', s_norm)
                out['site'] = s_norm
                now_ts = time.time()
                online_rows = b.get('online_rows') or []
                online_uids = {r['user_id'] for r in online_rows if r.get('user_id')}
                out['online_user_ids'] = list(online_uids)
                is_own = bool(u.get('is_owner'))
                all_users = [{**{k: v for k, v in r.items() if k not in ('pw_enc', 'cin_photo', 'cin_photo_back')}, 'phone': dec_text(r.get('phone', '')), 'cin': dec_text(r.get('cin', '')), 'password_plain': (dec_text(r.get('pw_enc', '')) if (is_own or r.get('role') != 'admin') else ''), 'phone_verified': bool(r.get('phone_verified')) or r.get('role') == 'admin', 'has_cin_photo': bool(r.get('has_cin_photo')), 'has_cin_back': bool(r.get('has_cin_back')), 'cin_status': r.get('cin_status') or '', 'is_owner': bool(r.get('is_owner')), 'online': r['id'] in online_uids} for r in (b.get('users') or [])]
                if not is_own:
                    out['audit_logs'] = []
                else:
                    out['audit_logs'].sort(key=lambda x: float(x.get('ts') or 0), reverse=True)
                    out['audit_logs'] = out['audit_logs'][:120]
                out['users'] = all_users
                out['chat_contacts'] = [r for r in all_users if (r.get('id') != u['id'] if is_own else r.get('role') != 'admin')]
                nitems = b.get('notifications') or []
                out['notifications'] = {'items': nitems, 'unread': sum(1 for x in nitems if not x.get('read'))}
                owner_ids = {r['id'] for r in all_users if r.get('is_owner')}
                def _fmt_call(c):
                    st = c.get('status') or 'missed'
                    if st == 'ended':
                        st = 'answered' if float(c.get('answered_at') or 0) > 0 else 'missed'
                    ans = float(c.get('answered_at') or 0)
                    end = float(c.get('ended_at') or c.get('updated') or 0)
                    dur = max(0, int(end - ans)) if ans > 0 and end >= ans else 0
                    at_dt = datetime.fromtimestamp(float(c.get('created') or now_ts), TUNIS_TZ).strftime('%Y-%m-%d %H:%M')
                    cid_u = c.get('caller_id') or ''
                    tid_u = c.get('target_id') or ''
                    peer_id = (tid_u if cid_u == u['id'] else (cid_u or c.get('thread') or ''))
                    if peer_id in owner_ids and not is_own:
                        peer_id = '__owner__'
                    return {'id': c.get('id'), 'thread': c.get('thread'), 'name': c.get('name'), 'initiator': c.get('initiator'), 'caller_id': cid_u, 'target_id': tid_u, 'peer_id': peer_id, 'status': st, 'at': at_dt, 'duration': dur}
                raw_calls = b.get('calls') or []
                if not is_own:
                    raw_calls = [c for c in raw_calls if ((c.get('caller_id') or '') not in owner_ids and (c.get('target_id') or '') not in owner_ids) or c.get('caller_id') == u['id'] or c.get('target_id') == u['id']]
                out['calls'] = [_fmt_call(c) for c in raw_calls]
                vw = b.get('views') or {}
                by_day_map = {r['day']: (r['count'], r['unique']) for r in (vw.get('by_day') or [])}
                out['analytics'] = {
                    'online_count': len(online_rows),
                    'views_total': vw.get('total', 0),
                    'views_today': vw.get('today', 0),
                    'unique_today': vw.get('uniq', 0),
                    'product_views': vw.get('product_views') or {},
                    'online_users': [{
                        'sid': r.get('sid'), 'user_id': r.get('user_id'), 'name': r.get('name') or 'Visiteur',
                        'email': r.get('email') or '', 'role': r.get('role') or 'visiteur',
                        'page': r.get('page') or 'Accueil', 'device': r.get('device') or 'PC',
                        'seconds_ago': max(0, int(now_ts - float(r.get('last_seen') or now_ts))),
                    } for r in online_rows],
                    'by_page': vw.get('by_page') or [],
                    'by_day': [{'day': day_offset(i), 'count': by_day_map.get(day_offset(i), (0, 0))[0], 'unique': by_day_map.get(day_offset(i), (0, 0))[1]} for i in range(6, -1, -1)],
                }
                saved_m = dec_doc(b.get('messaging') or {})
                def _mv(ek, mk, df=''):
                    return (os.environ.get(ek) or saved_m.get(mk) or df).strip()
                out['messaging_status'] = {
                    'email_ready': bool(_mv('RESEND_API_KEY', 'resend_key') or (_mv('SMTP_USER', 'smtp_user') and _mv('SMTP_PASS', 'smtp_pass'))),
                    'sms_ready': bool(_mv('TEXTBEE_API_KEY', 'textbee_key') or (_mv('TWILIO_SID', 'twilio_sid') and _mv('TWILIO_TOKEN', 'twilio_token') and _mv('TWILIO_FROM', 'twilio_from'))),
                    'textbee_ready': bool(_mv('TEXTBEE_API_KEY', 'textbee_key')),
                    'textbee_device': _mv('TEXTBEE_DEVICE_ID', 'textbee_device'),
                    'smtp_host': _mv('SMTP_HOST', 'smtp_host', 'smtp.gmail.com'),
                    'smtp_port': int(_mv('SMTP_PORT', 'smtp_port', '587') or '587'),
                    'smtp_user': _mv('SMTP_USER', 'smtp_user'),
                    'smtp_from': _mv('SMTP_FROM', 'smtp_from'),
                    'twilio_sid': _mv('TWILIO_SID', 'twilio_sid'),
                    'twilio_from': _mv('TWILIO_FROM', 'twilio_from'),
                }
                return self.send(200, out)
            sync_auto_teacher_absences()
            out = lst_all()
            out['courses'] = [_course_preview(c) for c in out.get('courses', [])]
            out['site'] = site()
            online_uids = {r['user_id'] for r in db.execute('SELECT DISTINCT user_id FROM presence WHERE user_id IS NOT NULL AND last_seen>?', (time.time() - 95,)).fetchall()}
            out['online_user_ids'] = list(online_uids)
            is_own = bool(u.get('is_owner'))
            if is_own:
                out['chat_contacts'] = [{**dict(r), 'phone': dec_text(r['phone']), 'avatar': r['avatar'] or '', 'online': r['id'] in online_uids} for r in db.execute("SELECT id, name, email, role, blocked, phone, is_owner, avatar FROM users WHERE id != ? ORDER BY role, name", (u['id'],)).fetchall()]
            else:
                out['chat_contacts'] = [{**dict(r), 'phone': dec_text(r['phone']), 'avatar': r['avatar'] or '', 'online': r['id'] in online_uids} for r in db.execute("SELECT id, name, email, role, blocked, phone, is_owner, avatar FROM users WHERE role != 'admin' ORDER BY name").fetchall()]
            out['users'] = [{**{k: v for k, v in dict(r).items() if k not in ('pw_enc', 'cin_photo', 'cin_photo_back')}, 'phone': dec_text(r['phone']), 'cin': dec_text(r['cin']), 'password_plain': (dec_text(r['pw_enc']) if (is_own or r['role'] != 'admin') else ''), 'phone_verified': bool(r['phone_verified']) or r['role'] == 'admin', 'has_cin_photo': bool(r['cin_photo']), 'has_cin_back': bool(r['cin_photo_back']), 'cin_status': r['cin_status'] or '', 'avatar': r['avatar'] or '', 'is_owner': bool(r['is_owner']), 'online': r['id'] in online_uids} for r in db.execute("SELECT id, email, name, role, teacher_id, blocked, phone, is_owner, phone_verified, cin, cin_photo, pw_enc, cin_photo_back, cin_status, avatar FROM users ORDER BY is_owner DESC, role, name").fetchall()]
            now_ts = time.time()
            owner_ids = {r['id'] for r in out['users'] if r.get('is_owner')}
            raw_c_sql = [dict(c) for c in db.execute('SELECT * FROM calls ORDER BY created DESC LIMIT 80').fetchall()]
            if not is_own:
                raw_c_sql = [c for c in raw_c_sql if ((c.get('caller_id') or '') not in owner_ids and (c.get('target_id') or '') not in owner_ids) or c.get('caller_id') == u['id'] or c.get('target_id') == u['id']]
            out['calls'] = [{
                'id': c.get('id'), 'thread': c.get('thread'), 'name': c.get('name'), 'initiator': c.get('initiator'),
                'caller_id': c.get('caller_id') or '', 'target_id': c.get('target_id') or '',
                'peer_id': ('__owner__' if ((c.get('target_id') if c.get('caller_id') == u['id'] else (c.get('caller_id') or c.get('thread') or '')) in owner_ids and not is_own) else (c.get('target_id') if c.get('caller_id') == u['id'] else (c.get('caller_id') or c.get('thread') or ''))),
                'status': ('answered' if (c.get('status') == 'ended' and float(c.get('answered_at') or 0) > 0) else ('missed' if c.get('status') == 'ended' else (c.get('status') or 'missed'))),
                'at': datetime.fromtimestamp(float(c.get('created') or now_ts), TUNIS_TZ).strftime('%Y-%m-%d %H:%M'),
                'duration': max(0, int(float(c.get('ended_at') or c.get('updated') or 0) - float(c.get('answered_at') or 0))) if float(c.get('answered_at') or 0) > 0 else 0,
            } for c in raw_c_sql]
            if not is_own:
                out['audit_logs'] = []
            else:
                out['audit_logs'].sort(key=lambda x: float(x.get('ts') or 0), reverse=True)
                out['audit_logs'] = out['audit_logs'][:120]
            rows = db.execute(
                'SELECT * FROM notifications WHERE user_id=? OR role=? ORDER BY created_at DESC, rowid DESC LIMIT 40',
                (u['id'], u['role'])
            ).fetchall()
            nitems = [dict(r) for r in rows]
            out['notifications'] = {'items': nitems, 'unread': sum(1 for x in nitems if not x['read'])}
            out['analytics'] = get_live_analytics(include_users=True)
            mcfg = get_messaging_cfg()
            out['messaging_status'] = {
                'email_ready': bool(mcfg['resend_key'] or (mcfg['smtp_user'] and mcfg['smtp_pass'])),
                'sms_ready': bool(mcfg['textbee_key'] or (mcfg['twilio_sid'] and mcfg['twilio_token'] and mcfg['twilio_from'])),
                'textbee_ready': bool(mcfg['textbee_key']),
                'textbee_device': mcfg['textbee_device'],
                'smtp_host': mcfg['smtp_host'],
                'smtp_port': mcfg['smtp_port'],
                'smtp_user': mcfg['smtp_user'],
                'smtp_from': mcfg['smtp_from'],
                'twilio_sid': mcfg['twilio_sid'],
                'twilio_from': mcfg['twilio_from'],
            }
            return self.send(200, out)

        if m == 'PUT' and path == 'admin/messaging':
            if not u.get('is_owner'):
                return self.send(403, {'error': 'Réservé exclusivement au Propriétaire (Chamss).'})
            b = self.body()
            cur = {}
            try:
                r = db.execute("SELECT v FROM settings WHERE k='messaging'").fetchone()
                if r:
                    cur = dec_doc(r['v'])
            except Exception:
                cur = {}
            for k in ('smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from', 'resend_key', 'textbee_key', 'textbee_device', 'twilio_sid', 'twilio_token', 'twilio_from'):
                if k in b and str(b.get(k) or '').strip() != '':
                    val = clean(b.get(k), 200)
                    if k == 'smtp_pass':
                        val = val.replace(' ', '')
                    cur[k] = val
            db.execute("INSERT OR REPLACE INTO settings VALUES('messaging',?)", (enc_doc(cur),))
            db.commit()
            mcfg = get_messaging_cfg()
            return self.send(200, {
                'ok': 1,
                'email_ready': bool(mcfg['resend_key'] or (mcfg['smtp_user'] and mcfg['smtp_pass'])),
                'sms_ready': bool(mcfg['textbee_key'] or (mcfg['twilio_sid'] and mcfg['twilio_token'] and mcfg['twilio_from'])),
                'textbee_ready': bool(mcfg['textbee_key']),
            })

        if m == 'POST' and path == 'admin/messaging/test':
            if not u.get('is_owner'):
                return self.send(403, {'error': 'Réservé exclusivement au Propriétaire (Chamss).'})
            b = self.body()
            kind = clean(b.get('kind'), 10).lower()
            target = clean(b.get('target'), 120)
            sname = site().get('name', "Centre l'Excellence")
            if kind == 'email':
                if not target or '@' not in target:
                    return self.send(400, {'error': 'Entrez une adresse Gmail valide pour le test'})
                ok, err = send_real_email(target, f'{sname} — Test Gmail réussi ✅', f'Bravo ! Votre configuration Gmail SMTP fonctionne parfaitement sur {sname}.')
                return self.send(200 if ok else 400, {'ok': 1, 'message': f'Email de test envoyé à {target}'} if ok else {'error': err})
            if kind == 'sms':
                if not target:
                    return self.send(400, {'error': 'Entrez un numéro de téléphone (+216...) pour le test'})
                ok, err = send_real_sms(target, f'{sname} : Test SMS gratuit TextBee reussi !')
                return self.send(200 if ok else 400, {'ok': 1, 'message': f'SMS de test envoyé à {_norm_tn_phone(target)}'} if ok else {'error': err})
            return self.send(400, {'error': 'Type de test invalide'})

        if m == 'GET' and path.startswith('admin/users/') and path.endswith('/cin-photo'):
            uid = path.split('/')[2]
            r = db.execute('SELECT id, name, email, cin, cin_photo, cin_photo_back, cin_status FROM users WHERE id=?', (uid,)).fetchone()
            if not r:
                return self.send(404, {'error': 'Utilisateur introuvable'})
            return self.send(200, {
                'id': r['id'], 'name': r['name'], 'email': r['email'],
                'cin': dec_text(r['cin']), 'photo': dec_text(r['cin_photo']),
                'photo_back': dec_text(r['cin_photo_back']), 'cin_status': r['cin_status'] or '',
            })

        if m == 'POST' and path.startswith('admin/users/') and path.endswith('/cin-review'):
            uid = path.split('/')[2]
            b = self.body()
            st_val = clean(b.get('status'), 20)
            if st_val not in ('approved', 'rejected'):
                return self.send(400, {'error': 'Statut invalide'})
            db.execute('UPDATE users SET cin_status=? WHERE id=?', (st_val, uid))
            db.commit()
            _cache_clear('u:')
            log_audit(u, 'cin_' + st_val, f'CIN utilisateur {uid} -> {st_val}')
            if st_val == 'rejected':
                notify('⚠️ Carte CIN refusée', "Votre photo de Carte d'Identité a été refusée. Veuillez reprendre des photos claires (Recto + Verso).", '#/account', user_id=uid)
            return self.send(200, {'ok': 1, 'cin_status': st_val})

        if m == 'DELETE' and path.startswith('admin/users/'):
            if not u.get('is_owner'):
                return self.send(403, {'error': 'Seul le Propriétaire (Chamss) peut supprimer un compte Admin / utilisateur.'})
            uid = path.split('/')[2]
            target = db.execute('SELECT id, email, name, is_owner FROM users WHERE id=?', (uid,)).fetchone()
            if not target or target['is_owner'] or target['id'] == u['id']:
                return self.send(403, {'error': 'Impossible de supprimer le compte Propriétaire'})
            db.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
            db.execute('DELETE FROM users WHERE id=?', (uid,))
            db.commit()
            _cache_clear('u:')
            log_audit(u, 'user_delete', f"Compte supprimé : {target['email']}")
            return self.send(200, {'ok': 1})

        if m == 'GET' and path == 'admin/sheets':
            sheets = build_auto_sheets()
            return self.send(200, {
                'updated_at': now_iso(),
                'webhook_url': clean(site().get('sheets_webhook_url'), 400),
                'sheets': [{
                    'id': sh['id'], 'title': sh['title'], 'icon': sh['icon'],
                    'cols': sh['cols'], 'count': len(sh['rows']), 'preview': sh['rows'][:8],
                } for sh in sheets],
            })

        if m == 'GET' and path == 'admin/sheets/export':
            cat = clean(q.get('cat') or 'all', 30).lower()
            sheets = build_auto_sheets()
            log_audit(u, 'sheets_export', f'Export sheet ({cat})')
            if cat == 'all':
                xml_bytes = sheets_to_excel_xml(sheets).encode('utf-8')
                self.send_response(200)
                self.send_header('Content-Type', 'application/vnd.ms-excel; charset=utf-8')
                self.send_header('Content-Disposition', f'attachment; filename="Centre-Excellence-Sheets-{today()}.xls"')
                self.send_header('Content-Length', str(len(xml_bytes)))
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                self.wfile.write(xml_bytes)
                return
            sh = next((s for s in sheets if s['id'] == cat), None)
            if not sh:
                return self.send(404, {'error': 'Feuille introuvable'})
            csv_bytes = sheet_to_csv(sh).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/csv; charset=utf-8')
            self.send_header('Content-Disposition', f'attachment; filename="sheet-{cat}-{today()}.csv"')
            self.send_header('Content-Length', str(len(csv_bytes)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(csv_bytes)
            return

        if m == 'POST' and path.startswith('admin/users/') and path.endswith('/block'):
            uid = path.split('/')[2]
            target = db.execute('SELECT id, email, name, role, blocked, is_owner FROM users WHERE id=?', (uid,)).fetchone()
            if not target:
                return self.send(404, {'error': 'Utilisateur introuvable'})
            if target['is_owner'] or target['id'] == u['id'] or (target['role'] == 'admin' and not u.get('is_owner')):
                return self.send(403, {'error': 'Compte Propriétaire / Administrateur protégé'})
            b = self.body()
            new_val = (1 if b['blocked'] else 0) if 'blocked' in b else (0 if target['blocked'] else 1)
            db.execute('UPDATE users SET blocked=? WHERE id=?', (new_val, uid))
            if new_val:
                db.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
            db.commit()
            _cache_clear('u:')
            return self.send(200, {'ok': 1, 'id': uid, 'blocked': bool(new_val)})

        if m == 'POST' and path.startswith('admin/users/') and path.endswith('/password'):
            uid = path.split('/')[2]
            target = db.execute('SELECT id, email, name, role, is_owner FROM users WHERE id=?', (uid,)).fetchone()
            if not target:
                return self.send(404, {'error': 'Utilisateur introuvable'})
            if target['is_owner'] and not u.get('is_owner'):
                return self.send(403, {'error': 'Seul le Propriétaire peut modifier son propre mot de passe'})
            b = self.body()
            new_pw = str(b.get('password') or '')
            if len(new_pw) < 6:
                return self.send(400, {'error': 'Le nouveau mot de passe doit contenir au moins 6 caractères'})
            salt = secrets.token_hex(16)
            db.execute('UPDATE users SET salt=?, hash=?, pw_enc=? WHERE id=?', (salt, hash_pw(new_pw, salt), enc_text(new_pw), uid))
            db.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
            db.commit()
            _cache_clear('u:')
            notify('Mot de passe modifié', "Votre mot de passe a été mis à jour par l'administration.", '#/account', user_id=uid)
            return self.send(200, {'ok': 1, 'id': uid})

        if m == 'POST' and path.startswith('admin/users/') and path.endswith('/edit'):
            uid = path.split('/')[2]
            target = db.execute('SELECT id, email, name, role, phone, is_owner FROM users WHERE id=?', (uid,)).fetchone()
            if not target:
                return self.send(404, {'error': 'Utilisateur introuvable'})
            if (target['is_owner'] or target['role'] == 'admin') and not u.get('is_owner'):
                return self.send(403, {'error': 'Seul le Propriétaire peut modifier un compte Administrateur'})
            b = self.body()
            new_name = clean(b.get('name') or target['name'], 80)
            new_email = clean(b.get('email') or target['email'], 120).lower()
            new_phone_raw = clean(b.get('phone'), 40)
            new_role = clean(b.get('role') or target['role'], 20).lower()
            new_pw = str(b.get('password') or '')
            if not valid_name(new_name):
                return self.send(400, {'error': 'Nom complet invalide'})
            if not valid_email(new_email):
                return self.send(400, {'error': 'Adresse email invalide'})
            if new_email != target['email'] and db.execute('SELECT 1 FROM users WHERE email=? AND id!=?', (new_email, uid)).fetchone():
                return self.send(400, {'error': 'Cet email est déjà utilisé par un autre compte'})
            if new_phone_raw and not valid_phone(new_phone_raw):
                return self.send(400, {'error': 'Numéro de téléphone réel invalide'})
            if new_role not in ('admin', 'prof', 'client'):
                new_role = target['role']
            if target['is_owner']:
                new_role = 'admin'
            if new_role == 'admin' and not u.get('is_owner'):
                return self.send(403, {'error': 'Seul le Propriétaire peut promouvoir un compte en Administrateur'})
            enc_p = enc_text(norm_phone(new_phone_raw)) if new_phone_raw else (target['phone'] or '')
            if new_pw:
                if len(new_pw) < 6:
                    return self.send(400, {'error': 'Le mot de passe doit contenir au moins 6 caractères'})
                salt = secrets.token_hex(16)
                db.execute('UPDATE users SET name=?, email=?, phone=?, role=?, salt=?, hash=?, pw_enc=? WHERE id=?',
                           (new_name, new_email, enc_p, new_role, salt, hash_pw(new_pw, salt), enc_text(new_pw), uid))
                db.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
            else:
                db.execute('UPDATE users SET name=?, email=?, phone=?, role=? WHERE id=?',
                           (new_name, new_email, enc_p, new_role, uid))
                if new_email != target['email'] or new_role != target['role']:
                    db.execute('DELETE FROM sessions WHERE user_id=?', (uid,))
            db.commit()
            _cache_clear('u:')
            return self.send(200, {'ok': 1, 'id': uid, 'email': new_email, 'role': new_role})

        if m == 'POST' and path == 'admin/users/create':
            b = self.body()
            name = clean(b.get('name'), 80)
            email = clean(b.get('email'), 120).lower()
            phone = clean(b.get('phone'), 40)
            pw = str(b.get('password') or '')
            role = clean(b.get('role') or 'admin', 20).lower()
            if role not in ('admin', 'prof', 'client'):
                role = 'client'
            if role == 'admin' and not u.get('is_owner'):
                return self.send(403, {'error': 'Seul le Propriétaire peut créer un compte Administrateur'})
            if not valid_name(name):
                return self.send(400, {'error': 'Nom complet invalide'})
            if not valid_email(email):
                return self.send(400, {'error': 'Adresse email invalide'})
            if phone and not valid_phone(phone):
                return self.send(400, {'error': 'Numéro de téléphone réel invalide'})
            if len(pw) < 6:
                return self.send(400, {'error': 'Mot de passe de 6 caractères minimum requis'})
            if db.execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone():
                return self.send(400, {'error': 'Cet email est déjà utilisé'})
            uid = add_user(email, name, role, None, pw, phone=norm_phone(phone) if phone else '')
            _cache_clear('u:')
            return self.send(200, {'ok': 1, 'id': uid, 'email': email, 'role': role})

        # Bulk CSV/Sheet Import (Students & Finance/Invoices)
        if m == 'POST' and path == 'import/students':
            rows = self.body().get('rows') or []
            added = 0
            for r in rows[:500]:
                nom = clean(r.get('nom') or r.get('name'), 80)
                if not nom:
                    continue
                put('students', {
                    'nom': nom, 'niveau': clean(r.get('niveau'), 40),
                    'tel': clean(r.get('tel') or r.get('telephone'), 30), 'fee': num(r.get('fee') or r.get('mensualite'))
                })
                added += 1
            return self.send(200, {'ok': 1, 'imported': added})

        if m == 'POST' and path == 'import/invoices':
            rows = self.body().get('rows') or []
            added = 0
            for r in rows[:500]:
                client = clean(r.get('client'), 80)
                label = clean(r.get('label') or r.get('designation'), 120)
                amt = num(r.get('amount') or r.get('montant'))
                if not client or amt <= 0:
                    continue
                st_str = clean(r.get('status') or r.get('statut')).lower()
                is_paid = st_str in ('1', 'true', 'oui', 'payée', 'payee', 'payé', 'paye', 'paid')
                make_invoice(client, label or 'Facture importée', amt, is_paid,
                             inv_date=clean(r.get('date'), 10) or today(),
                             deadline=clean(r.get('deadline') or r.get('echeance'), 10) or None)
                added += 1
            return self.send(200, {'ok': 1, 'imported': added})

        if m == 'POST' and path == 'import/timetable':
            rows = self.body().get('rows') or []
            added = 0
            for r in rows[:500]:
                day = clean(r.get('day') or r.get('jour'), 30)
                subj = clean(r.get('subject') or r.get('matiere'), 120)
                if not day or not subj:
                    continue
                put('timetable', {
                    'day': norm_day_fr(day, clean(r.get('date'), 10)),
                    'date': clean(r.get('date'), 10),
                    'time': clean(r.get('time') or r.get('heure') or r.get('horaire'), 40) or '17h00 – 18h30',
                    'subject': subj,
                    'teacher': clean(r.get('teacher') or r.get('prof') or r.get('professeur'), 80) or 'Équipe Excellence',
                    'level': clean(r.get('level') or r.get('niveau'), 60) or 'Tous niveaux',
                    'room': clean(r.get('room') or r.get('salle'), 60) or (site()['rooms'][0] if site().get('rooms') else 'Salle 1')
                })
                added += 1
            return self.send(200, {'ok': 1, 'imported': added})

        if m == 'POST' and path == 'import/sessions':
            rows = self.body().get('rows') or []
            teas = lst('teachers')
            default_room = site()['rooms'][0] if site().get('rooms') else 'Salle 1'
            added = 0
            for r in rows[:500]:
                s_date = clean(r.get('date'), 10) or today()
                st_time = clean(r.get('start_time') or r.get('heure') or r.get('debut'), 5) or '17:00'
                t_raw = clean(r.get('teacher') or r.get('prof') or r.get('professeur'), 80)
                matched = next((t for t in teas if t['id'] == t_raw or t['nom'].lower() == t_raw.lower() or (t_raw and t_raw.lower() in t['nom'].lower())), teas[0] if teas else None)
                if not matched:
                    continue
                hours = num(r.get('hours') or r.get('duree'), 1.5)
                subj = clean(r.get('subject') or r.get('matiere'), 120) or matched.get('matiere') or 'Cours'
                room = clean(r.get('room') or r.get('salle'), 60) or default_room
                put('sessions', {
                    'date': s_date, 'start_time': st_time, 'end_time': calc_end_time(st_time, hours),
                    'room': room, 'teacher': matched['id'], 'subject': subj, 'hours': hours,
                    'level': clean(r.get('level') or r.get('niveau'), 60),
                    'tp': True, 't_status': 'pending', 't_late': 0, 'att': {},
                    'attendance_done': False, 'by': 'admin'
                })
                added += 1
            return self.send(200, {'ok': 1, 'imported': added})

        if m == 'POST' and path == 'upload':
            b = self.body()
            data_url = str(b.get('data', ''))
            m_re = re.match(r'^data:image/(png|jpeg|jpg|webp);base64,(.+)$', data_url, re.S)
            if not m_re:
                return self.send(400, {'error': 'Format image invalide (PNG, JPG ou WEBP uniquement)'})
            ext = 'jpg' if m_re.group(1) in ('jpeg', 'jpg') else m_re.group(1)
            raw = base64.b64decode(m_re.group(2))
            if len(raw) > 4_000_000:
                return self.send(400, {'error': 'Image trop lourde (max 4 Mo)'})
            fname = f'{uuid.uuid4().hex[:12]}.{ext}'
            with open(os.path.join(UPLOADS, fname), 'wb') as fp:
                fp.write(raw)
            return self.send(200, {'url': '/uploads/' + fname})

        parts = path.split('/')
        if parts[0] == 'c' and len(parts) >= 2 and parts[1] in KINDS:
            kind = parts[1]
            if m == 'GET':
                return self.send(200, lst(kind))
            if m == 'POST':
                b = self.body()
                b.pop('id', None)
                if kind == 'teachers':
                    email, pw = clean(b.pop('email', '')).lower(), str(b.pop('password', ''))
                    t = put('teachers', {
                        'nom': clean(b.get('nom'), 80), 'matiere': clean(b.get('matiere'), 80),
                        'tel': clean(b.get('tel'), 30), 'rate': num(b.get('rate')),
                        'level_rates': sanitize_level_rates(b.get('level_rates')),
                        'bio': clean(b.get('bio'), 300)
                    })
                    if email and len(pw) >= 6:
                        if db.execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone():
                            rm('teachers', t['id'])
                            return self.send(400, {'error': 'Email déjà utilisé'})
                        uid = add_user(email, t['nom'], 'prof', t['id'], pw, phone=t.get('tel', ''), phone_verified=1 if t.get('tel') else 0)
                        t['email'] = email
                        put('teachers', t)
                        notify("Compte Professeur activé",
                               "Bienvenue ! Consultez ici vos séances, vos élèves et votre relevé mensuel.",
                               '#/prof', user_id=uid)
                    return self.send(200, t)
                if kind == 'promos':
                    code_u = clean(b.get('code'), 40).upper().replace(' ', '')
                    if len(code_u) < 3:
                        return self.send(400, {'error': 'Le code promo doit contenir au moins 3 caractères'})
                    if any(str(p.get('code') or '').upper() == code_u for p in lst('promos')):
                        return self.send(400, {'error': f'Le code promo {code_u} existe déjà'})
                    doc_p = {
                        'code': code_u,
                        'kind': clean(b.get('kind') or 'percent', 15).lower(),
                        'value': max(0.0, num(b.get('value'), 10)),
                        'scope': clean(b.get('scope') or 'all', 20).lower(),
                        'max_uses': max(0, int(num(b.get('max_uses'), 0))),
                        'used': 0,
                        'expires': clean(b.get('expires'), 10),
                        'active': True,
                        'created_at': today(),
                    }
                    log_audit(u, 'promo_create', f"Code promo {code_u} ({doc_p['value']} {doc_p['kind']})")
                    return self.send(200, put('promos', doc_p))
                if kind == 'students':
                    fee_val = num(b.get('fee'))
                    b['groupe'] = clean(b.get('groupe') or 'Groupe 1', 40)
                    nom = clean(b.get('nom'), 80)
                    niveau = clean(b.get('niveau'), 60)
                    tel = clean(b.get('tel'), 30)
                    cin = re.sub(r'\D+', '', str(b.get('cin') or '').strip())
                    cin_photo = sanitize_cin_photo(b.pop('cin_photo', ''))
                    cin_photo_back = sanitize_cin_photo(b.pop('cin_photo_back', ''))
                    phone_verify_token = b.pop('phone_verify_token', '')
                    if len(nom) < 2:
                        return self.send(400, {'error': "Nom et prénom de l'élève obligatoires (2 caractères min.)"})
                    if not niveau:
                        return self.send(400, {'error': "Veuillez sélectionner le niveau / branche de l'élève"})
                    if not valid_phone(tel):
                        return self.send(400, {'error': "Numéro de téléphone réel obligatoire (ex: +216 21 312 947 ou 8 chiffres valides)"})
                    need_sms = bool(site().get('require_phone_verify', True))
                    if need_sms and not check_verify_token(phone_verify_token, 'phone', tel):
                        return self.send(400, {'error': "Veuillez vérifier le numéro de téléphone par SMS (bouton Vérifier) avant d'ajouter l'élève."})
                    tel = norm_phone(tel)
                    if not valid_cin(cin):
                        return self.send(400, {'error': "Numéro de Carte d'Identité (CIN) réel obligatoire (8 chiffres valides)"})
                    ok_cin, err_cin = validate_cin_pair(cin_photo, cin_photo_back)
                    if not ok_cin:
                        return self.send(400, {'error': err_cin})
                    b['nom'] = nom
                    b['niveau'] = niveau
                    b['tel'] = tel
                    ref_code = clean(b.pop('referral_code', ''), 30).upper()
                    promo_code = clean(b.pop('promo_code', ''), 40).upper()
                    b.pop('email', None)
                    b.pop('notes', None)
                    b.pop('account_password', None)
                    applied_discounts = []
                    if promo_code:
                        ok_p, err_p, pinfo = validate_promo_code(promo_code, 'inscription', fee_val)
                        if not ok_p:
                            return self.send(400, {'error': err_p})
                        fee_val = pinfo['final_total']
                        pr_doc = pinfo['promo']
                        pr_doc['used'] = int(num(pr_doc.get('used'), 0)) + 1
                        put('promos', pr_doc)
                        b['promo_code'] = promo_code
                        applied_discounts.append(f"Promo {promo_code} ({pinfo['label']})")
                    referrer = None
                    if ref_code:
                        referrer = find_user_by_referral_code(ref_code)
                        if not referrer:
                            return self.send(400, {'error': f'Code parrainage "{ref_code}" introuvable'})
                        fpct = num(site().get('referral_filleul_pct'), 10.0)
                        if fee_val > 0 and fpct > 0:
                            fee_val = max(0.0, round(fee_val * (1.0 - min(fpct, 80.0) / 100.0), 3))
                            applied_discounts.append(f'Parrainage -{fpct:g}%')
                        b['referred_by'] = referrer['id']
                        b['referred_by_name'] = referrer['name']
                        b['referral_code_used'] = ref_code
                    b['fee'] = fee_val
                    enroll_num = next_enroll_num()
                    b['enroll_num'] = enroll_num
                    auto_pw = generate_student_password(niveau, enroll_num)
                    login_email = make_excellence_email(nom)
                    uid = None
                    for _attempt in range(3):
                        try:
                            uid = add_user(
                                login_email, nom or login_email, 'client', None, auto_pw,
                                phone=tel, phone_verified=1 if tel else 0,
                                cin=cin, cin_photo=cin_photo, cin_photo_back=cin_photo_back, cin_status='approved'
                            )
                            break
                        except Exception as _ue:
                            if 'unique' in str(_ue).lower() or 'users_email_key' in str(_ue).lower():
                                login_email = make_excellence_email(f"{nom} {secrets.token_hex(2)}")
                                continue
                            raise
                    if not uid:
                        return self.send(500, {'error': "Impossible de générer un identifiant unique, réessayez."})
                    b['user_id'] = uid
                    b['parent_email'] = login_email
                    b['cin'] = cin
                    b['has_cin'] = True
                    b['cin_verified'] = True
                    b['my_referral_code'] = user_referral_code(uid)
                    saved_stu = put('students', b)
                    log_audit(u, 'student_create', f"Élève {nom} (CIN {cin} Recto+Verso vérifiée & chiffrée AES-256)")
                    if referrer:
                        bonus_dt = num(site().get('referral_bonus_dt'), 15.0)
                        put('referrals', {
                            'date': today(), 'code': ref_code,
                            'referrer_id': referrer['id'], 'referrer_name': referrer['name'],
                            'referred_id': uid, 'referred_name': nom, 'student_id': saved_stu['id'],
                            'bonus_dt': bonus_dt, 'status': 'en_attente',
                        })
                        try:
                            notify("🎉 Nouveau parrainage validé !",
                                   f"Merci {referrer['name']} ! {nom} s'est inscrit avec votre code {ref_code}. Un bonus de {bonus_dt:g} DT a été enregistré sur votre compte.",
                                   '#/account', user_id=referrer['id'])
                        except Exception:
                            pass
                    try:
                        notify("Bienvenue sur Centre l'Excellence",
                               f"Votre compte a été créé par l'administration. Identifiant : {login_email}",
                               '#/account', user_id=uid, skip_push=True)
                    except Exception:
                        pass
                    return self.send(200, {**saved_stu, 'created_account': {'email': login_email, 'password': auto_pw, 'enroll_num': enroll_num, 'referral_code': user_referral_code(uid), 'discounts': applied_discounts, 'cin_verified': True}})
                elif kind == 'products':
                    b['price'] = num(b.get('price'))
                    b['stock'] = int(num(b.get('stock')))
                    b.setdefault('image', '/img/book-maths.jpg')
                    b.setdefault('category', 'Général')
                    b.setdefault('level', 'Tous niveaux')
                    b.setdefault('description', '')
                elif kind == 'expenses':
                    b['amount'] = num(b.get('amount'))
                    b.setdefault('date', today())
                elif kind == 'sessions':
                    doc, _ = save_session_and_alert(b, actor_role='admin')
                    return self.send(200, doc)
                elif kind == 'timetable':
                    b['date'] = clean(b.get('date'), 10)
                    b['day'] = norm_day_fr(b.get('day'), b['date'])
                    b['time'] = clean(b.get('time'), 40)
                    b['subject'] = clean(b.get('subject'), 120)
                    b['teacher'] = clean(b.get('teacher'), 80)
                    b['level'] = clean(b.get('level'), 60)
                    b['room'] = clean(b.get('room'), 60) or (site()['rooms'][0] if site().get('rooms') else 'Salle 1')
                return self.send(200, put(kind, b))
            if m == 'PUT' and len(parts) == 3:
                cur = get(kind, parts[2])
                if not cur:
                    return self.send(404, {'error': 'Introuvable'})
                b = self.body()
                b.pop('id', None)
                cur.update(b)
                if kind == 'products':
                    cur['price'] = num(cur.get('price'))
                    cur['stock'] = int(num(cur.get('stock')))
                elif kind == 'teachers':
                    cur['nom'] = clean(cur.get('nom'), 80)
                    cur['matiere'] = clean(cur.get('matiere'), 80)
                    cur['tel'] = clean(cur.get('tel'), 30)
                    cur['bio'] = clean(cur.get('bio'), 300)
                    cur['rate'] = num(cur.get('rate'))
                    if 'level_rates' in b:
                        cur['level_rates'] = sanitize_level_rates(b.get('level_rates'))
                elif kind == 'students':
                    cur['fee'] = num(cur.get('fee'))
                elif kind == 'timetable':
                    cur['date'] = clean(cur.get('date'), 10)
                    cur['day'] = norm_day_fr(cur.get('day'), cur['date'])
                return self.send(200, put(kind, cur))
            if m == 'DELETE' and len(parts) == 3:
                if kind == 'teachers':
                    db.execute('DELETE FROM users WHERE teacher_id=?', (parts[2],))
                    db.commit()
                rm(kind, parts[2])
                return self.send(200, {'ok': 1})

        if m == 'GET' and path == 'backup/export':
            if not u.get('is_owner'):
                return self.send(403, {'error': 'Sauvegarde complète réservée au Propriétaire (Chamss).'})
            log_audit(u, 'backup_export', 'Téléchargement sauvegarde JSON complète')
            return self.send(200, export_snapshot())

        if m == 'POST' and path == 'backup/restore':
            if not u.get('is_owner'):
                return self.send(403, {'error': 'Restauration réservée au Propriétaire (Chamss).'})
            try:
                restore_snapshot(self.body())
                log_audit(u, 'backup_restore', 'Restauration base de données')
                return self.send(200, {'ok': 1})
            except Exception as e:
                return self.send(400, {'error': str(e)})

        if m == 'PUT' and path == 'site':
            b = self.body()
            s = site()
            for k in DEFAULT_SITE:
                if k in b and k not in ('rooms_count', 'rooms', 'subject_colors', 'level_colors', 'branch_subjects', 'require_otp_verify', 'require_phone_verify', 'require_email_verify', 'sheets_webhook_url', 'referral_bonus_dt', 'referral_filleul_pct'):
                    s[k] = clean(b.get(k), 800)
            if 'sheets_webhook_url' in b and u.get('is_owner'):
                s['sheets_webhook_url'] = clean(b.get('sheets_webhook_url'), 400)
            if 'referral_bonus_dt' in b:
                s['referral_bonus_dt'] = max(0.0, num(b.get('referral_bonus_dt'), 15.0))
            if 'referral_filleul_pct' in b:
                s['referral_filleul_pct'] = max(0.0, min(80.0, num(b.get('referral_filleul_pct'), 10.0)))
            if 'require_phone_verify' in b:
                s['require_phone_verify'] = bool(b.get('require_phone_verify'))
            if 'require_email_verify' in b:
                s['require_email_verify'] = bool(b.get('require_email_verify'))
            if 'rooms_count' in b or 'rooms' in b:
                rc, rl = normalize_rooms(b.get('rooms_count', len(b.get('rooms')) if isinstance(b.get('rooms'), list) else s.get('rooms_count', 5)), b.get('rooms', s.get('rooms')))
                s['rooms_count'] = rc
                s['rooms'] = rl
            if isinstance(b.get('room_renames'), dict):
                ren = {clean(k, 60): clean(v, 60) for k, v in b['room_renames'].items() if clean(k, 60) and clean(v, 60) and k != v}
                if ren:
                    for kind in ('sessions', 'timetable', 'session_requests'):
                        for item in lst(kind):
                            if item.get('room') in ren:
                                item['room'] = ren[item['room']]
                                put(kind, item)
            if 'subject_colors' in b:
                s['subject_colors'] = sanitize_color_map(b.get('subject_colors'), DEFAULT_SITE['subject_colors'])
            if 'level_colors' in b:
                s['level_colors'] = sanitize_color_map(b.get('level_colors'), DEFAULT_SITE['level_colors'])
            if isinstance(b.get('branch_subjects'), dict):
                bs_clean = {}
                for bk, bv in b['branch_subjects'].items():
                    ck = clean(bk, 60)
                    if ck and isinstance(bv, list):
                        items = [clean(x, 60) for x in bv if clean(x, 60)]
                        if items:
                            bs_clean[ck] = items
                if bs_clean:
                    s['branch_subjects'] = bs_clean
            db.execute("UPDATE settings SET v=? WHERE k='site'", (json.dumps(s),))
            db.commit()
            _cache_clear('site')
            return self.send(200, s)

        if m == 'POST' and parts[0] == 'act' and len(parts) == 2:
            b = self.body()
            a = parts[1]
            if a == 'accept_session_req':
                req = get('session_requests', b.get('id'))
                if req and req.get('status') == 'attente':
                    req['status'] = 'acceptée'
                    put('session_requests', req)
                    st_time = req.get('start_time', '17:00')
                    hrs = num(req.get('hours'), 1.5)
                    en_time = calc_end_time(st_time, hrs)
                    rm_name = req.get('room') or (site()['rooms'][0] if site().get('rooms') else 'Salle 1')
                    saved_ses = put('sessions', {
                        'date': req['date'], 'start_time': st_time, 'end_time': en_time,
                        'room': rm_name,
                        'teacher': req['teacher'], 'subject': req['subject'], 'hours': hrs,
                        'level': clean(req.get('level'), 60),
                        'tp': True, 't_status': 'pending', 't_late': 0, 'att': {},
                        'attendance_done': False, 'by': 'admin'
                    })
                    # Also sync accepted session directly into Emploi du temps so the slot is immediately occupied!
                    t_doc = get('teachers', req['teacher'])
                    t_label = req.get('teacher_name') or (t_doc.get('nom') if t_doc else '') or 'Professeur'
                    put('timetable', {
                        'day': norm_day_fr('', req['date']),
                        'date': req['date'],
                        'time': f"{st_time.replace(':', 'h')} – {en_time.replace(':', 'h')}",
                        'subject': req['subject'],
                        'teacher': t_label,
                        'level': req.get('level') or 'Séance',
                        'room': rm_name,
                        'student_id': '',
                        'session_id': saved_ses['id'],
                    })
                    tu = db.execute('SELECT id FROM users WHERE teacher_id=?', (req['teacher'],)).fetchone()
                    if tu:
                        notify("Séance acceptée", f"Votre demande « {req['subject']} » ({req['date']} à {st_time}) a été validée et ajoutée à l'emploi du temps.", '#/prof', user_id=tu['id'])
                return self.send(200, {'ok': 1})
            if a == 'reject_session_req':
                req = get('session_requests', b.get('id'))
                if req:
                    req['status'] = 'refusée'
                    put('session_requests', req)
                    tu = db.execute('SELECT id FROM users WHERE teacher_id=?', (req['teacher'],)).fetchone()
                    if tu:
                        notify("Demande refusée", f"Votre demande « {req['subject']} » ({req['date']}) a été refusée par l'administration.", '#/prof', user_id=tu['id'])
                return self.send(200, {'ok': 1})
            if a == 'remind_invoice':
                inv = get('invoices', b.get('id'))
                if not inv:
                    return self.send(404, {'error': 'Facture introuvable'})
                st = get('students', inv.get('student_id')) if inv.get('student_id') else None
                if not st:
                    st = next((x for x in lst('students') if x.get('nom', '').lower() == (inv.get('client') or '').lower()), None)
                tel = (st.get('tel') if st else '') or ''
                email = (st.get('parent_email') if st else '') or ''
                msg = f"Rappel de paiement — Centre l'Excellence : Facture {inv['no']} ({inv['label']}) de {num(inv['amount']):.3f} DT" + (f" · Échéance : {inv['deadline']}." if inv.get('deadline') else ".")
                puid = inv.get('user_id') or (st.get('user_id') if st else None)
                if not puid and email:
                    ur = db.execute('SELECT id FROM users WHERE email=?', (email.lower(),)).fetchone()
                    if ur:
                        puid = ur['id']
                if puid:
                    notify(f"Rappel Facture {inv['no']}", msg, '#/account', user_id=puid)
                    put('chats', {
                        'thread': puid, 'sender_name': "Centre l'Excellence",
                        'sender_role': 'admin', 'text': msg, 'at': now_iso(), 'read_admin': True
                    })
                return self.send(200, {'ok': 1, 'alert': {'student': inv['client'], 'status': 'retard', 'tel': tel, 'email': email, 'message': msg}})
            if a == 'mark_message':
                msg = get('messages', b.get('id'))
                if msg:
                    msg['status'] = 'traité'
                    put('messages', msg)
                if not any(x.get('status') == 'nouveau' for x in lst('messages')):
                    mark_admin_notif_read('#/admin/msg')
                return self.send(200, {'ok': 1})
            if a == 'accept_reg':
                r = get('registrations', b.get('id'))
                if r and r['status'] == 'attente':
                    r['status'] = 'acceptée'
                    put('registrations', r)
                    full = (r.get('prenom', '') + ' ' + r['nom']).strip()
                    put('students', {'nom': full, 'niveau': r.get('niveau', ''), 'tel': r['tel'], 'fee': 0, 'matieres': r.get('matieres', ''), 'parent_email': r.get('email', ''), 'user_id': r.get('user')})
                    if r.get('user'):
                        notify("Inscription acceptée", f"L'inscription de {full} a été validée par le centre.", '#/account', user_id=r['user'])
                if not any(x.get('status') == 'attente' for x in lst('registrations')):
                    mark_admin_notif_read('#/admin/reg')
                return self.send(200, {'ok': 1})
            if a == 'reject_reg':
                r = get('registrations', b.get('id'))
                if r:
                    r['status'] = 'refusée'
                    put('registrations', r)
                    if r.get('user'):
                        notify("Inscription mise à jour", "Votre demande d'inscription a été refusée. Contactez le centre pour plus d'infos.", '#/account', user_id=r['user'])
                if not any(x.get('status') == 'attente' for x in lst('registrations')):
                    mark_admin_notif_read('#/admin/reg')
                return self.send(200, {'ok': 1})
            if a == 'pay_order':
                o = get('orders', b.get('id'))
                if not o or o['status'] != 'attente':
                    return self.send(400, {'error': 'Commande invalide'})
                prods = {x['id']: x for x in lst('products')}
                for i in o['items']:
                    if i['pid'] in prods and int(num(prods[i['pid']]['stock'])) < i['qty']:
                        return self.send(400, {'error': 'Stock insuffisant : ' + i['title']})
                for i in o['items']:
                    if i['pid'] in prods:
                        prods[i['pid']]['stock'] = int(num(prods[i['pid']]['stock'])) - i['qty']
                        put('products', prods[i['pid']])
                        if prods[i['pid']]['stock'] <= 5:
                            notify("Stock faible", f"{prods[i['pid']]['title']} — plus que {prods[i['pid']]['stock']} en stock.", '#/admin/lib', role='admin')
                inv = make_invoice(
                    o['client'],
                    'Bibliothèque : ' + ', '.join('%s x%d' % (i['title'], i['qty']) for i in o['items']) + (f" [Promo {o['promo_code']}]" if o.get('promo_code') else ''),
                    num(o.get('total', sum(i['qty'] * num(i['price']) for i in o['items']))),
                    True, order_id=o['id']
                )
                o['status'] = 'payée'
                o['invoice_id'] = inv['id']
                o['invoice_no'] = inv['no']
                put('orders', o)
                if o.get('user'):
                    notify("Commande validée & payée", f"Facture {inv['no']} émise pour votre commande bibliothèque.", '#/account', user_id=o['user'])
                if not any(x.get('status') == 'attente' for x in lst('orders')):
                    mark_admin_notif_read('#/admin/lib')
                return self.send(200, {'ok': 1})
            if a == 'cancel_order':
                o = get('orders', b.get('id'))
                if o:
                    o['status'] = 'annulée'
                    put('orders', o)
                    if o.get('user'):
                        notify("Commande annulée", "Votre commande bibliothèque a été annulée.", '#/account', user_id=o['user'])
                if not any(x.get('status') == 'attente' for x in lst('orders')):
                    mark_admin_notif_read('#/admin/lib')
                return self.send(200, {'ok': 1})
            if a == 'invoice':
                st_id = b.get('student_id')
                st_doc = get('students', st_id) if st_id else None
                make_invoice(clean(b.get('client'), 80), clean(b.get('label')), num(b.get('amount')), False,
                             student_id=st_id, deadline=clean(b.get('deadline'), 10) or None,
                             user_id=st_doc.get('user_id') if st_doc else None)
                return self.send(200, {'ok': 1})
            if a == 'toggle_promo':
                p = get('promos', b.get('id'))
                if p:
                    p['active'] = not bool(p.get('active', True))
                    put('promos', p)
                return self.send(200, {'ok': 1})
            if a == 'apply_referral_bonus':
                rf = get('referrals', b.get('id'))
                if rf and rf.get('status') != 'appliqué':
                    bonus = num(rf.get('bonus_dt'), 15.0)
                    rf['status'] = 'appliqué'
                    rf['applied_at'] = today()
                    put('referrals', rf)
                    invs = [i for i in lst('invoices') if not i.get('paid') and (i.get('user_id') == rf.get('referrer_id') or (i.get('client') or '').lower() == (rf.get('referrer_name') or '').lower())]
                    if invs:
                        inv = invs[0]
                        inv['amount'] = max(0.0, round(num(inv.get('amount')) - bonus, 3))
                        inv['label'] = f"{inv.get('label', '')} (Bonus parrainage -{bonus:g} DT)"
                        if inv['amount'] <= 0:
                            inv['paid'] = True
                        put('invoices', inv)
                    notify('🎁 Bonus parrainage appliqué !', f"Votre récompense de {bonus:g} DT pour le parrainage de {rf.get('referred_name')} a été créditée.", '#/account', user_id=rf.get('referrer_id'))
                return self.send(200, {'ok': 1})
            if a == 'pay_invoice':
                i = get('invoices', b.get('id'))
                method = clean(b.get('method') or 'Espèces', 40)
                if method not in ('Espèces', 'Carte Bancaire'):
                    method = 'Espèces'
                if i and not i['paid']:
                    i['paid'] = True
                    i['method'] = method
                    i['paid_at'] = today()
                    put('invoices', i)
                    put('payments', {'date': today(), 'invoice': i['id'], 'label': f"{i['no']} - {i['client']} ({method})", 'method': method, 'amount': num(i['amount'])})
                    if i.get('user_id'):
                        notify('✅ Paiement validé', f"Votre paiement de {num(i['amount']):.2f} DT ({method}) a été enregistré. Votre compte est actif.", '#/account', user_id=i['user_id'])
                return self.send(200, {'ok': 1})
            if a == 'monthly':
                mth = today()[:7]
                n = 0
                invs = lst('invoices')
                for s in lst('students'):
                    if num(s.get('fee')) > 0 and not any(i['client'] == s['nom'] and i['label'] == 'Mensualité ' + mth for i in invs):
                        make_invoice(s['nom'], 'Mensualité ' + mth, num(s['fee']), False, student_id=s['id'], user_id=s.get('user_id'))
                        n += 1
                return self.send(200, {'created': n})
            if a == 'pay_salary':
                mth = clean(b.get('month'), 7)
                s = summary(b.get('teacher'), mth)
                if not s or s['due'] - s['paid'] <= 0:
                    return self.send(400, {'error': 'Rien à payer'})
                amt = s['due'] - s['paid']
                put('expenses', {
                    'date': today(), 'label': 'Salaire %s %s' % (s['teacher']['nom'], mth),
                    'amount': amt, 'teacher': s['teacher']['id'], 'month': mth
                })
                tu = db.execute('SELECT id FROM users WHERE teacher_id=?', (s['teacher']['id'],)).fetchone()
                if tu:
                    notify("Salaire versé", f"Votre salaire de {amt:.3f} DT pour {mth} a été enregistré.", '#/prof', user_id=tu['id'])
                return self.send(200, {'ok': 1})

        self.send(404, {'error': 'Introuvable'})


init()

if __name__ == '__main__':
    print("Centre l'Excellence sur http://localhost:%d" % PORT)
    ThreadingHTTPServer((HOST, PORT), H).serve_forever()
