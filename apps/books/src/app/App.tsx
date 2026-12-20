import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { SkeletonGrid } from "@nen/ui";
import { Header } from "../components/Header";
import { booksRepository } from "../data/booksRepository";
import { reachKnigiGoal } from "../domain/books/metrika";
import type { Book } from "../domain/books/types";
import { useFavorites } from "../hooks/useFavorites";
import { useSeo } from "../hooks/useSeo";
import { BookDetailPage } from "../pages/BookDetailPage";
import { BooksPage } from "../pages/BooksPage";
import { CollectionDetailPage, CollectionsPage } from "../pages/CollectionsPage";
import { FavoritesPage } from "../pages/FavoritesPage";
import { HomePage } from "../pages/HomePage";
import { HubPage } from "../pages/HubPage";
import { KartaPage } from "../pages/KartaPage";
import { RecommendPage } from "../pages/RecommendPage";
import {
  href,
  parseCatalogPageRoute,
  parseHubRoute,
  parseKartaRoute,
  ROUTES,
  toRoute,
} from "./routes";
import { resetScrollPosition } from "./scroll";

const currentRoute = () => toRoute(window.location.pathname);

export function App() {
  const [route, setRoute] = useState(currentRoute);
  const [books, setBooks] = useState<Book[] | null>(null);
  const [fullCatalogRequested, setFullCatalogRequested] = useState(() => Boolean(window.location.search));
  const { favorites, toggle } = useFavorites();

  const toggleFavorite = useCallback((id: string) => {
    const adding = !favorites.includes(id);
    toggle(id);
    if (adding) reachKnigiGoal("knigi_favorite_add", { bookId: id });
  }, [favorites, toggle]);

  const requestFullCatalog = useCallback(() => {
    setFullCatalogRequested(true);
  }, []);

  const catalogPageNum = parseCatalogPageRoute(route);
  const hubMatch = parseHubRoute(route);
  const kartaMatch = parseKartaRoute(route);

  // Тяжёлый catalog-index.json не грузится на старте для главной, книг, хабов,
  // подборок, карты и пагинированного каталога без фильтров.
  const needsFullCatalog = route === ROUTES.recommend
    || route === ROUTES.favorites
    || (catalogPageNum !== null && (fullCatalogRequested || Boolean(window.location.search)));

  useEffect(() => {
    if (!needsFullCatalog || books !== null) return;
    let active = true;
    booksRepository.getAll()
      .then((loaded) => { if (active) setBooks(loaded); })
      .catch(() => { if (active) setBooks([]); });
    return () => { active = false; };
  }, [needsFullCatalog, books]);

  useEffect(() => {
    const pop = () => setRoute(currentRoute());
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useLayoutEffect(() => { resetScrollPosition(); }, [route]);

  const navigate = (path: string) => {
    window.history.pushState({}, "", href(path));
    setRoute(toRoute(href(path)));
  };

  if ((route === ROUTES.recommend || route === ROUTES.favorites) && !books) {
    return <div className="knigi">
      <Header navigate={navigate} favoriteCount={favorites.length} route={route} />
      <div className="page"><SkeletonGrid /></div>
    </div>;
  }

  const common = { books: books ?? [], favorites, toggleFavorite, navigate };
  const bookSlug = route.startsWith(`${ROUTES.book}/`) ? decodeURIComponent(route.slice(ROUTES.book.length + 1)) : null;
  const collectionSlug = route.startsWith(`${ROUTES.collections}/`) ? decodeURIComponent(route.slice(ROUTES.collections.length + 1)) : null;

  let page;
  if (route === ROUTES.home) page = <HomePage {...common} />;
  else if (catalogPageNum !== null) {
    page = <BooksPage
      {...common}
      page={catalogPageNum}
      fullCatalogLoaded={books !== null}
      onRequestFullCatalog={requestFullCatalog}
    />;
  }
  else if (bookSlug) page = <BookDetailPage slug={bookSlug} {...common} />;
  else if (hubMatch) {
    page = <HubPage
      hubType={hubMatch.hubType}
      slug={hubMatch.slug}
      page={hubMatch.page}
      favorites={favorites}
      toggleFavorite={toggleFavorite}
      navigate={navigate}
    />;
  }
  else if (kartaMatch) page = <KartaPage letter={kartaMatch.letter} navigate={navigate} />;
  else if (route === ROUTES.collections) page = <CollectionsPage navigate={navigate} />;
  else if (collectionSlug) page = <CollectionDetailPage slug={collectionSlug} {...common} />;
  else if (route === ROUTES.recommend) page = <RecommendPage {...common} />;
  else if (route === ROUTES.favorites) page = <FavoritesPage {...common} />;
  else page = <NotFoundPage navigate={navigate} />;

  // Ни <main>, ни подвала: и то и другое даёт страница сайта, внутри которой мы живём.
  return <div className="knigi">
    <Header navigate={navigate} favoriteCount={favorites.length} route={route} />
    {page}
  </div>;
}

function NotFoundPage({ navigate }: { navigate: (path: string) => void }) {
  useSeo("Страница не найдена — НЭН", "Такой страницы нет. Вернитесь на главную книжного сервиса НЭН.", toRoute(window.location.pathname), true);
  return <section className="page narrow">
    <p className="eyebrow">Такой страницы нет</p>
    <h1>Страница не найдена</h1>
    <button className="primary-button" onClick={() => navigate(ROUTES.home)}>Вернуться на главную</button>
  </section>;
}
