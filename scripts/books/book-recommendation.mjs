const genreObjects = new Map([
  ["сказка", "сказки"],
  ["народная сказка", "народные сказки"],
  ["реалистическая проза", "реалистическую прозу"],
  ["семейная история", "семейные истории"],
  ["приключения", "приключенческие книги"],
  ["детектив", "детективы"],
  ["юмор", "юмористические книги"],
  ["фэнтези", "фэнтези"],
  ["научная фантастика", "научную фантастику"],
  ["историческая проза", "историческую прозу"],
  ["биография", "биографические книги"],
  ["научно-популярная литература", "познавательные книги"],
  ["документальная литература", "документальные книги"],
  ["поэзия", "стихи"],
]);

const themePrepositional = new Map([
  ["дружба", "дружбе"],
  ["семья", "семье"],
  ["братья и сёстры", "братьях и сёстрах"],
  ["развод родителей", "разводе родителей"],
  ["буллинг", "буллинге"],
  ["первая любовь", "первой любви"],
  ["эмоции", "эмоциях"],
  ["страх", "страхе"],
  ["смерть", "смерти"],
  ["война", "войне"],
  ["инклюзия", "инклюзии"],
  ["принятие себя", "принятии себя"],
  ["ответственность", "ответственности"],
  ["смелость", "смелости"],
  ["доброта", "доброте"],
  ["творчество", "творчестве"],
  ["детектив", "детективе"],
  ["фантастика", "фантастике"],
  ["динозавры", "динозаврах"],
  ["школа", "школе"],
  ["детский сад", "детском саде"],
  ["животные", "животных"],
  ["природа", "природе"],
  ["наука", "науке"],
  ["техника", "технике"],
  ["история", "истории"],
  ["искусство", "искусстве"],
  ["путешествия", "путешествиях"],
  ["взросление", "взрослении"],
  ["самооценка", "самооценке"],
  ["отношения", "отношениях"],
  ["тело", "теле"],
  ["безопасность", "безопасности"],
  ["культурное разнообразие", "культурном разнообразии"],
  ["юмор", "юморе"],
  ["волшебство", "волшебстве"],
  ["приключения", "приключениях"],
  ["космос", "космосе"],
  ["экология", "экологии"],
  ["мифология", "мифологии"],
  ["музыка", "музыке"],
  ["театр", "театре"],
  ["спорт", "спорте"],
  ["морские приключения", "морских приключениях"],
  ["изобретения", "изобретениях"],
]);

const themeGenitive = new Map([
  ["дружба", "дружбы"],
  ["семья", "семьи"],
  ["братья и сёстры", "братьев и сестёр"],
  ["развод родителей", "развода родителей"],
  ["буллинг", "буллинга"],
  ["первая любовь", "первой любви"],
  ["эмоции", "эмоций"],
  ["страх", "страха"],
  ["смерть", "смерти"],
  ["война", "войны"],
  ["инклюзия", "инклюзии"],
  ["принятие себя", "принятия себя"],
  ["ответственность", "ответственности"],
  ["смелость", "смелости"],
  ["доброта", "доброты"],
  ["творчество", "творчества"],
  ["детектив", "детектива"],
  ["фантастика", "фантастики"],
  ["динозавры", "динозавров"],
  ["школа", "школы"],
  ["детский сад", "детского сада"],
  ["животные", "животных"],
  ["природа", "природы"],
  ["наука", "науки"],
  ["техника", "техники"],
  ["история", "истории"],
  ["искусство", "искусства"],
  ["путешествия", "путешествий"],
  ["взросление", "взросления"],
  ["самооценка", "самооценки"],
  ["отношения", "отношений"],
  ["тело", "тела"],
  ["безопасность", "безопасности"],
  ["культурное разнообразие", "культурного разнообразия"],
  ["юмор", "юмора"],
  ["волшебство", "волшебства"],
  ["приключения", "приключений"],
  ["космос", "космоса"],
  ["экология", "экологии"],
  ["мифология", "мифологии"],
  ["музыка", "музыки"],
  ["театр", "театра"],
  ["спорт", "спорта"],
  ["морские приключения", "морских приключений"],
  ["изобретения", "изобретений"],
]);

