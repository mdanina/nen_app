import { useEffect, useState } from "react";
import { EmptyState, SkeletonGrid } from "@nen/ui";
import { bookPath, kartaLetterPath, ROUTES } from "../app/routes";
import { AppLink } from "../components/Link";
import { NenServicesCrossLinks } from "../components/NenServicesCrossLinks";
import { booksRepository } from "../data/booksRepository";
import { BOOKS, plural } from "../domain/books/plural";
import type { KartaIndexData, KartaLetterData } from "../domain/books/types";
import { useSeo } from "../hooks/useSeo";

export function KartaPage({
  letter,
  navigate,
}: {
  letter: string | null;
  navigate: (path: string) => void;
}) {
  const [indexData, setIndexData] = useState<KartaIndexData | null>(() => booksRepository.peekKartaIndex());
  const [letterData, setLetterData] = useState<KartaLetterData | null>(() => (letter ? booksRepository.peekKartaLetter(letter) : null));
  const [loading, setLoading] = useState<boolean>(() => (letter ? !booksRepository.peekKartaLetter(letter) : !booksRepository.peekKartaIndex()));

  useEffect(() => {
    let active = true;
    if (letter) {
      const hydrated = booksRepository.peekKartaLetter(letter);
      if (hydrated) {
        setLetterData(hydrated);
        setLoading(false);
        return;
      }
      setLoading(true);
      booksRepository.getKartaLetter(letter)
        .then((res) => { if (active) { setLetterData(res); setLoading(false); } })
        .catch(() => { if (active) { setLetterData(null); setLoading(false); } });
    } else {
      const hydrated = booksRepository.peekKartaIndex();
      if (hydrated) {
        setIndexData(hydrated);
        setLoading(false);
        return;
      }
      setLoading(true);
      booksRepository.getKartaIndex()
        .then((res) => { if (active) { setIndexData(res); setLoading(false); } })
        .catch(() => { if (active) { setIndexData(null); setLoading(false); } });
    }
    return () => { active = false; };
  }, [letter]);

  const title = letter && letterData
    ? `Книги на букву «${letterData.label}» — каталог детских книг НЭН`
    : "Алфавитная карта каталога детских книг — НЭН";
  const description = letter && letterData
    ? `Список детских книг на букву «${letterData.label}» (${letterData.count} шт.) в каталоге рекомендаций НЭН.`
    : "Все книги каталога НЭН по алфавиту: быстрый переход к любой карточке.";

  useSeo(title, description, letter ? kartaLetterPath(letter) : ROUTES.karta, Boolean(letter && !loading && !letterData));

  if (loading) {
    return <section className="page"><SkeletonGrid /></section>;
  }

  const letters = letterData?.letters ?? indexData?.letters ?? [];

  if (letter && !letterData) {
    return (
      <section className="page">
        <EmptyState title="Буква не найдена" action={<AppLink href={ROUTES.karta} navigate={navigate} className="primary-link">Ко всей карте каталога</AppLink>}>
          <p>Выберите букву из алфавитного указателя каталога НЭН.</p>
        </EmptyState>
      </section>
    );
  }

  return (
    <>
      <section className="page karta-page">
        <nav className="breadcrumbs" aria-label="Хлебные крошки">
          <AppLink href={ROUTES.home} navigate={navigate}>Книги</AppLink>
          <span>/</span>
          {letter ? (
            <>
              <AppLink href={ROUTES.karta} navigate={navigate}>Карта каталога</AppLink>
              <span>/</span>
              <span>{letterData?.label}</span>
            </>
          ) : (
            <span>Карта каталога</span>
          )}
        </nav>

        <header className="page-header">
          <p className="eyebrow">Алфавитный указатель</p>
          <h1>{letter && letterData ? `Книги на букву «${letterData.label}»` : "Алфавитная карта каталога книг"}</h1>
          <p className="lead">
            {letter && letterData
              ? `${plural(letterData.count, BOOKS)} на букву «${letterData.label}».`
              : `Все ${plural(indexData?.totalBooks ?? 0, BOOKS)} каталога НЭН, упорядоченные по алфавиту.`}
          </p>
        </header>

        <nav className="karta-letters" aria-label="Буквы алфавита">
          {letters.map((item) => (
            <AppLink
              key={item.slug}
              href={kartaLetterPath(item.slug)}
              navigate={navigate}
              className={`karta-letter${letter === item.slug ? " is-active" : ""}`}
            >
              <strong>{item.label}</strong>
              <small>{item.count}</small>
            </AppLink>
          ))}
        </nav>

        {letterData && (
          <ul className="karta-list">
            {letterData.books.map((book) => (
              <li key={book.slug}>
                <AppLink href={bookPath(book.slug)} navigate={navigate}>
                  <span className="karta-list__title">{book.title}</span>
                  <span className="karta-list__meta">{book.author} · {book.ageLabel}</span>
                </AppLink>
              </li>
            ))}
          </ul>
        )}
      </section>

      <NenServicesCrossLinks />
    </>
  );
}
