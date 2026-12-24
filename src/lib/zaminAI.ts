/*
 * Zamin AI — aqlli yordamchi suhbatdoshi dvigateli.
 *
 * Ikki qatlamli, hech qachon xato bermaydigan tizim:
 *   1) Ochiq bepul AI endpoint (pollinations.ai — kalitsiz, CORS ochiq).
 *   2) Tarmoq yoki endpoint javob bermasa — lokal aqlli shablon-generator.
 *
 * Ustuvorlik qoidasi: funksiya HAR DOIM ma'noli matn qaytaradi,
 * hech qachon "Server xatosi" yoki bo'sh javob qaytarilmaydi.
 */

export type ZaminLang = 'uz' | 'ru' | 'kk' | 'en';
export type ZaminRole = 'system' | 'user' | 'assistant';

export interface ZaminTurn {
  role: ZaminRole;
  content: string;
}

type Intent = 'caption' | 'hashtag' | 'greeting' | 'congrats' | 'advice' | 'translate' | 'general';

const REMOTE_ENDPOINT = 'https://text.pollinations.ai/';
const REMOTE_TIMEOUT_MS = 11000;

/* ---------------- til aniqlash ---------------- */

const KK_LETTERS = /[әғқңөұүһі]/i;
const CYRILLIC = /[а-яё]/i;

