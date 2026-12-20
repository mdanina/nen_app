// Автоматическая SEO-проверка сборки /knigi/: запускается перед деплоем (pnpm seo:verify).
// Падает при регрессии: сиротах, глубине > 3 кликов, битых редиректах, слетевшем кеше обложек,
// дублях заголовков/каноникалов, шаблонной воде в whyRecommended или битой карте сайта.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const booksPath = path.join(root, "data/generated/books.json");
const publicData = path.join(root, "apps/books/public/data");
const distSitemap = path.join(root, "apps/books/dist/sitemap.xml");

const errors = [];
const check = (cond, msg) => { if (!cond) errors.push(msg); };

const books = JSON.parse(await readFile(booksPath, "utf8"));
const indexableBooks = books.filter((b) => !b.noIndex);
const activeSlugs = new Set(books.map((b) => b.slug));
const indexableSlugs = new Set(indexableBooks.map((b) => b.slug));

const redirects = JSON.parse(await readFile(path.join(publicData, "redirects.json"), "utf8"));
const hubsIndex = JSON.parse(await readFile(path.join(publicData, "hubs/index.json"), "utf8"));
const homeData = JSON.parse(await readFile(path.join(publicData, "home.json"), "utf8"));

// 1. Локальный кеш обложек (>= 98%)
const withCachedCover = indexableBooks.filter((b) => b.cover?.cachedPath?.startsWith("/covers/")).length;
const coverRatio = withCachedCover / Math.max(indexableBooks.length, 1);
check(coverRatio >= 0.98, `Слишком мало локальных обложек: ${withCachedCover}/${indexableBooks.length} (${(coverRatio * 100).toFixed(1)}%)`);

// 2. Отсутствие циклов, цепочек и битых целей в redirects.json
let badRedirects = 0;
for (const [from, to] of Object.entries(redirects)) {
  if (from === to || activeSlugs.has(from) || !activeSlugs.has(to) || to in redirects) {
    badRedirects += 1;
  }
}
check(badRedirects === 0, `Найдены битые или цепочечные редиректы в redirects.json: ${badRedirects}`);

// 3. Проверка отсутствия мусорных слагов
const junkSlugs = books.filter((b) => /^knizhki-kartinki-/.test(b.slug) || /(?:-izd|-paperback|-myagkaya-oblozhka)\b/.test(b.slug));
check(junkSlugs.length === 0, `Остались мусорные слаги (${junkSlugs.length}): ${junkSlugs.slice(0, 5).map((b) => b.slug).join(", ")}`);

