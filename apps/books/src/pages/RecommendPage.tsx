import { useEffect, useMemo, useRef, useState } from "react";
import { BookCard } from "../components/BookCard";
import type { Book, BookFilters, ReadingMode } from "../domain/books/types";
import { emptyFilters, searchBooks } from "../domain/books/filters";
import { reachKnigiGoal } from "../domain/books/metrika";
import { useSeo } from "../hooks/useSeo";
import { ROUTES } from "../app/routes";
import { plural, pluralForm, RECOMMENDATIONS } from "../domain/books/plural";

const YEARS: readonly [string, string, string] = ["год", "года", "лет"];
const situations = ["хочет отдохнуть", "тревожится", "грустит", "скучает", "хочет посмеяться", "узнать что-то новое"];
const situationQuery: Record<string, { moods?: string[]; search?: string }> = {
  "хочет отдохнуть": { moods: ["уютное"] },
  "тревожится": { search: "тревожится" },
  "грустит": { moods: ["трогательное"] },
  "скучает": { moods: ["захватывающее"] },
  "хочет посмеяться": { moods: ["смешное"] },
  "узнать что-то новое": { search: "узнать новое" },
};
const readingSummary: Record<ReadingMode, string> = {
  independent: "книги для самостоятельного чтения",
  together: "книги для чтения вместе",
  both: "книги для самостоятельного и совместного чтения",
};

export function RecommendPage({ books, favorites, toggleFavorite, navigate }: { books: Book[]; favorites: string[]; toggleFavorite: (id: string) => void; navigate: (path: string) => void }) {
  useSeo("Подбор книги — НЭН", "Ответьте на несколько вопросов и получите рекомендации с объяснением.", ROUTES.recommend);
  const [age, setAge] = useState(6);
  const [reading, setReading] = useState<ReadingMode>("together");
  const [situation, setSituation] = useState("");
  const [theme, setTheme] = useState("");
  const [step, setStep] = useState(1);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!startedRef.current) {
      startedRef.current = true;
      reachKnigiGoal("knigi_podbor_start");
    }
  }, []);

  useEffect(() => {
    if (step === 4) {
      reachKnigiGoal("knigi_podbor_result", { age, reading, theme: theme || undefined, situation: situation || undefined });
    }
  }, [step, age, reading, theme, situation]);

  const themes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const book of books) {
      for (const t of book.themes) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ru"))
      .slice(0, 12)
      .map(([name]) => name);
  }, [books]);

  const sit = situation ? situationQuery[situation] : undefined;
  const filters: BookFilters = {
    ...emptyFilters,
    age,
    reading,
    themes: theme ? [theme] : [],
    moods: sit?.moods ?? [],
    search: sit?.search ?? "",
  };
  const result = searchBooks(books, filters);
  const ranked = (result.exact.length ? result.exact : result.nearby).slice(0, 6);
  const restart = () => { setAge(6); setReading("together"); setSituation(""); setTheme(""); setStep(1); };

  return <section className="recommend-page">
    <header>
      <h1>Найдём подходящую книгу</h1>
      <p>Ответьте на три вопроса — мы предложим книги из каталога НЭН и объясним выбор.</p>
      <div className="progress" aria-label={step < 4 ? `Шаг ${step} из 3` : "Подбор завершён"}>
        <span style={{ width: `${step * 25}%` }} />
      </div>
    </header>
    {step < 4 ? (
      <div className="wizard-card">
        {step === 1 && <>
          <small>Шаг 1 из 3</small>
          <h2>Сколько лет ребёнку?</h2>
          <div className="age-picker">
            <button onClick={() => setAge(Math.max(2, age - 1))} aria-label="Уменьшить возраст">−</button>
            <output>{age}<span>{pluralForm(age, YEARS)}</span></output>
            <button onClick={() => setAge(Math.min(14, age + 1))} aria-label="Увеличить возраст">+</button>
          </div>
        </>}
        {step === 2 && <>
          <small>Шаг 2 из 3</small>
          <h2>Какой формат чтения подойдёт?</h2>
          <div className="option-cards">
            {([["together", "Читаем вместе"], ["independent", "Самостоятельно"], ["both", "Подойдёт и для самостоятельного, и для совместного чтения"]] as const).map(([value, label]) => (
              <button key={value} className={reading === value ? "selected" : ""} onClick={() => setReading(value)}>{label}</button>
            ))}
          </div>
        </>}
        {step === 3 && <>
          <small>Шаг 3 из 3</small>
          <h2>Что сейчас особенно важно?</h2>
          <div className="chips large">
            {situations.map((value) => (
              <button key={value} className={situation === value ? "selected" : ""} aria-pressed={situation === value} onClick={() => setSituation(situation === value ? "" : value)}>{value}</button>
            ))}
          </div>
          <h3>Интерес ребёнка</h3>
          <div className="chips">
            {themes.map((value) => (
              <button key={value} className={theme === value ? "selected" : ""} aria-pressed={theme === value} onClick={() => setTheme(theme === value ? "" : value)}>{value}</button>
            ))}
          </div>
        </>}
        <div className="wizard-actions">
          {step > 1 && <button className="secondary-button" onClick={() => setStep(step - 1)}>Назад</button>}
          <button className="primary-button" onClick={() => setStep(step + 1)}>{step === 3 ? "Получить рекомендации" : "Дальше"}</button>
        </div>
      </div>
    ) : (
      <div className="recommend-results">
        <div className="recommend-summary">
          <p className="eyebrow">Нашли {plural(ranked.length, RECOMMENDATIONS)}</p>
          <h2>{result.exact.length ? "Подходящие книги" : "Ближайшие варианты"}</h2>
          <p>Для ребёнка {age} лет мы выбрали {readingSummary[reading]}{theme ? ` по теме «${theme}»` : ""}. {situation ? `Особенно важно: «${situation}». ` : ""}{result.explanation}</p>
          <div>
            <button className="secondary-button" onClick={() => setStep(1)}>Уточнить ответы</button>
            <button className="text-button" onClick={restart}>Начать заново</button>
          </div>
        </div>
        <div className="book-grid">
          {ranked.map((item) => (
            <BookCard key={item.book.id} book={item.book} ranked={!result.exact.length ? item : undefined} favorite={favorites.includes(item.book.id)} toggleFavorite={() => toggleFavorite(item.book.id)} navigate={navigate} />
          ))}
        </div>
      </div>
    )}
  </section>;
}