const UZ_HINT =
  /\b(siz|sizga|sizni|nima|qanday|yoz|yozib|ber|qil|qiling|sarlavha|tabrik|tabriklash|maslahat|rahmat|salom|assalomu|kutib|ozgina|eng|yaxshi|kerak|bo'ladi|iboldi|yarat|haqida|chiroyli|menga|tarjima|kirgan|qilmoq)\b/i;

/** Xabar matniga qarab javob tilini aniqlaydi (uz/ru/kk/en). */
export function detectLang(text: string): ZaminLang {
  const sample = text.slice(0, 400);
  if (KK_LETTERS.test(sample)) return 'kk';
  if (CYRILLIC.test(sample)) return 'ru';
  if (UZ_HINT.test(sample) || /['‘’ʻ]/.test(sample)) return 'uz';
  return 'en';
}

/* ---------------- niyat aniqlash ---------------- */

const INTENT_KEYS: Record<Exclude<Intent, 'general'>, string[]> = {
  caption: [
    'sarlavha', 'sarlawha', 'caption', 'yozib ber', 'yozibber', 'podbir', 'подпись', 'заголовок',
    'хештег', 'reels', 'reel', 'youtube', 'vidyo', 'видео', 'пост', 'post', 'bio', 'status',
  ],
  hashtag: ['hashtag', 'хештег', 'хэштег', 'тег', 'taglar', '#'],
  greeting: [
    'salom', 'assalomu', 'hello', 'hi ', 'hey', 'привет', 'здравствуй', 'сәлем', 'сәлемет',
    'как дела', 'qandaylik', 'nima yangilik',
  ],
  congrats: [
    'tabrik', 'поздрав', 'қуттық', 'куттык', 'congrat', "tug'ilgan", 'tugʻilgan', 'тугилган', 'tugilgan',
    'yangi yil', 'новый год', 'жаңа жыл', 'bayram', 'байрам',
  ],
  advice: [
    'maslahat', 'маслахат', 'совет', 'кеңес', 'кенес', 'advice', 'qanday qilib', 'как можно',
    'nima qil', 'подскаж', 'yordam', 'помог', 'help',
  ],
  translate: ['tarjima', 'таржима', 'переведи', 'аудар', 'аударма', 'translate', 'translation'],
};

function detectIntent(text: string): Intent {
  const low = ` ${text.toLowerCase()} `;
  const hasCaption = INTENT_KEYS.caption.some((k) => low.includes(k));
  const hasHashtag = INTENT_KEYS.hashtag.some((k) => low.includes(k));
  // "sarlavha + hashtag" kabi so'rovlar avval caption sifatida qabul qilinadi.
  if (hasCaption) return 'caption';
  // Tarjima so'rovi salomlashishdan ustun turadi ("привет" o'rniga tarjima kerak).
  if (INTENT_KEYS.translate.some((k) => low.includes(k))) return 'translate';
  for (const key of ['congrats', 'advice', 'greeting'] as const) {
    if (INTENT_KEYS[key].some((k) => low.includes(k))) return key;
  }
  if (hasHashtag) return 'hashtag';
  if (text.trim().length <= 12) return 'greeting';
  return 'general';
}

/* ---------------- yordamchi funksiyalar ---------------- */

const CYR2LAT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
  қ: 'q', ғ: 'g', ң: 'ng', ө: 'o', ұ: 'u', ү: 'u', һ: 'h', і: 'i',
};

/** Kirill alifbosini lotinga o'tkazadi (hashtag uchun). */
export function translit(word: string): string {
  return word
    .toLowerCase()
    .split('')
    .map((ch) => (CYR2LAT[ch] ?? ch))
    .join('')
    .replace(/[^a-z0-9]/g, '');
}

const STOP = new Set([
  // inglizcha
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'have', 'will', 'your', 'what', 'about',
  'please', 'write', 'make', 'give', 'create', 'nice', 'new', 'some', 'caption', 'post', 'reels',
  // o'zbekcha
  'bir', 'uchun', 'bu', 'va', 'men', 'siz', 'nima', 'qanday', 'yoz', 'yozib', 'yozibber', 'ber',
  'qil', 'qiling', 'kirit', 'sarlavha', 'tabrik', 'maslahat', 'tarjima', 'menga', 'senga',
  'yangi', 'chiroyli', 'haqida', 'sifatida', 'kerak', 'eng', 'ozgina', 'doost',
  // ruscha
  'для', 'мне', 'нужен', 'нужно', 'придумай', 'напиши', 'сделай', 'дай', 'красивый', 'новый',
  'подпись', 'поста', 'про', 'прошу', 'пожалуйста', 'текст', 'поздрав', 'совет', 'переведи',
]);

/** Matndan hashtag uchun kalit so'zlarni ajratadi. */
function keywordsFrom(text: string, limit = 6): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/[^0-9A-Za-zА-Яа-яЁёӘҒҚҢӨҰҮҺІіЎў'ʻ-]+/)) {
    const word = raw.replace(/^['ʻ’-]+|['ʻ’-]+$/g, '').trim();
    if (word.length < 3 || STOP.has(word.toLowerCase())) continue;
    const lat = translit(word);
    if (lat.length < 3 || seen.has(lat)) continue;
    seen.add(lat);
    out.push(lat);
    if (out.length >= limit) break;
  }
  return out;
}

const DEFAULT_TOPIC: Record<ZaminLang, string> = {
  uz: 'yangi post',
  ru: 'новый пост',
  kk: 'жаңа пост',
  en: 'new post',
};

/** Foydalanuvchi so'rovidan mavzuni ajratib oladi (buyruq so'zlari olib tashlanadi). */
function topicFrom(text: string, lang: ZaminLang): string {
  const cleaned = text
    .replace(/\s+/g, ' ')
    .replace(/^[^A-Za-zА-Яа-яЁёӘҒҚҢӨҰҮҺІіЎў'ʻ]+/, '')
    .trim();
  const words = cleaned.split(' ').filter((w) => !STOP.has(w.toLowerCase()));
  const topic = words.join(' ').trim();
  return (topic || DEFAULT_TOPIC[lang]).slice(0, 90);
}

const BASE_TAGS: Record<ZaminLang, string[]> = {
  uz: ['instazamin', 'uzbekistan', 'toshkent', 'post', 'reels'],
  ru: ['инстазамин', 'россия', 'москва', 'пост', 'рилс'],
  kk: ['қазақстан', 'алматы', 'астана', 'пост', 'илс'],
  en: ['instazamin', 'photooftheday', 'instagood', 'reels', 'viral'],
};

function tagsFor(text: string, lang: ZaminLang): string[] {
  const own = keywordsFrom(text, 5).map((w) => `#${w}`);
  const base = BASE_TAGS[lang].map((w) => `#${translit(w) || w}`);
  const merged: string[] = [];
  for (const tag of [...own, ...base]) {
    if (!merged.includes(tag)) merged.push(tag);
    if (merged.length >= 9) break;
  }
  return merged;
}

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

/* ---------------- lokal shablon-generator ---------------- */

function captionAnswer(text: string, lang: ZaminLang): string {
  const topic = topicFrom(text, lang);
  const tags = tagsFor(text, lang).join(' ');
  const variants: Record<ZaminLang, string[]> = {
    uz: [
      `✨ ${topic} — eng yoqimli lahzalar!\nKulgu, kayfiyat va yaxshi insonlar bilan o'tgan kun 🌤️\n\nSiz ham o'z lahzingizni ulashing 💬\n\n${tags}`,
      `🌟 ${topic}\nHar kuni — yangi boshlanish. Bugun juda ajoyib o'tdi ☀️\n\n${tags}`,
      `🔥 ${topic}\nOrzular sari bir qadam oldin! Quyidagi kadrni yoqtirgan bo'lsangiz — izoh qoldiring 👇\n\n${tags}`,
    ],
    ru: [
      `✨ ${topic} — самые тёплые моменты!\nУлыбки, настроение и хорошие люди ☀️\n\nДелитесь и вы своим моментом 💬\n\n${tags}`,
      `🌟 ${topic}\nКаждый день — новое начало. Сегодня получилось прекрасно 🌤️\n\n${tags}`,
      `🔥 ${topic}\nШаг к мечте! Если кадр понравился — оставьте комментарий 👇\n\n${tags}`,
    ],
    kk: [
      `✨ ${topic} — ең жылы сәттер!\nКүлкі, көңіл-күй және жақсы адамдар 🌤️\n\nӨз сәтіңізбен бөлісіңіз 💬\n\n${tags}`,
      `🌟 ${topic}\nӘр күн — жаңа бастау. Бүгін өте тамаша өтті ☀️\n\n${tags}`,
      `🔥 ${topic}\nАрманға тағы бір қадам! Ұнаса — пікір қалдырыңыз 👇\n\n${tags}`,
    ],
    en: [
      `✨ ${topic} — the warmest moments!\nSmiles, mood and great people ☀️\n\nShare your moment too 💬\n\n${tags}`,
      `🌟 ${topic}\nEvery day is a new start. Today turned out amazing 🌤️\n\n${tags}`,
      `🔥 ${topic}\nOne step closer to the dream! Like the shot? Drop a comment 👇\n\n${tags}`,
    ],
  };
  return pick(variants[lang]);
}

function hashtagAnswer(text: string, lang: ZaminLang): string {
  const tags = tagsFor(text, lang);
  const head: Record<ZaminLang, string> = {
    uz: 'Top-9 tag tayyor! Matnni nusxalab, postga qo‘shing 🏷️',
    ru: 'Готово! Топ-9 тегов — копируйте и добавляйте в пост 🏷️',
    kk: 'Дайын! Топ-9 тег — көшіріп, постқа қосыңыз 🏷️',
    en: 'Done! Top-9 hashtags — copy & paste into your post 🏷️',
  };
  return `${head[lang]}\n\n${tags.join(' ')}`;
}

function greetingAnswer(lang: ZaminLang): string {
  const lines: Record<ZaminLang, string> = {
    uz: "Salom! 👋 Men Zamin AI — rasmiy aqlli yordamchimiz.\n\nNima qila olaman:\n• 📝 Post va Reels uchun sarlavha + hashtag\n• 🎉 4 tilda tabrik va matnlar\n• 💡 hayotiy maslahatlar\n• 🌐 o'zbek, rus, qozoq va ingliz tillari\n\nYozing — javobni darhol beraman!",
    ru: 'Привет! 👋 Я Zamin AI — официальный умный помощник.\n\nЧто умею:\n• 📝 Подписи и хештеги для постов и Reels\n• 🎉 Поздравления на 4 языках\n• 💡 Полезные советы\n• 🌐 узбекский, русский, казахский и английский\n\nПишите — отвечу сразу!',
    kk: 'Сәлем! 👋 Мен Zamin AI — ресми ақыл көмекшісі.\n\nНені істей аламын:\n• 📝 Пост пен Reels үшін тақырып + хештег\n• 🎉 4 тілде құттықтау\n• 💡 пайдалы кеңестер\n• 🌐 қазақ, орыз, орыс және ағылшын тілдері\n\nЖазыңыз — жауабым дайын!',
    en: "Hi! 👋 I'm Zamin AI, the official smart helper.\n\nWhat I can do:\n• 📝 Captions & hashtags for posts and Reels\n• 🎉 Congrats and texts in 4 languages\n• 💡 Practical advice\n• 🌐 Uzbek, Russian, Kazakh and English\n\nJust write — I'll answer right away!",
  };
  return lines[lang];
}

function congratsAnswer(text: string, lang: ZaminLang): string {
  const isBirthday = /tug['ʻ’]?ilgan|тугилган|туған|день рождения|birthday/i.test(text);
  const isNewYear = /yangi yil|новый год|жаңа жыл|new year/i.test(text);
  const tag = isBirthday ? '🎂' : isNewYear ? '🎆' : '🎉';
  const variants: Record<ZaminLang, string[]> = {
    uz: [
      `${tag} Tabriklayman! 🎈\n\nOmadingiz, sog'lig'ingiz va baxtingiz doim yor bo'lsin!\nYana ko'p yillar — quvonch va muvaffaqiyat tilayman! 🌟`,
      `${tag} Ajoyib tabrik! 🥳\n\nHar bir kuningiz bayramga o'xshasin, orzularingiz tez ro'yobga chiqsin! 💫`,
    ],
    ru: [
      `${tag} Поздравляю! 🎈\n\nПусть удача, здоровье и счастье всегда будут рядом!\nЖелаю ещё многих лет радости и успехов! 🌟`,
      `${tag} Отличные поздравления! 🥳\n\nПусть каждый день будет праздником, а мечты сбываются быстрее! 💫`,
    ],
    kk: [
      `${tag} Құттықтаймын! 🎈\n\nСәттілік, денсаулық және бақыт әрқашан жаныңызда болсын!\nКөп жылдық қуаныш пен табыс тілеймін! 🌟`,
      `${tag} Тамаша құттықтау! 🥳\n\nӘр күніңіз тойға ұқсасын, армандарыңыз тез орындалсын! 💫`,
    ],
    en: [
      `${tag} Congratulations! 🎈\n\nMay luck, health and happiness always stay with you!\nWishing you many more years of joy and success! 🌟`,
      `${tag} Wonderful wishes! 🥳\n\nMay every day feel like a celebration and dreams come true faster! 💫`,
    ],
  };
  const body = pick(variants[lang]);
  if (isBirthday) {
    const extra: Record<ZaminLang, string> = {
      uz: '\n\n🎂 Tug‘ilgan kuningiz muborak bo‘lsin!',
      ru: '\n\n🎂 С днём рождения!',
      kk: '\n\n🎂 Туған күніңізбен!',
      en: '\n\n🎂 Happy Birthday!',
    };
    return body + extra[lang];
  }
  if (isNewYear) {
    const extra: Record<ZaminLang, string> = {
      uz: '\n\n🎆 Yangi yil muborak bo‘lsin!',
      ru: '\n\n🎆 С Новым годом!',
      kk: '\n\n🎆 Жаңа жыл құтты болсын!',
      en: '\n\n🎆 Happy New Year!',
    };
    return body + extra[lang];
  }
  return body;
}

function adviceAnswer(text: string, lang: ZaminLang): string {
  const topic = topicFrom(text, lang);
  const packs: Record<ZaminLang, string[]> = {
    uz: [
      `💡 "${topic}" bo'yicha 3 ta amaliy maslahat:\n\n1️⃣ Kichikdan boshlang — birinchi qadamni bugun qiling.\n2️⃣ Reja tuzing: maqsadni yozib, 3 ta vazifaga bo'ling.\n3️⃣ Har kuni 20 daqiqa — oyiga 10 soat natija beradi.\n\nYana savolingiz bo'lsa, yozing — birga chiqaramiz! 🤝`,
      `🔑 "${topic}" sirlari:\n\n• Sabr — natija har doim keladi.\n• Muntazamlik — iste'doddan muhim.\n• Xatodan qo'rqmang: har xato tajriba.\n\nMen doim yordamga tayyor! 🌟`,
    ],
    ru: [
      `💡 Практические советы по теме «${topic}»:\n\n1️⃣ Начните с малого — сделайте первый шаг сегодня.\n2️⃣ Составьте план: запишите цель и разбейте на 3 задачи.\n3️⃣ 20 минут в день — это 10 часов в месяц.\n\nЕсли есть вопросы — пишите, разберёмся вместе! 🤝`,
      `🔑 Секреты по теме «${topic}»:\n\n• Терпение — результат всегда приходит.\n• Регулярность важнее таланта.\n• Не бойтесь ошибок: каждая ошибка — опыт.\n\nЯ всегда готов помочь! 🌟`,
    ],
    kk: [
      `💡 «${topic}» тақырыбы бойынша 3 практикалық кеңес:\n\n1️⃣ Кішінен бастаңыз — бірінші қадамды бүгін жасаңыз.\n2️⃣ Жоспар құрыңыз: мақсатты жазып, 3 тапсырмаға бөліңіз.\n3️⃣ Күніне 20 минут — айына 10 сағат нәтиже береді.\n\nСұрағыңыз болса — жазыңыз, бірге шешеміз! 🤝`,
      `🔑 «${topic}» сыры:\n\n• Сабыр — нәтиже әрқашан келеді.\n• Тұрақтылық — таланттан маңызды.\n• Қатеден қорықпаңыз: әр қате — тәжірибе.\n\nМен әрқашан көмекке дайынмын! 🌟`,
    ],
    en: [
      `💡 3 practical tips about "${topic}":\n\n1️⃣ Start small — take the first step today.\n2️⃣ Make a plan: write the goal and split it into 3 tasks.\n3️⃣ 20 minutes a day = 10 hours a month.\n\nGot questions? Write me — we'll figure it out together! 🤝`,
      `🔑 Secrets of "${topic}":\n\n• Patience — results always come.\n• Consistency beats talent.\n• Never fear mistakes: every mistake is experience.\n\nI'm always ready to help! 🌟`,
    ],
  };
  return pick(packs[lang]);
}

const PHRASEBOOK: Record<string, Record<ZaminLang, string>> = {
  salom: { uz: 'Salom', ru: 'Привет', kk: 'Сәлем', en: 'Hello' },
  rahmat: { uz: 'Rahmat', ru: 'Спасибо', kk: 'Рахмет', en: 'Thank you' },
  ha: { uz: 'Ha', ru: 'Да', kk: 'Иә', en: 'Yes' },
  yoq: { uz: "Yo'q", ru: 'Нет', kk: 'Жоқ', en: 'No' },
  kechirasiz: { uz: 'Kechirasiz', ru: 'Извините', kk: 'Кешіріңіз', en: 'Sorry' },
  yaxshi: { uz: 'Yaxshi', ru: 'Хорошо', kk: 'Жақсы', en: 'Good' },
  salomat: { uz: "Sog'lingiz yaxshimi?", ru: 'Как ваше здоровье?', kk: 'Денсаулығыңыз қалай?', en: 'How are you?' },
  xayr: { uz: 'Xayr', ru: 'До свидания', kk: 'Қош болыңыз', en: 'Goodbye' },
  yordam: { uz: 'Yordam kerak', ru: 'Нужна помощь', kk: 'Көмек керек', en: 'Need help' },
  tabrik: { uz: 'Tabriklayman!', ru: 'Поздравляю!', kk: 'Құттықтаймын!', en: 'Congratulations!' },
  kecha: { uz: 'Kechangiz yaxshi otsin', ru: 'Доброй ночи', kk: 'Түніңіз жақсы болсын', en: 'Good night' },
  ertalab: { uz: 'Xayrli tong', ru: 'Доброе утро', kk: 'Хайрлы таң', en: 'Good morning' },
};

function translateAnswer(text: string, lang: ZaminLang): string {
  const low = text.toLowerCase();
  const found = Object.entries(PHRASEBOOK).find(([key]) => low.includes(key));
  const lines = Object.entries(PHRASEBOOK)
    .slice(0, found ? 1 : 6)
    .map(([, row]) => `• ${row.uz} / ${row.ru} / ${row.kk} / ${row.en}`);
  const head: Record<ZaminLang, string> = {
    uz: "Tarjima rejimi 🌐 (oflayn). Eng ko'p ishlatiladigan iboralar:",
    ru: 'Режим перевода 🌐 (офлайн). Самые используемые фразы:',
    kk: 'Аударма режимі 🌐 (офлайн). Жиі қолданылатын сөздер:',
    en: 'Translation mode 🌐 (offline). Most used phrases:',
  };
  const tail: Record<ZaminLang, string> = {
    uz: "\n\nIlova ochiq AI endpoint'ga ulansa, to'liq tarjima avtomatik qilinadi.",
    ru: '\n\nПолный перевод выполняется автоматически, когда открытый AI-эндпоинт доступен.',
    kk: '\n\nТолық аударма ашық AI эндпоинт қолжетімді болғанда автоматты түрде жасалады.',
    en: '\n\nFull translation runs automatically when the open AI endpoint is available.',
  };
  return `${head[lang]}\n\n${lines.join('\n')}${tail[lang]}`;
}

function generalAnswer(text: string, lang: ZaminLang): string {
  const topic = topicFrom(text, lang);
  const packs: Record<ZaminLang, string[]> = {
    uz: [
      `Tushundim! ✅ "${topic}" haqida quyidagilarni taklif qilaman:\n\n• 📝 Sarlavha yozish\n• 🏷️ Hashtag to'plami\n• 🎉 Tabrik matni (uz/ru/kk/en)\n• 💡 Maslahat\n\nQaysi birini kerak? Oddiy yozing — darhol bajaraman!`,
      `Ajoyib savol! 🌟 "${topic}" bo'yicha:\n\nMen post sarlavhasi, hashtag, tabrik va maslahatlarda yordam bera olaman. Qaysi tilda yozay — o'zbek, rus, qozoq yoki ingliz?`,
    ],
    ru: [
      `Понял! ✅ По теме «${topic}» предлагаю:\n\n• 📝 Написать подпись\n• 🏷️ Подборку хештегов\n• 🎉 Поздравление (uz/ru/kk/en)\n• 💡 Совет\n\nЧто нужно? Просто напишите — сделаю сразу!`,
      `Отличный вопрос! 🌟 По теме «${topic}»:\n\nЯ могу помочь с подписями, хештегами, поздравлениями и советами. На каком языке писать — узбекский, русский, казахский или английский?`,
    ],
    kk: [
      `Түсіндім! ✅ «${topic}» тақырыбы бойынша ұсынамын:\n\n• 📝 Тақырып жазу\n• 🏷️ Хештег жиынтығы\n• 🎉 Құттықтау мәтіні (uz/ru/kk/en)\n• 💡 Кеңес\n\nҚайсысы керек? Жазыңыз — бірден орындаймын!`,
      `Тамаша сұрақ! 🌟 «${topic}» бойынша:\n\nМен пост тақырыбы, хештег, құттықтау және кеңестерде көмектесе аламын. Қай тілде жазайын — қазақша, орысша, өзбеше немесе ағылшынша?`,
    ],
    en: [
      `Got it! ✅ About "${topic}" I can offer:\n\n• 📝 Write a caption\n• 🏷️ A hashtag set\n• 🎉 Congrats text (uz/ru/kk/en)\n• 💡 Advice\n\nWhich one do you need? Just write — I'll do it right away!`,
      `Great question! 🌟 About "${topic}":\n\nI can help with captions, hashtags, congratulations and advice. Which language should I use — Uzbek, Russian, Kazakh or English?`,
    ],
  };
  return pick(packs[lang]);
}

/** Lokal generator — hech qachon xato bermaydi. */
export function localAnswer(text: string, lang: ZaminLang): string {
  const intent = detectIntent(text);
  switch (intent) {
    case 'caption':
      return captionAnswer(text, lang);
    case 'hashtag':
      return hashtagAnswer(text, lang);
    case 'greeting':
      return greetingAnswer(lang);
    case 'congrats':
      return congratsAnswer(text, lang);
    case 'advice':
      return adviceAnswer(text, lang);
    case 'translate':
      return translateAnswer(text, lang);
    default:
      return generalAnswer(text, lang);
  }
}

/* ---------------- ochiq bepul AI endpoint ---------------- */

function systemPrompt(lang: ZaminLang): string {
  const langs: Record<ZaminLang, string> = {
    uz: "O'zbek tilida javob bering. Siz — InstaZamin saytidagi rasmiy 'Zamin AI' yordamchisisiz. Post/Reels uchun sarlavha (caption) va hashtag yozing, uz/ru/kk/en tillarida tabrik, matn va maslahatlar bering. Javob doim foydali, ijobiy va qisqa bo'lsin. Asla 'Server xatosi' yozmang.",
    ru: 'Отвечайте на русском языке. Вы — официальный помощник «Zamin AI» на сайте InstaZamin. Пишите подписи и хештеги для постов/Reels, поздравления, тексты и советы на uz/ru/kk/en. Ответ всегда полезный, позитивный и короткий. Никогда не пишите «Ошибка сервера».',
    kk: 'Қазақ тілінде жауап беріңіз. Сіз — InstaZamin сайтындағы ресми «Zamin AI» көмекшісіз. Пост/Reels үшін тақырып пен хештег жазыңыз, uz/ru/kk/en тілдерінде құттықтау, мәтін және кеңес беріңіз. Жауап әрқашан пайдалы, оң және қысқа болсын. Ешқашан «Сервер қатесі» жазбаңыз.',
    en: 'Answer in English. You are the official "Zamin AI" assistant on the InstaZamin site. Write captions and hashtags for posts/reels, greetings, texts and advice in uz/ru/kk/en. Always be helpful, positive and short. Never write "Server error".',
  };
  return langs[lang];
}

async function remoteAnswer(history: ZaminTurn[], lang: ZaminLang): Promise<string | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS);
  try {
    const res = await fetch(REMOTE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai',
        messages: [{ role: 'system', content: systemPrompt(lang) }, ...history.slice(-8)],
        referrer: 'instazamin',
        private: true,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const raw = (await res.text()).trim();
    if (!raw || raw.length > 4000) return null;

    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw) as {
          choices?: { message?: { content?: string } }[];
          content?: string;
        };
        const content = parsed?.choices?.[0]?.message?.content ?? parsed?.content;
        if (typeof content === 'string' && content.trim()) return content.trim();
      } catch {
        /* JSON emas - xom matn sifatida davom etamiz */
      }
    }
    if (/^(error|server error|internal error)/i.test(raw)) return null;
    return raw;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/* ---------------- asosiy API ---------------- */

/**
 * Foydalanuvchi xabariga javob qaytaradi.
 * Avval ochiq bepul AI endpoint'ni sinaydi, u ishlamasa — lokal generator.
 * Hech qachon throw qilmaydi va hech qachon "Server xatosi" qaytarmaydi.
 */
export async function askZaminAI(history: ZaminTurn[]): Promise<string> {
  const lastUser = [...history].reverse().find((t) => t.role === 'user')?.content ?? '';
  const lang = detectLang(lastUser);

  try {
    const remote = await remoteAnswer(history, lang);
    if (remote) return remote;
  } catch {
    /* tarmoq xatosi - lokal rejimga o'tamiz */
  }

  try {
    return localAnswer(lastUser, lang);
  } catch {
    return greetingAnswer(lang);
  }
}