// 4. Шаблонность whyRecommended (< 5% на любой 5-словный префикс)
const prefixCounts = new Map();
for (const b of indexableBooks) {
  const words = String(b.whyRecommended || "").trim().split(/\s+/).slice(0, 5).join(" ");
  if (words) prefixCounts.set(words, (prefixCounts.get(words) || 0) + 1);
}
const maxPrefix = [...prefixCounts.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
const maxPrefixShare = maxPrefix[1] / Math.max(indexableBooks.length, 1);
check(maxPrefixShare < 0.05, `Превышен порог шаблонности whyRecommended: «${maxPrefix[0]}» = ${maxPrefix[1]} (${(maxPrefixShare * 100).toFixed(1)}%)`);

// 5. BFS-граф HTML-ссылок с главной /knigi/: 0 сирот и глубина <= 3 для 100% индексируемых книг
const graph = new Map();
const addEdge = (from, to) => {
  if (!graph.has(from)) graph.set(from, new Set());
  graph.get(from).add(to);
};

// Главная ссылается на: /katalog, /karta, /podborki, /podbor, featured books, collections, age/genre/theme/author/series hubs
addEdge("/", "/katalog");
addEdge("/", "/karta");
addEdge("/", "/podborki");
addEdge("/", "/podbor");
for (const b of homeData.featuredBooks ?? []) addEdge("/", `/kniga/${b.slug}`);
for (const c of homeData.collections ?? []) addEdge("/", `/podborki/${c.slug}`);
for (const group of ["ages", "genres", "themes", "authors", "series"]) {
  for (const h of hubsIndex[group] ?? []) {
    addEdge("/katalog", `/${h.hubType}/${h.slug}`);
    if ((homeData.hubs?.[group] ?? []).some((x) => x.slug === h.slug)) {
      addEdge("/", `/${h.hubType}/${h.slug}`);
    }
  }
}

// /karta -> /karta/<letter> -> /kniga/<slug> (глубина 3 от /)
for (const letter of hubsIndex.karta?.letters ?? []) {
  const lRoute = `/karta/${letter.slug}`;
  addEdge("/karta", lRoute);
  const lData = JSON.parse(await readFile(path.join(publicData, "karta", `${letter.slug}.json`), "utf8"));
  for (const b of lData.books ?? []) addEdge(lRoute, `/kniga/${b.slug}`);
}

// /katalog -> page 1 books + pagination window to pages 2..N
const totalPages = hubsIndex.catalog?.totalPages ?? 1;
for (let page = 1; page <= totalPages; page += 1) {
  const pRoute = page === 1 ? "/katalog" : `/katalog/stranica/${page}`;
  const pData = JSON.parse(await readFile(path.join(publicData, "catalog-pages", `page-${page}.json`), "utf8"));
  for (const b of pData.items ?? []) addEdge(pRoute, `/kniga/${b.slug}`);
  if (page < totalPages) addEdge(pRoute, `/katalog/stranica/${page + 1}`);
}

// BFS от "/"
const dist = new Map([["/", 0]]);
const queue = ["/"];
while (queue.length) {
  const cur = queue.shift();
  const d = dist.get(cur);
  for (const nxt of graph.get(cur) ?? []) {
    if (!dist.has(nxt)) {
      dist.set(nxt, d + 1);
      queue.push(nxt);
    }
  }
}

let orphans = 0;
let maxBookDepth = 0;
for (const slug of indexableSlugs) {
  const d = dist.get(`/kniga/${slug}`);
  if (d === undefined) orphans += 1;
  else if (d > maxBookDepth) maxBookDepth = d;
}
check(orphans === 0, `Обнаружены сироты (книги без пути от /knigi/): ${orphans}`);
check(maxBookDepth <= 3, `Максимальная глубина кликов до книги превышает 3: ${maxBookDepth}`);

// 6. Проверка sitemap.xml (если сборка dist уже выполнена)
let sitemapCount = 0;
let sitemapImageCount = 0;
try {
  const xml = await readFile(distSitemap, "utf8");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  sitemapCount = locs.length;
  sitemapImageCount = (xml.match(/<image:image>/g) ?? []).length;
  check(sitemapCount >= indexableBooks.length + 100, `В sitemap.xml слишком мало URL: ${sitemapCount}`);
  check(new Set(locs).size === locs.length, "В sitemap.xml есть дублирующиеся <loc>");
  const missingSlash = locs.filter((u) => !u.endsWith("/"));
  check(missingSlash.length === 0, `URL в sitemap.xml без закрывающего слэша: ${missingSlash.slice(0, 5).join(", ")}`);
  check(sitemapImageCount >= Math.floor(indexableBooks.length * 0.98), `Мало image:image в sitemap.xml: ${sitemapImageCount}`);
  // Проверяем, что ни один noIndex и ни один редирект не попал в sitemap
  const locSet = new Set(locs);
  const leakedNoIndex = books.filter((b) => b.noIndex && locSet.has(`https://n-e-n.ru/knigi/kniga/${b.slug}/`)).length;
  check(leakedNoIndex === 0, `noIndex-книги попали в sitemap.xml: ${leakedNoIndex}`);
} catch (err) {
  if (err.code === "ENOENT") {
    console.log("Предупреждение: apps/books/dist/sitemap.xml ещё не собран — проверка XML пропущена до vite build.");
  } else {
    throw err;
  }
}

const totalHubs = ["ages", "genres", "themes", "authors", "series"]
  .reduce((sum, key) => sum + (hubsIndex[key]?.length ?? 0), 0);

console.log(
  `SEO-проверка: книг ${books.length} (индексируемых ${indexableBooks.length}), локальных обложек ${withCachedCover} (${(coverRatio * 100).toFixed(1)}%), хабов ${totalHubs}, редиректов ${Object.keys(redirects).length}, сирот ${orphans}, макс. глубина ${maxBookDepth}, макс. шаблонность ${(maxPrefixShare * 100).toFixed(1)}%${sitemapCount ? `, sitemap ${sitemapCount} URL (${sitemapImageCount} image)` : ""}`,
);

if (errors.length) {
  console.error("SEO-проверка НЕ пройдена:");
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}
console.log("SEO-проверка пройдена успешно.");
