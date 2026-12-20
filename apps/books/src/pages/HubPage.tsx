import { useEffect, useState } from "react";
import { EmptyState, SkeletonGrid } from "@nen/ui";
import { collectionPath, hubPath, ROUTES, toRoute } from "../app/routes";
import { BookCard } from "../components/BookCard";
import { AppLink } from "../components/Link";
import { NenAppPromo } from "../components/NenAppPromo";
import { NenServicesCrossLinks } from "../components/NenServicesCrossLinks";
import { PaginationNav } from "../components/PaginationNav";
import { booksRepository } from "../data/booksRepository";
import { BOOKS, plural } from "../domain/books/plural";
import type { HubPageData, HubType } from "../domain/books/types";
import { useSeo } from "../hooks/useSeo";

const HUB_TYPE_LABELS: Record<HubType, string> = {
  vozrast: "По возрасту",
  zhanr: "Жанры",
  tema: "Темы",
  avtor: "Авторы",
  seriya: "Серии",
};

export function HubPage({
  hubType,
  slug,
  page,
  favorites,
  toggleFavorite,
  navigate,
}: {
  hubType: HubType;
  slug: string;
  page: number;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  navigate: (path: string) => void;
}) {
  const [data, setData] = useState<HubPageData | null>(() => booksRepository.peekHub(hubType, slug, page));
  const [loading, setLoading] = useState<boolean>(() => !booksRepository.peekHub(hubType, slug, page));

  useEffect(() => {
    const hydrated = booksRepository.peekHub(hubType, slug, page);
    if (hydrated) {
      setData(hydrated);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    booksRepository.getHub(hubType, slug, page)
      .then((loaded) => {
        if (active) {
          setData(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setData(null);
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [hubType, slug, page]);

  const canonicalRoute = hubPath(hubType, slug, page);
  const title = data
    ? (page > 1 ? `${data.h1} — страница ${page} из ${data.totalPages} | НЭН` : data.title)
    : (loading ? "Раздел каталога книг — НЭН" : "Раздел не найден — НЭН");

  useSeo(
    title,
    data?.description ?? "Подборка книг из каталога рекомендаций НЭН.",
    canonicalRoute,
    !loading && !data,
  );

  if (loading && !data) {
    return <section className="page"><SkeletonGrid /></section>;
  }

  if (!data) {
    return (
      <section className="page">
        <EmptyState
          title="Раздел не найден"
          action={<button className="primary-button" onClick={() => navigate(ROUTES.catalog)}>Перейти в каталог</button>}
        >
          <p>Возможно, адрес изменился. Попробуйте выбрать нужный возраст или тему в каталоге.</p>
        </EmptyState>
      </section>
    );
  }

  const ages = data.items.map((b) => b.ageMin).filter(Number.isFinite);
  const ageMaxes = data.items.map((b) => b.ageMax).filter(Number.isFinite);
  const minAge = ages.length ? Math.min(...ages) : undefined;
  const maxAge = ageMaxes.length ? Math.max(...ageMaxes) : undefined;

  return (
    <>
      <section className="page hub-page">
        <nav className="breadcrumbs" aria-label="Хлебные крошки">
          <AppLink href={ROUTES.home} navigate={navigate}>Книги</AppLink>
          <span>/</span>
          <AppLink href={ROUTES.catalog} navigate={navigate}>Каталог</AppLink>
          <span>/</span>
          <span>{HUB_TYPE_LABELS[hubType]}</span>
          <span>/</span>
          <span>{data.label}</span>
        </nav>

        <header className="hub-header">
          <p className="eyebrow">{HUB_TYPE_LABELS[hubType]} · {plural(data.totalBooks, BOOKS)}</p>
          <h1>{data.h1}</h1>
          <p className="lead">{data.lead}</p>

          {data.collection && (
            <div className="hub-collection-callout">
              <small>Редакционная подборка НЭН</small>
              <AppLink href={collectionPath(data.collection.slug)} navigate={navigate}>
                <strong>{data.collection.title}</strong>
                <span>{data.collection.description}</span>
              </AppLink>
            </div>
          )}
        </header>

        <div className="book-grid">
          {data.items.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              favorite={favorites.includes(book.id)}
              toggleFavorite={() => toggleFavorite(book.id)}
              navigate={navigate}
            />
          ))}
        </div>

        <PaginationNav
          page={data.page}
          totalPages={data.totalPages}
          pageToRoute={(p) => hubPath(hubType, slug, p)}
          navigate={navigate}
        />

        {data.relatedHubs.length > 0 && (
          <div className="hub-related">
            <h2>Смотрите также</h2>
            <div className="hub-chips">
              {data.relatedHubs.map((rel) => (
                <AppLink key={rel.url} href={toRoute(rel.url)} navigate={navigate} className="hub-chip">
                  {rel.label}
                </AppLink>
              ))}
              <AppLink href={ROUTES.recommend} navigate={navigate} className="hub-chip hub-chip--accent">
                Подобрать книгу по параметрам →
              </AppLink>
            </div>
          </div>
        )}

        {data.faq.length > 0 && (
          <section className="book-faq" aria-label="Частые вопросы">
            <h2>Частые вопросы</h2>
            {data.faq.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </section>
        )}
      </section>

      <NenAppPromo slot={`hub_${hubType}`} />
      <NenServicesCrossLinks ageMin={minAge} ageMax={maxAge} />
    </>
  );
}
