import { useEffect, useState } from "react";
import { EmptyState, SkeletonGrid } from "@nen/ui";
import { BookCard } from "../components/BookCard";
import { AppLink } from "../components/Link";
import { booksRepository } from "../data/booksRepository";
import { collections } from "../data/collections";
import type { Book } from "../domain/books/types";
import { useSeo } from "../hooks/useSeo";
import { collectionPath, href, ROUTES } from "../app/routes";
import { BOOKS, plural, RECOMMENDATIONS } from "../domain/books/plural";

export function CollectionsPage({navigate}:{navigate:(path:string)=>void}){useSeo("Подборки НЭН","Редакционные подборки детских книг для разных возрастов и семейных запросов.",ROUTES.collections);return <section className="page"><header className="page-header"><h1>Подборки НЭН</h1><p>Не просто списки книг, а рекомендации с объяснением для разных семейных запросов.</p></header><div className="collections-list">{collections.map((collection,index)=><AppLink key={collection.slug} href={collectionPath(collection.slug)} navigate={navigate} className={`collection-row collection-tile tile-tone-${index % 4}`}><small>{collection.ageLabel} · обновлено {new Date(collection.updatedAt).toLocaleDateString("ru")}</small><h2>{collection.title}</h2><p>{collection.description}</p><span>{plural(collection.bookIds.length, BOOKS)}</span><img className="collection-tile__logo" src={href("/brand/nen-logo.png")} alt="" aria-hidden="true"/></AppLink>)}</div></section>}

export function CollectionDetailPage({slug,books,favorites,toggleFavorite,navigate}:{slug:string;books:Book[];favorites:string[];toggleFavorite:(id:string)=>void;navigate:(path:string)=>void}){
  const collection = collections.find((item) => item.slug === slug);
  const fromCatalog = collection && books.length
    ? collection.bookIds.map((id) => books.find((book) => book.id === id)).filter((book): book is Book => Boolean(book))
    : [];
  const hydratedCol = booksRepository.peekCollection(slug);
  const [loadedItems, setLoadedItems] = useState<Book[] | null>(
    fromCatalog.length ? fromCatalog : (hydratedCol?.items ?? null),
  );

  useEffect(() => {
    if (!collection) return;
    if (books.length) {
      setLoadedItems(collection.bookIds.map((id) => books.find((book) => book.id === id)).filter((book): book is Book => Boolean(book)));
      return;
    }
    const peeked = booksRepository.peekCollection(slug);
    if (peeked) {
      setLoadedItems(peeked.items);
      return;
    }
    let active = true;
    setLoadedItems(null);
    booksRepository.getCollectionBySlug(slug)
      .then((data) => { if (active) setLoadedItems(data?.items ?? []); })
      .catch(() => { if (active) setLoadedItems([]); });
    return () => { active = false; };
  }, [slug, books, collection]);

  useSeo(collection ? `${collection.title} — подборка НЭН` : "Подборка не найдена", collection?.description ?? "Подборка не найдена", collection ? collectionPath(collection.slug) : ROUTES.collections, !collection);
  if (!collection) return <section className="page"><EmptyState title="Подборка не найдена"><AppLink href={ROUTES.collections} navigate={navigate}>Все подборки НЭН</AppLink></EmptyState></section>;

  const selected = loadedItems ?? fromCatalog;
  const count = loadedItems ? selected.length : collection.bookIds.length;
  return <section className="page collection-detail">
    <nav className="breadcrumbs"><AppLink href={ROUTES.collections} navigate={navigate}>Подборки НЭН</AppLink><span>/</span><span>{collection.title}</span></nav>
    <header>
      <p className="eyebrow">{collection.ageLabel} · {plural(count, RECOMMENDATIONS)}</p>
      <h1>{collection.title}</h1>
      <p className="lead">{collection.description}</p>
      <div className="collection-intro">{collection.introduction}</div>
      {collection.sourceUrl && <p><a href={collection.sourceUrl} target="_blank" rel="noreferrer">Исходная подборка на сайте НЭН</a></p>}
    </header>
    {loadedItems === null ? <SkeletonGrid /> : (
      <div className="book-grid">{selected.map((book) => <BookCard key={book.id} book={book} favorite={favorites.includes(book.id)} toggleFavorite={() => toggleFavorite(book.id)} navigate={navigate} />)}</div>
    )}
    <p className="updated">Обновлено {new Date(collection.updatedAt).toLocaleDateString("ru")}</p>
  </section>;
}
