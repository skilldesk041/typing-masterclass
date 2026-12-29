export type WordCategory = 'all' | 'conjunct' | 'half' | 'matra' | 'rakar' | 'exam' | 'daily';

export type StepKind = 'consonant' | 'matra' | 'halant' | 'mark' | 'vowel';

export interface WordStep {
  part: string;
  label: string;
  kind: StepKind;
}

export interface HindiWordEntry {
  word: string;
  category: Exclude<WordCategory, 'all'>;
  difficulty: 'आसान' | 'मध्यम' | 'कठिन' | 'परीक्षा स्तर';
  meaning: string;
  transliteration: string;
  exampleSentence: string;
  tip: string;
  steps: WordStep[];
}

export const HALANT = '\u094D';

export const MATRA_LABELS: Record<string, string> = {
  '\u093E': 'ा (आ की मात्रा)',
  '\u093F': 'ि (इ की मात्रा)',
  '\u0940': 'ी (ई की मात्रा)',
  '\u0941': 'ु (उ की मात्रा)',
  '\u0942': 'ू (ऊ की मात्रा)',
  '\u0943': 'ृ (ऋ की मात्रा)',
  '\u0947': 'े (ए की मात्रा)',
  '\u0948': 'ै (ऐ की मात्रा)',
  '\u094B': 'ो (ओ की मात्रा)',
  '\u094C': 'ौ (औ की मात्रा)',
};

export const MARK_LABELS: Record<string, string> = {
  '\u0902': 'अनुस्वार (ं)',
  '\u0901': 'चंद्रबिंदु (ँ)',
  '\u0903': 'विसर्ग (ः)',
  '\u093C': 'नुक्ता (़)',
};

const VOWELS = new Set(['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ऋ', 'ए', 'ऐ', 'ओ', 'औ']);

export function decomposeHindiWord(word: string): WordStep[] {
  return Array.from(word).map((ch) => {
    if (ch === ' ') return { part: '␣', label: 'स्पेस', kind: 'mark' };
    if (ch === HALANT) return { part: ch, label: 'हलंत (्)', kind: 'halant' };
    if (MATRA_LABELS[ch]) return { part: ch, label: MATRA_LABELS[ch], kind: 'matra' };
    if (MARK_LABELS[ch]) return { part: ch, label: MARK_LABELS[ch], kind: 'mark' };
    if (VOWELS.has(ch)) return { part: ch, label: 'स्वर', kind: 'vowel' };
    return { part: ch, label: 'व्यंजन', kind: 'consonant' };
  });
}

type RawWord = Omit<HindiWordEntry, 'steps'>;

