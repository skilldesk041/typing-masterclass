import { HindiLayoutId } from './types';
import { getLayoutDefinition } from './layouts';

export interface HindiLessonItem {
  id: string;
  title: string;
  titleHi: string;
  description: string;
  descriptionHi: string;
  type: 'key' | 'word' | 'paragraph';
  level: 'beginner' | 'intermediate' | 'advanced';
  practiceText: string;
  keysFocus?: string[];
  layoutId: HindiLayoutId;
}

const HOME_ROW_CODES = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'];
const TOP_ROW_CODES = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'];
const BOTTOM_ROW_CODES = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'];

function buildRowDrill(layoutId: HindiLayoutId, codes: string[]): { chars: string[]; text: string } {
  const layout = getLayoutDefinition(layoutId);
  const chars = codes
    .map((c) => layout.mapping[c]?.normal)
    .filter((ch): ch is string => Boolean(ch));
  const groups = chars.map((ch) => ch.repeat(3));
  const pairs: string[] = [];
  for (let i = 0; i < chars.length - 1; i += 2) {
    pairs.push(chars[i] + chars[i + 1]);
  }
  const text = [...chars, ...groups, ...pairs].join(' ');
  return { chars, text };
}

function buildShiftDrill(layoutId: HindiLayoutId): string {
  const layout = getLayoutDefinition(layoutId);
  const shiftChars = [...HOME_ROW_CODES, ...TOP_ROW_CODES]
    .map((c) => layout.mapping[c]?.shift)
    .filter((ch): ch is string => Boolean(ch))
    .slice(0, 12);
  return shiftChars.map((ch) => `${ch} ${ch}`).join(' ');
}

function buildNumberDrill(layoutId: HindiLayoutId): string {
  const layout = getLayoutDefinition(layoutId);
  const nums = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0']
    .map((c) => layout.mapping[c]?.normal)
    .filter((ch): ch is string => Boolean(ch));
  return [
    nums.slice(0, 5).join(' '),
    nums.slice(5, 10).join(' '),
    nums.join(''),
    nums.slice(0, 4).join('') + ' ' + nums.slice(4, 8).join('') + ' ' + nums.slice(8).join(''),
  ].join(' ');
}

/**
 * Generates a complete, layout-aware Hindi lesson curriculum based on the
 * physical key positions of the selected Hindi keyboard layout.
 */
