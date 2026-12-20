// Гигиена каталога книг: нормализация имён авторов, очистка названий и серий
// от служебных приставок/форматов издательств, схлопывание дублей изданий одного
// произведения с сохранением редиректов, и пометка слишком коротких карточек.

const AUTHOR_CANONICAL_MAP = new Map([
  // Опечатки и регистр
  ["Виталий Бянки", "Виталий Бианки"],
  ["Ерик Булатов", "Эрик Булатов"],
  ["Едуард Успенский", "Эдуард Успенский"],
  ["юлия Кузнецова", "Юлия Кузнецова"],
  ["Льюис Кэррол", "Льюис Кэрролл"],
  ["Г.-Х. Андерсен", "Ханс Кристиан Андерсен"],
  ["Кир Булычев", "Кир Булычёв"],
  ["Булычев Кир", "Кир Булычёв"],
  ["Юлия Беме", "Юлия Бёме"],
  ["Прюнь, Тибо", "Тибо Прюнь"],
  // Перевёрнутые «Фамилия Имя» (в основном импорт Clever) → «Имя Фамилия»
  ["Ульева Елена", "Елена Ульева"],
  ["Скоттон Роб", "Роб Скоттон"],
  ["Весова Юлия", "Юлия Весова"],
  ["Чапмен Джейн", "Джейн Чапмен"],
  ["Шеффлер Аксель", "Аксель Шеффлер"],
  ["Батлер М. Кристина", "М. Кристина Батлер"],
  ["Шульц Бьянка", "Бьянка Шульц"],
  ["Мендес Наталия", "Наталия Мендес"],
  ["Фельдман Елена", "Елена Фельдман"],
  ["Войцеховский Борис", "Борис Войцеховский"],
  ["Амьо Карин-Мари", "Карин-Мари Амьо"],
  ["Сальзано Тамми", "Тамми Сальзано"],
  ["Маурик ван Рон", "Рон ван Маурик"],
  ["Кампелло Джудитта", "Джудитта Кампелло"],
  ["Фогель Майя", "Майя Фогель"],
  ["Брайт Пол", "Пол Брайт"],
  ["Кордерой Трейси", "Трейси Кордерой"],
  ["Нойдерт Цее", "Цее Нойдерт"],
  ["Гайдар Аркадий", "Аркадий Гайдар"],
  ["Данилова Лида", "Лида Данилова"],
  ["Лисаченко Алексей", "Алексей Лисаченко"],
  ["Ричардсон Стив", "Стив Ричардсон"],
  ["Симбирская Юлия", "Юлия Симбирская"],
  ["Ушинский Константин", "Константин Ушинский"],
  ["Русинова Евгения", "Евгения Русинова"],
  ["Мерсмейер Улла", "Улла Мерсмейер"],
  ["Леду Стефани", "Стефани Леду"],
  ["Тильман Кристиан", "Кристиан Тильман"],
  ["Риччи Элисон", "Элисон Риччи"],
  ["Смолмен Стив", "Стив Смолмен"],
  ["Джонс Стелла Дж.", "Стелла Дж. Джонс"],
  ["Харкер Джиллиан", "Джиллиан Харкер"],
  ["Джулиано Ларисса", "Ларисса Джулиано"],
  ["Райтмейер Андреа", "Андреа Райтмейер"],
  ["Снесарь Андрей", "Андрей Снесарь"],
  ["Кэри Джемма", "Джемма Кэри"],
  ["Оттеншлегер Мадлен", "Мадлен Оттеншлегер"],
  ["Финн Маура", "Маура Финн"],
  ["Фогель Кирстен", "Кирстен Фогель"],
  ["Бедуэ Тьерри", "Тьерри Бедуэ"],
  ["Беляева Марина", "Марина Беляева"],
  ["Розе Барбара", "Барбара Розе"],
  ["Кольб Суза", "Суза Кольб"],
  ["Перро Шарль", "Шарль Перро"],
  ["Арлен Александр", "Александр Арлен"],
  ["Андерсен Ханс Кристиан", "Ханс Кристиан Андерсен"],
  ["Браун Маргарет Уайз", "Маргарет Уайз Браун"],
  ["Толстой Алексей", "Алексей Толстой"],
  ["Стивенсон Роберт Льюис", "Роберт Льюис Стивенсон"],
  ["Лаврова Светлана", "Светлана Лаврова"],
  ["Зайцева Александра", "Александра Зайцева"],
  ["Басова Евгения", "Евгения Басова"],
  ["Востоков Станислав", "Станислав Востоков"],
  ["Пушкин Александр", "Александр Пушкин"],
  ["Фридман Клэр", "Клэр Фридман"],
  ["Энглер Михаэль", "Михаэль Энглер"],
  ["Валаханович Ксения", "Ксения Валаханович"],
  ["Ауэр Маргит", "Маргит Ауэр"],
  ["Гофман Эрнст Теодор Амадей", "Эрнст Теодор Амадей Гофман"],
  ["Беккерхофф Флориан", "Флориан Беккерхофф"],
  ["Хиросима Рэйко", "Рэйко Хиросима"],
  ["Дефо Даниель", "Даниель Дефо"],
  ["Бэгели Элизабет", "Элизабет Бэгели"],
  ["Браумэрт Мелани", "Мелани Браумэрт"],
  ["Ланда Норберт", "Норберт Ланда"],
  ["Шоу Фиона", "Фиона Шоу"],
]);

