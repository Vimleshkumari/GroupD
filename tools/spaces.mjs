// Removes the false spaces that the PDFs leave inside Hindi words, such as "कु ल". Used by extract.mjs and extract-book.mjs.
const simplify = w => w.replace(/[\0ि।,?.()‘’“”:]/g, '').replace(/र्/g, '');
const neverEndsWord = w => /(ृ|[रक]ं|कु|कुं|दू|ट्र|कैं)$/.test(w) && !/(शंकु|राष्ट्र)$/.test(w);
// Split words seen in the papers that the rules cannot recognise. Add new ones here, with the space.
const SPLIT_WORDS = ['के न्या', 'कारे ज', 'कै रियोटिक', 'रे लगाड़ी', 'फे डरे', 'डरे शन', 'रे खीय', 'ट्रि क', 'स्फे ट', 'कें चुए', 'के कड़े', 'छू टें', 'कै प्चर',
  'टोरे ज', 'टू र्नामेंट', 'क्टू बर', 'रैं क', 'क्रे डिट', 'क्रू ज', 'रें ज', 'फे फड़', 'स्के टर', 'कै शबैक', 'फै क्चरिं', 'क्चरिं ग', 'के यर', 'फें क', 'ल्फे ट', 'मुक्के बाज',
  'मैके निज्म', 'क्रे ता', 'करें गे', 'शरे खा', 'एं ट्री', 'पोरे ट', 'मार्के ट', 'रे फ्रिज', 'जरे टर', 'फै क्ट्री', 'क्रै मजेट', 'एं ड', 'फें स', 'च्छे द', 'गल्फू ड', 'परें सी', 'रेटिं ग', 'किं ग', 'शर्क रा', 'फ़ु टबॉल', 'फु प्फु', 'प्फु सों', 'छे ल्लो', 'कै लेंडर', 'रिफै म्पि', 'फै क्टर', 'ऊं चाई', 'स्कै न', 'फ्रे डरिक', 'क्वे स्ट', 'डिकै प्रि', 'फे स्टि', 'स्के टिं', 'बढ़े गा', 'सके गें',
  'अनुकू लन', 'पे ज़ोन', 'ऑथेंटिके शन', 'वॉरफ़े यर', 'स्फे रिक', 'फ्रंटि यर', 'क्रे स्तान', 'प्लीके शन', 'प्लिके शन', 'निके शन', 'पोरे शन', 'लेरे शन', 'पिरे शन', 'न्यूट्रि शन', 'प्रोफे शन',
  'सतर्क ता', 'पुनर्क ल्पना', 'के हलमैन', 'के जेलचा', 'ऊं ट'].map(w => w.split(' '));
const splitPair = (a, b) => SPLIT_WORDS.some(([x, y]) => a.endsWith(x) && b.startsWith(y) && (y.length > 1 || !/^[\u0900-\u0963\u0966-\u097F]/.test(b[1] ?? ''))) || /(कें|रें)$/.test(a) && /^द्र/.test(b) || /राष्ट्र$/.test(a) && /^(पति|ीय)/.test(b) || /र्कि$/.test(a) && /^क/.test(b) || /ड्रि$/.test(a) && /^ड/.test(b);

// known: text with correct spacing, to recognise real words
export function joinSplitWords(text, known) {
  const words = new Set(known.split(/\s+/).map(simplify));
  return text.replace(/([^\s]*[\u0900-\u097F]) (?=([\u0900-\u097F][^\s]*))/g, (all, a, b) =>
    neverEndsWord(a) || splitPair(a, b) || (words.has(simplify(a + b)) && !(words.has(simplify(a)) && words.has(simplify(b)))) ? a : all);
}

// The 2025 book also splits after signs under or over क and फ: "कै ल्शियम", "पुंके सर", "छू ट".
const ALWAYS = /(^|[\u0900-\u097F])(कै|फै|फे|फ़े|कू|फू|फ़ू|फ़ु|फु|कु|कृ|क्रे|फ्रे|क्रै|फ्रै|फ्रें|फ़्रे|क्लै|हृ)$/;
const WHOLE = new Set('लड़ाकू तंबाकू पीकू मिकू रिंकू शंकु सोफे लिफाफे कैफे कैफ़े लिफ़ाफ़े सोफ़े चाकू'.split(' '));
const WORDS_IN_KE = new Set('के उनके उसके इसके जिनके जिसके किसके इनके किनके आपके करके सबके यूके एसके आरके टीके हल्के छिलके झटके चमके सड़के तड़के लड़के पक्के मक्के सिक्के बाँके टुकड़ेके फूँके सके रुके चुके टिके सूखे डीके पीके एके वीके जेके सीके धक्के चौके छक्के मौके नौके ठेके तरीके गुटके फाल्के सिरके टोके'.split(' '));
export function joinBookWords(text) {
  return text.replace(/([\u0900-\u097F]+) (?=([\u0900-\u097F]+))/g, (all, a, b) => {
    if (ALWAYS.test(a) && !WHOLE.has(a)) return a;
    if (a === 'छू' ? /^(ट|त|ने)/.test(b) : a === 'के' ? /^(वल|न्द्र|टी$|तली|शव|शिक|रल|टल|न्या|ंद्र)/.test(b) : a === 'सके' ? /^ग[ीाे]/.test(b) : a === 'ठेके' ? /^दार/.test(b) : a === 'शंकु' && b === 'ओं') return a;
    return /[\u0900-\u097F]के$/.test(a) && !WORDS_IN_KE.has(a) ? a : all;
  });
}
