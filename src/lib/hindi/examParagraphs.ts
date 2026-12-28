export type HindiExamTag = 'cpct' | 'ssc' | 'bsf' | 'upsssc' | 'highcourt' | 'general';
export type HindiDifficulty = 'easy' | 'medium' | 'hard' | 'extreme';

export interface HindiExamParagraph {
  id: string;
  difficulty: HindiDifficulty;
  exam: HindiExamTag;
  title: string;
  text: string;
}

export const HINDI_EXAM_PARAGRAPHS: HindiExamParagraph[] = [
  // EASY
  {
    id: 'hi-easy-1',
    difficulty: 'easy',
    exam: 'general',
    title: 'दैनिक अभ्यास',
    text: 'भारत हमारा देश है। यहां के लोग मेहनती और ईमानदार हैं। शिक्षा से ही समाज का विकास होता है। हमें रोज समय पर पढ़ना और लिखना चाहिए। अच्छा स्वास्थ्य जीवन की सबसे बड़ी संपत्ति है।',
  },
  {
    id: 'hi-easy-2',
    difficulty: 'easy',
    exam: 'general',
    title: 'प्रकृति और जीवन',
    text: 'पेड़ हमारे सबसे अच्छे मित्र होते हैं। वे हमें स्वच्छ हवा, छाया और फल देते हैं। हमें पानी बचाना चाहिए और अपने आसपास सफाई रखनी चाहिए। प्रकृति की रक्षा करना हम सबका कर्तव्य है।',
  },

  // MEDIUM
  {
    id: 'hi-med-1',
    difficulty: 'medium',
    exam: 'cpct',
    title: 'कंप्यूटर शिक्षा',
    text: 'कंप्यूटर दक्षता प्रमाणन परीक्षा (CPCT) मध्य प्रदेश में सरकारी नौकरियों के लिए एक महत्वपूर्ण परीक्षा है। इसमें अभ्यर्थियों की हिंदी और अंग्रेजी टाइपिंग गति तथा सटीकता का मूल्यांकन किया जाता है। नियमित अभ्यास से 30 से 35 शब्द प्रति मिनट की गति आसानी से प्राप्त की जा सकती है।',
  },
  {
    id: 'hi-med-2',
    difficulty: 'medium',
    exam: 'ssc',
    title: 'डिजिटल भारत',
    text: 'डिजिटल भारत अभियान ने सरकारी सेवाओं को आम नागरिकों तक सरल और पारदर्शी तरीके से पहुँचाया है। आज ऑनलाइन बैंकिंग, ई-लर्निंग और डिजिटल दस्तावेज़ों के माध्यम से समय और धन दोनों की बचत हो रही है। ग्रामीण क्षेत्रों में भी इंटरनेट की सुविधा तेजी से बढ़ रही है।',
  },
  {
    id: 'hi-med-3',
    difficulty: 'medium',
    exam: 'upsssc',
    title: 'समय का महत्व',
    text: 'समय अमूल्य है और एक बार बीत जाने के बाद वापस नहीं लौटता। सफल व्यक्ति समय का सदुपयोग करते हैं और अपने प्रत्येक कार्य को योजनाबद्ध ढंग से पूर्ण करते हैं। विद्यार्थियों को अनुशासन के साथ अध्ययन और कौशल विकास पर निरंतर ध्यान देना चाहिए।',
  },

  // HARD
  {
    id: 'hi-hard-1',
    difficulty: 'hard',
    exam: 'cpct',
    title: 'प्रशासनिक कार्यालय पत्र',
    text: 'कार्यालय आदेश क्रमांक 428/2026 दिनांक 15 अप्रैल 2026 के अनुसार सभी विभागों को निर्देशित किया जाता है कि वे अपनी मासिक प्रगति रिपोर्ट निर्धारित प्रारूप में 30 अप्रैल तक प्रस्तुत करें। विलंब की स्थिति में संबंधित अधिकारी को स्पष्टीकरण देना होगा। सभी सूचनाएँ सत्यापित एवं त्रुटिहीन होनी चाहिए।',
  },
  {
    id: 'hi-hard-2',
    difficulty: 'hard',
    exam: 'bsf',
    title: 'पर्यावरण एवं ऊर्जा संरक्षण',
    text: 'बढ़ते औद्योगिक प्रदूषण और जलवायु परिवर्तन के कारण संपूर्ण विश्व आज गंभीर चुनौती का सामना कर रहा है। सौर ऊर्जा, पवन ऊर्जा तथा नवीकरणीय संसाधनों का विस्तार अत्यंत आवश्यक हो गया है। प्रत्येक नागरिक को ऊर्जा संरक्षण, वृक्षारोपण और प्लास्टिक के न्यूनतम उपयोग का संकल्प लेना चाहिए।',
  },
  {
    id: 'hi-hard-3',
    difficulty: 'hard',
    exam: 'highcourt',
    title: 'न्यायिक प्रणाली',
    text: 'भारतीय संविधान प्रत्येक नागरिक को समानता, स्वतंत्रता और न्याय का मौलिक अधिकार प्रदान करता है। न्यायालयों में मामलों के त्वरित निस्तारण हेतु डिजिटल अभिलेख और ई-फाइलिंग प्रणाली को प्रोत्साहित किया जा रहा है। सत्यनिष्ठा, निष्पक्षता और पारदर्शिता सुदृढ़ लोकतंत्र के आधार स्तंभ हैं।',
  },

  // EXTREME (Stress / numbers / symbols / conjuncts / mixed terms)
  {
    id: 'hi-ext-1',
    difficulty: 'extreme',
    exam: 'bsf',
    title: 'वित्तीय एवं सांख्यिकीय प्रतिवेदन',
    text: 'वित्तीय वर्ष 2025-26 के दौरान कुल राजस्व प्राप्ति ₹14,850.75 करोड़ रही, जो गत वर्ष की तुलना में 12.4% अधिक है। परियोजना क्रमांक (PRJ-709/B) के अंतर्गत निर्माण कार्य की गुणवत्ता का मूल्यांकन ISO-9001:2015 मानकों के अनुसार किया गया। 98.5% लक्ष्य समय-सीमा के पूर्व ही सफलतापूर्वक अर्जित कर लिया गया।',
  },
  {
    id: 'hi-ext-2',
    difficulty: 'extreme',
    exam: 'ssc',
    title: 'राष्ट्रीय वैज्ञानिक अनुसंधान',
    text: 'वैज्ञानिक अनुसंधान, प्रौद्योगिकी विकास एवं अंतरराष्ट्रीय सहयोग से आत्मनिर्भर भारत की नींव सुदृढ़ हो रही है। अंतरिक्ष अभियानों, कृत्रिम बुद्धिमत्ता (AI), साइबर सुरक्षा और हरित हाइड्रोजन के क्षेत्र में ऐतिहासिक उपलब्धियाँ प्राप्त हुई हैं। उच्चस्तरीय कौशल प्रशिक्षण द्वारा युवाओं को वैश्विक प्रतिस्पर्धा के लिए तैयार किया जा रहा है।',
  },
];

