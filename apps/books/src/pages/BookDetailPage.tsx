import { useEffect, useState } from "react";
import { EmptyState, SkeletonGrid } from "@nen/ui";
import { bookPath, collectionPath, ROUTES, toRoute } from "../app/routes";
import { BookCard } from "../components/BookCard";
import { BookCover } from "../components/BookCover";
import { BookShareButton } from "../components/BookShareButton";
import { AppLink } from "../components/Link";
import { NenAppPromo } from "../components/NenAppPromo";
import { NenServicesCrossLinks } from "../components/NenServicesCrossLinks";
import { booksRepository } from "../data/booksRepository";
import { collections } from "../data/collections";
import { getPublicOfficialAgeRating } from "../domain/books/ageRating";
import { reachKnigiGoal } from "../domain/books/metrika";
import { PAGES, plural } from "../domain/books/plural";
import { bookDescriptionTag, bookTitleTag } from "../domain/books/seo";
import { getSimilarBooks } from "../domain/books/similarity";
import type { Book, HubLink } from "../domain/books/types";
import { useSeo } from "../hooks/useSeo";

const readingLabels = {
  independent: "Для самостоятельного чтения",
  together: "Для чтения со взрослым",
  both: "Можно читать самостоятельно или вместе",
};

const difficultyLabels = { easy: "простой", medium: "средний", advanced: "сложный" };

