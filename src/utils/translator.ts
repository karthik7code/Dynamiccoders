import { TRANSLATIONS } from './i18n';

/**
 * Digital India Bhashini (भाषिणी) Language & Translation Engine for JanAI
 * National Language Translation Mission (NLTM) - MeitY, Government of India
 * 
 * Replaces external third-party translation scripts with indigenous,
 * privacy-respecting, high-performance translation across 22 Scheduled
 * Indian Languages + Regional & Tribal Dialects.
 */

export interface BhashiniLanguageConfig {
  code: string;
  bhashiniCode: string;
  name: string;
  nativeName: string;
  script: string;
}

export const BHASHINI_LANGUAGE_MAP: Record<string, string> = {
  en: 'en',
  hi: 'hi', // Hindi
  bn: 'bn', // Bengali
  mr: 'mr', // Marathi
  te: 'te', // Telugu
  ta: 'ta', // Tamil
  gu: 'gu', // Gujarati
  ur: 'ur', // Urdu
  kn: 'kn', // Kannada
  or: 'or', // Odia
  ml: 'ml', // Malayalam
  pa: 'pa', // Punjabi
  as: 'as', // Assamese
  mai: 'mai', // Maithili
  sat: 'sat', // Santali
  ks: 'ks', // Kashmiri
  ne: 'ne', // Nepali
  gom: 'gom', // Konkani
  doi: 'doi', // Dogri
  mni: 'mni', // Manipuri (Meitei)
  brx: 'brx', // Bodo
  sa: 'sa', // Sanskrit
  sd: 'sd', // Sindhi
  bho: 'bho', // Bhojpuri
  lus: 'lus', // Mizo

  // Regional/State/Tribal Dialects mapped to closest primary standard
  awa: 'hi', // Awadhi
  hne: 'hi', // Chhattisgarhi
  bgc: 'hi', // Haryanvi
  raj: 'hi', // Rajasthani
  mwr: 'hi', // Marwari
  bns: 'hi', // Bundeli
  bfy: 'hi', // Bagheli
  spv: 'or', // Sambalpuri
  mag: 'bho', // Magahi
  anp: 'hi', // Angika
  kfy: 'hi', // Kumaoni
  gbm: 'hi', // Garhwali
  tcy: 'kn', // Tulu
  kfa: 'kn', // Kodava
  bgj: 'kn', // Beary
  saz: 'ta', // Sourashtra
  gon: 'hi', // Gondi
  kru: 'hi', // Kurukh
  unr: 'hi', // Mundari
  bhb: 'gu', // Bhili
  hlb: 'hi', // Halbi
  sck: 'hi', // Sadri / Nagpuri
  hoc: 'hi', // Ho
  trx: 'bn', // Kokborok
  kha: 'en', // Khasi
  grt: 'en', // Garo
  njz: 'en', // Tenyidie
  lbj: 'hi', // Ladakhi / Bhoti
  mup: 'hi', // Malwi
  lep: 'ne', // Lepcha
};

// Aliased for backwards compatibility
export const GT_LANGUAGE_MAP = BHASHINI_LANGUAGE_MAP;

