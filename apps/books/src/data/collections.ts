export interface BookCollection {
  slug: string;
  title: string;
  description: string;
  introduction: string;
  bookIds: string[];
  ageLabel?: string;
  updatedAt: string;
  sourceUrl?: string;
}

export const collections: BookCollection[] = [
    {
      slug: "desyat-glavnyh-detskih-knig",
      title: "10 главных детских книг за 10 лет",
      description: "Десять заметных детских книг последнего десятилетия — от озорных стихов и сказок до серьёзных историй о взрослении и поиске своего места.",
      introduction: "Подборка пригодится семьям, которые хотят быстро познакомиться с современной детской литературой и выбрать книгу под настроение и возраст ребёнка.",
      bookIds: [
        "curated-nen-collection-kartofelnaya-sobaka-yuriy-koval",
        "curated-nen-collection-medved-v-svoem-repertuare-gubert-shirnek",
        "nen-024",
        "nen-023",
        "curated-whitecrow-navoznyy-zhuk-letaet-v-sumerkah-navoznyj-zhuk-letaet-v-sumerkah",
        "curated-nen-collection-shtora-nyanyushki-lagton-virdzhiniya-vulf",
        "curated-samokat-miss-cheriti-miss-cheriti",
        "ol-ol26452135w",
        "curated-samokat-den-chisla-pi-den-chisla-pi",
        "curated-nen-collection-ne-vse-umeyut-padat-toon-tellegen"
      ],
      ageLabel: "5–15 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/10-glavnih-detskih-knig/"
    },
    {
      slug: "knigi-pro-pervuyu-lyubov",
      title: "Подборка книг про первую любовь",
      description: "Четыре подростковые книги о первом сильном чувстве, неловкости, границах и переменах, которые начинаются вместе с влюблённостью.",
      introduction: "Эти истории помогут подростку узнать себя в героях, а взрослым — бережно начать разговор о чувствах без поучений и готовых ответов.",
      bookIds: [
        "curated-nen-collection-reka-tekuschaya-vspyat-klod-murleva",
        "curated-nen-collection-ya-ne-ya-zhanna-zaytseva-aleksandra",
        "curated-samokat-otel-bolshaya-l-otel-bolshaya-l",
        "curated-samokat-gips-gips"
      ],
      ageLabel: "10–16 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/knigi-pro-pervuyu-lyubov/"
    },
    {
      slug: "desyat-knig-dlya-malyshey",
      title: "Что почитать: 10 книг для малышей и младших школьников",
      description: "Книжные новинки для малышей и младших школьников: истории о семье, дружбе, приключениях и повседневных открытиях.",
      introduction: "Подборка поможет выбрать чтение для дождливого дня, спокойного вечера или первых самостоятельных встреч ребёнка с большой книгой.",
      bookIds: [
        "curated-nen-collection-chto-nuzhno-malenkoy-koshke-natalya-shaloshvili",
        "curated-nen-collection-vernye-druzya-mariam-kordes",
        "curated-nen-collection-spat-kak-tigr-masha-lukashkina",
        "curated-nen-collection-moya-sestrenka-olkozavra-dina-gerbek",
        "curated-nen-collection-kak-flip-zatopil-ves-mir-adam-stouer",
        "curated-nen-collection-molli-i-shtormovoe-more-doyl-malahiya",
        "curated-nen-collection-idi-poigray-s-tem-malchikom-klementina-bove",
        "curated-nen-collection-god-polnyy-chudes-b-klyayn",
        "curated-nen-collection-lev-petrushka-i-ego-druzya-maykl-bond",
        "curated-nen-collection-pingvikingi-anton-soya"
      ],
      ageLabel: "1–10 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/tenbestbooksforchildren/"
    },
    {
      slug: "knigi-dlya-podrostkov",
      title: "14 книг для подростков, от которых невозможно оторваться",
      description: "Динамичные романы о магии, школе, семье, тайнах и сложном взрослении — для подростков, которым важно, чтобы книга захватила с первых страниц.",
      introduction: "Здесь есть фэнтези, реалистическая проза и напряжённые семейные истории; подборка подойдёт и увлечённым читателям, и тем, кто пока не нашёл свою книгу.",
      bookIds: [
        "curated-nen-collection-zakoldovannaya-zhizn-uinn-dzhons",
        "nen-bv2-140",
        "curated-nen-collection-muley-erlend-lu",
        "nen-bv2-137",
        "curated-nen-collection-zhutko-gromko-i-zapredelno-blizko-safran-foer",
        "curated-nen-collection-milye-kosti-elis-sibold",
        "curated-nen-collection-kogda-my-vstretimsya-rebekka-sted",
        "curated-nen-collection-trinadtsataya-skazka-diana-setterfild",
        "curated-nen-collection-bezdna-chellendzhera-nil-shusterman",
        "curated-nen-collection-devyatnadtsat-minut-dzhodi-pikolt",
        "curated-nen-collection-ptitsa-v-kletke-robin-rou",
        "curated-nen-collection-ulichnyy-kot-po-imeni-bob-dzheyms-bouen",
        "curated-nen-collection-spletni-i-k-pop-aleksandra-yang",
        "curated-nen-collection-heytery-dzhessi-endryus"
      ],
      ageLabel: "12–17 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/knigi-dlya-podrostkov/"
    },
    {
      slug: "knigi-na-kanikuly",
      title: "Телефоны в сторону: 10 книг для подростков, которые стоит прочитать на каникулах",
      description: "Десять книг с магией, тайнами, путешествиями и необычными героями — хороший повод отложить телефон и провести каникулы за чтением.",
      introduction: "Подборка рассчитана на детей постарше и подростков, которые любят быстрое действие, загадки и миры, куда хочется возвращаться.",
      bookIds: [
        "curated-nen-collection-schepotka-magii-mishel-harrison",
        "curated-nen-collection-gorstka-volshebstva-mishel-harrison",
        "curated-nen-collection-klubok-zaklinaniy-mishel-harrison",
        "curated-samokat-neveroyatnoe-nashestvie-medvedey-na-sitsiliyu-neveroyatnoe-nashestvie-medvedey-na-sitsiliyu",
        "curated-nen-collection-malenkaya-vsemirnaya-istoriya-ernst-gombrih",
        "curated-nen-collection-sekrety-koshek-sasha-raush",
        "curated-nen-collection-brat-drakona-larisa-romanovskaya",
        "curated-nen-collection-zatonuvshiy-les-lloyd-dzhons",
        "curated-nen-collection-6-minut-dlya-detey-dominik-spenst",
        "curated-nen-collection-drugaya-elis-mishel-harrison"
      ],
      ageLabel: "9–16 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/8-knig/"
    },
    {
      slug: "lyubimye-knigi-alpina-deti",
      title: "Слизь, ссоры и ларёк с шавермой: любимые книги редакции «Альпина.Дети»",
      description: "Любимые книги редакции «Альпина.Дети» о научных открытиях, школьных ссорах, самостоятельности и неловких ситуациях, знакомых каждому ребёнку.",
      introduction: "Подборка объединяет разные форматы и возрасты, но все эти книги помогают с интересом смотреть на мир и узнавать себя в героях.",
      bookIds: [
        "curated-nen-collection-neveroyatno-opasnaya-sliz-ledyanye-myshki-sedobnye-kamni-i-esche-95-istoriy-o-mire-vokrug-nas-nastya-tr",
        "curated-nen-collection-druzhba-posle-ssory-novye-priklyucheniya-emo-i-chiki-dzhoshua-vays",
        "curated-nen-collection-ya-idu-iskat-v-sankt-peterburge-svetlana-shahverdova",
        "curated-nen-collection-konni-i-druzya-novaya-shkola-yuliya-beme",
        "curated-nen-collection-istorii-pro-pyarta-anti-saar"
      ],
      ageLabel: "3–14 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/5-knig-alpina/"
    },
    {
      slug: "goroshek-tsikada-i-volshebstvo",
      title: "Горошек, цикада и немного волшебства: подборка книг для малышей",
      description: "Пять свежих книжек для самых маленьких — о совместной игре, творчестве, встречах, домашнем уюте и сказках перед сном.",
      introduction: "Книги удобно читать вместе с малышом, обсуждая картинки, чувства героев и маленькие события, из которых складывается детский день.",
      bookIds: [
        "curated-nen-collection-poigray-s-mimi-anna-permyakova",
        "curated-nen-collection-shkola-risovaniya-goroshka-david-kali",
        "curated-nen-collection-i-kto-to-skazal-privet-nihan-temiz",
        "ol-ol26452135w",
        "ol-ol19978428w"
      ],
      ageLabel: "2–6 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/goroshek/"
    },
    {
      slug: "novinki-dlya-doshkolnikov",
      title: "Принятие, дружба и немного философии: книжные новинки для дошкольников",
      description: "Семь историй для дошкольников о дружбе, принятии, фантазии и умении видеть необычное в самых простых вещах.",
      introduction: "Подборка подойдёт для чтения вслух детям от трёх до пяти лет и спокойных разговоров после каждой истории.",
      bookIds: [
        "curated-nen-collection-frederik-leo-lionni",
        "curated-nen-collection-letniy-den-s-druzyami-filip-vehter",
        "curated-nen-collection-moya-bolshaya-sibiy-delakrua",
        "curated-nen-collection-dobraya-akula-elena-repetur",
        "curated-nen-collection-sup-sinora-leprona-dzhovanna-dzoboli",
        "curated-nen-collection-silviya-i-ptichka-ketrin-reyner",
        "curated-nen-collection-ochki-dlya-selesty-mariya-kolker"
      ],
      ageLabel: "3–6 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/novinki-dlya-shkolnikov/"
    },
    {
      slug: "volshebnye-zimnie-knigi",
      title: "Волшебные зимние книги для самых маленьких",
      description: "Зимние сказки и книжки-картинки о снеге, чудесах, заветных желаниях и ожидании праздника для семейного чтения в холодные вечера.",
      introduction: "Эта подборка пригодится тем, кто ищет короткие атмосферные истории для дошкольников и хочет добавить в декабрьские вечера немного книжного волшебства.",
      bookIds: [
        "curated-nen-collection-vasilkovaya-zima-hegyum-kim",
        "curated-nen-collection-gde-to-v-snegu-linde-faas",
        "curated-nen-collection-zavetnoe-zhelanie-krotika-sangyn-kim",
        "curated-nen-collection-elka-yulka-olive-tallek",
        "curated-nen-collection-v-poiskah-deda-moroza-ann-montel",
        "curated-nen-collection-samoe-pervoe-novogodnee-derevo-ovila-fonten",
        "curated-nen-collection-gnom-i-lis-astrid-lindgren",
        "curated-nen-collection-vyuzhik-i-upavshaya-zvezda-anna-mohovaya"
      ],
      ageLabel: "2–7 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/podborka-volshebnyh-zimnih-knig-dlya-malyshey/"
    },
    {
      slug: "novye-fantasticheskie-istorii",
      title: "«Сохраняй свободу в голове и магию на кончиках пальцев»: новые фантастические истории для младших школьников",
      description: "Пять фантастических книг с говорящими предметами, волшебными ремёслами, тайнами и приключениями для младших школьников.",
      introduction: "Подборка подойдёт детям, которые любят необычные миры, короткие сказочные истории и героев, способных находить выход из самых странных ситуаций.",
      bookIds: [
        "curated-samokat-slon-v-polnom-smysle-etogo-slova-skazki-slon-v-polnom-smysle-etogo-slova-skazki",
        "curated-samokat-kvartetnye-skazki-kvartetnye-skazki",
        "curated-nen-collection-peschernyy-chelovek-terri-pratchett",
        "curated-nen-collection-shlyapniki-tamzin-merchant",
        "curated-nen-collection-magazin-dikovinnyh-sladostey-schaste-za-monetku-reyko-hirosima"
      ],
      ageLabel: "6–12 лет",
      updatedAt: "2026-07-25",
      sourceUrl: "https://n-e-n.ru/sohraniai-svobody-v-golove/"
    },
    {
      slug: "knigi-dlya-detey-2-3-let",
      title: "Книги для детей 2–3 лет",
      description: "Короткие ритмичные истории и книжки-картинки для малышей: простые сюжеты, крупные иллюстрации и знакомые повседневные ситуации.",
      introduction: "В два-три года детям важны повторы, ритм и картинки, которые хочется разглядывать вместе со взрослым. Собрали книги, которые выдерживают десятки перечитываний.",
      bookIds: [
        "nen-001",
        "nen-051",
        "nen-052",
        "nen-053",
        "nen-bv2-001",
        "nen-bv2-004",
        "nen-bv2-021",
        "nen-bv2-029",
        "ol-ol24260394w",
        "curated-melik-pashaev-spokoynoy-nochi-karlhen-spokoynoy-nochi-karlhen"
      ],
      ageLabel: "2–3 года",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-dlya-detey-4-5-let",
      title: "Книги для детей 4–5 лет",
      description: "Любимые сказки и книжки-картинки для дошкольников: от Груффало и Петсона с Финдусом до Элмера, Шмяка и детектива Самсона.",
      introduction: "В 4–5 лет ребёнок уже следит за интригой, смеётся над нелепыми ситуациями и примеряет на себя характеры героев. Эти книги хорошо читать вслух и обсуждать по ходу.",
      bookIds: [
        "nen-005",
        "nen-011",
        "nen-012",
        "nen-054",
        "nen-059",
        "nen-061",
        "nen-bv2-005",
        "nen-bv2-023",
        "nen-bv2-024",
        "nen-bv2-025",
        "nen-bv2-027",
        "nen-bv2-030"
      ],
      ageLabel: "4–5 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-dlya-detey-6-7-let",
      title: "Книги для детей 6–7 лет",
      description: "Истории для старших дошкольников и первоклассников: короткие главы, живой юмор и сюжеты, которые подходят и для чтения вслух, и для первых самостоятельных книг.",
      introduction: "В 6–7 лет многие дети переходят от книжек-картинок к первым повестям. В подборке книги с ясными героями и ритмом, который не утомляет начинающего читателя.",
      bookIds: [
        "nen-003",
        "nen-006",
        "nen-013",
        "nen-019",
        "nen-020",
        "nen-060",
        "nen-bv2-006",
        "nen-bv2-007",
        "nen-bv2-009",
        "nen-bv2-036",
        "nen-bv2-037",
        "nen-bv2-049"
      ],
      ageLabel: "6–7 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-dlya-detey-8-10-let",
      title: "Книги для детей 8–10 лет",
      description: "Повести и сказочные истории для младших школьников о дружбе, приключениях, семье и первых самостоятельных решениях.",
      introduction: "Здесь собраны проверенные временем и современные книги для читателей 8–10 лет — от смешных историй Марии Парр и Астрид Линдгрен до трогательных повестей Кейт ДиКамилло и Анджелы Нанетти.",
      bookIds: [
        "nen-007",
        "nen-008",
        "nen-014",
        "nen-015",
        "nen-018",
        "nen-024",
        "nen-063",
        "nen-bv2-016",
        "nen-bv2-051",
        "nen-bv2-062",
        "nen-bv2-064",
        "nen-bv2-065"
      ],
      ageLabel: "8–10 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-dlya-detey-10-12-let",
      title: "Книги для детей 10–12 лет",
      description: "Захватывающие романы, фэнтези и честные повести о взрослении, школе, дружбе и выборе своего пути для пред-подростков.",
      introduction: "В 10–12 лет читателям уже тесно в детских сказках, но ещё не всегда близки взрослые романы. В этой подборке — сильные книги переходного возраста без нравоучений.",
      bookIds: [
        "nen-016",
        "nen-017",
        "nen-021",
        "nen-022",
        "nen-023",
        "nen-057",
        "nen-064",
        "nen-bv2-013",
        "nen-bv2-085",
        "nen-bv2-087",
        "nen-bv2-088",
        "nen-bv2-089"
      ],
      ageLabel: "10–12 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-pered-snom",
      title: "Книги для чтения перед сном",
      description: "Тихие, ритмичные истории и сонные сказки для вечернего ритуала: помогают ребёнку замедлиться и спокойно уснуть.",
      introduction: "В этой подборке нет резких поворотов и тревожных конфликтов — только короткие вечерние истории, колыбельные интонации и понятные малышам ритуалы отхода ко сну.",
      bookIds: [
        "nen-052",
        "nen-053",
        "nen-054",
        "nen-bv2-029",
        "curated-melik-pashaev-spokoynoy-nochi-karlhen-spokoynoy-nochi-karlhen",
        "curated-alpina-deti-ya-razuchilas-spat-book-ya-razuchilas-spat",
        "curated-alpina-deti-skazki-na-noch-dlya-selesty-book-skazki-na-noch-dlya-selesty",
        "curated-clever-spokoynoy-nochi-shmyak-skotton-rob",
        "curated-clever-pizhamnye-istorii-zasypay-malysh-raffaella",
        "curated-clever-skazka-na-noch-chto-delayut-mama-i-papa-kogda-ya-splyu-voytsehovskiy-boris"
      ],
      ageLabel: "2–6 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-pro-detskiy-sad",
      title: "Книги про детский сад и адаптацию",
      description: "Добрые истории о первых днях в группе, расставании с родителями, новых друзьях и привыкании к режиму детского сада.",
      introduction: "Книги про садик помогают заранее проиграть незнакомые ситуации: как проходит день без мамы, кто такие воспитатели и почему вечером родители обязательно возвращаются.",
      bookIds: [
        "curated-kompasgid-detskiy-sad-vosmaya-gruppa-2-e-izd-detskij-sad-vosmaya-gruppa-avt-viktoriya-lederman-id-kompasgid-2021-g-72-st",
        "curated-archipelag-detskiy-sad-na-kolesikah-zulya-stadnik",
        "curated-clever-knizhki-kartinki-slonenok-idet-v-detskiy-sad-simbirskaya-yuliya",
        "curated-clever-ya-rastu-vmeste-s-maksom-maks-idet-v-detskiy-sad-tilman-kristian",
        "curated-clever-knizhki-kartinki-detskiy-sad-dlya-zveryat-vesova-yuliya",
        "curated-mif-malenkiy-teo-idet-v-detskiy-sad-korni-v-detskom-sadu",
        "curated-clever-bolshaya-skazochnaya-seriya-skazki-pro-detskiy-sad-spravlyaemsya-s-kaprizami-i-isterikoy-uleva-elena",
        "curated-clever-knizhki-kartinki-myagkaya-oblozhka-ne-boysya-drakosha-shults-byanka"
      ],
      ageLabel: "2–6 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-pro-shkolu-i-druzhbu",
      title: "Книги про школу и дружбу",
      description: "Школьные повести о дружбе, конфликтах в классе, первых победах и ощущении, что ты не один — от классики до современной прозы.",
      introduction: "В этих книгах школа показана без лакировки: с контрольными, неловкими ситуациями, смешными выходками и настоящей поддержкой между друзьями.",
      bookIds: [
        "nen-017",
        "nen-018",
        "nen-021",
        "nen-023",
        "nen-bv2-013",
        "nen-bv2-014",
        "nen-bv2-050",
        "nen-bv2-051",
        "nen-bv2-087",
        "nen-bv2-107",
        "nen-bv2-122",
        "nen-bv2-142"
      ],
      ageLabel: "7–14 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "smeshnye-knigi-dlya-detey",
      title: "Смешные книги для детей",
      description: "Озорные и остроумные истории, над которыми смеются и дети, и взрослые: от Денискиных рассказов и Пеппи до Финдуса и Паддингтона.",
      introduction: "Юмор — самый короткий путь к любви к чтению. В подборке книги с живыми диалогами, нелепыми приключениями и героями, у которых всё вечно идёт не по плану.",
      bookIds: [
        "nen-bv2-005",
        "nen-bv2-007",
        "nen-bv2-008",
        "nen-bv2-036",
        "nen-bv2-037",
        "nen-bv2-050",
        "nen-bv2-051",
        "nen-bv2-057",
        "nen-bv2-058",
        "nen-bv2-063",
        "nen-bv2-071",
        "nen-bv2-073"
      ],
      ageLabel: "5–11 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "detektivy-dlya-detey",
      title: "Детективы для детей",
      description: "Книги с расследованиями, пропажами, тайнами и хитроумными уликами — для юных сыщиков от 6 до 13 лет.",
      introduction: "Детские детективы держат внимание с первой главы и учат замечать детали. В подборке есть и книжки-виммельбухи с загадками, и полноценные детективные повести.",
      bookIds: [
        "nen-058",
        "nen-059",
        "nen-060",
        "nen-063",
        "nen-064",
        "curated-samokat-ochen-ochen-osobennyy-detektiv-ochen-ochen-osobennyy-detektiv",
        "curated-samokat-riko-oskar-i-razbitoe-serdtse-riko-oskar-i-razbitoe-serdtse",
        "curated-alpina-deti-magnoliya-u-raskryvaet-tayny-poteryannyh-noskov-book-magnoliya-u",
        "curated-kompasgid-detektiv-fletcher-kn-1-delo-durno-pahnet-2-e-izd-detektiv-fletcher-kn-1-delo-durno-pahnet-2-e-izd",
        "curated-whitecrow-zagadki-detektiva-schuki-zagadki-detektiva-shhuki"
      ],
      ageLabel: "6–13 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-pro-zhivotnyh",
      title: "Книги про животных для детей",
      description: "Сказки и повести, в которых главные герои — коты, лисы, медвежата, собаки и другие звери с настоящими характерами.",
      introduction: "Истории про животных нравятся почти всем детям — через них проще говорить о дружбе, заботе, смелости и привязанности. Собрали книги от малышовых сказок до повестей для младших подростков.",
      bookIds: [
        "nen-004",
        "nen-005",
        "nen-006",
        "nen-011",
        "nen-012",
        "nen-013",
        "nen-016",
        "nen-059",
        "nen-060",
        "nen-bv2-005",
        "nen-bv2-006",
        "nen-bv2-007"
      ],
      ageLabel: "3–10 лет",
      updatedAt: "2026-12-09"
    },
    {
      slug: "knigi-dlya-teh-kto-ne-lyubit-chitat",
      title: "Книги для детей, которые не любят читать",
      description: "Динамичные, смешные и не слишком длинные книги с короткими главами и быстрым сюжетом — чтобы ребёнок втянулся без уговоров.",
      introduction: "Если ребёнок откладывает толстые тома на первой странице, лучше начинать с детективов, приключений и остроумных историй с высоким темпом. Эти книги легко читать по одной главе в день.",
      bookIds: [
        "nen-058",
        "nen-060",
        "nen-063",
        "nen-019",
        "nen-013",
        "nen-bv2-054",
        "nen-bv2-066",
        "nen-bv2-069",
        "nen-bv2-127",
        "ol-ol55524w",
        "ol-ol19973701w",
        "ol-ol667419w"
      ],
      ageLabel: "6–12 лет",
      updatedAt: "2026-12-09"
    }
  ];