export function normalizeAuthorName(author) {
  if (!author || typeof author !== "string") return author;
  return author
    .split(";")
    .map((part) => {
      const trimmed = part.trim();
      return AUTHOR_CANONICAL_MAP.get(trimmed) ?? trimmed;
    })
    .filter(Boolean)
    .join("; ");
}

// Служебные префиксы форматов/серий издательств, попавшие в начало названия.
// При очистке переносим в seriesName (если там пусто), но убираем из H1 и слага.
const PUBLISHER_TITLE_PREFIXES = [
  /^Книжки-картинки\s*\(мягкая обложка\)\.\s+/iu,
  /^Книжки-картинки\s+с\s+наклейками\.\s+/iu,
  /^Книжки-картинки\.\s+/iu,
  /^Большая сказочная серия\.\s+/iu,
  /^CLEVER-чтение\.\s+/iu,
  /^Золотая классика для детей\.\s+/iu,
  /^Библиотека приключений\s*\(мягкая обложка\)\.\s+/iu,
  /^Библиотека приключений\.\s+/iu,
  /^Сказки для малышей\.\s+Книжки-картонки\.\s+/iu,
  /^Семейные сказки\.\s+Книжки-картинки\.\s+/iu,
];

const SERIES_BINDING_NOISE_RE = /\s*\((?:мягкая обложка|тв[её]рдый перепл[её]т|в суперобложке|paperback|hardcover)\)/giu;

const EDITION_SUFFIX_PATTERNS = [
  /\s*\(\s*\d+-?е\s+изд(?:\.|ание)?\s*\)/giu,
  /\s+\d+-?е\s+изд(?:\.|ание)?$/giu,
  /\s*\(\s*(?:мягкая обложка|тв[её]рдый перепл[её]т|в суперобложке|paperback|hardcover|подарочное издание|новое издание)\s*\)/giu,
  /\s+(?:paperback|в суперобложке)$/giu,
];

// Префиксы серий, которые не стоит превращать в публичные SEO-хабы серий
export const NON_HUB_SERIES_NAMES = new Set([
  "Вне серий",
  "Книжки-картинки",
  "Книжки-картинки с наклейками",
  "Книжки-картонки",
  "Для самых маленьких",
  "Лучшее детям",
  "Интересное чтение",
  "Поэтическая серия",
  "Стихи для малышей",
  "Сказка на ночь",
  "Семейные сказки",
  "Большая сказочная серия",
  "Clever-чтение",
  "CLEVER-чтение",
  "Золотая классика для детей",
  "Библиотека приключений",
]);

export function cleanBookTitleAndSeries(book) {
  let title = String(book.title || "").trim();
  let seriesName = typeof book.seriesName === "string" ? book.seriesName.trim() : undefined;

  for (const re of PUBLISHER_TITLE_PREFIXES) {
    if (re.test(title)) {
      const stripped = title.replace(re, "").trim();
      if (stripped.length >= 2) title = stripped;
      break;
    }
  }

  for (const re of EDITION_SUFFIX_PATTERNS) {
    const stripped = title.replace(re, "").trim();
    if (stripped.length >= 2) title = stripped;
  }

  // Также убираем «(мягкая обложка)» из середины вроде «Приключения Ежульки (мягкая обложка). ...»
  title = title.replace(SERIES_BINDING_NOISE_RE, "").replace(/\s{2,}/g, " ").replace(/\s+\./g, ".").trim();

  if (seriesName) {
    seriesName = seriesName.replace(SERIES_BINDING_NOISE_RE, "").replace(/\s{2,}/g, " ").trim();
    if (!seriesName || /^вне серий$/iu.test(seriesName)) seriesName = undefined;
  }

  return { title, seriesName };
}

