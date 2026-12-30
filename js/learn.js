// Lessons for the Reasoning chapters, in the order to learn them. Every text is [English, Hindi].
// mind: the first thought; remember: charts, tables and rules; types: steps for each question type and a solved example (question id).
// build.mjs checks that every Reasoning question type has steps here and that every example exists.
const both = s => [s, s];

export const howToLearn = [
  ['Read "Think first". It tells you what the question really wants.', '"पहले यह सोचें" पढ़ें। इससे पता चलता है कि प्रश्न असल में क्या चाहता है।'],
  ['Learn "Remember this" by writing it from memory once a day until you make no mistake.', '"यह याद रखें" को रोज़ एक बार बिना देखे लिखें, जब तक कोई गलती न हो।'],
  ['Take one question type. Read its steps, then open the solved example.', 'एक प्रकार लें। उसके चरण पढ़ें, फिर हल किया हुआ उदाहरण खोलें।'],
  ['Do 5 questions of that type slowly with a pen. Then do 10 more using only the steps in your mind.', 'उसी प्रकार के 5 प्रश्न पेन से धीरे-धीरे करें। फिर 10 प्रश्न केवल मन में चरण सोचकर करें।'],
  ['Got one wrong? Find which step went wrong, and mark the question Revisit.', 'गलत हुआ? देखें कि कौन-सा चरण गलत हुआ, और प्रश्न पर "दोबारा देखें" लगाएँ।'],
];

export const memoryList = [
  ['Alphabet: the number of every letter, A = 1 to Z = 26', 'वर्णमाला: हर अक्षर की संख्या, A = 1 से Z = 26', 'Alphabet and Word Test'],
  ['Squares up to 20 and cubes up to 10', '20 तक के वर्ग और 10 तक के घन', 'Analogy'],
  ['Order of signs: ÷ and × first, then + and −', 'चिह्नों का क्रम: पहले ÷ और ×, फिर + और −', 'Mathematical Operations'],
  ['Three ranking formulas', 'रैंकिंग के तीन सूत्र', 'Ranking and Order'],
  ['Family tree signs: □ man, ○ woman, = married', 'परिवार के चित्र के चिह्न: □ पुरुष, ○ महिला, = पति-पत्नी', 'Blood Relations'],
  ['Compass, and what a right or left turn does', 'दिशाएँ, और दाएँ या बाएँ मुड़ने पर क्या होता है', 'Direction Sense'],
  ['Four statement pairs that give a sure conclusion', 'कथनों के चार जोड़े जिनसे पक्का निष्कर्ष निकलता है', 'Syllogism'],
  ['Round table facing the centre: left = clockwise', 'गोल मेज़, केंद्र की ओर मुख: बाएँ = घड़ी की दिशा', 'Seating and Arrangement'],
];

