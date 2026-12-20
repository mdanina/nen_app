import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bookTitleTag, catalogAudience } from "./books/page-metadata.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "apps", "books", "dist");
const publicData = path.join(root, "apps", "books", "public", "data");
const template = await readFile(path.join(dist, "index.html"), "utf8");
const books = JSON.parse(await readFile(path.join(root, "data", "generated", "books.json"), "utf8"));
const hubsIndex = JSON.parse(await readFile(path.join(publicData, "hubs", "index.json"), "utf8"));
const sitemapStatePath = path.join(root, "data", "generated", "sitemap-state.json");

// Боевой адрес известен заранее: сервис живёт в подкаталоге n-e-n.ru.
const DEFAULT_ORIGIN = "https://n-e-n.ru";
const origin = (process.env.BOOKS_PUBLIC_ORIGIN || DEFAULT_ORIGIN).replace(/\/$/, "");
const basePath = `/${(process.env.BOOKS_BASE_PATH ?? "/knigi/").replace(/^\/+|\/+$/g, "")}`;
// Слэш на конце — конвенция адресов сайта (urlManager suffix «/»).
const publicUrl = (route) => `${origin}${basePath}${route === "/" ? "/" : `${route}/`}`;

const escapeHtml = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll('"', "&quot;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");

function withMetadata(html, { title, description, canonicalPath, noIndex = false, type = "website", ogImage = null }) {
  const canonical = publicUrl(canonicalPath);
  const tags = [
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta name="robots" content="${noIndex ? "noindex,follow" : "index,follow"}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    '<meta property="og:locale" content="ru_RU" />',
    '<meta property="og:site_name" content="НЭН" />',
    ...(ogImage ? [`<meta property="og:image" content="${escapeHtml(ogImage)}" />`] : []),
  ].join("\n    ");

  return html
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description" content=".*?"\s*\/>/s, `<meta name="description" content="${escapeHtml(description)}" />`)
    .replace("  </head>", `    ${tags}\n  </head>`);
}

async function writeRoute(route, metadata) {
  const relative = route === "/" ? "index.html" : `${route.replace(/^\//, "")}.html`;
  const destination = path.join(dist, relative);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, withMetadata(template, metadata), "utf8");
}

function contentHash(payload) {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 16);
}

// Состояние честного lastmod: дата меняется только когда реально меняется контент URL.
let prevState = {};
try {
  prevState = JSON.parse(await readFile(sitemapStatePath, "utf8"));
} catch {
  prevState = {};
}
const today = (process.env.BOOKS_SITEMAP_DATE ?? new Date().toISOString()).slice(0, 10);
const nextState = {};

const indexedRoutes = [];
async function writeIndexedRoute(route, metadata) {
  await writeRoute(route, metadata);
  if (metadata.noIndex) return;
  const hash = contentHash(metadata.hashSeed ?? { title: metadata.title, description: metadata.description });
  const prev = prevState[route];
  const lastmod = prev && prev.hash === hash && prev.lastmod ? prev.lastmod : today;
  nextState[route] = { hash, lastmod };
  indexedRoutes.push({
    route,
    priority: metadata.priority ?? 0.6,
    lastmod,
    image: metadata.image ?? null,
    imageTitle: metadata.imageTitle ?? null,
  });
}

const indexableBooks = books.filter((b) => !b.noIndex);

const sharedRoutes = [
  ["/", "Что почитать с детьми — рекомендации НЭН", "Книги для детей по возрасту, интересам и настроению ребёнка.", { priority: 1, hashSeed: { total: indexableBooks.length } }],
  ["/katalog", "Каталог детских книг — НЭН", `Книги для детей по возрасту, темам, настроению и формату чтения. ${catalogAudience(indexableBooks)}`, { priority: 0.9, hashSeed: { total: indexableBooks.length, pages: hubsIndex.catalog.totalPages } }],
  ["/podborki", "Подборки НЭН", "Редакционные подборки детских книг для разных возрастов и семейных запросов.", { priority: 0.8 }],
  ["/podbor", "Подбор книги — НЭН", "Ответьте на несколько вопросов и получите рекомендации с объяснением.", { priority: 0.7 }],
  ["/karta", "Алфавитная карта каталога детских книг — НЭН", `Все ${indexableBooks.length} книг каталога НЭН по алфавиту: быстрый переход к любой карточке.`, { priority: 0.6, hashSeed: hubsIndex.karta }],
  ["/izbrannoe", "Избранное — НЭН", "Сохранённые книги и рекомендации НЭН.", { noIndex: true }],
];

for (const [route, title, description, options = {}] of sharedRoutes) {
  await writeIndexedRoute(route, { title, description, canonicalPath: route, ...options });
}

// Страницы пагинации каталога (/knigi/katalog/stranica/2..N/)
const totalCatalogPages = hubsIndex.catalog?.totalPages ?? 1;
for (let page = 2; page <= totalCatalogPages; page += 1) {
  const pageData = JSON.parse(await readFile(path.join(publicData, "catalog-pages", `page-${page}.json`), "utf8"));
  await writeIndexedRoute(`/katalog/stranica/${page}`, {
    title: `Каталог детских книг — страница ${page} из ${totalCatalogPages} | НЭН`,
    description: `Страница ${page} каталога детских книг НЭН: рекомендации по возрасту, темам и формату чтения.`,
    canonicalPath: `/katalog/stranica/${page}`,
    priority: 0.5,
    hashSeed: pageData.items.map((b) => b.slug),
  });
}

