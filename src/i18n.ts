import type { Language } from './types';

export const LANGUAGE_META: Record<Language, { label: string; native: string; dir: 'rtl' | 'ltr'; speechLocale: string }> = {
  ary: { label: 'Darija', native: 'الدارجة المغربية', dir: 'rtl', speechLocale: 'ar-MA' },
  ar: { label: 'Arabic', native: 'العربية', dir: 'rtl', speechLocale: 'ar-SA' },
  fr: { label: 'French', native: 'Français', dir: 'ltr', speechLocale: 'fr-FR' },
  en: { label: 'English', native: 'English', dir: 'ltr', speechLocale: 'en-US' },
};

export interface Translations {
  appName: string;
  tagline: string;
  navHome: string;
  navChat: string;
  navVoice: string;
  navImages: string;
  navDocs: string;
  navWriting: string;
  navMemory: string;
  navGame: string;
  navSettings: string;
  navMore: string;
  newChat: string;
  recentChats: string;
  noRecentChats: string;
  statusOnline: string;
  statusOffline: string;
  statusNoKey: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  homePromptPlaceholder: string;
  send: string;
  stop: string;
  copy: string;
  copied: string;
  regenerate: string;
  speak: string;
  stopSpeaking: string;
  rename: string;
  delete: string;
  save: string;
  cancel: string;
  clear: string;
  shortcutVoice: string;
  shortcutVoiceDesc: string;
  shortcutImages: string;
  shortcutImagesDesc: string;
  shortcutDocs: string;
  shortcutDocsDesc: string;
  shortcutWriting: string;
  shortcutWritingDesc: string;
  shortcutGame: string;
  shortcutGameDesc: string;
  offlineNoticeTitle: string;
  offlineNoticeBody: string;
  chatEmptyTitle: string;
  chatEmptyBody: string;
  chatPlaceholder: string;
  thinkingFast: string;
  thinkingBalanced: string;
  thinkingDeep: string;
  memoryActive: string;
  memoryPaused: string;
  voiceTitle: string;
  voiceSubtitle: string;
  voiceStart: string;
  voiceStop: string;
  voiceListening: string;
  voiceThinking: string;
  voiceHandsFree: string;
  voiceOfflineNote: string;
  voiceOnlineNote: string;
  imageTitle: string;
  imageSubtitle: string;
  imageTabAnalyze: string;
  imageTabGenerate: string;
  imageUploadHint: string;
  imagePromptAnalyze: string;
  imagePromptGenerate: string;
  imageAnalyzeBtn: string;
  imageGenerateBtn: string;
  imageDownload: string;
  imagePaidNote: string;
  docsTitle: string;
  docsSubtitle: string;
  docsUploadHint: string;
  docsActionSummary: string;
  docsActionExtract: string;
  docsActionLetter: string;
  docsActionQA: string;
  docsRunBtn: string;
  docsQuestionPlaceholder: string;
  writingTitle: string;
  writingSubtitle: string;
  writingGenerate: string;
  writingPlaceholder: string;
  memoryTitle: string;
  memorySubtitle: string;
  memoryAddPlaceholder: string;
  memoryAddBtn: string;
  memoryEmpty: string;
  settingsTitle: string;
  settingsSubtitle: string;
  settingsLanguage: string;
  settingsTheme: string;
  settingsDark: string;
  settingsLight: string;
  settingsOfflineMode: string;
  settingsVoice: string;
  settingsStorage: string;
  settingsPrivacy: string;
  settingsAndroidBlueprint: string;
  settingsAbout: string;
  clearHistory: string;
  clearAllData: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ary: {
    appName: 'HAMYD AI',
    tagline: 'مساعدك الذكي بالدارجة المغربية، العربية، الفرنسية والإنجليزية',
    navHome: 'الرئيسية',
    navChat: 'المحادثة',
    navVoice: 'الصوت',
    navImages: 'الصور',
    navDocs: 'الوثائق',
    navWriting: 'الكتابة',
    navMemory: 'الذاكرة',
    navGame: 'الداما',
    navSettings: 'الإعدادات',
    navMore: 'المزيد',
    newChat: 'محادثة جديدة',
    recentChats: 'المحادثات الأخيرة',
    noRecentChats: 'مازال ما بديتي حتى محادثة. اكتب سؤالك الفوق باش تبدا.',
    statusOnline: 'متصل بالإنترنت',
    statusOffline: 'وضع بلا أنترنت',
    statusNoKey: 'مفتاح الخدمة غير مضبوط',
    welcomeTitle: 'مرحبا بك فـ HAMYD AI',
    welcomeSubtitle: 'سولني بأي لغة بغيتي — بالدارجة، العربية، الفرنسية ولا الإنجليزية — ونعاونك دغيا وبدقة.',
    homePromptPlaceholder: 'اكتب سؤالك ولا فكرتك هنا...',
    send: 'صيفط',
    stop: 'وقف',
    copy: 'نسخ',
    copied: 'تنسخ',
    regenerate: 'عاود الجواب',
    speak: 'قرا بصوت',
    stopSpeaking: 'سكت الصوت',
    rename: 'بدل السمية',
    delete: 'مسح',
    save: 'حفظ',
    cancel: 'إلغاء',
    clear: 'مسح الكل',
    shortcutVoice: 'المساعد الصوتي',
    shortcutVoiceDesc: 'هضر ديريكت وسمع الجواب',
    shortcutImages: 'استوديو الصور',
    shortcutImagesDesc: 'حلل صور ولا صاوب صور جديدة',
    shortcutDocs: 'مساعد الوثائق',
    shortcutDocsDesc: 'PDF و Word و Excel و PowerPoint',
    shortcutWriting: 'استوديو الكتابة',
    shortcutWritingDesc: 'إيميلات، ترجمة، دروس، ماط وكود',
    shortcutGame: 'لعبة الداما الملكية',
    shortcutGameDesc: 'كتخدم بلا أنترنت ضد الذكاء',
    offlineNoticeTitle: 'أنت دابا بلا أنترنت (الوضع المحلي)',
    offlineNoticeBody: 'المحادثات السحابية مع Gemini كتحتاج أنترنت. باش تهضر مع نموذج ذكاء اصطناعي بلا أنترنت، خاص نموذج محلي بحال Gemma يكون متثبت على الجهاز (LiteRT-LM فـ Android). دابا تقدر تقرا المحادثات القديمة، تستعمل الذاكرة، وتلعب الداما الملكية.',
    chatEmptyTitle: 'باش نقدر نعاونك اليوم؟',
    chatEmptyBody: 'طرح أي سؤال بالدارجة المغربية، العربية، الفرنسية ولا الإنجليزية.',
    chatPlaceholder: 'اكتب رسالتك هنا...',
    thinkingFast: 'سريع',
    thinkingBalanced: 'متوازن',
    thinkingDeep: 'عميق',
    memoryActive: 'الذاكرة مفعلة',
    memoryPaused: 'الذاكرة واقفة',
    voiceTitle: 'المساعد الصوتي',
    voiceSubtitle: 'هضر بالميكروفون وسمع الجواب باللغة اللي بغيتي.',
    voiceStart: 'بدا الهضرة',
    voiceStop: 'وقف التسجيل',
    voiceListening: 'كنسمع ليك دابا...',
    voiceThinking: 'كنفكر فالجواب...',
    voiceHandsFree: 'وضع حر (بلا ما تبرك كل مرة)',
    voiceOfflineNote: 'قراءة الصوت (TTS) ديال المتصفح كتخدم بلا أنترنت إيلا كان الصوت متثبت فالجهاز.',
    voiceOnlineNote: 'الذكاء الاصطناعي وتفريغ الصوت الدقيق كيحتاجو أنترنت.',
    imageTitle: 'استوديو الصور',
    imageSubtitle: 'حلل الصور ديالك ولا صاوب تصاور جداد بالوصف.',
    imageTabAnalyze: 'تحليل صورة',
    imageTabGenerate: 'إنشاء صورة',
    imageUploadHint: 'اختار صورة من جهازك (JPG, PNG, WebP)',
    imagePromptAnalyze: 'شنو بغيتي تعرف على هاد الصورة؟',
    imagePromptGenerate: 'وصف الصورة اللي بغيتي نصاوب...',
    imageAnalyzeBtn: 'حلل الصورة',
    imageGenerateBtn: 'صاوب الصورة',
    imageDownload: 'تحميل الصورة',
    imagePaidNote: 'إنشاء الصور كيحتاج حساب API مدفوع فـ Settings > Secrets.',
    docsTitle: 'مساعد الوثائق',
    docsSubtitle: 'ارفع ملفات PDF، Word، Excel، PowerPoint ولا نصوص باش نلخصها ونستخرج المعلومات.',
    docsUploadHint: 'اضغط هنا باش تختار ملف (.pdf, .docx, .xlsx, .pptx, .txt, .csv)',
    docsActionSummary: 'ملخص شامل',
    docsActionExtract: 'استخراج البيانات',
    docsActionLetter: 'رسالة / تقرير رسمي',
    docsActionQA: 'سؤال حول الملف',
    docsRunBtn: 'حلل الملف',
    docsQuestionPlaceholder: 'اكتب سؤالك على محتوى الملف...',
    writingTitle: 'استوديو الكتابة والإنتاجية',
    writingSubtitle: 'إيميلات، ترجمة، تصحيح، تلخيص، أفكار، شرح الدروس، الرياضيات والكود.',
    writingGenerate: 'نفذ الطلب',
    writingPlaceholder: 'اكتب النص ولا الموضوع هنا...',
    memoryTitle: 'الذاكرة الشخصية',
    memorySubtitle: 'المعلومات اللي كتحفظ هنا كتبقى غير فجهازك وكتقدر تمسحها فأي وقت.',
    memoryAddPlaceholder: 'مثال: كنفضل الأجوبة المختصرة بالدارجة المغربية...',
    memoryAddBtn: 'زيد للذاكرة',
    memoryEmpty: 'الذاكرة خاوية دابا. زيد تفضيلاتك باش نولي نجاوبك على حسابك.',
    settingsTitle: 'الإعدادات والخصوصية',
    settingsSubtitle: 'تحكم فاللغة، المظهر، الصوت، التخزين والوضع المحلي.',
    settingsLanguage: 'اللغة الأساسية',
    settingsTheme: 'المظهر',
    settingsDark: 'داكن (أسود وذهبي)',
    settingsLight: 'فاتح (عاجي وذهبي)',
    settingsOfflineMode: 'الوضع المحلي ونماذج بلا أنترنت',
    settingsVoice: 'إعدادات الصوت',
    settingsStorage: 'إدارة التخزين والاستخدام',
    settingsPrivacy: 'الخصوصية والأمان',
    settingsAndroidBlueprint: 'ملفات Android (Kotlin & Compose)',
    settingsAbout: 'حول HAMYD AI',
    clearHistory: 'مسح جميع المحادثات',
    clearAllData: 'مسح كل البيانات المحلية',
  },
  ar: {
    appName: 'HAMYD AI',
    tagline: 'مساعدك الذكي بالدارجة المغربية والعربية والفرنسية والإنجليزية',
    navHome: 'الرئيسية',
    navChat: 'المحادثة',
    navVoice: 'الصوت',
    navImages: 'الصور',
    navDocs: 'الوثائق',
    navWriting: 'الكتابة',
    navMemory: 'الذاكرة',
    navGame: 'الداما',
    navSettings: 'الإعدادات',
    navMore: 'المزيد',
    newChat: 'محادثة جديدة',
    recentChats: 'المحادثات الأخيرة',
    noRecentChats: 'لا توجد محادثات بعد. اكتب سؤالك بالأعلى للبدء.',
    statusOnline: 'متصل بالإنترنت',
    statusOffline: 'وضع دون إنترنت',
    statusNoKey: 'مفتاح الخدمة غير مضبوط',
    welcomeTitle: 'مرحباً بك في HAMYD AI',
    welcomeSubtitle: 'اسألني بالدارجة المغربية أو العربية الفصحى أو الفرنسية أو الإنجليزية وسأساعدك بدقة وسرعة.',
    homePromptPlaceholder: 'اكتب سؤالك أو فكرتك هنا...',
    send: 'إرسال',
    stop: 'إيقاف',
    copy: 'نسخ',
    copied: 'تم النسخ',
    regenerate: 'إعادة التوليد',
    speak: 'استماع',
    stopSpeaking: 'إيقاف الصوت',
    rename: 'إعادة تسمية',
    delete: 'حذف',
    save: 'حفظ',
    cancel: 'إلغاء',
    clear: 'مسح الكل',
    shortcutVoice: 'المساعد الصوتي',
    shortcutVoiceDesc: 'تحدث مباشرة واستمع إلى الإجابة',
    shortcutImages: 'استوديو الصور',
    shortcutImagesDesc: 'حلّل الصور أو أنشئ صوراً جديدة',
    shortcutDocs: 'مساعد الوثائق',
    shortcutDocsDesc: 'PDF و Word و Excel و PowerPoint',
    shortcutWriting: 'استوديو الكتابة',
    shortcutWritingDesc: 'رسائل، ترجمة، دروس، رياضيات وبرمجة',
    shortcutGame: 'لعبة الداما الملكية',
    shortcutGameDesc: 'تعمل دون إنترنت ضد الحاسوب',
    offlineNoticeTitle: 'أنت حالياً دون اتصال بالإنترنت',
    offlineNoticeBody: 'المحادثات السحابية عبر Gemini تتطلب إنترنت. للتشغيل الكامل دون إنترنت، يجب تثبيت نموذج محلي مثل Gemma عبر LiteRT-LM على Android. حالياً يمكنك تصفح المحادثات السابقة وإدارة الذاكرة ولعب الداما الملكية.',
    chatEmptyTitle: 'كيف يمكنني مساعدتك اليوم؟',
    chatEmptyBody: 'ابدأ محادثة بالدارجة المغربية أو العربية أو الفرنسية أو الإنجليزية.',
    chatPlaceholder: 'اكتب رسالتك هنا...',
    thinkingFast: 'سريع',
    thinkingBalanced: 'متوازن',
    thinkingDeep: 'عميق',
    memoryActive: 'الذاكرة مفعلة',
    memoryPaused: 'الذاكرة متوقفة',
    voiceTitle: 'المساعد الصوتي',
    voiceSubtitle: 'تحدث عبر الميكروفون واستمع إلى الإجابات باللغة المفضلة.',
    voiceStart: 'بدء التحدث',
    voiceStop: 'إيقاف التسجيل',
    voiceListening: 'جارٍ الاستماع...',
    voiceThinking: 'جارٍ إعداد الإجابة...',
    voiceHandsFree: 'وضع المحادثة المستمرة',
    voiceOfflineNote: 'قراءة النص بالمتصفح (TTS) تعمل دون إنترنت عند توفر حزمة الصوت محلياً.',
    voiceOnlineNote: 'توليد الإجابات والتفريغ الصوتي الدقيق يتطلبان اتصالاً بالإنترنت.',
    imageTitle: 'استوديو الصور',
    imageSubtitle: 'حلّل صورك أو أنشئ صوراً جديدة باستخدام الوصف النصي.',
    imageTabAnalyze: 'تحليل صورة',
    imageTabGenerate: 'إنشاء صورة',
    imageUploadHint: 'اختر صورة من جهازك (JPG, PNG, WebP)',
    imagePromptAnalyze: 'ما الذي ترغب في معرفته عن هذه الصورة؟',
    imagePromptGenerate: 'صف الصورة التي تريد إنشاءها...',
    imageAnalyzeBtn: 'تحليل الصورة',
    imageGenerateBtn: 'إنشاء الصورة',
    imageDownload: 'حفظ الصورة',
    imagePaidNote: 'إنشاء الصور يتطلب مفتاح API مفعّلاً للفوترة في Settings > Secrets.',
    docsTitle: 'مساعد الوثائق',
    docsSubtitle: 'ارفع ملفات PDF و Word و Excel و PowerPoint لتلخيصها واستخراج بياناتها.',
    docsUploadHint: 'اضغط لاختيار ملف (.pdf, .docx, .xlsx, .pptx, .txt, .csv)',
    docsActionSummary: 'ملخص تنفيذي',
    docsActionExtract: 'استخراج بيانات منظمة',
    docsActionLetter: 'رسالة أو تقرير رسمي',
    docsActionQA: 'سؤال حول المستند',
    docsRunBtn: 'تحليل الملف',
    docsQuestionPlaceholder: 'اكتب سؤالك حول محتوى الملف...',
    writingTitle: 'استوديو الكتابة والإنتاجية',
    writingSubtitle: 'رسائل بريدية، ترجمة، تدقيق لغوي، تلخيص، أفكار، شرح دروس، رياضيات وبرمجة.',
    writingGenerate: 'تنفيذ',
    writingPlaceholder: 'اكتب النص أو الموضوع هنا...',
    memoryTitle: 'الذاكرة الشخصية',
    memorySubtitle: 'تُحفظ تفضيلاتك محلياً على جهازك ويمكنك تعديلها أو حذفها في أي وقت.',
    memoryAddPlaceholder: 'مثال: أفضّل الإجابات المنظمة بنقاط مختصرة...',
    memoryAddBtn: 'إضافة إلى الذاكرة',
    memoryEmpty: 'الذاكرة فارغة حالياً. أضف تفضيلاتك لتخصيص الإجابات.',
    settingsTitle: 'الإعدادات والخصوصية',
    settingsSubtitle: 'إدارة اللغة والمظهر والصوت والتخزين والوضع المحلي.',
    settingsLanguage: 'اللغة الأساسية',
    settingsTheme: 'المظهر',
    settingsDark: 'داكن (أسود وذهبي)',
    settingsLight: 'فاتح (عاجي وذهبي)',
    settingsOfflineMode: 'الوضع المحلي ونماذج دون إنترنت',
    settingsVoice: 'إعدادات الصوت',
    settingsStorage: 'التخزين والاستخدام',
    settingsPrivacy: 'الخصوصية والأمان',
    settingsAndroidBlueprint: 'مخطط Android (Kotlin و Compose)',
    settingsAbout: 'حول HAMYD AI',
    clearHistory: 'مسح سجل المحادثات',
    clearAllData: 'حذف جميع البيانات المحلية',
  },
  fr: {
    appName: 'HAMYD AI',
    tagline: 'Assistant intelligent multilingue en darija marocain, arabe, français et anglais',
    navHome: 'Accueil',
    navChat: 'Discussion',
    navVoice: 'Voix',
    navImages: 'Images',
    navDocs: 'Documents',
    navWriting: 'Rédaction',
    navMemory: 'Mémoire',
    navGame: 'Dama',
    navSettings: 'Réglages',
    navMore: 'Plus',
    newChat: 'Nouvelle discussion',
    recentChats: 'Discussions récentes',
    noRecentChats: 'Aucune discussion pour le moment. Posez votre première question ci-dessus.',
    statusOnline: 'En ligne',
    statusOffline: 'Mode hors ligne',
    statusNoKey: 'Clé API non configurée',
    welcomeTitle: 'Bienvenue sur HAMYD AI',
    welcomeSubtitle: 'Échangez en darija marocain, arabe, français ou anglais avec précision et rapidité.',
    homePromptPlaceholder: 'Posez une question ou décrivez une tâche...',
    send: 'Envoyer',
    stop: 'Arrêter',
    copy: 'Copier',
    copied: 'Copié',
    regenerate: 'Régénérer',
    speak: 'Écouter',
    stopSpeaking: 'Couper',
    rename: 'Renommer',
    delete: 'Supprimer',
    save: 'Enregistrer',
    cancel: 'Annuler',
    clear: 'Tout effacer',
    shortcutVoice: 'Assistant vocal',
    shortcutVoiceDesc: 'Parlez et écoutez les réponses',
    shortcutImages: 'Studio d’images',
    shortcutImagesDesc: 'Analyser ou générer des visuels',
    shortcutDocs: 'Assistant documents',
    shortcutDocsDesc: 'PDF, Word, Excel et PowerPoint',
    shortcutWriting: 'Studio de rédaction',
    shortcutWritingDesc: 'E-mails, traduction, cours, maths, code',
    shortcutGame: 'Royal Dama',
    shortcutGameDesc: 'Jeu de dames hors ligne contre l’IA',
    offlineNoticeTitle: 'Vous êtes actuellement hors ligne',
    offlineNoticeBody: 'Les discussions cloud via Gemini nécessitent Internet. Pour une IA texte hors ligne, un modèle local compatible (ex. Gemma via LiteRT-LM sur Android) doit être téléchargé au préalable. Vous pouvez consulter l’historique, votre mémoire et jouer à Royal Dama.',
    chatEmptyTitle: 'Comment puis-je vous aider ?',
    chatEmptyBody: 'Écrivez en darija marocain, arabe, français ou anglais.',
    chatPlaceholder: 'Écrivez votre message...',
    thinkingFast: 'Rapide',
    thinkingBalanced: 'Équilibré',
    thinkingDeep: 'Approfondi',
    memoryActive: 'Mémoire active',
    memoryPaused: 'Mémoire en pause',
    voiceTitle: 'Assistant vocal',
    voiceSubtitle: 'Utilisez le microphone et écoutez les réponses dans votre langue.',
    voiceStart: 'Parler',
    voiceStop: 'Arrêter',
    voiceListening: 'Écoute en cours...',
    voiceThinking: 'Préparation de la réponse...',
    voiceHandsFree: 'Mode mains libres continu',
    voiceOfflineNote: 'La synthèse vocale du navigateur (TTS) fonctionne hors ligne si la voix locale est installée.',
    voiceOnlineNote: 'L’IA conversationnelle et la transcription haute précision nécessitent Internet.',
    imageTitle: 'Studio d’images',
    imageSubtitle: 'Analysez vos photos ou générez de nouvelles images.',
    imageTabAnalyze: 'Analyser',
    imageTabGenerate: 'Générer',
    imageUploadHint: 'Choisir une image (JPG, PNG, WebP)',
    imagePromptAnalyze: 'Que voulez-vous savoir sur cette image ?',
    imagePromptGenerate: 'Décrivez l’image à générer...',
    imageAnalyzeBtn: 'Analyser l’image',
    imageGenerateBtn: 'Générer l’image',
    imageDownload: 'Télécharger',
    imagePaidNote: 'La génération d’images requiert une clé API facturée dans Settings > Secrets.',
    docsTitle: 'Assistant documents',
    docsSubtitle: 'Importez PDF, Word, Excel, PowerPoint ou texte pour résumer et extraire des données.',
    docsUploadHint: 'Cliquez pour sélectionner un fichier (.pdf, .docx, .xlsx, .pptx, .txt, .csv)',
    docsActionSummary: 'Résumé exécutif',
    docsActionExtract: 'Extraction structurée',
    docsActionLetter: 'Lettre ou rapport',
    docsActionQA: 'Question sur le fichier',
    docsRunBtn: 'Analyser le document',
    docsQuestionPlaceholder: 'Posez une question liée au document...',
    writingTitle: 'Studio de rédaction et productivité',
    writingSubtitle: 'E-mails, traduction, correction, résumé, idées, leçons, maths et code.',
    writingGenerate: 'Exécuter',
    writingPlaceholder: 'Saisissez votre texte ou sujet...',
    memoryTitle: 'Mémoire personnelle',
    memorySubtitle: 'Vos préférences sont stockées localement sur cet appareil et restent modifiables.',
    memoryAddPlaceholder: 'Ex. Je préfère des réponses structurées en français...',
    memoryAddBtn: 'Ajouter',
    memoryEmpty: 'Aucune mémoire enregistrée pour le moment.',
    settingsTitle: 'Réglages et confidentialité',
    settingsSubtitle: 'Gérez la langue, le thème, la voix, le stockage et le mode hors ligne.',
    settingsLanguage: 'Langue principale',
    settingsTheme: 'Apparence',
    settingsDark: 'Sombre (Noir et Or)',
    settingsLight: 'Clair (Albâtre et Or)',
    settingsOfflineMode: 'Mode hors ligne et modèles locaux',
    settingsVoice: 'Paramètres vocaux',
    settingsStorage: 'Stockage et utilisation',
    settingsPrivacy: 'Confidentialité et sécurité',
    settingsAndroidBlueprint: 'Architecture Android (Kotlin & Compose)',
    settingsAbout: 'À propos de HAMYD AI',
    clearHistory: 'Effacer l’historique',
    clearAllData: 'Supprimer toutes les données locales',
  },
  en: {
    appName: 'HAMYD AI',
    tagline: 'Multilingual AI assistant for Moroccan Darija, Arabic, French, and English',
    navHome: 'Home',
    navChat: 'Chat',
    navVoice: 'Voice',
    navImages: 'Images',
    navDocs: 'Docs',
    navWriting: 'Writing',
    navMemory: 'Memory',
    navGame: 'Dama',
    navSettings: 'Settings',
    navMore: 'More',
    newChat: 'New chat',
    recentChats: 'Recent conversations',
    noRecentChats: 'No conversations yet. Ask your first question above to begin.',
    statusOnline: 'Online',
    statusOffline: 'Offline mode',
    statusNoKey: 'API key missing',
    welcomeTitle: 'Welcome to HAMYD AI',
    welcomeSubtitle: 'Think, write, analyze, and speak naturally in Moroccan Darija, Arabic, French, or English.',
    homePromptPlaceholder: 'Ask anything or start a task...',
    send: 'Send',
    stop: 'Stop',
    copy: 'Copy',
    copied: 'Copied',
    regenerate: 'Regenerate',
    speak: 'Speak',
    stopSpeaking: 'Stop audio',
    rename: 'Rename',
    delete: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    clear: 'Clear all',
    shortcutVoice: 'Voice assistant',
    shortcutVoiceDesc: 'Hands-free speech input and answers',
    shortcutImages: 'Image studio',
    shortcutImagesDesc: 'Analyze photos or generate artwork',
    shortcutDocs: 'Document assistant',
    shortcutDocsDesc: 'PDF, Word, Excel, and PowerPoint',
    shortcutWriting: 'Writing studio',
    shortcutWritingDesc: 'Emails, translate, lessons, math, code',
    shortcutGame: 'Royal Dama',
    shortcutGameDesc: 'Offline Moroccan checkers vs AI',
    offlineNoticeTitle: 'You are currently offline',
    offlineNoticeBody: 'Cloud conversations with Gemini require an internet connection. Offline text inference requires installing a compatible local model (such as Gemma via LiteRT-LM on Android). You can still browse saved chats, manage memory, and play Royal Dama offline.',
    chatEmptyTitle: 'How can I help today?',
    chatEmptyBody: 'Start a conversation in Moroccan Darija, Arabic, French, or English.',
    chatPlaceholder: 'Message HAMYD AI...',
    thinkingFast: 'Fast',
    thinkingBalanced: 'Balanced',
    thinkingDeep: 'Deep',
    memoryActive: 'Memory on',
    memoryPaused: 'Memory off',
    voiceTitle: 'Voice assistant',
    voiceSubtitle: 'Speak naturally with your microphone and listen to spoken replies.',
    voiceStart: 'Start listening',
    voiceStop: 'Stop listening',
    voiceListening: 'Listening...',
    voiceThinking: 'Preparing response...',
    voiceHandsFree: 'Hands-free continuous loop',
    voiceOfflineNote: 'Browser speech synthesis (TTS) works offline when a local voice pack is installed.',
    voiceOnlineNote: 'AI reasoning and high-accuracy audio transcription require internet access.',
    imageTitle: 'Image studio',
    imageSubtitle: 'Analyze uploaded photos or create new images from text.',
    imageTabAnalyze: 'Analyze photo',
    imageTabGenerate: 'Generate image',
    imageUploadHint: 'Choose an image (JPG, PNG, WebP)',
    imagePromptAnalyze: 'What would you like to know about this image?',
    imagePromptGenerate: 'Describe the image you want to create...',
    imageAnalyzeBtn: 'Analyze image',
    imageGenerateBtn: 'Generate image',
    imageDownload: 'Save image',
    imagePaidNote: 'Image generation requires a billing-enabled API key in Settings > Secrets.',
    docsTitle: 'Document assistant',
    docsSubtitle: 'Upload PDF, Word, Excel, PowerPoint, or text files to summarize and extract insights.',
    docsUploadHint: 'Click to choose a file (.pdf, .docx, .xlsx, .pptx, .txt, .csv)',
    docsActionSummary: 'Summary',
    docsActionExtract: 'Extract data',
    docsActionLetter: 'Letter / report',
    docsActionQA: 'Ask question',
    docsRunBtn: 'Analyze document',
    docsQuestionPlaceholder: 'Ask a question grounded in this file...',
    writingTitle: 'Writing & productivity studio',
    writingSubtitle: 'Emails, translation, grammar, summaries, ideas, lessons, math, and code.',
    writingGenerate: 'Generate',
    writingPlaceholder: 'Paste text or describe your task...',
    memoryTitle: 'Personal memory',
    memorySubtitle: 'User-approved preferences stay stored locally on this device.',
    memoryAddPlaceholder: 'Example: I prefer concise answers in Moroccan Darija...',
    memoryAddBtn: 'Save memory',
    memoryEmpty: 'No saved preferences yet. Add facts you want HAMYD AI to remember.',
    settingsTitle: 'Settings & privacy',
    settingsSubtitle: 'Control language, theme, voice, offline compatibility, storage, and data.',
    settingsLanguage: 'Primary language',
    settingsTheme: 'Appearance',
    settingsDark: 'Dark (Obsidian & Gold)',
    settingsLight: 'Light (Alabaster & Gold)',
    settingsOfflineMode: 'Offline mode & local models',
    settingsVoice: 'Voice controls',
    settingsStorage: 'Storage & usage',
    settingsPrivacy: 'Privacy & security',
    settingsAndroidBlueprint: 'Android blueprint (Kotlin & Compose)',
    settingsAbout: 'About HAMYD AI',
    clearHistory: 'Clear chat history',
    clearAllData: 'Delete all local data',
  },
};