export const lessons = [
  {
    chapter: 'Alphabet and Word Test',
    mind: ['Do not rewrite everything. Find what is asked (a count, a place or one digit) and look only at that.', 'सब कुछ दोबारा न लिखें। देखें कि क्या पूछा है (गिनती, स्थान या एक अंक) और केवल उसी को देखें।'],
    remember: [
      { chart: 'alphabet' },
      ['Learn the stops first: E 5, J 10, O 15, T 20, Y 25 (say "EJOTY"). Any other letter is 1 or 2 steps from a stop: R = T − 2 = 18.', 'पहले ये पड़ाव याद करें: E 5, J 10, O 15, T 20, Y 25 ("EJOTY" बोलें)। बाकी हर अक्षर किसी पड़ाव से 1 या 2 कदम दूर है: R = T − 2 = 18।'],
      ['Vowels: A, E, I, O, U. All other letters are consonants.', 'स्वर: A, E, I, O, U। बाकी सभी अक्षर व्यंजन हैं।'],
      { table: [[['Change', 'बदलाव'], ['Consonants that become vowels', 'जो व्यंजन स्वर बन जाते हैं']], [['Previous letter (−1)', 'ठीक पहले वाला अक्षर (−1)'], both('B, F, J, P, V')], [['Next letter (+1)', 'ठीक बाद वाला अक्षर (+1)'], both('D, H, N, T, Z')]] },
      ['A vowel moved by 1 is never a vowel again.', 'स्वर को 1 आगे या पीछे करने पर वह कभी स्वर नहीं रहता।'],
    ],
    types: {
      'Count in a letter or symbol series': { example: '2026-08-03-s1-q75', steps: [
        ['Turn the condition into a 3-item pattern. "A symbol with a letter just before and a number just after" = letter – symbol – number.', 'शर्त को 3 चीज़ों के क्रम में बदलें। "प्रतीक जिसके ठीक पहले अक्षर और ठीक बाद में संख्या" = अक्षर – प्रतीक – संख्या।'],
        ['Slide from left to right and stop only at the middle item.', 'बाएँ से दाएँ चलें और केवल बीच वाली चीज़ पर रुकें।'],
        ['Check its two neighbours, and count only full matches.', 'उसके दोनों पड़ोसी देखें और केवल पूरा मेल गिनें।']] },
      'Replace vowels and consonants': { example: '2026-08-10-s1-q65', steps: [
        ['Note the change for vowels and for consonants, such as vowel +1, consonant −1.', 'स्वर और व्यंजन का बदलाव लिखें, जैसे स्वर +1, व्यंजन −1।'],
        ['If it asks about vowels in the new word, use the table above. You need not write the new words.', 'अगर नए शब्द के स्वर पूछे हैं, तो ऊपर की तालिका देखें। नए शब्द लिखने की ज़रूरत नहीं।'],
        ['If it asks about repeated letters, write the new word once and compare.', 'अगर दोहराए गए अक्षर पूछे हैं, तो नया शब्द एक बार लिखकर मिलाएँ।']] },
      'Letters in alphabetical order': { example: '2026-08-03-s1-q55', steps: [
        ['Write the word. Under it write the same letters from A to Z.', 'शब्द लिखें। उसके नीचे वही अक्षर A से Z के क्रम में लिखें।'],
        ['Compare the two lines, one column at a time.', 'दोनों पंक्तियों को एक-एक स्थान पर मिलाएँ।'],
        ['Count the columns where both letters are the same.', 'जहाँ दोनों अक्षर एक जैसे हैं, वे स्थान गिनें।']] },
      'Position in a letter or symbol series': { example: '2026-08-03-s2-q79', steps: [
        ['See which items are removed, and which end you count from.', 'देखें कि क्या हटाना है, और किस छोर से गिनना है।'],
        ['Do not write a new series. Count from that end and skip the removed items.', 'नई श्रृंखला न लिखें। उस छोर से गिनें और हटाई गई चीज़ें छोड़ते जाएँ।'],
        ['Stop at the number asked.', 'पूछे गए स्थान पर रुक जाएँ।']] },
      'Change the digits of a number': { example: '2026-08-03-s1-q70', steps: [
        ['Write the rule: odd digits change by this, even digits by that.', 'नियम लिखें: विषम अंक में इतना, सम अंक में इतना बदलाव।'],
        ['If only two digits are asked, change only those two.', 'अगर केवल दो अंक पूछे हैं, तो केवल वही दो बदलें।'],
        ['Decide odd or even from the old digit, not the new one.', 'सम या विषम पुराने अंक से तय करें, नए से नहीं।']] },
      'Five three-digit numbers': { example: '2026-08-03-s2-q66', steps: [
        ['Find the numbers asked for. For largest or smallest, compare the first digits.', 'पूछी गई संख्याएँ खोजें। सबसे बड़ी या छोटी के लिए पहला अंक मिलाएँ।'],
        ['Circle only the digit asked in each number.', 'हर संख्या में केवल पूछा गया अंक घेरें।'],
        ['Add or subtract them.', 'उन्हें जोड़ें या घटाएँ।']] },
      'Letters between words': { example: '2026-08-06-s3-q77', steps: [
        ['Find the two letters. Check left or right carefully for each word.', 'दोनों अक्षर खोजें। हर शब्द के लिए बाएँ या दाएँ ध्यान से देखें।'],
        ['Write their numbers.', 'उनकी संख्या लिखें।'],
        ['Letters between = difference − 1.', 'बीच के अक्षर = अंतर − 1।']] },
      'Digits in order': { example: '2026-08-03-s2-q53', steps: [
        ['Smallest to largest: the 3rd from the left is the 3rd smallest digit.', 'आरोही क्रम में बाएँ से तीसरा = तीसरा सबसे छोटा अंक।'],
        ['The 3rd from the right is the 3rd largest digit. Pick these without sorting everything.', 'दाएँ से तीसरा = तीसरा सबसे बड़ा अंक। पूरा क्रम लिखे बिना इन्हें चुनें।'],
        ['A digit that comes twice is counted twice.', 'जो अंक दो बार आया है, उसे दो बार गिनें।']] },
      'Word formation': { example: '2026-08-04-s2-q60', steps: [
        ['Separate the vowels, then try common beginnings and endings.', 'स्वर अलग करें, फिर आम शुरुआत और अंत आज़माएँ।'],
        ['It came only once, so do not spend much time on it.', 'यह केवल एक बार आया है, इसलिए इस पर ज़्यादा समय न दें।']] },
    },
    mistakes: [
      ['Mixing up "from the left" and "from the right". Underline it first.', '"बाएँ से" और "दाएँ से" में गड़बड़ी। पहले इसे रेखांकित करें।'],
      ['Forgetting the −1 when counting letters between.', 'बीच के अक्षर गिनते समय −1 भूल जाना।'],
    ],
    ready: ['you can say the number of any letter in about 2 seconds.', 'आप किसी भी अक्षर की संख्या लगभग 2 सेकंड में बता सकें।'],
  },
  {
    chapter: 'Analogy',
    mind: ['The same change happens in every pair. Find the change in the given pair, then find the option with the same change.', 'हर जोड़े में एक ही बदलाव होता है। दिए गए जोड़े का बदलाव खोजें, फिर उसी बदलाव वाला विकल्प चुनें।'],
    remember: [
      ['Letter numbers from the alphabet lesson.', 'वर्णमाला वाले पाठ की अक्षर संख्याएँ।'],
      ['After Z comes A again: X + 4 = B (24 + 4 = 28, 28 − 26 = 2).', 'Z के बाद फिर A आता है: X + 4 = B (24 + 4 = 28, 28 − 26 = 2)।'],
      { chart: 'powers' },
    ],
    types: {
      'Letter-group analogy': { example: '2026-08-03-s1-q57', steps: [
        ['Compare 1st letter with 1st letter, 2nd with 2nd. Write the change, such as +8.', 'पहले अक्षर को पहले से, दूसरे को दूसरे से मिलाएँ। बदलाव लिखें, जैसे +8।'],
        ['Test one letter in all four options and cross out the wrong ones.', 'चारों विकल्पों में एक ही अक्षर जाँचें और गलत विकल्प काटें।'],
        ['If two options are left, test the next letter.', 'दो विकल्प बचें तो अगला अक्षर जाँचें।']] },
      'Number analogy': { example: '2026-08-03-s1-q51', steps: [
        ['See the size of the jump. A small jump: try + or −. A big jump: try ×, then add or subtract a little (× 3 + 1 is common).', 'उछाल कितना बड़ा है, देखें। छोटा उछाल: + या − आज़माएँ। बड़ा उछाल: × करके थोड़ा जोड़ें या घटाएँ (× 3 + 1 आम है)।'],
        ['A very big jump: try a square or a cube.', 'बहुत बड़ा उछाल: वर्ग या घन आज़माएँ।'],
        ['The rule must fit both given pairs. Only then use it on the third number.', 'नियम दोनों दिए गए जोड़ों पर सही बैठना चाहिए। तभी तीसरी संख्या पर लगाएँ।']] },
      'Matching number sets': { example: '2026-08-03-s2-q72', steps: [
        ['Find the easiest step in the first set, such as +8 between the last two numbers.', 'पहले समूह का सबसे आसान चरण खोजें, जैसे आखिरी दो संख्याओं के बीच +8।'],
        ['Test only that step in every option.', 'हर विकल्प में केवल वही चरण जाँचें।'],
        ['If more than one is left, test the next step.', 'एक से ज़्यादा बचें तो अगला चरण जाँचें।']] },
      'Rearranged letters': { example: '2026-08-03-s1-q56', steps: [
        ['The letters are the same, only their places change. Number them 1, 2, 3, 4.', 'अक्षर वही रहते हैं, केवल स्थान बदलते हैं। उन्हें 1, 2, 3, 4 लिखें।'],
        ['Write the new order, such as 2, 1, 3, 4.', 'नया क्रम लिखें, जैसे 2, 1, 3, 4।'],
        ['Use this order on each option.', 'यही क्रम हर विकल्प पर लगाएँ।']] },
      'Letter-number analogy': { example: '2026-08-04-s2-q80', steps: [
        ['Look at the number first. It is quicker than the letters.', 'पहले संख्या देखें। यह अक्षरों से जल्दी होती है।'],
        ['If two options have that number, check one letter.', 'दो विकल्पों में वही संख्या हो तो एक अक्षर जाँचें।']] },
    },
    mistakes: [
      ['Accepting a rule after checking only one pair.', 'केवल एक जोड़ा जाँचकर नियम मान लेना।'],
      ['Splitting a number into digits. If the question says not to break the number, use the whole number.', 'संख्या को अंकों में तोड़ना। प्रश्न मना करे तो पूरी संख्या पर ही काम करें।'],
    ],
    ready: ['you can write the change between two letter groups without counting on your fingers.', 'आप उँगलियों पर गिने बिना दो अक्षर-समूहों का बदलाव लिख सकें।'],
  },
  {
    chapter: 'Series',
    mind: ['Something changes in a fixed way at every step. Look at the gap, not at the numbers or letters.', 'हर कदम पर कुछ तय तरीके से बदलता है। संख्या या अक्षर नहीं, उनके बीच का अंतर देखें।'],
    remember: [
      ['Letter numbers, and Z goes back to A.', 'अक्षरों की संख्याएँ, और Z के बाद फिर A।'],
      { table: [[['Differences look like', 'अंतर ऐसे दिखें'], ['Pattern', 'पैटर्न']], [both('18, 18, 18'), ['The same every time', 'हर बार एक समान']], [both('7, 14, 21, 28'), ['Growing by a fixed number', 'तय संख्या से बढ़ते हुए']], [both('28, 14, 28, 14'), ['Two differences taking turns', 'दो अंतर बारी-बारी से']], [both('4, 9, 16, 25'), ['Squares', 'वर्ग संख्याएँ']]] },
    ],
    types: {
      'Letter series': { example: '2026-08-03-s1-q71', steps: [
        ['Follow only the 1st letter of each group: D, I, N, S = +5 each time.', 'हर समूह का केवल पहला अक्षर देखें: D, I, N, S = हर बार +5।'],
        ['Find the next one, and cross out the options that do not have it.', 'अगला अक्षर निकालें और जिन विकल्पों में वह नहीं है, उन्हें काटें।'],
        ['Still two left? Follow the 2nd letter in the same way.', 'अब भी दो बचे? दूसरा अक्षर इसी तरह देखें।']] },
      'Letter-number series': { example: '2025-12-01-s1-q74', steps: [
        ['Look only at the numbers first: 38, 42, 46 = +4, so the next is 50.', 'पहले केवल संख्याएँ देखें: 38, 42, 46 = +4, तो अगली 50।'],
        ['Cross out the options with another number.', 'जिन विकल्पों में दूसरी संख्या है, उन्हें काटें।'],
        ['Still two left? Follow the one letter in which they differ.', 'अब भी दो बचे? जिस अक्षर में वे अलग हैं, केवल वही अक्षर देखें।']] },
      'Number series': { example: '2026-08-03-s1-q58', steps: [
        ['Write the difference between neighbours.', 'पास-पास की संख्याओं का अंतर लिखें।'],
        ['Match it with the table above.', 'उसे ऊपर की तालिका से मिलाएँ।'],
        ['Add the next difference to the last number.', 'अगला अंतर आखिरी संख्या में जोड़ें।'],
        ['Differences make no sense? Try ×, or two series mixed together.', 'अंतर से कुछ न मिले? × आज़माएँ, या दो मिली हुई श्रृंखलाएँ देखें।']] },
    },
    mistakes: [
      ['Finding the next difference, but forgetting to add it to the last number.', 'अगला अंतर निकालकर उसे आखिरी संख्या में जोड़ना भूल जाना।'],
      ['Checking only the first two gaps. Check at least three.', 'केवल पहले दो अंतर देखना। कम से कम तीन देखें।'],
    ],
    ready: ['you see the gap before you see the numbers.', 'संख्या से पहले आपको अंतर दिखने लगे।'],
  },
  {
    chapter: 'Classification',
    mind: ['Three options have the same gap and one is different. Find the gap in each option.', 'तीन विकल्पों में एक जैसा अंतर है और एक अलग है। हर विकल्प का अंतर निकालें।'],
    remember: [
      ['Letter numbers from the alphabet lesson. Nothing new to learn here.', 'वर्णमाला वाले पाठ की अक्षर संख्याएँ। यहाँ नया कुछ याद नहीं करना।'],
      ['The question itself says it is not about vowels and consonants or the place of the letters. So look only at the gap.', 'प्रश्न में लिखा होता है कि बात स्वर-व्यंजन या उनके स्थान की नहीं है। इसलिए केवल अंतर देखें।'],
    ],
    types: {
      'Odd letter group': { example: '2026-08-03-s1-q59', steps: [
        ['Take one gap only, such as 1st to 2nd letter, and find it in all four options.', 'केवल एक अंतर लें, जैसे पहले से दूसरे अक्षर का, और चारों विकल्पों में निकालें।'],
        ['Three are the same and one is different: that one is the answer.', 'तीन समान और एक अलग: वही उत्तर है।'],
        ['All four the same? Move to the next gap.', 'चारों समान हैं? अगला अंतर देखें।']] },
    },
    mistakes: [
      ['Choosing after two options. You need to see three that are the same.', 'दो विकल्प देखकर चुन लेना। तीन समान विकल्प दिखने चाहिए।'],
      ['Missing Z to A: from Y to B is +3, not −23.', 'Z से A को भूलना: Y से B तक +3 है, −23 नहीं।'],
    ],
    ready: ['you can find the odd one by checking only one or two gaps.', 'आप केवल एक या दो अंतर देखकर अलग विकल्प खोज सकें।'],
  },
  {
    chapter: 'Mathematical Operations',
    mind: ['It is an ordinary sum with the wrong signs. First correct the signs, only then calculate.', 'यह साधारण सवाल है, बस चिह्न बदले हुए हैं। पहले चिह्न ठीक करें, तभी हल करें।'],
    remember: [
      ['Order: ÷ and × first, from left to right. Then + and −, from left to right.', 'क्रम: पहले ÷ और ×, बाएँ से दाएँ। फिर + और −, बाएँ से दाएँ।'],
      ['Often the last digit is enough to pick the option.', 'अक्सर विकल्प चुनने के लिए आखिरी अंक ही काफ़ी होता है।'],
    ],
    types: {
      'Symbols with new meanings': { example: '2026-08-03-s2-q74', steps: [
        ['Write the new sign above each old sign.', 'हर पुराने चिह्न के ऊपर नया चिह्न लिखें।'],
        ['Read the sum again with only the new signs.', 'केवल नए चिह्नों के साथ सवाल दोबारा पढ़ें।'],
        ['Do ÷ and ×, then + and −.', 'पहले ÷ और ×, फिर + और − करें।']] },
      'Interchanged signs': { example: '2026-08-03-s1-q79', steps: [
        ['"+ and − are interchanged" means every + becomes − and every − becomes +.', '"+ और − आपस में बदले" यानी हर + अब − है और हर − अब + है।'],
        ['Change all the signs in one go. The numbers do not move.', 'सारे चिह्न एक साथ बदलें। संख्याएँ अपनी जगह रहती हैं।'],
        ['Then solve in the normal order.', 'फिर सामान्य क्रम से हल करें।']] },
    },
    mistakes: [
      ['Changing a sign twice. Write the new signs once, then do not look at the old ones.', 'एक चिह्न को दो बार बदल देना। नए चिह्न एक बार लिखें, फिर पुराने न देखें।'],
      ['Working only from left to right and doing + before ×.', 'सीधे बाएँ से दाएँ चलकर × से पहले + कर देना।'],
    ],
    ready: ['you get 10 in a row right. This chapter should never lose you a mark.', 'लगातार 10 सही हों। इस अध्याय में एक भी अंक नहीं छूटना चाहिए।'],
  },
  {
    chapter: 'Coding and Decoding',
    mind: ['Compare two codes. What is in both sides matches, and what is new matches what is new.', 'दो कूटों की तुलना करें। जो दोनों में है उसका कूट भी दोनों में होगा, और जो नया है उसका कूट भी नया होगा।'],
    remember: [
      ['The order inside a code is usually mixed. Do not match 1st letter with 1st digit.', 'कूट में क्रम अक्सर मिला-जुला होता है। पहले अक्षर को पहले अंक से न मिलाएँ।'],
    ],
    types: {
      'Common letters in two codes': { example: '2026-08-03-s1-q64', steps: [
        ['See if the letter asked is in both words or in only one.', 'देखें कि पूछा गया अक्षर दोनों शब्दों में है या केवल एक में।'],
        ['Only in one word: cross out the digits found in both codes. The digit left is the answer.', 'केवल एक में: दोनों कूटों में आए अंक काटें। बचा हुआ अंक उत्तर है।'],
        ['In both words: its digit must also be in both codes.', 'दोनों में: उसका अंक भी दोनों कूटों में होगा।']] },
      'Common words in two codes': { example: '2026-08-04-s1-q73', steps: [
        ['Find the word that is in both sentences.', 'दोनों वाक्यों में आया शब्द खोजें।'],
        ['Find the code that is in both. They match.', 'दोनों में आया कूट खोजें। यही जोड़ी है।'],
        ['You can ignore everything else.', 'बाकी सब छोड़ दें।']] },
    },
    mistakes: [
      ['Trying to find a letter-shift rule. These questions need only comparing.', 'अक्षरों को आगे-पीछे करने का नियम खोजना। यहाँ केवल तुलना करनी है।'],
    ],
    ready: ['you can answer without writing anything.', 'आप बिना कुछ लिखे उत्तर दे सकें।'],
  },
  {
    chapter: 'Ranking and Order',
    mind: ['Imagine one line of people. Mark the place from the left or the right, then use a formula.', 'मन में लोगों की एक पंक्ति बनाएँ। बाएँ या दाएँ से स्थान लगाएँ, फिर सूत्र लगाएँ।'],
    remember: [
      { table: [[['To find', 'क्या निकालना है'], ['Formula', 'सूत्र']],
        [['Total (same person from both ends)', 'कुल (एक ही व्यक्ति दोनों छोर से)'], ['Left rank + right rank − 1', 'बाएँ से स्थान + दाएँ से स्थान − 1']],
        [['Rank from the other end', 'दूसरे छोर से स्थान'], ['Total − rank + 1', 'कुल − स्थान + 1']],
        [['People between two persons, when they do not cross', 'दो व्यक्तियों के बीच के लोग, जब स्थान एक-दूसरे को पार न करें'], ['Total − (left rank of one + right rank of the other)', 'कुल − (एक का बाएँ से स्थान + दूसरे का दाएँ से स्थान)']]] },
    ],
    types: {
      'Position in a row or class': { example: '2026-08-13-s3-q73', steps: [
        ['Is it about one person or two?', 'बात एक व्यक्ति की है या दो की?'],
        ['One person: use the total or the other-end formula.', 'एक व्यक्ति: कुल या दूसरे छोर वाला सूत्र लगाएँ।'],
        ['Two persons: change both ranks to the same end first. People between = difference − 1.', 'दो व्यक्ति: पहले दोनों स्थान एक ही छोर से करें। बीच के लोग = अंतर − 1।'],
        ['Moving to the left makes the rank from the left smaller.', 'बाईं ओर जाने पर बाएँ से स्थान घटता है।']] },
    },
    mistakes: [
      ['Forgetting the −1. The person is counted from both ends, so take one away.', '−1 भूल जाना। व्यक्ति दोनों छोर से गिना गया है, इसलिए एक घटाएँ।'],
      ['Subtracting two ranks counted from different ends.', 'अलग-अलग छोर से गिने स्थानों को सीधे घटा देना।'],
    ],
    ready: ['you can explain why the −1 is there, using 5 coins in a row.', 'आप 5 सिक्के रखकर समझा सकें कि −1 क्यों है।'],
  },
  {
    chapter: 'Blood Relations',
    mind: ['Never solve it by reading. Draw a small tree: parents above, children below, husband and wife side by side.', 'केवल पढ़कर हल न करें। छोटा-सा चित्र बनाएँ: माता-पिता ऊपर, बच्चे नीचे, पति-पत्नी साथ-साथ।'],
    remember: [
      { table: [[['Sign', 'चिह्न'], ['Meaning', 'अर्थ']], [both('□'), ['Man', 'पुरुष']], [both('○'), ['Woman', 'महिला']], [both('='), ['Husband and wife', 'पति-पत्नी']], [both('- -'), ['Brother or sister', 'भाई-बहन']], [both('|'), ['Parent above, child below', 'ऊपर माता-पिता, नीचे संतान']]] },
      { table: [[['The question says', 'प्रश्न में'], ['In daily words', 'आम बोलचाल में']],
        [["Father's father / father's mother", 'पिता का पिता / पिता की माता'], ['Grandfather / grandmother', 'दादा / दादी']],
        [["Mother's father / mother's mother", 'माता का पिता / माता की माता'], ['Grandfather / grandmother', 'नाना / नानी']],
        [["Mother's brother / mother's sister", 'माता का भाई / माता की बहन'], ['Uncle / aunt', 'मामा / मौसी']],
        [["Father's brother / father's sister", 'पिता का भाई / पिता की बहन'], ['Uncle / aunt', 'चाचा या ताऊ / बुआ']],
        [["Wife's father / wife's mother", 'पत्नी का पिता / पत्नी की माता'], ['Father-in-law / mother-in-law', 'ससुर / सास']],
        [["Wife's brother / wife's sister", 'पत्नी का भाई / पत्नी की बहन'], ['Brother-in-law / sister-in-law', 'साला / साली']]] },
    ],
    types: {
      'Coded relations': { example: '2026-08-03-s1-q77', steps: [
        ['Write the meaning of each sign in one word, such as # son, % brother. The signs change in every question, so do not memorise them.', 'हर चिह्न का अर्थ एक शब्द में लिखें, जैसे # पुत्र, % भाई। हर प्रश्न में चिह्नों के अर्थ बदलते हैं, इसलिए इन्हें याद न करें।'],
        ['Take two letters at a time from the left and add them to the tree.', 'बाएँ से दो-दो अक्षर लें और चित्र में जोड़ते जाएँ।'],
        ['"A # B" always tells what A is to B. So it gives the gender of A, not of B.', '"A # B" हमेशा बताता है कि A, B का क्या है। इसलिए इससे A का लिंग पता चलता है, B का नहीं।'],
        ['For "how is S related to U", start at U and walk to S on the tree.', '"S का U से क्या संबंध है" के लिए चित्र में U से शुरू करके S तक जाएँ।'],
        ['Use the gender of S to cross out options at once.', 'S के लिंग से गलत विकल्प तुरंत काटें।']] },
      'Family statements': { example: '2026-08-12-s3-q57', steps: [
        ['Start with the husband and wife, or a parent and child.', 'पति-पत्नी या माता-पिता और संतान से शुरू करें।'],
        ['Add one sentence at a time.', 'एक-एक वाक्य जोड़ते जाएँ।'],
        ['Then walk from the second person to the first, as above.', 'फिर ऊपर की तरह दूसरे व्यक्ति से पहले तक जाएँ।']] },
    },
    mistakes: [
      ['Answering backwards: telling what U is to S.', 'उल्टा उत्तर देना: यह बता देना कि U, S का क्या है।'],
      ['Guessing man or woman from a letter or a name. Use only what the statement says.', 'अक्षर या नाम से पुरुष या महिला मान लेना। केवल कथन में लिखा मानें।'],
    ],
    ready: ['you draw the tree while reading, with no second reading.', 'आप पढ़ते-पढ़ते ही चित्र बना लें, दोबारा पढ़ना न पड़े।'],
  },
  {
    chapter: 'Direction Sense',
    mind: ['North is always up on your paper. Draw each walk as an arrow, then see how far the end is from the start.', 'कागज़ पर उत्तर हमेशा ऊपर है। हर चाल को तीर से बनाएँ, फिर देखें कि अंत शुरुआत से कितना दूर है।'],
    remember: [
      { chart: 'compass' },
      { table: [[['Facing', 'मुख'], ['Turn right', 'दाएँ मुड़ें'], ['Turn left', 'बाएँ मुड़ें']], [['North', 'उत्तर'], ['East', 'पूर्व'], ['West', 'पश्चिम']], [['East', 'पूर्व'], ['South', 'दक्षिण'], ['North', 'उत्तर']], [['South', 'दक्षिण'], ['West', 'पश्चिम'], ['East', 'पूर्व']], [['West', 'पश्चिम'], ['North', 'उत्तर'], ['South', 'दक्षिण']]] },
      ['Memory line: right turns go clockwise, N → E → S → W.', 'याद रखने का तरीका: दाएँ मुड़ना घड़ी की दिशा में है, उत्तर → पूर्व → दक्षिण → पश्चिम।'],
    ],
    types: {
      'Shortest distance': { example: '2026-08-11-s2-q75', steps: [
        ['Write the direction and distance of each part: West 4, North 6, West 10, South 6.', 'हर हिस्से की दिशा और दूरी लिखें: पश्चिम 4, उत्तर 6, पश्चिम 10, दक्षिण 6।'],
        ['Take North minus South, and East minus West.', 'उत्तर में से दक्षिण, और पूर्व में से पश्चिम घटाएँ।'],
        ['In all 38 such questions of 2026 one of them became 0, and the other was the answer.', '2026 के ऐसे सभी 38 प्रश्नों में एक 0 हो गया, और दूसरा ही उत्तर था।'],
        ['If neither is 0, use √(a² + b²).', 'अगर कोई भी 0 न हो, तो √(a² + b²) लगाएँ।']] },
      'Positions of places': { example: '2026-08-13-s2-q72', steps: [
        ['Put the first place in the middle of the page and add one place at a time.', 'पहला स्थान पन्ने के बीच में रखें और एक-एक स्थान जोड़ें।'],
        ['"P with respect to Q" means: stand at Q and look towards P.', '"Q के सापेक्ष P" का मतलब: Q पर खड़े होकर P की ओर देखें।']] },
      'Final direction': { example: '2026-08-03-s2-q56', steps: [
        ['Forget the distances. Follow only the turns, using the table.', 'दूरियाँ छोड़ दें। तालिका से केवल मोड़ देखें।'],
        ['One right turn and one left turn cancel each other.', 'एक दायाँ और एक बायाँ मोड़ एक-दूसरे को काट देते हैं।']] },
    },
    mistakes: [
      ['Turning by your own right hand when the person faces South. On paper, their right is West.', 'व्यक्ति का मुख दक्षिण हो और अपने दाएँ हाथ से मोड़ देना। कागज़ पर उसका दायाँ पश्चिम है।'],
      ['Adding all the distances. The question wants the shortest distance, not the walk.', 'सारी दूरियाँ जोड़ देना। प्रश्न न्यूनतम दूरी पूछता है, चली गई दूरी नहीं।'],
    ],
    ready: ['you can say the new direction after 4 turns without drawing.', 'आप बिना चित्र के 4 मोड़ के बाद की दिशा बता सकें।'],
  },
  {
    chapter: 'Syllogism',
    mind: ['Forget real life. Believe only the two statements, and accept a conclusion only if it is always true.', 'असली दुनिया भूल जाएँ। केवल दो कथन सच मानें, और वही निष्कर्ष लें जो हर हाल में सही हो।'],
    remember: [
      { table: [[['Statements', 'कथन'], ['Sure conclusion', 'पक्का निष्कर्ष']],
        [['All A are B + all B are C', 'सभी A, B हैं + सभी B, C हैं'], ['All A are C', 'सभी A, C हैं']],
        [['All A are B + no B is C', 'सभी A, B हैं + कोई B, C नहीं'], ['No A is C', 'कोई A, C नहीं']],
        [['Some A are B + all B are C', 'कुछ A, B हैं + सभी B, C हैं'], ['Some A are C', 'कुछ A, C हैं']],
        [['Some A are B + no B is C', 'कुछ A, B हैं + कोई B, C नहीं'], ['Some A are not C', 'कुछ A, C नहीं हैं']]] },
      { table: [[['One statement', 'एक कथन'], ['Turned around', 'उलटने पर']],
        [['All A are B', 'सभी A, B हैं'], ['Some B are A (not all)', 'कुछ B, A हैं (सभी नहीं)']],
        [['Some A are B', 'कुछ A, B हैं'], ['Some B are A', 'कुछ B, A हैं']],
        [['No A is B', 'कोई A, B नहीं'], ['No B is A', 'कोई B, A नहीं']]] },
      ['Some + some, or no + no, gives nothing about A and C.', 'कुछ + कुछ, या कोई नहीं + कोई नहीं से A और C के बारे में कुछ पक्का नहीं मिलता।'],
      ['Trap: "all A are B + some B are C" also gives nothing about A and C.', 'सावधान: "सभी A, B हैं + कुछ B, C हैं" से भी A और C के बारे में कुछ पक्का नहीं मिलता।'],
    ],
    types: {
      'Two statements, two conclusions': { example: '2026-08-03-s1-q62', steps: [
        ['Draw circles: all = one inside the other, some = overlapping, no = separate.', 'गोले बनाएँ: सभी = एक के अंदर दूसरा, कुछ = एक-दूसरे को काटते हुए, कोई नहीं = अलग-अलग।'],
        ['Test conclusion I. Can you draw the circles in another way that makes it false? Then it does not follow.', 'निष्कर्ष I जाँचें। क्या गोले दूसरी तरह बनाने पर वह गलत हो सकता है? तो वह अनुसरण नहीं करता।'],
        ['Test conclusion II in the same way, on its own.', 'निष्कर्ष II को भी इसी तरह अलग से जाँचें।'],
        ['Neither is sure, but one is "some" and the other is "no" about the same two things? Then "either I or II" can be right.', 'कोई पक्का नहीं, पर उन्हीं दो चीज़ों पर एक "कुछ" और दूसरा "कोई नहीं" है? तब "या तो I या II" सही हो सकता है।']] },
    },
    mistakes: [
      ['Turning "all A are B" into "all B are A".', '"सभी A, B हैं" को "सभी B, A हैं" मान लेना।'],
      ['Accepting a conclusion because it is true in real life.', 'असली दुनिया में सही लगने के कारण निष्कर्ष मान लेना।'],
    ],
    ready: ['you can write both tables from memory.', 'आप दोनों तालिकाएँ बिना देखे लिख सकें।'],
  },
  {
    chapter: 'Seating and Arrangement',
    mind: ['Draw empty places first. Start with the clue that has only one possible place, and use "maybe" clues last.', 'पहले खाली स्थान बनाएँ। उस संकेत से शुरू करें जिसकी एक ही जगह बनती है, और "शायद" वाले संकेत बाद में लगाएँ।'],
    remember: [
      { table: [[['The clue says', 'संकेत'], ['It means', 'मतलब']],
        [['Only 3 between A and B', 'A और B के बीच केवल 3'], ['Their places differ by 4', 'दोनों के स्थान का अंतर 4']],
        [['A is 3rd to the left of B', 'A, B के बाएँ तीसरे स्थान पर'], ['Their places differ by 3', 'दोनों के स्थान का अंतर 3']],
        [['Only 2 to the left of A', 'A के बाईं ओर केवल 2'], ['A is in place 3 from the left', 'A बाएँ से तीसरे स्थान पर']],
        [['Immediate neighbour', 'ठीक पड़ोस में'], ['Just next to it, on either side', 'बिल्कुल बगल में, किसी भी ओर']]] },
      ['Round table, facing the centre: left = clockwise, right = anticlockwise. Facing outward: the opposite.', 'गोल मेज़, केंद्र की ओर मुख: बाएँ = घड़ी की दिशा, दाएँ = उल्टी दिशा। बाहर की ओर मुख: इसका उल्टा।'],
      ['Row facing north: their left is your left on paper.', 'उत्तर की ओर मुख वाली पंक्ति: उनका बायाँ = कागज़ पर आपका बायाँ।'],
    ],
    types: {
      'Circular table': { example: '2026-08-11-s2-q78', steps: [
        ['Draw a circle with one mark for each person. Put any one person at the top.', 'गोला बनाएँ और हर व्यक्ति के लिए एक निशान लगाएँ। किसी एक को सबसे ऊपर रखें।'],
        ['Check where they face, then use left = clockwise (facing the centre).', 'मुख किस ओर है, देखें। फिर बाएँ = घड़ी की दिशा लगाएँ (केंद्र की ओर मुख)।'],
        ['Join clues that share a name, such as P and K, then P and Q.', 'जिन संकेतों में एक ही नाम है, उन्हें जोड़ें, जैसे P और K, फिर P और Q।'],
        ['"Counted from the left of A" means go clockwise from A.', '"A के बाएँ से गिनने पर" यानी A से घड़ी की दिशा में गिनें।']] },
      'Days of the week': { example: '2026-08-03-s2-q67', steps: [
        ['Write Mon to Sun in a line.', 'सोम से रवि तक एक पंक्ति में लिखें।'],
        ['Put the person with a fixed day first.', 'जिसका दिन तय है, उसे पहले रखें।'],
        ['For "2 between", move 3 days before or after. A side that falls outside the week is impossible.', '"बीच में 2" के लिए 3 दिन आगे या पीछे जाएँ। जो सप्ताह से बाहर जाए, वह संभव नहीं।']] },
      'Row arrangement': { example: '2026-08-03-s1-q52', steps: [
        ['Draw blanks: _ _ _ _ _ _', 'खाली स्थान बनाएँ: _ _ _ _ _ _'],
        ['Look for a big gap first. "4 between" in a row of 6 can only be the two ends.', 'पहले बड़ा अंतर देखें। 6 की पंक्ति में "बीच में 4" केवल दोनों छोर पर हो सकता है।'],
        ['Try both sides if needed, and drop the one that breaks a clue.', 'ज़रूरत हो तो दोनों ओर आज़माएँ, और जो किसी संकेत को तोड़े उसे छोड़ दें।']] },
      'Floors of a building': { example: '2026-08-03-s1-q65', steps: [
        ['Write the numbers from bottom to top. Floor 1 is the lowest.', 'संख्याएँ नीचे से ऊपर लिखें। तल 1 सबसे नीचे है।'],
        ['For "even floor but not the 4th", write the possible floors: 2 or 6.', '"सम तल, पर चौथा नहीं" के लिए संभव तल लिखें: 2 या 6।'],
        ['Test each one with the next clue.', 'हर एक को अगले संकेत से जाँचें।']] },
      'Boxes in a stack': { example: '2026-08-03-s1-q53', steps: [
        ['Write from top to bottom. "Only 3 above Y" means Y is 4th from the top.', 'ऊपर से नीचे लिखें। "Y के ऊपर केवल 3" यानी Y ऊपर से चौथा है।'],
        ['Then place the boxes linked to Y.', 'फिर Y से जुड़े डिब्बे रखें।'],
        ['The last box takes the place left empty.', 'आखिरी डिब्बा बची हुई जगह पर आता है।']] },
    },
    mistakes: [
      ['Taking "3 between" as a difference of 3. It is 4.', '"बीच में 3" को अंतर 3 मान लेना। अंतर 4 होता है।'],
      ['Reading left and right on a round table as in a row.', 'गोल मेज़ पर बायाँ-दायाँ पंक्ति की तरह पढ़ना।'],
      ['Solving everything. Stop as soon as the answer is known.', 'पूरा हल करते रहना। उत्तर मिलते ही रुक जाएँ।'],
    ],
    ready: ['your first drawing is right most of the time and needs no rubbing out.', 'आपका पहला चित्र ज़्यादातर सही हो और मिटाना न पड़े।'],
  },
  {
    chapter: 'Data Sufficiency',
    mind: ['The answer itself is not asked. Only decide: is the information enough?', 'उत्तर नहीं पूछा गया है। केवल यह तय करें: क्या जानकारी काफ़ी है?'],
    remember: [
      ['Check in this order: (I) alone, (II) alone, then both together.', 'इसी क्रम में जाँचें: केवल (I), केवल (II), फिर दोनों साथ।'],
      { table: [[['What you find', 'क्या मिला'], ['Answer', 'उत्तर']],
        [['One clear answer from (I) only', 'केवल (I) से एक पक्का उत्तर'], ['(I) alone is enough', 'केवल (I) पर्याप्त']],
        [['One clear answer from (II) only', 'केवल (II) से एक पक्का उत्तर'], ['(II) alone is enough', 'केवल (II) पर्याप्त']],
        [['Clear only after joining them', 'जोड़ने पर ही पक्का'], ['Both together are enough', 'दोनों साथ पर्याप्त']],
        [['Two answers are still possible', 'अब भी दो उत्तर संभव'], ['Not enough', 'पर्याप्त नहीं']]] },
    ],
    types: {
      'Question with two statements': { example: '2026-08-12-s1-q70', steps: [
        ['Write the statement as a chain: F < R and F > H becomes R > F > H.', 'कथन को कड़ी में लिखें: F < R और F > H यानी R > F > H।'],
        ['Is one person surely at the top (or bottom)? Check that nobody is missing from the chain.', 'क्या कोई एक पक्का सबसे ऊपर (या नीचे) है? देखें कि कड़ी में कोई छूटा तो नहीं।'],
        ['A missing name can go anywhere, so the statement is usually not enough.', 'छूटा हुआ नाम कहीं भी आ सकता है, इसलिए कथन अक्सर पर्याप्त नहीं होता।'],
        ['"Shorter than only one" fixes the 2nd place. Watch for such words.', '"केवल एक से छोटा" दूसरा स्थान तय कर देता है। ऐसे शब्दों पर ध्यान दें।'],
        ['About 1 in 4 is a seating question. Draw the places for (I), then a new drawing for (II).', 'लगभग 4 में से 1 प्रश्न बैठक का होता है। (I) का चित्र बनाएँ, फिर (II) का अलग चित्र।']] },
    },
    mistakes: [
      ['Using statement (I) while testing (II) alone. Cover (I) with your finger.', 'केवल (II) जाँचते समय (I) का उपयोग कर लेना। (I) को उँगली से ढक दें।'],
      ['Choosing "both together" when one alone was enough.', 'एक अकेला काफ़ी था, फिर भी "दोनों साथ" चुन लेना।'],
    ],
    ready: ['you can find the missing name in a chain at one look.', 'आप एक नज़र में कड़ी का छूटा हुआ नाम पकड़ सकें।'],
  },
];
