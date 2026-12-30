// Finds the type code of a Reasoning question from its wording. Used for the 2025 book, where writing 3,000 labels by hand is not needed.
// Usage: node classify-reasoning.mjs   ->   tests the rules on the labels written by hand
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const REL = 'पत्नी|पुत्र|पुत्री|पिता|भाई|बहन|माता|माँ|मां|पति';
export function classifyReasoning({ question: t, options }) {
  const has = re => re.test(t), opts = options.join(' ');
  if (has(/पर्याप्त/) && has(/कथन/)) return 'SU';
  if (has(/निष्कर्ष/)) return 'SY';
  if (has(/(तल|मंजिल|मंज़िल|फ्लोर|तलों)/) && has(/रह(ता|ते|ती)/)) return 'FL';
  if (has(new RegExp(REL)) && has(/का अर्थ|कूट|कोड|निरूपित/)) return 'BC';
  if (has(new RegExp(`(${REL})[\\s\\S]*(संबंध|संबंधित|कौन)`))) return 'BR';
  if (has(/तीन.{0,3}अंक/) && !has(/समुच्चय|सेट/)) return 'TN';
  if (has(/शहर|टाउन|कस्बा|गांव|गाँव|बिल्डिंग|दुकान|वाहन|कार |घर,/) && has(/(उत्तर|दक्षिण|पूर्व|पश्चिम)/) && has(/के संबंध में|के सापेक्ष|के संदर्भ|स्थिति|किस दिशा/) && !has(/मुड़/)) return 'DM';
  if (has(/घूमता|घूमती|सुई/) && has(/दिशा/)) return 'DF';
  if (has(/मुड़|दिशा में चल|ड्राइव|की ओर चल/) && has(/(उत्तर|दक्षिण|पूर्व|पश्चिम)/)) return has(/अभिमुख है\?|किस दिशा में है\?|किस दिशा की ओर/) && !has(/दूरी/) ? 'DF' : 'DS';
  if (has(/गोल मेज|गोलमेज|वृत्ताकार|वृत्त/) && has(/बैठ/)) return 'CT';
  if (has(/एक के ऊपर एक|एक-दूसरे के ऊपर|एक दूसरे के ऊपर/)) return 'BX';
  if (has(/सोमवार|रविवार/) && has(/परीक्षा|दिन|मैच|बैठक|सप्ताह/)) return 'WD';
  if (has(/असंगत|उस (ग्रुप|समूह) से संबंधित नहीं|संबंधित नहीं है\?/) && has(/समूह|ग्रुप/) && !has(/बैठ/)) return 'OD';
  if (has(/आपस में (बदल|अदला)|परस्पर (बदल|विनिमय)|अदला-बदली|(अंतर्बदल|आपस में)/) && has(/समीकरण|मान/)) return 'MO';
  if (has(/का अर्थ|के रूप में|निरूपित|दर्शाता/) && has(/समीकरण|का मान|व्यंजक/) && has(/[+÷×−\-x*]/)) return 'MS';
  if (has(/समीकरण/)) return 'MO';
  if (has(/कूट|कोड/)) return has(/[‘'"“][A-Za-z]+(\s+[A-Za-z]+)+[’'"”]/) ? 'CW' : 'CL';
  const line = has(/\((बाएँ|बाएं|बायाँ|बायां|बाए|बाईं|बाएँ ओर|बाएं ओर)\s*\)/);
  if (has(/शब्द/) && has(/(वर्णमाला|वर्णानु)/) && has(/व्यवस्थित/)) return 'AO';
  if (has(/स्वर|व्यंजन/) && has(/बदल/) || (has(/शब्द/) && has(/(अगले|पिछले|ठीक बाद|ठीक पहले).*(अक्षर).*बदल|अक्षर को.*बदल/))) return 'VC';
  if (has(/शब्द/) && has(/(के बीच).*(कितने अक्षर)|कितने अक्षर.*बीच/)) return 'WG';
  if (has(/संख्या/) && has(/(विषम|सम|प्रत्येक) अंक/) && has(/जोड़|घटा/) && !line) return 'DN';
  if (has(/(आरोही|अवरोही|बढ़ते|घटते) क्रम|आरोही|अवरोही/) && has(/अंक/) && !line) return 'DO';
  if (has(/शब्द/) && has(/सार्थक/)) return 'WF';
  if (line || has(/शृंखला का संदर्भ|श्रृंखला का संदर्भ/)) return has(/हटा|छोड़|के बीच|(बाएं|बाएँ|दाएं|दाएँ|बाईं|दाईं)( ओर)?( से| छोर से)?[^?]{0,60}(वां|वीं|वाँ|तीसरा|चौथा|पाँचवा|पांचवा|दूसरा|पहला|दसवां|स्थान)/) && !has(/कितन[ेी]/) ? 'RS' : 'CS';
  if (has(/शृंखला|श्रृंखला|श्रंृखला|अनुक्रम|प्रश्न.?चि(ह्न|न्ह).*\?/) && !has(/संबंध/)) {
    if (/[A-Z]/.test(opts)) return /\d/.test(opts) ? 'LX' : 'LS';
    return 'NS';
  }
  if (has(/संबंध|संबद्ध|संबंधित|युग्म|समुच्चय|सेट|त्रिक|पैटर्न|तर्क/)) {
    const letters = /[A-Z]{2,}/.test(opts), digits = /\d/.test(opts);
    if (letters && digits) return 'LN';
    if (letters) {
      const groups = [...t.matchAll(/([A-Z]{3,})\s*[:\-–,]\s*([A-Z]{3,})/g)], same = g => [...g[1]].sort().join() === [...g[2]].sort().join();
      return groups.length && groups.every(same) ? 'LB' : 'LA';
    }
    return has(/समुच्चय|सेट|युग्म|त्रिक/) ? 'NP' : 'NA';
  }
  if (has(/पंक्ति|बैठ/) && has(/[A-Z],? /) && (t.match(/ बैठ/g) || []).length > 2) return 'RW';
  if (has(/नीचे से|ऊपर से|शीर्ष से|छोर से/) && has(/कक्षा|पंक्ति|कतार/) && (t.match(/\b[A-Z]\b/g) || []).length < 7) return 'RK';
  if (has(/कक्षा|पंक्ति|रैंक|स्थान पर/) && has(/\d+\s*(वें|वीं|वां|वाँ|वे)|व्यक्ति|विद्यार्थी/)) return (t.match(/\b[A-Z]\b/g) || []).length > 6 ? 'RW' : 'RK';
  if (has(/बैठ/)) return 'RW';
  return '?';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wrong = {}; let all = 0, ok = 0;
  for (const f of fs.readdirSync('labels').filter(f => /^2026-08.*txt$/.test(f))) {
    const paper = JSON.parse(fs.readFileSync(`work/${f.replace('txt', 'json')}`));
    for (const line of fs.readFileSync(`labels/${f}`, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#')) {
      const [n, code] = line.split('|'), q = paper.questions[n - 1];
      if (q.subject !== 'Reasoning') continue;
      const got = classifyReasoning(q); all++;
      if (got === code) ok++; else (wrong[`${code} -> ${got}`] ??= []).push(`${q.id} ${q.question.slice(0, 130)} [${q.options.join('/').slice(0, 60)}]`);
    }
  }
  console.log(`${ok} of ${all} right`);
  for (const [k, l] of Object.entries(wrong).sort((a, b) => b[1].length - a[1].length)) console.log(k, l.length, '\n   ', l.slice(0, 2).join('\n    '));
}
