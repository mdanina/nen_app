import type { ReadonlyRepository, ValidationIssue } from "@nen/data-core";
import { href } from "../app/routes";
import { searchBooks } from "../domain/books/filters";
import { getSimilarBooks } from "../domain/books/similarity";
import type {
  Book,
  BookFilters,
  BookSearchResult,
  CatalogPageData,
  HubPageData,
  HubsIndexData,
  HubType,
  KartaIndexData,
  KartaLetterData,
} from "../domain/books/types";
import { validateBooks } from "../domain/books/validation";

// Каталог не входит в JS-бандл: данные конкретной страницы встраиваются PHP
// в <script id="knigi-initial-data" type="application/json"> (0 XHR на первом рендере),
// а при SPA-переходах подгружаются лёгкие JSON-файлы; весь catalog-index.json
// загружается лениво только при активном поиске/фильтрации, в /podbor/ и /izbrannoe/.
const INDEX_URL = href("/data/catalog-index.json");
const HOME_URL = href("/data/home.json");
const HUBS_INDEX_URL = href("/data/hubs/index.json");
const KARTA_INDEX_URL = href("/data/karta/index.json");
const bookUrl = (slug: string) => href(`/data/books/${encodeURIComponent(slug)}.json`);
const collectionUrl = (slug: string) => href(`/data/collections/${encodeURIComponent(slug)}.json`);
const catalogPageUrl = (page: number) => href(`/data/catalog-pages/page-${page}.json`);
const hubUrl = (hubType: HubType, slug: string, page = 1) => href(
  page <= 1
    ? `/data/hubs/${hubType}/${encodeURIComponent(slug)}.json`
    : `/data/hubs/${hubType}/${encodeURIComponent(slug)}-p${page}.json`,
);
const kartaLetterUrl = (letter: string) => href(`/data/karta/${encodeURIComponent(letter)}.json`);

export interface HomeData {
  totalBooks: number;
  featuredBooks: Book[];
  hubs?: Partial<HubsIndexData>;
}

export interface CollectionRuntimeData {
  slug: string;
  items: Book[];
}

interface InitialSsrPayload {
  type?: string;
  book?: Book;
  home?: HomeData;
  collection?: { slug?: string; items?: Book[] };
  hub?: HubPageData;
  catalogPage?: CatalogPageData;
  hubsIndex?: HubsIndexData;
  kartaIndex?: KartaIndexData;
  kartaLetter?: KartaLetterData;
}

export interface BooksRepository extends ReadonlyRepository<Book, BookFilters, BookSearchResult> {
  getSimilar(bookId: string): Promise<Book[]>;
  getHomeData(): Promise<HomeData>;
  getCollectionBySlug(slug: string): Promise<CollectionRuntimeData | null>;
  getHub(hubType: HubType, slug: string, page?: number): Promise<HubPageData | null>;
  getHubsIndex(): Promise<HubsIndexData | null>;
  getCatalogPage(page: number): Promise<CatalogPageData | null>;
  getKartaIndex(): Promise<KartaIndexData | null>;
  getKartaLetter(letter: string): Promise<KartaLetterData | null>;
  getIssues(): ValidationIssue[];
}