const moodAdjectives = new Map([
  ["захватывающее", "динамичная"],
  ["смешное", "остроумная"],
  ["спокойное", "неспешная"],
  ["таинственное", "интригующая"],
  ["трогательное", "тёплая"],
  ["уютное", "уютная"],
  ["напряжённое", "напряжённая"],
  ["познавательное", "познавательная"],
]);

function list(values) {
  const clean = [...new Set(values.filter(Boolean))];
  if (clean.length < 2) return clean[0] ?? "";
  return `${clean.slice(0, -1).join(", ")} и ${clean.at(-1)}`;
}

function hash(value = "") {
  let result = 2166136261;
  for (const character of value) {
    result ^= character.codePointAt(0);
    result = Math.imul(result, 16777619) >>> 0;
  }
  return result;
}

function readingPhrase(mode) {
  if (mode === "together") return "чтения вслух со взрослым";
  if (mode === "independent") return "самостоятельного чтения";
  return "совместного и самостоятельного чтения";
}

function volumeNote(book) {
  if (book.pages && book.pages <= 48) return `короткий формат (${book.pages} стр.)`;
  if (book.pages && book.pages <= 140) return `удобный объём — ${book.pages} стр.`;
  if (book.pages && book.pages > 220) return `большая книга на ${book.pages} стр. для чтения по главам`;
  if (book.lengthCategory === "very-short") return "короткий формат на один присест";
  if (book.lengthCategory === "short") return "история на один вечер";
  if (book.lengthCategory === "long") return "книга на несколько вечеров";
  return "";
}

export function formatAgeRange(ageMin, ageMax) {
  const min = Number(ageMin);
  const max = Number(ageMax);
  const unit = (n) => {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return "год";
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "года";
    return "лет";
  };
  if (min === max) return `${min} ${unit(min)}`;
  return `${min}–${max} ${unit(max)}`;
}

export function formatAgeGenitive(ageMin, ageMax) {
  const min = Number(ageMin);
  const max = Number(ageMax);
  const unit = (n) => (n % 10 === 1 && n % 100 !== 11 ? "года" : "лет");
  if (min === max) return `${min} ${unit(min)}`;
  return `${min}–${max} ${unit(max)}`;
}

function aboutPrep(phrase = "") {
  return /^[аиоуэ]/iu.test(String(phrase).trim()) ? `об ${phrase}` : `о ${phrase}`;
}

export function isGeneratedRecommendation(value = "") {
  return /^(?:Подойдёт читателям \d+–\d+ лет|Для читателей \d+–\d+ лет|Если (?:ребёнок|подросток) любит|Подходит детям \d+–\d+ лет|Помогает поговорить с ребёнком о таких темах)/u.test(value);
}

/**
 * Сохраняет настоящую редакционную рекомендацию (если она не шаблонная),
 * а для остальных книг собирает разнообразную, привязанную к фактам карточки
 * справку без повторяющихся клише-зачинов.
 */
