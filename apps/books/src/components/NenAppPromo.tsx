import { reachKnigiGoal } from "../domain/books/metrika";

const APP_TRACKERS = {
  rustore: "https://redirect.appmetrica.yandex.com/serve/462504585001487291",
  googleplay: "https://redirect.appmetrica.yandex.com/serve/318389393838639516",
} as const;

export function NenAppPromo({
  slot = "book",
  title = "Дневник малыша, здоровье и планы семьи в одном приложении",
  text = "Бесплатный ассистент родителя от редакции НЭН: записи с беременности до школы, сон, кормления, прививки и статьи под возраст. Работает офлайн.",
}: {
  slot?: string;
  title?: string;
  text?: string;
}) {
  const campaign = "knigi";
  const q = `utm_source=nen_site&utm_medium=microservice&utm_campaign=${encodeURIComponent(campaign)}&utm_content=${encodeURIComponent(slot)}`;
  const slotTag = `micro_${campaign}_${slot}`;
  const landingHref = `https://n-e-n.ru/parentsapp/?${q}`;
  const rsHref = `${APP_TRACKERS.rustore}?${q}&slot=${encodeURIComponent(slotTag)}`;
  const gpHref = `${APP_TRACKERS.googleplay}?${q}&slot=${encodeURIComponent(slotTag)}`;

  return (
    <section className="nen-app-promo no-print" aria-label="Мобильное приложение НЭН" data-campaign={campaign} data-slot={slot}>
      <div className="nen-app-promo__in">
        <div className="nen-app-promo__copy">
          <span className="nen-app-promo__kicker">Приложение НЭН · бесплатно для Android</span>
          <h2 className="nen-app-promo__title">{title}</h2>
          <p className="nen-app-promo__text">{text}</p>
          <div className="nen-app-promo__actions">
            <a
              className="nen-app-promo__cta"
              href={landingHref}
              onClick={() => reachKnigiGoal("parentsapp_download_cta", { campaign, slot: slotTag })}
            >
              О приложении →
            </a>
            <div className="nen-app-promo__stores" role="group" aria-label="Скачать приложение НЭН для Android">
              <a
                className="nen-app-promo__badge"
                href={rsHref}
                target="_blank"
                rel="noopener"
                onClick={() => reachKnigiGoal("parentsapp_rustore_click", { campaign, slot: slotTag })}
              >
                <img src="https://n-e-n.ru/parentsapp/assets/store-rustore-dark.svg" width={111} height={40} alt="Скачать бесплатно в RuStore" loading="lazy" decoding="async" />
              </a>
              <a
                className="nen-app-promo__badge"
                href={gpHref}
                target="_blank"
                rel="noopener"
                onClick={() => reachKnigiGoal("parentsapp_googleplay_click", { campaign, slot: slotTag })}
              >
                <img src="https://n-e-n.ru/parentsapp/assets/store-google-play-ru.png" width={135} height={40} alt="Скачать бесплатно в Google Play" loading="lazy" decoding="async" />
              </a>
            </div>
          </div>
        </div>
        <div className="nen-app-promo__art" aria-hidden="true">
          <img src="https://n-e-n.ru/parentsapp/assets/hero/hero-collage-1.webp" width={156} height={156} alt="" loading="lazy" decoding="async" />
        </div>
      </div>
    </section>
  );
}
