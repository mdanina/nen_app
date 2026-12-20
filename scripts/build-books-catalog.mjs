import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { classifyCatalogBook } from "./books/fiction-classifier.mjs";
import { fixGeneratedAuthorCases } from "./books/russian-morphology.mjs";
import { buildBookRecommendation, formatAgeRange, isGeneratedRecommendation } from "./books/book-recommendation.mjs";
import { assignPublicSlugs } from "./books/public-slug.mjs";
import { normalizeTypography } from "./books/typography.mjs";
import {
  cleanBookTitleAndSeries,
  deduplicateWorks,
  isThinBook,
  normalizeAuthorName,
} from "./books/catalog-hygiene.mjs";
import { writeSeoHubsAndPages } from "./books/build-seo-hubs.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const legacyPath = resolve(root, "data/source/catalog-full.json");
const v2Path = resolve(root, "data/source/books-v2.json");
const importedPath = resolve(root, "data/source/openlibrary-books.json");
const importedExclusionsPath = resolve(root, "data/source/openlibrary-books-excluded.json");
const curatedPublisherPath = resolve(root, "data/source/curated-publisher-books.json");
const curatedMultiPublisherPath = resolve(root, "data/source/curated-multi-publisher-books.json");
const curatedPriorityPublisherPath = resolve(root, "data/source/curated-priority-publisher-books.json");
const curatedOfficialFictionPath = resolve(root, "data/source/curated-official-fiction-books.json");
const nenCollectionBooksPath = resolve(root, "data/source/nen-collection-books.json");
const annotationOverridesPath = resolve(root, "data/source/book-annotation-overrides.json");
const officialCoverOverridesPath = resolve(root, "data/source/official-cover-overrides.json");
const coverAssignmentCorrectionsPath = resolve(root, "data/source/cover-assignment-corrections.json");
const officialMetadataOverridesPath = resolve(root, "data/source/official-metadata-overrides.json");
const catalogMaintenanceExclusionsPath = resolve(root, "data/source/catalog-maintenance-exclusions.json");
const targetPath = resolve(root, "data/generated/books.json");
const fictionExcludedReportPath = resolve(root, "data/reports/fiction-catalog-excluded.json");
const fictionAmbiguousReportPath = resolve(root, "data/reports/ambiguous-review.json");
const slugRenameReportPath = resolve(root, "data/reports/public-slug-rename.json");
const workDedupReportPath = resolve(root, "data/reports/work-deduplication.json");
const legacyBookSlugsPath = resolve(root, "data/source/legacy-book-slugs.json");
// Статика приложения: Vite копирует public/ в dist как есть.
const runtimeCatalogDir = resolve(root, "apps/books/public/data");
const coverCacheManifestPath = resolve(root, "data/generated/cover-cache.json");
const legacySource = JSON.parse(await readFile(legacyPath, "utf8"));
const v2Source = JSON.parse(await readFile(v2Path, "utf8"));
const importedSource = JSON.parse(await readFile(importedPath, "utf8"));
const importedExclusions = JSON.parse(await readFile(importedExclusionsPath, "utf8"));
const curatedPublisherSource = JSON.parse(await readFile(curatedPublisherPath, "utf8"));
const curatedMultiPublisherSource = JSON.parse(await readFile(curatedMultiPublisherPath, "utf8"));
const curatedPriorityPublisherSource = JSON.parse(await readFile(curatedPriorityPublisherPath, "utf8"));
const curatedOfficialFictionSource = JSON.parse(await readFile(curatedOfficialFictionPath, "utf8"));
const nenCollectionSource = JSON.parse(await readFile(nenCollectionBooksPath, "utf8"));
const annotationOverrides = JSON.parse(await readFile(annotationOverridesPath, "utf8"));
const officialCoverOverrides = JSON.parse(await readFile(officialCoverOverridesPath, "utf8"));
const coverAssignmentCorrections = JSON.parse(await readFile(coverAssignmentCorrectionsPath, "utf8").catch(() => "{\"invalidAssignments\":[],\"reassignments\":[]}"));
const officialMetadataOverrides = JSON.parse(await readFile(officialMetadataOverridesPath, "utf8"));
const catalogMaintenanceExclusions = JSON.parse(await readFile(catalogMaintenanceExclusionsPath, "utf8").catch(() => "[]"));
const annotationById = new Map(annotationOverrides.map((item) => [item.id, item]));
const officialCoverById = new Map(officialCoverOverrides.map((item) => [item.id, item.cover]));
const invalidCoverAssignmentsById = new Map();
for (const item of coverAssignmentCorrections.invalidAssignments) {
  if (!invalidCoverAssignmentsById.has(item.id)) invalidCoverAssignmentsById.set(item.id, []);
  invalidCoverAssignmentsById.get(item.id).push(item);
}
const reassignedCoverById = new Map(coverAssignmentCorrections.reassignments.map((item) => [item.targetId, item.cover]));
const officialMetadataById = new Map(officialMetadataOverrides.map((item) => [item.id, item]));
const catalogMaintenanceExcludedIds = new Set(catalogMaintenanceExclusions.map((item) => item.id));

const allowed = {
  readingMode: new Set(["independent", "together", "both"]),
  lengthCategory: new Set(["very-short", "short", "medium", "long"]),
  languageDifficulty: new Set(["easy", "medium", "advanced"]),
  bookFormats: new Set(["картонная книга", "книжка-картинка", "первое самостоятельное чтение", "книга с короткими главами", "повесть", "роман", "графический роман", "комикс", "сборник", "поэзия", "иллюстрированный нон-фикшн", "энциклопедия", "книга-игра"]),
  genres: new Set(["сказка", "реалистическая проза", "семейная история", "приключения", "детектив", "юмор", "фэнтези", "научная фантастика", "историческая проза", "биография", "научно-популярная литература", "документальная литература", "поэзия"]),
  themes: new Set(["дружба", "семья", "братья и сёстры", "развод родителей", "школа", "буллинг", "первая любовь", "детский сад", "животные", "природа", "наука", "техника", "история", "искусство", "путешествия", "взросление", "самооценка", "эмоции", "страх", "смерть", "война", "инклюзия", "принятие себя", "ответственность", "смелость", "доброта", "отношения", "тело", "безопасность", "культурное разнообразие", "юмор", "волшебство", "приключения", "детектив", "фантастика", "динозавры", "творчество", "космос", "экология", "мифология", "музыка", "театр", "спорт", "морские приключения", "изобретения"]),
  lifeSituations: new Set(["перед сном", "начало детского сада", "начало школы", "смена школы", "первое самостоятельное чтение", "ребёнок не любит читать", "переезд", "эмиграция", "развод родителей", "рождение брата или сестры", "семейный конфликт", "разлука с близким", "болезнь или больница", "утрата", "буллинг", "трудности с дружбой", "важные перемены", "разговор о безопасности", "совместное семейное обсуждение"]),
  emotionalStates: new Set(["тревожится", "боится", "грустит", "злится", "ревнует", "чувствует себя одиноко", "устал или перегружен", "стесняется", "не уверен в себе", "переживает перемены", "нуждается в поддержке", "хочет успокоиться", "хочет посмеяться", "скучает", "хочет узнать новое"]),
  moods: new Set(["захватывающее", "смешное", "спокойное", "таинственное", "трогательное", "уютное", "напряжённое", "познавательное"]),
};