const RAW_WORDS: RawWord[] = [
  // Conjuncts (संयुक्ताक्षर)
  {
    word: 'विज्ञान',
    category: 'conjunct',
    difficulty: 'मध्यम',
    meaning: 'Science',
    transliteration: 'vigyan',
    exampleSentence: 'विज्ञान हमारे जीवन को सरल बनाता है।',
    tip: "ज्ञ बनाने के लिए पहले 'ज', फिर हलंत (्), फिर 'ञ' टाइप करें।",
  },
  {
    word: 'परीक्षा',
    category: 'conjunct',
    difficulty: 'मध्यम',
    meaning: 'Examination',
    transliteration: 'pariksha',
    exampleSentence: 'आगामी परीक्षा की तैयारी नियमित अभ्यास से करें।',
    tip: "क्ष बनाने के लिए 'क + ् + ष' का संयोजन ध्यान से टाइप करें।",
  },
  {
    word: 'स्वतंत्रता',
    category: 'conjunct',
    difficulty: 'कठिन',
    meaning: 'Freedom / Independence',
    transliteration: 'swatantrata',
    exampleSentence: 'स्वतंत्रता दिवस प्रतिवर्ष 15 अगस्त को मनाया जाता है।',
    tip: "इसमें आधा 'स' (स् + व) और 'त्र' (त् + र) दोनों साथ आते हैं।",
  },
  {
    word: 'आज्ञाकारी',
    category: 'conjunct',
    difficulty: 'मध्यम',
    meaning: 'Obedient',
    transliteration: 'agyakari',
    exampleSentence: 'आज्ञाकारी विद्यार्थी हमेशा गुरुजनों का सम्मान करते हैं।',
    tip: 'आ + ज्ञ (ज् + ् + ञ) + ा + क + ा + र + ी — मात्रा क्रम सही रखें।',
  },
  {
    word: 'श्रेष्ठता',
    category: 'conjunct',
    difficulty: 'कठिन',
    meaning: 'Excellence',
    transliteration: 'shreshthta',
    exampleSentence: 'निरंतर अभ्यास से टाइपिंग में श्रेष्ठता आती है।',
    tip: 'श्र (श् + ् + र) और ष्ठ (ष् + ् + ठ) दो लगातार संयुक्ताक्षर हैं।',
  },
  {
    word: 'क्षमा',
    category: 'conjunct',
    difficulty: 'आसान',
    meaning: 'Forgiveness',
    transliteration: 'kshama',
    exampleSentence: 'गलती स्वीकार करके क्षमा माँगना महान गुण है।',
    tip: "शुरुआती अभ्यास के लिए बढ़िया शब्द: क + ् + ष + म + ा।",
  },
  {
    word: 'त्रिशूल',
    category: 'conjunct',
    difficulty: 'आसान',
    meaning: 'Trident',
    transliteration: 'trishul',
    exampleSentence: 'त्रिशूल शब्द में त्र और बड़ी ऊ की मात्रा का अभ्यास है।',
    tip: 'त्र (त् + ् + र) के तुरंत बाद छोटी इ (ि) टाइप करें।',
  },
  {
    word: 'विद्यालय',
    category: 'conjunct',
    difficulty: 'मध्यम',
    meaning: 'School',
    transliteration: 'vidyalaya',
    exampleSentence: 'सभी बच्चे समय पर विद्यालय पहुँचते हैं।',
    tip: "द्य (द् + ् + य) को 'द' + हलंत + 'य' से बनाएं।",
  },
  {
    word: 'श्रमिक',
    category: 'conjunct',
    difficulty: 'मध्यम',
    meaning: 'Worker / Laborer',
    transliteration: 'shramik',
    exampleSentence: 'श्रमिक देश के विकास की मज़बूत नींव हैं।',
    tip: "श्र के लिए पहले 'श', फिर हलंत (्), फिर 'र' टाइप करें।",
  },

  // Half letters / Halant (आधे अक्षर)
  {
    word: 'स्वास्थ्य',
    category: 'half',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Health',
    transliteration: 'swasthya',
    exampleSentence: 'अच्छा स्वास्थ्य ही सबसे बड़ा धन होता है।',
    tip: 'यहाँ 3 आधे अक्षर हैं: स्, स् और थ्। हलंत लगाना न भूलें।',
  },
  {
    word: 'महत्वपूर्ण',
    category: 'half',
    difficulty: 'कठिन',
    meaning: 'Important',
    transliteration: 'mahatvapurna',
    exampleSentence: 'सटीकता टाइपिंग परीक्षा का सबसे महत्वपूर्ण अंग है।',
    tip: 'त्व (त् + ् + व) और र्ण (र् + ् + ण) को अलग-अलग समझकर टाइप करें।',
  },
  {
    word: 'व्यक्तित्व',
    category: 'half',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Personality',
    transliteration: 'vyaktitva',
    exampleSentence: 'शिक्षा व्यक्ति के व्यक्तित्व का विकास करती है।',
    tip: 'व्य (व् + ् + य), क्ति (क् + ् + त + ि) और त्व (त् + ् + व) एक साथ हैं।',
  },
  {
    word: 'स्पष्टीकरण',
    category: 'half',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Clarification',
    transliteration: 'spashtikaran',
    exampleSentence: 'विभाग ने इस विषय पर लिखित स्पष्टीकरण माँगा है।',
    tip: "स् + प और ष् + ट के साथ बड़ी 'ी' मात्रा पर ध्यान दें।",
  },
  {
    word: 'व्यवस्था',
    category: 'half',
    difficulty: 'मध्यम',
    meaning: 'System / Arrangement',
    transliteration: 'vyavastha',
    exampleSentence: 'कार्यालय में सभी कार्य सुचारु व्यवस्था से चलते हैं।',
    tip: 'व् + ् + य और स् + ् + थ — हलंत के बाद अगला व्यंजन तुरंत दबाएं।',
  },
  {
    word: 'उत्पादन',
    category: 'half',
    difficulty: 'मध्यम',
    meaning: 'Production',
    transliteration: 'utpadan',
    exampleSentence: 'इस वर्ष कृषि उत्पादन में उल्लेखनीय वृद्धि हुई है।',
    tip: 'त्प (त् + ् + प) बनाने में त के बाद हलंत और प लगाएं।',
  },
  {
    word: 'उद्देश्य',
    category: 'half',
    difficulty: 'कठिन',
    meaning: 'Objective / Goal',
    transliteration: 'uddeshya',
    exampleSentence: 'हमारा मुख्य उद्देश्य तेज और शुद्ध टाइपिंग सीखना है।',
    tip: 'द्ध के बजाय यहाँ द् + ् + द + े + श् + ् + य का क्रम है।',
  },
  {
    word: 'संस्थान',
    category: 'half',
    difficulty: 'मध्यम',
    meaning: 'Institution',
    transliteration: 'sansthan',
    exampleSentence: 'यह संस्थान छात्रों को कंप्यूटर प्रशिक्षण देता है।',
    tip: 'स पर अनुस्वार (ं) और उसके बाद आधा स (स्) + था + न।',
  },

  // Matras (मात्रा अभ्यास)
  {
    word: 'संस्कृति',
    category: 'matra',
    difficulty: 'कठिन',
    meaning: 'Culture',
    transliteration: 'sanskriti',
    exampleSentence: 'भारतीय संस्कृति अपनी विविधता और एकता के लिए प्रसिद्ध है।',
    tip: 'अनुस्वार (ं), आधा स (स्) और ऋ की मात्रा (ृ) का सही क्रम रखें।',
  },
  {
    word: 'दृष्टिकोण',
    category: 'matra',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Perspective',
    transliteration: 'drishtikon',
    exampleSentence: 'सकारात्मक दृष्टिकोण हर कठिन काम को आसान बनाता है।',
    tip: 'दृ (द् + ृ) और ष्टि (ष् + ् + ट + ि) — छोटी इ व्यंजन के बाद लगाएं।',
  },
  {
    word: 'परिस्थितियाँ',
    category: 'matra',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Circumstances',
    transliteration: 'paristhitiyan',
    exampleSentence: 'कठिन परिस्थितियाँ हमें अधिक मज़बूत बनाती हैं।',
    tip: "तीन बार छोटी 'ि' मात्रा और अंत में चंद्रबिंदु (ँ) है।",
  },
  {
    word: 'विद्यार्थी',
    category: 'matra',
    difficulty: 'कठिन',
    meaning: 'Student',
    transliteration: 'vidyarthi',
    exampleSentence: 'मेहनती विद्यार्थी हर लक्ष्य को प्राप्त कर लेता है।',
    tip: 'द्या (द् + ् + य + ा) और र्थी (र् + ् + थ + ी) — रेफ पहले टाइप होता है।',
  },
  {
    word: 'आवश्यकता',
    category: 'matra',
    difficulty: 'मध्यम',
    meaning: 'Requirement',
    transliteration: 'avashyakta',
    exampleSentence: 'आवश्यकता ही आविष्कार की जननी होती है।',
    tip: 'श्य (श् + ् + य) को साफ-साफ हलंत के साथ टाइप करें।',
  },
  {
    word: 'पर्यावरण',
    category: 'matra',
    difficulty: 'कठिन',
    meaning: 'Environment',
    transliteration: 'paryavaran',
    exampleSentence: 'पर्यावरण की रक्षा करना हम सभी की जिम्मेदारी है।',
    tip: 'र्या में रेफ (र् + ् + य + ा) का क्रम ध्यान से टाइप करें।',
  },
  {
    word: 'मूल्यांकन',
    category: 'matra',
    difficulty: 'कठिन',
    meaning: 'Evaluation',
    transliteration: 'mulyankan',
    exampleSentence: 'साप्ताहिक मूल्यांकन से आपकी प्रगति का पता चलता है।',
    tip: 'म में बड़ी ऊ (ू), आधा ल (ल् + ् + य) और अनुस्वार (ं) है।',
  },
  {
    word: 'औपचारिक',
    category: 'matra',
    difficulty: 'मध्यम',
    meaning: 'Formal',
    transliteration: 'aupcharik',
    exampleSentence: 'सरकारी पत्र हमेशा औपचारिक भाषा में लिखे जाते हैं।',
    tip: "शुरुआत स्वर 'औ' से होती है, 'ओ + ा' से नहीं।",
  },

  // Ref & Rakar (रेफ व रकार)
  {
    word: 'कार्यक्रम',
    category: 'rakar',
    difficulty: 'कठिन',
    meaning: 'Program / Event',
    transliteration: 'karyakram',
    exampleSentence: 'आज शाम विद्यालय में सांस्कृतिक कार्यक्रम आयोजित होगा।',
    tip: "र्य में रेफ (र् + ् + य) और क्र में रकार (क् + ् + र) दोनों हैं।",
  },
  {
    word: 'प्रशासन',
    category: 'rakar',
    difficulty: 'मध्यम',
    meaning: 'Administration',
    transliteration: 'prashasan',
    exampleSentence: 'जिला प्रशासन ने सुरक्षा के पुख्ता इंतजाम किए हैं।',
    tip: 'प्र (प् + ् + र) की शुरुआत हलंत वाले प + र से होती है।',
  },
  {
    word: 'राष्ट्रीय',
    category: 'rakar',
    difficulty: 'कठिन',
    meaning: 'National',
    transliteration: 'rashtriya',
    exampleSentence: 'हमें अपनी राष्ट्रीय धरोहर का सम्मान करना चाहिए।',
    tip: 'ष्ट्र (ष् + ् + ट + ् + र) में दो हलंत लगातार आते हैं।',
  },
  {
    word: 'परिवर्तन',
    category: 'rakar',
    difficulty: 'मध्यम',
    meaning: 'Change / Transformation',
    transliteration: 'parivartan',
    exampleSentence: 'परिवर्तन प्रकृति का अटल नियम है।',
    tip: "र्त (र् + ् + त) में 'र' हलंत के साथ 'त' से पहले टाइप होता है।",
  },
  {
    word: 'प्रार्थना',
    category: 'rakar',
    difficulty: 'कठिन',
    meaning: 'Prayer',
    transliteration: 'prarthana',
    exampleSentence: 'सुबह की प्रार्थना मन को शांत और एकाग्र करती है।',
    tip: 'प्रा (प् + ् + र + ा) और र्थ (र् + ् + थ) दोनों अलग समझें।',
  },
  {
    word: 'निर्धारण',
    category: 'rakar',
    difficulty: 'मध्यम',
    meaning: 'Determination / Fixation',
    transliteration: 'nirdharan',
    exampleSentence: 'लक्ष्य का सही निर्धारण सफलता की पहली सीढ़ी है।',
    tip: 'र्धा (र् + ् + ध + ा) में रेफ पहले, फिर ध और ा की मात्रा।',
  },
  {
    word: 'प्रक्रिया',
    category: 'rakar',
    difficulty: 'कठिन',
    meaning: 'Process / Procedure',
    transliteration: 'prakriya',
    exampleSentence: 'आवेदन की पूरी प्रक्रिया अब ऑनलाइन उपलब्ध है।',
    tip: 'प्र और क्रि दोनों में रकार (हलंत + र) का उपयोग है।',
  },

  // Exam & Official Words (परीक्षा / सरकारी शब्द)
  {
    word: 'अधिसूचना',
    category: 'exam',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Notification',
    transliteration: 'adhisuchna',
    exampleSentence: 'सरकार ने नई भर्ती की अधिसूचना जारी कर दी है।',
    tip: 'अधि (ध + ि) और सू (स + ू) — छोटी इ व बड़ी ऊ का फर्क ध्यान रखें।',
  },
  {
    word: 'प्रतिनिधि',
    category: 'exam',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Representative',
    transliteration: 'pratinidhi',
    exampleSentence: 'बैठक में सभी राज्यों के प्रतिनिधि उपस्थित थे।',
    tip: "प्र के बाद तीन बार छोटी 'ि' मात्रा लगातार आती है।",
  },
  {
    word: 'कार्यवाही',
    category: 'exam',
    difficulty: 'कठिन',
    meaning: 'Action / Proceeding',
    transliteration: 'karyawahi',
    exampleSentence: 'नियमों के उल्लंघन पर उचित कार्यवाही की जाएगी।',
    tip: 'CPCT और सरकारी पत्र लेखन का सबसे आम शब्द।',
  },
  {
    word: 'सुनिश्चित',
    category: 'exam',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Ensured / Confirmed',
    transliteration: 'sunishchit',
    exampleSentence: 'कृपया समय पर अपनी उपस्थिति सुनिश्चित करें।',
    tip: 'श्चि (श् + ् + च + ि) में हलंत और मात्रा का क्रम सटीक रखें।',
  },
  {
    word: 'अनुमोदन',
    category: 'exam',
    difficulty: 'मध्यम',
    meaning: 'Approval',
    transliteration: 'anumodan',
    exampleSentence: 'इस प्रस्ताव को समिति का अंतिम अनुमोदन मिल चुका है।',
    tip: 'नोटशीट और कार्यालय आदेशों में बार-बार आने वाला शब्द।',
  },
  {
    word: 'मंत्रालय',
    category: 'exam',
    difficulty: 'मध्यम',
    meaning: 'Ministry',
    transliteration: 'mantralaya',
    exampleSentence: 'शिक्षा मंत्रालय ने नई योजना की घोषणा की है।',
    tip: 'म + ं + त्र (त् + ् + र) + ा + ल + य।',
  },
  {
    word: 'सत्यापन',
    category: 'exam',
    difficulty: 'मध्यम',
    meaning: 'Verification',
    transliteration: 'satyapan',
    exampleSentence: 'दस्तावेज़ों का सत्यापन सोमवार को पूरा होगा।',
    tip: 'त्या (त् + ् + य + ा) — आधा त और य + ा।',
  },
  {
    word: 'प्रमाणपत्र',
    category: 'exam',
    difficulty: 'परीक्षा स्तर',
    meaning: 'Certificate',
    transliteration: 'pramanpatra',
    exampleSentence: 'परीक्षा उत्तीर्ण करने पर आपको प्रमाणपत्र प्रदान किया जाएगा।',
    tip: 'प्र (प् + ् + र) और त्र (त् + ् + र) दोनों रकार वाले अक्षर हैं।',
  },

  // Daily Useful Words (दैनिक कठिन शब्द)
  {
    word: 'शुभकामनाएँ',
    category: 'daily',
    difficulty: 'कठिन',
    meaning: 'Best Wishes',
    transliteration: 'shubhkamnayein',
    exampleSentence: 'आपकी परीक्षा के लिए हार्दिक शुभकामनाएँ।',
    tip: 'अंत में ए पर चंद्रबिंदु (ँ) लगाना न भूलें।',
  },
  {
    word: 'मार्गदर्शन',
    category: 'daily',
    difficulty: 'कठिन',
    meaning: 'Guidance',
    transliteration: 'margdarshan',
    exampleSentence: 'सही मार्गदर्शन से कठिन राह भी आसान हो जाती है।',
    tip: 'र्ग (र् + ् + ग) और र्श (र् + ् + श) दोनों में रेफ है।',
  },
  {
    word: 'प्रोत्साहन',
    category: 'daily',
    difficulty: 'कठिन',
    meaning: 'Encouragement',
    transliteration: 'protsahan',
    exampleSentence: 'शिक्षकों का प्रोत्साहन छात्रों में आत्मविश्वास बढ़ाता है।',
    tip: 'प्रो (प् + ् + र + ो) और त्सा (त् + ् + स + ा) पर ध्यान दें।',
  },
  {
    word: 'जिम्मेदारी',
    category: 'daily',
    difficulty: 'मध्यम',
    meaning: 'Responsibility',
    transliteration: 'zimmedari',
    exampleSentence: 'अपना कार्य समय पर पूरा करना हमारी जिम्मेदारी है।',
    tip: 'म्मे में द्वित्व म (म् + ् + म + े) आता है।',
  },
];