// High-frequency UI dictionary for instantaneous client-side translation across major Indian languages
export const BHASHINI_UI_DICTIONARY: Record<string, Record<string, string>> = {
  // Input Placeholders
  'Search 30+ government schemes...': {
    hi: '30+ सरकारी योजनाओं में खोजें...',
    kn: '30+ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳಲ್ಲಿ ಹುಡುಕಿ...',
    te: '30+ ప్రభుత్వ పథకాలను శోధించండి...',
    ta: '30+ அரசு திட்டங்களைத் தேடுங்கள்...',
    mr: '३०+ सरकारी योजनांमध्ये शोधा...',
    bn: '৩০+ সরকারি প্রকল্পে অনুসন্ধান করুন...',
    gu: '૩૦+ સરકારી યોજનાઓમાં શોધો...',
    ml: '30+ സർക്കാർ പദ്ധതികളിൽ തിരയുക...',
    pa: '30+ ਸਰਕਾਰੀ ਸਕੀਮਾਂ ਵਿੱਚ ਖੋਜੋ...',
    or: '୩୦+ ସରକାରୀ ଯୋଜନାରେ ସନ୍ଧାନ କରନ୍ତୁ...',
    ur: '30+ سرکاری اسکیموں میں تلاش کریں...',
    as: '৩০+ চৰকাৰী আঁচনিত সন্ধান কৰক...',
  },
  'Search schemes...': {
    hi: 'योजनाएं खोजें...',
    kn: 'ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ...',
    te: 'పథకాలను శోధించండి...',
    ta: 'திட்டங்களைத் தேடுங்கள்...',
    mr: 'योजना शोधा...',
    bn: 'প্রকল্প খুঁজুন...',
    gu: 'યોજનાઓ શોધો...',
    ml: 'പദ്ധതികൾ തിരയുക...',
    pa: 'ਸਕੀਮਾਂ ਖੋਜੋ...',
    or: 'ଯୋଜନା ଖୋଜନ୍ତୁ...',
    ur: 'اسکیمیں تلاش کریں...',
  },
  'Search language...': {
    hi: 'भाषा खोजें...',
    kn: 'ಭಾಷೆಯನ್ನು ಹುಡುಕಿ...',
    te: 'భాషను శోధించండి...',
    ta: 'மொழியைத் தேடுங்கள்...',
    mr: 'भाषा शोधा...',
    bn: 'ভাষা খুঁজুন...',
    gu: 'ભાષા શોધો...',
    ml: 'ഭാഷ തിരയുക...',
    pa: 'ਭਾਸ਼ਾ ਖੋਜੋ...',
    or: 'ଭାଷା ଖୋଜନ୍ତୁ...',
    ur: 'زبان تلاش کریں...',
  },
  'Search Indian language...': {
    hi: 'भारतीय भाषा खोजें...',
    kn: 'ಭಾರತೀಯ ಭಾಷೆಯನ್ನು ಹುಡುಕಿ...',
    te: 'భారతీయ భాషను శోధించండి...',
    ta: 'இந்திய மொழியைத் தேடுங்கள்...',
    mr: 'भारतीय भाषा शोधा...',
    bn: 'ভারতীয় ভাষা খুঁজুন...',
    gu: 'ભારતીય ભાષા શોધો...',
    ml: 'ഭാരതീയ ഭാഷ തിരയുക...',
    pa: 'ਭਾਰਤੀ ਭਾਸ਼ਾ ਖੋਜੋ...',
    or: 'ଭାରତୀୟ ଭାଷା ଖୋଜନ୍ତୁ...',
  },
  'Search documents by name, ID number, authority, or tag...': {
    hi: 'दस्तावेज़ का नाम, आईडी नंबर या विभाग से खोजें...',
    kn: 'ಹೆಸರು, ಐಡಿ ಸಂಖ್ಯೆ ಅಥವಾ ಇಲಾಖೆಯ ಮೂಲಕ ದಾಖಲೆಗಳನ್ನು ಹುಡುಕಿ...',
    te: 'పేరు, ID నంబర్ లేదా విభాగం ద్వారా పత్రాలను శోధించండి...',
    ta: 'பெயர், எண் அல்லது துறை மூலம் ஆவணங்களைத் தேடுங்கள்...',
    mr: 'नाव, ओळख क्रमांक किंवा विभागाद्वारे कागदपत्रे शोधा...',
    bn: 'নাম, আইডি নম্বর বা বিভাগ দ্বারা নথি অনুসন্ধান করুন...',
    gu: 'નામ, આઈડી નંબર અથવા વિભાગ દ્વારા દસ્તાવેજો શોધો...',
  },
  'Search by name, landmark, pincode...': {
    hi: 'नाम, लैंडमार्क या पिनकोड द्वारा खोजें...',
    kn: 'ಹೆಸರು, ಹೆಗ್ಗುರುತು ಅಥವಾ ಪಿನ್‌ಕೋಡ್ ಮೂಲಕ ಹುಡುಕಿ...',
    te: 'పేరు, ల్యాండ్‌మార్క్ లేదా పిన్‌కోడ్ ద్వారా శోధించండి...',
    ta: 'பெயர், அடையாளம் அல்லது பின்கோடு மூலம் தேடுங்கள்...',
    mr: 'नाव, लँडमार्क किंवा पिनकोडने शोधा...',
    bn: 'নাম, ল্যান্ডমার্ক বা পিনকোড দিয়ে অনুসন্ধান করুন...',
    gu: 'નામ, લેન્ડમાર્ક અથવા પિનકોડ દ્વારા શોધો...',
  },
  'Search scheme name...': {
    hi: 'योजना का नाम खोजें...',
    kn: 'ಯೋಜನೆಯ ಹೆಸರನ್ನು ಹುಡುಕಿ...',
    te: 'పథకం పేరును శోధించండి...',
    ta: 'திட்டத்தின் பெயரைத் தேடுங்கள்...',
    mr: 'योजनेचे नाव शोधा...',
    bn: 'প্রকল্পের নাম অনুসন্ধান করুন...',
    gu: 'યોજનાનું નામ શોધો...',
  },
  'Enter age': {
    hi: 'आयु दर्ज करें',
    kn: 'ವಯಸ್ಸನ್ನು ನಮೂದಿಸಿ',
    te: 'వయస్సు నమోదు చేయండి',
    ta: 'வயதை உள்ளிடவும்',
    mr: 'वय प्रविष्ट करा',
    bn: 'বয়স লিখুন',
    gu: 'ઉંમર દાખલ કરો',
  },
  // Key Buttons & Actions
  'Apply Now': {
    hi: 'अभी आवेदन करें',
    kn: 'ಈಗಲೇ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ',
    te: 'ఇప్పుడే దరఖాస్తు చేసుకోండి',
    ta: 'இப்போதே விண்ணப்பிக்கவும்',
    mr: 'आत्ताच अर्ज करा',
    bn: 'এখনই আবেদন করুন',
    gu: 'અત્યારે જ અરજી કરો',
    ml: 'ഇപ്പോൾ അപേക്ഷിക്കുക',
    pa: 'ਹੁਣੇ ਅਰਜ਼ੀ ਦਿਓ',
    or: 'ବର୍ତ୍ତମାନ ଆବେଦନ କରନ୍ତୁ',
  },
  'View Details': {
    hi: 'विवरण देखें',
    kn: 'ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಿ',
    te: 'వివరాలు చూడండి',
    ta: 'விவரங்களைக் காண்க',
    mr: 'तपशील पहा',
    bn: 'বিস্তারিত দেখুন',
    gu: 'વિગતો જુઓ',
    ml: 'വിശദാംശങ്ങൾ കാണുക',
    pa: 'ਵੇਰਵੇ ਵੇਖੋ',
  },
  'Check Eligibility': {
    hi: 'पात्रता जांचें',
    kn: 'ಅರ್ಹತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ',
    te: 'అర్హతను తనిಖీ చేయండి',
    ta: 'தகுதியைச் சரிபார்க்கவும்',
    mr: 'पात्रता तपासा',
    bn: 'যোগ্যতা যাচাই করুন',
    gu: 'પાત્રતા ચકાસો',
    ml: 'അർഹത പരിശോധിക്കുക',
    pa: 'ਯੋਗਤਾ ਦੀ ਜਾਂਚ ਕਰੋ',
  },
  'Check Eligibility Now': {
    hi: 'अभी पात्रता जांचें',
    kn: 'ಈಗಲೇ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ',
    te: 'ఇప్పుడే అర్ಹతను తనిఖీ చేయండి',
    ta: 'இப்போதே தகுதியைச் சரிபார்க்கவும்',
    mr: 'आत्ताच पात्रता तपासा',
    bn: 'এখনই যোগ্যতা পরীক্ষা করুন',
    gu: 'અત્યારે જ પાત્રતા ચકાસો',
  },
  'Save Scheme': {
    hi: 'योजना सहेजें',
    kn: 'ಯೋಜನೆ ಉಳಿಸಿ',
    te: 'పథకాన్ని భద్రపరచండి',
    ta: 'திட்டத்தைச் சேமிக்கவும்',
    mr: 'योजना जतन करा',
    bn: 'প্রকল্প সংরক্ষণ করুন',
    gu: 'યોજના સાચવો',
  },
  'Download Form': {
    hi: 'फॉर्म डाउनलोड करें',
    kn: 'ಅರ್ಜಿ ನಮೂನೆ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
    te: 'ఫారమ్‌ను డౌన్‌లోడ్ చేయండి',
    ta: 'படிவத்தைப் பதிவிறக்கவும்',
    mr: 'अर्ज डाउनलोड करा',
    bn: 'ফর্ম ডাউনলোড করুন',
    gu: 'ફોર્મ ડાઉનલોડ કરો',
  },
  'Run Instant AI Profile Scan': {
    hi: 'त्वरित एआई प्रोफाइल स्कैन करें',
    kn: 'ತತ್‌ಕ್ಷಣ ಎಐ ಪ್ರೊಫೈಲ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
    te: 'తక్షణ AI ప్రొఫైల్ స్కాన్ చేయండి',
    ta: 'உடனடி AI சுயவிவர ஸ்கேன் இயக்கவும்',
    mr: 'झटपट एआय प्रोफाइल स्कॅन करा',
    bn: 'অবিলম্বে AI প্রোফাইল স্ক্যান করুন',
    gu: 'ત્વરિત AI પ્રોફાઇલ સ્કેન કરો',
  },
  'Sign Out': {
    hi: 'लॉग आउट',
    kn: 'ಸೈನ್ ಔಟ್',
    te: 'సైన్ అవుట్',
    ta: 'வெளியேறு',
    mr: 'लॉग आउट',
    bn: 'লগ আউট',
    gu: 'સાઇન આઉટ',
  },
  'Admin Portal': {
    hi: 'व्यवस्थापक पोर्टल',
    kn: 'ಆಡಳಿತ ಪೋರ್ಟಲ್',
    te: 'అడ్మిన్ పోర్టల్',
    ta: 'நிர்வாக போர்டல்',
    mr: 'प्रशासक पोर्टल',
    bn: 'অ্যাডমিন পোর্টাল',
    gu: 'એડમિન પોર્ટલ',
  },
  'Citizen Portal': {
    hi: 'नागरिक पोर्टल',
    kn: 'ನಾಗರಿಕ ಪೋರ್ಟಲ್',
    te: 'పౌర పోర్టల్',
    ta: 'குடிமக்கள் போர்டல்',
    mr: 'नागरिक पोर्टल',
    bn: 'নাগরিক পোর্টাল',
    gu: 'નાગરિક પોર્ટલ',
  },
  'Dashboard': {
    hi: 'डैशबोर्ड',
    kn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    te: 'డాష్‌బోర్డ్',
    ta: 'டாஷ்போர்டு',
    mr: 'डॅशबोर्ड',
    bn: 'ড্যাশবোর্ড',
    gu: 'ડેશબોર્ડ',
  },
  'Catalog': {
    hi: 'योजना सूची',
    kn: 'ಯೋಜನಾ ಪಟ್ಟಿ',
    te: 'పథకాల జాబితా',
    ta: 'திட்டப் பட்டியல்',
    mr: 'योजना सूची',
    bn: 'প্রকল্প তালিকা',
    gu: 'યોજના યાદી',
  },
  'Gmail': {
    hi: 'जीमेल',
    kn: 'ಜಿಮೇಲ್',
    te: 'జిమెయిల్',
    ta: 'ஜிமெயில்',
    mr: 'जीमेल',
    bn: 'জিমেইল',
    gu: 'જીમેલ',
  },
  'Gmail Inbox & Alerts': {
    hi: 'जीमेल इनबॉक्स और अलर्ट',
    kn: 'ಜಿಮೇಲ್ ಇನ್‌ಬಾಕ್ಸ್ ಮತ್ತು ಅಲರ್ಟ್‌ಗಳು',
    te: 'జిమెయిల్ ఇన్‌బాక్స్ & అలర్ట్‌లు',
    ta: 'ஜிமெயில் இன்பாக்ஸ் & விழிப்பூட்டல்கள்',
    mr: 'जीमेल इनबॉक्स आणि अलर्ट',
    bn: 'জিমেইল ইনবক্স ও অ্যালার্ট',
    gu: 'જીમેલ ઇનબોક્સ અને એલર્ટ્સ',
  },
  'Citizen Portal Sign-In': {
    hi: 'नागरिक पोर्टल साइन-इन',
    kn: 'ನಾಗರಿಕ ಪೋರ್ಟಲ್ ಸೈನ್-ಇನ್',
    te: 'పౌర పోర్టల్ సైన్-ఇన్',
    ta: 'குடிமக்கள் போர்டல் உள்நுழைவு',
    mr: 'नागरिक पोर्टल साइन-इन',
    bn: 'নাগরিক পোর্টাল সাইন-ইন',
    gu: 'નાગરિક પોર્ટल સાઇન-ઇન',
  },
  'Sign in with Google': {
    hi: 'Google से साइन इन करें',
    kn: 'Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ',
    te: 'Google తో సైన్ ఇన్ చేయండి',
    ta: 'Google மூலம் உள்நுழையவும்',
    mr: 'Google सह साइन इन करा',
    bn: 'Google দিয়ে সাইন ইন করুন',
    gu: 'Google થી સાઇન ઇન કરો',
  },
  'Sign in with Google (Connect Gmail)': {
    hi: 'Google से साइन इन करें (जीमेल जोड़ें)',
    kn: 'Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ (ಜಿಮೇಲ್ ಸಂಪರ್ಕಿಸಿ)',
    te: 'Google తో సైన్ ఇన్ చేయండి (జిమెయిల్ కనెక్ట్ చేయండి)',
    ta: 'Google மூலம் உள்நுழையவும் (ஜிமெயில் இணைக்கவும்)',
    mr: 'Google सह साइन इन करा (जीमेल जोडा)',
    bn: 'Google দিয়ে সাইন ইন করুন (জিমেইল সংযুক্ত করুন)',
    gu: 'Google થી સાઇન ઇન કરો (જીમેલ જોડો)',
  },
};

