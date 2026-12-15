"""Centre l'Excellence - Modern Web App Server (Python stdlib + SQLite, local & Vercel ready)."""
import base64, hashlib, hmac, json, mimetypes, os, re, secrets, sqlite3, threading, time, uuid
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

BASE = os.path.dirname(os.path.abspath(__file__))
IS_VERCEL = bool(os.environ.get('VERCEL'))
STATIC = os.path.join(BASE, 'public') if os.path.isdir(os.path.join(BASE, 'public')) else os.path.join(BASE, 'static')
UPLOADS = '/tmp/uploads' if IS_VERCEL else os.path.join(STATIC, 'uploads')
os.makedirs(UPLOADS, exist_ok=True)
DB_PATH = '/tmp/data.db' if IS_VERCEL else os.path.join(BASE, 'data.db')
PORT = int(os.environ.get('PORT', 8000))
HOST = os.environ.get('HOST', '0.0.0.0')
SECRET = os.environ.get('SESSION_SECRET', 'ce-excellence-2026-hmac-key-v2').encode()
KINDS = ['students', 'teachers', 'sessions', 'products', 'orders', 'registrations', 'invoices', 'payments', 'expenses', 'messages', 'claims', 'chats']

lock = threading.Lock()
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
    {'id': 'prog-maths', 'title': 'Mathématiques & Logique', 'level': 'Collège & Lycée', 'matiere': 'Mathématiques',
     'desc': 'Maîtrise des bases, résolution de problèmes complexes et préparation intensive aux devoirs de contrôle et de synthèse.', 'schedule': '2 séances / semaine (3h)'},
    {'id': 'prog-phys', 'title': 'Physique & Chimie', 'level': '1ère à Bac', 'matiere': 'Physique-Chimie',
     'desc': 'Compréhension concrète des lois physiques, méthodologie de rédaction et entraînement sur sujets d’examens nationaux.', 'schedule': '2 séances / semaine (3h)'},
    {'id': 'prog-bac', 'title': 'Préparation Intensive Bac', 'level': 'Baccalauréat', 'matiere': 'Pack Bac (Maths, Physique, Sciences)',
     'desc': 'Suivi personnalisé, examens blancs mensuels corrigés et coaching méthodologique jusqu’au jour de l’épreuve.', 'schedule': '6h / semaine + Bac Blanc'},
    {'id': 'prog-lang', 'title': 'Langues & Communication', 'level': 'Tous niveaux', 'matiere': 'Français & Anglais',
     'desc': 'Expression écrite, grammaire avancée, compréhension de texte et prise de parole en petits groupes dynamiques.', 'schedule': '1 séance / semaine (2h)'},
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


def now_iso():
    return datetime.now().strftime('%Y-%m-%d %H:%M')


def today():
    return date.today().isoformat()


def day_offset(days):
    return (date.today() - timedelta(days=days)).isoformat()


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


def add_user(email, name, role, teacher_id, pw):
    salt = secrets.token_hex(16)
    uid = uuid.uuid4().hex[:10]
    db.execute('INSERT INTO users VALUES(?,?,?,?,?,?,?)',
               (uid, email.lower().strip(), name, role, teacher_id, salt, hash_pw(pw, salt)))
    db.commit()
    return uid


def put(kind, doc):
    doc.setdefault('id', uuid.uuid4().hex[:10])
    db.execute('INSERT OR REPLACE INTO docs VALUES(?,?,?)', (kind, doc['id'], json.dumps(doc)))
    db.commit()
    return doc


def lst(kind):
    return [json.loads(r['json']) for r in db.execute('SELECT json FROM docs WHERE kind=? ORDER BY rowid', (kind,))]


def get(kind, id):
    r = db.execute('SELECT json FROM docs WHERE kind=? AND id=?', (kind, id)).fetchone()
    return json.loads(r['json']) if r else None


def rm(kind, id):
    db.execute('DELETE FROM docs WHERE kind=? AND id=?', (kind, id))
    db.commit()


def site():
    s = json.loads(db.execute("SELECT v FROM settings WHERE k='site'").fetchone()['v'])
    for k, v in DEFAULT_SITE.items():
        s.setdefault(k, v)
    return s


def num(x, d=0.0):
    try:
        return float(x)
    except (TypeError, ValueError):
        return d


def clean(s, n=600):
    return str(s or '').strip()[:n]