function compact(values) { return Array.isArray(values) ? [...new Set(values.filter(Boolean))] : []; }
function readingMode(item) {
  if (item.suitableForIndependentUse && item.suitableForFamily) return "both";
  return item.suitableForIndependentUse ? "independent" : "together";
}
function lengthCategory(item) {
  if (item.durationCategory === "длинная книга" || (item.pageCount ?? 0) > 250) return "long";
  if (item.durationCategory === "на несколько вечеров" || (item.pageCount ?? 0) > 80) return "medium";
  if (item.durationCategory === "на один вечер") return "short";
  return "very-short";
}
function description(item) {
  if (item.shortDescription?.trim()) return item.shortDescription.trim();
  const genre = item.genres?.[0] ? `${item.genres[0][0].toLocaleUpperCase("ru")}${item.genres[0].slice(1)}` : "История";
  const themes = compact(item.interests).slice(0, 3).join(", ");
  return `${genre}${themes ? ` о темах: ${themes}` : ""}. Рекомендована НЭН детям ${item.recommendedAgeMin}–${item.recommendedAgeMax} лет.`;
}
function why(item) {
  if (item.editorialNote?.trim()) return item.editorialNote.trim();
  const themes = compact(item.interests).slice(0, 2).join(" и ");
  return themes ? `Помогает поговорить с ребёнком о таких темах, как ${themes}.` : `Подходит детям ${item.recommendedAgeMin}–${item.recommendedAgeMax} лет для совместного знакомства с историей.`;
}
function classicOrModern(item) {
  const label = String(item.categoryLabel ?? "").toLocaleLowerCase("ru");
  if (item.contentType === "fairy-tale" || label.includes("классичес")) return "classic";
  if (label.includes("современн")) return "modern";
  return undefined;
}
function legacyBook(item) {
  return {
    id: item.id, slug: item.slug, title: item.title, originalTitle: item.originalTitle || undefined,
    author: item.creator || "Автор не указан", shortDescription: description(item),
    fullDescription: item.shortDescription?.trim() || undefined, whyRecommended: why(item), coverUrl: item.imageUrl || undefined,
    ageMin: item.recommendedAgeMin, ageMax: item.recommendedAgeMax, ageLabel: `${item.recommendedAgeMin}–${item.recommendedAgeMax} лет`,
    readingMode: readingMode(item), genres: compact(item.genres), themes: compact(item.interests), moods: compact(item.moods),
    suitableForBedtime: Boolean(item.suitableForBedtime), lengthCategory: lengthCategory(item), lengthLabel: item.durationCategory || undefined,
    pages: item.pageCount || undefined, classicOrModern: classicOrModern(item), sensitiveTopics: [], sensitiveTopicsReviewed: false,
    officialAgeRating: item.officialAgeRatingSource ? item.officialAgeRatingRu || undefined : undefined,
    officialAgeRatingSource: item.officialAgeRatingSource || undefined, sourceUpdatedAt: item.updatedAt || undefined, status: "published",
  };
}

function assertString(item, field) {
  if (typeof item[field] !== "string" || !item[field].trim()) throw new Error(`v2 ${item.id ?? "без id"}: отсутствует ${field}`);
}
function assertVocabulary(item, field) {
  if (!Array.isArray(item[field]) || (field !== "lifeSituations" && field !== "emotionalStates" && item[field].length === 0)) throw new Error(`v2 ${item.id}: поле ${field} должно быть массивом`);
  const unknown = item[field].filter((value) => !allowed[field].has(value));
  if (unknown.length) throw new Error(`v2 ${item.id}: неизвестные ${field}: ${unknown.join(", ")}`);
}
function validateV2(item) {
  if (item.schemaVersion !== 2) throw new Error(`v2 ${item.id ?? "без id"}: неверная версия схемы`);
  for (const field of ["id", "slug", "title", "shortDescription", "whyRecommended", "identificationStatus"]) assertString(item, field);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug)) throw new Error(`v2 ${item.id}: некорректный slug`);
  if (!Array.isArray(item.authors) || !item.authors.length || item.authors.some((author) => !String(author).trim())) throw new Error(`v2 ${item.id}: нужен хотя бы один автор`);
  if (!Number.isInteger(item.ageMin) || !Number.isInteger(item.ageMax) || item.ageMin < 0 || item.ageMax > 17 || item.ageMin > item.ageMax) throw new Error(`v2 ${item.id}: некорректный возраст`);
  if (!allowed.readingMode.has(item.readingMode)) throw new Error(`v2 ${item.id}: неизвестный формат чтения`);
  for (const field of ["bookFormats", "genres", "themes", "lifeSituations", "emotionalStates", "moods"]) assertVocabulary(item, field);
  if (item.languageDifficulty && !allowed.languageDifficulty.has(item.languageDifficulty)) throw new Error(`v2 ${item.id}: неизвестная сложность языка`);
  if (item.lengthCategory && !allowed.lengthCategory.has(item.lengthCategory)) throw new Error(`v2 ${item.id}: неизвестный объём`);
  if (!Array.isArray(item.sensitiveTopics) || item.sensitiveTopicsReviewed !== true) throw new Error(`v2 ${item.id}: чувствительные темы не проверены`);
  if (item.identificationStatus === "identified" && !/^97[89]\d{10}$/.test(item.isbn13 ?? "")) throw new Error(`v2 ${item.id}: identified требует ISBN-13`);
  if (item.isbn13 && !/^97[89]\d{10}$/.test(item.isbn13)) throw new Error(`v2 ${item.id}: некорректный ISBN-13`);
  if (!item.cover || !["local", "external", "placeholder"].includes(item.cover.kind)) throw new Error(`v2 ${item.id}: отсутствует cover`);
  if (item.cover.kind === "placeholder" && item.cover.rightsStatus !== "not-required") throw new Error(`v2 ${item.id}: placeholder должен иметь not-required`);
  if (item.cover.kind === "external") {
    if (item.cover.rightsStatus !== "external-display-only" || !item.cover.url || !item.cover.temporary) throw new Error(`v2 ${item.id}: внешняя обложка должна быть временной и разрешённой для внешнего показа`);
    if (!item.isbn13 || item.cover.isbn13 !== item.isbn13) throw new Error(`v2 ${item.id}: ISBN внешней обложки не совпадает с книгой`);
  }
}
function v2Book(item) {
  validateV2(item);
  return {
    id: item.id, slug: item.slug, title: item.title, originalTitle: item.originalTitle || undefined,
    author: item.authors.join("; "), shortDescription: item.shortDescription.trim(), fullDescription: item.fullDescription?.trim() || undefined,
    whyRecommended: item.whyRecommended.trim(), cover: item.cover, identificationStatus: item.identificationStatus,
    isbn13: item.isbn13 || undefined, publisher: item.publisher || undefined, publicationYear: item.publicationYear || undefined,
    seriesName: item.seriesName || undefined, translator: item.translator || undefined,
    bibliographicSources: compact(item.bibliographicSources), ageMin: item.ageMin, ageMax: item.ageMax, ageLabel: `${item.ageMin}–${item.ageMax} лет`,
    readingMode: item.readingMode, bookFormats: compact(item.bookFormats), genres: compact(item.genres), themes: compact(item.themes),
    lifeSituations: compact(item.lifeSituations), emotionalStates: compact(item.emotionalStates), moods: compact(item.moods),
    suitableForBedtime: Boolean(item.suitableForBedtime), languageDifficulty: item.languageDifficulty || undefined,
    lengthCategory: item.lengthCategory || undefined, pages: item.pages || undefined, illustrationsLevel: item.illustrationsLevel || undefined,
    sensitiveTopics: compact(item.sensitiveTopics), sensitiveTopicsReviewed: true, status: "published",
  };
}
function normalized(value) {
  return String(value).toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/[^a-zа-я0-9]+/g, " ").trim();
}

