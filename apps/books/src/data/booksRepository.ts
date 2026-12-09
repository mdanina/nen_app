import type { ReadonlyRepository, ValidationIssue } from "@nen/data-core";
import { href } from "../app/routes";
import { searchBooks } from "../domain/books/filters";
import { getSimilarBooks } from "../domain/books/similarity";
import type { Book, BookFilters, BookSearchResult } from "../domain/books/types";
import { validateBooks } from "../domain/books/validation";

// Каталог не входит в JS-бандл: индекс списка, главная, подборки и полная карточка книги
// приезжают отдельными файлами. Открывший книгу или подборку не скачивает все 2500 записей.
const INDEX_URL = href("/data/catalog-index.json");
const HOME_URL = href("/data/home.json");
const bookUrl = (slug: string) => href(`/data/books/${encodeURIComponent(slug)}.json`);
const collectionUrl = (slug: string) => href(`/data/collections/${encodeURIComponent(slug)}.json`);

export interface HomeData {
  totalBooks: number;
  featuredBooks: Book[];
}

export interface CollectionRuntimeData {
  slug: string;
  items: Book[];
}

export interface BooksRepository extends ReadonlyRepository<Book, BookFilters, BookSearchResult> {
  getSimilar(bookId: string): Promise<Book[]>;
  getHomeData(): Promise<HomeData>;
  getCollectionBySlug(slug: string): Promise<CollectionRuntimeData | null>;
  getIssues(): ValidationIssue[];
}

async function fetchJson(url: string) {
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

export class StaticBooksRepository implements BooksRepository {
  private books: Book[] = [];
  private issues: ValidationIssue[] = [];
  private loading: Promise<Book[]> | null = null;
  private homeLoading: Promise<HomeData> | null = null;
  private readonly details = new Map<string, Book>();
  private readonly collectionCache = new Map<string, Promise<CollectionRuntimeData | null>>();

  private readonly load: () => Promise<unknown>;
  // Готовый массив принимается для тестов и превью: тогда каталог уже полный
  // и подгружать карточку книги отдельным файлом не нужно.
  private readonly indexIsComplete: boolean;

  constructor(source: unknown = () => fetchJson(INDEX_URL)) {
    this.indexIsComplete = typeof source !== "function";
    this.load = typeof source === "function" ? (source as () => Promise<unknown>) : async () => source;
  }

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

  /** Лёгкий файл для главной (~12 КБ) вместо 4 МБ всего каталога. */
  async getHomeData(): Promise<HomeData> {
    if (this.indexIsComplete || this.books.length) {
      const books = await this.getAll();
      const featured = books.filter((book) => book.featured).slice(0, 4);
      return { totalBooks: books.length, featuredBooks: featured.length ? featured : books.slice(0, 4) };
    }
    if (!this.homeLoading) {
      this.homeLoading = fetchJson(HOME_URL)
        .then((data) => {
          const payload = data as { totalBooks?: number; featuredBooks?: unknown[] };
          const validated = validateBooks(payload.featuredBooks ?? []);
          return {
            totalBooks: payload.totalBooks ?? validated.items.length,
            featuredBooks: validated.items,
          };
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
    if (this.indexIsComplete) return null;
    if (!this.collectionCache.has(slug)) {
      const req = fetchJson(collectionUrl(slug))
        .then((data) => {
          const payload = data as { slug?: string; items?: unknown[] };
          const validated = validateBooks(payload.items ?? []);
          return { slug: payload.slug ?? slug, items: validated.items };
        })
        .catch(() => null);
      this.collectionCache.set(slug, req);
    }
    return this.collectionCache.get(slug)!;
  }

  /** Карточка книги (~5 КБ) загружается напрямую по слагу без скачивания catalog-index.json. */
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