export function BookDetailPage({ slug, books, favorites, toggleFavorite, navigate }: { slug: string; books: Book[]; favorites: string[]; toggleFavorite: (id: string) => void; navigate: (path: string) => void }) {
  const indexed = books.find((item) => item.slug === slug);
  // Карточка книги гидрируется мгновенно из inline-JSON SSR (#knigi-initial-data) без XHR;
  // при SPA-переходе подгружается один лёгкий файл (~6 КБ).
  const [detailed, setDetailed] = useState<Book | null>(() => booksRepository.peekBook(slug));
  const [loading, setLoading] = useState(() => !booksRepository.peekBook(slug) && !indexed);

  useEffect(() => {
    const hydrated = booksRepository.peekBook(slug);
    if (hydrated) {
      setDetailed(hydrated);
      setLoading(false);
      return;
    }
    let current = true;
    setDetailed(null);
    setLoading(!indexed);
    booksRepository.getBySlug(slug)
      .then((value) => { if (current) { setDetailed(value); setLoading(false); } })
      .catch(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [slug, indexed]);

  const book = detailed ?? indexed;

  useEffect(() => {
    if (book?.slug) {
      reachKnigiGoal("knigi_book_open", { slug: book.slug, ageMin: book.ageMin, ageMax: book.ageMax });
    }
  }, [book?.slug, book?.ageMin, book?.ageMax]);

  useSeo(
    book ? bookTitleTag(book) : (loading ? "Загрузка книги — НЭН" : "Книга не найдена — НЭН"),
    book ? bookDescriptionTag(book) : "Книга не найдена.",
    book ? bookPath(book.slug) : ROUTES.catalog,
    (!loading && !book) || Boolean(book?.noIndex),
    book ? "book" : "website",
  );

  if (loading && !book) {
    return <section className="page"><SkeletonGrid /></section>;
  }

  if (!book) {
    return <section className="page">
      <EmptyState title="Книга не найдена" action={<button className="primary-button" onClick={() => navigate(ROUTES.catalog)}>Перейти в каталог</button>}>
        <p>Возможно, ссылка устарела или книга пока недоступна в каталоге.</p>
      </EmptyState>
    </section>;
  }

  const similar = book.similarBooks?.length ? book.similarBooks : (books.length ? getSimilarBooks(book, books, 4) : []);
  const included = book.collections?.length
    ? book.collections
    : collections.filter((collection) => collection.bookIds.includes(book.id));
  const officialAgeRating = getPublicOfficialAgeRating(book);
  const description = book.fullDescription && book.fullDescription !== book.shortDescription ? book.fullDescription : "";
  const isFavorite = favorites.includes(book.id);
  const volume = book.lengthLabel ?? (book.pages ? plural(book.pages, PAGES) : "");

  const genreHubByLabel = new Map((book.hubLinks?.genres ?? []).map((h) => [h.label, h]));
  const themeHubByLabel = new Map((book.hubLinks?.themes ?? []).map((h) => [h.label, h]));
  const ageHubs = book.hubLinks?.ages ?? [];
  const authorHub = book.hubLinks?.author ?? null;
  const seriesHub = book.hubLinks?.series ?? null;

  return <>
    <section className="detail-page">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <AppLink href={ROUTES.home} navigate={navigate}>Книги</AppLink>
        <span>/</span>
        <AppLink href={ROUTES.catalog} navigate={navigate}>Каталог</AppLink>
        {ageHubs[0] && <>
          <span>/</span>
          <AppLink href={toRoute(ageHubs[0].url)} navigate={navigate}>{ageHubs[0].label}</AppLink>
        </>}
        <span>/</span>
        <span>{book.title}</span>
      </nav>
      <div className="detail-hero">
        <div className="detail-cover">
          <BookCover book={book} large />
          {book.cover?.attribution && <p className="cover-attribution">{book.cover.attribution}</p>}
          <div className="detail-actions">
            <button className={`save-large${isFavorite ? " active" : ""}`} onClick={() => toggleFavorite(book.id)} aria-pressed={isFavorite}>
              {isFavorite ? "В избранном" : "Сохранить в избранное"}
            </button>
            <BookShareButton slug={book.slug} title={book.title} />
          </div>
        </div>
        <div>
          <p className="eyebrow">Возрастная рекомендация НЭН · {book.ageLabel}</p>
          <h1>{book.title}</h1>
          {book.originalTitle && <p className="original-title">{book.originalTitle}</p>}
          <p className="detail-author">
            {authorHub
              ? <AppLink href={toRoute(authorHub.url)} navigate={navigate} className="detail-author__link">{book.author}</AppLink>
              : book.author}
          </p>
          {book.shortDescription && <p className="detail-lead">{book.shortDescription}</p>}
          <div className="detail-why">
            <small>Кому и зачем подойдёт</small>
            <p>{book.whyRecommended}</p>
          </div>
          <dl className="quick-facts">
            <div><dt>Формат чтения</dt><dd>{readingLabels[book.readingMode]}</dd></div>
            {volume && <div>
              <dt>Объём чтения</dt>
              <dd>{volume}{book.pages && book.lengthLabel ? ` · ${book.pages} стр.` : ""}</dd>
            </div>}
            {book.languageDifficulty && <div><dt>Сложность языка</dt><dd>{difficultyLabels[book.languageDifficulty]}</dd></div>}
            {book.suitableForBedtime && <div><dt>Перед сном</dt><dd>Подходит для спокойного вечернего чтения</dd></div>}
          </dl>
          {ageHubs.length > 0 && (
            <div className="hub-chips hub-chips--compact" aria-label="Разделы по возрасту">
              {ageHubs.map((hub) => (
                <AppLink key={hub.slug} href={toRoute(hub.url)} navigate={navigate} className="hub-chip">
                  Книги на {hub.label}
                </AppLink>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>

    <section className="detail-info">
      <div className="detail-info__main">
        {description && <div><h2>О книге</h2><p>{description}</p></div>}
        {book.sensitiveTopics.length > 0 && (
          <div className="sensitive-callout">
            <h3>На что обратить внимание родителям</h3>
            <p>В книге затрагиваются чувствительные темы: {book.sensitiveTopics.join(", ")}. Учитывайте готовность ребёнка и при необходимости обсудите прочитанное вместе.</p>
          </div>
        )}
        {book.faq && book.faq.length > 0 && (
          <div className="book-faq">
            <h2>Частые вопросы о книге</h2>
            {book.faq.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        )}
      </div>
      <div className="detail-sidebar">
        {book.themes.length > 0 && <Fact title="Темы" values={book.themes} hubByLabel={themeHubByLabel} filterKey="themes" navigate={navigate} />}
        {book.genres.length > 0 && <Fact title="Жанры" values={book.genres} hubByLabel={genreHubByLabel} filterKey="genres" navigate={navigate} />}
        {book.moods.length > 0 && <Fact title="Настроение" values={book.moods} filterKey="moods" navigate={navigate} />}
        {(book.publisher || book.publicationYear || book.seriesName || book.translator || book.isbn13) && <div>
          <h3>Издание</h3>
          {book.publisher && <p>Издательство: {book.publisher}</p>}
          {book.publicationYear && <p>Год издания: {book.publicationYear}</p>}
          {book.seriesName && (
            <p>
              Серия:{" "}
              {seriesHub
                ? <AppLink href={toRoute(seriesHub.url)} navigate={navigate}>«{book.seriesName}»</AppLink>
                : `«${book.seriesName}»`}
            </p>
          )}
          {book.translator && <p>Перевод: {book.translator}</p>}
          {book.isbn13 && <p className="detail-isbn">ISBN: {book.isbn13}</p>}
        </div>}
        {officialAgeRating && book.officialAgeRatingSource && <div>
          <h3>Официальная возрастная маркировка</h3>
          <p>{officialAgeRating}</p>
          <a href={book.officialAgeRatingSource} target="_blank" rel="noreferrer">Источник</a>
        </div>}
      </div>
    </section>

    {included.length > 0 && <section className="section">
      <header className="section-heading"><h2>В подборках НЭН</h2></header>
      <div className="inline-collections">
        {included.map((collection) => (
          <AppLink key={collection.slug} href={collectionPath(collection.slug)} navigate={navigate}>
            {collection.title}<span>{collection.description}</span>
          </AppLink>
        ))}
      </div>
    </section>}

    {similar.length > 0 && <section className="section section--white">
      <header className="section-heading">
        <div><p className="eyebrow">Похожий возраст и темы</p><h2>Похожие книги</h2></div>
      </header>
      <div className="book-grid">
        {similar.map(({ book: other, reasons }) => (
          <div
            key={other.id}
            onClick={() => reachKnigiGoal("knigi_similar_click", { from: book.slug, to: other.slug })}
          >
            <BookCard book={other} favorite={favorites.includes(other.id)} toggleFavorite={() => toggleFavorite(other.id)} navigate={navigate} compact />
            <p className="similar-reason">Почему похожа: {reasons.slice(0, 2).join(", ")}.</p>
          </div>
        ))}
      </div>
    </section>}

    <NenAppPromo slot="book" />
    <NenServicesCrossLinks ageMin={book.ageMin} ageMax={book.ageMax} />
  </>;
}

function Fact({
  title,
  values,
  hubByLabel,
  filterKey,
  navigate,
}: {
  title: string;
  values: string[];
  hubByLabel?: Map<string, HubLink>;
  filterKey?: "themes" | "genres" | "moods";
  navigate?: (path: string) => void;
}) {
  return <div>
    <h3>{title}</h3>
    <div className="tag-row">
      {values.map((value) => {
        const hub = hubByLabel?.get(value);
        if (hub && navigate) {
          return <AppLink key={value} href={toRoute(hub.url)} navigate={navigate} className="tag-link">{value}</AppLink>;
        }
        return filterKey && navigate
          ? <AppLink key={value} href={`${ROUTES.catalog}?${filterKey}=${encodeURIComponent(value)}`} navigate={navigate} className="tag-link">{value}</AppLink>
          : <span key={value}>{value}</span>;
      })}
    </div>
  </div>;
}