function normalizePublisher(value) {
  if (!value) return undefined;
  const clean = String(value).replace(/[\[\]"]/g, "").replace(/[.,\s]+$/u, "").trim();
  if (/^\d+$/u.test(clean)) return undefined;
  const key = clean.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase("ru").replace(/[^a-zа-я0-9]+/gu, " ").trim();
  const rules = [
    [/samokat|самокат/u, "Самокат"],
    [/polyandria|поляндри/iu, "Поляндрия"],
    [/albus corvus|белая ворона/iu, "Белая ворона"],
    [/kompas ?gid|компас ?гид/iu, "КомпасГид"],
    [/(?:^|\s)clever|клевер/iu, "Clever"],
    [/archipelag|архипелаг/iu, "Архипелаг"],
    [/alpina(?:.*det)?|альпина(?:\.|\s*дети)?/iu, "Альпина.Дети"],
    [/rozovy zhiraf|розовый жираф/u, "Розовый жираф"],
    [/peshkom v istor|пешком в истор/u, "Пешком в историю"],
    [/makhaon|махаон/u, "Азбука-Аттикус"],
    [/(?:^|\s)mif(?:\s|$)|манн.*иванов.*фербер|миф(?:\. |\s*)детство/iu, "МИФ.Детство"],
    [/(?:^|\s)e?ksmo|эксмо/u, "Эксмо"],
    [/(?:^|\s)ast(?:\s|$)|издательство аст|изд во аст/u, "АСТ"],
    [/astrel|estrel|астрель/u, "АСТ"],
    [/rosm[eė]n|росмэн/u, "Росмэн"],
    [/strekoza|стрекоза/u, "Стрекоза"],
    [/detsk.*lit|detgiz|detizdat|детская литература/u, "Детская литература"],
    [/chavash.*izdat|чувашское книжное/u, "Чувашское книжное издательство"],
    [/samovar|самовар/u, "Самовар"],
    [/azbuka|азбука/u, "Азбука-Аттикус"],
    [/drofa|дрофа/u, "Дрофа"],
    [/malysh|малыш/u, "Малыш"],
    [/bely.*gorod|белый город/u, "Белый город"],
    [/oniks|оникс/u, "Оникс"],
    [/olma|олма/u, "ОЛМА"],
    [/ripol|рипол/u, "РИПОЛ классик"],
    [/molodai?a.*gvardi|mol.*gvard|молодая гвардия/u, "Молодая гвардия"],
    [/novoe literaturnoe obozrenie|новое литературное обозрение/u, "Новое литературное обозрение"],
    [/rech(?:\s|$)|речь/u, "Речь"],
    [/prof press|проф-пресс/u, "Проф-Пресс"],
    [/bukmaster|букмастер/u, "Букмастер"],
  ];
  return rules.find(([pattern]) => pattern.test(key))?.[1] ?? clean;
}

function curatedPublisherBook(item, index) {
  for (const field of ["id", "slug", "title", "shortDescription", "publisher", "isbn13"]) {
    if (typeof item[field] !== "string" || !item[field].trim()) throw new Error(`Издательская запись ${index + 1}: отсутствует ${field}`);
  }
  if (!Array.isArray(item.authors) || !item.authors.length) throw new Error(`Издательская запись ${item.id}: отсутствует автор`);
  if (!Number.isFinite(item.ageMin) || !Number.isFinite(item.ageMax) || item.ageMin > item.ageMax) throw new Error(`Издательская запись ${item.id}: некорректный возраст`);
  if (!allowed.readingMode.has(item.readingMode)) throw new Error(`Издательская запись ${item.id}: неизвестный формат чтения`);
  for (const field of ["genres", "themes"]) assertVocabulary(item, field);
  if (!item.cover?.url || item.cover.kind !== "external" || item.cover.isbn13 !== item.isbn13) throw new Error(`Издательская запись ${item.id}: некорректная обложка`);
  return {
    ...item,
    author: item.authors.join("; "),
    authors: undefined,
    ageLabel: `${item.ageMin}–${item.ageMax} лет`,
  };
}

function nenCollectionBook(item, index) {
  for (const field of ["id", "slug", "title", "shortDescription"]) {
    if (typeof item[field] !== "string" || !item[field].trim()) throw new Error(`Карточка подборки НЭН ${index + 1}: отсутствует ${field}`);
  }
  if (!Array.isArray(item.authors) || !item.authors.length) throw new Error(`Карточка подборки НЭН ${item.id}: отсутствует автор`);
  if (!Number.isFinite(item.ageMin) || !Number.isFinite(item.ageMax) || item.ageMin > item.ageMax) throw new Error(`Карточка подборки НЭН ${item.id}: некорректный возраст`);
  if (!allowed.readingMode.has(item.readingMode)) throw new Error(`Карточка подборки НЭН ${item.id}: неизвестный формат чтения`);
  for (const field of ["genres", "themes"]) assertVocabulary(item, field);
  return {
    ...item,
    author: item.authors.join("; "),
    authors: undefined,
    ageLabel: `${item.ageMin}–${item.ageMax} лет`,
    whyRecommended: item.whyRecommended ?? "",
    sensitiveTopics: compact(item.sensitiveTopics),
    sensitiveTopicsReviewed: true,
  };
}

function importedBook(item, index) {
  for (const field of ["id", "slug", "title", "author", "whyRecommended"]) {
    if (typeof item[field] !== "string" || !item[field].trim()) throw new Error(`Импортированная запись ${index + 1}: отсутствует ${field}`);
  }
  if (!Number.isFinite(item.ageMin) || !Number.isFinite(item.ageMax) || item.ageMin > item.ageMax) throw new Error(`Импортированная запись ${item.id}: некорректный возраст`);
  if (!allowed.readingMode.has(item.readingMode)) throw new Error(`Импортированная запись ${item.id}: неизвестный формат чтения`);
  for (const field of ["genres", "themes"]) assertVocabulary(item, field);
  if (!Array.isArray(item.moods) || item.moods.some((value) => !allowed.moods.has(value))) throw new Error(`Импортированная запись ${item.id}: неизвестное настроение`);
  if (item.status !== "published") throw new Error(`Импортированная запись ${item.id}: разрешены только опубликованные карточки`);
  const annotation = annotationById.get(item.id);
  return {
    ...item,
    shortDescription: annotation?.description ?? "",
    fullDescription: annotation?.description ?? "",
    annotationProvenance: annotation ? {
      source: annotation.source,
      sourceUrl: annotation.sourceUrl,
      method: annotation.method,
      evidenceField: annotation.evidenceField,
      verifiedAt: "2026-07-24",
      copiedVerbatim: false,
    } : {
      source: null,
      method: "no_reliable_plot_description_found",
      verifiedAt: "2026-07-24",
      copiedVerbatim: false,
    },
  };
}

const legacyBooks = legacySource.filter((item) => item.contentType === "book" || item.contentType === "fairy-tale").map((item, index) => {
  for (const [field, value] of [["id", item.id], ["slug", item.slug], ["title", item.title]]) if (!value) throw new Error(`Legacy-запись ${index + 1}: отсутствует ${field}`);
  if (!Number.isFinite(item.recommendedAgeMin) || !Number.isFinite(item.recommendedAgeMax) || item.recommendedAgeMin > item.recommendedAgeMax) throw new Error(`Legacy-запись: некорректный возраст ${item.slug}`);
  return legacyBook(item);
});
const publishedV2 = v2Source.filter((item) => item.status === "published").map(v2Book);
const importedIds = new Set(importedSource.map((item) => item.id));
const excludedImportedIds = new Set();
for (const exclusion of importedExclusions) {
  if (!importedIds.has(exclusion.id)) throw new Error(`Исключение ссылается на неизвестную импортированную книгу: ${exclusion.id}`);
  if (excludedImportedIds.has(exclusion.id)) throw new Error(`Повторяющееся исключение импортированной книги: ${exclusion.id}`);
  if (!exclusion.reason || !exclusion.explanation) throw new Error(`Для исключения ${exclusion.id} требуется причина`);
  excludedImportedIds.add(exclusion.id);
}
const importedBooks = importedSource.filter((item) => !excludedImportedIds.has(item.id)).map(importedBook);
const curatedPublisherBooks = [
  ...curatedPublisherSource.books,
  ...curatedMultiPublisherSource.books,
  ...curatedPriorityPublisherSource.books,
  ...curatedOfficialFictionSource.books,
].map(curatedPublisherBook);
const nenCollectionBooks = nenCollectionSource.books.map(nenCollectionBook);
const enrichmentById = new Map([
  ...curatedPublisherSource.enrichments,
  ...curatedMultiPublisherSource.enrichments,
  ...curatedPriorityPublisherSource.enrichments,
  ...curatedOfficialFictionSource.enrichments,
].map((item) => [item.id, item]));
function applyPublisherEnrichment(book) {
  const enrichment = enrichmentById.get(book.id);
  if (!enrichment) return book;
  return {
    ...book,
    publisher: book.publisher || enrichment.publisher || undefined,
    publicationYear: book.publicationYear || enrichment.publicationYear || undefined,
    pages: book.pages || enrichment.pages || undefined,
    seriesName: book.seriesName || enrichment.seriesName || undefined,
    translator: book.translator || enrichment.translator || undefined,
    isbn13: book.isbn13 || enrichment.isbn13 || undefined,
    cover: book.cover?.url || book.coverUrl ? book.cover : enrichment.cover || undefined,
    bibliographicSources: compact([...(book.bibliographicSources ?? []), enrichment.bibliographicSource]),
  };
}
function applyOfficialMetadata(book) {
  const override = officialMetadataById.get(book.id);
  if (!override) return book;
  const replaceEdition = override.replaceEdition === true;
  return {
    ...book,
    publisher: override.publisher || book.publisher || undefined,
    publicationYear: replaceEdition ? override.publicationYear || undefined : override.publicationYear || book.publicationYear || undefined,
    pages: replaceEdition ? override.pages || undefined : override.pages || book.pages || undefined,
    seriesName: replaceEdition ? override.seriesName || undefined : override.seriesName || book.seriesName || undefined,
    isbn13: replaceEdition ? override.isbn13 || undefined : override.isbn13 || book.isbn13 || undefined,
    language: replaceEdition ? override.language || undefined : override.language || book.language || undefined,
    identificationStatus: replaceEdition && !override.isbn13 ? undefined : book.identificationStatus,
    originalTitle: override.originalTitle || book.originalTitle || undefined,
    bibliographicSources: compact([...(book.bibliographicSources ?? []), override.sourceUrl]),
    sourceMetadata: {
      ...(book.sourceMetadata ?? {}),
      officialMetadataAudit: {
        source: override.source,
        sourceUrl: override.sourceUrl,
        sourceRecordId: override.sourceRecordId,
        verifiedAt: override.verifiedAt,
        match: override.match,
        officialTitle: override.officialTitle,
        officialAuthors: override.officialAuthors,
      },
    },
  };
}
const candidateBooks = [...legacyBooks, ...publishedV2, ...importedBooks, ...curatedPublisherBooks, ...nenCollectionBooks]
  .map(applyPublisherEnrichment)
  .map(applyOfficialMetadata)
  .filter((book) => !catalogMaintenanceExcludedIds.has(book.id))
  .map((book) => {
    if (!officialCoverById.has(book.id)) return book;
    const cover = officialCoverById.get(book.id);
    const metadata = officialMetadataById.get(book.id);
    const confirmedSameEdition = metadata?.sourceUrl === cover.sourcePageUrl;
    return {
      ...book,
      cover: confirmedSameEdition ? { ...cover, isbn13: book.isbn13 } : cover,
      coverUrl: undefined,
    };
  })
  .map((book) => {
    if (reassignedCoverById.has(book.id)) return { ...book, cover: reassignedCoverById.get(book.id), coverUrl: undefined };
    const coverUrl = book.cover?.url || book.coverUrl;
    const invalidAssignments = invalidCoverAssignmentsById.get(book.id) || [];
    if (!invalidAssignments.some((item) => !item.url || item.url === coverUrl)) return book;
    const { cover: _cover, coverUrl: _coverUrl, ...withoutCover } = book;
    return withoutCover;
  });
const isNenCollectionBook = (book) => String(book.id).startsWith("curated-nen-collection-");
const fictionExcluded = candidateBooks
  .map((book) => ({ book, classification: classifyCatalogBook(book) }))
  .filter(({ book, classification }) => !isNenCollectionBook(book) && classification.decision === "exclude");
const fictionAmbiguous = candidateBooks
  .map((book) => ({ book, classification: classifyCatalogBook(book) }))
  .filter(({ book, classification }) => !isNenCollectionBook(book) && classification.decision === "ambiguous");

const nonFictionPublicGenres = new Set([
  "биография",
  "документальная литература",
  "научно-популярная литература",
  "научно-популярная книга",
  "познавательная книга",
  "познавательная история",
  "иллюстрированная энциклопедия",
]);
const reviewedFictionGenreOverrides = new Map([
  ["ol-ol19938743w", ["историческая проза"]],
  ["ol-ol12432535w", ["историческая проза"]],
  ["ol-ol38513598w", ["историческая проза"]],
  ["ol-ol33497265w", ["реалистическая проза"]],
  ["ol-ol55522w", ["реалистическая проза"]],
  ["ol-ol667419w", ["поэзия", "юмор"]],
  ["ol-ol38539262w", ["реалистическая проза"]],
  ["ol-ol27958552w", ["сказка"]],
  ["ol-ol23852449w", ["юмор"]],
  ["ol-ol33098425w", ["поэзия"]],
  ["ol-ol33137652w", ["приключения"]],
  ["ol-ol38508810w", ["реалистическая проза"]],
  ["ol-ol38533455w", ["реалистическая проза"]],
  ["ol-ol865246w", ["поэзия", "юмор"]],
  ["ol-ol44466703w", ["фэнтези"]],
  ["ol-ol43943169w", ["реалистическая проза"]],
  ["ol-ol38509253w", ["поэзия"]],
  ["ol-ol10358155w", ["реалистическая проза"]],
]);

const additionalThemeRules = [
  ["братья и сёстры", /(?:брат|сестр)[а-яё]*/iu],
  ["развод родителей", /развод|развед[её]нн|родители разошлись/iu],
  ["буллинг", /буллинг|травл[яеи]|школьн\w+ издев/iu],
  ["первая любовь", /первая любовь|влюб[а-яё]*/iu],
  ["эмоции", /эмоци|чувств[а-яё]*/iu],
  ["страх", /страх|боится|бояться|испуг/iu],
  ["смерть", /смерт|умира|погиб/iu],
  ["война", /войн|блокад|фронт/iu],
  ["инклюзия", /инклюз|инвалид|коляск|незряч|глух/iu],
  ["принятие себя", /приня(?:ть|тие) себя|быть собой|самопринят/iu],
  ["ответственность", /ответствен/iu],
  ["смелость", /смелост|храброст/iu],
  ["доброта", /доброта|добрые поступки/iu],
  ["творчество", /творчеств|рисован|сочиня|мастерит/iu],
  ["детектив", /детектив|расследован|сыщик/iu],
  ["фантастика", /фантастик|инопланет|космическ\w+ приключ/iu],
  ["динозавры", /динозавр/iu],
];

const GENUINE_ANIMAL_RE = /(животн|собак|собачк|кошк|кот\b|кота\b|коту\b|котом\b|коте\b|котят|котён|котен|звер[ьяейю]|медвед|лис[ауые]|лисё|волк|заяц|зайц|мышь|мышк|мышон|ёж\b|ежик|ёжик|лошад|конь\b|коня\b|пони\b|вороб|ворон\b|голуб|сова\b|совы\b|совят|совён|утк[ауие]|утён|утен|гус[ьяе]|пингвин|тигр|лев\b|льв[ауые]|слон|жираф|обезьян|кролик|белк[ауие]|бельч|бобр|бобёр|хомяк|рыб[ауые]|кит\b|кита\b|дельфин|акул|черепах|лягуш|динозавр|дракон|коров|свин[ьяи]|порос|коз[ауыел]|овц|баран|петух|куриц|цыпл|щен[окя]|крокодил|бегемот|носорог|пантер|ягуар|пёс\b|пса\b|псу\b|барсук|выдр|енот|сурк|хорьк|суслик|змей|змея|паук|жук\b|жука|пчел|пчёл|бабочк|мурав|гусениц|улитк|осьминог|морж|тюлен|олень|лось|кабан|кенгуру|коал|панд|фламинго|попугай|канарейк|снегир|синиц|аист|журавл|лебед|чайк|орёл|орел|сокол|ястреб|крот\b|крота|кротик|питомц|питомец|зоопарк|ветеринар|ферм|верблюд|цикад|светляч|ящериц|хамелеон|игуан|жаб[ауые]|квак\b|финдус|петсон|груффало|шмяк|винни-пух|котофей)/iu;

function sanitizeThemes(book, themes) {
  let out = themes;
  // Убираем ложный авто-тег «животные» у подростковых и взрослых книг, где в названии/описании нет животных
  if (Number(book.ageMin) >= 10 && out.includes("животные")) {
    const txt = `${book.title || ""} ${book.shortDescription || ""} ${book.fullDescription || ""}`;
    if (!GENUINE_ANIMAL_RE.test(txt)) {
      const filtered = out.filter((t) => t !== "животные");
      if (filtered.length > 0) out = filtered;
    }
  }
  return out;
}

const EDITORIAL_DESCRIPTION_OVERRIDES = new Map([
  [
    "curated-samokat-priklyucheniya-kamo-priklyucheniya-kamo2",
    "Камо — парижский подросток с удивительным талантом влипать в невероятные истории, а его лучший друг и рассказчик всегда оказывается рядом. В книгу Даниэля Пеннака вошли две повести — о споре, заставившем Камо выучить английский за три месяца, и о таинственной переписке, которая меняет его жизнь. Тёплая, остроумная проза о дружбе, школе и взрослении.",
  ],
  [
    "curated-nen-collection-shtora-nyanyushki-lagton-virdzhiniya-vulf",
    "Единственная детская сказка Вирджинии Вулф с иллюстрациями Ивана Сергеева. Шила нянюшка Лагтон штору, да так устала, что уснула — и тут вышитые на ткани звери ожили, синяя ткань превратилась в небо, а вся штора поросла травой. Короткая поэтичная история для чтения вслух и рассматривания деталей.",
  ],
  [
    "curated-eksmo-prizrak-na-cherdake-vypusk-2-prizrak-na-cherdake-u-n-itd954217",
    "Старинный сырой особняк, стоящий глубоко в лесу, кажется совсем недружелюбным, но именно здесь Кристине предстоит пожить какое-то время. Вскоре девочка обнаруживает, что в доме она не одна: на чердаке обитает призрак, который пытается раскрыть ей давнюю тайну. Атмосферная мистическая повесть с загадкой.",
  ],
  [
    "curated-eksmo-edinorog-na-kuhne-3-moya-mamochka-feya-kniga-3-u-n-itd947162",
    "У Эллы необычная семья: её мама — настоящая фея, у которой есть современная волшебная палочка — Магопульт. Но иногда магия выходит из-под контроля, особенно когда появляется волшебное приложение «Автозаклинание», умеющее читать мысли — в том числе мысли маленького братика Олли, который ещё даже говорить не умеет.",
  ],
  [
    "curated-melik-pashaev-odnazhdy-v-letniy-polden-odnazhdy-v-letny-polden",
    "Сборник добрых историй Ника Баттерворта о парковом стороже Вилли и его друзьях-зверятах. В книгу вошли три рассказа: «Однажды в летний полдень», «Лабиринт» и «На всех парусах».",
  ],
  [
    "curated-clever-sinyaya-kniga-skazok-nosov-mihail",
    "Сборник коротких сказок с крупным шрифтом, ударениями и делением слов на слоги — для детей, которые уже знают буквы и учатся складывать их в слоги и слова. На каждом развороте одна сказка на 2–3 минуты чтения, а в начале и конце книги есть подсказки для родителей.",
  ],
  [
    "curated-samokat-lu-tosklivil-lu-toskvil",
    "«Лу! Тоскливиль» — второй том французской серии комиксов Жюльена Неля о двенадцатилетней Лу и её маме. Летом им предстоит провести несколько недель у бабушки в тихой деревне Тоскливиль без мобильной связи, но скучать не придётся: героев ждут новые знакомства, нелепые приключения и летние открытия.",
  ],
]);

const AGE_RANGE_OVERRIDES = new Map([
  ["curated-clever-kotenok-shmyak-prazdnichnye-istorii-skotton-rob", [3, 6]],
  ["curated-clever-malenkiy-musorovoz-malysh-musorovoz-idet-v-shkolu-vesova-yuliya", [2, 5]],
  ["curated-melik-pashaev-oslik-oslik-oslik-oslik", [2, 6]],
  ["curated-melik-pashaev-ah-eta-prekrasnaya-ulitsa-ah-eta-prekrasnaya-ulitsa", [3, 7]],
  ["curated-nen-collection-shtora-nyanyushki-lagton-virdzhiniya-vulf", [4, 8]],
  ["curated-nen-collection-chto-nuzhno-malenkoy-koshke-natalya-shaloshvili", [2, 5]],
  ["curated-nen-collection-vernye-druzya-mariam-kordes", [3, 6]],
  ["curated-nen-collection-spat-kak-tigr-masha-lukashkina", [2, 5]],
  ["curated-nen-collection-moya-sestrenka-olkozavra-dina-gerbek", [3, 6]],
  ["curated-nen-collection-kak-flip-zatopil-ves-mir-adam-stouer", [3, 6]],
  ["curated-nen-collection-idi-poigray-s-tem-malchikom-klementina-bove", [3, 6]],
  ["curated-nen-collection-ya-idu-iskat-v-sankt-peterburge-svetlana-shahverdova", [4, 8]],
  ["curated-nen-collection-chelovetkin-dzhuliya-donaldson", [3, 6]],
  ["curated-nen-collection-martyn-i-barsik-masha-rupasova", [3, 7]],
  ["curated-nen-collection-kto-uteshit-knyutta-tuve-yansson", [4, 8]],
  ["curated-nen-collection-molli-i-shtormovoe-more-doyl-malahiya", [4, 8]],
  ["curated-nen-collection-myshonok-kotoryy-tam-anastasiya-kovalenkova", [3, 7]],
  ["curated-nen-collection-stihi-mashi-rupasovoy-masha-rupasova", [3, 7]],
  ["curated-nen-collection-semeynyy-albom-tirannozavra-toni-mayk-benton", [5, 9]],
  ["curated-nen-collection-odin-za-vseh-i-vse-za-odnogo-brigit-veninger", [3, 6]],
]);

const HTML_ENTITY_MAP = {
  nbsp: " ",
  laquo: "«",
  raquo: "»",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  quot: "\"",
  amp: "&",
  lt: "<",
  gt: ">",
  rarr: "",
  larr: "",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "«",
  rdquo: "»",
  bull: "•",
  bdquo: "„",
  acute: "",
  euml: "ë",
  iacute: "í",
};

function sanitizeDescription(raw, book) {
  if (EDITORIAL_DESCRIPTION_OVERRIDES.has(book.id)) {
    return EDITORIAL_DESCRIPTION_OVERRIDES.get(book.id);
  }
  if (!raw || typeof raw !== "string") return raw;
  let text = raw
    .replace(/\r\n?/g, "\n")
    .replace(/&([a-z]+);/gi, (full, name) => (name.toLowerCase() in HTML_ENTITY_MAP ? HTML_ENTITY_MAP[name.toLowerCase()] : full))
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return n === 160 ? " " : (Number.isFinite(n) && n >= 32 && n < 65535 ? String.fromCharCode(n) : "");
    })
    .replace(/<\/?[a-z][^>]*>/gi, "");

  // Убираем шапку серии «Классика Самоката» с внешней ссылкой
  text = text.replace(/^Что такое классика\?[\s\S]*?klassikasamokata\.tilda\.ws\/?\s*/iu, "");
  // Убираем маркетинговые блоки «5 причин купить...», «Почему решили издать книгу», «О трилогии... мы выпустили», «Подробнее о книге...»
  const cutPatterns = [
    /\n\s*5\s+причин\s+купить[\s\S]*$/iu,
    /\n\s*Почему\s+решили\s+издать\s+книгу[\s\S]*$/iu,
    /\n\s*О\s+трилогии[\s\S]*$/iu,
    /\n\s*Подробнее\s+о\s+книге\s+читайте[\s\S]*$/iu,
  ];
  for (const re of cutPatterns) {
    const candidate = text.replace(re, "").trim();
    if (candidate.length >= 80) text = candidate;
  }

  return text
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function sanitizeAgeRange(book) {
  if (AGE_RANGE_OVERRIDES.has(book.id)) {
    const [ageMin, ageMax] = AGE_RANGE_OVERRIDES.get(book.id);
    return { ageMin, ageMax };
  }
  return { ageMin: book.ageMin, ageMax: book.ageMax };
}

const FEATURED_BOOK_IDS = new Set([
  "nen-011", // Груффало (3–6 лет)
  "nen-014", // Вафельное сердце (8–12 лет)
  "nen-016", // Пакс (10–14 лет)
  "curated-nen-collection-devyatnadtsat-minut-dzhodi-pikolt", // Девятнадцать минут (14–17 лет)
]);

const AUTHOR_TYPO_MAP = new Map([
  ["Виталий Бянки", "Виталий Бианки"],
  ["Ерик Булатов", "Эрик Булатов"],
  ["Едуард Успенский", "Эдуард Успенский"],
]);

function normalizeAuthor(author) {
  if (!author || typeof author !== "string") return author;
  return author
    .split(";")
    .map((part) => {
      const trimmed = part.trim();
      return AUTHOR_TYPO_MAP.get(trimmed) ?? trimmed;
    })
    .join("; ");
}

const BEDTIME_CUE_RE = /(перед сном|спокойной ночи|на ночь|засып[а-яё]*|колыбельн|пижамн|сонн[а-яё]*\s+сказ)/iu;

function enrichMoodsAndBedtime(book, genres, ageMax, text) {
  const isBedtimeCue = ageMax <= 9 && BEDTIME_CUE_RE.test(text);
  const suitableForBedtime = Boolean(book.suitableForBedtime || isBedtimeCue);
  const existingMoods = compact(book.moods).filter((m) => allowed.moods.has(m));
  if (existingMoods.length > 0) {
    return { moods: existingMoods, suitableForBedtime };
  }
  const derived = [];
  if (genres.includes("юмор")) derived.push("смешное");
  if (genres.includes("детектив")) derived.push("таинственное");
  if (genres.includes("приключения") || genres.includes("фэнтези") || genres.includes("научная фантастика")) derived.push("захватывающее");
  if (genres.includes("семейная история")) derived.push("трогательное");
  if (genres.includes("историческая проза") || genres.includes("биография") || genres.includes("научно-популярная литература")) derived.push("познавательное");
  if (suitableForBedtime) {
    derived.push("уютное", "спокойное");
  } else if (derived.length === 0 && (genres.includes("сказка") || genres.includes("поэзия")) && ageMax <= 7) {
    derived.push("уютное");
  }
  return { moods: compact(derived).filter((m) => allowed.moods.has(m)), suitableForBedtime };
}

function sanitizePagesAndLength(book, ageMax) {
  let pages = book.pages;
  const wasBogusMif3726 = pages === 3726;
  // Отбрасываем артефакты парсинга: 3726 (массовый сбой импорта МИФ), номера выпусков (<10), годы (1900–2030) и >1000 стр.
  if (typeof pages === "number" && (pages > 1000 || pages < 10)) {
    pages = undefined;
  }
  let lengthCategory = book.lengthCategory;
  let lengthLabel = book.lengthLabel;
  if (wasBogusMif3726 && lengthCategory === "long" && ageMax <= 7) {
    lengthCategory = ageMax <= 4 ? "very-short" : "short";
    if (lengthLabel === "длинное чтение" || lengthLabel === "длинная книга") lengthLabel = undefined;
  }
  if (typeof pages === "number" && pages > 0) {
    if (pages > 250) lengthCategory = "long";
    else if (pages > 90 && (lengthCategory === "short" || lengthCategory === "very-short")) lengthCategory = "medium";
  }
  if (lengthLabel === "на один вечер" && (lengthCategory === "medium" || lengthCategory === "long" || (typeof pages === "number" && pages > 120))) {
    lengthLabel = undefined;
  }
  return { pages, lengthCategory, lengthLabel };
}

function enrichedThemes(book) {
  const evidence = [book.title, book.shortDescription, book.fullDescription].filter(Boolean).join(" ");
  const normalizedExisting = (book.themes ?? []).map((theme) => theme === "детективы" ? "детектив" : theme);
  const merged = compact([
    ...normalizedExisting,
    ...additionalThemeRules.filter(([, pattern]) => pattern.test(evidence)).map(([theme]) => theme),
  ]);
  return sanitizeThemes(book, merged);
}

function fictionOnlyGenres(book) {
  const publicGenres = (book.genres ?? []).filter((genre) => !nonFictionPublicGenres.has(genre));
  if (publicGenres.length) return publicGenres;
  const subjects = (book.sourceMetadata?.subjects ?? []).join(" ");
  if (/\b(?:poetry|poems?|riddles)\b/iu.test(subjects)) return ["поэзия"];
  if (/\b(?:fairy tales?|folklore|legends?|myths?)\b/iu.test(subjects)) return ["сказка"];
  if (/\b(?:biographical fiction|historical fiction)\b/iu.test(subjects)) return ["историческая проза"];
  if (/\b(?:juvenile fiction|fiction|short stories|novels?)\b/iu.test(subjects)) return ["реалистическая проза"];
  return reviewedFictionGenreOverrides.get(book.id) ?? [];
}

const keptBooksRaw = candidateBooks
  .filter((book) => isNenCollectionBook(book) || classifyCatalogBook(book).decision === "keep")
  .map((book) => {
    const cleanAuthor = normalizeAuthorName(normalizeAuthor(book.author));
    const { title: cleanedTitle, seriesName: cleanedSeries } = cleanBookTitleAndSeries({
      ...book,
      title: normalizeTypography(book.title),
    });
    const { ageMin, ageMax } = sanitizeAgeRange(book);
    const { pages, lengthCategory: cleanLengthCategory, lengthLabel: cleanLengthLabel } = sanitizePagesAndLength(book, ageMax);
    const cleanShort = sanitizeDescription(fixGeneratedAuthorCases(book.shortDescription, cleanAuthor), book);
    const cleanFull = book.fullDescription ? sanitizeDescription(fixGeneratedAuthorCases(book.fullDescription, cleanAuthor), book) : undefined;
    const cleanGenres = isNenCollectionBook(book) ? compact(book.genres) : fictionOnlyGenres(book);
    const { moods: cleanMoods, suitableForBedtime: cleanBedtime } = enrichMoodsAndBedtime(
      book,
      cleanGenres,
      ageMax,
      `${cleanedTitle || ""} ${cleanShort || ""}`,
    );
    const normalized = {
      ...book,
      author: cleanAuthor,
      title: cleanedTitle,
      seriesName: cleanedSeries,
      ageMin,
      ageMax,
      ageLabel: formatAgeRange(ageMin, ageMax),
      pages,
      lengthCategory: cleanLengthCategory,
      lengthLabel: cleanLengthLabel,
      genres: cleanGenres,
      themes: enrichedThemes({ ...book, title: cleanedTitle, ageMin, ageMax, shortDescription: cleanShort, fullDescription: cleanFull }),
      moods: cleanMoods,
      suitableForBedtime: cleanBedtime,
      featured: FEATURED_BOOK_IDS.has(book.id) ? true : (book.featured || undefined),
      publisher: normalizePublisher(book.publisher),
      shortDescription: cleanShort,
      fullDescription: cleanFull,
    };
    return {
      ...normalized,
      whyRecommended: buildBookRecommendation(normalized, { force: false }),
    };
  });

// Слаг из служебного идентификатора импорта («samokat-…», «…-ol19978384w») попал бы
// в публичный URL и в индекс поисковика. Пересобираем его из названия книги.
async function readJsonOrEmpty(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return {};
  }
}