export function normalizeTitleKey(title = "") {
  return String(title)
    .toLowerCase()
    .replace(/ё/g, "е")
    // Убираем упоминания иллюстраторов/художников в скобках при сравнении произведений
    .replace(/\([^)]*(?:ил\.|иллюстр|рис\.|худож|пер\.|изд|обложк|перепл|paperback|hardcover)[^)]*\)/gu, " ")
    .replace(/[^a-zа-я0-9]+/gu, " ")
    .trim();
}

function authorTokens(author = "") {
  return String(author)
    .toLowerCase()
    .replace(/ё/g, "е")
    .split(/[;,\s]+/u)
    .map((t) => t.replace(/\.+$/u, "").trim())
    .filter((t) => t.length >= 2);
}

function primarySurname(author = "") {
  const first = String(author).toLowerCase().replace(/ё/g, "е").split(/[;,]/u)[0].trim();
  const parts = first.split(/\s+/u).filter(Boolean);
  if (!parts.length) return "";
  if (parts.length > 1 && /^[а-яa-z]\.?$/u.test(parts[parts.length - 1])) return parts[0];
  return parts[parts.length - 1];
}

// Классические и народные произведения, у которых разные издания указывают в author
// переводчика, иллюстратора или пересказчика вместо/помимо автора.
const SINGLE_WORK_CLASSICS = new Set([
  "маленький принц",
  "алиса в стране чудес",
  "ежик в тумане",
  "снежная королева",
  "щелкунчик и мышиный король",
  "остров сокровищ",
  "робинзон крузо",
  "золушка",
  "три поросенка",
  "колобок",
  "заюшкина избушка",
  "волк и козлята",
  "три медведя",
  "волшебник изумрудного города",
]);

function sameWorkAuthors(a, b, titleKey) {
  if (SINGLE_WORK_CLASSICS.has(titleKey)) return true;

  const sA = primarySurname(a);
  const sB = primarySurname(b);
  if (sA && sB && sA === sB) return true;

  const tA = new Set(authorTokens(a));
  const tB = new Set(authorTokens(b));
  if (!tA.size || !tB.size) return false;

  // Один автор целиком содержится в списке соавторов другого издания («Фанни Бритт» ⊂ «Изабель Арсено; Фанни Бритт»)
  const aInB = [...tA].every((t) => tB.has(t));
  const bInA = [...tB].every((t) => tA.has(t));
  if (aInB || bInA) return true;

  // Совпадают по фамилии при разном порядке слов («Роб Скоттон» vs «Скоттон Роб»)
  const intersection = [...tA].filter((t) => tB.has(t));
  if (intersection.length >= 2) return true;
  if (intersection.length === 1 && intersection[0].length >= 5 && (tA.size === 1 || tB.size === 1)) return true;

  return false;
}

