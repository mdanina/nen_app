// Генерация SEO-хабов (возраст, жанр, тема, автор, серия), SSR-страниц пагинации
// каталога (/knigi/katalog/stranica/N/) и алфавитной карты каталога (/knigi/karta/),
// а также обогащение карточек книг ссылками на хабы, подборки и мини-FAQ.

import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { slugify } from "./public-slug.mjs";
import { NON_HUB_SERIES_NAMES } from "./catalog-hygiene.mjs";

export const PAGE_SIZE = 48;

const AGE_HUB_DEFINITIONS = [
  {
    slug: "0-2-goda",
    label: "0–2 года",
    shortLabel: "0–2 года",
    h1: "Книги для малышей 0–2 лет",
    title: "Книги для малышей 0–2 лет — что читать самым маленьким | НЭН",
    description: "Первые книжки-картонки, потешки и ритмичные истории для детей от рождения до двух лет. Выборка каталога НЭН для совместного чтения.",
    lead: "В первые два года книга — это игра, голос близкого взрослого и крупные понятные картинки. В этом разделе собраны короткие ритмичные истории, стихи и книжки-картинки, которые выдерживают многократное перечитывание.",
    collectionSlug: "knigi-dlya-detey-2-3-let",
    match: (b) => b.ageMin <= 2 && b.ageMax >= 0 && b.ageMin <= 1 || (b.ageMin === 2 && b.ageMax <= 4),
    faq: [
      { q: "Какие книги подходят ребёнку до 2 лет?", a: "Лучше всего работают короткие книжки с крупными иллюстрациями, простыми повторами, звукоподражаниями и понятными бытовыми сюжетами: прогулка, еда, купание и сон." },
      { q: "Сколько минут в день читать малышу?", a: "Достаточно 5–10 минут в спокойное время или перед сном. Важнее регулярность и живой диалог по картинкам, чем длина текста." },
    ],
  },
  {
    slug: "2-goda",
    label: "2 года",
    shortLabel: "2 года",
    h1: "Книги для детей 2 лет",
    title: "Книги для детей 2 лет — лучшие истории для чтения вслух | НЭН",
    description: "Детские книги для двухлеток: книжки-картинки, короткие сказки о животных и понятных повседневных ситуациях с рекомендациями НЭН.",
    lead: "В два года дети особенно любят узнавать на страницах знакомые предметы, животных и ритуалы дня. Собрали книги с простым сюжетом и крупными иллюстрациями, которые удобно читать вслух и обсуждать.",
    collectionSlug: "knigi-dlya-detey-2-3-let",
    match: (b) => b.ageMin <= 2 && b.ageMax >= 2,
    faq: [
      { q: "Что читать ребёнку в 2 года перед сном?", a: "Подойдут тихие ритмичные сказки без резких конфликтов — про то, как зверята укладываются спать, прощаются с игрушками и готовятся к ночи." },
      { q: "Нормально ли, если двухлетка просит одну и ту же книгу каждый день?", a: "Да, повторы дают малышу чувство предсказуемости и помогают запоминать новые слова и сюжетные связи." },
    ],
  },
  {
    slug: "3-goda",
    label: "3 года",
    shortLabel: "3 года",
    h1: "Книги для детей 3 лет",
    title: "Книги для детей 3 лет — сказки и книжки-картинки | НЭН",
    description: "Что почитать ребёнку в 3 года: добрые сказки, истории про детский сад, животных, эмоции и первые смешные приключения.",
    lead: "В три года ребёнок уже следит за последовательностью событий, сопереживает героям и задаёт первые «почему». Здесь собраны книги с понятными эмоциями, юмором и выразительными картинками.",
    collectionSlug: "knigi-dlya-detey-2-3-let",
    match: (b) => b.ageMin <= 3 && b.ageMax >= 3,
    faq: [
      { q: "Какие темы особенно интересны детям в 3 года?", a: "Чаще всего трёхлеток увлекают истории про животных, транспорт, детский сад, дружбу, семью и преодоление маленьких страхов." },
      { q: "Пора ли переходить на книги без картинок в 3 года?", a: "Нет, в 3 года иллюстрации остаются важной опорой понимания текста — лучше выбирать книги, где на каждом развороте есть сюжетный рисунок." },
    ],
  },
  {
    slug: "4-goda",
    label: "4 года",
    shortLabel: "4 года",
    h1: "Книги для детей 4 лет",
    title: "Книги для детей 4 лет — лучшие сказки и истории | НЭН",
    description: "Книги для четырёхлетнего ребёнка: весёлые приключения, сказки, стихи и истории про дружбу и чувства. Выбор каталога НЭН.",
    lead: "В четыре года дети с удовольствием смеются над нелепыми ситуациями, запоминают длинные стихи и готовы слушать первые истории с продолжением. В подборке — книги, которые удерживают внимание без скучных нравоучений.",
    collectionSlug: "knigi-dlya-detey-4-5-let",
    match: (b) => b.ageMin <= 4 && b.ageMax >= 4,
    faq: [
      { q: "Какие книги помогают ребёнку 4 лет справляться со страхами и эмоциями?", a: "Истории, где герои — зверята или сверстники — тоже злятся, стесняются или боятся темноты и находят безопасный способ справиться." },
      { q: "Можно ли читать в 4 года книги с короткими главами?", a: "Да, если главы короткие (5–10 минут) и в книге много иллюстраций, многие четырёхлетки уже готовы возвращаться к истории на следующий вечер." },
    ],
  },
  {
    slug: "5-let",
    label: "5 лет",
    shortLabel: "5 лет",
    h1: "Книги для детей 5 лет",
    title: "Книги для детей 5 лет — что почитать дошкольнику | НЭН",
    description: "Большой каталог книг для детей 5 лет: сказки, первые детективы, смешные повести и истории про дружбу и природу.",
    lead: "Пятилетним читателям уже интересны полноценные сюжеты с интригой, характером героев и тонким юмором. Здесь собраны книги для чтения вслух и для тех, кто только начинает складывать первые слова.",
    collectionSlug: "knigi-dlya-detey-4-5-let",
    match: (b) => b.ageMin <= 5 && b.ageMax >= 5,
    faq: [
      { q: "Подойдут ли книги для 5 лет для первого самостоятельного чтения?", a: "Для первых шагов выбирайте книги с короткими предложениями и крупным шрифтом, но основное удовольствие от литературы в 5 лет всё ещё приносит чтение вслух со взрослым." },
      { q: "Какие жанры любят дети в 5 лет?", a: "Сказки, смешные бытовые истории, первые загадки-детективы и книжки о животных с характером." },
    ],
  },
  {
    slug: "6-let",
    label: "6 лет",
    shortLabel: "6 лет",
    h1: "Книги для детей 6 лет",
    title: "Книги для детей 6 лет — для чтения вслух и самостоятельно | НЭН",
    description: "Книги для шестилеток и будущих первоклассников: приключения, сказочные повести, детективы и истории о дружбе и школе.",
    lead: "В шесть лет многие дети готовятся к школе и переходят от книжек-картинок к первым повестям с главами. В этом разделе — живые истории, которые легко читать вместе и интересно начинать самостоятельно.",
    collectionSlug: "knigi-dlya-detey-6-7-let",
    match: (b) => b.ageMin <= 6 && b.ageMax >= 6,
    faq: [
      { q: "Что читать в 6 лет перед школой?", a: "Хорошо работают истории про новых друзей, адаптацию к переменам, смешные школьные будни и динамичные приключения, не перегруженные текстом." },
      { q: "Как поддержать интерес к чтению в 6 лет?", a: "Не прекращайте читать ребёнку вслух даже после того, как он научился читать сам: слушание сложных историй развивает словарь и любовь к сюжетам." },
    ],
  },
  {
    slug: "7-let",
    label: "7 лет",
    shortLabel: "7 лет",
    h1: "Книги для детей 7 лет",
    title: "Книги для детей 7 лет — для первоклассников и самостоятельного чтения | НЭН",
    description: "Книги для детей 7 лет: весёлые повести, детективы, фэнтези и школьные истории. Проверенные рекомендации каталога НЭН.",
    lead: "Семь лет — время первых самостоятельных побед в чтении и любви к книжным сериям. Собрали книги с ясными героями, короткими главами и увлекательным сюжетом для первоклассников.",
    collectionSlug: "knigi-dlya-detey-6-7-let",
    match: (b) => b.ageMin <= 7 && b.ageMax >= 7,
    faq: [
      { q: "Какие книги выбрать ребёнку 7 лет, который неохотно читает сам?", a: "Лучше всего втягивают комиксы, короткие детективы и смешные серии про одного героя, где главы небольшие и сразу происходит действие." },
      { q: "Подходят ли эти книги для внеклассного чтения в 1 классе?", a: "Да, в разделе есть как классика школьных списков, так и современные повести, которые развивают навык чтения без давления." },
    ],
  },
  {
    slug: "8-let",
    label: "8 лет",
    shortLabel: "8 лет",
    h1: "Книги для детей 8 лет",
    title: "Книги для детей 8 лет — приключения, детективы и повести | НЭН",
    description: "Что почитать ребёнку в 8 лет: захватывающие приключения, смешные школьные истории, сказочное фэнтези и трогательные повести.",
    lead: "В восемь лет читатели готовы к многослойным историям о дружбе, честности, смелости и самостоятельных решениях. Здесь собраны книги для 2–3 класса — от остроумных повестей до первых больших приключений.",
    collectionSlug: "knigi-dlya-detey-8-10-let",
    match: (b) => b.ageMin <= 8 && b.ageMax >= 8,
    faq: [
      { q: "Сколько страниц оптимально для книги в 8 лет?", a: "Для самостоятельного чтения комфортен объём 80–180 страниц с разбивкой на главы, а для чтения вслух подходят и более объёмные повести." },
      { q: "Какие темы особенно откликаются восьмилеткам?", a: "Тайны и расследования, верность друзей, домашние животные, школьные приключения и волшебные миры." },
    ],
  },
  {
    slug: "9-let",
    label: "9 лет",
    shortLabel: "9 лет",
    h1: "Книги для детей 9 лет",
    title: "Книги для детей 9 лет — интересные повести и фэнтези | НЭН",
    description: "Подборка книг для детей 9 лет: динамичные приключения, детские детективы, фэнтези и честные повести о семье и школе.",
    lead: "Девятилетние читатели ценят настоящий сюжет, юмор на равных и героев, которые ошибаются и сами ищут выход. В разделе — книги, от которых сложно оторваться на каникулах и в учебном году.",
    collectionSlug: "knigi-dlya-detey-8-10-let",
    match: (b) => b.ageMin <= 9 && b.ageMax >= 9,
    faq: [
      { q: "Что подарить читающему ребёнку 9 лет?", a: "Обратите внимание на книжные серии в жанре фэнтези, детективы с загадками или современные семейные повести с живыми диалогами." },
      { q: "Какие книги подойдут для летнего чтения в 9 лет?", a: "Динамичные приключенческие повести, истории о путешествиях и смешные школьные рассказы, которые легко брать в дорогу." },
    ],
  },
  {
    slug: "10-let",
    label: "10 лет",
    shortLabel: "10 лет",
    h1: "Книги для детей 10 лет",
    title: "Книги для детей 10 лет — фэнтези, приключения и проза | НЭН",
    description: "Книги для десятилетних читателей: сильные повести о дружбе и взрослении, фэнтези, фантастика и остросюжетные детективы.",
    lead: "В десять лет детям уже тесно в малышовых сказках — хочется настоящих испытаний, тайн и честного разговора о дружбе, семье и справедливости. Собрали книги переходного возраста без скучного морализаторства.",
    collectionSlug: "knigi-dlya-detey-10-12-let",
    match: (b) => b.ageMin <= 10 && b.ageMax >= 10,
    faq: [
      { q: "Какие жанры чаще всего увлекают в 10 лет?", a: "Фэнтези со сложными мирами, приключенческие романы, детективы и честная реалистическая проза про сверстников." },
      { q: "Нужно ли ограничивать комиксы и графические романы в 10 лет?", a: "Нет: хорошие графические романы развивают визуальную грамотность и часто становятся мостиком к толстым текстовым книгам." },
    ],
  },
  {
    slug: "11-let",
    label: "11 лет",
    shortLabel: "11 лет",
    h1: "Книги для детей 11 лет",
    title: "Книги для детей 11 лет — повести о взрослении, фэнтези и детективы | НЭН",
    description: "Что почитать в 11 лет: захватывающие романы, фэнтези, научная фантастика и честные книги про школу, дружбу и поиск себя.",
    lead: "Одиннадцать лет — порог подросткового возраста: читателям важны правдивые эмоции, острый сюжет и уважительная интонация автора. В разделе собраны сильные книги, которые не разговаривают с читателем свысока.",
    collectionSlug: "knigi-dlya-detey-10-12-let",
    match: (b) => b.ageMin <= 11 && b.ageMax >= 11,
    faq: [
      { q: "Как выбрать книгу для 11-летнего, если он забросил чтение?", a: "Предложите историю с быстрым стартом и близкой темой — детектив, фантастику, книгу о выживании или смешную школьную повесть." },
      { q: "На что обращать внимание в книгах для 11 лет?", a: "В карточках НЭН отмечены чувствительные темы (буллинг, утрата, развод родителей), чтобы родители могли ориентироваться заранее." },
    ],
  },
  {
    slug: "12-let",
    label: "12 лет",
    shortLabel: "12 лет",
    h1: "Книги для подростков 12 лет",
    title: "Книги для 12 лет — романы, фэнтези и повести о взрослении | НЭН",
    description: "Лучшие книги для 12 лет: подростковая проза, фэнтези, фантастика, детективы и истории о дружбе, границах и самоопределении.",
    lead: "В двенадцать лет читатели ищут в книгах отражение собственных вопросов — про дружбу, принятие себя, конфликты и свободу выбора. Здесь собраны романы и повести с сильными героями и живым языком.",
    collectionSlug: "knigi-dlya-detey-10-12-let",
    match: (b) => b.ageMin <= 12 && b.ageMax >= 12,
    faq: [
      { q: "Чем подростковые книги для 12 лет отличаются от детских?", a: "В них глубже психологизм, появляются сложные моральные выборы, вопросы самооценки и первые романтические чувства — без упрощённых ответов." },
      { q: "Есть ли в каталоге книги про буллинг и отношения со сверстниками?", a: "Да, на странице каждой книги указаны ключевые и чувствительные темы, а также переходы в тематические разделы." },
    ],
  },
  {
    slug: "13-let",
    label: "13 лет",
    shortLabel: "13 лет",
    h1: "Книги для подростков 13 лет",
    title: "Книги для подростков 13 лет — захватывающие романы и проза | НЭН",
    description: "Что почитать подростку в 13 лет: честная проза о взрослении, фэнтези, научная фантастика, детективы и классика.",
    lead: "Тринадцатилетние читатели остро чувствуют фальшь и ценят книги, которые честно говорят о сложных переживаниях, дружбе, первой любви и поиске своего пути.",
    collectionSlug: "knigi-dlya-podrostkov",
    match: (b) => b.ageMin <= 13 && b.ageMax >= 13,
    faq: [
      { q: "Какие книги чаще всего заходят подросткам в 13 лет?", a: "Динамичное фэнтези, антиутопии, детективы и реалистические романы young adult, где герои сами принимают серьёзные решения." },
      { q: "Как обсуждать сложные книги с подростком?", a: "Лучше делиться собственными впечатлениями без допроса и оценивания — так книга становится безопасным поводом для разговора." },
    ],
  },
  {
    slug: "14-let",
    label: "14 лет",
    shortLabel: "14 лет",
    h1: "Книги для подростков 14 лет",
    title: "Книги для подростков 14 лет — романы, фантастика и классика | НЭН",
    description: "Книги для 14 лет: современная подростковая и взрослая проза, антиутопии, фэнтези, исторические романы и истории о взрослении.",
    lead: "В четырнадцать лет читательский вкус всё ближе ко взрослой литературе, но особенно важны истории о становлении личности, отношениях, выборе и внутренней свободе.",
    collectionSlug: "knigi-dlya-podrostkov",
    match: (b) => b.ageMin <= 14 && b.ageMax >= 14,
    faq: [
      { q: "Подходят ли эти книги для 14–16 лет?", a: "Да, в разделе собраны произведения с верхней границей 14–17 лет: современная проза, фантастика и классика, актуальная для старшеклассников." },
      { q: "Есть ли предупреждения о сложных темах?", a: "Да, в каждой карточке указаны чувствительные темы и возрастная рекомендация редакции НЭН." },
    ],
  },
  {
    slug: "podrostki",
    label: "Подростки 12–17",
    shortLabel: "12–17 лет",
    h1: "Книги для подростков 12–17 лет",
    title: "Книги для подростков 12–17 лет — каталог рекомендаций НЭН",
    description: "Большой раздел книг для подростков 12–17 лет: современная проза, фэнтези, научная фантастика, детективы и классика.",
    lead: "Все подростковые книги каталога НЭН в одном месте: честные романы о взрослении, напряжённые триллеры и детективы, масштабное фэнтези и классические произведения, которые интересно читать в 12–17 лет.",
    collectionSlug: "knigi-dlya-podrostkov",
    match: (b) => b.ageMax >= 12 && b.ageMin >= 10,
    faq: [
      { q: "Как устроен отбор книг для подростков в каталоге НЭН?", a: "В раздел попадают книги с возрастной рекомендацией от 10–12 лет и старше — без малышовых сказок, с указанием жанра, объёма и чувствительных тем." },
      { q: "Где посмотреть короткую подборку лучших подростковых книг?", a: "Если не хочется листать весь раздел, начните с редакционной подборки «14 книг для подростков, от которых невозможно оторваться»." },
    ],
  },
];