export interface HindiExamProfile {
  id: HindiExamTag;
  name: string;
  durationMinutes: number;
  minWpm: number;
  minAccuracy: number;
  disableBackspace: boolean;
  recommendedLayouts: string[];
  note: string;
}

export const HINDI_EXAM_PROFILES: HindiExamProfile[] = [
  {
    id: 'cpct',
    name: 'MP CPCT',
    durationMinutes: 15,
    minWpm: 20,
    minAccuracy: 80,
    disableBackspace: true,
    recommendedLayouts: ['Remington GAIL', 'InScript'],
    note: '15 min test · Unicode Mangal font · No Backspace in strict mode',
  },
  {
    id: 'ssc',
    name: 'SSC CGL / CHSL',
    durationMinutes: 10,
    minWpm: 30,
    minAccuracy: 95,
    disableBackspace: false,
    recommendedLayouts: ['InScript', 'Remington GAIL'],
    note: '10 min skill test · High accuracy requirement',
  },
  {
    id: 'bsf',
    name: 'BSF HCM',
    durationMinutes: 10,
    minWpm: 30,
    minAccuracy: 95,
    disableBackspace: false,
    recommendedLayouts: ['Remington GAIL', 'Kruti Dev 010'],
    note: '10 min test · 5% error tolerance',
  },
  {
    id: 'upsssc',
    name: 'UPSSSC Junior Assistant',
    durationMinutes: 5,
    minWpm: 25,
    minAccuracy: 90,
    disableBackspace: false,
    recommendedLayouts: ['Remington GAIL', 'Kruti Dev 010', 'InScript'],
    note: '5 min test · 25 WPM minimum Hindi speed',
  },
  {
    id: 'highcourt',
    name: 'High Court / Judicial',
    durationMinutes: 10,
    minWpm: 30,
    minAccuracy: 92,
    disableBackspace: false,
    recommendedLayouts: ['Kruti Dev 010', 'Remington CBI', 'Remington GAIL'],
    note: '10 min official/legal passage format',
  },
  {
    id: 'general',
    name: 'Custom Hindi Exam',
    durationMinutes: 5,
    minWpm: 25,
    minAccuracy: 85,
    disableBackspace: false,
    recommendedLayouts: ['Remington GAIL', 'InScript', 'Phonetic'],
    note: 'Configurable duration, difficulty & stress options',
  },
];

export function getRandomHindiParagraph(
  difficulty: HindiDifficulty,
  exam?: HindiExamTag | 'any'
): HindiExamParagraph {
  let pool = HINDI_EXAM_PARAGRAPHS;
  if (exam && exam !== 'any') {
    const byExam = pool.filter((p) => p.exam === exam);
    if (byExam.length > 0) pool = byExam;
  }
  const byDiff = pool.filter((p) => p.difficulty === difficulty);
  if (byDiff.length > 0) pool = byDiff;
  return pool[Math.floor(Math.random() * pool.length)];
}
