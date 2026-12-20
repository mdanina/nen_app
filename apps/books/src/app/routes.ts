import type { HubType } from "../domain/books/types";

// Сервис живёт в подкаталоге основного сайта: n-e-n.ru/knigi/.
// Внутри приложения маршруты хранятся без префикса, наружу отдаются вместе с ним.

export const BASE_PATH = normalizeBase(import.meta.env.BASE_URL ?? "/");

export const ROUTES = {
  home: "/",
  catalog: "/katalog",
  book: "/kniga",
  collections: "/podborki",
  recommend: "/podbor",
  favorites: "/izbrannoe",
  karta: "/karta",
} as const;

export const HUB_TYPES: readonly HubType[] = ["vozrast", "zhanr", "tema", "avtor", "seriya"] as const;

// Ранние ссылки (в том числе из превью на Vercel) вели на английские пути.
const LEGACY_PREFIXES: ReadonlyArray<readonly [string, string]> = [
  ["/books", ROUTES.catalog],
  ["/catalog", ROUTES.catalog],
  ["/collections", ROUTES.collections],
  ["/recommend", ROUTES.recommend],
  ["/favorites", ROUTES.favorites],
];

function normalizeBase(base: string) {
  const withSlashes = `/${base.replace(/^\/+|\/+$/gu, "")}`;
  return withSlashes === "/" ? "" : withSlashes;
}

/**
 * Внутренний маршрут → адрес, по которому страница доступна снаружи.
 *
 * Со слэшем на конце: у сайта в urlManager стоит suffix «/» и нормализатор
 * с постоянным редиректом, поэтому адрес без слэша ловил бы 301 на каждой
 * ссылке. Файлы сборки (data, covers, assets) слэшем не дополняются.
 */
export function href(route: string) {
  const [rawPath, query] = route.split("?");
  const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  const suffix = query ? `?${query}` : "";
  if (path === "/") return `${BASE_PATH}/${suffix}`;
  const isFile = /\.[a-z0-9]+$/iu.test(path);
  return `${BASE_PATH}${path}${isFile ? "" : "/"}${suffix}`;
}

/** Адрес в браузере → внутренний маршрут. Префикс сайта и устаревшие пути снимаются. */
export function toRoute(pathname: string) {
  const cleanPathname = pathname.split("?")[0].split("#")[0];
  const withoutBase = BASE_PATH && cleanPathname.startsWith(BASE_PATH) ? cleanPathname.slice(BASE_PATH.length) : cleanPathname;
  const trimmed = withoutBase.replace(/\/+$/u, "") || "/";
  const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  for (const [legacy, actual] of LEGACY_PREFIXES) {
    if (path === legacy) return actual;
    if (path.startsWith(`${legacy}/`)) {
      const tail = path.slice(legacy.length);
      // Устаревшая карточка книги жила на /books/<слаг> и /catalog/<слаг>.
      return actual === ROUTES.catalog ? `${ROUTES.book}${tail}` : `${actual}${tail}`;
    }
  }
  return path;
}

export const bookPath = (slug: string) => `${ROUTES.book}/${slug}`;
export const collectionPath = (slug: string) => `${ROUTES.collections}/${slug}`;
export const catalogPagePath = (page: number) => (page <= 1 ? ROUTES.catalog : `${ROUTES.catalog}/stranica/${page}`);
export const hubPath = (hubType: HubType, slug: string, page = 1) => (
  page <= 1 ? `/${hubType}/${slug}` : `/${hubType}/${slug}/stranica/${page}`
);
export const kartaLetterPath = (letterSlug: string) => `${ROUTES.karta}/${letterSlug}`;

export function parseCatalogPageRoute(route: string): number | null {
  if (route === ROUTES.catalog) return 1;
  const m = route.match(/^\/katalog\/stranica\/(\d+)$/u);
  if (!m) return null;
  const page = Number(m[1]);
  return Number.isInteger(page) && page >= 1 ? page : null;
}

export function parseHubRoute(route: string): { hubType: HubType; slug: string; page: number } | null {
  const m = route.match(/^\/(vozrast|zhanr|tema|avtor|seriya)\/([a-z0-9-]+)(?:\/stranica\/(\d+))?$/u);
  if (!m) return null;
  const page = m[3] ? Number(m[3]) : 1;
  if (!Number.isInteger(page) || page < 1) return null;
  return { hubType: m[1] as HubType, slug: m[2], page };
}

export function parseKartaRoute(route: string): { isKarta: true; letter: string | null } | null {
  if (route === ROUTES.karta) return { isKarta: true, letter: null };
  const m = route.match(/^\/karta\/([a-z0-9-]+)$/u);
  if (!m) return null;
  return { isKarta: true, letter: m[1] };
}