export const HINDI_WORDS: HindiWordEntry[] = RAW_WORDS.map((item) => ({
  ...item,
  steps: decomposeHindiWord(item.word),
}));

export const WORD_CATEGORIES: { id: WordCategory; label: string }[] = [
  { id: 'all', label: 'सभी शब्द' },
  { id: 'conjunct', label: 'संयुक्ताक्षर' },
  { id: 'half', label: 'आधे अक्षर / हलंत' },
  { id: 'matra', label: 'मात्रा अभ्यास' },
  { id: 'rakar', label: 'रेफ व रकार' },
  { id: 'exam', label: 'परीक्षा शब्द' },
  { id: 'daily', label: 'दैनिक उपयोगी' },
];

export interface ConjunctRecipe {
  result: string;
  formula: string;
  exampleWord: string;
  note: string;
}

export const CONJUNCT_RECIPES: ConjunctRecipe[] = [
  { result: 'क्ष', formula: 'क + ् + ष', exampleWord: 'परीक्षा', note: 'क हलंत + ष' },
  { result: 'त्र', formula: 'त + ् + र', exampleWord: 'स्वतंत्रता', note: 'त हलंत + र' },
  { result: 'ज्ञ', formula: 'ज + ् + ञ', exampleWord: 'विज्ञान', note: 'ज हलंत + ञ' },
  { result: 'श्र', formula: 'श + ् + र', exampleWord: 'श्रमिक', note: 'श हलंत + र' },
  { result: 'द्य', formula: 'द + ् + य', exampleWord: 'विद्यालय', note: 'द हलंत + य' },
  { result: 'त्व', formula: 'त + ् + व', exampleWord: 'महत्वपूर्ण', note: 'त हलंत + व' },
  { result: 'ष्ठ', formula: 'ष + ् + ठ', exampleWord: 'श्रेष्ठता', note: 'ष हलंत + ठ' },
  { result: 'ष्ट्र', formula: 'ष + ् + ट + ् + र', exampleWord: 'राष्ट्रीय', note: 'दो हलंत लगातार' },
  { result: 'श्च', formula: 'श + ् + च', exampleWord: 'सुनिश्चित', note: 'श हलंत + च' },
  { result: 'त्प', formula: 'त + ् + प', exampleWord: 'उत्पादन', note: 'त हलंत + प' },
];