const collectionsMetaEarly = await readCollectionsMeta();
const collectionBookIds = new Set(collectionsMetaEarly.flatMap((c) => c.bookIds));
const coverCache = await readJsonOrEmpty(coverCacheManifestPath);
const legacySlugsObj = await readJsonOrEmpty(legacyBookSlugsPath);
const legacySlugsById = new Map(Object.entries(legacySlugsObj));

// Схлопываем дубли изданий одного произведения до назначения публичных слагов.
const {
  books: keptBooks,
  collapsedMap,
  report: dedupReport,
} = deduplicateWorks(keptBooksRaw, {
  featuredIds: FEATURED_BOOK_IDS,
  collectionBookIds,
  coverCache,
});

// Перепривязываем similarBookIds, если ссылка указывала на схлопнутый дубль.
const keptIdSet = new Set(keptBooks.map((b) => b.id));
for (const book of keptBooks) {
  if (Array.isArray(book.similarBookIds) && book.similarBookIds.length) {
    book.similarBookIds = compact(
      book.similarBookIds
        .map((id) => collapsedMap.get(id) ?? id)
        .filter((id) => id !== book.id && keptIdSet.has(id)),
    );
  }
}

const publicSlugs = assignPublicSlugs(keptBooks, legacySlugsById);
const renamedSlugs = keptBooks
  .filter((book) => publicSlugs.get(book.id) !== book.slug)
  .map((book) => ({ id: book.id, title: book.title, from: book.slug, to: publicSlugs.get(book.id) }));

