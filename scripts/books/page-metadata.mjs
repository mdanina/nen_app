// Заголовки страниц собираются на сборке (постоянные страницы), в PHP SSR и в приложении.
// Правило: родительский интент («на какой возраст, о чём книга»), аудитория строго по возрасту.

export function audienceLabel({ ageMin, ageMax }) {
  if (ageMin >= 12) return "книга для подростков";
  if (ageMax <= 6) return "книга для дошкольников";
  return "книга для детей";
}

function cleanAuthorForTitle(author = "") {
  const first = String(author).split(";")[0].trim();
  if (!first || /^(?:народная сказка|разные авторы|коллектив авторов|русская народная|английская народная)/iu.test(first)) {
    return "";
  }
  return first;
}

export function bookTitleTag(book) {
  const title = String(book.title ?? "Книга").trim();
  const age = book.ageLabel ? String(book.ageLabel).trim() : "";
  const author = cleanAuthorForTitle(book.author);
  const isTeen = Number(book.ageMin) >= 12;
  const suffix = " | НЭН";

  if (isTeen) {
    const withAuthor = author
      ? `«${title}» (${author}) — для подростков${age ? ` ${age}` : ""}, о чём книга${suffix}`
      : `«${title}» — для подростков${age ? ` ${age}` : ""}, о чём книга${suffix}`;
    if (withAuthor.length <= 78) return withAuthor;
    const compact = author
      ? `«${title}» (${author}) — для подростков${age ? ` ${age}` : ""}${suffix}`
      : `«${title}» — книга для подростков${age ? ` ${age}` : ""}${suffix}`;
    if (compact.length <= 78) return compact;
    return `«${title}» — книга для подростков${age ? ` ${age}` : ""}${suffix}`;
  }

  if (author) {
    const full = age
      ? `«${title}» (${author}) — на какой возраст (${age}), о чём книга${suffix}`
      : `«${title}» (${author}) — на какой возраст, о чём книга${suffix}`;
    if (full.length <= 78) return full;
    const medium = age
      ? `«${title}» (${author}) — ${age}, о чём книга${suffix}`
      : `«${title}» (${author}) — о чём книга${suffix}`;
    if (medium.length <= 78) return medium;
  }

  const noAuthor = age
    ? `«${title}» — на какой возраст (${age}), о чём книга${suffix}`
    : `«${title}» — ${audienceLabel(book)}${suffix}`;
  if (noAuthor.length <= 78) return noAuthor;

  return `«${title}» — ${audienceLabel(book)}${age ? ` ${age}` : ""}${suffix}`;
}

export function catalogAudience(books) {
  const ages = books.map((book) => book.ageMin).filter(Number.isFinite);
  if (!ages.length) return "";
  return `В каталоге ${books.length} книг с рекомендациями от ${Math.min(...ages)} лет.`;
}
