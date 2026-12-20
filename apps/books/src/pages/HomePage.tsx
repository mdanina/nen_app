import { useEffect, useState } from "react";
import type { Book, HubsIndexData } from "../domain/books/types";
import { useSeo } from "../hooks/useSeo";
import { BookCard } from "../components/BookCard";
import { AppLink } from "../components/Link";
import { NenAppPromo } from "../components/NenAppPromo";
import { NenServicesCrossLinks } from "../components/NenServicesCrossLinks";
import { booksRepository } from "../data/booksRepository";
import { collections } from "../data/collections";
import { collectionPath, href, ROUTES, toRoute } from "../app/routes";
import { BOOKS, plural, RECOMMENDATIONS } from "../domain/books/plural";

export function HomePage({ books, favorites, toggleFavorite, navigate }: { books: Book[]; favorites: string[]; toggleFavorite: (id: string) => void; navigate: (path: string) => void }) {
  useSeo("Что почитать с детьми — рекомендации НЭН", "Книги для детей по возрасту, интересам и настроению ребёнка.", ROUTES.home);
  const initialHome = booksRepository.peekHome();

  const [featuredBooks, setFeaturedBooks] = useState<Book[]>(() => {
    if (initialHome?.featuredBooks.length) return initialHome.featuredBooks;
    const featured = books.filter((book) => book.featured).slice(0, 4);
    return featured.length ? featured : books.slice(0, 4);
  });
  const [hubs, setHubs] = useState<Partial<HubsIndexData> | undefined>(() => initialHome?.hubs);
  const [totalBooks, setTotalBooks] = useState<number>(() => initialHome?.totalBooks ?? books.length);

  useEffect(() => {
    if (books.length && !featuredBooks.length) {
      const featured = books.filter((book) => book.featured).slice(0, 4);
      setFeaturedBooks(featured.length ? featured : books.slice(0, 4));
      setTotalBooks(books.length);
    }
    if (initialHome) return;
    let active = true;
    booksRepository.getHomeData()
      .then((data) => {
        if (!active) return;
        setFeaturedBooks(data.featuredBooks);
        setTotalBooks(data.totalBooks);
        if (data.hubs) setHubs(data.hubs);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [books, initialHome, featuredBooks.length]);

  const ageHubs = hubs?.ages ?? [];
  const genreHubs = hubs?.genres ?? [];
  const themeHubs = hubs?.themes ?? [];
  const authorHubs = hubs?.authors ?? [];

  return <>
    <section className="home-hero">
      <div>
        <h1>Что почитать <em>с детьми</em></h1>
        <p className="lead">
          {totalBooks > 0 ? `${plural(totalBooks, BOOKS)} ` : "Книги "}
          по возрасту, интересам и настроению ребёнка — с честными описаниями и рекомендациями редакции НЭН.
        </p>
        <div className="hero-actions">
          <AppLink href={ROUTES.recommend} navigate={navigate} className="primary-link">Подобрать книгу</AppLink>
          <AppLink href={ROUTES.catalog} navigate={navigate} className="secondary-link">Перейти в каталог</AppLink>
        </div>
      </div>
      <div className="hero-note">
        <span>✦</span>
        <strong>Почему рекомендуем</strong>
        <p>Для каждой книги рассказываем, на какой возраст она подойдёт, сколько займёт чтения и на что обратить внимание родителям.</p>
      </div>
    </section>

    {ageHubs.length > 0 && (
      <section className="section hub-directory">
        <header className="section-heading">
          <h2>Книги по возрасту</h2>
          <AppLink href={ROUTES.catalog} navigate={navigate}>Весь каталог →</AppLink>
        </header>
        <div className="hub-chips">
          {ageHubs.map((hub) => (
            <AppLink key={hub.slug} href={toRoute(hub.url)} navigate={navigate} className="hub-chip">
              {hub.label} <small>{hub.count}</small>
            </AppLink>
          ))}
        </div>

        {(genreHubs.length > 0 || themeHubs.length > 0) && (
          <div className="hub-directory__sub">
            {genreHubs.length > 0 && (
              <div>
                <h3>По жанрам</h3>
                <div className="hub-chips">
                  {genreHubs.map((hub) => (
                    <AppLink key={hub.slug} href={toRoute(hub.url)} navigate={navigate} className="hub-chip">
                      {hub.label} <small>{hub.count}</small>
                    </AppLink>
                  ))}
                </div>
              </div>
            )}
            {themeHubs.length > 0 && (
              <div>
                <h3>Популярные темы</h3>
                <div className="hub-chips">
                  {themeHubs.map((hub) => (
                    <AppLink key={hub.slug} href={toRoute(hub.url)} navigate={navigate} className="hub-chip">
                      {hub.label} <small>{hub.count}</small>
                    </AppLink>
                  ))}
                </div>
              </div>
            )}
            {authorHubs.length > 0 && (
              <div>
                <h3>Любимые авторы</h3>
                <div className="hub-chips">
                  {authorHubs.map((hub) => (
                    <AppLink key={hub.slug} href={toRoute(hub.url)} navigate={navigate} className="hub-chip">
                      {hub.label} <small>{hub.count}</small>
                    </AppLink>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    )}

    <section className="section">
      <header className="section-heading">
        <h2>Подборки НЭН</h2>
        <AppLink href={ROUTES.collections} navigate={navigate}>Все подборки →</AppLink>
      </header>
      <div className="collection-grid">
        {collections.map((collection, index) => (
          <AppLink key={collection.slug} href={collectionPath(collection.slug)} navigate={navigate} className={`collection-tile tile-tone-${index % 4}`}>
            <small>{collection.ageLabel}</small>
            <h3>{collection.title}</h3>
            <p>{collection.description}</p>
            <span>{plural(collection.bookIds.length, RECOMMENDATIONS)}</span>
            <img className="collection-tile__logo" src={href("/brand/nen-logo.png")} alt="" aria-hidden="true" />
          </AppLink>
        ))}
      </div>
    </section>

    {featuredBooks.length > 0 && (
      <section className="section section--white">
        <header className="section-heading">
          <h2>Книги, с которых можно начать</h2>
          <AppLink href={ROUTES.catalog} navigate={navigate}>Весь каталог →</AppLink>
        </header>
        <div className="book-grid">
          {featuredBooks.map((book) => (
            <BookCard key={book.id} book={book} favorite={favorites.includes(book.id)} toggleFavorite={() => toggleFavorite(book.id)} navigate={navigate} compact />
          ))}
        </div>
        <p className="karta-entry">
          <AppLink href={ROUTES.karta} navigate={navigate}>Алфавитная карта всех книг каталога →</AppLink>
        </p>
      </section>
    )}

    <NenAppPromo slot="home" />
    <NenServicesCrossLinks />
  </>;
}