// Обложки, уже скачанные в кеш (scripts/books/cache-covers.mjs), отдаются с домена НЭН.
// Чего в кеше нет — остаётся ссылкой на сайт издательства, каталог не ломается.
const books = keptBooks.map((book) => {
  const cached = book.cover?.url ? coverCache[book.cover.url] : undefined;
  const thin = isThinBook(book, collectionBookIds);
  const enriched = {
    ...book,
    slug: publicSlugs.get(book.id),
    cover: book.cover && cached ? { ...book.cover, cachedPath: `/covers/${cached.file}` } : book.cover,
  };
  if (thin) enriched.noIndex = true;
  else delete enriched.noIndex;
  return enriched;
});
const cachedCovers = books.filter((book) => book.cover?.cachedPath).length;
const thinNoIndexCount = books.filter((book) => book.noIndex).length;

// Собираем 301-редиректы: старые слаги переименованных книг + слаги схлопнутых дублей.
const activeSlugSet = new Set(books.map((b) => b.slug));
const canonicalSlugById = new Map(books.map((b) => [b.id, b.slug]));
const redirectsMap = {};
for (const [legacyId, oldSlug] of legacySlugsById.entries()) {
  if (!oldSlug || activeSlugSet.has(oldSlug)) continue;
  const targetId = collapsedMap.get(legacyId) ?? legacyId;
  const targetSlug = canonicalSlugById.get(targetId);
  if (targetSlug && targetSlug !== oldSlug) {
    redirectsMap[oldSlug] = targetSlug;
  }
}
const sortedRedirects = Object.fromEntries(
  Object.entries(redirectsMap).sort(([a], [b]) => a.localeCompare(b)),
);

