import { describe, expect, it } from "vitest";
import {
  BASE_PATH,
  bookPath,
  catalogPagePath,
  href,
  hubPath,
  kartaLetterPath,
  parseCatalogPageRoute,
  parseHubRoute,
  parseKartaRoute,
  ROUTES,
  toRoute,
} from "./routes";

describe("маршруты внутри подкаталога сайта", () => {
  it("собирает внешний адрес с префиксом сайта", () => {
    expect(href(ROUTES.home)).toBe(`${BASE_PATH}/`);
    expect(href(ROUTES.catalog)).toBe(`${BASE_PATH}/katalog/`);
    expect(href(bookPath("kolobok"))).toBe(`${BASE_PATH}/kniga/kolobok/`);
  });

  it("к файлам сборки слэш не приписывается", () => {
    expect(href("/data/catalog-index.json")).toBe(`${BASE_PATH}/data/catalog-index.json`);
    expect(href("/covers/ab12.webp")).toBe(`${BASE_PATH}/covers/ab12.webp`);
  });

  it("снимает префикс сайта с адреса браузера", () => {
    expect(toRoute(`${BASE_PATH}/`)).toBe("/");
    expect(toRoute(`${BASE_PATH}/katalog`)).toBe(ROUTES.catalog);
    expect(toRoute(`${BASE_PATH}/kniga/kolobok`)).toBe("/kniga/kolobok");
  });

  it("не путает завершающий слэш с отдельной страницей", () => {
    expect(toRoute(`${BASE_PATH}/katalog/`)).toBe(ROUTES.catalog);
    expect(toRoute(`${BASE_PATH}/podborki/`)).toBe(ROUTES.collections);
  });

  it("переводит устаревшие английские пути на действующие", () => {
    expect(toRoute("/books")).toBe(ROUTES.catalog);
    expect(toRoute("/catalog")).toBe(ROUTES.catalog);
    expect(toRoute("/books/kolobok")).toBe("/kniga/kolobok");
    expect(toRoute("/catalog/kolobok")).toBe("/kniga/kolobok");
    expect(toRoute("/collections/vybor-redakcii")).toBe("/podborki/vybor-redakcii");
    expect(toRoute("/recommend")).toBe(ROUTES.recommend);
    expect(toRoute("/favorites")).toBe(ROUTES.favorites);
  });

  it("незнакомый адрес остаётся собой — его разберёт страница 404", () => {
    expect(toRoute(`${BASE_PATH}/chego-to-net`)).toBe("/chego-to-net");
  });

  it("разбирает маршруты SEO-хабов, пагинации каталога и алфавитной карты", () => {
    expect(hubPath("vozrast", "7-let")).toBe("/vozrast/7-let");
    expect(hubPath("zhanr", "detektiv", 2)).toBe("/zhanr/detektiv/stranica/2");
    expect(parseHubRoute("/vozrast/7-let")).toEqual({ hubType: "vozrast", slug: "7-let", page: 1 });
    expect(parseHubRoute("/avtor/roald-dal/stranica/3")).toEqual({ hubType: "avtor", slug: "roald-dal", page: 3 });
    expect(parseHubRoute("/kniga/kolobok")).toBeNull();
    expect(catalogPagePath(1)).toBe("/katalog");
    expect(catalogPagePath(2)).toBe("/katalog/stranica/2");
    expect(parseCatalogPageRoute("/katalog")).toBe(1);
    expect(parseCatalogPageRoute("/katalog/stranica/4")).toBe(4);
    expect(kartaLetterPath("a")).toBe("/karta/a");
    expect(parseKartaRoute("/karta")).toEqual({ isKarta: true, letter: null });
    expect(parseKartaRoute("/karta/b")).toEqual({ isKarta: true, letter: "b" });
  });
});