// Seed BHASHINI_UI_DICTIONARY from TRANSLATIONS so all static i18n keys also work in DOM text-node translation
(function seedDictionaryFromI18n() {
  const enDict = TRANSLATIONS['en'] || {};
  Object.entries(enDict).forEach(([key, enText]) => {
    if (!enText) return;
    if (!BHASHINI_UI_DICTIONARY[enText]) {
      BHASHINI_UI_DICTIONARY[enText] = {};
    }
    Object.keys(TRANSLATIONS).forEach((langCode) => {
      if (langCode === 'en') return;
      const translated = TRANSLATIONS[langCode]?.[key];
      if (translated && !BHASHINI_UI_DICTIONARY[enText][langCode]) {
        BHASHINI_UI_DICTIONARY[enText][langCode] = translated;
      }
    });
  });
})();

// Track each DOM Text node's original English text in a WeakMap so parent elements with multiple text nodes never conflict
const originalNodeTextMap = new WeakMap<Node, string>();
let activeTargetLang = 'en';
let isBatchFetching = false;
let observerInitialized = false;
let mutationDebounceTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Translates input placeholders in the DOM to ensure complete coverage
 */
export function translateDomPlaceholders(targetLang: string): void {
  if (typeof document === 'undefined') return;

  const bhashiniCode = BHASHINI_LANGUAGE_MAP[targetLang] || targetLang;
  const isEnglish = targetLang === 'en' || bhashiniCode === 'en';

  const inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'input[placeholder], textarea[placeholder]'
  );

  inputs.forEach((el) => {
    if (!el.getAttribute('data-bhashini-orig-placeholder')) {
      el.setAttribute('data-bhashini-orig-placeholder', el.placeholder);
    }

    const orig = el.getAttribute('data-bhashini-orig-placeholder') || el.placeholder;
    if (isEnglish) {
      el.placeholder = orig;
      return;
    }

    const directHit =
      BHASHINI_UI_DICTIONARY[orig]?.[targetLang] ||
      BHASHINI_UI_DICTIONARY[orig]?.[bhashiniCode];
    if (directHit) {
      el.placeholder = directHit;
      return;
    }

    // Generic search fallback
    if (orig.toLowerCase().includes('search')) {
      const searchTerms: Record<string, string> = {
        hi: 'खोजें...',
        kn: 'ಹುಡುಕಿ...',
        te: 'శోధించండి...',
        ta: 'தேடுங்கள்...',
        mr: 'शोधा...',
        bn: 'অনুসন্ধান করুন...',
        gu: 'શોધો...',
        ml: 'തിരയുക...',
        pa: 'ਖੋਜੋ...',
        or: 'ଖୋଜନ୍ତୁ...',
        ur: 'تلاش کریں...',
      };
      if (searchTerms[bhashiniCode]) {
        el.placeholder = searchTerms[bhashiniCode];
      }
    }
  });
}