const refreshedRecommendations = books.filter((book) => {
  const original = candidateBooks.find((candidate) => candidate.id === book.id)?.whyRecommended ?? "";
  return isGeneratedRecommendation(original) && book.whyRecommended !== original;
});

const missingFictionGenres = books.filter((book) => !book.genres.length);
if (missingFictionGenres.length) {
  throw new Error(`После удаления non-fiction жанров остались книги без подтверждённого художественного жанра: ${missingFictionGenres.map((book) => book.id).join(", ")}`);
}

function classificationReportRecord({ book, classification }) {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    reason: classification.type,
    determinedType: classification.type,
    confidence: classification.confidence,
    evidence: classification.evidence,
    bibliographicSources: book.bibliographicSources ?? [],
    sourceSubjects: book.sourceMetadata?.subjects ?? [],
  };
}

// Каталог не импортируется в JS-бандл: список книг и карточка книги загружаются
// отдельными файлами. Иначе все 2500 записей приезжают к человеку, открывшему одну книгу.
const INDEX_FIELDS = [
  "id", "slug", "title", "originalTitle", "author", "whyRecommended",
  "ageMin", "ageMax", "ageLabel", "readingMode", "genres", "themes", "moods",
  "suitableForBedtime", "languageDifficulty", "lengthCategory", "lengthLabel", "pages",
  "estimatedReadingMinutes", "publisher", "isbn13", "seriesName", "classicOrModern",
  "similarBookIds", "featured", "status",
];
// Валидатор проверяет право на показ обложки и на индексе тоже, поэтому
// подтверждающие поля (источник, сопоставление произведения) едут вместе с ней.
const COVER_INDEX_FIELDS = [
  "kind", "url", "cachedPath", "rightsStatus", "attribution", "temporary",
  "sourceName", "sourcePageUrl", "assignmentMethod", "assignmentConfidence",
];
const EXCERPT_LENGTH = 180;