export function buildBookRecommendation(book, { force = false } = {}) {
  if (!force && book.whyRecommended?.trim() && !isGeneratedRecommendation(book.whyRecommended)) {
    return book.whyRecommended.trim();
  }

  const age = formatAgeGenitive(book.ageMin, book.ageMax);
  const ageRange = formatAgeRange(book.ageMin, book.ageMax);
  const isTeen = Number(book.ageMin) >= 12;
  const isPreschool = Number(book.ageMax) <= 6;
  const audience = isTeen ? "подросткам" : (isPreschool ? "дошкольникам" : "школьникам");
  const primaryGenre = (book.genres ?? [])[0] ?? "история";
  const genreObject = list((book.genres ?? []).slice(0, 2).map((value) => genreObjects.get(value) ?? value));
  const genreLabel = list((book.genres ?? []).slice(0, 2));
  const themes = (book.themes ?? []).slice(0, 3);
  const themesPrep = list(themes.map((value) => themePrepositional.get(value) ?? value));
  const themesGen = list(themes.map((value) => themeGenitive.get(value) ?? value));
  const firstThemePrep = themes[0] ? (themePrepositional.get(themes[0]) ?? themes[0]) : "";
  const reading = readingPhrase(book.readingMode);
  const about = themesPrep ? aboutPrep(themesPrep) : "";
  const aboutFirst = firstThemePrep ? aboutPrep(firstThemePrep) : "";
  const moodAdj = book.moods?.[0] ? (moodAdjectives.get(book.moods[0]) ?? "") : "";
  const vol = volumeNote(book);
  const publisherNote = book.publisher ? `Издание «${book.publisher}»` : "";
  const seriesNote = book.seriesName && !/^книжки-картинки/iu.test(book.seriesName)
    ? `Входит в серию «${book.seriesName}».`
    : "";
  const bedtimeTail = book.suitableForBedtime ? " Спокойный ритм хорошо подходит для чтения перед сном." : "";

  const candidates = [];

  if (book.suitableForBedtime && about) {
    candidates.push(`Спокойное вечернее чтение на ${ageRange}: ${genreLabel} ${about}. Удобно для ${reading}.${vol ? ` Формат — ${vol}.` : ""}`);
  }
  if (vol && about) {
    candidates.push(`Возрастная рекомендация — ${ageRange} (${vol}). ${moodAdj ? `${moodAdj[0].toUpperCase()}${moodAdj.slice(1)} ` : ""}${primaryGenre} ${about}, формат: ${reading}.`);
  }
  if (seriesNote && about) {
    candidates.push(`${seriesNote} Хороший вариант на ${ageRange} для ${reading}, когда интересен разговор ${about}.${bedtimeTail}`);
  }
  if (publisherNote && about) {
    candidates.push(`${publisherNote} рассчитано на ${ageRange}. В основе — ${genreLabel} ${about}, удобно для ${reading}.${bedtimeTail}`);
  }
  if (moodAdj && aboutFirst) {
    candidates.push(`${moodAdj[0].toUpperCase()}${moodAdj.slice(1)} книга на ${ageRange}: в центре сюжета — разговор ${aboutFirst}. Подойдёт для ${reading}.${bedtimeTail}`);
  }
  if (themesGen) {
    candidates.push(`Удачный выбор ${audience} ${age}, которым близки темы ${themesGen}. Формат чтения — ${reading}.${vol ? ` По объёму это ${vol}.` : ""}`);
    candidates.push(`Книга на ${ageRange}, с которой легко обсудить вопросы ${themesGen}. Жанр — ${genreLabel}, подходит для ${reading}.`);
    candidates.push(`Сюжет ${about} адресован ${audience} ${age} и опирается на ${genreObject}. Удобно брать для ${reading}.${bedtimeTail}`);
    candidates.push(`На ${ageRange} книга открывает разговор ${about}. Сочетание «${genreLabel}» хорошо ложится на ${reading}.${vol ? ` ${vol[0].toUpperCase()}${vol.slice(1)}.` : ""}`);
    candidates.push(`Рекомендуем ${audience} ${age} для ${reading}: ${genreLabel} с акцентом на темы ${themesGen}.${bedtimeTail}`);
    candidates.push(`Хорошо работает в возрасте ${age}, когда хочется почитать ${genreObject} ${about}. Рассчитана на ${reading}.`);
    candidates.push(`Для возраста ${ageRange} подойдёт эта ${genreLabel} ${about}, формат — ${reading}.${vol ? ` Объём — ${vol}.` : ""}`);
    candidates.push(`Тем, кто ищет ${genreObject} на ${ageRange}, стоит обратить внимание на эту историю ${about}. Подходит для ${reading}.`);
    candidates.push(`Оптимальный возраст — ${ageRange}: здесь соединяются ${genreLabel} и темы ${themesGen}. Можно выбрать для ${reading}.`);
    candidates.push(`Читателям от ${book.ageMin} до ${book.ageMax} лет: ${genreLabel} ${about}. Органично подходит для ${reading}.${bedtimeTail}`);
  } else {
    candidates.push(`Рекомендация НЭН на ${ageRange}: ${genreLabel} для ${reading}.${vol ? ` ${vol[0].toUpperCase()}${vol.slice(1)}.` : ""}`);
    candidates.push(`Книга адресована ${audience} ${age} — ${genreLabel}, рассчитанная на ${reading}.${bedtimeTail}`);
  }

  const h = hash(`${book.id}|${book.title}|${book.author}`);
  return candidates[h % candidates.length].replace(/\s{2,}/g, " ").trim();
}
