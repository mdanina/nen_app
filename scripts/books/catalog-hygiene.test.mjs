import assert from "node:assert/strict";
import test from "node:test";
import { cleanBookTitleAndSeries, deduplicateWorks, isThinBook, normalizeAuthorName } from "./catalog-hygiene.mjs";

test("нормализует перевёрнутые имена авторов и опечатки", () => {
  assert.equal(normalizeAuthorName("Скоттон Роб"), "Роб Скоттон");
  assert.equal(normalizeAuthorName("Ульева Елена"), "Елена Ульева");
  assert.equal(normalizeAuthorName("юлия Кузнецова"), "Юлия Кузнецова");
  assert.equal(normalizeAuthorName("Виталий Бянки"), "Виталий Бианки");
  assert.equal(normalizeAuthorName("Перро Шарль; Ульева Елена"), "Шарль Перро; Елена Ульева");
});

test("очищает служебные префиксы и пометки переплёта/издания в названии и серии", () => {
  assert.deepEqual(
    cleanBookTitleAndSeries({
      title: "Книжки-картинки (мягкая обложка). Шмяк учится плавать",
      seriesName: "Книжки-картинки (мягкая обложка)",
    }),
    { title: "Шмяк учится плавать", seriesName: "Книжки-картинки" },
  );
  assert.deepEqual(
    cleanBookTitleAndSeries({
      title: "Дикий робот (Paperback)",
      seriesName: "Вне серий",
    }),
    { title: "Дикий робот", seriesName: undefined },
  );
  assert.deepEqual(
    cleanBookTitleAndSeries({
      title: "Норман (2-е изд.)",
      seriesName: "Лучшая новая книжка",
    }),
    { title: "Норман", seriesName: "Лучшая новая книжка" },
  );
});

test("схлопывает дубли изданий, но сохраняет разные книги с одинаковым названием", () => {
  const input = [
    { id: "nen-bv2-127", title: "Дикий робот", author: "Питер Браун", shortDescription: "Короткое описание." },
    { id: "curated-mif-dikiy", title: "Дикий робот", author: "Питер Браун", shortDescription: "Очень подробное издательское описание книги о роботе Роз на острове.", pages: 288 },
    { id: "nen-bv2-012", title: "Голос", author: "Дарья Доцук", shortDescription: "Повесть про страх и поддержку." },
    { id: "curated-poly-golos", title: "Голос", author: "Памела Загаренски", shortDescription: "Сказка про шепчущие картинки." },
  ];
  const { books, collapsedMap } = deduplicateWorks(input, { collectionBookIds: new Set(["nen-bv2-127"]) });
  assert.equal(books.length, 3);
  assert.equal(collapsedMap.get("curated-mif-dikiy"), "nen-bv2-127");
  const survivor = books.find((b) => b.id === "nen-bv2-127");
  assert.equal(survivor.pages, 288);
  assert.ok(survivor.shortDescription.includes("издательское"));
});

test("помечает noIndex только заглушки без описания вне подборок", () => {
  assert.equal(isThinBook({ id: "x", shortDescription: "Три истории о животных." }), true);
  assert.equal(isThinBook({ id: "x", shortDescription: "Три истории о животных." }, new Set(["x"])), false);
  assert.equal(isThinBook({ id: "y", shortDescription: "Ритмичная история-прощание со всем, что окружает ребёнка в комнате перед сном." }), false);
});