const GENRE_META = {
  "сказка": {
    h1: "Сказки для детей",
    title: "Сказки для детей — каталог лучших сказок по возрасту | НЭН",
    description: "Авторские и народные сказки для малышей, дошкольников и школьников: добрые истории на ночь и волшебные повести.",
    lead: "От коротких малышовых сказок перед сном до больших сказочных повестей для школьников. В разделе собраны классические и современные сказки с указанием возраста и формата чтения.",
  },
  "приключения": {
    h1: "Приключенческие книги для детей и подростков",
    title: "Приключенческие книги для детей и подростков — каталог НЭН",
    description: "Захватывающие книги о путешествиях, экспедициях, тайнах и смелых героях для детей от 5 до 16 лет.",
    lead: "Динамичные сюжеты, далёкие дороги, неожиданные испытания и верные друзья — приключенческие книги, которые легко увлекают даже тех, кто не любит читать.",
  },
  "юмор": {
    h1: "Смешные и юмористические книги для детей",
    title: "Смешные книги для детей — юмористические рассказы и повести | НЭН",
    description: "Остроумные и весёлые книги для детей разного возраста: смешные рассказы, озорные повести и книжки-картинки.",
    lead: "Юмор — самый короткий путь к удовольствию от чтения. В этом разделе собраны смешные истории, над которыми искренне смеются и дети, и взрослые.",
  },
  "реалистическая проза": {
    h1: "Реалистическая проза для детей и подростков",
    title: "Реалистическая проза для детей и подростков — честные повести | НЭН",
    description: "Истории о настоящей жизни: школа, семья, дружба, переезды и взросление — для детей и подростков.",
    lead: "Книги без магии, но с живыми характерами и узнаваемыми ситуациями: про школу, отношения в семье, первую влюблённость и поиск опоры.",
  },
  "фэнтези": {
    h1: "Фэнтези для детей и подростков",
    title: "Фэнтези для детей и подростков — волшебные миры и серии | НЭН",
    description: "Лучшее детское и подростковое фэнтези: магия, драконы, тайные школы и приключения в вымышленных мирах.",
    lead: "Книги с продуманными волшебными мирами, магическими правилами и героями, которым предстоит защитить друзей и разобраться в себе.",
  },
  "детектив": {
    h1: "Детские детективы — книги с расследованиями",
    title: "Детективы для детей и подростков — книги с тайнами и уликами | НЭН",
    description: "Захватывающие детские детективы от 5 до 15 лет: пропажи, тайны, юные сыщики и хитрые загадки.",
    lead: "Детские детективы держат интригу с первой главы и тренируют внимательность. Здесь есть и игровые расследования для дошкольников, и серьёзные тайны для подростков.",
  },
  "поэзия": {
    h1: "Стихи и поэзия для детей",
    title: "Стихи для детей — классическая и современная детская поэзия | НЭН",
    description: "Сборники стихов для малышей, дошкольников и школьников: ритмичные потешки, смешные стихи и лирика.",
    lead: "Ритм и игра слов помогают развивать речь, чувство языка и память. В разделе — проверенная классика и яркие современные детские поэты.",
  },
  "научная фантастика": {
    h1: "Фантастика для детей и подростков",
    title: "Научная фантастика для детей и подростков — космос, роботы и будущее | НЭН",
    description: "Фантастические повести и романы для детей и подростков: космические путешествия, роботы, изобретения и другие миры.",
    lead: "Истории о технологиях будущего, далёких планетах, необычных экспериментах и о том, что остаётся по-настоящему человеческим в любом мире.",
  },
  "семейная история": {
    h1: "Семейные истории для детей и подростков",
    title: "Семейные книги для детей — истории о близких и доме | НЭН",
    description: "Тёплые и честные книги о семье, родителях, бабушках, братьях и сёстрах для совместного и самостоятельного чтения.",
    lead: "Книги, в центре которых — отношения между близкими, семейные традиции, поддержка в непростые моменты и радость общих будней.",
  },
  "историческая проза": {
    h1: "Исторические книги для детей и подростков",
    title: "Историческая проза для детей и подростков — повести о прошлом | НЭН",
    description: "Художественные книги о разных эпохах для детей и подростков: приключения в прошлом и живые судьбы сверстников.",
    lead: "Историческая проза превращает даты из учебника в живые судьбы. Книги раздела помогают почувствовать эпоху глазами героев-ровесников.",
  },
};