/**
 * Translates visible DOM text nodes matching the Bhashini vocabulary and returns uncached strings
 */
export function translateDomTextNodes(targetLang: string): string[] {
  if (typeof document === 'undefined' || !document.body) return [];

  const bhashiniCode = BHASHINI_LANGUAGE_MAP[targetLang] || targetLang;
  const isEnglish = targetLang === 'en' || bhashiniCode === 'en';
  const missingTexts = new Set<string>();

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.textContent || !node.textContent.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;

        const tag = parent.tagName.toLowerCase();
        if (['script', 'style', 'code', 'pre', 'noscript', 'svg', 'path'].includes(tag)) {
          return NodeFilter.FILTER_REJECT;
        }
        if (
          parent.classList.contains('material-symbols-outlined') ||
          parent.classList.contains('notranslate') ||
          parent.closest('.notranslate')
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const textNodes: Node[] = [];
  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  textNodes.forEach((node) => {
    const currentText = (node.textContent || '').trim();
    if (!currentText) return;

    if (!originalNodeTextMap.has(node)) {
      originalNodeTextMap.set(node, currentText);
    }

    const orig = originalNodeTextMap.get(node) || currentText;

    if (isEnglish) {
      if (node.textContent !== orig) {
        node.textContent = orig;
      }
      return;
    }

    const translated =
      BHASHINI_UI_DICTIONARY[orig]?.[targetLang] ||
      BHASHINI_UI_DICTIONARY[orig]?.[bhashiniCode];

    if (translated) {
      if (node.textContent !== translated) {
        node.textContent = translated;
      }
    } else if (
      orig.length >= 2 &&
      orig.length <= 160 &&
      /[A-Za-z]{2,}/.test(orig) &&
      !/^(https?:\/\/|XXXX|[0-9\s.,₹%+-]+$)/.test(orig)
    ) {
      missingTexts.add(orig);
    }
  });

  return Array.from(missingTexts);
}

/**
 * Clean up any legacy third-party translation cookies (like googtrans)
 */
export function purgeLegacyTranslationCookies(): void {
  try {
    const past = 'expires=Thu, 01 Jan 1970 00:00:00 UTC;';
    document.cookie = `googtrans=; ${past} path=/;`;
    document.cookie = `googtrans=; ${past} path=/; SameSite=Lax;`;
    if (typeof window !== 'undefined' && window.location.hostname) {
      document.cookie = `googtrans=; ${past} path=/; domain=${window.location.hostname};`;
      if (window.location.hostname.includes('.')) {
        document.cookie = `googtrans=; ${past} path=/; domain=.${window.location.hostname};`;
      }
    }
  } catch {
    // ignore
  }
}

/**
 * Initialize a debounced MutationObserver so newly mounted tabs/modals automatically translate
 */
function ensureMutationObserver(): void {
  if (observerInitialized || typeof window === 'undefined' || typeof MutationObserver === 'undefined') {
    return;
  }
  if (!document.body) return;

  observerInitialized = true;
  const observer = new MutationObserver(() => {
    if (activeTargetLang === 'en') return;
    if (mutationDebounceTimer) clearTimeout(mutationDebounceTimer);
    mutationDebounceTimer = setTimeout(() => {
      translateDomPlaceholders(activeTargetLang);
      const missing = translateDomTextNodes(activeTargetLang);
      if (missing.length > 0) {
        fetchMissingTranslations(activeTargetLang, missing);
      }
    }, 180);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

/**
 * Applies Bhashini translation across the portal
 * 
 * @param targetLang Language code (e.g., 'hi', 'kn', 'ta', 'en')
 * @param triggerReload Optional boolean (retained for backward compatibility)
 */
export function applyPageTranslation(targetLang: string, _triggerReload = false): void {
  activeTargetLang = targetLang || 'en';
  const bhashiniCode = BHASHINI_LANGUAGE_MAP[activeTargetLang] || activeTargetLang;

  try {
    localStorage.setItem('janai_selected_lang', activeTargetLang);
    localStorage.setItem('bhashini_selected_lang', bhashiniCode);
    localStorage.setItem('janai_gt_code', bhashiniCode);
  } catch (e) {
    console.warn('localStorage error in applyPageTranslation', e);
  }

  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = activeTargetLang;
  }

  purgeLegacyTranslationCookies();
  ensureMutationObserver();

  translateDomPlaceholders(activeTargetLang);
  const missing = translateDomTextNodes(activeTargetLang);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('bhashini_language_changed', {
        detail: { lang: activeTargetLang, bhashiniCode }
      })
    );
    window.dispatchEvent(
      new CustomEvent('janai_language_changed', {
        detail: { lang: activeTargetLang, gtCode: bhashiniCode }
      })
    );

    if (activeTargetLang !== 'en' && missing.length > 0) {
      fetchMissingTranslations(activeTargetLang, missing);
    }
  }
}

/**
 * Background helper to fetch dynamic strings from Bhashini batch API and apply them to the live DOM
 */
async function fetchMissingTranslations(targetLang: string, candidateTexts?: string[]): Promise<void> {
  if (isBatchFetching || targetLang === 'en') return;

  const bhashiniCode = BHASHINI_LANGUAGE_MAP[targetLang] || targetLang;
  const sourceList = candidateTexts && candidateTexts.length > 0
    ? candidateTexts
    : ['Apply Now', 'View Details', 'Check Eligibility', 'Save Scheme'];

  const missing = sourceList
    .filter(
      (txt) =>
        !BHASHINI_UI_DICTIONARY[txt]?.[targetLang] &&
        !BHASHINI_UI_DICTIONARY[txt]?.[bhashiniCode]
    )
    .slice(0, 40);

  if (missing.length === 0) return;

  isBatchFetching = true;
  try {
    const res = await fetch('/api/bhashini/translate-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: missing, targetLang }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.translations && typeof data.translations === 'object') {
        Object.entries(data.translations).forEach(([orig, trans]) => {
          if (typeof trans === 'string' && trans.trim()) {
            if (!BHASHINI_UI_DICTIONARY[orig]) {
              BHASHINI_UI_DICTIONARY[orig] = {};
            }
            BHASHINI_UI_DICTIONARY[orig][targetLang] = trans;
            BHASHINI_UI_DICTIONARY[orig][bhashiniCode] = trans;
          }
        });
        if (activeTargetLang === targetLang) {
          translateDomPlaceholders(targetLang);
          translateDomTextNodes(targetLang);
        }
      }
    }
  } catch {
    // Non-blocking fallback
  } finally {
    isBatchFetching = false;
  }
}

/**
 * Re-triggers translation when user navigates to a new tab or dynamically mounts new content
 */
export function retriggerPageTranslation(currentLang: string): void {
  if (!currentLang) return;
  activeTargetLang = currentLang;
  translateDomPlaceholders(currentLang);
  const missing = translateDomTextNodes(currentLang);
  if (currentLang !== 'en' && missing.length > 0) {
    fetchMissingTranslations(currentLang, missing);
  }
}

// Auto-clean legacy cookies on module load
if (typeof window !== 'undefined') {
  purgeLegacyTranslationCookies();
}
