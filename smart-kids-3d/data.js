/* SMART KIDS 3D — lokal o‘quv mazmuni. Tashqi API yoki kaliti talab qilinmaydi. */
window.SK_DATA = (() => {
  const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const asOptions = (answer, distractors) => [String(answer), ...distractors.map(String)].filter((value, index, list) => list.indexOf(value) === index).slice(0, 4);
  const numeric = (prompt, answer, explanation, visual, level = 1) => {
    const value = Number(answer);
    const step = level > 2 ? 10 : level > 1 ? 5 : 1;
    const candidates = [value + step, value - step, value + step * 2, value - step * 2, value + 1, value - 1, value + 10, value - 10]
      .map(Number).filter(number => Number.isFinite(number) && number >= 0 && number !== value);
    const options = asOptions(value, candidates);
    let next = 1;
    while (options.length < 4) {
      if (!options.includes(String(next))) options.push(String(next));
      next += 1;
    }
    return { prompt, options, answer: String(answer), explanation, visual };
  };
  const choice = (prompt, answer, distractors, explanation, visual, speak) => ({
    prompt, options: asOptions(answer, distractors), answer: String(answer), explanation, visual, speak
  });
  const objects = (emoji, count, label = '') => ({ type: 'objects', emoji, count, label });
  const expression = text => ({ type: 'expression', text });
  const wordVisual = (word, uz, emoji) => ({ type: 'english', word, uz, emoji });

  const mathTopics = [
    {
      id: 'numbers', title: '1 dan 1000 gacha sonlar', short: 'Sonlar', art: '123', icon: 'math',
      description: 'Sanash, ketma-ketlik va mingliklargacha sonlar.',
      theory: 'Sonlarni o‘ngdan chapga o‘qiymiz. Har bir raqamli o‘rni sonning qiymatini o‘zgartiradi. 1 dan 1000 gacha bo‘lgan sonlar bilan sanash va solishtirishni mashq qilamiz.',
      examples: [['1, 2, 3, 4 ...', 'Ketma-ket sanash'], ['10, 20, 30 ...', 'O‘nliklargacha sanash'], ['999', '1000 dan oldingi son']],
      make(level = 1) {
        if (level % 3 === 1) {
          const start = random(1, 30 + level * 10);
          return numeric(`Ketma-ketlikda keyingi son qaysi? ${start}, ${start + 1}, ${start + 2}, ...`, start + 3, `Har safar 1 ga oshadi: ${start + 2} + 1 = ${start + 3}.`, expression(`${start}, ${start + 1}, ${start + 2}, ?`), level);
        }
        if (level % 3 === 2) {
          const count = random(3, 10 + level * 2);
          return numeric(`Rasmda nechta ${pick(['🍎', '🐟', '⭐'])} bor?`, count, `Barcha obyektlarni sanadik: ${count} ta.`, objects(pick(['🍎', '🐟', '⭐']), count), level);
        }
        const number = random(100, 999);
        const digit = Math.floor(number / 100);
        const distractors = [...new Set([digit + 1, digit + 2, digit + 3, digit - 1, digit - 2, digit - 3].filter(value => value >= 0 && value <= 9 && value !== digit))].map(String);
        return choice(`${number} sonida yuzlar xonasida qaysi raqam turadi?`, String(digit), distractors, `${number} sonida yuzlar xonasidagi raqam ${digit}.`, expression(String(number)), level);
      }
    },
    {
      id: 'compare', title: 'Sonlarni taqqoslash', short: 'Taqqoslash', art: '>', icon: 'math',
      description: 'Kattaroq, kichikroq va teng sonlarni aniqlash.',
      theory: 'Ikki sonni taqqoslashda avval raqamlar sonini, so‘ng eng yuqori xona raqamlarini solishtiramiz. Kattaroq son uchun >, kichikroq uchun <, teng bo‘lsa = belgisini qo‘yamiz.',
      examples: [['125 > 98', '125 kattaroq'], ['76 < 81', '76 kichikroq'], ['45 = 45', 'Sonlar teng']],
      make(level = 1) {
        const a = random(2, 50 + level * 20), b = random(2, 50 + level * 20);
        const answer = a > b ? '>' : a < b ? '<' : '=';
        return choice(`Quyidagi belgini to‘g‘ri qo‘y: ${a} ___ ${b}`, answer, ['>', '<', '='].filter(item => item !== answer), `${a} va ${b} sonlarini solishtirsak, to‘g‘ri belgi: ${answer}.`, expression(`${a} ___ ${b}`), level);
      }
    },
    {
      id: 'addition', title: 'Sonlarni qo‘shish', short: 'Qo‘shish', art: '+', icon: 'math',
      description: 'Og‘zaki va yozma qo‘shish, vizual bilan.',
      theory: 'Qo‘shish — bir necha guruhni birlashtirish. Avval birliklarni, so‘ng o‘nliklarni qo‘shamiz. Natijani tekshirish uchun ayirish amalidan foydalanamiz.',
      examples: [['7 + 5', '12'], ['24 + 13', '37'], ['125 + 254', '379']],
      make(level = 1) {
        const max = level > 2 ? 300 : level > 1 ? 100 : 20;
        const a = random(2, max), b = random(2, max);
        const visual = a + b <= 12 ? objects(pick(['🍎', '🍌', '🍓']), a + b, 'Olmalarni birlashtiramiz') : expression(`${a} + ${b}`);
        return numeric(`${a} + ${b} = ?`, a + b, `${a} va ${b} ni qo‘shamiz: ${a} + ${b} = ${a + b}.`, visual, level);
      }
    },
    {
      id: 'subtraction', title: 'Sonlarni ayirish', short: 'Ayirish', art: '−', icon: 'math',
      description: 'Qoldiqni topish va ayirish amali.',
      theory: 'Ayirish — butunni bo‘laklarga ajratish yoki farqni topish. Ayirishning to‘g‘riligini qo‘shish orqali tekshiramiz.',
      examples: [['9 − 4', '5'], ['56 − 23', '33'], ['300 − 125', '175']],
      make(level = 1) {
        const max = level > 2 ? 300 : level > 1 ? 100 : 20;
        const a = random(5, max), b = random(2, a);
        return numeric(`${a} − ${b} = ?`, a - b, `${a} dan ${b} ni ayiramiz: ${a} − ${b} = ${a - b}.`, expression(`${a} − ${b}`), level);
      }
    },
    {
      id: 'multiplication', title: 'Ko‘paytirish jadvali', short: 'Ko‘paytirish', art: '×', icon: 'math',
      description: 'Guruhlar orqali ko‘paytirishni vizual o‘rganish.',
      theory: 'Ko‘paytirish — bir xil guruhlarni qayta-qayta qo‘shish. Masalan, 3 ta guruhda har birida 4 ta olma bo‘lsa, jami 3 × 4 = 12 ta olma bo‘ladi.',
      examples: [['2 × 3', '6'], ['4 × 5', '20'], ['7 × 8', '56']],
      make(level = 1) {
        const a = random(2, 10), b = random(2, 10);
        return numeric(`${a} × ${b} = ?`, a * b, `${a} ta guruh, har birida ${b} tadan: ${a} × ${b} = ${a * b}.`, { type: 'groups', emoji: pick(['🍓', '⭐', '🐟']), groups: a, each: b }, level);
      }
    },
    {
      id: 'division', title: 'Bo‘lish tushunchasi', short: 'Bo‘lish', art: '÷', icon: 'math',
      description: 'Teng guruhlarga ajratish va bo‘lish.',
      theory: 'Bo‘lish — jami miqdorni teng guruhlarga ajratish. Masalan, 12 ni 3 ta guruhga bo‘lsak, har bir guruhda 4 tadan bo‘ladi: 12 ÷ 3 = 4.',
      examples: [['12 ÷ 3', '4'], ['20 ÷ 4', '5'], ['36 ÷ 6', '6']],
      make(level = 1) {
        const divisor = random(2, 10), quotient = random(2, 10), total = divisor * quotient;
        return numeric(`${total} ÷ ${divisor} = ?`, quotient, `${total} ni ${divisor} ta teng guruhga bo‘lamiz: har birida ${quotient} tadan.`, { type: 'groups', emoji: '🍪', groups: divisor, each: quotient }, level);
      }
    },
    {
      id: 'problems', title: 'Matematik masalalar', short: 'Masalalar', art: '?', icon: 'math',
      description: 'Hayotiy vaziyatlardagi masalalar yechish.',
      theory: 'Masalani yechishda avval nima ma’lum, nima topilishi kerakligini aniqlab olamiz. So‘ng tegishli amalni tanlab, javobni yozamiz.',
      examples: [['Olma va noning soni', 'Qo‘shish'], ['Qolganini topish', 'Ayirish'], ['Teng guruhlar', 'Bo‘lish']],
      make(level = 1) {
        const a = random(3, 15 + level * 5), b = random(2, 10);
        const stories = [
          { text: `Savatda ${a} ta olma va ${b} ta nok bor. Jami nechta meva bor?`, answer: a + b, operation: 'qo‘shish' },
          { text: `Bog‘da ${a} ta qush bor edi. ${b} tasi uchib ketdi. Qanchasi qoldi?`, answer: a - b, operation: 'ayirish' },
          { text: `${a} ta qalam va ${b} ta daftar bor. Jami nechta buyum bor?`, answer: a + b, operation: 'qo‘shish' }
        ];
        const story = pick(stories);
        const answer = story.operation === 'bo‘lish' ? Math.max(1, Math.floor(a / b)) : story.answer;
        return numeric(story.text, answer, `Masalada ${story.operation} amali qo‘llanildi. Javob: ${answer}.`, expression(story.operation === 'qo‘shish' ? `${a} + ${b}` : story.operation === 'ayirish' ? `${a} − ${b}` : `${a} ÷ ${b}`), level);
      }
    },
    {
      id: 'length', title: 'Uzunlik o‘lchovlari', short: 'Uzunlik', art: 'cm', icon: 'math',
      description: 'Santimetr, desimetr va metr bilan ishlair.',
      theory: 'Uzunlik santimetr (sm), desimetr (dm) va metr (m) bilan o‘lchanadi. 1 dm = 10 sm, 1 m = 100 sm.',
      examples: [['1 dm', '10 sm'], ['1 m', '100 sm'], ['2 m', '200 sm']],
      make(level = 1) {
        if (level % 2) {
          const meters = random(1, 5);
          return numeric(`${meters} m necha santimetr?`, meters * 100, `${meters} m × 100 = ${meters * 100} sm.`, expression(`${meters} m = ? sm`), level);
        }
        const cm = random(1, 9);
        return numeric(`${cm} dm necha santimetr?`, cm * 10, `${cm} dm × 10 = ${cm * 10} sm.`, expression(`${cm} dm = ? sm`), level);
      }
    },
    {
      id: 'mass', title: 'Og‘irlik va hajm', short: 'Og‘irlik/hajm', art: 'kg', icon: 'math',
      description: 'Kilogramm, gramm, litr va millilitr.',
      theory: 'Og‘irlik kilogramm (kg) va gramm (g) bilan, suyuqlik hajmi litr (l) va millilitr (ml) bilan o‘lchanadi. 1 kg = 1000 g, 1 l = 1000 ml.',
      examples: [['1 kg', '1000 g'], ['1 l', '1000 ml'], ['500 g + 500 g', '1 kg']],
      make(level = 1) {
        if (level % 2) {
          const kg = random(1, 5);
          return numeric(`${kg} kg necha gramm?`, kg * 1000, `${kg} kg × 1000 = ${kg * 1000} g.`, expression(`${kg} kg = ? g`), level);
        }
        const liters = random(1, 5);
        return numeric(`${liters} l necha millilitr?`, liters * 1000, `${liters} l × 1000 = ${liters * 1000} ml.`, expression(`${liters} l = ? ml`), level);
      }
    },
    {
      id: 'time', title: 'Vaqt va soat', short: 'Vaqt/soat', art: '⏰', icon: 'math',
      description: 'Soat va minutlarni o‘qish va solishtirish.',
      theory: 'Soatda 60 minut bor. Kichik strelka soatni, katta strelka minutni ko‘rsatadi. Yarim soat 30 minutga teng.',
      examples: [['3:00', 'Uch soat'], ['3:30', 'Uch soat 30 minut'], ['2 soat = 120 minut', 'Vaqt birligi']],
      make(level = 1) {
        const hour = random(1, 12), minute = pick([0, 15, 30, 45]);
        const total = hour * 60 + minute;
        return numeric(`${hour}:${String(minute).padStart(2, '0')} vaqt necha minutdan iborat? (soat va minutni hisobla)`, total, `${hour} soat = ${hour * 60} minut, ${minute} minut qo‘shilsa jami ${total} minut.`, { type: 'clock', hour, minute }, level);
      }
    },
    {
      id: 'money', title: 'Pul birliklari', short: 'Pul', art: 'so’m', icon: 'math',
      description: 'Narxni hisoblash, qaytim va bo‘lish.',
      theory: 'Pul jednotkasini sanayotganda avval barcha kupyura va tangalarni qo‘shamiz. Qaytim uchun to‘langan miqdordan narxni ayiramiz.',
      examples: [['100 + 100 + 50', '250 so’m'], ['500 − 200', '300 so’m qaytim'], ['2 × 150', '300 so’m']],
      make(level = 1) {
        const price = random(2, 10) * 50, count = random(2, 5), paid = price * count + random(1, 4) * 100;
        if (level % 2) return numeric(`${count} ta daftar, har biri ${price} so’m. Jami qancha?`, price * count, `${count} × ${price} = ${price * count} so’m.`, expression(`${count} × ${price} so’m`), level);
        return numeric(`${paid} so’m berildi. Narxi ${price * count} so’m bo‘lgan mahsulot uchun qaytim qancha?`, paid - price * count, `${paid} − ${price * count} = ${paid - price * count} so’m.`, expression(`${paid} − ${price * count}`), level);
      }
    },
    {
      id: 'geometry', title: 'Geometrik shakllar', short: 'Geometriya', art: '△', icon: 'math',
      description: 'Doira, kvadrat, to‘g‘ri to‘rtburchak va uchburchak.',
      theory: 'Geometrik shakllar tomonlar va burchaklar orqali taniladi. Kvadratning barcha tomonlari teng, doiraning esa burchaklari yo‘q.',
      examples: [['Kvadrat', '4 teng tomon'], ['Doira', 'Burchak yo‘q'], ['Uchburchak', '3 tomon']],
      make(level = 1) {
        const shapes = [
          { name: 'Kvadrat', sides: 4, property: 'barcha tomonlari teng' },
          { name: 'To‘g‘ri to‘rtburchak', sides: 4, property: 'qarshi tomonlari teng' },
          { name: 'Uchburchak', sides: 3, property: 'uch tomoni bor' },
          { name: 'Doira', sides: 0, property: 'burchaklari yo‘q' }
        ];
        const shape = pick(shapes);
        return choice(`Quyidagi shakl haqida to‘g‘ri gapiring: ${shape.name}`, `${shape.sides} tomon`, shape.sides === 0 ? ['1 tomon', '2 tomon', '3 tomon'] : [`${shape.sides + 1} tomon`, `${shape.sides + 2} tomon`, `${shape.sides + 3} tomon`], `${shape.name}: ${shape.property}.`, { type: 'shape', shape: shape.name }, level);
      }
    },
    {
      id: 'logic', title: 'Mantiqiy masalalar', short: 'Mantiq', art: '🧩', icon: 'math',
      description: 'Fikrni ishlatib to‘g‘ri xulosaga kelish.',
      theory: 'Mantiqiy masalada barcha ma’lumotni sinchkovlik bilan o‘qib, nima ma’lum va nima noma’lum ekanligini ajratamiz.',
      examples: [['Oldin va keyin', 'Tartibni aniqlash'], ['Eng katta/eng kichik', 'Solishtirish'], ['Ikki shart', 'Barcha shartlarni tekshirish']],
      make(level = 1) {
        const puzzles = [
          choice('Ali Validan baland, Vali Soliqdan baland. Eng pastki kim?', 'Soliq', ['Ali', 'Vali', 'Aniqlab bo‘lmaydi'], 'Ali > Vali > Soliq, demak eng pastki Soliq.', null, level),
          choice('Qaysi son ortiqcha: 2, 4, 6, 9, 10?', '9', ['2', '6', '10'], '9 toq son, qolganlari juft sonlar.', expression('2, 4, 6, 9, 10'), level),
          choice('Bugun chorshanba. 3 kundan keyin qaysi kun?', 'Shanba', ['Payshanba', 'Juma', 'Yakshanba'], 'Chorshanba → payshanba → juma → shanba.', null, level),
          choice('Bir oilada 2 aka-uka va 1 opa bor. Oilada jami necha bola?', '3', ['2', '4', '5'], '2 aka-uka va 1 opa bor, demak oilada jami 3 bola.', null, level)
        ];
        return pick(puzzles);
      }
    },
    {
      id: 'sequences', title: 'Ketma-ketlikni aniqlash', short: 'Ketma-ketlik', art: '1 2 3', icon: 'math',
      description: 'Qoidani topib, keyingi sonni aniqlash.',
      theory: 'Ketma-ketlikda har bir son qanday qoidasiga ko‘ra o‘zgarayotganini topamiz. Bu qo‘shish, ayirish yoki ko‘paytirish bo‘lishi mumkin.',
      examples: [['2, 4, 6, 8', '+2'], ['3, 6, 9, 12', '+3'], ['2, 4, 8, 16', '×2']],
      make(level = 1) {
        const start = random(1, 8), step = random(2, 5);
        const sequence = [0, 1, 2, 3].map(index => start + index * step);
        return numeric(`${sequence.join(', ')}, ?`, sequence[3] + step, `Har safar ${step} ga oshadi: ${sequence[3]} + ${step} = ${sequence[3] + step}.`, expression(sequence.join(', ') + ', ?'), level);
      }
    },
    {
      id: 'thinking', title: 'Murakkabroq fikrlash', short: 'Fikrlash', art: '★', icon: 'math',
      description: 'Bir necha amalni birlashtirgan masalalar.',
      theory: 'Murakkab masalani kichik qadamlarga bo‘lamiz: avval ma’lumotlarni yozib olamiz, so‘ng amallar tartibini aniqlaymiz va javobni tekshiramiz.',
      examples: [['Avval ko‘paytirish', 'So‘ng qo‘shish'], ['Qavs ichi', 'Birinchi amal'], ['Javobni tekshirish', 'Kerak bo‘lsa ayirish']],
      make(level = 1) {
        const a = random(2, 9), b = random(2, 9), c = random(1, 10);
        return numeric(`${a} + ${b} × ${c} = ?`, a + b * c, `Avval ko‘paytiramiz: ${b} × ${c} = ${b * c}. Keyin ${a} ga qo‘shamiz: ${a + b * c}.`, expression(`${a} + ${b} × ${c}`), level);
      }
    }
  ];

  const word = (en, uz, emoji = '🔤') => ({ en, uz, emoji });
  const makeWordTopic = (id, title, description, words, theory, art = 'Aa') => ({
    id, title, short: title, description, words, theory, art, icon: 'english',
    examples: words.slice(0, 3).map(item => [item.en, item.uz]),
    make(level = 1) {
      const item = pick(words);
      const mode = level % 4;
      if (mode === 0) return choice(`“${item.uz}” so‘zning inglizcha tarjimasi qanday?`, item.en, words.filter(other => other.en !== item.en).map(other => other.en), `${item.en} — ${item.uz}.`, wordVisual(item.en, item.uz, item.emoji), item.en);
      if (mode === 1) return choice(`Rasmga qarab to‘g‘ri so‘zni tanla: ${item.emoji}`, item.en, words.filter(other => other.en !== item.en).map(other => other.en), `${item.emoji} ${item.en} — ${item.uz}.`, wordVisual(item.en, item.uz, item.emoji), item.en);
      if (mode === 2) return choice(`Audio tingla va to‘g‘ri so‘zni tanla.`, item.en, words.filter(other => other.en !== item.en).map(other => other.en), `To‘g‘ri javob: ${item.en} — ${item.uz}.`, { type: 'audio', label: 'Audio tinglash' }, item.en);
      return choice(`“${item.en}” so‘zining o‘zbekcha ma’nosi qanday?`, item.uz, words.filter(other => other.en !== item.en).map(other => other.uz), `${item.en} — ${item.uz}.`, wordVisual(item.en, item.uz, item.emoji), item.en);
    }
  });
  const makePhraseTopic = (id, title, description, phrases, theory, art = '💬') => ({
    id, title, short: title, description, words: phrases, theory, art, icon: 'english',
    examples: phrases.slice(0, 3).map(item => [item.en, item.uz]),
    make(level = 1) {
      const item = pick(phrases);
      const mode = level % 3;
      if (mode === 0) return choice(`“${item.uz}” uchun to‘g‘ri inglizcha gapni tanla.`, item.en, phrases.filter(other => other.en !== item.en).map(other => other.en), `${item.en} — ${item.uz}.`, { type: 'phrase', text: item.uz }, item.en);
      if (mode === 1) return choice(`Audio tingla va to‘g‘ri gapni tanla.`, item.en, phrases.filter(other => other.en !== item.en).map(other => other.en), `To‘g‘ri javob: ${item.en}.`, { type: 'audio', label: 'Gapni tinglash' }, item.en);
      return choice(`“${item.en}” gapining o‘zbekcha ma’nosi qanday?`, item.uz, phrases.filter(other => other.en !== item.en).map(other => other.uz), `${item.en} — ${item.uz}.`, { type: 'phrase', text: item.en }, item.en);
    }
  });

  const englishTopics = [
    {
      id: 'alphabet', title: 'English Alphabet', short: 'Alphabet', description: 'A–Z harflari va ularning nomlari.', art: 'ABC', icon: 'english',
      theory: 'Ingliz alifbosida 26 ta harf bor. Harflarning nomlarini audio orqali tinglab, ketma-ket takrorlash muhimdir.',
      words: [word('A', 'ey', '🅰️'), word('B', 'bi', '🅱️'), word('C', 'si', '🔤'), word('D', 'di', '🔤'), word('E', 'i', '🔤'), word('F', 'ef', '🔤')],
      examples: [['A', 'ey'], ['B', 'bi'], ['C', 'si']],
      make(level = 1) {
        const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
        const index = random(0, letters.length - 2), current = letters[index], next = letters[index + 1];
        return choice(`Alifboda “${current}” dan keyin qaysi harf keladi?`, next, letters.filter(letter => letter !== next && letter !== current), `Alifbo tartibida ${current} dan keyin ${next} keladi.`, expression(`A B C ${current} ?`), level);
      }
    },
    makeWordTopic('numbers', 'Numbers', '1–10 sonlarning inglizcha nomlari.', [word('one', 'bir', '1️⃣'), word('two', 'ikki', '2️⃣'), word('three', 'uch', '3️⃣'), word('four', 'to‘rt', '4️⃣'), word('five', 'besh', '5️⃣'), word('six', 'olti', '6️⃣'), word('seven', 'yetti', '7️⃣'), word('eight', 'sakkiz', '8️⃣'), word('nine', 'to‘qqiz', '9️⃣'), word('ten', 'o‘n', '🔟')], 'Sonlarni ingliz tilida sanash uchun so‘zlarni yod olish va audio orqali takrorlash kerak.', '123'),
    makeWordTopic('colors', 'Colors', 'Asosiy ranglar va ularning tarjimasi.', [word('red', 'qizil', '🔴'), word('blue', 'ko‘k', '🔵'), word('green', 'yashil', '🟢'), word('yellow', 'sariq', '🟡'), word('black', 'qora', '⚫'), word('white', 'oq', '⚪')], 'Ranglarni ko‘rüp, inglizcha nomini aytamiz. Har bir rang uchun audio tinglash foydali.', '🎨'),
    makeWordTopic('animals', 'Animals', 'Uy va yovvoyi hayvonlar.', [word('cat', 'mushuk', '🐱'), word('dog', 'it', '🐶'), word('fish', 'baliq', '🐟'), word('bird', 'qush', '🐦'), word('elephant', 'fil', '🐘'), word('monkey', 'maymun', '🐵')], 'Hayvonlar nomini rasm va ovoz bilan bog‘lab o‘rganamiz.', '🐾'),
    makeWordTopic('fruits', 'Fruits', 'Mavsumiy mevalar.', [word('apple', 'olma', '🍎'), word('banana', 'banan', '🍌'), word('orange', 'apelsin', '🍊'), word('grape', 'uzum', '🍇'), word('strawberry', 'qulupnay', '🍓'), word('pear', 'nok', '🍐')], 'Mevalarni ko‘rib, inglizcha nomini tinglab va takrorlab o‘rgan.', '🍎'),
    makeWordTopic('vegetables', 'Vegetables', 'Sabzavotlar.', [word('carrot', 'sabzi', '🥕'), word('potato', 'kartoshka', '🥔'), word('tomato', 'pomyidor', '🍅'), word('onion', 'piyoz', '🧅'), word('cabbage', 'karam', '🥬'), word('cucumber', 'bodring', '🥒')], 'Sabzavotlar nomlarini rasmlar orqali eslab qolish oson.', '🥕'),
    makeWordTopic('family', 'Family', 'Oilaviy munosabatlar.', [word('mother', 'ona', '👩'), word('father', 'ota', '👨'), word('sister', 'opa/singa', '👧'), word('brother', 'aka/uka', '👦'), word('grandmother', 'buvi', '👵'), word('grandfather', 'bobo', '👴')], 'Oilaviy munosabatlar so‘zlarini oilaviy rasmlar bilan bog‘laymiz.', '👨‍👩‍👧'),
    makeWordTopic('body', 'My Body', 'Tananing asosiy a’zolari.', [word('head', 'bosh', '🧠'), word('hand', 'qo‘l', '✋'), word('leg', 'oyoq', '🦵'), word('eye', 'ko‘z', '👁️'), word('ear', 'quloq', '👂'), word('nose', 'burun', '👃')], 'O‘z tanangni ko‘rsatib, inglizcha so‘zlarni ayt.', '🙋'),
    makeWordTopic('school', 'School Objects', 'Maktab buyumlari.', [word('book', 'kitob', '📖'), word('pen', 'ruchka', '🖊️'), word('pencil', 'qarandash', '✏️'), word('bag', 'sumka', '🎒'), word('ruler', 'chiziqkich', '📏'), word('school', 'maktab', '🏫')], 'Maktab buyumlarini ko‘rib, nomlarini ingliz tilida aytamiz.', '🎒'),
    makeWordTopic('toys', 'Toys', 'O‘yinchoqlar.', [word('ball', 'top', '⚽'), word('doll', 'qo‘g‘irchoq', '🪆'), word('car', 'mashina', '🚗'), word('kite', 'uchirkich', '🪁'), word('robot', 'robot', '🤖'), word('teddy bear', 'ayiqcha', '🧸')], 'O‘yinchoqlarni tanlab, ularning inglizcha nomlarini mashq qil.', '🧸'),
    makeWordTopic('clothes', 'Clothes', 'Kiyimlar.', [word('shirt', 'ko‘ylak', '👕'), word('dress', 'ko‘ylak', '👗'), word('shoe', 'poyafzal', '👟'), word('hat', 'qalpoq', '🎩'), word('sock', 'noski', '🧦'), word('coat', 'palto', '🧥')], 'Kiyimlar nomlarini kiyinayotganingizda mashq qiling.', '👕'),
    makeWordTopic('food', 'Food and Drinks', 'Ovqat va ichimliklar.', [word('bread', 'non', '🍞'), word('milk', 'sut', '🥛'), word('rice', 'sholi', '🍚'), word('soup', 'sho‘rva', '🍲'), word('water', 'suv', '💧'), word('juice', 'sharbat', '🧃')], 'Ovqat va ichimliklarni ko‘rib, so‘zlarni takrorla.', '🍎'),
    makeWordTopic('days', 'Days of the Week', 'Hafta kunlari.', [word('Monday', 'dushanba', '📅'), word('Tuesday', 'seshanba', '📅'), word('Wednesday', 'chorshanba', '📅'), word('Thursday', 'payshanba', '📅'), word('Friday', 'juma', '📅'), word('Saturday', 'shanba', '📅'), word('Sunday', 'yakshanba', '📅')], 'Hafta kunlari tartibini tinglab va takrorlab o‘rgan.', '📅'),
    makeWordTopic('months', 'Months', 'Yil oylari.', [word('January', 'yanvar', '📅'), word('February', 'fevral', '📅'), word('March', 'mart', '📅'), word('April', 'aprel', '📅'), word('May', 'may', '📅'), word('June', 'iyun', '📅'), word('July', 'iyul', '📅'), word('August', 'avgust', '📅'), word('September', 'sentyabr', '📅'), word('October', 'oktyabr', '📅'), word('November', 'noyabr', '📅'), word('December', 'dekabr', '📅')], 'Oylar nomlarini yil taqvimi bilan bog‘lab eslab qolish mumkin.', '📆'),
    makeWordTopic('seasons', 'Seasons', 'To‘rt fasl.', [word('spring', 'bahor', '🌸'), word('summer', 'yoz', '☀️'), word('autumn', 'kuz', '🍂'), word('winter', 'qish', '❄️')], 'Har bir faslning belgilarini va inglizcha nomini o‘rgan.', '🍂'),
    makeWordTopic('weather', 'Weather', 'Havo holati.', [word('sunny', 'quyoshli', '☀️'), word('rainy', 'yomg‘irli', '🌧️'), word('cloudy', 'bulutli', '☁️'), word('snowy', 'qarli', '🌨️'), word('windy', 'shamolli', '🌬️'), word('hot', 'issiq', '🔥')], 'Havo holatini ko‘rib, to‘g‘ri so‘zni audio orqali mashq qil.', '🌤️'),
    makeWordTopic('house', 'My House', 'Uy va xonalar.', [word('house', 'uy', '🏠'), word('room', 'xona', '🛏️'), word('kitchen', 'oshxona', '🍳'), word('bed', 'to‘shak', '🛏️'), word('door', 'eshik', '🚪'), word('window', 'oyna', '🪟')], 'Uyning qismlarini ko‘rib, inglizcha nomlarini mashq qil.', '🏠'),
    makePhraseTopic('routine', 'My Daily Routine', 'Kunlik odatlar.', [word('wake up', 'uyg‘onish', '🌅'), word('brush teeth', 'tish yuvish', '🪥'), word('have breakfast', 'nonushta qilish', '🥣'), word('go to school', 'maktabga borish', '🎒'), word('play', 'o‘yin', '⚽'), word('sleep', 'uxlash', '😴')], 'Kunlik tartibni ingliz tilida gapirib mashq qilamiz.', '🌞'),
    makePhraseTopic('greetings', 'Greetings', 'Salomlashish va xayrlashish.', [word('hello', 'salom', '👋'), word('goodbye', 'xayr', '👋'), word('good morning', 'yaxshi tong', '🌅'), word('good night', 'xayrli tun', '🌙'), word('thank you', 'rahmat', '🙏'), word('please', 'iltimos', '🙏')], 'Odobli salomlashish va xayrlashish gaplarini o‘rgan.', '👋'),
    makePhraseTopic('intro', 'Introducing Myself', 'O‘zingni tanishtirish.', [word('My name is ...', 'Mening ismim ...', '🙋'), word('I am ...', 'Men ...', '🙋'), word('I am seven', 'Men yetti yoshdaman', '🎂'), word('Nice to meet you', 'Tanishganimizdan xursandman', '🤝'), word('I live in Tashkent', 'Men Tashkentda yashayman', '🏙️')], 'Oddiy gaplar orqali o‘zingni tanishtirishni mashq qil.', '🙋'),
    makePhraseTopic('questions', 'Simple Questions and Answers', 'Oddiy savollar va javoblar.', [word('What is this?', 'Bu nima?', '❓'), word('How are you?', 'Qalay?', '😊'), word('Where is my bag?', 'Mening sumkam qayerda?', '🎒'), word('What color is it?', 'Bu qanday rang?', '🎨'), word('Yes, it is', 'Ha, shunday', '✅'), word('No, it is not', 'Yo‘q, bunday emas', '❌')], 'Savol berish va javob qaytarish tartibini mashq qiling.', '❓'),
    makePhraseTopic('grammar', 'Basic Grammar', 'Oddiy grammatik birliklar.', [word('I am', 'men ...man', '🙋'), word('he is', 'u (er) ...', '👦'), word('she is', 'u (ayol) ...', '👧'), word('they are', 'ular ...', '🧑‍🤝‍🧑'), word('this is', 'bu ...', '👉'), word('these are', 'bular ...', '👈')], 'Ism va fe’lni to‘g‘ri bog‘lash uchun ushbu qisqa birliklarni eslab qol.', '📝'),
    makePhraseTopic('sentences', 'Simple Sentences', 'Oddiy va qisqa gaplar.', [word('The cat is small', 'Mushuk kichkina', '🐱'), word('I like apples', 'Men olma yoqtiraman', '🍎'), word('This is my book', 'Bu mening kitabim', '📖'), word('We go to school', 'Biz maktabga boramiz', '🏫'), word('The dog can run', 'It yugura oladi', '🐶'), word('I am happy', 'Men baxtiyorman', '😊')], 'So‘zlarni to‘g‘ri tartibda qo‘shib, ma’nosi to‘liq gap yasaymiz.', '💬')
  ];

  const games = [
    { id: 'math-lab', subject: 'math', title: '3D Matematik laboratoriya', description: 'Vizual misollar orqali amallarni kashf et.', icon: 'math', topic: 'addition', type: 'quiz', count: 8 },
    { id: 'magic-numbers', subject: 'math', subjectLabel: 'Matematika', title: 'Sehrli raqamlar olami', description: 'Sonlar va ketma-ketlik sirlarini och.', icon: 'spark', topic: 'numbers', type: 'quiz', count: 8 },
    { id: 'fruit-count', subject: 'math', title: 'Mevalarni sanash', description: 'Mevalarni sanab, to‘g‘ri javobni top.', icon: 'math', topic: 'addition', type: 'quiz', count: 8 },
    { id: 'math-race', subject: 'math', title: 'Matematik poyga', description: 'Vaqt bilan kurash — tez va to‘g‘ri yech!', icon: 'clock', topic: 'addition', type: 'race', count: 10, time: 90 },
    { id: 'find-answer', subject: 'math', title: 'To‘g‘ri javobni top', description: 'Taqqoslash va mantiq savollari.', icon: 'puzzle', topic: 'compare', type: 'quiz', count: 8 },
    { id: 'multiplication-championship', subject: 'math', title: 'Ko‘paytirish chempionati', description: 'Jadval bo‘yicha tez mashq qil.', icon: 'trophy', topic: 'multiplication', type: 'race', count: 10, time: 90 },
    { id: 'treasure-hunt', subject: 'math', title: 'Matematik xazina qidirish', description: 'Pul va masalalar orqali xazinaga yet.', icon: 'store', topic: 'money', type: 'quiz', count: 8 },
    { id: 'shape-builder', subject: 'math', title: 'Shakllarni yig‘ish', description: 'Geometrik shakllarni tanib ol.', icon: 'puzzle', topic: 'geometry', type: 'quiz', count: 8 },
    { id: 'logic-puzzles', subject: 'math', title: 'Mantiqiy jumboqlar', description: 'Fikrni ishlatib sirlarni yech.', icon: 'puzzle', topic: 'logic', type: 'quiz', count: 8 },
    { id: 'picture-match', subject: 'english', title: 'So‘zlarni rasm bilan moslashtirish', description: 'Rasm va so‘z juftliklarini top.', icon: 'english', topic: 'fruits', type: 'match', count: 6 },
    { id: 'animal-sounds', subject: 'english', title: 'Hayvonlar ovozini topish', description: 'Audio tingla va hayvonni top.', icon: 'volume', topic: 'animals', type: 'listen', count: 8 },
    { id: 'word-collector', subject: 'english', title: 'Inglizcha so‘zlarni yig‘ish', description: 'Harflarni to‘g‘ri joyga qo‘y.', icon: 'book', topic: 'fruits', type: 'build', count: 6 },
    { id: 'color-finder', subject: 'english', title: 'Ranglarni topish', description: 'Rang nomini tingla va ko‘rsat.', icon: 'english', topic: 'colors', type: 'quiz', count: 8 },
    { id: 'listen-answer', subject: 'english', title: 'Tingla va javob ber', description: 'Eshitgan so‘zingni to‘g‘ri tanla.', icon: 'volume', topic: 'animals', type: 'listen', count: 8 },
    { id: 'letter-order', subject: 'english', title: 'Harflarni to‘g‘ri joylashtirish', description: 'So‘zni harflar orqali yasha.', icon: 'math', topic: 'numbers', type: 'build', count: 6 },
    { id: 'english-memory', subject: 'english', title: 'Inglizcha xotira o‘yini', description: 'Bir xil juftliklarni och.', icon: 'spark', topic: 'animals', type: 'memory', count: 8 },
    { id: 'virtual-supermarket', subject: 'english', title: 'Virtual supermarket', description: 'Mahsulot nomlarini ingliz tilida top.', icon: 'store', topic: 'food', type: 'shop', count: 8 },
    { id: 'english-chat', subject: 'english', title: 'Ingliz tilida suhbat', description: 'Oddiy savol-javoblarni mashq qil.', icon: 'english', topic: 'greetings', type: 'chat', count: 8 }
  ];

  const storeItems = [
    { id: 'avatar-robot', name: 'Robot qahramon', description: 'virtual qahramonning yangi ko‘rinishi', price: 50, emoji: '🤖', type: 'Qahramon' },
    { id: 'avatar-fox', name: 'Mehrli tulki', description: 'Do‘stona tulki avatar', price: 70, emoji: '🦊', type: 'Qahramon' },
    { id: 'outfit-super', name: 'Super qahramon kiyimi', description: 'Maxsus o‘yin kiyimi', price: 100, emoji: '🦸', type: 'Kiyim' },
    { id: 'outfit-princess', name: 'Shahzoda koynytagi', description: 'Bayramona virtual kiyim', price: 120, emoji: '👸', type: 'Kiyim' },
    { id: 'room-space', name: 'Kosmik xona', description: 'Uy bezagi uchun yangi fon', price: 150, emoji: '🚀', type: 'Uy bezagi' },
    { id: 'room-garden', name: 'Yashil bog‘', description: 'Gulli virtual bog‘', price: 150, emoji: '🌷', type: 'Uy bezagi' },
    { id: 'game-box', name: 'Bonus o‘yin qutisi', description: 'Do‘konda maxsus bonus', price: 200, emoji: '🎁', type: 'Bonus' },
    { id: 'medal-rainbow', name: 'Kamalak medali', description: 'Maxsus yutuq belgisi', price: 250, emoji: '🏅', type: 'Medal' }
  ];

  const badges = [
    { id: 'first-lesson', name: 'Birinchi qadam', description: 'Birinchi darsni tugat', icon: '🎯' },
    { id: 'math-explorer', name: 'Matematik kashfiyotchi', description: 'Matematikada 20 to‘g‘ri javob', icon: '∑' },
    { id: 'english-explorer', name: 'English kashfiyotchi', description: 'Ingliz tilida 20 to‘g‘ri javob', icon: 'Aa' },
    { id: 'streak-3', name: 'Uch kunlik do‘st', description: '3 kun ketma-ket mashq', icon: '🔥' },
    { id: 'star-collector', name: 'Yulduz to‘plovchi', description: '10 ta yulduz ol', icon: '⭐' },
    { id: 'perfect-score', name: 'Mukammal natija', description: 'Testda 100% natija', icon: '🏆' },
    { id: 'game-master', name: 'O‘yin ustasi', description: '5 ta o‘yinni tugat', icon: '🎮' },
    { id: 'coin-saver', name: 'Tanga jamg‘armasi', description: '100 ta virtual tanga ol', icon: '🪙' }
  ];

  return { mathTopics, englishTopics, games, storeItems, badges };
})();