// Алфавитная карта каталога (/knigi/karta/<letter>/)
for (const letter of hubsIndex.karta?.letters ?? []) {
  const letterData = JSON.parse(await readFile(path.join(publicData, "karta", `${letter.slug}.json`), "utf8"));
  await writeIndexedRoute(`/karta/${letter.slug}`, {
    title: `Книги на букву «${letter.label}» — каталог детских книг НЭН`,
    description: `Список детских книг на букву «${letter.label}» (${letter.count} шт.) в каталоге рекомендаций НЭН.`,
    canonicalPath: `/karta/${letter.slug}`,
    priority: 0.5,
    hashSeed: letterData.books.map((b) => b.slug),
  });
}

// SEO-хабы: возраст, жанр, тема, автор, серия
const hubGroups = [
  ["ages", 0.85],
  ["genres", 0.8],
  ["themes", 0.75],
  ["authors", 0.7],
  ["series", 0.7],
];
let totalHubRoutes = 0;
for (const [groupKey, priority] of hubGroups) {
  for (const hub of hubsIndex[groupKey] ?? []) {
    const route = `/${hub.hubType}/${hub.slug}`;
    await writeIndexedRoute(route, {
      title: hub.title,
      description: hub.description,
      canonicalPath: route,
      priority,
      hashSeed: { count: hub.count, title: hub.title, desc: hub.description },
    });
    totalHubRoutes += 1;
  }
}

// Подборки редакции
const collectionsSource = await readFile(path.join(root, "apps", "books", "src", "data", "collections.ts"), "utf8");
const collectionSlugs = [...collectionsSource.matchAll(/\{\s*slug:\s*"([^"]+)"/g)].map((match) => match[1]);
for (const slug of collectionSlugs) {
  const colData = JSON.parse(await readFile(path.join(publicData, "collections", `${slug}.json`), "utf8"));
  await writeIndexedRoute(`/podborki/${slug}`, {
    title: `${colData.title} — подборка НЭН`,
    description: colData.description,
    canonicalPath: `/podborki/${slug}`,
    priority: 0.8,
    hashSeed: { updatedAt: colData.updatedAt, items: (colData.items ?? []).map((b) => b.slug) },
  });
}

// Карточки книг (индексируемые идут в sitemap + Image Sitemap, thin/noIndex — только HTML с noindex)
for (const book of books) {
  const cachedPath = book.cover?.cachedPath;
  const localCoverUrl = cachedPath ? `${origin}${basePath}/${cachedPath.replace(/^\/+/, "")}` : null;
  await writeIndexedRoute(`/kniga/${book.slug}`, {
    title: bookTitleTag(book),
    description: book.shortDescription,
    canonicalPath: `/kniga/${book.slug}`,
    type: "book",
    noIndex: Boolean(book.noIndex),
    priority: book.featured ? 0.7 : 0.6,
    ogImage: localCoverUrl,
    image: localCoverUrl,
    imageTitle: `Обложка книги «${book.title}»`,
    hashSeed: {
      title: book.title,
      author: book.author,
      desc: book.shortDescription,
      full: book.fullDescription ?? "",
      why: book.whyRecommended,
      cover: cachedPath ?? "",
      pages: book.pages ?? null,
    },
  });
}

await writeRoute("/404", {
  title: "Страница не найдена — НЭН",
  description: "Такой страницы нет. Вернитесь на главную книжного сервиса НЭН.",
  canonicalPath: "/404",
  noIndex: true,
});

await mkdir(path.dirname(sitemapStatePath), { recursive: true });
await writeFile(sitemapStatePath, `${JSON.stringify(nextState, null, 2)}\n`, "utf8");

const sitemapLines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
];
for (const entry of indexedRoutes) {
  const loc = escapeHtml(publicUrl(entry.route));
  const imageTag = entry.image
    ? `<image:image><image:loc>${escapeHtml(entry.image)}</image:loc>${entry.imageTitle ? `<image:title>${escapeHtml(entry.imageTitle)}</image:title>` : ""}</image:image>`
    : "";
  sitemapLines.push(
    `  <url><loc>${loc}</loc><lastmod>${entry.lastmod}</lastmod><priority>${entry.priority.toFixed(1)}</priority>${imageTag}</url>`,
  );
}
sitemapLines.push("</urlset>", "");
await writeFile(path.join(dist, "sitemap.xml"), sitemapLines.join("\n"), "utf8");

await writeFile(path.join(dist, "robots.txt"), [
  "User-agent: *",
  "Allow: /",
  `Sitemap: ${origin}${basePath}/sitemap.xml`,
  "",
].join("\n"), "utf8");

const withImages = indexedRoutes.filter((e) => e.image).length;
console.log(`Сформировано постоянных страниц книг: ${books.length} (в карте сайта: ${indexableBooks.length}, с обложками: ${withImages})`);
console.log(`SEO-хабов в карте сайта: ${totalHubRoutes}, страниц каталога: ${totalCatalogPages}, букв карты: ${hubsIndex.karta?.letters?.length ?? 0}`);
console.log(`Карта сайта: ${indexedRoutes.length} адресов, база ${origin}${basePath}`);