def notify(title, body, link='', role=None, user_id=None):
    nid = uuid.uuid4().hex[:10]
    db.execute('INSERT INTO notifications VALUES(?,?,?,?,?,?,0,?)',
               (nid, user_id, role, title, body, link, now_iso()))
    db.commit()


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
                   '#/prof', user_id=tuid)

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

    # Demo sessions in current month (supports 'present', 'retard', 'absent')
    d1 = mth + '-02'
    d2 = mth + '-05'
    d3 = mth + '-07'
    d4 = mth + '-10'
    d5 = today()
    s0, s1, s2, s3, s4, s5 = [s['id'] for s in students]
    t0, t1, t2 = [t['id'] for t in teachers]

    put('sessions', {'id': 'ses-1', 'date': d1, 'teacher': t0, 'subject': 'Maths Bac — Analyse', 'hours': 2.0, 'tp': True, 't_status': 'present', 't_late': 0, 'att': {s0: 'present', s2: 'present', s5: 'present'}})
    put('sessions', {'id': 'ses-2', 'date': d2, 'teacher': t1, 'subject': 'Physique — Électricité', 'hours': 2.0, 'tp': True, 't_status': 'retard', 't_late': 10, 'att': {s0: 'present', s1: 'absent', s2: 'retard', s4: 'present'}})
    put('sessions', {'id': 'ses-3', 'date': d3, 'teacher': t0, 'subject': 'Maths Bac — Probabilités', 'hours': 2.0, 'tp': True, 't_status': 'present', 't_late': 0, 'att': {s0: 'present', s2: 'absent', s5: 'present'}})
    put('sessions', {'id': 'ses-4', 'date': d4, 'teacher': t2, 'subject': 'Français — Méthodologie Essai', 'hours': 1.5, 'tp': True, 't_status': 'present', 't_late': 0, 'att': {s1: 'present', s3: 'retard', s4: 'present'}})
    put('sessions', {'id': 'ses-5', 'date': d5, 'teacher': t1, 'subject': 'Chimie — Cinétique', 'hours': 1.5, 'tp': True, 't_status': 'present', 't_late': 0, 'att': {s0: 'present', s1: 'present', s2: 'present', s5: 'absent'}})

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

    # Demo notifications
    notify("2 nouveaux messages clients", "Mme Leila Haddad et Ahmed Chaabane attendent une réponse.", '#/admin/msg', role='admin')
    notify("2 nouvelles inscriptions en attente", "Rania Sassi (3ème) et Oussama Ayari (Bac) attendent validation.", '#/admin/reg', role='admin')
    notify("Nouvelle commande bibliothèque", "Mehdi Gharbi — 2 articles (30.500 DT) à encaisser au centre.", '#/admin/lib', role='admin')
    notify("Factures impayées ce mois", "2 mensualités restent à encaisser (250.000 DT).", '#/admin/fin', role='admin')
    notify("Commande validée & payée", "Votre Pack Révision Bac a été facturé. Merci de votre confiance !", '#/account', user_id=client_uid)


def init():
    db.executescript('''
    CREATE TABLE IF NOT EXISTS docs(kind TEXT, id TEXT, json TEXT, PRIMARY KEY(kind,id));
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, teacher_id TEXT, salt TEXT, hash TEXT);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id TEXT, exp REAL);
    CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY, user_id TEXT, role TEXT, title TEXT, body TEXT, link TEXT, read INTEGER DEFAULT 0, created_at TEXT);
    CREATE TABLE IF NOT EXISTS reset_codes(email TEXT PRIMARY KEY, code TEXT, exp REAL);
    ''')
    if not db.execute("SELECT 1 FROM users WHERE role='admin'").fetchone():
        add_user('admin@excellence.tn', 'Administrateur', 'admin', None, 'admin123')
    if not db.execute("SELECT 1 FROM settings WHERE k='site'").fetchone():
        db.execute("INSERT INTO settings VALUES('site',?)", (json.dumps(DEFAULT_SITE),))
    existing_prods = lst('products')
    if not existing_prods:
        for p in DEFAULT_PRODUCTS:
            put('products', dict(p))
    else:
        img_map = [('/img/book-maths.jpg', 'Mathématiques', '3ème Secondaire', DEFAULT_PRODUCTS[0]['description']),
                   ('/img/book-physique.jpg', 'Physique-Chimie', '2ème & 3ème', DEFAULT_PRODUCTS[1]['description']),
                   ('/img/book-bac.jpg', 'Packs Examen', 'Baccalauréat', DEFAULT_PRODUCTS[2]['description'])]
        for idx, p in enumerate(existing_prods):
            changed = False
            if not p.get('image'):
                p['image'] = img_map[idx % len(img_map)][0]; changed = True
            if not p.get('category'):
                p['category'] = img_map[idx % len(img_map)][1]; changed = True
            if not p.get('level'):
                p['level'] = img_map[idx % len(img_map)][2]; changed = True
            if not p.get('description'):
                p['description'] = img_map[idx % len(img_map)][3]; changed = True
            if changed:
                put('products', p)
    if not lst('students') and not lst('teachers'):
        seed_demo_data()
    db.commit()


