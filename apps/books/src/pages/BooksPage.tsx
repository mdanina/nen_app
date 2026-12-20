import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, SkeletonGrid } from "@nen/ui";
import { catalogPagePath, href, ROUTES, toRoute } from "../app/routes";
import { BookCard } from "../components/BookCard";
import { BookFilters } from "../components/BookFilters";
import { AppLink } from "../components/Link";
import { PaginationNav } from "../components/PaginationNav";
import { booksRepository } from "../data/booksRepository";
import { emptyFilters, searchBooks } from "../domain/books/filters";
import { reachKnigiGoal } from "../domain/books/metrika";
import { BOOKS, plural, pluralForm } from "../domain/books/plural";
import type { Book, BookFilters as Filters, CatalogPageData, HubsIndexData } from "../domain/books/types";
import { filtersFromUrl, filtersToUrl } from "../domain/books/url";
import { useSeo } from "../hooks/useSeo";

const PAGE_SIZE = 24;

const readingLabels = {
  independent: "самостоятельно",
  together: "читаем вместе",
  both: "подойдёт и для самостоятельного, и для совместного чтения",
};

function hasActiveFilters(f: Filters): boolean {
  return Boolean(
    f.age !== null
    || f.reading
    || f.lengths.length
    || f.genres.length
    || f.themes.length
    || f.publishers.length
    || f.moods.length
    || f.difficulty
    || f.search.trim(),
  );
}