// Карточка обрезает описание тремя строками, а полный текст — в среднем 560 символов.
// В индекс кладём выдержку, полное описание доезжает вместе со страницей книги.
export function cardExcerpt(description = "") {
  const text = String(description).trim();
  if (text.length <= EXCERPT_LENGTH) return text;
  const cut = text.slice(0, EXCERPT_LENGTH);
  const boundary = Math.max(cut.lastIndexOf(" "), cut.lastIndexOf(" "));
  return `${(boundary > EXCERPT_LENGTH / 2 ? cut.slice(0, boundary) : cut).replace(/[\s.,;:—-]+$/u, "")}…`;
}

function indexRecord(book) {
  const record = {};
  for (const field of INDEX_FIELDS) if (book[field] !== undefined) record[field] = book[field];
  record.shortDescription = cardExcerpt(book.shortDescription);
  if (book.cover) {
    record.cover = {};
    for (const field of COVER_INDEX_FIELDS) if (book.cover[field] !== undefined) record.cover[field] = book.cover[field];
  }
  return record;
}

function computeSimilarEntries(source, catalog, indexById, limit = 4) {
  const explicit = new Set(source.similarBookIds ?? []);
  const top = [];
  for (const book of catalog) {
    if (book.id === source.id || book.status !== "published") continue;
    let score = explicit.has(book.id) ? 1000 : 0;
    const reasons = [];
    const ageOverlap = Math.max(0, Math.min(source.ageMax, book.ageMax) - Math.max(source.ageMin, book.ageMin) + 1);
    if (ageOverlap) { score += ageOverlap * 4; reasons.push("похожий возраст"); }
    const themes = book.themes.filter((v) => source.themes.includes(v));
    if (themes.length) { score += themes.length * 8; reasons.push(`общие темы: ${themes.slice(0, 2).join(", ")}`); }
    const genres = book.genres.filter((v) => source.genres.includes(v));
    if (genres.length) { score += genres.length * 5; reasons.push("похожий жанр"); }
    const moods = book.moods.filter((v) => source.moods.includes(v));
    if (moods.length) { score += moods.length * 3; reasons.push("близкое настроение"); }
    if (book.readingMode === source.readingMode || book.readingMode === "both") { score += 5; reasons.push("тот же формат чтения"); }
    if (book.lengthCategory && book.lengthCategory === source.lengthCategory) score += 3;
    if (score <= 0) continue;
    if (top.length < limit) {
      top.push({ book, score, reasons });
      top.sort((a, b) => b.score - a.score || a.book.title.localeCompare(b.book.title, "ru"));
    } else if (score > top[top.length - 1].score || (score === top[top.length - 1].score && book.title.localeCompare(top[top.length - 1].book.title, "ru") < 0)) {
      top[top.length - 1] = { book, score, reasons };
      top.sort((a, b) => b.score - a.score || a.book.title.localeCompare(b.book.title, "ru"));
    }
  }
  return top.map(({ book, score, reasons }) => ({ book: indexById.get(book.id), score, reasons }));
}