def norm_att(v):
    if v is True or v == 'present':
        return 'present'
    if v == 'retard':
        return 'retard'
    return 'absent'


def save_session_and_alert(b, actor_role='admin'):
    """Save a session (with present/retard/absent for teacher & students) and dispatch Admin + Parent alerts (Notif + Chat + Tel/Gmail info)."""
    tid = clean(b.get('teacher'), 40)
    t = get('teachers', tid)
    t_name = t['nom'] if t else 'Professeur'
    t_status = clean(b.get('t_status'), 20)
    if t_status not in ('present', 'retard', 'absent'):
        t_status = 'present' if b.get('tp', True) else 'absent'
    tp = t_status != 'absent'
    t_late = int(num(b.get('t_late'), 0)) if t_status == 'retard' else 0
    raw_att = b.get('att') or {}
    att = {k: norm_att(v) for k, v in raw_att.items()}
    subj = clean(b.get('subject'), 120) or (t.get('matiere') if t else 'Cours')
    s_date = clean(b.get('date'), 10) or today()
    hours = num(b.get('hours'), 1.5)

    studs = {s['id']: s for s in lst('students')}
    alerts = []
    abs_names, ret_names = [], []
    for sid, st_val in att.items():
        if st_val in ('absent', 'retard'):
            st = studs.get(sid)
            if not st:
                continue
            if st_val == 'absent':
                abs_names.append(st['nom'])
                msg_txt = f"Alerte Absence — {st['nom']} a été marqué(e) ABSENT(E) à la séance « {subj} » du {s_date} ({t_name})."
                title = f"Absence : {st['nom']}"
            else:
                ret_names.append(st['nom'])
                msg_txt = f"Alerte Retard — {st['nom']} est arrivé(e) EN RETARD à la séance « {subj} » du {s_date} ({t_name})."
                title = f"Retard : {st['nom']}"
            # 1. Notify parent in-app + background if linked user exists
            puid = st.get('user_id')
            if not puid and st.get('parent_email'):
                ur = db.execute('SELECT id FROM users WHERE email=?', (st['parent_email'].lower(),)).fetchone()
                if ur:
                    puid = ur['id']
            if puid:
                notify(title, msg_txt, '#/account', user_id=puid)
                # 2. Send automatic message into parent's Live Chat
                put('chats', {
                    'thread': puid, 'sender_name': f"Centre l'Excellence ({t_name})",
                    'sender_role': 'admin', 'text': msg_txt, 'at': now_iso(), 'read_admin': True
                })
            alerts.append({
                'student': st['nom'], 'status': st_val, 'tel': st.get('tel', ''),
                'email': st.get('parent_email', ''), 'message': msg_txt
            })

    doc = put('sessions', {
        'date': s_date, 'teacher': tid, 'subject': subj, 'hours': hours,
        'tp': tp, 't_status': t_status, 't_late': t_late, 'att': att,
        'by': actor_role, 'alerts': alerts
    })

    # Notify Admin immediately with full summary (especially when logged by Prof!)
    parts = [f"{t_name} ({'Présent' if t_status == 'present' else f'Retard {t_late}min' if t_status == 'retard' else 'ABSENT'}) · {subj}"]
    if abs_names:
        parts.append('Absents: ' + ', '.join(abs_names))
    if ret_names:
        parts.append('Retards: ' + ', '.join(ret_names))
    notify("Appel enregistré — " + s_date, ' | '.join(parts), '#/admin/ses', role='admin')

    # Also notify Teacher if logged by Admin
    if actor_role == 'admin':
        tu = db.execute('SELECT id FROM users WHERE teacher_id=?', (tid,)).fetchone()
        if tu:
            notify("Nouvelle séance enregistrée", f"{s_date} · {subj} ({hours}h)", '#/prof', user_id=tu['id'])

    return doc, alerts


