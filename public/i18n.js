/* Centre l'Excellence — Tri-Lingual i18n Engine (FR / AR with RTL / EN) */
(function () {
  const LANG_KEY = 'ce_lang';
  const VALID = ['fr', 'ar', 'en'];
  let curLang = localStorage.getItem(LANG_KEY) || 'fr';
  if (!VALID.includes(curLang)) curLang = 'fr';

  const ORIG_TEXT = new WeakMap();
  const ORIG_ATTR = new WeakMap();

  // Exact French -> [Arabic, English] UI dictionary
  const DICT = {
    // Nav & Bottom Nav & Dock
    'Accueil': ['الرئيسية', 'Home'],
    'Espace Parent & Jeux': ['فضاء الولي والألعاب', 'Parent & Games'],
    'Bibliothèque': ['المكتبة', 'Library'],
    'Biblio': ['المكتبة', 'Library'],
    'Inscription': ['التسجيل', 'Enrollment'],
    'Inscrire': ['التسجيل', 'Enroll'],
    'Contact': ['اتصل بنا', 'Contact'],
    'Connexion': ['دخول', 'Login'],
    'Déconnexion': ['خروج', 'Logout'],
    'Admin': ['الإدارة', 'Admin'],
    'Prof': ['أستاذ', 'Teacher'],
    'Compte': ['حسابي', 'Account'],
    'Jeux': ['ألعاب', 'Games'],
    'Chat': ['دردشة', 'Chat'],
    'Panier': ['السلة', 'Cart'],
    'Guide': ['الدليل', 'Guide'],
    'App': ['التطبيق', 'App'],
    'Notifications': ['الإشعارات', 'Notifications'],
    'Mon panier': ['سلّتي', 'My Cart'],
    'Mode sombre / clair': ['الوضع الليلي / النهاري', 'Dark / Light Mode'],
    "Changer de mode d'affichage": ['تغيير وضع العرض', 'Switch Display Mode'],
    'Langue': ['اللغة', 'Language'],
    'Langue de l\'application': ['لغة التطبيق', 'App Language'],

    // Homepage & Public
    'Inscriptions ouvertes · Année scolaire': ['التسجيل مفتوح · السنة الدراسية', 'Enrollment Open · Academic Year'],
    'Inscrire un élève': ['تسجيل تلميذ', 'Enroll a Student'],
    'Explorer la bibliothèque': ['تصفّح المكتبة', 'Explore Library'],
    'Contacter le centre': ['تواصل مع المركز', 'Contact Center'],
    'Nos Programmes': ['برامجنا التعليمية', 'Our Programs'],
    'Formulaire complet': ['الاستمارة الكاملة', 'Full Form'],
    "S'inscrire": ['التسجيل', 'Enroll'],
    'Conseils & Méthodologie': ['نصائح ومنهجية المراجعة', 'Study Tips & Methodology'],
    'Témoignages': ['آراء الأولياء والتلاميذ', 'Testimonials'],
    'Questions fréquentes': ['الأسئلة الشائعة', 'FAQ'],
    'Contact & Localisation': ['الاتصال والموقع', 'Contact & Location'],
    'Contactez-nous ou visitez le centre': ['تواصل معنا أو قم بزيارة المركز', 'Contact Us or Visit the Center'],
    'Envoyer un message au centre': ['أرسل رسالة إلى المركز', 'Send a Message to the Center'],
    'Adresse': ['العنوان', 'Address'],
    'Téléphone': ['الهاتف', 'Phone'],
    'Email': ['البريد الإلكتروني', 'Email'],
    'Horaires': ['أوقات العمل', 'Opening Hours'],
    'Appeler': ['اتصال', 'Call'],
    'Itinéraire': ['الاتجاهات', 'Directions'],
    'Envoyer': ['إرسال', 'Send'],
    'Inscription élève': ['تسجيل تلميذ', 'Student Enrollment'],
    'Inscriptions au Centre': ['التسجيل بالمركز', 'Center Enrollment'],
    "Inscription réservée à l'administration": ['التسجيل مخصّص للإدارة فقط', 'Enrollment Restricted to Administration'],
    "L'inscription des élèves et la création des comptes": ['تسجيل التلاميذ وإنشاء حسابات', 'Student enrollment and creation of'],
    "s'effectuent exclusivement par l'administration du centre.": ['يتم حصرياً عن طريق إدارة المركز.', 'accounts are handled exclusively by the center administration.'],
    'Contactez-nous ou passez à l\'accueil pour inscrire votre enfant.': ['تواصل معنا أو زر الاستقبال لتسجيل ابنك.', 'Contact us or visit reception to enroll your child.'],
    '📍 Nous contacter': ['📍 تواصل معنا', '📍 Contact Us'],
    '📍 Contacter le centre': ['📍 تواصل مع المركز', '📍 Contact Center'],
    '🔐 Connexion': ['🔐 تسجيل الدخول', '🔐 Sign In'],

    // Store & Cart
    'Ajouter au panier': ['أضف إلى السلة', 'Add to Cart'],
    'En stock': ['متوفر', 'In Stock'],
    'Rupture de stock': ['نفذت الكمية', 'Out of Stock'],
    'Votre panier est vide.': ['سلّتك فارغة حالياً.', 'Your cart is empty.'],
    'Parcourir la bibliothèque': ['تصفّح المكتبة', 'Browse Library'],
    'Appliquer': ['تطبيق', 'Apply'],
    'Total à payer au centre': ['المجموع للدفع في المركز', 'Total Due at Center'],
    'Confirmer la commande': ['تأكيد الطلب', 'Confirm Order'],
    '🏷️ Code promo (optionnel)': ['🏷️ كود التخفيض (اختياري)', '🏷️ Promo Code (optional)'],
    'Votre nom complet': ['الاسم واللقب', 'Your Full Name'],
    'Numéro de téléphone': ['رقم الهاتف', 'Phone Number'],
    'Tous niveaux': ['كل المستويات', 'All Levels'],
    'Toutes catégories': ['كل الأصناف', 'All Categories'],

    // Auth & Account
    'Se connecter': ['تسجيل الدخول', 'Sign In'],
    'Identifiant': ['المعرّف', 'Username / Email'],
    'Identifiant ou Email': ['المعرّف أو البريد الإلكتروني', 'Login ID or Email'],
    'Mot de passe': ['كلمة المرور', 'Password'],
    'Mot de passe actuel': ['كلمة المرور الحالية', 'Current Password'],
    'Nouveau mot de passe': ['كلمة المرور الجديدة', 'New Password'],
    'Changer le mot de passe': ['تغيير كلمة المرور', 'Change Password'],
    'Se déconnecter': ['تسجيل الخروج', 'Log Out'],
    'Mon Compte': ['حسابي', 'My Account'],
    'Mon compte': ['حسابي', 'My Account'],
    'Voir Mon Compte': ['عرض حسابي', 'View My Account'],
    "Inscription ou mot de passe oublié ? Contactez l'administration du centre.": ['للتسجيل أو استرجاع كلمة المرور، يرجى التواصل مع إدارة المركز.', 'Need enrollment or forgot password? Please contact the center administration.'],
    'Mes factures, crédits & échéances': ['فواتيري والديون وتواريخ الاستحقاق', 'My Invoices, Balance & Deadlines'],
    'Mes commandes bibliothèque': ['طلبات المكتبة الخاصة بي', 'My Library Orders'],
    "Mes demandes d'inscription": ['طلبات التسجيل الخاصة بي', 'My Enrollment Requests'],
    'Aucune facture enregistrée': ['لا توجد فواتير مسجّلة', 'No invoices recorded'],
    'Aucune commande': ['لا توجد طلبات', 'No orders'],
    'Aucune inscription': ['لا توجد تسجيلات', 'No enrollments'],
    'Payée': ['مدفوعة', 'Paid'],
    'Impayée': ['غير مدفوعة', 'Unpaid'],
    'Impayée (Crédit)': ['غير مدفوعة (دين)', 'Unpaid (Balance)'],
    'En attente': ['قيد الانتظار', 'Pending'],
    'Acceptée': ['مقبولة', 'Accepted'],
    'Refusée': ['مرفوضة', 'Rejected'],
    'Validé': ['مُعتمد', 'Approved'],
    'Annulée': ['ملغاة', 'Cancelled'],
    'Traité': ['تمت المعالجة', 'Handled'],
    'Nouveau': ['جديد', 'New'],
    'Espèces': ['نقداً (كاش)', 'Cash'],
    'Carte Bancaire': ['بطاقة بنكية', 'Bank Card'],
    'Programme Parrainage': ['برنامج الإحالة والدعوة', 'Referral Program'],
    '🎁 Programme Parrainage — Invitez & Gagnez !': ['🎁 برنامج الإحالة — ادعُ أصدقاءك واربح!', '🎁 Referral Program — Invite & Earn!'],
    '📋 Copier mon code': ['📋 نسخ الكود الخاص بي', '📋 Copy My Code'],
    '💬 Partager sur WhatsApp': ['💬 مشاركة على واتساب', '💬 Share on WhatsApp'],
    'Aucun élève encore lié à ce compte. Contactez l\'administration du centre.': ['لا يوجد تلميذ مرتبط بهذا الحساب بعد. تواصل مع إدارة المركز.', 'No student linked to this account yet. Contact the center administration.'],
    "Suivez l'assiduité et les séances de vos enfants. L'ajout d'un nouvel élève s'effectue uniquement par l'administration.": ['تابع حضور وحصص أبنائك. إضافة تلميذ جديد تتم حصرياً عبر إدارة المركز.', 'Track your children’s attendance and sessions. Adding a new student is handled exclusively by the administration.'],

    // Student Hub
    'Emploi du temps': ['جدول الأوقات', 'Timetable'],
    'Suivi Examens': ['متابعة الامتحانات', 'Exams & Grades'],
    'Jeux Éducatifs': ['ألعاب تعليمية', 'Educational Games'],
    'Cadeaux': ['الهدايا', 'Rewards'],
    'Accès bloqué — En attente d\'autorisation': ['الوصول محظور — في انتظار الموافقة', 'Access Locked — Pending Approval'],
    "Validation de l'administration requise": ['موافقة الإدارة مطلوبة', 'Administration Approval Required'],
    "↻ Vérifier l'autorisation": ['↻ التحقق من الموافقة', '↻ Check Approval'],
    'Choisir un enfant :': ['اختر التلميذ:', 'Select Child:'],
    'Emploi du temps de :': ['جدول أوقات:', 'Timetable for:'],
    'Semaine': ['أسبوع', 'Week'],
    'Mois': ['شهر', 'Month'],
    'Liste': ['قائمة', 'List'],
    'Tableau': ['جدول', 'Grid'],

    // Chat & Calls
    '💬 Chat Privé (Centre)': ['💬 دردشة خاصة (المركز)', '💬 Private Chat (Center)'],
    '👥 Groupes de Classe': ['👥 مجموعات القسم', '👥 Class Groups'],
    'Appel vocal avec le centre': ['مكالمة صوتية مع المركز', 'Voice Call with Center'],
    'Appel vocal': ['مكالمة صوتية', 'Voice Call'],
    'Appel vocal entrant': ['مكالمة صوتية واردة', 'Incoming Voice Call'],
    '📞 Appel vocal entrant…': ['📞 مكالمة صوتية واردة…', '📞 Incoming voice call…'],
    'Appel en cours…': ['جاري الاتصال…', 'Calling…'],
    'Préparation audio…': ['تجهيز الصوت…', 'Preparing audio…'],
    'Connexion en cours…': ['جاري الربط…', 'Connecting…'],
    'Connexion audio…': ['جاري ربط الصوت…', 'Connecting audio…'],
    'En communication': ['في مكالمة', 'In Call'],
    'Appel terminé': ['انتهت المكالمة', 'Call Ended'],
    '📞 Sonnerie en cours…': ['📞 جاري الرنين…', '📞 Ringing…'],
    '⏳ En attente — Le centre est en communication…': ['⏳ في الانتظار — المركز في مكالمة أخرى…', '⏳ On Hold — Center is on another call…'],
    'Répondre': ['ردّ', 'Answer'],
    'Raccrocher': ['إنهاء', 'Hang Up'],
    'Micro': ['ميكروفون', 'Mic'],
    'Muet': ['صامت', 'Muted'],
    'Haut-parleur': ['مكبّر الصوت', 'Speaker'],
    'HP Actif': ['المكبّر مفعل', 'Speaker On'],
    'Record': ['تسجيل', 'Record'],
    'Stop Rec': ['إيقاف التسجيل', 'Stop Rec'],
    '🔊 Activer le son': ['🔊 تفعيل الصوت', '🔊 Enable Sound'],
    '🔊 Haut-parleur activé': ['🔊 تم تفعيل مكبّر الصوت', '🔊 Speakerphone enabled'],
    '🔈 Mode écouteur normal': ['🔈 وضع السماعة العادية', '🔈 Earpiece mode'],
    'Rappeler': ['إعادة الاتصال', 'Call Back'],
    "Sonnerie d'appel vocal": ['نغمة المكالمات الصوتية', 'Voice Call Ringtone'],
    '▶ Tester la sonnerie': ['▶ تجربة النغمة', '▶ Test Ringtone'],
    '▶ Tester': ['▶ تجربة', '▶ Test'],
    '■ Stop': ['■ إيقاف', '■ Stop'],
    '● ENREGISTREMENT': ['● جاري التسجيل', '● RECORDING'],

    // Admin Sidebar & Headings
    'Général & Contacts': ['عام والتواصل', 'General & Contacts'],
    'Tableau de bord': ['لوحة التحكم', 'Dashboard'],
    'Connectés & Vues': ['المتصلون والزيارات', 'Live Users & Views'],
    'Chat en direct': ['الدردشة المباشرة', 'Live Chat'],
    'Journal des Appels': ['سجل المكالمات', 'Call Log'],
    'Messages clients': ['رسائل الحرفاء', 'Client Messages'],
    'Inscriptions': ['التسجيلات', 'Enrollments'],
    'Utilisateurs & Blocage': ['المستخدمون والحظر', 'Users & Blocking'],
    'Pédagogie': ['التدريس والتلاميذ', 'Academics'],
    'Élèves': ['التلاميذ', 'Students'],
    'Professeurs': ['الأساتذة', 'Teachers'],
    'Séances & Absences': ['الحصص والغيابات', 'Sessions & Attendance'],
    'Espace Professeur': ['فضاء الأستاذ', 'Teacher Space'],
    'Finance & Boutique': ['المالية والمتجر', 'Finance & Store'],
    'Financement': ['المالية والمحاسبة', 'Finance'],
    'Promo & Parrainage': ['التخفيضات والإحالة', 'Promos & Referrals'],
    'Sheets Auto': ['الجداول التلقائية', 'Auto Sheets'],
    'Paramètres': ['الإعدادات', 'Settings'],
    '👑 Propriétaire (Chamss)': ['👑 المالك (شمس)', '👑 Owner (Chamss)'],
    'Direction & Admins': ['الإدارة والمديرون', 'Owner & Admins'],

    // Admin Students & CIN
    'Élèves (Inscription Admin uniquement)': ['التلاميذ (التسجيل عبر الإدارة فقط)', 'Students (Admin Enrollment Only)'],
    'Générer factures du mois': ['توليد فواتير الشهر', 'Generate Monthly Invoices'],
    'Inscrire un élève & Générer son compte automatiquement': ['تسجيل تلميذ وإنشاء حسابه تلقائياً', 'Enroll Student & Auto-Generate Account'],
    "Nom et prénom de l'élève *": ['الاسم واللقب للتلميذ *', 'Student Full Name *'],
    'Cycle & Niveau / Branche *': ['المرحلة والمستوى / الشعبة *', 'Level / Track *'],
    'Groupe de classe *': ['مجموعة القسم *', 'Class Group *'],
    'Téléphone réel *': ['رقم الهاتف الحقيقي *', 'Real Phone Number *'],
    'Téléphone réel * (vérification SMS requise)': ['رقم الهاتف الحقيقي * (تأكيد SMS مطلوب)', 'Real Phone * (SMS verification required)'],
    'Numéro CIN (8 chiffres réels) *': ['رقم بطاقة التعريف (8 أرقام) *', 'National ID Number (8 digits) *'],
    'Mensualité (DT)': ['المعلوم الشهري (د.ت)', 'Monthly Fee (TND)'],
    '🎁 Code Parrainage (optionnel)': ['🎁 كود الإحالة (اختياري)', '🎁 Referral Code (optional)'],
    '🏷️ Code Promo (optionnel)': ['🏷️ كود التخفيض (اختياري)', '🏷️ Promo Code (optional)'],
    "🪪 Vérification stricte de la Carte d'Identité (CIN Recto + Verso obligatoire)": ['🪪 التحقق الصارم من بطاقة التعريف (الوجه والظهر إجباري)', '🪪 Strict ID Card Verification (Front & Back Required)'],
    '1. CIN Recto (Face / Wejh) *': ['1. بطاقة التعريف — الوجه (Recto) *', '1. ID Card Front (Recto) *'],
    '2. CIN Verso (Dos / 9fee) *': ['2. بطاقة التعريف — الظهر (Verso) *', '2. ID Card Back (Verso) *'],
    'Photographier / choisir CIN Recto (Face)': ['تصوير / اختيار وجه بطاقة التعريف', 'Take Photo / Choose ID Front'],
    'Photographier / choisir CIN Verso (Dos)': ['تصوير / اختيار ظهر بطاقة التعريف', 'Take Photo / Choose ID Back'],
    "✅ Vérifier CIN & Ajouter l'Élève": ['✅ التحقق من البطاقة وإضافة التلميذ', '✅ Verify ID & Add Student'],
    'Compte actif': ['حساب مفعل', 'Active Account'],
    'Dossier': ['الملف', 'Profile'],
    'Suppr': ['حذف', 'Delete'],
    '🪪 CIN': ['🪪 البطاقة', '🪪 ID Card'],
    '🪪 Voir CIN': ['🪪 عرض البطاقة', '🪪 View ID'],
    '🪪 Voir CIN (Recto + Verso)': ['🪪 عرض بطاقة التعريف (وجه وظهر)', '🪪 View ID Card (Front & Back)'],
    '✅ Approuver CIN': ['✅ قبول البطاقة', '✅ Approve ID'],
    '❌ Rejeter (redemander)': ['❌ رفض (إعادة الطلب)', '❌ Reject (Re-request)'],
    '📋 Copier les identifiants': ['📋 نسخ بيانات الدخول', '📋 Copy Credentials'],
    '✅ Élève inscrit & CIN vérifiée': ['✅ تم تسجيل التلميذ والتحقق من البطاقة', '✅ Student Enrolled & ID Verified'],

    // Admin Settings & SMS Toggle
    '📱 Vérification du numéro par SMS (Code OTP)': ['📱 تأكيد رقم الهاتف عبر SMS (كود OTP)', '📱 SMS Phone Number Verification (OTP)'],
    '✅ SMS : Activée': ['✅ SMS : مفعل', '✅ SMS: Active'],
    '⏸️ SMS : Désactivée': ['⏸️ SMS : متوقف', '⏸️ SMS: Disabled'],
    '⏸️ Désactiver Vérif. SMS': ['⏸️ إيقاف تأكيد SMS', '⏸️ Disable SMS Verify'],
    '✅ Activer Vérif. SMS': ['✅ تفعيل تأكيد SMS', '✅ Enable SMS Verify'],
    '✅ Vérif. Email : Active': ['✅ تأكيد البريد : مفعل', '✅ Email Verify: Active'],
    '⏸️ Vérif. Email : Off': ['⏸️ تأكيد البريد : متوقف', '⏸️ Email Verify: Off'],
    '+ Ajouter une salle': ['+ إضافة قاعة', '+ Add Classroom'],
    'Couleurs des Matières': ['ألوان المواد', 'Subject Colors'],
    'Couleurs des Niveaux': ['ألوان المستويات', 'Level Colors'],
    'Informations publiques': ['المعلومات العامة للمركز', 'Public Center Info'],
    'Sauvegarde & Synchronisation (Local ↔ En ligne)': ['النسخ الاحتياطي والمزامنة (محلي ↔ أونلاين)', 'Backup & Sync (Local ↔ Online)'],

    // Sessions / Teachers / Finance / Security
    'Planning & Direct': ['البرنامج والمباشر', 'Schedule & Live'],
    'Absences Élèves': ['غيابات التلاميذ', 'Student Absences'],
    'Absences & Retards Profs': ['غيابات وتأخير الأساتذة', 'Teacher Absences & Delays'],
    'Demandes Profs': ['طلبات الأساتذة', 'Teacher Requests'],
    'Ajouter un professeur': ['إضافة أستاذ', 'Add Teacher'],
    'Nom complet *': ['الاسم الكامل *', 'Full Name *'],
    'Matière': ['المادة', 'Subject'],
    'Tarif/h (DT) *': ['الأجر/ساعة (د.ت) *', 'Hourly Rate (TND) *'],
    'Présent': ['حاضر', 'Present'],
    'Absent': ['غائب', 'Absent'],
    'Retard': ['متأخر', 'Late'],
    'Dépenses': ['المصاريف', 'Expenses'],
    'Paiements reçus': ['المدفوعات المستلمة', 'Received Payments'],
    'Factures': ['الفواتير', 'Invoices'],
    'Encaisser': ['قبض', 'Mark Paid'],
    'Imprimer': ['طباعة', 'Print'],
    'Ajouter': ['إضافة', 'Add'],
    'Modifier': ['تعديل', 'Edit'],
    'Enregistrer': ['حفظ', 'Save'],
    'Fermer': ['إغلاق', 'Close'],
    'Annuler': ['إلغاء', 'Cancel'],
    'Confirmer': ['تأكيد', 'Confirm'],
    'Vérifier': ['تحقق', 'Verify'],
    'Bloquer': ['حظر', 'Block'],
    'Débloquer': ['رفع الحظر', 'Unblock'],
    'Protégé': ['محمي', 'Protected'],
    'Tout voir →': ['عرض الكل ←', 'View All →'],
    'Télécharger': ['تحميل', 'Download'],
    '📥 Télécharger CSV': ['📥 تحميل CSV', '📥 Download CSV'],

    // Table headers & Days
    'N° / Élève': ['الرقم / التلميذ', '# / Student'],
    'Niveau & Groupe': ['المستوى والمجموعة', 'Level & Group'],
    'Tél & CIN': ['الهاتف والبطاقة', 'Phone & ID'],
    'Mensualité': ['الشهرية', 'Monthly Fee'],
    'Abs. / Ret.': ['غياب / تأخير', 'Abs. / Late'],
    'Impayés': ['الديون', 'Unpaid'],
    'Actions': ['إجراءات', 'Actions'],
    'Nom': ['الاسم', 'Name'],
    'Tél': ['الهاتف', 'Phone'],
    'Tarif/h': ['السعر/س', 'Rate/h'],
    'Date': ['التاريخ', 'Date'],
    'Désignation': ['البيان', 'Description'],
    'Échéance (Deadline)': ['تاريخ الاستحقاق', 'Deadline'],
    'Montant': ['المبلغ', 'Amount'],
    'Statut': ['الحالة', 'Status'],
    'Articles': ['الكتب / المواد', 'Items'],
    'Total': ['المجموع', 'Total'],
    'Élève': ['التلميذ', 'Student'],
    'Niveau': ['المستوى', 'Level'],
    'Professeur': ['الأستاذ', 'Teacher'],
    'Salle': ['القاعة', 'Room'],
    'Jour': ['اليوم', 'Day'],
    'Horaire': ['التوقيت', 'Time'],
    'Lundi': ['الإثنين', 'Monday'],
    'Mardi': ['الثلاثاء', 'Tuesday'],
    'Mercredi': ['الأربعاء', 'Wednesday'],
    'Jeudi': ['الخميس', 'Thursday'],
    'Vendredi': ['الجمعة', 'Friday'],
    'Samedi': ['السبت', 'Saturday'],
    'Dimanche': ['الأحد', 'Sunday'],

    // Suspend & Lock & KYC Gates
    '🚫 COMPTE SUSPENDU': ['🚫 الحساب معلّق', '🚫 ACCOUNT SUSPENDED'],
    'Paiement en retard (+3 jours)': ['تأخر في الدفع (+3 أيام)', 'Payment Overdue (+3 Days)'],
    'Montant à régler': ['المبلغ المستحق للدفع', 'Amount Due'],
    '💳 Payer par Carte Bancaire': ['💳 الدفع بالبطاقة البنكية', '💳 Pay by Bank Card'],
    '💵 Régler en Espèces au centre': ['💵 الدفع نقداً في المركز', '💵 Pay Cash at Center'],
    'VÉRIFICATION OBLIGATOIRE · CIN RECTO + VERSO': ['تحقق إجباري · بطاقة التعريف وجه وظهر', 'MANDATORY VERIFICATION · ID FRONT & BACK'],
    '✅ Valider mon identité (Recto + Verso)': ['✅ تأكيد هويتي (الوجه والظهر)', '✅ Verify My Identity (Front & Back)'],
    'Code PIN': ['الرمز السري PIN', 'PIN Code'],
    'Verrouiller maintenant': ['قفل التطبيق الآن', 'Lock Now'],
    'Empreinte / Face ID': ['البصمة / Face ID', 'Fingerprint / Face ID'],
    'Nouveau code promo': ['كود تخفيض جديد', 'New Promo Code'],
    'Règles de Parrainage': ['قواعد برنامج الإحالة', 'Referral Rules'],

    // Protected Courses & Anti-Capture Reader
    'Cours & Vidéos': ['الدروس والفيديوهات', 'Courses & Videos'],
    '📚 Cours & Vidéos': ['📚 الدروس والفيديوهات', '📚 Courses & Videos'],
    'Photo de profil': ['صورة الحساب', 'Profile Photo'],
    'Changer la photo': ['تغيير الصورة', 'Change Photo'],
    'Ajouter une photo': ['إضافة صورة', 'Add Photo'],
    'Supprimer': ['حذف', 'Remove'],
    'Tarifs par niveau (DT/h)': ['التسعيرة حسب المستوى (د.ت/س)', 'Rates per Level (DT/h)'],
    'Récapitulatif Salaire par Niveau': ['ملخص الراتب حسب المستوى', 'Salary Breakdown by Level'],
    'Reconnexion audio…': ['جارٍ إعادة ربط الصوت…', 'Reconnecting audio…'],
    'Connexion perdue': ['انقطع الاتصال', 'Connection lost'],
    'Mode Hors Ligne — Données locales disponibles': ['وضع عدم الاتصال — البيانات المحلية متوفرة', 'Offline Mode — Local data available'],
    'Synchronisation en cours…': ['جارٍ المزامنة…', 'Syncing…'],
    'Synchroniser': ['مزامنة', 'Sync Now'],
    'Connexion rétablie — Tout est synchronisé !': ['عاد الاتصال — تمت مزامنة كل شيء!', 'Back online — Everything synced!'],
    'En attente de connexion': ['بانتظار الاتصال', 'Waiting for connection'],
    'Cours & Ressources': ['الدروس والموارد', 'Courses & Resources'],
    'Aperçu des Cours, Exercices & Vidéos Interactives': ['معاينة الدروس والتمارين والفيديوهات التفاعلية', 'Preview of Courses, Exercises & Interactive Videos'],
    'Espace Pédagogique Protégé · Anti-Capture': ['فضاء تعليمي محمي · ضد لقطات الشاشة', 'Protected Learning Hub · Anti-Capture'],
    '🛡️ Ouvrir (Protégé)': ['🛡️ فتح الدرس (محمي)', '🛡️ Open (Protected)'],
    '👁️ Aperçu · 🔒 Compte requis': ['👁️ معاينة · 🔒 يتطلب حساب', '👁️ Preview · 🔒 Account Required'],
    '+ Publier un cours': ['+ نشر درس جديد', '+ Publish Course'],
    '+ Ajouter un cours / vidéo': ['+ إضافة درس / فيديو', '+ Add Course / Video'],
    '📚 Tous mes cours': ['📚 كل دروسي', '📚 All My Courses'],
    '🔐 Connexion Élève': ['🔐 دخول التلميذ', '🔐 Student Login'],
    '🛡️ LECTURE PROTÉGÉE · ANTI-CAPTURE': ['🛡️ قراءة محمية · ضد التصوير', '🛡️ PROTECTED VIEW · ANTI-CAPTURE'],
    'Protection Anti-Capture Active': ['الحماية ضد لقطات الشاشة مفعلة', 'Anti-Capture Protection Active'],
    '▶ Reprendre la lecture protégée': ['▶ متابعة القراءة المحمية', '▶ Resume Protected View'],
    '✍️ Exercices & Correction': ['✍️ التمارين والإصلاح', '✍️ Exercises & Solutions'],
    'Tout révéler': ['إظهار الكل', 'Reveal All'],
    'Page préc.': ['الصفحة السابقة', 'Prev Page'],
    'Page suiv.': ['الصفحة التالية', 'Next Page'],
    '📖 Cours': ['📖 درس', '📖 Lesson'],
    '✍️ Exercice': ['✍️ تمرين', '✍️ Exercise'],
    '✅ Correction': ['✅ إصلاح', '✅ Solution'],
    '🎬 Vidéo Interactive': ['🎬 فيديو تفاعلي', '🎬 Interactive Video'],
    '⚡ Fiche Résumé': ['⚡ ملخص', '⚡ Summary Sheet'],
    '🔒 Sécurité du mot de passe': ['🔒 أمان كلمة المرور', '🔒 Password Security'],

    // Owner / Admin / Prof Direct Call Routing
    'Appeler le Propriétaire': ['الاتصال بالمالك', 'Call Owner'],
    '👑 Appeler le Propriétaire': ['👑 الاتصال بالمالك', '👑 Call Owner'],
    "Appeler l'Administration": ['الاتصال بالإدارة', 'Call Administration'],
    '📞 Ligne Directe — Direction & Administration': ['📞 خط مباشر — المالك والإدارة', '📞 Direct Line — Owner & Administration'],
    'Appels directs autorisés pour les professeurs uniquement': ['مكالمات مباشرة متاحة للأساتذة فقط', 'Direct calls allowed for teachers only'],
    '🛡️ ANTI-CAPTURE & ANTI-PHOTO ACTIF': ['🛡️ حماية ضد التصوير ولقطات الشاشة مفعّلة', '🛡️ ANTI-CAPTURE & ANTI-PHOTO ACTIVE'],
    '🔦 Bande Anti-Photo Active': ['🔦 شريط القراءة ضد التصوير مفعّل', '🔦 Anti-Photo Reading Band Active'],
    '🔦 Glisser pour lire :': ['🔦 اسحب للقراءة :', '🔦 Slide to read:'],
    '👁️ Aperçu Page': ['👁️ معاينة الصفحة', '👁️ Preview Page'],
    '+ Ajouter un cours / document': ['+ إضافة درس / ملف', '+ Add Course / Document'],
  };

  // Ordered dynamic patterns: [RegExp, arBuilder, enBuilder]
  const PATTERNS = [
    [/^Mes enfants inscrits \((\d+)\)$/, m => `أبنائي المسجّلون (${m[1]})`, m => `My Enrolled Children (${m[1]})`],
    [/^Mon panier \((\d+)\)$/, m => `سلّتي (${m[1]})`, m => `My Cart (${m[1]})`],
    [/^Panier \((\d+)\)$/, m => `السلة (${m[1]})`, m => `Cart (${m[1]})`],
    [/^En communication · (\d+:\d+)$/, m => `في مكالمة · ${m[1]}`, m => `In Call · ${m[1]}`],
    [/^Salles d'enseignement \((\d+)\)$/, m => `قاعات التدريس (${m[1]})`, m => `Classrooms (${m[1]})`],
    [/^Inscription N° (E\d+)$/, m => `تسجيل رقم ${m[1]}`, m => `Enrollment #${m[1]}`],
    [/^(\d+) abs$/, m => `${m[1]} غياب`, m => `${m[1]} abs`],
    [/^(\d+) ret$/, m => `${m[1]} تأخير`, m => `${m[1]} late`],
    [/^Cadeaux \((\d+) pts\)$/, m => `الهدايا (${m[1]} نقطة)`, m => `Rewards (${m[1]} pts)`],
    [/^Assiduité \((\d+) séances\)$/, m => `المواظبة (${m[1]} حصص)`, m => `Attendance (${m[1]} sessions)`],
    [/^Factures liées \((\d+)\)$/, m => `الفواتير المرتبطة (${m[1]})`, m => `Linked Invoices (${m[1]})`],
    [/^Dossier élève : (.+)$/, m => `ملف التلميذ : ${m[1]}`, m => `Student File: ${m[1]}`],
    [/^Carte d'Identité — (.+)$/, m => `بطاقة التعريف — ${m[1]}`, m => `National ID Card — ${m[1]}`],
    [/^✅ CIN Recto \/ Face vérifiée \((\d+)%\)$/, m => `✅ تم التحقق من وجه البطاقة (${m[1]}%)`, m => `✅ ID Front Verified (${m[1]}%)`],
    [/^✅ CIN Verso \/ Dos vérifiée \((\d+)%\)$/, m => `✅ تم التحقق من ظهر البطاقة (${m[1]}%)`, m => `✅ ID Back Verified (${m[1]}%)`],
    [/^✅ CIN Recto vérifiée$/, () => '✅ وجه البطاقة موثّق', () => '✅ ID Front Verified'],
    [/^✅ CIN Verso vérifiée$/, () => '✅ ظهر البطاقة موثّق', () => '✅ ID Back Verified'],
    [/^Format carte OK · Netteté OK · Texte détecté$/, () => 'الشكل سليم · الوضوح ممتاز · النص مقروء', () => 'Card format OK · Sharpness OK · Text detected'],
    [/^Active : (.+)$/, m => `المفعلة : ${m[1]}`, m => `Active: ${m[1]}`],
    [/^Demandes Profs ?(\d*)$/, m => `طلبات الأساتذة ${m[1]}`.trim(), m => `Teacher Requests ${m[1]}`.trim()],
    [/^⏳ En attente : (.+)$/, m => `⏳ في الانتظار : ${m[1]}`, m => `⏳ Waiting: ${m[1]}`],
    [/^📞 Appel vocal — (.+)$/, m => `📞 مكالمة صوتية — ${m[1]}`, m => `📞 Voice Call — ${m[1]}`],
  ];

  function translateText(raw, lang) {
    if (!raw || lang === 'fr') return raw;
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    const core = raw.trim();
    if (!core) return raw;
    const idx = lang === 'ar' ? 0 : 1;
    if (DICT[core]) return lead + DICT[core][idx] + trail;
    for (let i = 0; i < PATTERNS.length; i++) {
      const m = core.match(PATTERNS[i][0]);
      if (m) return lead + (lang === 'ar' ? PATTERNS[i][1](m) : PATTERNS[i][2](m)) + trail;
    }
    return raw;
  }

  function skipElement(el) {
    if (!el || !el.tagName) return true;
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'PRE' || tag === 'TEXTAREA' || tag === 'NOSCRIPT') return true;
    if (el.closest && el.closest('[data-no-i18n], .bubble, .chat-msg-text, .lang-switch')) return true;
    return false;
  }

  let _applying = false;
  let _mo = null;
  function walkAndTranslate(root) {
    if (!root || _applying) return;
    _applying = true;
    try {
      // Attributes (placeholder, title, aria-label)
      if (root.nodeType === 1 && !skipElement(root)) {
        const attrs = ['placeholder', 'title', 'aria-label'];
        const els = [root, ...root.querySelectorAll('[placeholder],[title],[aria-label]')];
        for (const el of els) {
          if (skipElement(el)) continue;
          let saved = ORIG_ATTR.get(el);
          if (!saved) { saved = {}; ORIG_ATTR.set(el, saved); }
          for (const a of attrs) {
            if (!el.hasAttribute(a)) continue;
            const cur = el.getAttribute(a) || '';
            if (!(a in saved)) saved[a] = cur;
            const next = translateText(saved[a], curLang);
            if (cur !== next) el.setAttribute(a, next);
          }
        }
      }
      // Text nodes
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const p = node.parentElement;
        if (!p || skipElement(p)) continue;
        let orig = ORIG_TEXT.get(node);
        if (orig === undefined) {
          orig = node.nodeValue;
          ORIG_TEXT.set(node, orig);
        }
        const next = translateText(orig, curLang);
        if (node.nodeValue !== next) node.nodeValue = next;
      }
    } finally {
      if (_mo) { try { _mo.takeRecords(); } catch {} }
      _applying = false;
    }
  }

  let _raf = 0;
  function scheduleApply() {
    if (_raf) return;
    _raf = requestAnimationFrame(() => {
      _raf = 0;
      walkAndTranslate(document.body);
    });
  }

  function applyDocLangAttrs() {
    document.documentElement.lang = curLang;
    document.documentElement.dir = curLang === 'ar' ? 'rtl' : 'ltr';
    document.body && document.body.classList.toggle('lang-ar', curLang === 'ar');
    document.body && document.body.classList.toggle('lang-en', curLang === 'en');
  }

  window.getAppLang = function getAppLang() { return curLang; };
  window.tr = function tr(frText) { return translateText(frText, curLang); };
  window.langSwitcherHtml = function langSwitcherHtml(compact = true) {
    const items = [
      ['fr', 'FR'],
      ['ar', 'عربي'],
      ['en', 'EN'],
    ];
    return `<div class="lang-switch ${compact ? 'compact' : ''}" data-no-i18n="1" title="Français / العربية / English">
      ${items.map(([code, lbl]) => `<button type="button" data-lang="${code}" class="${curLang === code ? 'on' : ''}" onclick="setAppLang('${code}')">${lbl}</button>`).join('')}
    </div>`;
  };
  window.setAppLang = function setAppLang(lang) {
    if (!VALID.includes(lang)) return;
    curLang = lang;
    localStorage.setItem(LANG_KEY, lang);
    applyDocLangAttrs();
    document.querySelectorAll('.lang-switch button').forEach(b => {
      b.classList.toggle('on', b.dataset.lang === curLang);
    });
    walkAndTranslate(document.body);
  };

  function bootI18n() {
    applyDocLangAttrs();
    walkAndTranslate(document.body);
    _mo = new MutationObserver(muts => {
      if (_applying) return;
      let need = false;
      for (const m of muts) {
        if (m.type === 'characterData' && m.target) {
          ORIG_TEXT.set(m.target, m.target.nodeValue);
          need = true;
        } else if (m.type === 'childList' && m.addedNodes.length) {
          need = true;
        }
      }
      if (need && curLang !== 'fr') scheduleApply();
    });
    _mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootI18n);
  } else {
    bootI18n();
  }
})();