async function fetchJson(url: string) {
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

function readInlineInitialData(): InitialSsrPayload | null {
  if (typeof document === "undefined") return null;
  const el = document.getElementById("knigi-initial-data");
  if (!el?.textContent) return null;
  try {
    const parsed = JSON.parse(el.textContent);
    return parsed && typeof parsed === "object" ? (parsed as InitialSsrPayload) : null;
  } catch {
    return null;
  }
}

export class StaticBooksRepository implements BooksRepository {
  private books: Book[] = [];
  private issues: ValidationIssue[] = [];
  private loading: Promise<Book[]> | null = null;
  private homeLoading: Promise<HomeData> | null = null;
  private homeSync: HomeData | null = null;
  private hubsIndexLoading: Promise<HubsIndexData | null> | null = null;
  private hubsIndexSync: HubsIndexData | null = null;
  private kartaIndexLoading: Promise<KartaIndexData | null> | null = null;
  private kartaIndexSync: KartaIndexData | null = null;
  private readonly details = new Map<string, Book>();
  private readonly collectionCache = new Map<string, Promise<CollectionRuntimeData | null>>();
  private readonly collectionSync = new Map<string, CollectionRuntimeData>();
  private readonly hubCache = new Map<string, Promise<HubPageData | null>>();
  private readonly hubSync = new Map<string, HubPageData>();
  private readonly catalogPageCache = new Map<number, Promise<CatalogPageData | null>>();
  private readonly catalogPageSync = new Map<number, CatalogPageData>();
  private readonly kartaLetterCache = new Map<string, Promise<KartaLetterData | null>>();
  private readonly kartaLetterSync = new Map<string, KartaLetterData>();

  private readonly load: () => Promise<unknown>;
  // Готовый массив принимается для тестов и превью: тогда каталог уже полный
  // и подгружать карточку книги отдельным файлом не нужно.
  private readonly indexIsComplete: boolean;

  constructor(source: unknown = () => fetchJson(INDEX_URL)) {
    this.indexIsComplete = typeof source !== "function";
    this.load = typeof source === "function" ? (source as () => Promise<unknown>) : async () => source;
    if (!this.indexIsComplete) {
      this.hydrateFromInlineData();
    }
  }

  private hydrateFromInlineData() {
    const initial = readInlineInitialData();
    if (!initial) return;
    if (initial.book?.slug) {
      this.details.set(initial.book.slug, initial.book);
    }
    if (initial.home) {
      const validated = validateBooks(initial.home.featuredBooks ?? []);
      const homeData: HomeData = {
        totalBooks: initial.home.totalBooks ?? validated.items.length,
        featuredBooks: validated.items,
        hubs: initial.home.hubs,
      };
      this.homeSync = homeData;
      this.homeLoading = Promise.resolve(homeData);
    }
    if (initial.collection?.slug && Array.isArray(initial.collection.items)) {
      const validated = validateBooks(initial.collection.items);
      const colData: CollectionRuntimeData = { slug: initial.collection.slug, items: validated.items };
      this.collectionSync.set(colData.slug, colData);
      this.collectionCache.set(colData.slug, Promise.resolve(colData));
    }
    if (initial.hub?.hubType && initial.hub?.slug) {
      const key = `${initial.hub.hubType}/${initial.hub.slug}/${initial.hub.page || 1}`;
      this.hubSync.set(key, initial.hub);
      this.hubCache.set(key, Promise.resolve(initial.hub));
    }
    if (initial.catalogPage && Number.isInteger(initial.catalogPage.page)) {
      this.catalogPageSync.set(initial.catalogPage.page, initial.catalogPage);
      this.catalogPageCache.set(initial.catalogPage.page, Promise.resolve(initial.catalogPage));
    }
    if (initial.hubsIndex) {
      this.hubsIndexSync = initial.hubsIndex;
      this.hubsIndexLoading = Promise.resolve(initial.hubsIndex);
    }
    if (initial.kartaIndex) {
      this.kartaIndexSync = initial.kartaIndex;
      this.kartaIndexLoading = Promise.resolve(initial.kartaIndex);
    }
    if (initial.kartaLetter?.slug) {
      this.kartaLetterSync.set(initial.kartaLetter.slug, initial.kartaLetter);
      this.kartaLetterCache.set(initial.kartaLetter.slug, Promise.resolve(initial.kartaLetter));
    }
  }

  peekBook(slug: string): Book | null { return this.details.get(slug) ?? null; }
  peekHome(): HomeData | null { return this.homeSync; }
  peekCollection(slug: string): CollectionRuntimeData | null { return this.collectionSync.get(slug) ?? null; }
  peekHub(hubType: HubType, slug: string, page = 1): HubPageData | null { return this.hubSync.get(`${hubType}/${slug}/${page}`) ?? null; }
  peekCatalogPage(page: number): CatalogPageData | null { return this.catalogPageSync.get(page) ?? null; }
  peekHubsIndex(): HubsIndexData | null { return this.hubsIndexSync; }
  peekKartaIndex(): KartaIndexData | null { return this.kartaIndexSync; }
  peekKartaLetter(letter: string): KartaLetterData | null { return this.kartaLetterSync.get(letter) ?? null; }

  async getAll() {
    if (!this.loading) {
      this.loading = this.load().then((input) => {
        const validated = validateBooks(input);
        this.books = validated.items;
        this.issues = validated.issues;
        return this.books;
      });
    }
    return this.loading;
  }

  /** Лёгкий файл для главной (~20 КБ) вместо 4 МБ всего каталога. */
  async getHomeData(): Promise<HomeData> {
    if (this.homeSync) return this.homeSync;
    if (this.indexIsComplete || this.books.length) {
      const books = await this.getAll();
      const featured = books.filter((book) => book.featured).slice(0, 4);
      return { totalBooks: books.length, featuredBooks: featured.length ? featured : books.slice(0, 4) };
    }
    if (!this.homeLoading) {
      this.homeLoading = fetchJson(HOME_URL)
        .then((data) => {
          const payload = data as { totalBooks?: number; featuredBooks?: unknown[]; hubs?: Partial<HubsIndexData> };
          const validated = validateBooks(payload.featuredBooks ?? []);
          const res: HomeData = {
            totalBooks: payload.totalBooks ?? validated.items.length,
            featuredBooks: validated.items,
            hubs: payload.hubs,
          };
          this.homeSync = res;
          return res;
        })
        .catch(async () => {
          const books = await this.getAll();
          const featured = books.filter((book) => book.featured).slice(0, 4);
          return { totalBooks: books.length, featuredBooks: featured.length ? featured : books.slice(0, 4) };
        });
    }
    return this.homeLoading;
  }

  /** Лёгкий файл подборки (~12 КБ) вместо загрузки всего каталога. */
  async getCollectionBySlug(slug: string): Promise<CollectionRuntimeData | null> {
    if (this.collectionSync.has(slug)) return this.collectionSync.get(slug)!;
    if (this.indexIsComplete) return null;
    if (!this.collectionCache.has(slug)) {
      const req = fetchJson(collectionUrl(slug))
        .then((data) => {
          const payload = data as { slug?: string; items?: unknown[] };
          const validated = validateBooks(payload.items ?? []);
          const res = { slug: payload.slug ?? slug, items: validated.items };
          this.collectionSync.set(slug, res);
          return res;
        })
        .catch(() => null);
      this.collectionCache.set(slug, req);
    }
    return this.collectionCache.get(slug)!;
  }

  async getHub(hubType: HubType, slug: string, page = 1): Promise<HubPageData | null> {
    const key = `${hubType}/${slug}/${page}`;
    if (this.hubSync.has(key)) return this.hubSync.get(key)!;
    if (this.indexIsComplete) return null;
    if (!this.hubCache.has(key)) {
      const req = fetchJson(hubUrl(hubType, slug, page))
        .then((data) => {
          const res = data as HubPageData;
          this.hubSync.set(key, res);
          return res;
        })
        .catch(() => null);
      this.hubCache.set(key, req);
    }
    return this.hubCache.get(key)!;
  }

  async getHubsIndex(): Promise<HubsIndexData | null> {
    if (this.hubsIndexSync) return this.hubsIndexSync;
    if (this.indexIsComplete) return null;
    if (!this.hubsIndexLoading) {
      this.hubsIndexLoading = fetchJson(HUBS_INDEX_URL)
        .then((data) => {
          const res = data as HubsIndexData;
          this.hubsIndexSync = res;
          return res;
        })
        .catch(() => null);
    }
    return this.hubsIndexLoading;
  }

  async getCatalogPage(page: number): Promise<CatalogPageData | null> {
    if (this.catalogPageSync.has(page)) return this.catalogPageSync.get(page)!;
    if (this.indexIsComplete) return null;
    if (!this.catalogPageCache.has(page)) {
      const req = fetchJson(catalogPageUrl(page))
        .then((data) => {
          const res = data as CatalogPageData;
          this.catalogPageSync.set(page, res);
          return res;
        })
        .catch(() => null);
      this.catalogPageCache.set(page, req);
    }
    return this.catalogPageCache.get(page)!;
  }

  async getKartaIndex(): Promise<KartaIndexData | null> {
    if (this.kartaIndexSync) return this.kartaIndexSync;
    if (this.indexIsComplete) return null;
    if (!this.kartaIndexLoading) {
      this.kartaIndexLoading = fetchJson(KARTA_INDEX_URL)
        .then((data) => {
          const res = data as KartaIndexData;
          this.kartaIndexSync = res;
          return res;
        })
        .catch(() => null);
    }
    return this.kartaIndexLoading;
  }

  async getKartaLetter(letter: string): Promise<KartaLetterData | null> {
    if (this.kartaLetterSync.has(letter)) return this.kartaLetterSync.get(letter)!;
    if (this.indexIsComplete) return null;
    if (!this.kartaLetterCache.has(letter)) {
      const req = fetchJson(kartaLetterUrl(letter))
        .then((data) => {
          const res = data as KartaLetterData;
          this.kartaLetterSync.set(letter, res);
          return res;
        })
        .catch(() => null);
      this.kartaLetterCache.set(letter, req);
    }
    return this.kartaLetterCache.get(letter)!;
  }

  /** Карточка книги (~6 КБ) гидрируется из inline-JSON или загружается напрямую по слагу. */
  async getBySlug(slug: string) {
    const cached = this.details.get(slug);
    if (cached) return cached;
    if (this.indexIsComplete) {
      const books = await this.getAll();
      return books.find((book) => book.slug === slug) ?? null;
    }
    try {
      const detailed = (await fetchJson(bookUrl(slug))) as Book;
      this.details.set(slug, detailed);
      return detailed;
    } catch {
      if (this.books.length) {
        return this.books.find((book) => book.slug === slug) ?? null;
      }
      return null;
    }
  }

  async search(query: BookFilters) { return searchBooks(await this.getAll(), query); }

  async getSimilar(bookId: string) {
    const books = await this.getAll();
    const source = books.find((book) => book.id === bookId);
    return source ? getSimilarBooks(source, books).map((item) => item.book) : [];
  }

  getIssues() { return this.issues; }
}

export const booksRepository = new StaticBooksRepository();