export interface MatraRefItem {
  symbol: string;
  display: string;
  name: string;
  sampleSyllable: string;
  exampleWord: string;
}

export const MATRA_REFERENCE: MatraRefItem[] = [
  { symbol: 'ा', display: '◌ा', name: 'आ की मात्रा', sampleSyllable: 'का', exampleWord: 'आज्ञाकारी' },
  { symbol: 'ि', display: '◌ि', name: 'छोटी इ', sampleSyllable: 'कि', exampleWord: 'परिस्थितियाँ' },
  { symbol: 'ी', display: '◌ी', name: 'बड़ी ई', sampleSyllable: 'की', exampleWord: 'परीक्षा' },
  { symbol: 'ु', display: '◌ु', name: 'छोटा उ', sampleSyllable: 'कु', exampleWord: 'सुनिश्चित' },
  { symbol: 'ू', display: '◌ू', name: 'बड़ा ऊ', sampleSyllable: 'कू', exampleWord: 'अधिसूचना' },
  { symbol: 'ृ', display: '◌ृ', name: 'ऋ की मात्रा', sampleSyllable: 'कृ', exampleWord: 'संस्कृति' },
  { symbol: 'े', display: '◌े', name: 'ए की मात्रा', sampleSyllable: 'के', exampleWord: 'उद्देश्य' },
  { symbol: 'ै', display: '◌ै', name: 'ऐ की मात्रा', sampleSyllable: 'कै', exampleWord: 'श्रेष्ठता' },
  { symbol: 'ो', display: '◌ो', name: 'ओ की मात्रा', sampleSyllable: 'को', exampleWord: 'दृष्टिकोण' },
  { symbol: 'ौ', display: '◌ौ', name: 'औ की मात्रा', sampleSyllable: 'कौ', exampleWord: 'औपचारिक' },
  { symbol: 'ं', display: '◌ं', name: 'अनुस्वार', sampleSyllable: 'कं', exampleWord: 'मंत्रालय' },
  { symbol: 'ँ', display: '◌ँ', name: 'चंद्रबिंदु', sampleSyllable: 'कँ', exampleWord: 'शुभकामनाएँ' },
  { symbol: '्', display: '◌्', name: 'हलंत', sampleSyllable: 'क्', exampleWord: 'स्वास्थ्य' },
];

