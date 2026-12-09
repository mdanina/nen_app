interface ServiceLink {
  href: string;
  label: string;
  minAge?: number;
  maxAge?: number;
}

const ALL_SERVICES: ServiceLink[] = [
  { href: "/imena/", label: "Выбор имени (ждём малыша)", minAge: 0, maxAge: 2 },
  { href: "/posobiya/", label: "Пособия и выплаты", minAge: 0, maxAge: 17 },
  { href: "/razvitie/", label: "Развитие 0–14 лет", minAge: 0, maxAge: 14 },
  { href: "/kino/", label: "Кино и мультфильмы с детьми", minAge: 2, maxAge: 17 },
  { href: "/tetradka/", label: "Тетрадка для школы", minAge: 6, maxAge: 17 },
];

export function NenServicesCrossLinks({ ageMin, ageMax }: { ageMin?: number; ageMax?: number }) {
  const items = ageMin !== undefined && ageMax !== undefined
    ? ALL_SERVICES.filter((s) => (s.minAge ?? 0) <= ageMax && (s.maxAge ?? 18) >= ageMin)
    : ALL_SERVICES;
  const visible = items.length >= 2 ? items : ALL_SERVICES;

  return (
    <aside className="nen-crosslinks" aria-label="Другие сервисы НЭН">
      <div className="nen-crosslinks__inner">
        <span>Другие сервисы НЭН:</span>
        <div className="nen-crosslinks__list">
          {visible.map((item) => (
            <a key={item.href} href={item.href}>{item.label}</a>
          ))}
        </div>
      </div>
    </aside>
  );
}