function survivorScore(book, { featuredIds, collectionBookIds, coverCache }) {
  let score = 0;
  if (featuredIds.has(book.id)) score += 10000;
  if (collectionBookIds.has(book.id)) score += 5000;
  // Предпочитаем карточку без упоминания иллюстратора/издания в заголовке
  if (!/\((?:ил\.|иллюстр|рис\.|\d+-?е изд)/iu.test(book.title)) score += 600;
  if (book.cover?.url && coverCache[book.cover.url]) score += 300;
  if (book.shortDescription) score += Math.min(book.shortDescription.length, 600);
  if (book.fullDescription) score += Math.min(book.fullDescription.length, 400) * 0.3;
  if (book.pages) score += 80;
  if (book.isbn13) score += 60;
  if (book.publisher) score += 40;
  if (book.publicationYear) score += 30;
  if (book.translator) score += 25;
  // Редакционные карточки НЭН (nen-*, nen-bv2-*) предпочтительнее сырых импортов при равных баллах
  if (String(book.id).startsWith("nen-")) score += 150;
  return score;
}

function mergeEditionMetadata(survivor, duplicates) {
  const merged = { ...survivor };
  const isOl = String(survivor.id).startsWith("ol-");

  for (const dup of duplicates) {
    // Полное описание переносим безопасно, если у каноничной записи его нет или оно короче
    const dupBestDesc = (dup.fullDescription && dup.fullDescription.length > (dup.shortDescription?.length || 0))
      ? dup.fullDescription
      : dup.shortDescription;
    if (!merged.fullDescription && dupBestDesc && dupBestDesc.length > (merged.shortDescription?.length || 0) + 60) {
      merged.fullDescription = dupBestDesc;
    }
    // Для нерегламентированных по provenance записей (не ol-*) улучшаем слишком короткий shortDescription
    if (!isOl && (merged.shortDescription?.length || 0) < 150 && dup.shortDescription && dup.shortDescription.length > (merged.shortDescription?.length || 0) + 40) {
      merged.shortDescription = dup.shortDescription;
    }
    if (!merged.pages && dup.pages) merged.pages = dup.pages;
    if (!merged.publicationYear && dup.publicationYear) merged.publicationYear = dup.publicationYear;
    if (!merged.translator && dup.translator) merged.translator = dup.translator;
    if (!merged.seriesName && dup.seriesName) merged.seriesName = dup.seriesName;
    if (!merged.publisher && dup.publisher) merged.publisher = dup.publisher;
    if (!merged.cover && dup.cover) merged.cover = dup.cover;
    // Если у каноничной записи заголовок всё ещё с "(ил. ...)", а у дубля чистый — берём чистый
    if (/\((?:ил\.|иллюстр|рис\.)/iu.test(merged.title) && !/\((?:ил\.|иллюстр|рис\.)/iu.test(dup.title)) {
      merged.title = dup.title;
    }
    // Если у каноничной записи указан переводчик/иллюстратор вместо автора, а у классика есть нормальный автор
    if (SINGLE_WORK_CLASSICS.has(normalizeTitleKey(merged.title))) {
      const badAuthor = /^(?:Нора Галь|Клаудиа Бордин|Loputyn|Оксана Викторова|Е\. Смирнова)/iu;
      if (badAuthor.test(merged.author) && !badAuthor.test(dup.author)) {
        merged.author = dup.author;
      }
    }
  }

  return merged;
}

/**
 * Группирует и схлопывает дубли изданий одного произведения.
 * Возвращает каноничный список книг, карту collapsedId -> survivorId и отчёт.
 */
export function deduplicateWorks(books, { featuredIds = new Set(), collectionBookIds = new Set(), coverCache = {} } = {}) {
  const byTitleKey = new Map();
  for (const book of books) {
    const key = normalizeTitleKey(book.title);
    if (!byTitleKey.has(key)) byTitleKey.set(key, []);
    byTitleKey.get(key).push(book);
  }

  const survivors = [];
  const collapsedMap = new Map();
  const groupsReport = [];

  for (const [titleKey, bucket] of byTitleKey.entries()) {
    if (bucket.length === 1) {
      survivors.push(bucket[0]);
      continue;
    }

    // Разбиваем bucket на кластеры одного произведения (учитывая соавторов и классику)
    const clusters = [];
    for (const book of bucket) {
      const targetCluster = clusters.find((cluster) =>
        cluster.some((member) => sameWorkAuthors(member.author, book.author, titleKey))
      );
      if (targetCluster) targetCluster.push(book);
      else clusters.push([book]);
    }

    for (const cluster of clusters) {
      if (cluster.length === 1) {
        survivors.push(cluster[0]);
        continue;
      }
      const ranked = [...cluster].sort((a, b) => {
        const diff = survivorScore(b, { featuredIds, collectionBookIds, coverCache })
          - survivorScore(a, { featuredIds, collectionBookIds, coverCache });
        if (diff !== 0) return diff;
        return String(a.id).localeCompare(String(b.id));
      });
      const winner = ranked[0];
      const losers = ranked.slice(1);
      const enriched = mergeEditionMetadata(winner, losers);
      survivors.push(enriched);

      for (const loser of losers) {
        collapsedMap.set(loser.id, enriched.id);
      }
      groupsReport.push({
        titleKey,
        canonicalId: enriched.id,
        canonicalTitle: enriched.title,
        canonicalAuthor: enriched.author,
        collapsed: losers.map((l) => ({ id: l.id, title: l.title, author: l.author })),
      });
    }
  }

  // Сохраняем исходный стабильный порядок книг
  const orderIndex = new Map(books.map((b, i) => [b.id, i]));
  survivors.sort((a, b) => (orderIndex.get(a.id) ?? 0) - (orderIndex.get(b.id) ?? 0));

  return {
    books: survivors,
    collapsedMap,
    report: groupsReport,
  };
}

/**
 * Помечаем как noIndex только действительно пустые/заглушечные карточки (<48 символов
 * без полного описания и не входящие ни в одну редакционную подборку).
 */
export function isThinBook(book, collectionBookIds = new Set()) {
  if (collectionBookIds.has(book.id) || book.featured) return false;
  const shortLen = String(book.shortDescription || "").trim().length;
  const fullLen = String(book.fullDescription || "").trim().length;
  return shortLen < 48 && fullLen < 80;
}