export function BooksPage({
  books,
  page = 1,
  fullCatalogLoaded = false,
  onRequestFullCatalog,
  favorites,
  toggleFavorite,
  navigate,
}: {
  books: Book[];
  page?: number;
  fullCatalogLoaded?: boolean;
  onRequestFullCatalog?: () => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  navigate: (path: string) => void;
}) {
  const [filters, setFilters] = useState<Filters>(() => filtersFromUrl(window.location.search));
  const [input, setInput] = useState(filters.search);
  const [sheet, setSheet] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [catalogPage, setCatalogPage] = useState<CatalogPageData | null>(() => booksRepository.peekCatalogPage(page));
  const [hubsIndex, setHubsIndex] = useState<HubsIndexData | null>(() => booksRepository.peekHubsIndex());
  const [pageLoading, setPageLoading] = useState<boolean>(() => !booksRepository.peekCatalogPage(page));
  const filterTrackedRef = useRef(false);

  const active = hasActiveFilters(filters);

  useEffect(() => {
    if (active) onRequestFullCatalog?.();
  }, [active, onRequestFullCatalog]);

  useEffect(() => {
    const hydrated = booksRepository.peekCatalogPage(page);
    if (hydrated) {
      setCatalogPage(hydrated);
      setPageLoading(false);
    } else {
      let current = true;
      setPageLoading(true);
      booksRepository.getCatalogPage(page)
        .then((data) => { if (current) { setCatalogPage(data); setPageLoading(false); } })
        .catch(() => { if (current) { setCatalogPage(null); setPageLoading(false); } });
      return () => { current = false; };
    }
  }, [page]);

  useEffect(() => {
    if (hubsIndex) return;
    let current = true;
    booksRepository.getHubsIndex()
      .then((data) => { if (current && data) setHubsIndex(data); })
      .catch(() => {});
    return () => { current = false; };
  }, [hubsIndex]);

  const canonicalRoute = active ? ROUTES.catalog : catalogPagePath(page);
  const pageTitle = page > 1 && !active
    ? `Каталог детских книг — страница ${page}${catalogPage ? ` из ${catalogPage.totalPages}` : ""} | НЭН`
    : "Каталог детских книг — НЭН";

  useSeo(
    pageTitle,
    "Книги для детей по возрасту, темам, настроению и формату чтения.",
    canonicalRoute,
    Boolean(window.location.search) || active,
  );

  useEffect(() => {
    if (!active && !window.location.search) return;
    const query = filtersToUrl(filters);
    const targetUrl = query ? `${href(ROUTES.catalog)}?${query}` : href(catalogPagePath(page));
    window.history.replaceState({}, "", targetUrl);
    setLimit(PAGE_SIZE);
  }, [filters, active, page]);

  useEffect(() => {
    const handler = () => {
      const next = filtersFromUrl(window.location.search);
      setFilters(next);
      setInput(next.search);
    };
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  useEffect(() => {
    if (input === filters.search) return;
    const timer = setTimeout(() => {
      if (input.trim()) {
        onRequestFullCatalog?.();
        reachKnigiGoal("knigi_search", { q: input.trim().slice(0, 60) });
      }
      setFilters((current) => ({ ...current, search: input }));
    }, 250);
    return () => clearTimeout(timer);
  }, [input, filters.search, onRequestFullCatalog]);

  useEffect(() => {
    document.body.classList.toggle("sheet-open", sheet);
    return () => document.body.classList.remove("sheet-open");
  }, [sheet]);

  const updateFilters = (next: Filters | ((prev: Filters) => Filters)) => {
    onRequestFullCatalog?.();
    if (!filterTrackedRef.current) {
      filterTrackedRef.current = true;
      reachKnigiGoal("knigi_filter");
    }
    setFilters(next);
  };

  const result = useMemo(
    () => (active && fullCatalogLoaded ? searchBooks(books, filters) : null),
    [active, fullCatalogLoaded, books, filters],
  );
  const shown = result ? (result.exact.length ? result.exact : result.nearby) : [];
  const clear = () => { setFilters(emptyFilters); setInput(""); };

  const labels = [
    filters.age !== null ? `${filters.age} лет` : "",
    filters.reading ? readingLabels[filters.reading] : "",
    ...filters.themes, ...filters.genres, ...filters.publishers, ...filters.moods, ...filters.lengths,
  ].filter(Boolean);

  const totalDisplayBooks = catalogPage?.totalBooks ?? books.length;
  const browseItems = catalogPage?.items ?? [];

  return <section className="catalog-page">
    <header className="catalog-header">
      <div className="catalog-header__intro">
        <h1>{page > 1 && !active ? `Каталог книг — страница ${page}` : "Каталог книг"}</h1>
        <p>
          {totalDisplayBooks > 0 ? `${plural(totalDisplayBooks, BOOKS)} ` : "Книги "}
          с рекомендациями редакции. Ищите по названию, автору или теме: фильтры применяются сразу и сохраняются в ссылке.
        </p>
      </div>
      <div className="catalog-header__tools">
        <label className="search-field">
          <Icon name="search" />
          <span className="sr-only">Поиск книг</span>
          <input
            value={input}
            onFocus={() => onRequestFullCatalog?.()}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Например: перед сном или про дружбу"
          />
          {input && <button onClick={() => setInput("")} aria-label="Очистить поиск"><Icon name="close" /></button>}
        </label>
        <div className="search-hints">
          <span>Попробуйте:</span>
          {["перед сном", "дружба", "животные"].map((query) => (
            <button key={query} onClick={() => { onRequestFullCatalog?.(); setInput(query); }}>{query}</button>
          ))}
        </div>
        {labels.length > 0 && <div className="active-filters" aria-label="Активные фильтры">
          {labels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>)}
          <button onClick={clear}>Сбросить</button>
        </div>}
      </div>
    </header>

    {!active && hubsIndex && (
      <div className="catalog-hubs-bar">
        <div className="hub-chips">
          {hubsIndex.ages.slice(0, 10).map((hub) => (
            <AppLink key={hub.slug} href={toRoute(hub.url)} navigate={navigate} className="hub-chip">
              {hub.label}
            </AppLink>
          ))}
          {hubsIndex.genres.slice(0, 6).map((hub) => (
            <AppLink key={hub.slug} href={toRoute(hub.url)} navigate={navigate} className="hub-chip">
              {hub.label}
            </AppLink>
          ))}
          <AppLink href={ROUTES.karta} navigate={navigate} className="hub-chip hub-chip--accent">
            По алфавиту →
          </AppLink>
        </div>
      </div>
    )}

    <div className="catalog-shell">
      <aside className="desktop-filters">
        {fullCatalogLoaded ? (
          <BookFilters books={books} filters={filters} update={updateFilters} clear={clear} />
        ) : (
          <div className="filter-panel filter-panel--lazy">
            <div className="filter-panel__head">
              <h2>Фильтры</h2>
              <small>по возрасту и темам</small>
            </div>
            <p className="field-help">Нажмите, чтобы загрузить интерактивные фильтры по всем параметрам, или выберите готовый раздел выше.</p>
            <button className="primary-button" style={{ width: "100%", marginTop: 14 }} onClick={() => onRequestFullCatalog?.()}>
              Открыть все фильтры
            </button>
            {hubsIndex && (
              <div className="lazy-filter-links">
                <h3>По возрасту</h3>
                <div className="hub-chips">
                  {hubsIndex.ages.map((h) => (
                    <AppLink key={h.slug} href={toRoute(h.url)} navigate={navigate} className="hub-chip">
                      {h.label}
                    </AppLink>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </aside>

      <div className="results">
        <div className="results-bar">
          <p aria-live="polite">
            {active ? (
              <><strong>{shown.length}</strong> {pluralForm(shown.length, BOOKS)}</>
            ) : (
              <><strong>{totalDisplayBooks}</strong> {pluralForm(totalDisplayBooks, BOOKS)}{catalogPage && catalogPage.totalPages > 1 ? ` · страница ${catalogPage.page} из ${catalogPage.totalPages}` : ""}</>
            )}
          </p>
          <button
            className="filter-trigger"
            onClick={() => { onRequestFullCatalog?.(); setSheet(true); }}
          >
            <Icon name="filter" />Фильтры{active && <i />}
          </button>
        </div>

        {active ? (
          !fullCatalogLoaded ? (
            <SkeletonGrid />
          ) : (
            <>
              {result && !result.exact.length && <div className="nearby-notice" role="status">
                <strong>Ближайшие варианты</strong>
                <p>{result.explanation}</p>
              </div>}
              <div className="book-grid">
                {shown.slice(0, limit).map((ranked) => (
                  <BookCard
                    key={ranked.book.id}
                    book={ranked.book}
                    ranked={result && !result.exact.length ? ranked : undefined}
                    favorite={favorites.includes(ranked.book.id)}
                    toggleFavorite={() => toggleFavorite(ranked.book.id)}
                    navigate={navigate}
                  />
                ))}
              </div>
              {shown.length > limit && <button className="load-more" onClick={() => setLimit((value) => value + PAGE_SIZE)}>Показать ещё</button>}
            </>
          )
        ) : (
          pageLoading && !browseItems.length ? (
            <SkeletonGrid />
          ) : (
            <>
              <div className="book-grid">
                {browseItems.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    favorite={favorites.includes(book.id)}
                    toggleFavorite={() => toggleFavorite(book.id)}
                    navigate={navigate}
                  />
                ))}
              </div>
              {catalogPage && (
                <PaginationNav
                  page={catalogPage.page}
                  totalPages={catalogPage.totalPages}
                  pageToRoute={catalogPagePath}
                  navigate={navigate}
                />
              )}
            </>
          )
        )}
      </div>
    </div>

    {sheet && <div className="sheet-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSheet(false); }}>
      <div className="filter-sheet" role="dialog" aria-modal="true" aria-label="Фильтры каталога">
        {fullCatalogLoaded
          ? <BookFilters books={books} filters={filters} update={updateFilters} clear={clear} close={() => setSheet(false)} />
          : <div className="filter-panel"><SkeletonGrid /></div>}
      </div>
    </div>}
  </section>;
}