const THEME_TITLE_MAP = {
  "животные": ["Книги про животных для детей", "про животных"],
  "семья": ["Книги про семью для детей", "про семью"],
  "искусство": ["Книги про искусство и творчество для детей", "об искусстве"],
  "дружба": ["Книги про дружбу для детей и подростков", "про дружбу"],
  "природа": ["Книги про природу для детей", "про природу"],
  "школа": ["Книги про школу для детей и подростков", "про школу"],
  "волшебство": ["Книги про волшебство и магию для детей", "про волшебство"],
  "взросление": ["Книги о взрослении для детей и подростков", "о взрослении"],
  "приключения": ["Книги про приключения для детей", "про приключения"],
  "братья и сёстры": ["Книги про братьев и сестёр для детей", "про братьев и сестёр"],
  "юмор": ["Весёлые книги с юмором для детей", "с юмором"],
  "отношения": ["Книги про отношения для детей и подростков", "про отношения"],
  "эмоции": ["Книги про эмоции и чувства для детей", "про эмоции и чувства"],
  "путешествия": ["Книги про путешествия для детей", "про путешествия"],
  "история": ["Книги про историю для детей и подростков", "об истории"],
  "детектив": ["Книги про расследования и детективов для детей", "про расследования"],
  "страх": ["Книги про страхи и смелость для детей", "про страхи"],
  "детский сад": ["Книги про детский сад для малышей", "про детский сад"],
  "космос": ["Книги про космос для детей", "про космос"],
  "творчество": ["Книги про творчество и фантазию для детей", "про творчество"],
  "морские приключения": ["Книги про морские приключения и пиратов", "про морские приключения"],
  "мифология": ["Книги про мифы и легенды для детей", "про мифологию"],
  "смелость": ["Книги про смелость и храбрость для детей", "про смелость"],
  "война": ["Детские и подростковые книги о войне", "о войне"],
  "смерть": ["Бережные книги о потере и памяти для детей", "об утрате и памяти"],
  "спорт": ["Книги про спорт для детей и подростков", "про спорт"],
  "самооценка": ["Книги про самооценку и уверенность в себе", "про самооценку"],
  "первая любовь": ["Книги про первую любовь для подростков", "про первую любовь"],
  "музыка": ["Книги про музыку для детей", "про музыку"],
  "ответственность": ["Книги про ответственность и самостоятельность", "про ответственность"],
  "экология": ["Книги про экологию и заботу о природе", "про экологию"],
  "театр": ["Книги про театр и сцену для детей", "про театр"],
  "фантастика": ["Книги про фантастические миры для детей", "про фантастику"],
  "динозавры": ["Книги про динозавров для детей", "про динозавров"],
  "безопасность": ["Книги про безопасность для детей", "про безопасность"],
  "доброта": ["Книги про доброту и заботу для детей", "про доброту"],
};

