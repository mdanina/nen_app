import { AppLink } from "./Link";

export function PaginationNav({
  page,
  totalPages,
  pageToRoute,
  navigate,
}: {
  page: number;
  totalPages: number;
  pageToRoute: (p: number) => string;
  navigate: (path: string) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: Array<number | "dots"> = [];
  const add = (p: number) => {
    if (p >= 1 && p <= totalPages && !pages.includes(p)) pages.push(p);
  };

  add(1);
  if (page > 4) pages.push("dots");
  for (let p = Math.max(2, page - 2); p <= Math.min(totalPages - 1, page + 2); p += 1) add(p);
  if (page < totalPages - 3) pages.push("dots");
  add(totalPages);

  return (
    <nav className="knigi-pagination" aria-label="Страницы списка">
      {page > 1 && (
        <AppLink href={pageToRoute(page - 1)} navigate={navigate} className="knigi-pagination__link knigi-pagination__nav">
          ← Назад
        </AppLink>
      )}
      <div className="knigi-pagination__pages">
        {pages.map((item, idx) => (
          item === "dots"
            ? <span key={`dots-${idx}`} className="knigi-pagination__dots" aria-hidden="true">…</span>
            : item === page
              ? <span key={item} className="knigi-pagination__current" aria-current="page">{item}</span>
              : <AppLink key={item} href={pageToRoute(item)} navigate={navigate} className="knigi-pagination__link">{item}</AppLink>
        ))}
      </div>
      {page < totalPages && (
        <AppLink href={pageToRoute(page + 1)} navigate={navigate} className="knigi-pagination__link knigi-pagination__nav">
          Вперёд →
        </AppLink>
      )}
    </nav>
  );
}