export function generateHindiLessonsForLayout(layoutId: HindiLayoutId): HindiLessonItem[] {
  const layout = getLayoutDefinition(layoutId);
  const home = buildRowDrill(layoutId, HOME_ROW_CODES);
  const top = buildRowDrill(layoutId, TOP_ROW_CODES);
  const bottom = buildRowDrill(layoutId, BOTTOM_ROW_CODES);
  const shiftText = buildShiftDrill(layoutId);
  const numText = buildNumberDrill(layoutId);

  const isPhonetic = layout.useComposition;

  return [
    // ========== BEGINNER ==========
    {
      id: `hi-${layoutId}-home-row`,
      title: `Home Row Keys (${layout.shortName})`,
      titleHi: `होम रो अभ्यास (${layout.shortName})`,
      description: isPhonetic
        ? 'Practice phonetic home row keys (A S D F G H J K L)'
        : `Master physical home row keys: ${home.chars.slice(0, 8).join(' ')}`,
      descriptionHi: `होम रो कुंजियों का अभ्यास करें: ${home.chars.slice(0, 8).join(' ')}`,
      type: 'key',
      level: 'beginner',
      practiceText: isPhonetic
        ? 'अ स द ग ह ज क ल नम कल हल जल चल पल फल मल'
        : home.text,
      keysFocus: HOME_ROW_CODES,
      layoutId,
    },
    {
      id: `hi-${layoutId}-top-row`,
      title: `Top Row Keys (${layout.shortName})`,
      titleHi: `टॉप रो अभ्यास (${layout.shortName})`,
      description: `Practice top row physical positions: ${top.chars.slice(0, 8).join(' ')}`,
      descriptionHi: `ऊपरी रो कुंजियों का अभ्यास करें: ${top.chars.slice(0, 8).join(' ')}`,
      type: 'key',
      level: 'beginner',
      practiceText: isPhonetic
        ? 'व ए र त य उ इ ओ प तुम पर हम अब चल रत मत'
        : top.text,
      keysFocus: TOP_ROW_CODES,
      layoutId,
    },
    {
      id: `hi-${layoutId}-bottom-row`,
      title: `Bottom Row Keys (${layout.shortName})`,
      titleHi: `बॉटम रो अभ्यास (${layout.shortName})`,
      description: `Practice bottom row physical positions: ${bottom.chars.slice(0, 8).join(' ')}`,
      descriptionHi: `निचली रो कुंजियों का अभ्यास करें: ${bottom.chars.slice(0, 8).join(' ')}`,
      type: 'key',
      level: 'beginner',
      practiceText: isPhonetic
        ? 'च व ब न म क्ष ज़ मन वन बन धन जन नल बल'
        : bottom.text,
      keysFocus: BOTTOM_ROW_CODES,
      layoutId,
    },
    {
      id: `hi-${layoutId}-vowels`,
      title: 'Hindi Vowels (स्वर)',
      titleHi: 'हिंदी स्वर अभ्यास',
      description: 'Practice independent Hindi vowels accurately',
      descriptionHi: 'सभी प्रमुख हिंदी स्वरों का सटीक अभ्यास करें',
      type: 'key',
      level: 'beginner',
      practiceText: 'अ आ इ ई उ ऊ ए ऐ ओ औ अं अः अ आ इ ई उ ऊ ए ऐ ओ औ',
      layoutId,
    },
    {
      id: `hi-${layoutId}-consonants`,
      title: 'Hindi Consonants (व्यंजन)',
      titleHi: 'हिंदी व्यंजन अभ्यास',
      description: 'Core Devanagari consonants in sequence',
      descriptionHi: 'क से ह तक सभी प्रमुख व्यंजनों का अभ्यास',
      type: 'key',
      level: 'beginner',
      practiceText: 'क ख ग घ च छ ज झ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह',
      layoutId,
    },
    {
      id: `hi-${layoutId}-matras`,
      title: 'Basic Matras (मात्रा अभ्यास)',
      titleHi: 'बुनियादी मात्रा अभ्यास',
      description: 'Practice consonant + matra combinations properly',
      descriptionHi: 'व्यंजन के साथ सही मात्राओं का संयोजन सीखें',
      type: 'word',
      level: 'beginner',
      practiceText: 'का कि की कु कू के कै को कौ कं काम किस कील कुल कूल केला कैसा कोमल कौन',
      layoutId,
    },

    // ========== INTERMEDIATE ==========
    {
      id: `hi-${layoutId}-words-2`,
      title: 'Two-Letter Words',
      titleHi: 'दो अक्षर वाले शब्द',
      description: 'Build rhythm with common 2-letter Hindi words',
      descriptionHi: 'सामान्य दो अक्षर के शब्दों से लय बनाएं',
      type: 'word',
      level: 'intermediate',
      practiceText: 'अब कब जब तब सब हर कर घर पर डर भर नल जल कल पल बल फल हल मन वन धन जन तन रन',
      layoutId,
    },
    {
      id: `hi-${layoutId}-words-3`,
      title: 'Three-Letter Words',
      titleHi: 'तीन अक्षर वाले शब्द',
      description: 'Common 3-letter Hindi words for speed',
      descriptionHi: 'गति बढ़ाने के लिए तीन अक्षर वाले सामान्य शब्द',
      type: 'word',
      level: 'intermediate',
      practiceText: 'कमल नयन भजन सड़क नगर शहर मगर अगर लहर चमक दमक जनक पलक कदम कलम समय वचन मटर',
      layoutId,
    },
    {
      id: `hi-${layoutId}-words-4`,
      title: 'Four-Letter Words',
      titleHi: 'चार अक्षर वाले शब्द',
      description: 'Four-letter Hindi words with smooth hand transitions',
      descriptionHi: 'संतुलित गति के लिए चार अक्षर वाले शब्द',
      type: 'word',
      level: 'intermediate',
      practiceText: 'अजगर उपवन बरगद शलजम कसरत दशरथ बचपन हलचल सरगम अदरक पतझड़ नटखट चमचम करवट',
      layoutId,
    },
    {
      id: `hi-${layoutId}-shift-symbols`,
      title: 'Shift Key & Symbols',
      titleHi: 'शिफ्ट कुंजी और चिह्न अभ्यास',
      description: `Practice Shift layer characters on ${layout.shortName}`,
      descriptionHi: `${layout.shortName} पर शिफ्ट लेयर अक्षरों का अभ्यास करें`,
      type: 'key',
      level: 'intermediate',
      practiceText: shiftText || 'अ आ इ ई उ ऊ ए ऐ ओ औ क्ष त्र ज्ञ',
      layoutId,
    },
    {
      id: `hi-${layoutId}-numbers`,
      title: 'Hindi Numbers & Punctuation',
      titleHi: 'हिंदी अंक और विराम चिह्न',
      description: 'Master number row typing and purna viram',
      descriptionHi: 'नंबर रो और पूर्ण विराम (।) का अभ्यास करें',
      type: 'key',
      level: 'intermediate',
      practiceText: `${numText} दिनांक १४/०२/२०२६। संख्या १००, २५०, ५००।`,
      layoutId,
    },
    {
      id: `hi-${layoutId}-short-sentences`,
      title: 'Short Sentences',
      titleHi: 'छोटे हिंदी वाक्य',
      description: 'Natural everyday Hindi sentences',
      descriptionHi: 'दैनिक जीवन के सरल हिंदी वाक्य',
      type: 'paragraph',
      level: 'intermediate',
      practiceText:
        'आज मौसम बहुत अच्छा है। हमें नियमित अभ्यास करना चाहिए। शिक्षा सफलता की कुंजी है। समय का सही उपयोग करो। मेहनत का फल हमेशा मीठा होता है।',
      layoutId,
    },

    // ========== ADVANCED ==========
    {
      id: `hi-${layoutId}-samyuktakshar`,
      title: 'Conjuncts (संयुक्ताक्षर)',
      titleHi: 'संयुक्ताक्षर और हलंत अभ्यास',
      description: 'Practice क्ष, त्र, ज्ञ, श्र and halant combinations',
      descriptionHi: 'क्ष, त्र, ज्ञ, श्र और हलंत युक्त कठिन शब्दों का अभ्यास',
      type: 'word',
      level: 'advanced',
      practiceText:
        'कक्षा क्षेत्र परीक्षा मित्र पत्र त्रिशूल ज्ञान विज्ञान आज्ञा श्रम श्रीमान आश्रम राष्ट्रीय स्वास्थ्य विद्यालय स्वतंत्रता संस्कृति',
      layoutId,
    },
    {
      id: `hi-${layoutId}-office-para`,
      title: 'Government Office Paragraph',
      titleHi: 'सरकारी कार्यालयी पैराग्राफ',
      description: 'Official Hindi drafting style for CPCT, SSC & UPSSSC',
      descriptionHi: 'CPCT, SSC और UPSSSC के लिए आधिकारिक कार्यालयी शैली',
      type: 'paragraph',
      level: 'advanced',
      practiceText:
        'महोदय, उपयुक्त विषय के संदर्भ में सादर अवगत कराना है कि कार्यालय द्वारा निर्धारित समय सीमा के भीतर सभी आवश्यक दस्तावेज प्रस्तुत कर दिए गए हैं। आपसे अनुरोध है कि संबंधित प्रकरण पर शीघ्र आवश्यक कार्यवाही करने की कृपा करें। इस हेतु कार्यालय आपका सदैव आभारी रहेगा।',
      layoutId,
    },
    {
      id: `hi-${layoutId}-speed-accuracy`,
      title: 'Long Hindi Paragraph (Speed)',
      titleHi: 'लंबा हिंदी पैराग्राफ (गति और सटीकता)',
      description: 'Build exam stamina with rich Devanagari prose',
      descriptionHi: 'परीक्षा स्तर की गति और सटीकता के लिए विस्तृत पैराग्राफ',
      type: 'paragraph',
      level: 'advanced',
      practiceText:
        'भारत एक विशाल और विविधतापूर्ण देश है। यहाँ की संस्कृति, भाषाएँ और परंपराएँ विश्व भर में प्रसिद्ध हैं। आधुनिक युग में सूचना प्रौद्योगिकी और डिजिटल शिक्षा ने प्रत्येक नागरिक को आगे बढ़ने के नए अवसर प्रदान किए हैं। नियमित अभ्यास, धैर्य और सही तकनीक से हिंदी टाइपिंग में उच्च गति तथा उत्कृष्ट सटीकता प्राप्त की जा सकती है।',
      layoutId,
    },
    {
      id: `hi-${layoutId}-mixed-lang`,
      title: 'Mixed Hindi-English Typing',
      titleHi: 'मिश्रित हिंदी-अंग्रेजी अभ्यास',
      description: 'Modern workplace paragraphs mixing Hindi, numbers and terms',
      descriptionHi: 'हिंदी, अंकों और तकनीकी शब्दों का संयुक्त अभ्यास',
      type: 'paragraph',
      level: 'advanced',
      practiceText:
        'कंप्यूटर दक्षता प्रमाणन परीक्षा (CPCT) में अभ्यर्थी को 15 मिनट में हिंदी टाइपिंग पूरी करनी होती है। ऑनलाइन पोर्टल पर आवेदन की अंतिम तिथि 31 मार्च 2026 है। सभी उम्मीदवार अपने प्रवेश पत्र PDF प्रारूप में डाउनलोड कर सकते हैं।',
      layoutId,
    },
  ];
}