const GENERIC_AUTHOR_RE = /^(?:народная сказка|разные авторы|коллектив авторов|неизвест|русская народная|английская народная|аррикин букс)/iu;

function sortBooksForListing(books, collectionBookIds) {
  return [...books].sort((a, b) => {
    const score = (item) => (
      (item.featured ? 5000 : 0)
      + (collectionBookIds.has(item.id) ? 2000 : 0)
      + (String(item.id).startsWith("nen-") ? 800 : 0)
      + (item.cover?.cachedPath ? 300 : 0)
      + Math.min((item.shortDescription || "").length, 400)
    );
    const diff = score(b) - score(a);
    if (diff !== 0) return diff;
    return a.title.localeCompare(b.title, "ru");
  });
}

function compactCard(book) {
  return {
    id: book.id,
    slug: book.slug,
    title: book.title,
    author: book.author,
    ageMin: book.ageMin,
    ageMax: book.ageMax,
    ageLabel: book.ageLabel,
    readingMode: book.readingMode,
    genres: (book.genres ?? []).slice(0, 3),
    themes: (book.themes ?? []).slice(0, 4),
    pages: book.pages,
    lengthLabel: book.lengthLabel,
    shortDescription: book.shortDescription,
    whyRecommended: book.whyRecommended,
    cover: book.cover ? {
      kind: book.cover.kind,
      url: book.cover.url,
      cachedPath: book.cover.cachedPath,
      rightsStatus: book.cover.rightsStatus,
      temporary: book.cover.temporary,
    } : undefined,
  };
}