export const RAKAR_RULES = [
  {
    title: 'रेफ (ऊपर वाला र)',
    pattern: 'र् + ् + अगला व्यंजन',
    display: 'र्य / र्त / र्ग',
    rule: "जब 'र' बिना स्वर के पहले आता है, तो वह अगले व्यंजन के ऊपर रेफ (र्) के रूप में लगता है। टाइप करते समय 'र + हलंत' पहले दबाएं।",
    exampleWord: 'परिवर्तन',
  },
  {
    title: 'पदेन / रकार (तिरछी लाइन)',
    pattern: 'व्यंजन + ् + र',
    display: 'प्र / क्र / त्र',
    rule: "जब कोई आधा व्यंजन 'र' से पहले आए, तो 'र' उसके नीचे तिरछी रेखा के रूप में जुड़ता है। पहले व्यंजन, फिर हलंत, फिर 'र' दबाएं।",
    exampleWord: 'प्रशासन',
  },
  {
    title: 'ट / ड वर्ग का रकार (उल्टा V)',
    pattern: 'ट/ड + ् + र',
    display: 'ट्र / ड्र / ष्ट्र',
    rule: "ट, ठ, ड, ढ के नीचे 'र' उल्टे V (्र) जैसा दिखता है। इसे भी 'व्यंजन + हलंत + र' से ही टाइप किया जाता है।",
    exampleWord: 'राष्ट्रीय',
  },
];