def summary(tid, mth):
    t = get('teachers', tid)
    if not t:
        return None
    studs = {s['id']: s['nom'] for s in lst('students')}
    ss = [s for s in lst('sessions') if s['teacher'] == tid and s['date'].startswith(mth)]
    hours = sum(num(s['hours']) for s in ss if s.get('tp'))
    t_retards = sum(1 for s in ss if s.get('t_status') == 'retard')
    t_absences = sum(1 for s in ss if not s.get('tp') or s.get('t_status') == 'absent')
    seen, pres, ret, absn = set(), 0, 0, 0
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
    due = hours * num(t['rate'])
    paid = sum(num(e['amount']) for e in lst('expenses') if e.get('teacher') == tid and e.get('month') == mth)
    out = [{
        'id': s['id'], 'date': s['date'], 'subject': s.get('subject', ''), 'hours': s['hours'],
        'tp': s.get('tp'), 't_status': s.get('t_status') or ('present' if s.get('tp') else 'absent'),
        't_late': s.get('t_late', 0), 'alerts': s.get('alerts', []),
        'present': [studs.get(i, '?') for i, v in s.get('att', {}).items() if norm_att(v) == 'present'],
        'retard': [studs.get(i, '?') for i, v in s.get('att', {}).items() if norm_att(v) == 'retard'],
        'absent': [studs.get(i, '?') for i, v in s.get('att', {}).items() if norm_att(v) == 'absent']
    } for s in ss]
    return {
        'teacher': {'id': t['id'], 'nom': t['nom'], 'matiere': t.get('matiere'), 'rate': t['rate'], 'tel': t.get('tel', '')},
        'month': mth, 'sessions': out, 'hours': hours, 'students': len(seen),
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
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(b)

    def body(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 6_000_000:
            return {}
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
            r = db.execute('SELECT * FROM users WHERE email=?', (data.get('email', ''),)).fetchone()
            if r:
                return dict(r)
            return data
        # Fallback to DB session table
        r = db.execute('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.exp>?',
                       (tok, time.time())).fetchone()
        return dict(r) if r else None

    def pub(self, u):
        return {'id': u['id'], 'email': u['email'], 'name': u['name'], 'role': u['role'], 'teacher_id': u['teacher_id']}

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
            if f.startswith(UPLOADS) and os.path.isfile(f):
                return self.serve_file(f)
        f = os.path.normpath(os.path.join(STATIC, path.lstrip('/')))
        if not f.startswith(STATIC) or not os.path.isfile(f):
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
        self.end_headers()
        self.wfile.write(data)

    def api(self, method, p):
        with lock:
            try:
                self.route(method, p)
            except Exception as e:
                print('ERR', e)
                self.send(500, {'error': 'Erreur serveur'})

    def route(self, m, p):
        q = {k: v[0] for k, v in parse_qs(p.query).items()}
        path = q.pop('_p', '').lstrip('/') if '_p' in q else p.path[5:]
        u = self.user()

        # ----- PUBLIC -----
        if m == 'GET' and path == 'public':
            prods = lst('products')
            return self.send(200, {
                'site': site(),
                'products': prods,
                'programs': DEFAULT_PROGRAMS,
                'tips': DEFAULT_TIPS,
                'testimonials': DEFAULT_TESTIMONIALS,
                'faq': DEFAULT_FAQ,
                'stats': {'products': len(prods), 'teachers': len(lst('teachers')), 'students': len(lst('students'))},
                'user': self.pub(u) if u else None
            })

        if m == 'GET' and path == 'me':
            return self.send(200, {'user': self.pub(u) if u else None})

        if m == 'POST' and path == 'login':
            b = self.body()
            ip = self.client_address[0] if self.client_address else '0.0.0.0'
            n, t0 = self.fails.get(ip, (0, 0))
            if n >= 8 and time.time() - t0 < 300:
                return self.send(429, {'error': 'Trop de tentatives, réessayez dans 5 minutes'})
            r = db.execute('SELECT * FROM users WHERE email=?', (clean(b.get('email')).lower(),)).fetchone()
            if not r or not secrets.compare_digest(hash_pw(str(b.get('password', '')), r['salt']), r['hash']):
                self.fails[ip] = (n + 1, time.time())
                return self.send(401, {'error': 'Email ou mot de passe incorrect'})
            self.fails.pop(ip, None)
            u_pub = self.pub(dict(r))
            tok = sign_token({**u_pub, 'exp': time.time() + 7 * 86400})
            sec = '; Secure' if IS_VERCEL else ''
            return self.send(200, {'user': u_pub},
                             {'Set-Cookie': f'sid={tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800{sec}'})

        if m == 'POST' and path == 'logout':
            c = self.headers.get('Cookie', '')
            for part in c.split('; '):
                if part.startswith('sid='):
                    db.execute('DELETE FROM sessions WHERE token=?', (part[4:],))
                    db.commit()
            return self.send(200, {'ok': 1}, {'Set-Cookie': 'sid=; Path=/; Max-Age=0'})

        if m == 'POST' and path == 'signup':
            b = self.body()
            email = clean(b.get('email')).lower()
            pw = str(b.get('password', ''))
            name = clean(b.get('name'), 80)
            if '@' not in email or len(pw) < 6 or not name:
                return self.send(400, {'error': 'Nom, email valide et mot de passe (6+ caractères) requis'})
            if db.execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone():
                return self.send(400, {'error': 'Cet email est déjà utilisé'})
            uid = add_user(email, name, 'client', None, pw)
            notify("Bienvenue sur Centre l'Excellence",
                   'Votre compte est actif. Suivez ici vos inscriptions et vos commandes bibliothèque.',
                   '#/account', user_id=uid)
            return self.send(200, {'ok': 1})

        # ----- RESET PASSWORD -----
        if m == 'POST' and path == 'reset/request':
            b = self.body()
            email = clean(b.get('email')).lower()
            r = db.execute('SELECT id, name FROM users WHERE email=?', (email,)).fetchone()
            if not r:
                return self.send(404, {'error': 'Aucun compte trouvé avec cet email'})
            code = '%06d' % secrets.randbelow(1_000_000)
            db.execute('INSERT OR REPLACE INTO reset_codes VALUES(?,?,?)', (email, code, time.time() + 900))
            db.commit()
            notify('Demande de réinitialisation',
                   f"{r['name']} ({email}) a demandé un code de réinitialisation de mot de passe.",
                   '#/admin/dash', role='admin')
            return self.send(200, {'ok': 1, 'demo_code': code, 'expires_min': 15})

        if m == 'POST' and path == 'reset/confirm':
            b = self.body()
            email = clean(b.get('email')).lower()
            code = clean(b.get('code'), 10)
            pw = str(b.get('password', ''))
            if len(pw) < 6:
                return self.send(400, {'error': 'Le nouveau mot de passe doit contenir au moins 6 caractères'})
            rc = db.execute('SELECT * FROM reset_codes WHERE email=?', (email,)).fetchone()
            if not rc or rc['exp'] < time.time() or not secrets.compare_digest(rc['code'], code):
                return self.send(400, {'error': 'Code invalide ou expiré'})
            u_row = db.execute('SELECT id FROM users WHERE email=?', (email,)).fetchone()
            if not u_row:
                return self.send(404, {'error': 'Compte introuvable'})
            salt = secrets.token_hex(16)
            db.execute('UPDATE users SET salt=?, hash=? WHERE id=?', (salt, hash_pw(pw, salt), u_row['id']))
            db.execute('DELETE FROM reset_codes WHERE email=?', (email,))
            db.execute('DELETE FROM sessions WHERE user_id=?', (u_row['id'],))
            db.commit()
            notify('Mot de passe réinitialisé', 'Votre mot de passe a été modifié avec succès.', '#/account', user_id=u_row['id'])
            return self.send(200, {'ok': 1})

        # ----- LIVE CHAT (Client / Visitor <-> Admin) -----
        if m == 'GET' and path == 'chat':
            tid = q.get('thread') or (u['id'] if u else clean(q.get('guest'), 40))
            all_c = lst('chats')
            if u and u['role'] == 'admin' and not q.get('thread'):
                return self.send(200, {'messages': all_c})
            msgs = [c for c in all_c if c.get('thread') == tid]
            return self.send(200, {'messages': msgs})

        if m == 'POST' and path == 'chat':
            b = self.body()
            text = clean(b.get('text'), 800)
            if not text:
                return self.send(400, {'error': 'Message vide'})
            is_adm = bool(u and u['role'] == 'admin')
            thread = clean(b.get('thread'), 60) if is_adm else (u['id'] if u else clean(b.get('guest'), 40) or 'guest')
            sname = "Centre l'Excellence" if is_adm else (u['name'] if u else clean(b.get('name'), 60) or 'Visiteur')
            msg = put('chats', {
                'thread': thread, 'sender_name': sname, 'sender_role': 'admin' if is_adm else 'client',
                'text': text, 'at': now_iso(), 'read_admin': is_adm
            })
            if is_adm:
                notify("Nouveau message du centre", text[:100], '#/account', user_id=thread)
            else:
                notify("Message Chat en direct", f"{sname} : {text[:80]}", '#/admin/chat', role='admin')
            return self.send(200, {'ok': 1, 'message': msg})

        if m == 'GET' and path == 'student/portal':
            claims = lst('claims')
            if u:
                claims = [c for c in claims if c.get('user') == u['id']]
            return self.send(200, {
                'timetable': DEFAULT_TIMETABLE,
                'exams': DEFAULT_EXAMS,
                'gifts': DEFAULT_GIFTS,
                'claims': claims
            })

        if m == 'POST' and path == 'gifts/claim':
            b = self.body()
            gid = clean(b.get('gift_id'), 40)
            gift = next((g for g in DEFAULT_GIFTS if g['id'] == gid), None)
            nom = clean(b.get('nom') or (u['name'] if u else ''), 80)
            tel = clean(b.get('tel'), 30)
            if not gift or not nom or not tel:
                return self.send(400, {'error': 'Cadeau, nom et téléphone requis'})
            code = 'CAD-' + secrets.token_hex(3).upper()
            claim = put('claims', {
                'date': today(), 'code': code, 'gift_id': gift['id'], 'gift_title': gift['title'],
                'nom': nom, 'tel': tel, 'user': u['id'] if u else None, 'status': 'validé'
            })
            notify("Cadeau réclamé", f"{nom} ({tel}) a débloqué : {gift['title']} (Code {code})", '#/admin/dash', role='admin')
            if u:
                notify("Cadeau confirmé", f"Votre bon {code} pour « {gift['title']} » est prêt au centre !", '#/student/cadeau', user_id=u['id'])
            return self.send(200, {'ok': 1, 'claim': claim})

        if m == 'POST' and path == 'contact':
            b = self.body()
            nom = clean(b.get('nom'), 80)
            tel = clean(b.get('tel'), 30)
            msg = clean(b.get('message'), 1000)
            if not nom or not tel or not msg:
                return self.send(400, {'error': 'Nom, téléphone et message requis'})
            rec = put('messages', {
                'date': today(), 'status': 'nouveau', 'user': u['id'] if u else None,
                'nom': nom, 'tel': tel, 'email': clean(b.get('email'), 120),
                'sujet': clean(b.get('sujet'), 120) or 'Demande d’information', 'message': msg
            })
            notify("Nouveau message client", f"{nom} ({tel}) — {rec['sujet']}", '#/admin/msg', role='admin')
            return self.send(200, {'ok': 1})

        if m == 'POST' and path == 'inscription':
            b = self.body()
            nom = clean(b.get('nom'), 80)
            tel = clean(b.get('tel'), 30)
            if not nom or not tel:
                return self.send(400, {'error': 'Nom et téléphone requis'})
            rec = put('registrations', {
                'date': today(), 'status': 'attente', 'user': u['id'] if u else None,
                **{k: clean(b.get(k)) for k in ['nom', 'prenom', 'naissance', 'niveau', 'matieres', 'parent', 'tel', 'email', 'notes']}
            })
            full = (rec.get('prenom', '') + ' ' + rec['nom']).strip()
            notify("Nouvelle inscription", f"{full} ({rec.get('niveau', '')}) — Tél: {tel}", '#/admin/reg', role='admin')
            if u:
                notify("Inscription envoyée", f"Votre demande pour {full} est en cours d'examen.", '#/account', user_id=u['id'])
            return self.send(200, {'ok': 1})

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
            total = sum(i['qty'] * i['price'] for i in items)
            put('orders', {
                'date': today(), 'status': 'attente', 'client': client, 'tel': tel,
                'user': u['id'] if u else None, 'items': items, 'total': total
            })
            notify("Nouvelle commande bibliothèque", f"{client} ({tel}) — {len(items)} article(s) · {total:.3f} DT", '#/admin/lib', role='admin')
            if u:
                notify("Commande enregistrée", f"Votre commande de {total:.3f} DT est en attente de retrait au centre.", '#/account', user_id=u['id'])
            return self.send(200, {'ok': 1})

        # ----- AUTHENTICATED -----
        if not u:
            return self.send(401, {'error': 'Connexion requise'})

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
            my_invs = [i for i in all_invs if i.get('user_id') == u['id'] or (i.get('client') or '').lower() == (u['name'] or '').lower()]
            paid_total = sum(num(i['amount']) for i in my_invs if i.get('paid'))
            unpaid_invs = [i for i in my_invs if not i.get('paid')]
            credit = sum(num(i['amount']) for i in unpaid_invs)
            deadlines = sorted([i.get('deadline') or i.get('date') for i in unpaid_invs if i.get('deadline') or i.get('date')])
            next_deadline = deadlines[0] if deadlines else None
            return self.send(200, {
                'orders': [o for o in lst('orders') if o.get('user') == u['id']],
                'registrations': [r for r in lst('registrations') if r.get('user') == u['id']],
                'invoices': my_invs,
                'billing': {
                    'status': 'payé' if credit <= 0 else 'crédit',
                    'paid_total': paid_total,
                    'credit': credit,
                    'unpaid_count': len(unpaid_invs),
                    'next_deadline': next_deadline,
                    'rib': 'TN59 1000 6035 1835 9847 8831',
                    'd17': site().get('phone', '+216 71 245 800'),
                }
            })

        if m == 'POST' and path == 'password':
            b = self.body()
            r = db.execute('SELECT * FROM users WHERE id=?', (u['id'],)).fetchone()
            if not secrets.compare_digest(hash_pw(str(b.get('old', '')), r['salt']), r['hash']) or len(str(b.get('new', ''))) < 6:
                return self.send(400, {'error': 'Ancien mot de passe incorrect ou nouveau trop court (6+)'})
            s = secrets.token_hex(16)
            db.execute('UPDATE users SET salt=?, hash=? WHERE id=?', (s, hash_pw(b['new'], s), u['id']))
            db.commit()
            return self.send(200, {'ok': 1})

        if m == 'GET' and path == 'summary':
            tid = q.get('teacher') if u['role'] == 'admin' else u['teacher_id']
            if u['role'] not in ('admin', 'prof') or not tid:
                return self.send(403, {'error': 'Accès refusé'})
            s = summary(tid, q.get('month') or today()[:7])
            return self.send(200, s) if s else self.send(404, {'error': 'Introuvable'})

        # ----- TEACHER PORTAL: View own schedule, students & submit attendance directly -----
        if m == 'GET' and path == 'prof/dashboard':
            if u['role'] not in ('prof', 'admin'):
                return self.send(403, {'error': 'Accès refusé'})
            tid = q.get('teacher') if u['role'] == 'admin' else u['teacher_id']
            if not tid:
                return self.send(400, {'error': 'Professeur introuvable'})
            s = summary(tid, q.get('month') or today()[:7])
            if not s:
                return self.send(404, {'error': 'Introuvable'})
            t_nom = s['teacher']['nom']
            sched = [x for x in DEFAULT_TIMETABLE if t_nom.lower() in x['teacher'].lower() or x['teacher'] == 'Équipe Excellence']
            return self.send(200, {
                'summary': s,
                'schedule': sched,
                'students': [{'id': x['id'], 'nom': x['nom'], 'niveau': x.get('niveau', ''), 'tel': x.get('tel', ''), 'parent_email': x.get('parent_email', '')} for x in lst('students')]
            })

        if m == 'POST' and path == 'prof/session':
            if u['role'] not in ('prof', 'admin'):
                return self.send(403, {'error': 'Accès refusé'})
            b = self.body()
            if u['role'] == 'prof':
                b['teacher'] = u['teacher_id']
            doc, alerts = save_session_and_alert(b, actor_role=u['role'])
            return self.send(200, {'ok': 1, 'session': doc, 'alerts': alerts})

        # ----- ADMIN ONLY -----
        if u['role'] != 'admin':
            return self.send(403, {'error': 'Accès refusé'})

        # Single batched endpoint so Admin never spawns 9 concurrent serverless containers
        if m == 'GET' and path == 'admin/all':
            out = {k: lst(k) for k in KINDS}
            rows = db.execute(
                'SELECT * FROM notifications WHERE user_id=? OR role=? ORDER BY created_at DESC, rowid DESC LIMIT 40',
                (u['id'], u['role'])
            ).fetchall()
            nitems = [dict(r) for r in rows]
            out['notifications'] = {'items': nitems, 'unread': sum(1 for x in nitems if not x['read'])}
            return self.send(200, out)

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
                        'tel': clean(b.get('tel'), 30), 'rate': num(b.get('rate')), 'bio': clean(b.get('bio'), 300)
                    })
                    if email and len(pw) >= 6:
                        if db.execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone():
                            rm('teachers', t['id'])
                            return self.send(400, {'error': 'Email déjà utilisé'})
                        uid = add_user(email, t['nom'], 'prof', t['id'], pw)
                        t['email'] = email
                        put('teachers', t)
                        notify("Compte Professeur activé",
                               "Bienvenue ! Consultez ici vos séances, vos élèves et votre relevé mensuel.",
                               '#/prof', user_id=uid)
                    return self.send(200, t)
                if kind == 'students':
                    b['fee'] = num(b.get('fee'))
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
                elif kind == 'students':
                    cur['fee'] = num(cur.get('fee'))
                return self.send(200, put(kind, cur))
            if m == 'DELETE' and len(parts) == 3:
                if kind == 'teachers':
                    db.execute('DELETE FROM users WHERE teacher_id=?', (parts[2],))
                    db.commit()
                rm(kind, parts[2])
                return self.send(200, {'ok': 1})

        if m == 'PUT' and path == 'site':
            b = self.body()
            s = site()
            for k in DEFAULT_SITE:
                if k in b:
                    s[k] = clean(b.get(k), 800)
            db.execute("UPDATE settings SET v=? WHERE k='site'", (json.dumps(s),))
            db.commit()
            return self.send(200, s)

        if m == 'POST' and parts[0] == 'act' and len(parts) == 2:
            b = self.body()
            a = parts[1]
            if a == 'mark_message':
                msg = get('messages', b.get('id'))
                if msg:
                    msg['status'] = 'traité'
                    put('messages', msg)
                return self.send(200, {'ok': 1})
            if a == 'accept_reg':
                r = get('registrations', b.get('id'))
                if r and r['status'] == 'attente':
                    r['status'] = 'acceptée'
                    put('registrations', r)
                    full = (r.get('prenom', '') + ' ' + r['nom']).strip()
                    put('students', {'nom': full, 'niveau': r.get('niveau', ''), 'tel': r['tel'], 'fee': 0, 'matieres': r.get('matieres', '')})
                    if r.get('user'):
                        notify("Inscription acceptée", f"L'inscription de {full} a été validée par le centre.", '#/account', user_id=r['user'])
                return self.send(200, {'ok': 1})
            if a == 'reject_reg':
                r = get('registrations', b.get('id'))
                if r:
                    r['status'] = 'refusée'
                    put('registrations', r)
                    if r.get('user'):
                        notify("Inscription mise à jour", "Votre demande d'inscription a été refusée. Contactez le centre pour plus d'infos.", '#/account', user_id=r['user'])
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
                    'Bibliothèque : ' + ', '.join('%s x%d' % (i['title'], i['qty']) for i in o['items']),
                    sum(i['qty'] * num(i['price']) for i in o['items']),
                    True, order_id=o['id']
                )
                o['status'] = 'payée'
                o['invoice_id'] = inv['id']
                o['invoice_no'] = inv['no']
                put('orders', o)
                if o.get('user'):
                    notify("Commande validée & payée", f"Facture {inv['no']} émise pour votre commande bibliothèque.", '#/account', user_id=o['user'])
                return self.send(200, {'ok': 1})
            if a == 'cancel_order':
                o = get('orders', b.get('id'))
                if o:
                    o['status'] = 'annulée'
                    put('orders', o)
                    if o.get('user'):
                        notify("Commande annulée", "Votre commande bibliothèque a été annulée.", '#/account', user_id=o['user'])
                return self.send(200, {'ok': 1})
            if a == 'invoice':
                make_invoice(clean(b.get('client'), 80), clean(b.get('label')), num(b.get('amount')), False,
                             student_id=b.get('student_id'), deadline=clean(b.get('deadline'), 10) or None)
                return self.send(200, {'ok': 1})
            if a == 'pay_invoice':
                i = get('invoices', b.get('id'))
                if i and not i['paid']:
                    i['paid'] = True
                    put('invoices', i)
                    put('payments', {'date': today(), 'invoice': i['id'], 'label': i['no'] + ' - ' + i['client'], 'amount': num(i['amount'])})
                return self.send(200, {'ok': 1})
            if a == 'monthly':
                mth = today()[:7]
                n = 0
                invs = lst('invoices')
                for s in lst('students'):
                    if num(s.get('fee')) > 0 and not any(i['client'] == s['nom'] and i['label'] == 'Mensualité ' + mth for i in invs):
                        make_invoice(s['nom'], 'Mensualité ' + mth, num(s['fee']), False, student_id=s['id'])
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