function letterBucket(title = "") {
  const clean = String(title).replace(/^[«"„'([—–\s]+/u, "").trim();
  const ch = (clean[0] || "#").toUpperCase().replace("Ё", "Е");
  if (/^[А-Я]$/u.test(ch)) {
    return { slug: slugify(ch) || "other", label: ch };
  }
  if (/^[A-Z]$/u.test(ch)) {
    return { slug: "lat", label: "A–Z" };
  }
  return { slug: "0-9", label: "0–9" };
}

function readingModeHuman(mode) {
  if (mode === "together") return "для совместного чтения со взрослым";
  if (mode === "independent") return "для самостоятельного чтения ребёнком";
  return "как для чтения вслух со взрослым, так и для самостоятельного чтения";
}

export function buildBookFaq(book) {
  const items = [];
  const ageText = book.ageLabel || `${book.ageMin}–${book.ageMax} лет`;
  const audience = book.ageMin >= 12 ? "подросткам" : (book.ageMax <= 6 ? "дошкольникам" : "детям");
  items.push({
    q: `На какой возраст рассчитана книга «${book.title}»?`,
    a: `Редакция НЭН рекомендует книгу ${audience} ${ageText}. Она подходит ${readingModeHuman(book.readingMode)}.`,
  });

  if (book.pages || book.lengthLabel) {
    const details = [
      book.pages ? `объём издания — ${book.pages} стр.` : "",
      book.lengthLabel ? `ориентир по времени: ${book.lengthLabel}` : "",
      book.suitableForBedtime ? "спокойный ритм подходит для чтения перед сном" : "",
    ].filter(Boolean).join("; ");
    items.push({
      q: `Сколько времени займёт чтение «${book.title}»?`,
      a: `${details[0].toUpperCase()}${details.slice(1)}.`,
    });
  } else if (book.themes?.length) {
    items.push({
      q: `Какие темы поднимаются в книге «${book.title}»?`,
      a: `Основные темы книги: ${book.themes.slice(0, 5).join(", ")}.${book.genres?.length ? ` Жанр — ${book.genres.slice(0, 2).join(", ")}.` : ""}`,
    });
  }

  if (book.sensitiveTopics?.length) {
    items.push({
      q: `На что родителям обратить внимание перед чтением?`,
      a: `В сюжете затрагиваются чувствительные темы: ${book.sensitiveTopics.join(", ")}. Лучше учитывать готовность ребёнка и при необходимости обсудить прочитанное вместе.`,
    });
  }

  return items;
}

/**
 * Генерирует все SEO-хабы, страницы пагинации каталога и алфавитную карту,
 * возвращает словари ссылок (bookId -> hubLinks) и метаданные для sitemap.xml.
 */
export async function writeSeoHubsAndPages({
  catalog,
  runtimeCatalogDir,
  collectionsMeta,
  indexById,
}) {
  const indexableBooks = catalog.filter((book) => !book.noIndex);
  const collectionBookIds = new Set(collectionsMeta.flatMap((c) => c.bookIds));
  const collectionsBySlug = new Map(collectionsMeta.map((c) => [c.slug, c]));
  const sortedIndexable = sortBooksForListing(indexableBooks, collectionBookIds);

  // 1. Пагинированные страницы каталога (/knigi/katalog/ и /knigi/katalog/stranica/2..N/)
  const catalogPagesDir = resolve(runtimeCatalogDir, "catalog-pages");
  await mkdir(catalogPagesDir, { recursive: true });
  const totalCatalogPages = Math.max(1, Math.ceil(sortedIndexable.length / PAGE_SIZE));
  const catalogPageWrites = [];
  for (let page = 1; page <= totalCatalogPages; page += 1) {
    const slice = sortedIndexable.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(compactCard);
    catalogPageWrites.push(writeFile(
      resolve(catalogPagesDir, `page-${page}.json`),
      JSON.stringify({
        page,
        totalPages: totalCatalogPages,
        totalBooks: sortedIndexable.length,
        pageSize: PAGE_SIZE,
        items: slice,
      }),
      "utf8",
    ));
  }
  catalogPageWrites.push(writeFile(
    resolve(catalogPagesDir, "meta.json"),
    JSON.stringify({
      totalBooks: sortedIndexable.length,
      totalPages: totalCatalogPages,
      pageSize: PAGE_SIZE,
    }),
    "utf8",
  ));
  await Promise.all(catalogPageWrites);

  // 2. Алфавитная карта каталога (/knigi/karta/ и /knigi/karta/<letter>/) — гарантирует 0 сирот
  const kartaDir = resolve(runtimeCatalogDir, "karta");
  await mkdir(kartaDir, { recursive: true });
  const byLetter = new Map();
  for (const book of sortedIndexable) {
    const bucket = letterBucket(book.title);
    if (!byLetter.has(bucket.slug)) byLetter.set(bucket.slug, { slug: bucket.slug, label: bucket.label, books: [] });
    byLetter.get(bucket.slug).books.push({
      slug: book.slug,
      title: book.title,
      author: book.author,
      ageLabel: book.ageLabel,
    });
  }
  const lettersOrdered = [...byLetter.values()].sort((a, b) => {
    const rank = (x) => (x.slug === "0-9" ? 2 : x.slug === "lat" ? 1 : 0);
    return rank(a) - rank(b) || a.label.localeCompare(b.label, "ru");
  });
  for (const entry of lettersOrdered) {
    entry.books.sort((a, b) => a.title.localeCompare(b.title, "ru"));
  }
  const kartaIndex = {
    totalBooks: sortedIndexable.length,
    letters: lettersOrdered.map(({ slug, label, books }) => ({
      slug,
      label,
      count: books.length,
      url: `/knigi/karta/${slug}/`,
    })),
  };
  await Promise.all([
    writeFile(resolve(kartaDir, "index.json"), JSON.stringify(kartaIndex), "utf8"),
    ...lettersOrdered.map((entry) => writeFile(
      resolve(kartaDir, `${entry.slug}.json`),
      JSON.stringify({
        slug: entry.slug,
        label: entry.label,
        count: entry.books.length,
        letters: kartaIndex.letters,
        books: entry.books,
      }),
      "utf8",
    )),
  ]);

  // 3. SEO-хабы: возраст, жанры, темы, авторы, серии
  const hubsRoot = resolve(runtimeCatalogDir, "hubs");
  const hubTypes = ["vozrast", "zhanr", "tema", "avtor", "seriya"];
  await Promise.all(hubTypes.map((t) => mkdir(resolve(hubsRoot, t), { recursive: true })));

  const allHubs = [];
  const hubLookup = {
    ages: new Map(),     // slug -> summary
    genres: new Map(),   // genreName -> summary
    themes: new Map(),   // themeName -> summary
    authors: new Map(),  // authorName -> summary
    series: new Map(),   // seriesName -> summary
  };

  async function writeHubFiles(hubDef, matchedBooks) {
    const ordered = sortBooksForListing(matchedBooks, collectionBookIds);
    const totalBooks = ordered.length;
    const totalPages = Math.max(1, Math.ceil(totalBooks / PAGE_SIZE));
    const colMeta = hubDef.collectionSlug ? collectionsBySlug.get(hubDef.collectionSlug) : null;
    const collection = colMeta ? {
      slug: colMeta.slug,
      title: colMeta.title,
      description: colMeta.description,
      ageLabel: colMeta.ageLabel,
      url: `/knigi/podborki/${colMeta.slug}/`,
    } : null;

    const basePayload = {
      hubType: hubDef.hubType,
      slug: hubDef.slug,
      label: hubDef.label,
      h1: hubDef.h1,
      title: hubDef.title,
      description: hubDef.description,
      lead: hubDef.lead,
      totalBooks,
      totalPages,
      pageSize: PAGE_SIZE,
      url: `/knigi/${hubDef.hubType}/${hubDef.slug}/`,
      collection,
      faq: hubDef.faq ?? [],
      relatedHubs: hubDef.relatedHubs ?? [],
    };

    const writes = [];
    for (let page = 1; page <= totalPages; page += 1) {
      const items = ordered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(compactCard);
      const filename = page === 1 ? `${hubDef.slug}.json` : `${hubDef.slug}-p${page}.json`;
      writes.push(writeFile(
        resolve(hubsRoot, hubDef.hubType, filename),
        JSON.stringify({ ...basePayload, page, items }),
        "utf8",
      ));
    }
    await Promise.all(writes);

    const summary = {
      hubType: hubDef.hubType,
      slug: hubDef.slug,
      label: hubDef.label,
      h1: hubDef.h1,
      title: hubDef.title,
      description: hubDef.description,
      count: totalBooks,
      totalPages,
      url: basePayload.url,
    };
    allHubs.push(summary);
    return summary;
  }

  // 3a. Возрастные хабы
  const ageSummaries = [];
  for (let i = 0; i < AGE_HUB_DEFINITIONS.length; i += 1) {
    const def = AGE_HUB_DEFINITIONS[i];
    const matched = indexableBooks.filter(def.match);
    if (matched.length < 5) continue;
    const relatedHubs = [
      AGE_HUB_DEFINITIONS[i - 1],
      AGE_HUB_DEFINITIONS[i + 1],
      AGE_HUB_DEFINITIONS[i + 2],
    ].filter(Boolean).map((r) => ({
      label: r.h1,
      url: `/knigi/vozrast/${r.slug}/`,
    }));
    const summary = await writeHubFiles({ ...def, hubType: "vozrast", relatedHubs }, matched);
    hubLookup.ages.set(def.slug, summary);
    ageSummaries.push(summary);
  }

  // 3b. Жанровые хабы (>= 15 книг)
  const byGenre = new Map();
  for (const book of indexableBooks) {
    for (const g of book.genres ?? []) {
      if (!byGenre.has(g)) byGenre.set(g, []);
      byGenre.get(g).push(book);
    }
  }
  const genreEntries = [...byGenre.entries()]
    .filter(([, arr]) => arr.length >= 15)
    .sort((a, b) => b[1].length - a[1].length);
  const genreSummaries = [];
  for (const [genreName, matched] of genreEntries) {
    const slug = slugify(genreName);
    const meta = GENRE_META[genreName] ?? {
      h1: `Детские книги в жанре «${genreName}»`,
      title: `${genreName[0].toUpperCase()}${genreName.slice(1)} — детские книги | НЭН`,
      description: `Подборка детских и подростковых книг в жанре «${genreName}» с возрастными рекомендациями НЭН.`,
      lead: `Книги в жанре «${genreName}» из каталога НЭН: для разных возрастов, с описанием сюжета, объёмом и форматом чтения.`,
    };
    const collectionSlug = genreName === "детектив"
      ? "detektivy-dlya-detey"
      : (genreName === "юмор" ? "smeshnye-knigi-dlya-detey" : undefined);
    const relatedHubs = genreEntries
      .filter(([other]) => other !== genreName)
      .slice(0, 5)
      .map(([other]) => ({
        label: GENRE_META[other]?.h1 ?? other,
        url: `/knigi/zhanr/${slugify(other)}/`,
      }));
    const summary = await writeHubFiles({
      hubType: "zhanr",
      slug,
      label: genreName,
      ...meta,
      collectionSlug,
      relatedHubs,
      faq: [
        { q: `Сколько книг в разделе «${meta.h1}»?`, a: `Сейчас в каталоге НЭН собрано ${matched.length} книг в жанре «${genreName}» с возрастными рекомендациями и описанием сюжета.` },
        { q: `Для какого возраста подходят книги жанра «${genreName}»?`, a: `В разделе представлены издания от ${Math.min(...matched.map((b) => b.ageMin))} до ${Math.max(...matched.map((b) => b.ageMax))} лет — возраст указан на каждой карточке.` },
      ],
    }, matched);
    hubLookup.genres.set(genreName, summary);
    genreSummaries.push(summary);
  }

  // 3c. Тематические хабы (>= 15 книг)
  const byTheme = new Map();
  for (const book of indexableBooks) {
    for (const t of book.themes ?? []) {
      if (!byTheme.has(t)) byTheme.set(t, []);
      byTheme.get(t).push(book);
    }
  }
  const themeEntries = [...byTheme.entries()]
    .filter(([, arr]) => arr.length >= 15)
    .sort((a, b) => b[1].length - a[1].length);
  const themeSummaries = [];
  for (const [themeName, matched] of themeEntries) {
    const slug = slugify(themeName);
    const [h1, aboutPhrase] = THEME_TITLE_MAP[themeName] ?? [
      `Книги на тему «${themeName}» для детей`,
      `на тему «${themeName}»`,
    ];
    const collectionSlug = themeName === "животные"
      ? "knigi-pro-zhivotnyh"
      : themeName === "детский сад"
        ? "knigi-pro-detskiy-sad"
        : themeName === "школа"
          ? "knigi-pro-shkolu-i-druzhbu"
          : themeName === "первая любовь"
            ? "knigi-pro-pervuyu-lyubov"
            : undefined;
    const minAge = Math.min(...matched.map((b) => b.ageMin));
    const maxAge = Math.max(...matched.map((b) => b.ageMax));
    const relatedHubs = themeEntries
      .filter(([other]) => other !== themeName)
      .slice(0, 6)
      .map(([other]) => ({
        label: THEME_TITLE_MAP[other]?.[0] ?? other,
        url: `/knigi/tema/${slugify(other)}/`,
      }));
    const summary = await writeHubFiles({
      hubType: "tema",
      slug,
      label: themeName,
      h1,
      title: `${h1} — каталог книг НЭН`,
      description: `${h1}: ${matched.length} книг от ${minAge} до ${maxAge} лет с аннотациями и рекомендациями редакции НЭН.`,
      lead: `Собрали ${matched.length} книг ${aboutPhrase} для детей и подростков от ${minAge} до ${maxAge} лет — от коротких историй для совместного чтения до повестей и романов.`,
      collectionSlug,
      relatedHubs,
      faq: [
        { q: `На какой возраст рассчитаны книги ${aboutPhrase}?`, a: `В разделе собраны книги для читателей от ${minAge} до ${maxAge} лет — возрастная рекомендация указана на карточке каждой книги.` },
        { q: `Как выбрать подходящую книгу из ${matched.length} вариантов?`, a: `Ориентируйтесь на возрастной диапазон, объём и жанр в карточке, либо воспользуйтесь интерактивным подбором НЭН по возрасту и настроению.` },
      ],
    }, matched);
    hubLookup.themes.set(themeName, summary);
    themeSummaries.push(summary);
  }

  // 3d. Авторские хабы (>= 5 книг, без «Народная сказка» и без дубликатов слагов)
  const byAuthor = new Map();
  for (const book of indexableBooks) {
    const authors = String(book.author || "").split(";").map((s) => s.trim()).filter(Boolean);
    for (const a of authors) {
      if (GENERIC_AUTHOR_RE.test(a)) continue;
      if (!byAuthor.has(a)) byAuthor.set(a, []);
      byAuthor.get(a).push(book);
    }
  }
  const authorEntries = [...byAuthor.entries()]
    .filter(([, arr]) => arr.length >= 5)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "ru"));
  const authorSummaries = [];
  const usedAuthorSlugs = new Set();
  for (const [authorName, matched] of authorEntries) {
    const slug = slugify(authorName);
    if (!slug || usedAuthorSlugs.has(slug)) continue;
    usedAuthorSlugs.add(slug);
    const minAge = Math.min(...matched.map((b) => b.ageMin));
    const maxAge = Math.max(...matched.map((b) => b.ageMax));
    const topGenres = [...new Set(matched.flatMap((b) => b.genres ?? []))].slice(0, 3);
    const summary = await writeHubFiles({
      hubType: "avtor",
      slug,
      label: authorName,
      h1: `${authorName} — книги для детей`,
      title: `${authorName} — все детские книги в каталоге НЭН`,
      description: `${authorName}: ${matched.length} книг в каталоге НЭН (${minAge}–${maxAge} лет). Описания сюжетов, возрастные рекомендации и похожие авторы.`,
      lead: `В каталоге НЭН представлено ${matched.length} книг автора ${authorName} для возраста ${minAge}–${maxAge} лет${topGenres.length ? ` (основные жанры: ${topGenres.join(", ")})` : ""}.`,
      faq: [
        { q: `С какого возраста можно читать книги автора ${authorName}?`, a: `Представленные в каталоге книги автора подходят читателям от ${minAge} до ${maxAge} лет — точный диапазон указан в каждой карточке.` },
        { q: `Сколько книг автора ${authorName} есть в каталоге НЭН?`, a: `Сейчас в каталоге ${matched.length} книг с описаниями, темами и рекомендациями по формату чтения.` },
      ],
    }, matched);
    hubLookup.authors.set(authorName, summary);
    authorSummaries.push(summary);
  }

  // 3e. Хабы серий (>= 5 книг, исключая служебные издательские серии)
  const bySeries = new Map();
  for (const book of indexableBooks) {
    const s = String(book.seriesName || "").trim();
    if (!s || NON_HUB_SERIES_NAMES.has(s)) continue;
    if (!bySeries.has(s)) bySeries.set(s, []);
    bySeries.get(s).push(book);
  }
  const seriesEntries = [...bySeries.entries()]
    .filter(([, arr]) => arr.length >= 5)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "ru"));
  const seriesSummaries = [];
  const usedSeriesSlugs = new Set();
  for (const [seriesName, matched] of seriesEntries) {
    const slug = slugify(seriesName);
    if (!slug || usedSeriesSlugs.has(slug)) continue;
    usedSeriesSlugs.add(slug);
    const minAge = Math.min(...matched.map((b) => b.ageMin));
    const maxAge = Math.max(...matched.map((b) => b.ageMax));
    const summary = await writeHubFiles({
      hubType: "seriya",
      slug,
      label: seriesName,
      h1: `Серия «${seriesName}» — все книги`,
      title: `Серия «${seriesName}» — список книг по возрасту | НЭН`,
      description: `Книги серии «${seriesName}» (${matched.length} шт.) для детей ${minAge}–${maxAge} лет: описания, возраст и рекомендации НЭН.`,
      lead: `В серию «${seriesName}» в каталоге НЭН входят ${matched.length} книг для читателей ${minAge}–${maxAge} лет. Все книги серии собраны на одной странице.`,
      faq: [
        { q: `На какой возраст рассчитана серия «${seriesName}»?`, a: `Книги серии рекомендованы читателям ${minAge}–${maxAge} лет.` },
      ],
    }, matched);
    hubLookup.series.set(seriesName, summary);
    seriesSummaries.push(summary);
  }

  // 4. Сводный индекс всех хабов (для главной, каталога, SSR и клиентской навигации)
  const hubsIndex = {
    catalog: { totalBooks: sortedIndexable.length, totalPages: totalCatalogPages, pageSize: PAGE_SIZE },
    karta: kartaIndex,
    ages: ageSummaries,
    genres: genreSummaries,
    themes: themeSummaries,
    authors: authorSummaries,
    series: seriesSummaries,
  };
  await writeFile(resolve(hubsRoot, "index.json"), JSON.stringify(hubsIndex), "utf8");

  // 5. Вычисляем hubLinks и collections для каждой книги
  const collectionsByBookId = new Map();
  for (const col of collectionsMeta) {
    for (const id of col.bookIds) {
      if (!collectionsByBookId.has(id)) collectionsByBookId.set(id, []);
      collectionsByBookId.get(id).push({
        slug: col.slug,
        title: col.title,
        description: col.description,
        ageLabel: col.ageLabel,
      });
    }
  }

  function resolveBookEnrichment(book) {
    const ages = [];
    for (const def of AGE_HUB_DEFINITIONS) {
      if (def.slug === "0-2-goda" || def.slug === "podrostki") continue;
      if (def.match(book) && hubLookup.ages.has(def.slug)) {
        const s = hubLookup.ages.get(def.slug);
        ages.push({ slug: s.slug, label: s.label, url: s.url });
      }
    }
    if (!ages.length && book.ageMax <= 2 && hubLookup.ages.has("0-2-goda")) {
      const s = hubLookup.ages.get("0-2-goda");
      ages.push({ slug: s.slug, label: s.label, url: s.url });
    }
    if (book.ageMax >= 13 && hubLookup.ages.has("podrostki")) {
      const s = hubLookup.ages.get("podrostki");
      ages.push({ slug: s.slug, label: s.label, url: s.url });
    }

    const genres = (book.genres ?? [])
      .map((g) => hubLookup.genres.get(g))
      .filter(Boolean)
      .map((s) => ({ slug: s.slug, label: s.label, url: s.url }));

    const themes = (book.themes ?? [])
      .map((t) => hubLookup.themes.get(t))
      .filter(Boolean)
      .map((s) => ({ slug: s.slug, label: s.label, url: s.url }));

    const firstAuthor = String(book.author || "").split(";")[0].trim();
    const authorHub = hubLookup.authors.get(firstAuthor);
    const author = authorHub ? { slug: authorHub.slug, label: authorHub.label, url: authorHub.url } : null;

    const seriesHub = book.seriesName ? hubLookup.series.get(book.seriesName) : null;
    const series = seriesHub ? { slug: seriesHub.slug, label: seriesHub.label, url: seriesHub.url } : null;

    return {
      hubLinks: {
        ages: ages.slice(0, 4),
        genres,
        themes: themes.slice(0, 6),
        author,
        series,
      },
      collections: collectionsByBookId.get(book.id) ?? [],
      faq: buildBookFaq(book),
    };
  }

  console.log(
    `SEO-хабы: возраст ${ageSummaries.length}, жанры ${genreSummaries.length}, темы ${themeSummaries.length}, авторы ${authorSummaries.length}, серии ${seriesSummaries.length}; страниц каталога ${totalCatalogPages}, букв карты ${kartaIndex.letters.length}`,
  );

  return {
    hubsIndex,
    allHubs,
    totalCatalogPages,
    kartaIndex,
    resolveBookEnrichment,
  };
}
