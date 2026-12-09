import { useState } from "react";
import { Icon } from "@nen/ui";
import type { Book, BookFilters as Filters, Difficulty, LengthCategory, ReadingMode } from "../domain/books/types";

const reading: Array<[ReadingMode, string]> = [["independent","Самостоятельно"],["together","Читаем вместе"],["both","Подойдёт и для самостоятельного, и для совместного чтения"]];
const lengths: Array<[LengthCategory, string]> = [["very-short","Короткая история"],["short","На один вечер"],["medium","На несколько вечеров"],["long","Длинное чтение"]];
const difficulties: Array<[Difficulty, string]> = [["easy","Простой язык"],["medium","Средний"],["advanced","Сложный"]];
const byPopularity = (values: string[]) => {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ru"))
    .map(([value]) => value);
};

export function BookFilters({ books, filters, update, clear, close }: { books: Book[]; filters: Filters; update: (next: Filters) => void; clear: () => void; close?: () => void }) {
  const toggle = <T extends string>(key: "themes"|"genres"|"publishers"|"moods"|"lengths", value: T) => { const current = filters[key] as string[]; update({ ...filters, [key]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value] }); };
  const themes = byPopularity(books.flatMap((book) => book.themes));
  const genres = byPopularity(books.flatMap((book) => book.genres));
  const publisherCounts = new Map<string,number>();
  books.forEach((book) => { if (book.publisher) publisherCounts.set(book.publisher,(publisherCounts.get(book.publisher)??0)+1); });
  const publishers = [...publisherCounts.entries()].filter(([,count]) => count>=3).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0],"ru")).map(([publisher]) => publisher);
  const moodCounts = new Map<string, number>();
  books.forEach((book) => book.moods.forEach((mood) => moodCounts.set(mood, (moodCounts.get(mood) ?? 0) + 1)));
  const moods = [...moodCounts.entries()].filter(([, count]) => count >= 3).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0],"ru")).map(([mood]) => mood);
  const booksWithMood = books.filter((book) => book.moods.length).length;
  return <div className="filter-panel"><div className="filter-panel__head"><div><small>Фильтры применяются сразу</small><h2>Фильтры</h2></div>{close && <button className="icon-button" onClick={close} aria-label="Закрыть фильтры"><Icon name="close" /></button>}</div>
    <fieldset><legend>Возраст ребёнка</legend><div className="chip-scroll"><button className={filters.age === null ? "selected" : ""} aria-pressed={filters.age === null} onClick={() => update({ ...filters, age: null })}>Любой</button>{Array.from({ length: 13 },(_,i) => i+2).map((age) => <button key={age} className={filters.age === age ? "selected" : ""} aria-pressed={filters.age === age} onClick={() => update({ ...filters, age })}>{age}</button>)}</div></fieldset>
    <fieldset><legend>Формат чтения</legend><div className="segment">{reading.map(([value,label]) => <button key={value} className={filters.reading === value ? "selected" : ""} aria-pressed={filters.reading === value} onClick={() => update({ ...filters, reading: filters.reading === value ? null : value })}>{label}</button>)}</div></fieldset>
    <ChipGroup title="Объём чтения" options={lengths} selected={filters.lengths} toggle={(value) => toggle("lengths",value)} />
    <ChipGroup title="Тема" options={themes.map((v) => [v,v])} selected={filters.themes} toggle={(value) => toggle("themes",value)} limit={12} />
    <ChipGroup title="Жанр" options={genres.map((v) => [v,v])} selected={filters.genres} toggle={(value) => toggle("genres",value)} limit={10} />
    <details className="more-filters"><summary>Другие фильтры</summary><ChipGroup title="Издательство" options={publishers.map((v) => [v,v])} selected={filters.publishers} toggle={(value) => toggle("publishers",value)} /><ChipGroup title="Настроение" options={moods.map((v) => [v,v])} selected={filters.moods} toggle={(value) => toggle("moods",value)} help={`Настроение проставлено у ${booksWithMood} книг из ${books.length} — фильтр покажет только их.`} /><fieldset><legend>Сложность языка</legend><div className="chips">{difficulties.map(([value,label]) => <button key={value} className={filters.difficulty === value ? "selected" : ""} aria-pressed={filters.difficulty === value} onClick={() => update({ ...filters, difficulty: filters.difficulty === value ? null : value })}>{label}</button>)}</div><small className="field-help">У некоторых книг сложность языка пока не указана.</small></fieldset></details>
    <div className="filter-actions"><button className="secondary-button" onClick={clear}>Сбросить всё</button>{close && <button className="primary-button" onClick={close}>Готово</button>}</div>
  </div>;
}

function ChipGroup<T extends string>({ title, options, selected, toggle, limit, help }: { title: string; options: Array<readonly [T,string]>; selected: T[]; toggle: (value:T) => void; limit?: number; help?: string }) {
  const [expanded, setExpanded] = useState(false);
  const visible = limit && !expanded
    ? options.filter(([value], index) => index < limit || selected.includes(value))
    : options;
  const hiddenCount = options.length - visible.length;
  return <fieldset>
    <legend>{title}</legend>
    <div className="chips">{visible.map(([value,label]) => <button key={value} className={selected.includes(value) ? "selected" : ""} aria-pressed={selected.includes(value)} onClick={() => toggle(value)}>{label}</button>)}</div>
    {limit && options.length > limit && (
      <button type="button" className="text-button filter-expand" onClick={() => setExpanded((value) => !value)}>
        {expanded ? "Свернуть" : `Показать все (+${hiddenCount})`}
      </button>
    )}
    {help && <small className="field-help">{help}</small>}
  </fieldset>;
}