async function readCollectionsMeta() {
  const tsPath = resolve(root, "apps/books/src/data/collections.ts");
  const src = await readFile(tsPath, "utf8");
  const start = src.indexOf("export const collections");
  const eq = src.indexOf("=", start);
  const arrSrc = src.slice(eq + 1).trim().replace(/;\s*$/, "");
  return new Function(`return (${arrSrc});`)();
}

async function writeRuntimeCatalog(catalog) {
  await rm(runtimeCatalogDir, { recursive: true, force: true });
  await mkdir(resolve(runtimeCatalogDir, "books"), { recursive: true });
  await mkdir(resolve(runtimeCatalogDir, "collections"), { recursive: true });

  const index = catalog.map(indexRecord);
  const indexById = new Map(index.map((rec) => [rec.id, rec]));
  await writeFile(resolve(runtimeCatalogDir, "catalog-index.json"), JSON.stringify(index), "utf8");
  await writeFile(resolve(runtimeCatalogDir, "redirects.json"), `${JSON.stringify(sortedRedirects, null, 2)}\n`, "utf8");

  const collectionsMeta = collectionsMetaEarly.map((col) => ({
    ...col,
    bookIds: compact(col.bookIds.map((id) => collapsedMap.get(id) ?? id)),
  }));

  // SEO-хабы, пагинация каталога и алфавитная карта (/knigi/karta/).
  const { hubsIndex, resolveBookEnrichment } = await writeSeoHubsAndPages({
    catalog,
    runtimeCatalogDir,
    collectionsMeta,
    indexById,
  });

  // Карточка каждой книги (~5–7 КБ) включает похожие книги, ссылки на SEO-хабы,
  // подборки и мини-FAQ, чтобы PHP SSR и React рендерили богатую карточку без XHR.
  await Promise.all(catalog.map((book) => {
    const similarBooks = computeSimilarEntries(book, catalog, indexById, 4);
    const { hubLinks, collections: bookCollections, faq } = resolveBookEnrichment(book);
    return writeFile(
      resolve(runtimeCatalogDir, "books", `${book.slug}.json`),
      JSON.stringify({ ...book, similarBooks, hubLinks, collections: bookCollections, faq }),
      "utf8",
    );
  }));

  // Отдельный лёгкий файл на каждую подборку (~10–15 КБ) и главную (~20 КБ) —
  // их используют и React без скачивания всего каталога, и PHP для метатегов/SSR.
  await Promise.all(collectionsMeta.map((col) => {
    const items = col.bookIds.map((id) => indexById.get(id)).filter(Boolean);
    return writeFile(
      resolve(runtimeCatalogDir, "collections", `${col.slug}.json`),
      JSON.stringify({ ...col, items }),
      "utf8",
    );
  }));

  const featured = catalog.filter((b) => b.featured).slice(0, 4);
  const homeBooks = (featured.length ? featured : catalog.slice(0, 4)).map((b) => indexById.get(b.id)).filter(Boolean);
  await writeFile(
    resolve(runtimeCatalogDir, "home.json"),
    JSON.stringify({
      totalBooks: catalog.length,
      featuredBooks: homeBooks,
      collections: collectionsMeta,
      hubs: {
        ages: hubsIndex.ages,
        genres: hubsIndex.genres,
        themes: hubsIndex.themes.slice(0, 18),
        authors: hubsIndex.authors.slice(0, 12),
        series: hubsIndex.series.slice(0, 10),
        catalog: hubsIndex.catalog,
        karta: hubsIndex.karta,
      },
    }),
    "utf8",
  );

  const indexBytes = Buffer.byteLength(JSON.stringify(index));
  console.log(`Каталог для загрузки в браузере: индекс ${(indexBytes / 1048576).toFixed(2)} МБ, карточек ${catalog.length}, подборок ${collectionsMeta.length}, 301-редиректов ${Object.keys(sortedRedirects).length}`);
}

for (const [label, key] of [["id", (book) => book.id], ["slug", (book) => book.slug], ["ISBN", (book) => book.isbn13], ["название и автор", (book) => `${normalized(book.title)}|${normalized(book.author)}`]]) {
  const seen = new Map();
  for (const book of books) {
    const value = key(book);
    if (!value) continue;
    if (seen.has(value)) throw new Error(`Дубль по полю ${label}: ${book.title} и ${seen.get(value)}`);
    seen.set(value, book.title);
  }
}

await mkdir(dirname(targetPath), { recursive: true });
await mkdir(dirname(fictionExcludedReportPath), { recursive: true });
await Promise.all([
  writeFile(targetPath, `${JSON.stringify(books, null, 2)}\n`, "utf8"),
  writeFile(slugRenameReportPath, `${JSON.stringify(renamedSlugs, null, 2)}\n`, "utf8"),
  writeFile(workDedupReportPath, `${JSON.stringify({ collapsedCount: collapsedMap.size, groups: dedupReport }, null, 2)}\n`, "utf8"),
  writeFile(fictionExcludedReportPath, `${JSON.stringify(fictionExcluded.map(classificationReportRecord), null, 2)}\n`, "utf8"),
  writeFile(fictionAmbiguousReportPath, `${JSON.stringify(fictionAmbiguous.map(classificationReportRecord), null, 2)}\n`, "utf8"),
]);
console.log(`Сформировано книг: ${books.length} (кандидатов ${candidateBooks.length}; исключено ранее ${excludedImportedIds.size}, по типу издания ${fictionExcluded.length}, на ручной проверке ${fictionAmbiguous.length}, схлопнуто дублей изданий ${collapsedMap.size}, noIndex-заглушек ${thinNoIndexCount})`);
console.log(`Обновлено автоматически сформированных рекомендаций: ${refreshedRecommendations.length}`);
console.log(`Публичных слагов пересобрано: ${renamedSlugs.length}`);
console.log(`Обложек из кеша НЭН: ${cachedCovers} из ${books.length}`);

await writeRuntimeCatalog(books);
