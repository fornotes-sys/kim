const sample={
  "names": {
    "merch": "Мерч",
    "events": "Фотогалерея",
    "build": "Ход строительства",
    "articles": "Материалы",
    "notes": "Записки",
    "questions": "Вопросы священнику",
    "log": "Журнал",
    "contacts": "Подписчики",
    "users": "Пользователи",
    "routes": "Уведомления",
    "bank": "Т-Банк",
    "visibility": "Поиск и ИИ",
    "metrics": "Метрики",
    "backups": "Резервные копии",
    "mailbox": "Почта"
  },
  "goals": {
    "build": "На строительство храма",
    "parish": "На содержание прихода"
  },
  "reports": {
    "build": {},
    "parish": {}
  },
  "grants": {
    "visibility": {
      "importVisibility": "Загружать отчёты и проверки цитирования"
    },
    "articles": {
      "editArticles": "Редактировать и импортировать",
      "reviewArticles": "Богословская проверка",
      "publishArticles": "Публиковать и планировать выпуск",
      "priestArticles": "Священник — править, согласовывать и сразу публиковать статьи"
    },
    "merch": {
      "editMerch": "Изменять и публиковать товары"
    },
    "events": {
      "editEvents": "Изменять и публиковать фотографии"
    },
    "build": {
      "editBuild": "Изменять и публиковать этапы",
      "fund": "Менять суммы сбора"
    },
    "questions": {
      "replyQuestions": "Брать в работу и отвечать по почте",
      "draftQuestions": "Готовить публичный текст",
      "reviewQuestions": "Согласовывать ответы",
      "publishQuestions": "Публиковать и снимать ответы"
    },
    "notes": {
      "worship": "Подготовка к богослужению и отметки",
      "retry": "Повторять отправку"
    },
    "log": {},
    "contacts": {
      "sendBulletin": "Готовить и отправлять письма подписчикам",
      "exportCSV": "Выгружать CSV",
      "removeContact": "Удалять контакты"
    },
    "routes": {
      "editRoutes": "Настраивать получателей"
    },
    "bank": {
      "checkBank": "Проверять статус платежа",
      "editBank": "Менять и отключать терминал"
    },
    "metrics": {
      "editMetrics": "Менять счётчики"
    },
    "backups": {
      "snapshot": "Создавать копии"
    }
  },
  "roles": {
    "admin": "Администратор",
    "staff": "Сотрудник"
  },
  "events": {
    "mailingError": "Не подтверждена отправка письма подписчику",
    "overload": "Повышенная нагрузка на сервер",
    "bulletin": "Выпуск рассылки",
    "question": "Новый вопрос священнику",
    "letter": "Новое письмо прихожанина",
    "readings": "Запас чтений или бесед меньше семи дней",
    "note": "Новая записка",
    "failed": "Ошибка пересылки записки",
    "content": "Изменение материалов",
    "backup": "Создана копия",
    "alarm": "Ошибка копирования или проверки",
    "access": "Вход в панель",
    "team": "Изменение прав или уведомлений",
    "contact": "Подтверждена подписка",
    "unsubscribe": "Отписка",
    "settings": "Изменение настроек"
  },
  "sources": {
    "index": "Главная",
    "prayer": "Молитва",
    "merch": "Мерч",
    "events": "Фотогалерея",
    "build": "Строительство",
    "other": "Другие страницы"
  },
  "states": [
    "Планируется",
    "В работе",
    "Завершено",
    "Приостановлено"
  ],
  "delivery": {
    "health": {
      "enabled": true,
      "to": "parish@example.test",
      "owner": "parish@example.test",
      "title": "О здравии",
      "open": true
    },
    "repose": {
      "enabled": true,
      "to": "parish@example.test",
      "owner": "parish@example.test",
      "title": "Об упокоении",
      "open": true
    },
    "request": {
      "enabled": true,
      "to": "parish@example.test",
      "owner": "parish@example.test",
      "title": "Молитва общины",
      "open": true
    }
  },
  "alerts": {
    "connected": false,
    "choices": [
      {
        "owner": true,
        "email": "Администратор"
      }
    ],
    "bindings": [],
    "failed": 0,
    "pending": 0
  },
  "channels": {
    "news": "Новости прихода",
    "family": "Семейные выпуски и занятия дома",
    "opening": "Одно письмо, когда появится помещение для встреч"
  },
  "questions": {
    "topics": [
      {
        "key": "start",
        "title": "Первые шаги в храме",
        "hint": "Начните с одного вопроса. Если удобнее поговорить, в контактах есть телефон прихода.",
        "ids": [
          5,
          6,
          9,
          10,
          12,
          13,
          14,
          15,
          34,
          42,
          78,
          79,
          80
        ]
      },
      {
        "key": "letters",
        "title": "Кирилл и Мефодий",
        "hint": "Жизнь святых братьев, первые переводы и история славянской письменности.",
        "ids": [
          34,
          35,
          36,
          37,
          38,
          39,
          40,
          41,
          42
        ]
      },
      {
        "key": "family",
        "title": "Дети и учёба",
        "hint": "Молитвы о детях и поддержка перед экзаменами.",
        "ids": [
          3,
          4,
          11,
          43,
          44,
          45,
          46,
          47
        ]
      },
      {
        "key": "care",
        "title": "Болезнь и уход",
        "hint": "Можно прочесть молитву или узнать, как договориться о встрече со священником.",
        "ids": [
          1,
          2,
          47,
          48,
          49,
          50
        ]
      },
      {
        "key": "loss",
        "title": "Память о близких",
        "hint": "Если сейчас трудно читать длинный текст, начните с краткого ответа или откройте образец записки.",
        "ids": [
          6,
          7,
          8,
          21,
          22,
          23,
          24,
          25,
          26,
          27,
          28,
          29,
          30,
          31,
          32
        ]
      },
      {
        "key": "home",
        "title": "Молитва дома",
        "hint": "Крупный шрифт и прослушивание доступны в самом тексте. Для разговора с приходом можно выбрать телефон.",
        "ids": [
          1,
          3,
          7,
          11,
          28,
          29,
          42,
          44,
          49,
          50
        ]
      },
      {
        "key": "talk",
        "title": "Когда нужен собеседник",
        "hint": "Для первого обращения достаточно попросить о разговоре. Подробности можно оставить для личной беседы.",
        "ids": [
          14,
          15,
          29,
          33,
          50
        ]
      },
      {
        "key": "help",
        "title": "Помощь приходу",
        "hint": "Уточните, что нужно сейчас, и выберите, чем вам удобно помочь из дома.",
        "ids": [
          16,
          17,
          18,
          19,
          20
        ]
      },
      {
        "key": "local",
        "title": "Приход рядом",
        "hint": "Перед поездкой проверьте место встречи и объявления общины.",
        "ids": [
          12,
          13,
          14,
          16,
          19,
          20,
          36,
          45
        ]
      },
      {
        "key": "relationships",
        "title": "Семья и близкие",
        "hint": "О мире дома, ожидании ребёнка и совместной молитве.",
        "ids": [
          3,
          51,
          52,
          53,
          56,
          68,
          76,
          97
        ]
      },
      {
        "key": "worry",
        "title": "Когда тревожно",
        "hint": "С чего начать разговор и как помолиться перед сном.",
        "ids": [
          54,
          55
        ]
      },
      {
        "key": "road",
        "title": "Дорога и переезд",
        "hint": "Перед поездкой и на новом месте.",
        "ids": [
          59,
          60,
          64,
          65
        ]
      },
      {
        "key": "work",
        "title": "Работа и новое дело",
        "hint": "Поиск работы, первый день и благодарность.",
        "ids": [
          57,
          58,
          61,
          62,
          63
        ]
      },
      {
        "key": "sacraments",
        "title": "Таинства",
        "hint": "Крещение, исповедь и Причастие.",
        "ids": [
          66,
          67,
          68,
          69,
          70,
          71,
          72,
          73,
          74,
          75,
          76,
          77
        ]
      },
      {
        "key": "year",
        "title": "Праздники и чтения",
        "hint": "Как сверить церковные даты и расписание прихода.",
        "ids": [
          81,
          82,
          83,
          84,
          85,
          86,
          87,
          88,
          89,
          90
        ]
      },
      {
        "key": "saints",
        "title": "Святые и именины",
        "hint": "О небесном покровителе и дне именин.",
        "ids": [
          91,
          92,
          93
        ]
      },
      {
        "key": "notes",
        "title": "Записки и поминовение",
        "hint": "Как подать имена и уточнить порядок поминовения.",
        "ids": [
          94,
          95,
          96,
          97,
          98,
          99,
          100
        ]
      },
      {
        "key": "dependence",
        "title": "Зависимости",
        "hint": "Личный вопрос можно задать священнику.",
        "ids": []
      }
    ],
    "mailbox": {
      "state": "Почта проверена · демо"
    },
    "open": null,
    "unread": false,
    "rows": [],
    "more": false
  },
  "report": {
    "indexing": {
      "https": false,
      "origin": "Демонстрационная панель",
      "maintenance": false,
      "configured": false
    },
    "byTopic": [],
    "start": "2026-12-02",
    "end": "2026-12-29",
    "period": "28",
    "previous": "2026-11-04",
    "items": [],
    "summary": [
      {
        "kind": "search",
        "current": {
          "n": 850,
          "k": 68
        },
        "before": {
          "n": 843,
          "k": 67
        }
      },
      {
        "kind": "ai",
        "current": {
          "n": 10,
          "k": 2
        },
        "before": {
          "n": 3,
          "k": 1
        }
      },
      {
        "kind": "ref",
        "current": {
          "n": 37,
          "k": 0
        },
        "before": {
          "n": 30,
          "k": 0
        }
      }
    ],
    "formats": {
      "summary": [],
      "measures": {
        "opens": "Открытия",
        "audio": "Запуски аудио",
        "downloads": "Скачивания",
        "contacts": "Обращения к открытым контактам"
      }
    },
    "showFormats": false,
    "monthly": {
      "labels": {
        "visitors": "Читатели за 28 дней",
        "returning": "Из них вернулись",
        "target": "Целевые страницы",
        "indexed": "Из них в индексе",
        "noteStart": "Начали записку",
        "noteDone": "Приход принял записку",
        "routes": "Открыли маршрут",
        "contacts": "Обратились по открытым контактам",
        "opens": "Открыли материал",
        "audio": "Запустили аудио",
        "downloads": "Скачали текст",
        "subscriptions": "Подтвердили подписку"
      },
      "month": "2026-12",
      "scopes": [
        {
          "scope": "online",
          "title": "Онлайн",
          "v": {},
          "rev": 0,
          "returns": "нет данных",
          "notes": "нет данных",
          "coverage": "нет данных"
        },
        {
          "scope": "local",
          "title": "Местные действия",
          "v": {},
          "rev": 0,
          "returns": "нет данных",
          "notes": "нет данных",
          "coverage": "нет данных"
        }
      ],
      "funding": [
        {
          "started": 0,
          "accepted": null,
          "net": null,
          "goal": "build",
          "share": "нет данных"
        },
        {
          "started": 0,
          "accepted": null,
          "net": null,
          "goal": "parish",
          "share": "нет данных"
        }
      ],
      "periods": [
        {
          "start": "2026-12-01",
          "end": "2026-12-29",
          "shows": null,
          "clicks": null,
          "days": 0,
          "ctr": "нет данных"
        }
      ]
    },
    "showMonth": false,
    "preview": null,
    "raw": ""
  },
  "connections": [
    {
      "host": "smtp.example.test",
      "user": "parish@example.test",
      "port": 465,
      "from": "site@example.test",
      "version": 0,
      "kind": "smtp",
      "hasPassword": true,
      "connected": true,
      "ports": [
        465,
        587
      ]
    },
    {
      "port": 993,
      "folder": "INBOX",
      "version": 0,
      "kind": "imap",
      "hasPassword": true,
      "connected": true,
      "ports": [
        993
      ],
      "host": "imap.example.test",
      "user": "parish@example.test"
    }
  ],
  "rows": [
    {
      "section": "merch",
      "id": "product0",
      "title": "Я человек Слова",
      "body": "В руках святого Кирилла раскрыта книга. На её страницах первые слова Евангелия от Иоанна. Заглавная буква «С» напоминает, о каком Слове идёт речь.",
      "image": "assets/img/merch/postcard-chelovek-slova.jpg",
      "alt": "Открытка с изображением двух братьев",
      "status": "",
      "price": "",
      "date": "",
      "position": 10,
      "published": true,
      "rev": 1
    },
    {
      "section": "merch",
      "id": "product1",
      "title": "Я почитаю книги",
      "body": "В слове «почитаю» киноварью выделено «читаю». Одно слово соединяет уважение к книге и привычку открывать её.",
      "image": "assets/img/merch/postcard-pochitayu-knigi.jpg",
      "alt": "Открытка с крестом и книгой",
      "status": "",
      "price": "",
      "date": "",
      "position": 20,
      "published": true,
      "rev": 1
    },
    {
      "section": "merch",
      "id": "product2",
      "title": "Я глаголю добро",
      "body": "«Глаголь» и «добро» стоят рядом в старой азбуке. На открытке их имена стали пожеланием говорить друг другу добрые слова.",
      "image": "assets/img/merch/postcard-glagolyu-dobro.jpg",
      "alt": "Открытка с киноварной буквицей",
      "status": "",
      "price": "",
      "date": "",
      "position": 30,
      "published": true,
      "rev": 1
    },
    {
      "section": "merch",
      "id": "shopper",
      "title": "Шопер «Человек Слова»",
      "body": "На одной стороне шопера изображены крест и раскрытая книга с первыми словами Евангелия от Иоанна. На другой напечатан девиз «Я человек Слова».\nРазмер шопера 35 × 38 см. Печать с двух сторон.",
      "image": "assets/img/merch/shopper-emblem.jpg",
      "alt": "Чёрный шопер с эмблемой храма",
      "status": "",
      "price": "",
      "date": "",
      "position": 40,
      "published": true,
      "rev": 1
    },
    {
      "section": "merch",
      "id": "product4",
      "title": "Чертёж на ткани и бумаге",
      "body": "На обложке блокнота можно рассмотреть каждое окно. На худи и кружке тот же фасад стал небольшим знаком.",
      "image": "assets/img/merch/notebook-sheet.jpg",
      "alt": "Лист с чертежом храма для обложки блокнота",
      "status": "",
      "price": "",
      "date": "",
      "position": 50,
      "published": true,
      "rev": 1
    },
    {
      "section": "events",
      "id": "temple-project",
      "kind": "album",
      "title": "Каким будет храм на Пулковских высотах",
      "body": "На четырёх видах проекта можно рассмотреть колокольню, главный вход и купола будущего храма.",
      "image": "assets/img/hero-temple-3-4.jpg",
      "alt": "Фасад будущего храма с колокольней и двумя ярусами окон",
      "cover": 1,
      "photos": [
        {
          "image": "assets/img/hero-temple-photomontage.jpg",
          "alt": "Место будущего храма среди жилых кварталов"
        },
        {
          "image": "assets/img/hero-temple-3-4.jpg",
          "alt": "Фасад будущего храма с колокольней и двумя ярусами окон"
        },
        {
          "image": "assets/img/hero-temple-side.jpg",
          "alt": "Вход в храм со стороны звонницы"
        },
        {
          "image": "assets/img/temple-aerial.jpg",
          "alt": "Купола и очертания кровли с высоты"
        }
      ],
      "status": "",
      "price": "",
      "date": "",
      "position": 5,
      "published": true,
      "rev": 1
    },
    {
      "section": "events",
      "id": "parish",
      "title": "Встреча на месте будущего храма",
      "body": "Здесь, на Пулковских высотах, мы собираемся на молитву. На общем снимке самые маленькие прихожане стоят в первом ряду.",
      "image": "assets/img/event-parish.webp",
      "alt": "Дети и взрослые вместе со священниками машут руками на фоне Пулковских высот",
      "status": "",
      "price": "",
      "date": "",
      "position": 10,
      "published": true,
      "rev": 1
    },
    {
      "section": "events",
      "id": "rector",
      "title": "Молебен под открытым небом",
      "body": "Настоятель благословляет собравшихся крестом. За его спиной поёт хор.",
      "image": "assets/img/event-rector.webp",
      "alt": "Настоятель в золотом облачении поднимает крест",
      "status": "",
      "price": "",
      "date": "",
      "position": 20,
      "published": true,
      "rev": 1
    },
    {
      "section": "events",
      "id": "choir",
      "title": "Хор поёт в поле",
      "body": "Над Пулковскими высотами собираются тучи. Певчие следят за рукой регента.",
      "image": "assets/img/event-choir.webp",
      "alt": "Певчие с нотами стоят полукругом в поле",
      "status": "",
      "price": "",
      "date": "",
      "position": 30,
      "published": true,
      "rev": 1
    },
    {
      "section": "events",
      "id": "workshop",
      "title": "Мастер-класс «Буквица»",
      "body": "В старинных книгах с узорной буквицы начинали главу. На занятии дети печатают такие буквы золотой краской на закладках.",
      "image": "assets/img/event-workshop.webp",
      "alt": "Ребёнок прижимает деревянный штамп к красной закладке",
      "status": "",
      "price": "",
      "date": "",
      "position": 40,
      "published": true,
      "rev": 1
    },
    {
      "section": "build",
      "id": "temporary",
      "title": "Временный храм",
      "body": "Для первых регулярных служб нужны тёплое помещение, освещение и безопасный подход от улицы. Начать предстоит с проекта и расчёта стоимости работ.",
      "image": "",
      "alt": "",
      "status": "",
      "price": "",
      "date": "",
      "position": 10,
      "published": true,
      "rev": 1
    },
    {
      "section": "build",
      "id": "temple",
      "title": "Проект храма",
      "body": "Как будет выглядеть каменный храм, уже можно увидеть на эскизах. Рабочие чертежи определят размеры, конструкции, материалы и расположение сетей.",
      "image": "",
      "alt": "",
      "status": "",
      "price": "",
      "date": "",
      "position": 20,
      "published": true,
      "rev": 1
    },
    {
      "section": "build",
      "id": "foundation",
      "title": "Фундамент",
      "body": "Исследование грунта поможет выбрать конструкцию основания. До начала работ понадобится подготовить участок и организовать подъезд техники.",
      "image": "",
      "alt": "",
      "status": "",
      "price": "",
      "date": "",
      "position": 30,
      "published": true,
      "rev": 1
    },
    {
      "section": "build",
      "id": "walls",
      "title": "Стены и кровля",
      "body": "На этом этапе предстоит возвести стены, устроить перекрытия и кровлю, установить окна и двери.",
      "image": "",
      "alt": "",
      "status": "",
      "price": "",
      "date": "",
      "position": 40,
      "published": true,
      "rev": 1
    },
    {
      "section": "build",
      "id": "systems",
      "title": "Инженерные сети",
      "body": "Для круглогодичных служб в храме нужны электричество, отопление, вентиляция и водоснабжение.",
      "image": "",
      "alt": "",
      "status": "",
      "price": "",
      "date": "",
      "position": 50,
      "published": true,
      "rev": 1
    },
    {
      "section": "build",
      "id": "finish",
      "title": "Отделка",
      "body": "После прокладки коммуникаций можно будет переходить к полам, штукатурке, окраске стен и столярным работам.",
      "image": "",
      "alt": "",
      "status": "",
      "price": "",
      "date": "",
      "position": 60,
      "published": true,
      "rev": 1
    },
    {
      "section": "build",
      "id": "icons",
      "title": "Иконы и утварь",
      "body": "К открытию храма потребуется устроить иконостас, подготовить богослужебные книги, облачения и церковную утварь.",
      "image": "",
      "alt": "",
      "status": "",
      "price": "",
      "date": "",
      "position": 70,
      "published": true,
      "rev": 1
    }
  ],
  "series": [
    {
      "id": "L01",
      "series": "Храм рядом с вами",
      "title": "Знакомство с приходом · Храм рядом с вами",
      "format": "Письмо соседям",
      "body": "Это учебный выпуск. Как добраться до храма, когда начинается служба и к кому обратиться с вопросом?",
      "need": "Первые шаги",
      "context": "Знакомство с храмом",
      "alternative": "Версия для печати",
      "duration": 1,
      "link": "V01 · Следующий пример",
      "reviewers": "Редактор",
      "minutes": 0,
      "rev": 1,
      "todo": [
        "согласование"
      ]
    },
    {
      "id": "V01",
      "series": "Голос прихода",
      "title": "Знакомство с приходом · Голос прихода",
      "format": "Беседа и расшифровка",
      "body": "Это учебный выпуск. Как добраться до храма, когда начинается служба и к кому обратиться с вопросом?",
      "need": "Первые шаги",
      "context": "Знакомство с храмом",
      "alternative": "Версия для печати",
      "duration": 1,
      "link": "W01 · Следующий пример",
      "reviewers": "Редактор",
      "minutes": 0,
      "rev": 1,
      "todo": [
        "согласование"
      ]
    },
    {
      "id": "W01",
      "series": "Сегодня в нашем приходе",
      "title": "Знакомство с приходом · Сегодня в нашем приходе",
      "format": "Лист для печати",
      "body": "Это учебный выпуск. Как добраться до храма, когда начинается служба и к кому обратиться с вопросом?",
      "need": "Первые шаги",
      "context": "Знакомство с храмом",
      "alternative": "Версия для печати",
      "duration": 1,
      "link": "G01 · Следующий пример",
      "reviewers": "Редактор",
      "minutes": 0,
      "rev": 1,
      "todo": [
        "согласование"
      ]
    },
    {
      "id": "G01",
      "series": "Вместе с внуками",
      "title": "Знакомство с приходом · Вместе с внуками",
      "format": "Домашнее задание A4",
      "body": "Это учебный выпуск. Как добраться до храма, когда начинается служба и к кому обратиться с вопросом?",
      "need": "Первые шаги",
      "context": "Знакомство с храмом",
      "alternative": "Версия для печати",
      "duration": 1,
      "link": "P01 · Следующий пример",
      "reviewers": "Редактор",
      "minutes": 0,
      "rev": 1,
      "todo": [
        "согласование"
      ]
    },
    {
      "id": "P01",
      "series": "Как поговорить с ребёнком",
      "title": "Знакомство с приходом · Как поговорить с ребёнком",
      "format": "Разговор по возрастам",
      "body": "Это учебный выпуск. Как добраться до храма, когда начинается служба и к кому обратиться с вопросом?",
      "need": "Первые шаги",
      "context": "Знакомство с храмом",
      "alternative": "Версия для печати",
      "duration": 1,
      "link": "C01 · Следующий пример",
      "reviewers": "Редактор",
      "minutes": 0,
      "rev": 1,
      "todo": [
        "согласование"
      ]
    },
    {
      "id": "C01",
      "series": "Если близкий болеет",
      "title": "Знакомство с приходом · Если близкий болеет",
      "format": "Памятка для семьи",
      "body": "Это учебный выпуск. Как добраться до храма, когда начинается служба и к кому обратиться с вопросом?",
      "need": "Первые шаги",
      "context": "Знакомство с храмом",
      "alternative": "Версия для печати",
      "duration": 1,
      "link": "L01 · Следующий пример",
      "reviewers": "Редактор",
      "minutes": 0,
      "rev": 1,
      "todo": [
        "согласование"
      ]
    }
  ],
  "styles": {
    "L": "Учебный пример. Проверьте заголовок, текст, дату и переход к следующему выпуску.",
    "V": "Учебный пример. Проверьте заголовок, текст, дату и переход к следующему выпуску.",
    "W": "Учебный пример. Проверьте заголовок, текст, дату и переход к следующему выпуску.",
    "G": "Учебный пример. Проверьте заголовок, текст, дату и переход к следующему выпуску.",
    "P": "Учебный пример. Проверьте заголовок, текст, дату и переход к следующему выпуску.",
    "C": "Учебный пример. Проверьте заголовок, текст, дату и переход к следующему выпуску."
  },
  "stages": {
    "draft": "Черновик",
    "editing": "Редактура",
    "review": "На проверке",
    "approved": "Проверено",
    "archive": "В архиве"
  }
}

// Shared by the server and the static demo. Only explicit reading acknowledgements count.
function articleQueue(items,query,actor,day,topicsFor){
 const {q='',status='',topic='',sort='draft',filter=''}=query
 const labels={draft:'Новые черновики сверху',topic:'По тематике',title:'По названию',edited:'Недавно дополнены',plan:'Ближайшая публикация',published:'Недавно опубликованы',update:'Срок дополнения'}
 const filters={pending:'Не согласованы',approved:'Согласованы',online:'На сайте',scheduled:'Запланированы',unread:'Я не читал',read:'Я прочитал',late:'Срок прошёл',empty:'Без отметок',extra:'Статьи 101–124',batch149:'Статьи 125–160',batch150:'Статьи 161–200'}
 const normal=s=>s.toLowerCase().replaceAll('ё','е')
 const needle=normal(q.trim())
 const themes=new Map()
 const counts={pending:0,approved:0,online:0,scheduled:0,unread:0,read:0,late:0,empty:0,extra:0,batch149:0,batch150:0}
 const rows=[]
 for(const item of items){
  const groups=topicsFor(item.id)
  const categories=groups.length?groups:[item.id.startsWith('day-')?{key:'days',title:'Беседы по Евангелию'}:Number(item.id)?{key:'other',title:'Другие темы'}:{key:'book',title:'Молитвослов'}]
  for(const t of categories)themes.set(t.key,t.title)
  const readers=item.readers||[],read=readers.some(r=>r.actor===actor)
  const approved=item.stage==='approved'&&!!item.reviewer&&!!item.checked
  const active=item.stage!=='archive'
  const planned=item.scheduled?.due||(!item.online||item.plannedAt>item.online.due?item.publishBy:null)
  const update=item.updateBy||item.reviewDate||''
  const publishLate=!!(active&&planned&&planned<Date.now()),updateLate=!!(active&&update&&update<day)
  const late=publishLate||updateLate
  const flags={pending:active&&!approved,approved,online:!!item.online,scheduled:!!item.scheduled,unread:!read&&active,read,late,empty:!readers.length&&active,extra:+item.id>100&&+item.id<=124,batch149:+item.id>=125&&+item.id<=160,batch150:+item.id>=161&&+item.id<=200}
  for(const key of Object.keys(flags))if(flags[key])counts[key]++
  if((status&&status!==item.stage)||(topic&&!categories.some(t=>t.key===topic))||(filter&&!flags[filter]))continue
  if(needle&&!normal([item.id,item.title,item.seo,item.query,item.answer,item.body,...readers.map(r=>r.actor)].join(' ')).includes(needle))continue
  rows.push({...item,categories,readers,read,approved,planned,update,late,publishLate,updateLate})
 }
 const cmp=(a,b)=>a.localeCompare(b,'ru',{numeric:true})
 const ascending=(a,b)=>a&&b?(a<b?-1:a>b?1:0):a?-1:b?1:0
 const order=(a,b)=>{
  switch(sort){
   case 'title':return cmp(a.title,b.title)
   case 'topic':return cmp(a.categories[0].title,b.categories[0].title)||cmp(a.title,b.title)
   case 'published':return (b.online?.due||0)-(a.online?.due||0)
   case 'plan':return ascending(a.planned,b.planned)
   case 'update':return ascending(a.update,b.update)
   case 'edited':return (b.editedAt||0)-(a.editedAt||0)
   default:return b.draftAt-a.draftAt
  }
 }
 rows.sort((a,b)=>order(a,b)||cmp(a.id,b.id))
 const args={q,status,topic,sort,filter}
 const pageSize=25,pages=Math.max(1,Math.ceil(rows.length/pageSize))
 const page=Math.min(pages,Math.max(1,parseInt(query.page,10)||1))
 function link(patch={}){
  const params=new URLSearchParams()
  for(const [k,v] of Object.entries({...args,page,...patch}))if(v&&!(k==='sort'&&v==='draft')&&!(k==='page'&&v===1))params.set(k,v)
  return '/admin/articles'+(params.size?'?'+params:'')
 }
 return {...args,rows,labels,filters,counts,link,page,pages,total:rows.length,items:rows.slice((page-1)*pageSize,page*pageSize),
  themes:[...themes].sort((a,b)=>cmp(a[1],b[1]))}
}

const templates={"panel":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>")
    ; __append(escapeFn(section==='notes'?'Записки и поминовения':names[section]))
    ; __append(" · КиМ</title><link rel=\"stylesheet\" href=\"/admin/panel.css?v=37\"><link rel=\"stylesheet\" href=\"/admin/studio.css?v=154\">")
    ;  if(['merch','events','build'].includes(section)){
    ; __append("<link rel=\"stylesheet\" href=\"/admin/photos.css?v=1\">")
    ;  }
    ;  if(section==='notes'&&service){
    ;  }
    ;  if(section==='articles'){
    ;  }
    ; __append("</head>\n<body class=\"studio")
    ; __append(escapeFn(section==='notes'&&service?' worship':''))
    ; __append("\">")
    ;  const s=section,url='/admin/'+s,content=['merch','events','build'].includes(s),r=edit||{},photo=i=>i.image.startsWith("data:image/")?i.image:i.image.startsWith('/')?i.image.replace('/media/','/admin/image/'):'/'+i.image
    ; __append("\n")
    ; __append( include('rail') )
    ; __append("\n")
    ;  const gallery=s==='events', isAlbum=gallery&&typeof album!=='undefined'&&album, editing=content&&form
    ; __append("\n<main class=\"")
    ; __append(escapeFn(editing||gallery?'photo-studio':s==='notes'?'notes-desk':''))
    ; __append("\">\n<header>")
    ;  if(editing){
    ; __append("<a class=\"ph-back\" href=\"")
    ; __append(escapeFn(url))
    ; __append("\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 12H4m7-7-7 7 7 7\"/></svg>")
    ; __append(escapeFn(names[s]))
    ; __append("</a>")
    ;  }else{
    ; __append("<span>Управление приходом</span>")
    ;  }
    ;  if(locals.fullPreview){
    ; __append("<span>")
    ; __append(escapeFn(s==='notes'?'Учебные записки · Отметки сбрасываются при перезапуске':s==='articles'?'Только просмотр · 200 черновиков':'Только просмотр'))
    ; __append("</span>")
    ;  }else if(locals.viewingOnly){
    ; __append("<span>Только просмотр · Черновики видны после входа</span>")
    ;  }else{
    ; __append("<a target=\"_blank\" rel=\"noopener\" href=\"")
    ; __append(escapeFn(content?'/'+s+'.html':'/'))
    ; __append("\">")
    ; __append(escapeFn(locals.workstation?'Сайт на этом компьютере':'Открыть сайт'))
    ; __append("</a>")
    ;  }
    ; __append("</header>\n<div class=\"line\"><h1>")
    ; __append(escapeFn(editing?(s==='build'?(edit?'Редактирование этапа':'Новый этап'):s==='merch'?(edit?'Редактирование товара':'Новый товар'):isAlbum?(r.kind==='album'?'Редактирование альбома':'Новый фотоальбом'):(edit?'Редактирование фото':'Новая фотография')):s==='notes'?'Записки и поминовения':s==="routes"?"Связь":names[s]))
    ; __append("</h1>\n")
    ;  if(gallery&&!form&&write){
    ; __append("\n<div class=\"ph-new\">\n<a class=\"btn ph-muted\" href=\"?edit=new\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"3\"/><circle cx=\"9\" cy=\"10\" r=\"1.5\"/><path d=\"m6 20 8-8 7 7\"/></svg>Добавить фото</a>\n<a class=\"btn\" href=\"?edit=new&amp;kind=album\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 5v14M5 12h14\"/></svg>Создать альбом</a>\n</div>\n")
    ;  }else if(content&&!form&&write){
    ; __append("<a class=\"btn\" href=\"?edit=new\">＋ ")
    ; __append(escapeFn(s==='merch'?'Добавить товар':'Добавить этап'))
    ; __append("</a>\n")
    ;  }else if(editing&&edit){
    ; __append("<span class=\"ph-state\" data-live=\"")
    ; __append(escapeFn(!!r.published))
    ; __append("\">")
    ; __append(escapeFn(r.published?'На сайте':'Черновик'))
    ; __append("</span>")
    ;  }
    ; __append("</div>\n")
    ;  if(notice){
    ; __append("<p role=\"status\">")
    ; __append(escapeFn(notice))
    ; __append("</p>")
    ;  }
    ; __append("\n\n")
    ;  const locked=locals.fullPreview&&['users','bank','routes','contacts','metrics','backups'].includes(s)
    ; __append("\n")
    ;  if(locked){
    ; __append("<fieldset class=\"preview-locked\" disabled>")
    ;  }
    ; __append("\n")
    ;  if(s==='mailbox'){
    ; __append( include('mailbox') )
    ; __append("\n")
    ;  }else if(['users','routes','contacts','log'].includes(s)){
    ; __append( include('team') )
    ; __append("\n")
    ;  }else if(s==='articles'){
    ; __append( include('articles',editor) )
    ; __append("\n")
    ;  }else if(content&&form){
    ; __append("\n")
    ; __append( include('photo-editor',{s,r,url,photo,isAlbum}) )
    ; __append("\n")
    ;  }else if(gallery){
    ; __append("\n")
    ; __append( include('photo-gallery',{photo}) )
    ; __append("\n")
    ;  if(visits){
    ; __append( include('visit') )
    ;  }
    ; __append("\n")
    ;  }else if(content){
    ; __append("\n<p>На сайте · ")
    ; __append(escapeFn(items.filter(i=>i.published).length))
    ; __append("　 Черновики · ")
    ; __append(escapeFn(items.filter(i=>!i.published).length))
    ; __append("</p>\n")
    ;  if(s==='build'&&ownerView){
    ; __append( include('giving') )
    ;  }
    ; __append("\n")
    ;  if(s==='build'&&!ownerView){
    ; __append("<details class=\"box\"><summary>Цель и сумма сбора</summary><fieldset ")
    ; __append(escapeFn(can("fund")?"":"disabled"))
    ; __append("><form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><div class=\"fields\"><label>Цель, ₽<input type=\"number\" name=\"goal\" min=\"1\" value=\"")
    ; __append(escapeFn(fund.goal))
    ; __append("\"></label><label>Собрано, ₽<input type=\"number\" name=\"raised\" min=\"0\" value=\"")
    ; __append(escapeFn(fund.raised))
    ; __append("\"></label></div><p>Укажите проверенные суммы вручную. Очистите оба поля, чтобы скрыть цифры.</p><button name=\"action\" value=\"fund\">Сохранить</button></form></fieldset></details>")
    ;  }
    ; __append("\n")
    ;  if(s==='merch'){
    ; __append("<p>На главной показан шопер. Указанная цена не включает онлайн-продажи.</p>")
    ;  }
    ; __append("\n\n<div class=\"list\">")
    ;  for(const i of items){
    ; __append("<a class=\"row\" ")
    ;  if(write){
    ; __append("href=\"?edit=")
    ; __append(escapeFn(i.id))
    ; __append("\"")
    ;  }
    ; __append(">\n")
    ;  if(i.image){
    ; __append("<img src=\"")
    ; __append(escapeFn(photo(i)))
    ; __append("\" alt=\"\" loading=\"lazy\">")
    ;  }else{
    ; __append("<strong>")
    ; __append(escapeFn(i.position))
    ; __append("</strong>")
    ;  }
    ; __append("\n<div><h3>")
    ; __append(escapeFn(i.title))
    ; __append("</h3><p>")
    ; __append(escapeFn([i.status,i.date,i.price?i.price+' ₽':'',i.body].filter(Boolean).join(' · ')))
    ; __append("</p></div>\n<span class=\"")
    ; __append(escapeFn(i.published?'ok':'draft'))
    ; __append("\">")
    ; __append(escapeFn(i.published?'На сайте':'Черновик'))
    ; __append("</span>")
    ;  if(write){
    ; __append("<b>›</b>")
    ;  }
    ; __append("</a>")
    ;  }
    ; __append("</div>\n")
    ;  }else if(s==='questions'){
    ; __append("\n")
    ; __append( include('questions') )
    ; __append("\n")
    ;  }else if(s==='notes'){
    ; __append("\n")
    ;  if(service){
    ; __append( include('worship',service) )
    ;  }else{
    ; __append( include('notes-inbox') )
    ;  }
    ; __append("\n")
    ;  if(delivery){
    ; __append( include('delivery') )
    ;  }
    ; __append("\n")
    ;  }else if(s==='visibility'){
    ; __append( include('visibility',report) )
    ; __append("\n")
    ;  }else if(s==='metrics'){
    ; __append("<fieldset ")
    ; __append(escapeFn(write?"":"disabled"))
    ; __append(">\n<form action=\"")
    ; __append(escapeFn(url))
    ; __append("\" method=\"post\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<h2>Счётчики сайта</h2><p>Счётчики подключаются только с согласия посетителя на общих информационных страницах. Формы обращений, поиск и молитвослов исключены. Вебвизор выключен.</p>\n")
    ;  if(typeof formsEnabled!=='undefined'&&!formsEnabled){
    ; __append("<p>Онлайн-приём и статистика закрыты. После утверждения документов администратор сервера указывает действующую редакцию в настройках запуска.</p>")
    ;  }
    ; __append("<p>Подключение счётчиков не открывает индексацию.</p>\n<label>Номер Яндекс Метрики<input inputmode=\"numeric\" name=\"ya\" value=\"")
    ; __append(escapeFn(metrics.ya))
    ; __append("\" placeholder=\"12345678\"></label>\n<label>Google Analytics 4<input name=\"ga\" value=\"")
    ; __append(escapeFn(metrics.ga))
    ; __append("\" placeholder=\"G-XXXXXXXXXX\"></label>\n<label><input name=\"active\" type=\"checkbox\" ")
    ; __append(escapeFn(metrics.active?'checked':''))
    ; __append("> Включить указанные счётчики</label><button>Сохранить</button></form></fieldset>\n")
    ;  }else if(s==='bank'){
    ;  if(payments){
    ; __append( include('giving') )
    ;  }
    ; __append("<fieldset ")
    ; __append(escapeFn(write?"":"disabled"))
    ; __append(">\n<form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<h2>Интернет-эквайринг</h2><p>Приём оплаты закрыт. Здесь можно сохранить параметры терминала и запросить статус уже существующего платежа. Режим обозначает тип выданных банком данных.</p>\n<label>Терминал<select name=\"mode\"><option value=\"test\">Тестовый</option><option value=\"live\" ")
    ; __append(escapeFn(bank.mode==='live'?'selected':''))
    ; __append(">Боевой</option></select></label>\n<label>Ключ терминала · TerminalKey<input name=\"terminal\" required value=\"")
    ; __append(escapeFn(bank.terminal))
    ; __append("\"></label>\n<label>Пароль терминала<input name=\"secret\" type=\"password\" autocomplete=\"new-password\" placeholder=\"")
    ; __append(escapeFn(bank.configured?'Сохранён. Оставьте пустым, чтобы не менять':'Введите пароль от банка'))
    ; __append("\"></label>\n<button>Сохранить настройки</button></form></fieldset>\n")
    ;  if(bank.configured&&can("checkBank")){
    ; __append("<form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><label>Идентификатор платежа · PaymentId<input name=\"payment\" inputmode=\"numeric\" required></label><button name=\"action\" value=\"check\">Запросить статус</button></form>")
    ;  }
    ;  if(bank.configured&&write){
    ; __append("\n<details class=\"box\"><summary>Отключить терминал</summary><form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><p>Сохранённые ранее резервные копии останутся без изменений.</p><button name=\"action\" value=\"clear\">Удалить настройки терминала</button></form></details>")
    ;  }
    ; __append("\n")
    ;  }else{
    ; __append("\n\n<form method=\"post\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\" class=\"box backup-summary\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<h2>")
    ; __append(escapeFn(locals.portable?"Почасовая копия основной базы":"Последняя копия"))
    ; __append("</h2>\n")
    ;  if(backupWarning){
    ; __append("<p role=\"alert\" class=\"backup-warning\">")
    ; __append(escapeFn(backupWarning))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(backups.length){
    ; __append("<p>")
    ; __append(escapeFn(backups[0].time))
    ; __append(" по Москве · ")
    ; __append(escapeFn(backups[0].health))
    ; __append("</p>")
    ;  }
    ; __append("\n<dl class=\"backup-figures\">\n<div><dt>Свободно на диске</dt><dd>")
    ; __append(escapeFn(storage.available))
    ; __append("</dd></div>\n<div><dt>Размер копии</dt><dd>≈ ")
    ; __append(escapeFn(storage.estimate))
    ; __append("</dd></div>\n<div><dt>Сколько ещё поместится</dt><dd>")
    ; __append(escapeFn(storage.count===null?'Нет данных':storage.count.toLocaleString('ru-RU')))
    ; __append("</dd></div>\n</dl>\n<p>Расчёт учитывает нынешний размер базы. После загрузки новых фотографий копии займут больше места.</p>\n")
    ;  if(locals.workstation&&!locals.portable){
    ; __append("<p>За полной копией обратитесь к владельцу редакции.</p>")
    ;  }
    ; __append("\n")
    ;  if(locals.durable){
    ; __append("<p>Сервер сохраняет 24 последние проверенные почасовые копии. Ручные копии остаются на том же диске. Для защиты от потери диска храните резервный комплект отдельно.</p>")
    ;  }
    ; __append("\n<p>Каждый час сохраняются материалы, фотографии и настройки на этом сервере. Для полного восстановления отдельно нужны реестр подписок, озвучка, файлы сайта и ключи.</p>\n")
    ;  if(write){
    ; __append("<button>Создать и проверить копию</button>")
    ;  }
    ; __append("</form>\n")
    ;  for(const f of backups){
    ; __append("<div class=\"line file\"><span>")
    ; __append(escapeFn(f.time))
    ; __append(" · ")
    ; __append(escapeFn(Math.ceil(f.size/1024)))
    ; __append(" КБ</span><span>")
    ; __append(escapeFn(f.health))
    ; __append("</span><a href=\"?verify=")
    ; __append(escapeFn(f.name))
    ; __append("\">Проверить</a></div>")
    ;  }
    ; __append("\n")
    ;  }
    ;  if(locked){
    ; __append("</fieldset>")
    ;  }
    ; __append("</main></body></html>\n")
  }
  return __output;

},
"rail":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;
const icon=n=>include('icons',{n})
const menu=locals.viewingOnly&&!locals.fullPreview?{...names}:{today:'Сегодня',...names}
if(names.questions)menu.questions='Входящие'
if(names.notes)menu.notes='Записки и поминовения'
if(names.routes)menu.routes='Связь'
const groups=[
 ['Рабочий стол',['today','questions','notes']],
 ['Портал',['articles','events','build','merch','contacts','visibility']],
 ['Управление',['routes','users','bank','metrics','backups','log']]]
const symbols={today:0,questions:1,notes:2,articles:4,events:5,visibility:6,routes:7,mailbox:1,users:14,log:13}

    ; __append("\n\n<div class=\"top mobile\"><img src=\"/assets/img/emblem-small.webp\" alt=\"\">Кирилл и Мефодий<button type=\"button\" class=\"toggle\" aria-label=\"Меню\" aria-controls=\"rail\" aria-expanded=\"false\">")
    ; __append(icon(11))
    ; __append("</button></div>\n<aside id=\"rail\"><section><img src=\"/assets/img/emblem-small.webp\" alt=\"\"><span>Кирилл и Мефодий<small>Пулковские высоты</small></span></section>\n<nav aria-label=\"Разделы панели\">\n")
    ;  for(const [label,keys] of groups){if(!keys.some(k=>menu[k]))continue
    ; __append("\n<label>")
    ; __append(escapeFn(label))
    ; __append("</label>\n")
    ;  for(const key of keys){if(!menu[key])continue
    ; __append("\n<a href=\"/admin/")
    ; __append(escapeFn(key))
    ; __append("\" aria-current=\"")
    ; __append(escapeFn((section===key||key==='routes'&&section==='mailbox')?'page':'false'))
    ; __append("\">")
    ; __append(icon(symbols[key]??8))
    ; __append(escapeFn(menu[key]))
    ;  if(key==='questions'&&unreadCount){
    ; __append("<b class=\"q-count\">")
    ; __append(escapeFn(unreadCount))
    ; __append("</b>")
    ;  }
    ; __append("</a>\n")
    ;  }}
    ; __append("</nav>\n<form method=\"post\" action=\"/admin/exit\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><small>")
    ; __append(escapeFn(account))
    ; __append("</small><button class=\"exit\">Сбросить демо</button></form></aside>\n<div class=\"mobile bottom\">\n")
    ;  for(const [key,title] of [['today','Сегодня'],['questions','Входящие'],['notes','Записки'],['routes','Связь']]){if(menu[key]){
    ; __append("\n<a href=\"/admin/")
    ; __append(escapeFn(key))
    ; __append("\" aria-current=\"")
    ; __append(escapeFn((section===key||key==='routes'&&section==='mailbox')?'page':'false'))
    ; __append("\">")
    ; __append(icon(symbols[key]))
    ; __append(escapeFn(title))
    ; __append("</a>\n")
    ;  }}
    ; __append("<button class=\"toggle\" type=\"button\" aria-controls=\"rail\" aria-expanded=\"false\">")
    ; __append(icon(11))
    ; __append("Ещё</button></div>\n")
  }
  return __output;

},
"icons":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"")
    ; __append(escapeFn( ['M3 10L12 3L21 10V21H15V14H9V21H3Z', 'M3 5H21V19H3Z M3 6L12 13L21 6', 'M5 3H19V21H5Z M9 8H15M9 12H15M9 16H13', 'M6 9V3H18V9 M6 18H2V9H22V18H18 M6 14H18V22H6Z M18 12H19', 'M3 5Q7 3 12 6Q17 3 21 5V20Q17 18 12 21Q7 18 3 20Z M12 6V21', 'M3 6H21V21H3Z M7 3V9M17 3V9M3 11H21', 'M3 20V4M3 20H22M7 16V12M13 16V6M19 16V9', 'M3 4H21V17H10L5 21V17H3Z', 'M4 6H20M4 12H20M4 18H20 M9 4V8M15 10V14M8 16V20', 'M9 18A7 7 0 1 1 9.1 18M15 16L21 22', 'M9 6L15 12L9 18', 'M4 6H20M4 12H20M4 18H20', 'M4 12L10 18L20 6', 'M12 3V12L17 15 M12 2A10 10 0 1 1 11.99 2', 'M12 3A4 4 0 1 1 11.99 3M4 21Q4 14 12 14T20 21'][n] ))
    ; __append("\"/></svg>")
  }
  return __output;

},
"mailbox":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  if(probe.paused){
    ; __append("\n<p role=\"status\">На время обслуживания отправка, приём и проверка писем приостановлены. Настройки почты сохранены.</p>\n")
    ;  }else{
    ; __append("\n")
    ; __append( include('mail-test') )
    ; __append("\n<p>Настройте отправку и приём писем для одного ящика. Кнопки «Проверить SMTP» и «Проверить IMAP» не отправляют письма и не меняют отметки о прочтении.</p>\n")
    ;  for(const c of connections){const smtp=c.kind==='smtp', prefix=c.kind.toUpperCase()
    ; __append("\n<section class=\"box\" id=\"")
    ; __append(escapeFn(c.kind))
    ; __append("\">\n<h2>")
    ; __append(escapeFn(smtp?'Исходящая почта · SMTP':'Входящие ответы · IMAP'))
    ; __append("</h2>\n<p>")
    ; __append(escapeFn(c.managed?'Настройки панели':c.connected?'Настройки сервера':'Не настроено'))
    ;  if(c.checked){
    ; __append(" · Проверено при сохранении ")
    ; __append(escapeFn(new Date(c.checked).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})))
    ; __append(" МСК")
    ;  }
    ; __append("</p>\n")
    ;  if(mailNotice?.kind===c.kind){
    ; __append("<p role=\"status\">")
    ; __append(escapeFn(mailNotice.message))
    ; __append("</p>")
    ;  }
    ; __append("\n<form data-connection action=\"/admin/mailbox/")
    ; __append(escapeFn(c.kind))
    ; __append("\" method=\"post\" autocomplete=\"off\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"version\" value=\"")
    ; __append(escapeFn(c.version))
    ; __append("\">\n<div class=\"fields\">\n<label>Сервер ")
    ; __append(escapeFn(prefix))
    ; __append("<input required name=\"host\" maxlength=\"253\" placeholder=\"")
    ; __append(escapeFn(c.kind))
    ; __append(".example.org\" value=\"")
    ; __append(escapeFn(c.host))
    ; __append("\"></label>\n<label>Порт и защита<select name=\"port\">")
    ;  for(const port of c.ports){
    ; __append("<option value=\"")
    ; __append(escapeFn(port))
    ; __append("\" ")
    ; __append(escapeFn(c.port===port?'selected':''))
    ; __append(">")
    ; __append(escapeFn(port))
    ; __append(" · ")
    ; __append(escapeFn(port===587?'STARTTLS':'TLS'))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<label>Логин<input required name=\"user\" maxlength=\"254\" value=\"")
    ; __append(escapeFn(c.user))
    ; __append("\"></label>\n<label>Пароль приложения<input type=\"password\" name=\"pass\" autocomplete=\"new-password\" maxlength=\"1024\" placeholder=\"")
    ; __append(escapeFn(c.hasPassword?'Оставьте пустым, чтобы сохранить':'Введите пароль приложения'))
    ; __append("\" ")
    ; __append(escapeFn(c.hasPassword?'':'required'))
    ; __append("></label>\n</div>\n")
    ;  if(smtp){
    ; __append("<label>Адрес отправителя<input required type=\"email\" name=\"from\" maxlength=\"254\" value=\"")
    ; __append(escapeFn(c.from))
    ; __append("\"></label>\n")
    ;  }else{
    ; __append("<label>Папка для ответов<input required name=\"folder\" value=\"")
    ; __append(escapeFn(c.folder))
    ; __append("\" maxlength=\"254\"></label>\n<p>Ответы должны приходить на адрес отправителя SMTP. Проверка папки выполняется каждую минуту.</p>")
    ;  }
    ; __append("\n<p role=\"status\" hidden></p>\n<div class=\"actions\"><button name=\"action\" value=\"test\" class=\"sub\">Проверить ")
    ; __append(escapeFn(prefix))
    ; __append("</button>\n<button name=\"action\" value=\"apply\">Проверить и подключить</button></div>\n</form>\n")
    ;  if(c.managed){
    ; __append("<details><summary>Вернуть настройки сервера</summary>\n<form method=\"post\" action=\"/admin/mailbox/")
    ; __append(escapeFn(c.kind))
    ; __append("\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"version\" value=\"")
    ; __append(escapeFn(c.version))
    ; __append("\">\n<label><input required type=\"checkbox\" name=\"confirm\" value=\"yes\"> Удалить настройки ")
    ; __append(escapeFn(prefix))
    ; __append(" из панели. Если на сервере нет настроек, подключение отключится.</label>\n<button name=\"action\" value=\"reset\">Вернуть настройки сервера</button></form></details>")
    ;  }
    ; __append("\n</section>")
    ;  }
    ; __append("\n\n")
    ;  }
    ; __append("\n")
  }
  return __output;

},
"mail-test":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  const stamp=n=>new Date(n).toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow'}), waiting=probe.state==='waiting'
    ; __append("\n<section class=\"box\" id=\"mail-test\" data-state=\"")
    ; __append(escapeFn(probe.state||'idle'))
    ; __append("\">\n<h2>Проверка почты с ответом</h2>\n")
    ;  if(locals.testNotice){
    ; __append("<p role=\"status\">")
    ; __append(escapeFn(testNotice))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(!probe.ready){
    ; __append("<p>Сначала подключите SMTP и IMAP ниже.</p>\n")
    ;  }else{
    ; __append("\n")
    ;  if(probe.state){
    ; __append("\n<p>Получатель · ")
    ; __append(escapeFn(probe.to))
    ; __append(" · время московское</p>\n")
    ;  if(probe.accepted){
    ; __append("<p><strong>SMTP</strong> · сервер принял письмо в ")
    ; __append(escapeFn(stamp(probe.accepted)))
    ; __append(".</p>")
    ;  }
    ; __append("\n")
    ;  if(waiting){
    ; __append("\n<p><strong>IMAP</strong> · ждём ответ до ")
    ; __append(escapeFn(stamp(probe.deadline)))
    ; __append(". Откройте письмо «КиМ · Проверка почты», нажмите «Ответить» и отправьте несколько слов с того же адреса.</p>\n<p role=\"status\">")
    ; __append(escapeFn(probe.error?'Не удалось проверить папку. Повторим через минуту.':'Проверяем папку каждую минуту.'))
    ; __append(escapeFn(probe.last?' Последняя попытка в '+stamp(probe.last):''))
    ; __append("</p>\n<form method=\"post\" action=\"/admin/mail-test\" class=\"actions\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"started\" value=\"")
    ; __append(escapeFn(probe.started))
    ; __append("\">\n<button name=\"action\" value=\"check\">Проверить ответ сейчас</button><button name=\"action\" value=\"cancel\" class=\"sub\">Остановить ожидание</button></form>\n")
    ;  }else if(probe.state==='received'){
    ; __append("\n<p role=\"status\"><strong>IMAP · ответ найден в ")
    ; __append(escapeFn(stamp(probe.received)))
    ; __append(".</strong> Отправка и приём работают.</p>\n")
    ;  }else if(probe.state==='expired'){
    ; __append("<p role=\"status\">За 30 минут ответ не найден. Проверьте папку IMAP, спам и адрес отправителя ответа.</p>\n")
    ;  }else if(probe.state==='sending'){
    ; __append("<p>Отправляем письмо…</p>\n")
    ;  }else{
    ; __append("<p role=\"status\">SMTP не подтвердил отправку. Проверьте настройки и почту получателя перед повтором.</p>")
    ;  }
    ; __append("\n")
    ;  }
    ; __append("\n")
    ;  if(!waiting&&probe.state!=='sending'){
    ; __append("\n<form method=\"post\" action=\"/admin/mail-test\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<label>Второй адрес, с которого вы сможете ответить<input type=\"email\" name=\"to\" maxlength=\"254\" required autocomplete=\"off\" placeholder=\"Например, ваша личная почта\"></label>\n<button name=\"action\" value=\"send\">Отправить тестовое письмо</button>\n<p>Используются сохранённые настройки. Ответ проверяем 30 минут. Текст ответа в панели не сохраняется.</p>\n</form>\n")
    ;  }
    ;  }
    ; __append("</section>\n")
  }
  return __output;

},
"team":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  const date=v=>new Date(v).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})
    ; __append("\n")
    ;  if(section==='users'){
    ; __append("\n<p>Администратор управляет всеми разделами и пользователями. Для сотрудника отметьте доступные разделы и действия. Выбор действия автоматически даёт просмотр раздела.</p>\n")
    ;  for(const u of [{email:'',role:'staff',permissions:[]},...users]){
    ; __append("\n<details class=\"user-record\"><summary>")
    ; __append(escapeFn(u.email||"Добавить пользователя"))
    ; __append(" · ")
    ; __append(escapeFn(roles[u.role]))
    ; __append("</summary>\n<form method=\"post\" class=\"box\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<h2>")
    ; __append(escapeFn(u.email||'Новый пользователь'))
    ; __append("</h2>\n<label>Почта для входа<input type=\"email\" name=\"email\" required value=\"")
    ; __append(escapeFn(u.email))
    ; __append("\" ")
    ; __append(escapeFn(u.email?'readonly':''))
    ; __append("></label>\n<label class=\"role-choice\">Роль<select name=\"role\">")
    ;  for(const [k,v] of Object.entries(roles)){
    ; __append("<option value=\"")
    ; __append(escapeFn(k))
    ; __append("\" ")
    ; __append(escapeFn(u.role===k?'selected':''))
    ; __append(">")
    ; __append(escapeFn(v))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<fieldset class=\"permissions\"><legend>Доступ сотрудника</legend>\n")
    ;  for(const [key,actions] of Object.entries(grants)){
    ; __append("\n<div><label><input type=\"checkbox\" name=\"rights\" value=\"")
    ; __append(escapeFn(key))
    ; __append("\" ")
    ; __append(escapeFn(u.permissions.includes(key)?'checked':''))
    ; __append("><strong>")
    ; __append(escapeFn(names[key]))
    ; __append("</strong> · просмотр</label>\n")
    ;  for(const [action,label] of Object.entries(actions)){
    ; __append("<label><input type=\"checkbox\" name=\"rights\" value=\"")
    ; __append(escapeFn(action))
    ; __append("\" ")
    ; __append(escapeFn(u.permissions.includes(action)?'checked':''))
    ; __append(">")
    ; __append(escapeFn(label))
    ; __append("</label>")
    ;  }
    ; __append("</div>\n")
    ;  }
    ; __append("</fieldset>\n<label>")
    ; __append(escapeFn(u.email?'Новый пароль, если нужно изменить':'Пароль от 16 символов'))
    ; __append("<input type=\"password\" name=\"password\" minlength=\"16\" maxlength=\"256\" autocomplete=\"new-password\" ")
    ; __append(escapeFn(u.email?'':'required'))
    ; __append("></label>\n<button>")
    ; __append(escapeFn(u.email?'Сохранить':'Добавить пользователя'))
    ; __append("</button>\n")
    ;  if(u.email){
    ; __append("<details><summary>Отозвать доступ</summary><button name=\"action\" value=\"remove\">Удалить пользователя и убрать из уведомлений</button></details>")
    ;  }
    ; __append("</form></details>\n")
    ;  }
    ; __append("\n")
    ;  }else if(section==='routes'){
    ; __append("\n")
    ;  if(ownerView){
    ; __append("<div class=\"q-tools\"><a class=\"btn\" href=\"/admin/mailbox#smtp\">Исходящая почта</a><a class=\"btn\" href=\"/admin/mailbox#imap\">Входящая почта</a><a class=\"btn\" href=\"#max\">MAX</a></div>")
    ;  }
    ; __append("\n")
    ;  if(alerts){
    ; __append( include('priest-alerts') )
    ;  }
    ; __append("\n<p>Все события попадают в журнал. Для отправки по почте укажите адреса через запятую. Пустое поле отключает письма. Тексты записок и адреса подписчиков в уведомления не входят.</p>\n<p>")
    ; __append(escapeFn(enabled?'Почта настроена':'Для отправки писем настройте SMTP'))
    ; __append("</p>\n")
    ;  if(users.length){
    ; __append("<p>Пользователи · ")
    ; __append(escapeFn(users.map(u=>u.email).join(', ')))
    ; __append("</p>")
    ;  }
    ; __append("\n<form class=\"box\" method=\"post\"><fieldset ")
    ; __append(escapeFn(write?"":"disabled"))
    ; __append("><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n")
    ;  for(const [k,v] of Object.entries(events)){
    ; __append("<label>")
    ; __append(escapeFn(v))
    ; __append("<input name=\"")
    ; __append(escapeFn(k))
    ; __append("\" value=\"")
    ; __append(escapeFn((routes[k]||[]).join(', ')))
    ; __append("\" placeholder=\"Только журнал\"></label>")
    ;  }
    ; __append("\n")
    ;  if(write){
    ; __append("<button>Сохранить получателей</button>")
    ;  }
    ; __append("</fieldset></form>\n")
    ;  }else if(section==='contacts'){
    ; __append("\n<p>Подтверждённых подписок · ")
    ; __append(escapeFn(contacts.length))
    ; __append(". Один адрес может получать несколько видов писем.</p>\n")
    ;  if(legacy){
    ; __append("<p>Прежних адресов без нового подтверждения · ")
    ; __append(escapeFn(legacy))
    ; __append(". Они исключены из отправок и выгрузок.</p>")
    ;  }
    ; __append("\n")
    ;  if(!enabled){
    ; __append("<p>Форма подписки появится после настройки SMTP.</p>")
    ;  }
    ; __append("\n")
    ;  for(const [key,title] of Object.entries(channels)){const n=contacts.filter(c=>c.topic===key).length
    ; __append("\n<p>")
    ; __append(escapeFn(title))
    ; __append(" · ")
    ; __append(escapeFn(n))
    ; __append(" ")
    ;  if(n&&key!=='opening'&&can('exportCSV')){
    ; __append("<a href=\"/admin/contacts.csv?topic=")
    ; __append(escapeFn(key))
    ; __append("\">Скачать CSV</a>")
    ;  }
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(can('sendBulletin')&&enabled){
    ; __append("\n")
    ;  if(preview){
    ; __append("\n<section class=\"box\"><h2>Проверка письма</h2><p>")
    ; __append(escapeFn(channels[preview.topic]))
    ; __append(" · получателей в этой группе — ")
    ; __append(escapeFn(preview.ids.length))
    ; __append("</p>\n<h3>")
    ; __append(escapeFn(preview.subject))
    ; __append("</h3><p class=\"q-copy\">")
    ; __append(escapeFn(preview.body))
    ; __append("</p><p>В конце письма каждый получит свою ссылку для отписки.</p>\n<form method=\"post\" action=\"/admin/contacts/issue\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"nonce\" value=\"")
    ; __append(escapeFn(preview.nonce))
    ; __append("\">\n")
    ;  if(preview.ids.length){
    ; __append("\n")
    ;  if(preview.topic==='opening'){
    ; __append("<label><input type=\"checkbox\" name=\"room\" value=\"yes\" required> Помещение готово. Доступность, вместимость, ответственные и расписание проверены. Настоятель согласовал программу.</label>")
    ;  }
    ; __append("\n<label><input required type=\"checkbox\" name=\"confirm\" value=\"yes\"> Проверил письмо и выбранную тему</label>\n<button name=\"action\" value=\"send\">Отправить до ")
    ; __append(escapeFn(preview.ids.length))
    ; __append(" писем</button>")
    ;  }
    ; __append("\n<button name=\"action\" value=\"cancel\" formnovalidate>Закрыть без отправки</button></form></section>")
    ;  }
    ; __append("\n<details class=\"box\"><summary>Подготовить письмо</summary>\n<p>Не более 25 получателей за раз. Для следующей группы повторите предпросмотр того же текста. Изменённый текст считается новым выпуском. Разовое извещение отправляет только владелец.</p>\n<form method=\"post\" action=\"/admin/contacts/issue\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<label>Кому<select name=\"topic\" required><option value=\"\">Выберите подписку</option>\n")
    ;  for(const [k,v] of Object.entries(channels)){if(k!=='opening'||ownerView){
    ; __append("<option value=\"")
    ; __append(escapeFn(k))
    ; __append("\">")
    ; __append(escapeFn(v))
    ; __append("</option>")
    ;  }}
    ; __append("</select></label>\n<label>Тема письма<input name=\"subject\" required maxlength=\"160\"></label>\n<label>Текст<textarea name=\"body\" rows=\"9\" required maxlength=\"6000\"></textarea></label>\n<button name=\"action\" value=\"preview\">Проверить перед отправкой</button></form></details>\n")
    ;  if(issues.length){
    ; __append("<details class=\"box\"><summary>Последние отправки</summary>\n")
    ;  for(const i of issues){
    ; __append("<p>")
    ; __append(escapeFn(date(i.created)))
    ; __append(" · ")
    ; __append(escapeFn(channels[i.topic]))
    ; __append(" · ")
    ; __append(escapeFn(i.subject))
    ; __append(" · принято почтовым сервером ")
    ; __append(escapeFn(i.accepted))
    ; __append(" из ")
    ; __append(escapeFn(i.attempted))
    ; __append("</p>\n")
    ;  if(ownerView||i.topic!=='opening'){
    ; __append("<form method=\"post\" action=\"/admin/contacts/issue\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"issue\" value=\"")
    ; __append(escapeFn(i.id))
    ; __append("\">\n<button name=\"action\" value=\"resume\">Проверить следующую группу</button></form>")
    ;  } }
    ; __append("\n<p>При неопределённом результате проверьте журнал почтового сервера. Автоповтор отключён.</p></details>")
    ;  }}
    ; __append("\n")
    ;  for(const c of contacts){
    ; __append("<details class=\"box\"><summary>")
    ; __append(escapeFn(c.email))
    ; __append(" · ")
    ; __append(escapeFn(channels[c.topic]))
    ; __append(" · ")
    ; __append(escapeFn(sources[c.source]))
    ; __append("</summary>\n<p>Заявка ")
    ; __append(escapeFn(date(c.requested)))
    ; __append(" · Подтверждение ")
    ; __append(escapeFn(date(c.confirmed)))
    ; __append("</p>\n")
    ;  if(write){
    ; __append("<form method=\"post\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(c.id))
    ; __append("\"><button>Удалить контакт</button></form>")
    ;  }
    ; __append("</details>")
    ;  }
    ; __append("\n")
    ;  }else{
    ; __append("\n<p>Последние 200 событий · Московское время</p>\n")
    ;  for(const a of activity){
    ; __append("<article class=\"box\"><strong>")
    ; __append(escapeFn(events[a.kind]))
    ; __append("</strong><div>")
    ; __append(escapeFn(date(a.stamp)))
    ; __append(" · ")
    ; __append(escapeFn(a.actor))
    ; __append(" · ")
    ; __append(escapeFn(a.status))
    ; __append("</div></article>")
    ;  }
    ; __append("\n")
    ;  }
    ; __append("\n")
  }
  return __output;

},
"priest-alerts":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<section class=\"box\">\n<h2>Уведомления священнику</h2>\n")
    ;  if(alerts.paused){
    ; __append("<p role=\"status\">На время обслуживания уведомления и ответы через MAX приостановлены. Очередь сохранена.</p>")
    ;  }else{
    ; __append("\n<p>Для почты укажите получателей в первых двух полях ниже. В уведомлении будут номер вопроса и ссылка на закрытую переписку. В личном чате MAX священник может открыть текст по кнопке «Читать». Имя и почту из полей формы бот не показывает.</p>\n<p>В очереди · ")
    ; __append(escapeFn(alerts.pending))
    ; __append("　 Ошибки за семь дней · ")
    ; __append(escapeFn(alerts.failed))
    ; __append("</p>\n")
    ;  if(alerts.mailErrors||alerts.maxErrors){
    ; __append("\n<p role=\"alert\">Не удалось передать часть уведомлений. По почте · ")
    ; __append(escapeFn(alerts.mailErrors))
    ; __append(". В MAX · ")
    ; __append(escapeFn(alerts.maxErrors))
    ; __append(". В эти числа входят и те уведомления, которые сайт ещё попробует отправить.</p>\n")
    ;  }
    ; __append("\n")
    ;  if(alerts.failed){
    ; __append("\n<form method=\"post\" action=\"/admin/priest-alerts\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><button name=\"op\" value=\"retry\">Повторить неудачные отправки</button></form>\n")
    ;  }
    ; __append("\n<h3 id=\"max\">Личные сообщения в MAX</h3>\n")
    ;  if(alerts.voice){
    ; __append("\n<p>Для диктовки указан локальный распознаватель. В ответ на вопрос отправьте одну запись до трёх минут без подписи. Проверьте текст. Чтобы исправить его, ответьте на черновик новой записью или полным текстом. Подтвердите отправку в течение десяти минут или отмените её. Запись и черновик останутся в личном чате MAX.</p>\n")
    ;  }else{
    ; __append("\n<p>Диктовка отключена. Для неё нужны FFmpeg и локальный Whisper на сервере прихода. Ответ можно написать в личном чате.</p>\n")
    ;  }
    ; __append("\n")
    ;  if(!alerts.connected){
    ; __append("\n<p>Подключите отдельного бота прихода. Для приёма ответов сайту нужен публичный адрес с HTTPS.</p>\n<form method=\"post\" action=\"/admin/priest-alerts\" autocomplete=\"off\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<label>Токен бота<input name=\"token\" type=\"password\" autocomplete=\"new-password\" maxlength=\"512\" required></label>\n<button name=\"op\" value=\"connect\">Подключить MAX</button></form>\n")
    ;  }else{
    ; __append("\n<p>Подключён бот «")
    ; __append(escapeFn(alerts.name))
    ; __append("».</p>\n")
    ;  for(const b of alerts.bindings){
    ; __append("\n<form method=\"post\" action=\"/admin/priest-alerts\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(b.id))
    ; __append("\">\n<strong>")
    ; __append(escapeFn(b.email))
    ; __append("</strong>\n")
    ;  if(b.valid){
    ; __append("\n<label><input name=\"question\" type=\"checkbox\" ")
    ; __append(escapeFn(b.kinds.includes('question')?'checked':''))
    ; __append("> Новые вопросы</label>\n<label><input name=\"letter\" type=\"checkbox\" ")
    ; __append(escapeFn(b.kinds.includes('letter')?'checked':''))
    ; __append("> Ответные письма</label>\n<button name=\"op\" value=\"edit\">Сохранить</button>\n")
    ;  }else{
    ; __append("<p>Учётная запись изменилась. Удалите привязку и создайте новую.</p>")
    ;  }
    ; __append("\n<button name=\"op\" value=\"remove\" class=\"sub\">Отключить получателя</button>\n</form>\n")
    ;  }
    ; __append("\n<details><summary>Подключить получателя</summary>\n<p>Выберите учётную запись с правом отвечать. Передайте одноразовый код лично владельцу этой записи. Он должен отправить команду боту в личном чате.</p>\n<form method=\"post\" action=\"/admin/priest-alerts\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<label>Получатель<select name=\"email\">")
    ;  for(const p of alerts.choices){
    ; __append("<option>")
    ; __append(escapeFn(p.email))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<label><input name=\"question\" type=\"checkbox\" checked> Новые вопросы</label>\n<label><input name=\"letter\" type=\"checkbox\" checked> Ответные письма</label>\n<button name=\"op\" value=\"pair\">Создать код на 10 минут</button></form></details>\n<p>Напишите боту «Меню» в личном чате. Через сутки без ответа бот напомнит о вопросе один раз. На последней странице истории можно отложить вопрос или убрать его в личный архив.</p>\n<p>В MAX нажмите «Читать» для одного сообщения или «История» для всей переписки. Выберите «Ответить» на тексте письма или на последней странице истории. Подтвердите отправку кнопкой бота. Прочитанный текст остаётся в личном чате MAX. Прихожанин получит письмо по электронной почте.</p>\n<details><summary>Отключить бота и удалить привязки</summary>\n<form method=\"post\" action=\"/admin/priest-alerts\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><button name=\"op\" value=\"disconnect\">Отключить MAX</button></form></details>\n")
    ;  }
    ;  }
    ; __append("</section>\n")
  }
  return __output;

},
"articles":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<div class=\"editorial ar-desk\">\n")
    ;  const dateOptions={timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}
const stamp=n=>n?new Date(n).toLocaleString('ru-RU',dateOptions):'—'
const dayLabel=d=>d?d.split('-').reverse().join('.'):'—'
const priest=can('priestArticles')||(can('editArticles')&&can('reviewArticles')&&can('publishArticles'))
const editable=can('editArticles')||can('priestArticles')
if(!current){
    ; __append("\n")
    ; __append( include('article-list',{stamp,dayLabel}) )
    ; __append("\n")
    ;  }else{ const latest=shown===current
const signed=shown.stage==='approved'&&doc.reviewer&&doc.checked
const quick=latest&&priest&&shown.stage!=='archive'&&!scheduled&&online?.rev!==shown.rev&&(!guarded(doc.id)||doc.permit)

    ; __append("\n<div class=\"ar-options\"><a href=\"")
    ; __append(escapeFn(queue.link()))
    ; __append("\">← К списку статей</a>\n")
    ;  if(locals.deskEnabled){
    ; __append("<a href=\"/admin/articles/desk\">Что проверить</a>")
    ;  }
    ; __append("\n<b class=\"ar-state ")
    ; __append(escapeFn(signed?'ar-ok':''))
    ; __append("\">")
    ; __append(escapeFn(signed?'Согласована':'Не согласована'))
    ; __append(" · v")
    ; __append(escapeFn(shown.rev))
    ; __append("</b>\n")
    ;  if(online){
    ; __append("<a href=\"")
    ; __append(escapeFn(publicPath(online)))
    ; __append("\" target=\"_blank\" rel=\"noopener\">На сайте · версия ")
    ; __append(escapeFn(online.rev))
    ; __append(" ↗</a>")
    ;  }
    ; __append("</div>\n")
    ;  if(signed){
    ; __append("<p>")
    ; __append(escapeFn(doc.reviewer))
    ; __append(" · ")
    ; __append(escapeFn(stamp(doc.checked)))
    ; __append(" мск</p>")
    ;  }
    ; __append("\n<div class=\"ar-record\"><div><small>В черновиках с</small>")
    ; __append(escapeFn(stamp(task.draftAt)))
    ; __append("</div>\n<div><small>Последние правки</small>")
    ; __append(escapeFn(stamp(task.editedAt)))
    ; __append("</div>\n<div><small>Публикация</small>")
    ; __append(escapeFn(online?stamp(online.due):scheduled?'Назначена · '+stamp(scheduled.due):task.publishBy?'План · '+stamp(task.publishBy):'Нет даты'))
    ; __append("</div>\n<div><small>Дополнить до</small>")
    ; __append(escapeFn(dayLabel(task.updateBy)))
    ; __append("</div></div>\n")
    ;  if(latest&&editable){
    ; __append("\n<details class=\"ar-plan\"><summary>Изменить сроки</summary>\n<form method=\"post\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(doc.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(current.rev))
    ; __append("\">\n<input type=\"hidden\" name=\"planRev\" value=\"")
    ; __append(escapeFn(task.planRev||0))
    ; __append("\">\n<label>Срок публикации по Москве<input name=\"publishBy\" type=\"datetime-local\" value=\"")
    ; __append(escapeFn(task.publishBy&&(!online||task.plannedAt>online.due)?new Date(task.publishBy+10800000).toISOString().slice(0,16):''))
    ; __append("\"></label>\n<label>Дополнить до<input name=\"updateBy\" type=\"date\" value=\"")
    ; __append(escapeFn(task.updateBy||''))
    ; __append("\"></label>\n<button name=\"op\" value=\"plan\">Сохранить сроки</button></form>\n<p>Это сроки для редакции. По ним статья автоматически не выйдет. Точное время выхода можно назначить в разделе «Выпуск материала».</p>\n</details>")
    ;  }
    ; __append("\n<p class=\"ar-who\">Прочитали версию ")
    ; __append(escapeFn(shown.rev))
    ; __append(" · ")
    ; __append(escapeFn(acknowledgements.map(r=>r.actor+' ('+stamp(r.stamp)+')').join(', ')||'ещё нет отметок'))
    ; __append("</p>\n<p>")
    ; __append(escapeFn(stages[shown.stage]))
    ; __append(" · Версия ")
    ; __append(escapeFn(shown.rev))
    ; __append(" из ")
    ; __append(escapeFn(current.rev))
    ; __append(" · ")
    ; __append(escapeFn(doc.type))
    ; __append(" · ")
    ; __append(escapeFn(doc.path))
    ; __append("</p>\n")
    ;  if(doc.id.startsWith('day-')){
    ; __append("<p><a href=\"/calendar.html?date=")
    ; __append(escapeFn(doc.id.slice(4)))
    ; __append("#gospel\" target=\"_blank\" rel=\"noopener\">Сверить отрывок и толкование</a></p>")
    ;  }
    ; __append("\n")
    ;  if(shown.comment){
    ; __append("<p class=\"feedback\">")
    ; __append(escapeFn(shown.comment))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(!latest){
    ; __append("\n<a href=\"")
    ; __append(escapeFn(queue.link({id:doc.id})))
    ; __append("\">Вернуться к текущей редакции</a>\n<details class=\"box\"><summary>Сравнить с текущей редакцией</summary>\n")
    ;  for(const k of ['title','answer','author','body','seo']){if(doc[k]===current.doc[k])continue
    ; __append("\n<div class=\"comparison\"><div><b>Версия ")
    ; __append(escapeFn(shown.rev))
    ; __append("</b><pre>")
    ; __append(escapeFn(doc[k]))
    ; __append("</pre></div><div><b>Сейчас</b><pre>")
    ; __append(escapeFn(current.doc[k]))
    ; __append("</pre></div></div>\n")
    ;  }
    ; __append("</details>\n")
    ;  }
    ; __append("\n<article class=\"reading\">\n<small>КиМ · Редакционный просмотр</small>\n<h2>")
    ; __append(escapeFn(doc.title))
    ; __append("</h2>\n")
    ;  if(doc.author){
    ; __append("<p>")
    ; __append(escapeFn(doc.author))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(doc.answer){
    ; __append("<blockquote>")
    ; __append(escapeFn(doc.answer))
    ; __append("</blockquote>")
    ;  }
    ; __append("\n")
    ;  if(books.length){
    ; __append("\n<nav aria-label=\"Другие главы молитвослова\"><strong>Молитвослов</strong><ul>\n")
    ;  for(const book of books){
    ; __append("<li><a href=\"?id=")
    ; __append(escapeFn(book.id))
    ; __append("\">")
    ; __append(escapeFn(book.title))
    ; __append("</a></li>")
    ;  }
    ; __append("\n</ul></nav>")
    ;  }
    ; __append("\n")
    ;  if(chapters.length){
    ; __append("\n<nav id=\"prayer-index\" aria-label=\"Оглавление главы\"><strong>В этой главе</strong><ol>\n")
    ;  for(const c of chapters){
    ; __append("<li><a href=\"#")
    ; __append(escapeFn(c.anchor))
    ; __append("\">")
    ; __append(escapeFn(c.title))
    ; __append("</a></li>")
    ;  }
    ; __append("\n</ol></nav>")
    ;  }
    ; __append("\n")
    ; __append( html )
    ; __append("\n")
    ;  if(chapters.length){
    ; __append("<a href=\"#prayer-index\">К оглавлению главы ↑</a>")
    ;  }
    ; __append("\n")
    ;  if(next&&!books.some(x=>x.id===next.id)){
    ; __append("<a href=\"?id=")
    ; __append(escapeFn(next.id))
    ; __append("\">Дальше · ")
    ; __append(escapeFn(next.title))
    ; __append(" →</a>")
    ;  }
    ; __append("\n</article>\n")
    ;  if(!locals.viewingOnly&&latest&&!acknowledgements.some(r=>r.actor===account)){
    ; __append("\n<form method=\"post\" class=\"ar-read\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(doc.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(shown.rev))
    ; __append("\">\n<button name=\"op\" value=\"read\">Я прочитал</button><small>Согласование и публикация не изменятся.</small>\n</form>")
    ;  }
    ; __append("\n")
    ;  if(brief){
    ; __append("<details class=\"box\"><summary>Что проверить перед выпуском</summary><p>")
    ; __append(escapeFn(brief.basis))
    ; __append("</p><p>")
    ; __append(escapeFn(brief.question))
    ; __append("</p><small>Заметка относится к исходному черновику.</small></details>")
    ;  }
    ; __append("\n")
    ;  if(evidence&&(editable||can('reviewArticles'))){
    ; __append("\n<details class=\"box\" data-source-review ")
    ; __append(escapeFn(evidence.matches?'':'open'))
    ; __append(">\n<summary>Источники и вопросы к выпуску · ")
    ; __append(escapeFn(evidence.date))
    ; __append("</summary>\n")
    ;  if(evidence.matches){
    ; __append("<p>Текст и заголовки совпадают со сверенной редакцией плана.</p>\n")
    ;  }else{
    ; __append("<p role=\"alert\">Эта версия отличается от сверенной. Заново проверьте изменённые места. Ниже приведены сведения о редакции из плана.</p>")
    ;  }
    ; __append("\n<p>")
    ; __append(escapeFn(evidence.finding))
    ; __append("</p>\n<p><strong>")
    ; __append(escapeFn(evidence.basis))
    ; __append("</strong></p>\n<ol>")
    ;  for(const ref of evidence.references){
    ; __append("\n<li>")
    ;  if(ref.href){
    ; __append("<a href=\"")
    ; __append(escapeFn(ref.href))
    ; __append("\" target=\"_blank\" rel=\"noopener noreferrer\">")
    ; __append(escapeFn(ref.label))
    ; __append("</a>")
    ;  }else{
    ; __append("<code>")
    ; __append(escapeFn(ref.label))
    ; __append("</code>")
    ;  }
    ; __append("</li>\n")
    ;  }
    ; __append("</ol>\n<p><b>Перед выпуском</b></p><p>")
    ; __append(escapeFn(evidence.question))
    ; __append("</p>\n<p>Авторство, сверку источников и богословское согласование редакция подтверждает отдельно.</p>\n</details>")
    ;  }
    ; __append("\n")
    ;  if(latest&&editable){
    ; __append("\n")
    ;  if(suggestion){
    ; __append("\n<details class=\"box\"><summary>Поиск и краткий ответ · рекомендации редактору</summary>\n<p>Запрос «")
    ; __append(escapeFn(doc.query))
    ; __append("». Вордстат за декабрь 2025 — ноябрь 2026, все регионы · ")
    ; __append(escapeFn(doc.volume))
    ; __append(".</p>\n<p><strong>")
    ; __append(escapeFn(suggestion.seo))
    ; __append("</strong></p><p>")
    ; __append(escapeFn(suggestion.answer))
    ; __append("</p>\n<p>")
    ; __append(escapeFn(suggestion.note))
    ; __append("</p>\n<p>Сверьте факты, цитаты и ссылки перед выпуском. На общей странице заголовок для поиска задаёт первый опубликованный материал по номеру. На страницах прихода сохраняется название раздела.</p>\n")
    ;  if(!doc.body.includes('https://')){

    ; __append("<p>В тексте нет внешней ссылки. Для местных сведений уточните данные в приходе. Для справки укажите источник.</p>")
    ;  }
    ; __append("\n<details><summary>Связанные темы</summary><ul>")
    ;  for(const item of suggestion.links){
    ; __append("\n<li><a href=\"/admin/articles/pilot/")
    ; __append(escapeFn(item.id))
    ; __append("\">")
    ; __append(escapeFn(item.id))
    ; __append(" · ")
    ; __append(escapeFn(item.title))
    ; __append("</a></li>")
    ;  }
    ; __append("</ul></details>\n")
    ;  if(suggestion.body!==doc.body){
    ; __append("\n<details><summary>Сравнить с текстом из редакционного плана</summary>\n<p>Ваша версия сохранена. Нужные фрагменты можно перенести в форму редактирования.</p>\n<div class=\"comparison\"><div><b>В редакции</b><pre>")
    ; __append(escapeFn(doc.body))
    ; __append("</pre></div><div><b>В плане</b><pre>")
    ; __append(escapeFn(suggestion.body))
    ; __append("</pre></div></div></details>\n")
    ;  }
    ; __append("\n</details>")
    ;  }
    ; __append("\n<form method=\"post\" class=\"ar-review\" data-complete=\"")
    ; __append(escapeFn(!issues.length))
    ; __append("\" data-permit=\"")
    ; __append(escapeFn(!!doc.permit))
    ; __append("\">\n<details class=\"box\"><summary>Внести правки и проверить данные для публикации</summary>\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(doc.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(current.rev))
    ; __append("\">\n<label>Заголовок<input name=\"title\" required maxlength=\"200\" value=\"")
    ; __append(escapeFn(doc.title))
    ; __append("\"></label>\n<label>Автор<input name=\"author\" maxlength=\"160\" value=\"")
    ; __append(escapeFn(doc.author))
    ; __append("\"></label>\n<label>Краткий ответ<textarea name=\"answer\" maxlength=\"800\" rows=\"3\">")
    ; __append(escapeFn(doc.answer))
    ; __append("</textarea></label>\n<label>Текст и ссылки на источники · Markdown<textarea name=\"body\" required maxlength=\"")
    ; __append(escapeFn(bodyLimit(doc.id)))
    ; __append("\" rows=\"19\">")
    ; __append(escapeFn(doc.body))
    ; __append("</textarea></label>\n<label>Заголовок для поиска<input name=\"seo\" maxlength=\"200\" value=\"")
    ; __append(escapeFn(doc.seo))
    ; __append("\"></label>\n")
    ;  if(needsChecks(doc.id)){
    ; __append("\n<fieldset><legend>Проверка этой версии</legend>\n")
    ;  if(doc.sourceBy){
    ; __append("<p>Предыдущая сверка — ")
    ; __append(escapeFn(doc.sourceBy))
    ; __append("</p>")
    ;  }
    ; __append("\n<label>Издание, страница или ссылка на источник<input name=\"sourceNote\" maxlength=\"400\" value=\"")
    ; __append(escapeFn(doc.sourceNote||''))
    ; __append("\"></label>\n<label><input name=\"verified\" type=\"checkbox\" value=\"yes\"> Сверил текст с источником</label>\n<label>На каком основании можно опубликовать текст<input name=\"rightsNote\" maxlength=\"400\" value=\"")
    ; __append(escapeFn(doc.rightsNote||''))
    ; __append("\"></label>\n<label><input name=\"rightsOK\" type=\"checkbox\" value=\"yes\"> Проверил право на публикацию текста и цитат</label>\n<label><input name=\"linksOK\" type=\"checkbox\" value=\"yes\"> Проверил ссылки и действие в конце текста</label>\n<label>Кто отвечает за выпуск<input name=\"responsible\" maxlength=\"160\" value=\"")
    ; __append(escapeFn(doc.responsible||''))
    ; __append("\"></label>\n<label>Дата разбора после выпуска по Москве<input type=\"date\" name=\"reviewDate\" value=\"")
    ; __append(escapeFn(doc.reviewDate||''))
    ; __append("\"></label>\n<p>После правки проверьте новую версию и поставьте отметки заново.</p></fieldset>")
    ;  }
    ; __append("\n<label>Что изменилось<input name=\"comment\" maxlength=\"1200\"></label>\n<p>После сохранения откроется новая версия черновика. Её потребуется проверить заново.</p>\n<button name=\"op\" value=\"save\" formnovalidate>Сохранить и посмотреть</button>\n</details>\n")
    ;  if(quick){
    ; __append("\n<div class=\"ar-decision\">\n<h2>Согласование</h2>\n")
    ;  if(issues.length){
    ; __append("<p>Заполните данные для публикации выше. Осталось проверить — ")
    ; __append(escapeFn(issues.join(', ')))
    ; __append(".</p>")
    ;  }
    ; __append("\n<p>")
    ; __append(escapeFn(locals.workstation?'После согласования статья появится только на этом компьютере. На Render она не отправится.':'Статья с вашими правками сразу появится на сайте.'))
    ; __append(" Снять её сможет только администратор.</p>\n<input type=\"hidden\" name=\"online\" value=\"")
    ; __append(escapeFn(online?.token||''))
    ; __append("\">\n<label>Подпись на сайте<input name=\"reviewer\" required maxlength=\"120\" placeholder=\"Имя и сан\"></label>\n<p role=\"alert\" hidden></p>\n<button name=\"op\" value=\"approvePublish\">")
    ; __append(escapeFn(locals.workstation?'Согласовать и открыть на местном сайте':'Согласовать и выложить на сайт'))
    ; __append("</button>\n</div>")
    ;  }
    ; __append("\n</form>")
    ;  }
    ; __append("\n")
    ;  if(!locals.viewingOnly){
    ; __append( include('release',{latest}) )
    ;  }
    ; __append("\n")
    ;  for(const cycle of cycles){
    ; __append("<details class=\"box\"><summary>Цикл · ")
    ; __append(escapeFn(cycle.title))
    ; __append("</summary><p>")
    ; __append(escapeFn(cycle.hint))
    ; __append("</p><ol>")
    ;  for(const step of cycle.steps){
    ; __append("<li>")
    ;  if(step.ready&&step.id!==doc.id){
    ; __append("<a href=\"?id=")
    ; __append(escapeFn(step.id))
    ; __append("\">")
    ; __append(escapeFn(step.title))
    ; __append("</a>")
    ;  }else{
    ; __append(escapeFn(step.title))
    ; __append(escapeFn(step.ready?'':' (до импорта)'))
    ;  }
    ; __append("</li>")
    ;  }
    ; __append("</ol></details>")
    ;  }
    ; __append("\n<p>")
    ; __append(escapeFn(topicsFor(doc.id).map(t=>t.title).join(' · ')))
    ; __append("</p>\n")
    ;  if(brief){
    ; __append("\n")
    ;  if(brief.phrase===doc.query){
    ; __append("<p>Поиск по сайту и Вордстат № ")
    ; __append(escapeFn(doc.ws))
    ; __append(" · ")
    ; __append(escapeFn(doc.query))
    ; __append("</p>\n")
    ;  }else{
    ; __append("<p>Поиск по сайту · ")
    ; __append(escapeFn(doc.query))
    ; __append("</p>\n")
    ;  if(brief.phrase){
    ; __append("<p>Близкий запрос Вордстата № ")
    ; __append(escapeFn(doc.ws))
    ; __append(" · ")
    ; __append(escapeFn(brief.phrase))
    ; __append("</p>")
    ;  }
    ;  }
    ; __append("\n")
    ;  }else{
    ; __append("<p>")
    ; __append(escapeFn(doc.ws&&doc.ws!=='—'?'Вордстат № '+doc.ws:'Поисковый запрос'))
    ; __append(" · ")
    ; __append(escapeFn(doc.query))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(!locals.viewingOnly){
    ; __append("<form method=\"post\" class=\"workflow\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(doc.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(current.rev))
    ; __append("\">\n")
    ;  if(!latest&&can('editArticles')){
    ; __append("\n<input type=\"hidden\" name=\"version\" value=\"")
    ; __append(escapeFn(shown.rev))
    ; __append("\"><button name=\"op\" value=\"restore\">Восстановить как новый черновик</button>\n")
    ;  }else if(latest){
    ; __append("\n")
    ;  if(current.stage==='review'&&can('reviewArticles')){
    ; __append("\n<label>Подпись проверяющего для сайта<input name=\"reviewer\" maxlength=\"120\" placeholder=\"Имя и сан\"></label>\n<label>Замечания проверяющего<textarea name=\"comment\" maxlength=\"1200\"></textarea></label>\n")
    ;  if(!needsChecks(doc.id)||!issues.length&&(!guarded(doc.id)||doc.permit)){
    ; __append("<button name=\"op\" value=\"approve\">Проверено</button>")
    ;  }
    ; __append("<button name=\"op\" value=\"return\">Вернуть с замечаниями</button>\n")
    ;  }
    ; __append("\n")
    ;  if(can('editArticles')&&current.stage!=='archive'){
    ; __append("\n")
    ;  if(current.stage==='draft'){
    ; __append("<button name=\"op\" value=\"edit\">Взять в редактуру</button>")
    ;  }
    ; __append("\n")
    ;  if(['draft','editing'].includes(current.stage)){
    ; __append("\n")
    ;  if(doc.author&&(!needsChecks(doc.id)||!issues.length&&(!guarded(doc.id)||doc.permit))){
    ; __append("<button name=\"op\" value=\"submit\">Передать на богословскую проверку</button>")
    ;  }else if(!doc.author){
    ; __append("<p>Чтобы передать текст на проверку, укажите автора.</p>")
    ;  }
    ; __append("\n")
    ;  }
    ; __append("\n")
    ;  if(!online||can('withdrawArticles')){
    ; __append("<button name=\"op\" value=\"archive\">В архив</button>")
    ;  }
    ;  }
    ;  }
    ; __append("\n</form>")
    ;  }
    ; __append("\n<h2>История версий</h2>\n")
    ;  for(const v of versions){
    ; __append("<a class=\"story\" href=\"")
    ; __append(escapeFn(queue.link({id:doc.id,version:v.rev})))
    ; __append("\"><span>")
    ; __append(escapeFn(v.rev))
    ; __append("</span><span>")
    ; __append(escapeFn(stages[v.stage]))
    ; __append(" · ")
    ; __append(escapeFn(v.actor))
    ; __append(" ")
    ; __append(escapeFn(v.comment))
    ; __append("</span><span>")
    ; __append(escapeFn(new Date(v.created).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})))
    ; __append(" мск</span></a>")
    ;  }
    ; __append("\n")
    ;  }
    ; __append("\n</div>\n")
  }
  return __output;

},
"article-list":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  const f=queue,selected=(left,right)=>left===right?'selected':'',allDrafts=[...missing.filter(a=>Number(a.id)>0),...additional]
    ; __append("\n<div class=\"ar-options\">\n")
    ;  if(can('editArticles')&&typeof uploadDrafts!=='undefined'&&uploadDrafts.length){
    ; __append("\n")
    ;  }
    ; __append("\n")
    ;  if(can('editArticles')&&(missing.length||additional.length)){
    ; __append("\n<details class=\"ar-import\" ")
    ; __append(escapeFn(!count?'open':''))
    ; __append(">\n<summary>Добавить черновики <b>")
    ; __append(escapeFn(allDrafts.length||''))
    ; __append("</b></summary>\n<div class=\"ar-sources\">\n")
    ;  for(const [key,label] of [['first','Материалы 01–12'],['second','Материалы 13–24'],['third','Материалы 25–50'],['fourth','Материалы 51–100'],['new','Статьи 101–124'],['book','Домашний молитвослов'],['rules','Молитвослов · четыре главы'],['full','Молитвослов · полные правила и последования'],['days','Беседы по Евангелию']]){
 const group=[...missing,...additional].filter(a=>batch(a.id)===key);if(!group.length)continue
    ; __append("\n<details><summary>")
    ; __append(escapeFn(label))
    ; __append(" · ")
    ; __append(escapeFn(group.length))
    ; __append("</summary>\n")
    ;  for(const a of group){
    ; __append("<details><summary>")
    ; __append(escapeFn(a.id))
    ; __append(" · ")
    ; __append(escapeFn(a.title))
    ; __append("</summary><p>")
    ; __append(escapeFn(a.type))
    ; __append(" · ")
    ; __append(escapeFn(a.path))
    ; __append(" ")
    ;  if(a.volume){
    ; __append("· Вордстат за год, все регионы — ")
    ; __append(escapeFn(a.volume))
    ;  }
    ; __append("</p>")
    ;  if(a.answer){
    ; __append("<p>")
    ; __append(escapeFn(a.answer))
    ; __append("</p>")
    ;  }
    ; __append("<pre>")
    ; __append(escapeFn(a.body))
    ; __append("</pre></details>")
    ;  }
    ; __append("\n<form method=\"post\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"batch\" value=\"")
    ; __append(escapeFn(key))
    ; __append("\"><input type=\"hidden\" name=\"ids\" value=\"")
    ; __append(escapeFn(group.map(x=>x.id).join(',')))
    ; __append("\">\n<button name=\"op\" value=\"import\">Добавить в черновики</button></form></details>\n")
    ;  }
    ; __append("\n")
    ;  if(allDrafts.length){
    ; __append("\n<form method=\"post\" class=\"ar-all\">\n<p>Эти статьи ещё не добавлены. Сохранённые правки останутся на месте. Посетители сайта черновиков не увидят.</p>\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"batch\" value=\"all\"><input type=\"hidden\" name=\"ids\" value=\"")
    ; __append(escapeFn(allDrafts.map(x=>x.id).join(',')))
    ; __append("\">\n<button name=\"op\" value=\"import\">Добавить все статьи · ")
    ; __append(escapeFn(allDrafts.length))
    ; __append("</button>\n</form>")
    ;  }
    ; __append("\n</div></details>")
    ;  }
    ; __append("\n")
    ;  if(!locals.viewingOnly){
    ; __append("\n<p>")
    ; if(locals.deskEnabled){
    ; __append("<a href=\"/admin/articles/desk\">Что проверить</a>　")
    ; }
    ; __append("<a href=\"/admin/articles/series\">Календарь выпусков · 52 выпуска на 90 дней</a></p>\n<details class=\"ar-extra\"><summary>План и календарь</summary>\n<details class=\"box\"><summary>Проверить первые 12 материалов на сайте</summary>\n<p>Закрытый просмотр последней версии. До импорта показываем исходный текст.</p>\n")
    ;  for(const a of [...library.pilot].filter(a=>Number(a.id)<=12).sort((a,b)=>a.id.localeCompare(b.id))){
    ; __append("\n<p><a href=\"/admin/articles/pilot/")
    ; __append(escapeFn(a.id))
    ; __append("\">")
    ; __append(escapeFn(a.id))
    ; __append(" · ")
    ; __append(escapeFn(a.title))
    ; __append("</a> — ")
    ; __append(escapeFn(stages[a.stage]||'До импорта'))
    ; __append("</p>")
    ;  }
    ; __append("</details>\n")
    ;  if(Math.min(reserve.days,reserve.notes)<7){
    ; __append("<p>Запас меньше недели. Проверьте календарь чтений и бесед.</p>")
    ;  }
    ; __append("\n")
    ; __append( include('calendar-plan') )
    ; __append( include('library') )
    ; __append("</details>")
    ;  }
    ; __append("</div>\n")
    ;  if(!count){
    ; __append("<p>Пока нет черновиков. ")
    ; __append(escapeFn(can('editArticles')?'Добавьте статьи из плана.':'Редактор сможет добавить их из плана.'))
    ; __append("</p>")
    ;  }else{
    ; __append("\n<nav class=\"ar-tabs\" aria-label=\"Состояние статей\">\n")
    ;  for(const [key,label] of [['','Все'],['pending','Не согласованы'],['approved','Согласованы'],['unread','Я не читал'],['online','На сайте'],['extra','№ 101–124'],['batch149','№ 125–160'],['batch150','№ 161–200']]){if(['extra','batch149','batch150'].includes(key)&&!f.counts[key])continue;
    ; __append("\n<a href=\"")
    ; __append(escapeFn(f.link({filter:key,status:'',page:1})))
    ; __append("\" ")
    ;  if(f.filter===key&&!status){
    ; __append("aria-current=\"page\"")
    ;  }
    ; __append(">")
    ; __append(escapeFn(label))
    ; __append(" <b>")
    ; __append(escapeFn(key?f.counts[key]:count))
    ; __append("</b></a>\n")
    ;  }
    ; __append("</nav>\n<details class=\"ar-filters\" open><summary>Поиск, тематика и сортировка</summary>\n<form class=\"ar-search\" method=\"get\" action=\"/admin/articles\">\n")
    ;  if(status){
    ; __append("<input type=\"hidden\" name=\"status\" value=\"")
    ; __append(escapeFn(status))
    ; __append("\">")
    ;  }
    ; __append("\n<label>Поиск<input type=\"search\" name=\"q\" maxlength=\"200\" value=\"")
    ; __append(escapeFn(q))
    ; __append("\" placeholder=\"Название, текст или сотрудник\"></label>\n<label>Тематика<select name=\"topic\"><option value=\"\">Все темы</option>")
    ;  for(const [k,v] of f.themes){
    ; __append("<option value=\"")
    ; __append(escapeFn(k))
    ; __append("\" ")
    ; __append(escapeFn(selected(k,f.topic)))
    ; __append(">")
    ; __append(escapeFn(v))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<label>Показать<select name=\"filter\"><option value=\"\">Все статьи</option>")
    ;  for(const [k,v] of Object.entries(f.filters)){if(['extra','batch149','batch150'].includes(k)&&!f.counts[k])continue;
    ; __append("<option value=\"")
    ; __append(escapeFn(k))
    ; __append("\" ")
    ; __append(escapeFn(selected(k,f.filter)))
    ; __append(">")
    ; __append(escapeFn(v))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<label>Сортировка<select name=\"sort\">")
    ;  for(const [k,v] of Object.entries(f.labels)){
    ; __append("<option value=\"")
    ; __append(escapeFn(k))
    ; __append("\" ")
    ; __append(escapeFn(selected(k,f.sort)))
    ; __append(">")
    ; __append(escapeFn(v))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<button>Найти</button>\n</form></details>\n<div class=\"ar-summary\"><span>Найдено <strong>")
    ; __append(escapeFn(f.total))
    ; __append("</strong> из ")
    ; __append(escapeFn(count))
    ; __append(" · Время московское</span>\n")
    ;  if(q||status||f.filter||f.topic||f.sort!=='draft'){
    ; __append("<a href=\"/admin/articles\">Сбросить фильтры</a>")
    ;  }
    ; __append("\n")
    ;  if(f.counts.late){
    ; __append("<a href=\"/admin/articles?filter=late\" class=\"ar-late\">Срок прошёл · ")
    ; __append(escapeFn(f.counts.late))
    ; __append("</a>")
    ;  }
    ; __append("\n</div>\n<details class=\"ar-status\"><summary>Этап работы")
    ; __append(escapeFn(status?' · '+stages[status]:''))
    ; __append("</summary>\n")
    ;  for(const [k,v] of Object.entries(stages)){
    ; __append("<a href=\"")
    ; __append(escapeFn(f.link({status:k,filter:'',page:1})))
    ; __append("\">")
    ; __append(escapeFn(v))
    ; __append("</a> ")
    ;  }
    ; __append("</details>\n")
    ;  if(!f.total){
    ; __append("<p>Совпадений нет. <a href=\"/admin/articles\">Показать все материалы</a></p>")
    ;  }else{
    ; __append("\n<div class=\"ar-list\">\n<div class=\"ar-head\"><span>Статья и тема</span><span>Согласование</span><span>Публикация</span><span>Дополнение</span><span>Прочитали</span></div>\n")
    ;  let previous=''; for(const a of f.items){
 if(f.sort==='topic'&&!f.topic&&previous!==a.categories[0].title){previous=a.categories[0].title;
    ; __append("<h2 class=\"ar-group\">")
    ; __append(escapeFn(previous))
    ; __append("</h2>")
    ;  }
    ; __append("\n<a class=\"story ar-row\" href=\"")
    ; __append(escapeFn(f.link({id:a.id})))
    ; __append("\">\n<div class=\"ar-title\"><small>")
    ; __append(escapeFn(a.categories.map(t=>t.title).join(' · ')))
    ; __append("</small><strong>")
    ; __append(escapeFn(a.title))
    ; __append("</strong>\n<small>№ ")
    ; __append(escapeFn(a.id))
    ; __append(" · В черновиках с ")
    ; __append(escapeFn(stamp(a.draftAt)))
    ; __append("</small></div>\n<div><b class=\"ar-state ")
    ; __append(escapeFn(a.approved?'ar-ok':''))
    ; __append("\">")
    ; __append(escapeFn(a.approved?'Согласована':a.stage==='archive'?'Архив':'Не согласована'))
    ; __append("</b>\n<small>")
    ; __append(escapeFn(a.approved?a.reviewer:stages[a.stage]))
    ; __append(" · v")
    ; __append(escapeFn(a.rev))
    ; __append("</small>\n")
    ;  if(a.approved){
    ; __append("<small>")
    ; __append(escapeFn(stamp(a.checked)))
    ; __append("</small>")
    ;  }
    ; __append("</div>\n<div><em>Публикация</em>\n")
    ;  if(a.online){
    ; __append("<strong class=\"ar-live\">На сайте · v")
    ; __append(escapeFn(a.online.rev))
    ; __append("</strong><small>")
    ; __append(escapeFn(stamp(a.online.due)))
    ; __append("</small>")
    ;  if(a.online.firstPublished&&a.online.firstPublished!==a.online.due){
    ; __append("<small>Впервые · ")
    ; __append(escapeFn(stamp(a.online.firstPublished)))
    ; __append("</small>")
    ;  }
    ;  }
    ; __append("\n")
    ;  if(a.planned){
    ; __append("<strong>")
    ; __append(escapeFn(a.scheduled?'Запланирована':'В плане'))
    ; __append("</strong><small class=\"")
    ; __append(escapeFn(a.publishLate?'ar-late':''))
    ; __append("\">")
    ; __append(escapeFn(stamp(a.planned)))
    ; __append("</small>\n")
    ;  }else if(!a.online){
    ; __append("Нет даты")
    ;  }
    ; __append("</div>\n<div><em>Дополнение</em>\n")
    ;  if(a.update){
    ; __append("<strong class=\"")
    ; __append(escapeFn(a.updateLate?'ar-late':''))
    ; __append("\">")
    ; __append(escapeFn(a.updateBy?'До ':'Проверить '))
    ; __append(escapeFn(dayLabel(a.update)))
    ; __append("</strong>")
    ;  }else{
    ; __append("Нет срока")
    ;  }
    ; __append("\n")
    ;  if(a.editedAt){
    ; __append("<small>Правки · ")
    ; __append(escapeFn(stamp(a.editedAt)))
    ; __append("</small>")
    ;  }
    ; __append("</div>\n<div><em>Прочитали</em>\n")
    ;  if(a.readers.length){ for(const r of a.readers){
    ; __append("<strong>")
    ; __append(escapeFn(r.actor))
    ; __append("</strong><small>")
    ; __append(escapeFn(stamp(r.stamp)))
    ; __append("</small>")
    ;  } }else{
    ; __append("<small>Нет отметок</small>")
    ;  }
    ; __append("</div>\n</a>")
    ;  }
    ; __append("</div>\n")
    ;  if(f.pages>1){
    ; __append("<nav class=\"ar-pages\" aria-label=\"Страницы списка\">")
    ;  for(let i=1;i<=f.pages;i++){
    ; __append("<a href=\"")
    ; __append(escapeFn(f.link({page:i})))
    ; __append("\" ")
    ;  if(i===f.page){
    ; __append("aria-current=\"page\"")
    ;  }
    ; __append(">")
    ; __append(escapeFn(i))
    ; __append("</a>")
    ;  }
    ; __append("</nav>")
    ;  }
    ; __append("\n")
    ;  } }
    ; __append("\n")
  }
  return __output;

},
"calendar-plan":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<details class=\"box\"><summary>Чтения и беседы · ближайшие 14 дней</summary>\n")
    ;  if(can("editArticles")){
    ; __append("<form method=\"post\" action=\"/admin/articles\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><label>Беседа на другую дату <input required name=\"day\" type=\"date\" min=\"")
    ; __append(escapeFn(firstReading))
    ; __append("\" max=\"")
    ; __append(escapeFn(lastReading))
    ; __append("\"></label> <button name=\"op\" value=\"newDay\">Добавить черновик</button></form>")
    ;  }
    ; __append("\n<p>Запас чтений — ")
    ; __append(escapeFn(reserve.days))
    ; __append(" дн. Беседы без пропусков — ")
    ; __append(escapeFn(reserve.notes))
    ; __append(" дн. Учитываем опубликованные и назначенные не позже начала своего дня по Москве.</p>\n")
    ;  if(reserve.days<7||reserve.notes<7){
    ; __append("<b role=\"alert\">Запас меньше недели</b>")
    ;  }
    ; __append("\n<p>Первый день без чтения — ")
    ; __append(escapeFn(reserve.first))
    ; __append(". Без готовой беседы — ")
    ; __append(escapeFn(reserve.next))
    ; __append(".</p>\n")
    ;  for(const d of fortnight){
    ; __append("\n<div class=\"box\"><a href=\"/calendar.html?date=")
    ; __append(escapeFn(d.day))
    ; __append("#gospel\" target=\"_blank\" rel=\"noopener\">")
    ; __append(escapeFn(d.day))
    ; __append(" · ")
    ; __append(escapeFn(d.ref||'Нет чтения'))
    ; __append("</a>\n")
    ;  if(d.source){
    ; __append(" · <a href=\"")
    ; __append(escapeFn(d.source))
    ; __append("\" target=\"_blank\" rel=\"noopener\">Сверить источник</a>")
    ;  }
    ; __append("\n")
    ;  if(d.doc){
    ; __append("<p><a href=\"?id=")
    ; __append(escapeFn(d.doc.id))
    ; __append("\">")
    ; __append(escapeFn(stages[d.doc.stage]))
    ; __append(" · ")
    ; __append(escapeFn(d.doc.title))
    ; __append("</a></p>\n")
    ;  if(d.doc.online){
    ; __append("Опубликовано")
    ;  }else if(d.doc.scheduled){
    ; __append("Запланировано")
    ; __append(escapeFn(d.ready?'':' после начала дня'))
    ;  }
    ; __append("\n")
    ;  }else if(d.ref&&can('editArticles')){
    ; __append("\n<form method=\"post\" action=\"/admin/articles\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"day\" value=\"")
    ; __append(escapeFn(d.day))
    ; __append("\"><button name=\"op\" value=\"newDay\">")
    ; __append(escapeFn(d.note?'Взять готовый черновик':'Начать беседу'))
    ; __append("</button></form>\n")
    ;  }
    ; __append("</div>")
    ;  }
    ; __append("</details>\n<details class=\"box\"><summary>Сезонные публикации · 2027</summary>\n<p>Вордстат · все регионы, снимок 28 декабря 2026 года. В календаре видны только выпущенные материалы. Окончание сезона убирает ссылку из подборки, сам материал остаётся по прежнему адресу.</p>\n")
    ;  for(const s of seasonal){
    ; __append("<section class=\"box\"><h2>")
    ; __append(escapeFn(s.title))
    ; __append("</h2>\n<p>")
    ; __append(escapeFn(s.phase))
    ; __append(" · начать ")
    ; __append(escapeFn(s.start))
    ; __append(" · показывать с ")
    ; __append(escapeFn(s.from))
    ; __append(" по ")
    ; __append(escapeFn(s.until))
    ; __append("</p>\n<p>Запрос №")
    ; __append(escapeFn(s.ws))
    ; __append(" · ")
    ; __append(escapeFn(s.peak))
    ; __append(" — ")
    ; __append(escapeFn(s.count.toLocaleString('ru-RU')))
    ; __append(" из ")
    ; __append(escapeFn(s.annual.toLocaleString('ru-RU')))
    ; __append(" за год</p>\n")
    ;  for(const a of s.items){
    ; __append("<p>")
    ;  if(a.rev){
    ; __append("<a href=\"?id=")
    ; __append(escapeFn(a.id))
    ; __append("\">")
    ; __append(escapeFn(a.title))
    ; __append("</a> · ")
    ; __append(escapeFn(a.online?'На сайте':a.scheduled?'Запланировано':stages[a.stage]))
    ; __append("\n")
    ;  }else{
    ; __append(escapeFn(a.title))
    ; __append(" · импортируйте партию ")
    ; __append(escapeFn(a.id<=12?'01–12':a.id<=24?'13–24':'25–50'))
    ;  }
    ; __append("</p>")
    ;  }
    ; __append("</section>")
    ;  }
    ; __append("</details>\n")
  }
  return __output;

},
"library":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  for(const [title,items] of [['Первые выпуски',library.pilot],['Молитвослов',library.books]]){
    ; __append("\n<details class=\"box\" data-release-queue><summary>")
    ; __append(escapeFn(title))
    ; __append(" · готово ")
    ; __append(escapeFn(items.filter(a=>!a.issues.length).length))
    ; __append(" из ")
    ; __append(escapeFn(items.length))
    ; __append("</summary>\n<p>Готовыми считаются проверенные версии, которые уже на сайте или запланированы к выпуску. Для материалов 51–100 и всех глав молитвослова нужен отдельный допуск владельца.</p>\n")
    ;  for(const a of items){
    ; __append("<p>\n")
    ;  if(a.rev){
    ; __append("<a href=\"?id=")
    ; __append(escapeFn(a.id))
    ; __append("\">")
    ; __append(escapeFn(a.id))
    ; __append(" · ")
    ; __append(escapeFn(a.title))
    ; __append("</a> · ")
    ; __append(escapeFn(stages[a.stage]))
    ; __append("\n")
    ;  }else if(Number(a.id)){
    ; __append("<a href=\"/admin/articles/pilot/")
    ; __append(escapeFn(a.id))
    ; __append("\">")
    ; __append(escapeFn(a.id))
    ; __append(" · ")
    ; __append(escapeFn(a.title))
    ; __append("</a> · до импорта\n")
    ;  }else{
    ; __append(escapeFn(a.title))
    ; __append(" · до импорта")
    ;  }
    ; __append("\n")
    ;  if(a.rev&&a.issues.length){
    ; __append("<br>Осталось проверить — ")
    ; __append(escapeFn(a.issues.join(', ')))
    ;  }
    ; __append("\n")
    ;  if(a.online){
    ; __append(" · На сайте версия ")
    ; __append(escapeFn(a.online.rev))
    ;  }
    ; __append("\n")
    ;  if(a.scheduled){
    ; __append(" · Запланирована версия ")
    ; __append(escapeFn(a.scheduled.rev))
    ;  }
    ; __append("\n")
    ;  if(a.reviewDate){
    ; __append(" · ")
    ; __append(escapeFn(a.reviewDue?'Пора оценить результат':'Дата разбора'))
    ; __append(" ")
    ; __append(escapeFn(a.reviewDate))
    ;  }
    ; __append("</p>")
    ;  }
    ; __append("\n</details>")
    ;  }
    ; __append("\n<details class=\"box\"><summary>Библиотека · 100 материалов по десять</summary>\n")
    ;  if(library.paused){
    ; __append("<p>Расширение после сотого материала на паузе. Проверьте незавершённые партии и недельный запас календаря.</p>")
    ;  }
    ; __append("\n<h3>Каких тем не хватило читателям</h3>\n<p>Добровольные отметки после поиска. Считаем обращения за 28 и 90 дней, без текста запроса и данных посетителя.</p>\n")
    ;  if(!library.demand.length){
    ; __append("<p>Пока нет отметок.</p>")
    ;  }
    ; __append("\n")
    ;  for(const r of library.demand){
    ; __append("<p>")
    ; __append(escapeFn(r.title))
    ; __append(" · 28 дней — ")
    ; __append(escapeFn(r.n28))
    ; __append(" · 90 дней — ")
    ; __append(escapeFn(r.n90))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  for(const b of library.batches){
    ; __append("\n<details class=\"box\"><summary>")
    ; __append(escapeFn(b.start))
    ; __append("–")
    ; __append(escapeFn(b.end))
    ; __append(" · готово ")
    ; __append(escapeFn(b.ready))
    ; __append(" из 10</summary>\n")
    ;  for(const a of b.items){
    ; __append("<p><a href=\"/admin/articles/pilot/")
    ; __append(escapeFn(a.id))
    ; __append("\">")
    ; __append(escapeFn(a.id))
    ; __append(" · ")
    ; __append(escapeFn(a.title))
    ; __append("</a>\n")
    ;  if(a.rev){
    ; __append(" · <a href=\"?id=")
    ; __append(escapeFn(a.id))
    ; __append("\">Карточка</a>")
    ;  }else{
    ; __append(" · до импорта")
    ;  }
    ; __append("<br>\n")
    ; __append(escapeFn(a.query))
    ; __append(" · Вордстат за год — ")
    ; __append(escapeFn(a.volume||'—'))
    ; __append(" · далее №")
    ; __append(escapeFn(a.next))
    ; __append("<br>\n")
    ; __append(escapeFn(a.issues.length?'Осталось проверить — '+a.issues.join(', '):'Проверено'))
    ; __append("\n")
    ;  if(a.reviewDate){
    ; __append(" · ")
    ; __append(escapeFn(a.reviewDue?'Пора оценить результат':'Анализ'))
    ; __append(" ")
    ; __append(escapeFn(a.reviewDate))
    ;  }
    ; __append("</p>")
    ;  }
    ; __append("\n</details>")
    ;  }
    ; __append("</details>\n")
  }
  return __output;

},
"release":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<section class=\"box\">\n<h2>Выпуск материала</h2>\n")
    ;  if(needsChecks(doc.id)){
    ; __append("\n<p>Версия ")
    ; __append(escapeFn(shown.rev))
    ; __append(" · ")
    ; __append(escapeFn(publicPath(doc)))
    ; __append("</p>\n")
    ;  if(doc.sourceNote){
    ; __append("<p>Источник — ")
    ; __append(escapeFn(doc.sourceNote))
    ; __append(". ")
    ; __append(escapeFn(doc.sourceBy?'Сверил — '+doc.sourceBy:'Сверка не подтверждена.'))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(doc.rightsNote){
    ; __append("<p>Основание для публикации — ")
    ; __append(escapeFn(doc.rightsNote))
    ; __append(". ")
    ; __append(escapeFn(doc.rightsBy?'Проверил — '+doc.rightsBy:'Права не подтверждены.'))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(doc.linksOK){
    ; __append("<p>Ссылки и действие проверены.</p>")
    ;  }
    ; __append("\n")
    ;  if(doc.responsible){
    ; __append("<p>За выпуск отвечает ")
    ; __append(escapeFn(doc.responsible))
    ; __append(".</p>")
    ;  }
    ; __append("\n")
    ;  if(doc.reviewer){
    ; __append("<p>Богословская проверка — ")
    ; __append(escapeFn(doc.reviewer))
    ; __append(".</p>")
    ;  }
    ; __append("\n")
    ;  if(doc.reviewDate){
    ; __append("<p>Дата разбора — ")
    ; __append(escapeFn(doc.reviewDate))
    ; __append(".</p>")
    ;  }
    ; __append("\n")
    ;  if(latest&&issues.length&&online?.rev!==shown.rev&&scheduled?.rev!==shown.rev){
    ; __append("<p>Осталось проверить — ")
    ; __append(escapeFn(issues.join(', ')))
    ; __append(".</p>")
    ;  }
    ; __append("\n")
    ;  if(guarded(doc.id)){
    ; __append("\n")
    ;  if(doc.permit){
    ; __append("<p>Владелец допустил текст версии ")
    ; __append(escapeFn(doc.permit.rev))
    ; __append(" к богословской проверке. После правок потребуется новый допуск.</p>\n")
    ;  }else{
    ; __append("<p>Для этой версии выпуск закрыт. После сверки карточки владелец сайта может допустить её к богословской проверке.</p>")
    ;  }
    ; __append("\n")
    ;  if(latest&&primary&&can('publishArticles')){
    ; __append("\n")
    ;  if(!doc.permit&&!issues.length&&['draft','editing'].includes(current.stage)){
    ; __append("\n<form method=\"post\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(doc.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(shown.rev))
    ; __append("\">\n<label><input type=\"checkbox\" name=\"confirm\" value=\"yes\" required> Карточку и текст версии ")
    ; __append(escapeFn(shown.rev))
    ; __append(" проверил. Допускаю к проверке только этот текст.</label>\n<button name=\"op\" value=\"allow\">Допустить к богословской проверке</button>\n<p>Публикацию нужно будет подтвердить отдельно.</p>\n</form>")
    ;  }
    ; __append("\n")
    ;  if(doc.permit||online||scheduled){
    ; __append("\n<details><summary>Отозвать допуск</summary>\n<form method=\"post\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(doc.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(shown.rev))
    ; __append("\">\n<input type=\"hidden\" name=\"online\" value=\"")
    ; __append(escapeFn(online?.token||''))
    ; __append("\"><input type=\"hidden\" name=\"scheduled\" value=\"")
    ; __append(escapeFn(scheduled?.token||''))
    ; __append("\">\n<label><input type=\"checkbox\" name=\"confirm\" value=\"yes\" required> Вернуть карточку в черновики для повторной проверки")
    ; __append(escapeFn(online?', снять с сайта версию '+online.rev:''))
    ; __append(escapeFn(scheduled?', отменить выпуск версии '+scheduled.rev:''))
    ; __append(".</label>\n<button name=\"op\" value=\"revoke\">Отозвать допуск для этой карточки</button>\n</form></details>")
    ;  }
    ; __append("\n")
    ;  } } }
    ; __append("\n")
    ;  if(!online&&!scheduled){
    ; __append("На сайте пока нет.")
    ;  }
    ; __append("\n")
    ;  for(const [item,label,op] of [[online,'На сайте','withdraw'],[scheduled,'Запланировано','cancel']]){if(!item)continue
    ; __append("\n<p>")
    ; __append(escapeFn(label))
    ; __append(" · <a href=\"?id=")
    ; __append(escapeFn(item.id))
    ; __append("&amp;version=")
    ; __append(escapeFn(item.rev))
    ; __append("\">Версия ")
    ; __append(escapeFn(item.rev))
    ; __append("</a> · ")
    ; __append(escapeFn(new Date(item.due).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})))
    ; __append(" мск</p>\n")
    ;  if(op==='withdraw'){
    ; __append("<a href=\"")
    ; __append(escapeFn(publicPath(item)))
    ; __append("\" target=\"_blank\" rel=\"noopener\">Посмотреть на сайте ↗</a>")
    ;  }
    ; __append("\n")
    ;  if(op==='withdraw'?can('withdrawArticles'):can('publishArticles')){
    ; __append("\n<form method=\"post\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(item.id))
    ; __append("\"><input type=\"hidden\" name=\"token\" value=\"")
    ; __append(escapeFn(item.token))
    ; __append("\">\n<button name=\"op\" value=\"")
    ; __append(escapeFn(op))
    ; __append("\">")
    ; __append(escapeFn(op==='withdraw'?'Снять с сайта':'Отменить выпуск'))
    ; __append("</button></form>\n")
    ;  } }
    ; __append("\n")
    ;  if(latest&&can('publishArticles')&&current.stage==='approved'&&!scheduled&&online?.rev!==shown.rev){
    ; __append("\n")
    ;  if(!issues.length&&doc.reviewer&&doc.checked&&(!guarded(doc.id)||doc.permit)){
    ; __append("\n<form class=\"filter\" method=\"post\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(doc.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(shown.rev))
    ; __append("\">\n<button name=\"op\" value=\"publish\" formnovalidate>Опубликовать сейчас</button>\n<label>Дата и время по Москве<input type=\"datetime-local\" name=\"when\" required></label>\n<button name=\"op\" value=\"schedule\">Запланировать</button></form>\n")
    ;  }else{
    ; __append("<p>Уточните данные в карточке и передайте текст на повторную проверку.</p>")
    ;  } }
    ; __append("\n<p>При правках на сайте остаётся прежняя версия. Снять публикацию может только администратор.</p>\n</section>\n")
  }
  return __output;

},
"photo-editor":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;
 const originals=r.photos||(r.image?[{image:r.image,alt:r.alt||''}]:[])
 const noun=s==='build'?'этапа':s==='merch'?'товара':isAlbum?'альбома':'фотографии'
 const hint=s==='build'?'Например, «Фундамент»':s==='merch'?'Например, «Набор открыток»':'Например, «Рождественский молебен»'

    ; __append("\n<form method=\"post\" enctype=\"multipart/form-data\" action=\"")
    ; __append(escapeFn(url))
    ; __append("\" class=\"ph-editor\" data-mode=\"")
    ; __append(escapeFn(isAlbum?'album':'photo'))
    ; __append("\" data-section=\"")
    ; __append(escapeFn(s))
    ; __append("\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(r.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(r.rev))
    ; __append("\">\n<input type=\"hidden\" name=\"kind\" value=\"")
    ; __append(escapeFn(isAlbum?'album':'photo'))
    ; __append("\">\n<div class=\"ph-info ph-pane\">\n<h2>")
    ; __append(escapeFn(s==='build'?'Об этапе':s==='merch'?'О товаре':isAlbum?'Об альбоме':'О фотографии'))
    ; __append("</h2>\n<label>Название ")
    ; __append(escapeFn(noun))
    ; __append("<input name=\"title\" maxlength=\"120\" required value=\"")
    ; __append(escapeFn(r.title))
    ; __append("\" placeholder=\"")
    ; __append(escapeFn(hint))
    ; __append("\"></label>\n<label>Описание<textarea name=\"body\" rows=\"4\" maxlength=\"4000\" placeholder=\"")
    ; __append(escapeFn(s==='build'?'Какие работы запланированы или уже выполнены?':s==='merch'?'Материалы, размеры, особенности':'Что происходило в этот день?'))
    ; __append("\">")
    ; __append(escapeFn(r.body))
    ; __append("</textarea></label>\n<div class=\"ph-fields\">\n")
    ;  if(s==='merch'){
    ; __append("<label>Цена, ₽<input name=\"price\" type=\"number\" min=\"1\" value=\"")
    ; __append(escapeFn(r.price))
    ; __append("\" placeholder=\"Не указана\"></label>\n")
    ;  }else{
    ; __append("<label>Дата<input type=\"date\" name=\"date\" value=\"")
    ; __append(escapeFn(r.date))
    ; __append("\"></label>")
    ;  }
    ; __append("\n<label>Порядок на странице<input type=\"number\" min=\"0\" max=\"9999\" name=\"position\" required value=\"")
    ; __append(escapeFn(r.position??(items.length+1)*10))
    ; __append("\"></label>\n</div>\n")
    ;  if(s==='build'){
    ; __append("<label>Состояние этапа<select name=\"status\"><option value=\"\">Не указывать</option>")
    ;  states.forEach(t=>{
    ; __append("<option ")
    ; __append(escapeFn(t===r.status?'selected':''))
    ; __append(">")
    ; __append(escapeFn(t))
    ; __append("</option>")
    ;  })
    ; __append("</select></label>")
    ;  }
    ; __append("\n")
    ;  if(s==='events'){
    ; __append("\n<details class=\"ph-extras\" ")
    ; __append(escapeFn(r.venue||r.address||r.eventConfirmed?'open':''))
    ; __append(">\n<summary>Место и адрес события</summary>\n<label>Место проведения<input name=\"venue\" maxlength=\"160\" value=\"")
    ; __append(escapeFn(r.venue||''))
    ; __append("\"></label>\n<label>Адрес<input name=\"address\" maxlength=\"300\" value=\"")
    ; __append(escapeFn(r.address||''))
    ; __append("\"></label>\n<label class=\"ph-confirm\"><input type=\"checkbox\" name=\"eventConfirmed\" value=\"yes\" ")
    ; __append(escapeFn(r.eventConfirmed?'checked':''))
    ; __append("> Дата и место мероприятия подтверждены. Добавить разметку события после публикации.</label>\n</details>\n")
    ;  }
    ; __append("\n</div>\n<section class=\"ph-media ph-pane\" aria-labelledby=\"ph-label\">\n<div class=\"ph-title\"><h2 id=\"ph-label\">")
    ; __append(escapeFn(isAlbum?'Фотографии альбома':'Фотография'))
    ; __append("</h2>\n")
    ;  if(isAlbum){
    ; __append("<span class=\"ph-count\">")
    ; __append(escapeFn(originals.length))
    ; __append(" из 12</span>")
    ;  }else if(s==='build'){
    ; __append("<span>Необязательно</span>")
    ;  }
    ; __append("</div>\n<div class=\"ph-work\">\n<div class=\"ph-tiles\">")
    ;  for(const item of originals){
    ; __append("\n<figure><img src=\"")
    ; __append(escapeFn(photo(item)))
    ; __append("\" alt=\"")
    ; __append(escapeFn(item.alt||''))
    ; __append("\"></figure>\n")
    ;  }
    ; __append("</div>\n<label class=\"ph-drop\" for=\"ph-file\">\n<input id=\"ph-file\" type=\"file\" name=\"photo\" accept=\"image/png,image/webp,image/jpeg\" aria-describedby=\"ph-formats\" aria-label=\"")
    ; __append(escapeFn(isAlbum?'Добавить фотографии':'Выбрать фотографию'))
    ; __append("\" ")
    ; __append(escapeFn(isAlbum?'multiple':''))
    ; __append(" ")
    ; __append(escapeFn(!r.image&&s!=='build'?'required':''))
    ; __append(">\n<svg class=\"ph-art\" viewBox=\"0 0 96 78\" aria-hidden=\"true\">\n<g transform=\"rotate(-12 44 38)\" fill=\"#d9e8df\" stroke=\"#90b5a7\"><rect x=\"14\" y=\"12\" width=\"56\" height=\"48\" rx=\"6\"/></g>\n<g transform=\"rotate(6 52 42)\" stroke=\"#508575\" fill=\"#fffefb\">\n<rect x=\"24\" y=\"17\" width=\"56\" height=\"48\" rx=\"6\"/>\n<rect x=\"30\" y=\"23\" width=\"44\" height=\"34\" rx=\"3\" stroke=\"none\" fill=\"#ecf4ee\"/>\n<circle cx=\"61\" cy=\"33\" r=\"5\" stroke=\"none\" fill=\"#deb36d\"/>\n<path d=\"M30 46 41 36q2-2 4 0l11 12 6-5q2-2 4 0l8 7v4q0 3-3 3H33q-3 0-3-3Z\" stroke=\"none\" fill=\"#73a18d\"/>\n<path d=\"m30 52 11-9 10 10 10-7 13 9q0 2-3 2H33q-3 0-3-3Z\" fill=\"#38745e\" stroke=\"none\"/></g>\n<circle fill=\"#16554e\" stroke=\"#f4f8f4\" stroke-width=\"3\" cx=\"77\" cy=\"61\" r=\"13\"/><path stroke=\"white\" stroke-width=\"2\" d=\"M77 56v10m-5-5h10\"/>\n</svg>\n<strong class=\"ph-prompt\">")
    ; __append(escapeFn(isAlbum?'Перетащите фотографии сюда':'Перетащите фотографию сюда'))
    ; __append("</strong>\n<span class=\"ph-choose\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 16V4m-5 5 5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4\"/></svg><span>")
    ; __append(escapeFn(isAlbum?'Выбрать фотографии':'Выбрать фото'))
    ; __append("</span></span>\n</label>\n</div>\n<p class=\"ph-formats\" id=\"ph-formats\">JPEG, PNG или WebP · до 8 МБ")
    ; __append(escapeFn(isAlbum?' на фото, до 32 МБ за раз':''))
    ; __append(" · до 32 Мп</p>\n<p class=\"ph-warning\" role=\"alert\" hidden></p>\n<div aria-live=\"polite\" class=\"ph-sr\"></div>\n")
    ;  if(isAlbum){
    ; __append("\n<input type=\"hidden\" name=\"cover\" value=\"")
    ; __append(escapeFn(r.cover??0))
    ; __append("\">\n<p class=\"ph-tip\" hidden>Перетащите снимок или используйте стрелки, чтобы изменить порядок. Звезда отмечает обложку.</p>\n")
    ;  }else{
    ; __append("\n<label>Описание изображения<input name=\"alt\" maxlength=\"250\" value=\"")
    ; __append(escapeFn(r.alt||''))
    ; __append("\" placeholder=\"Что изображено на снимке?\"></label>\n")
    ;  if(s==='events'&&edit){
    ; __append("<a class=\"ph-convert\" href=\"?edit=")
    ; __append(escapeFn(r.id))
    ; __append("&amp;kind=album\">Создать альбом из этого фото</a>")
    ;  }
    ; __append("\n")
    ;  }
    ; __append("\n<noscript><p>После выбора фотографии сохраните запись. Для предпросмотра, подписей и сортировки в альбоме включите JavaScript.</p></noscript>\n</section>\n<div class=\"ph-actions\">\n<button name=\"action\" value=\"publish\">")
    ; __append(escapeFn(r.published?'Обновить на сайте':'Опубликовать'))
    ; __append("</button>\n<button class=\"ph-muted\" name=\"action\" value=\"draft\">")
    ; __append(escapeFn(r.published?'Снять с публикации':'Сохранить черновик'))
    ; __append("</button>\n<a href=\"")
    ; __append(escapeFn(url))
    ; __append("\">Отмена</a>\n</div>\n</form>\n")
  }
  return __output;

},
"photo-gallery":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  const count=items.filter(i=>i.kind==='album').length
    ; __append("\n<section class=\"ph-gallery\" aria-label=\"Фото и альбомы\">\n<div class=\"ph-toolbar\">\n<div class=\"ph-filters\" role=\"group\" aria-label=\"Показать в галерее\" hidden>\n")
    ;  for(const [key,text,n] of [['all','Все',items.length],['album','Альбомы',count],['photo','Фото',items.length-count]]){
    ; __append("\n<button type=\"button\" aria-pressed=\"")
    ; __append(escapeFn(key==='all'))
    ; __append("\" data-filter=\"")
    ; __append(escapeFn(key))
    ; __append("\">")
    ; __append(escapeFn(text))
    ; __append(" <span>")
    ; __append(escapeFn(n))
    ; __append("</span></button>\n")
    ;  }
    ; __append("\n</div>\n<p>На сайте · ")
    ; __append(escapeFn(items.filter(i=>i.published).length))
    ; __append("　 Черновики · ")
    ; __append(escapeFn(items.filter(i=>!i.published).length))
    ; __append("</p>\n</div>\n<div class=\"ph-library\">\n")
    ;  for(const item of items){ const group=item.kind==='album'
    ; __append("\n<a class=\"row ph-card\" data-type=\"")
    ; __append(escapeFn(group?'album':'photo'))
    ; __append("\" ")
    ;  if(write){
    ; __append("href=\"?edit=")
    ; __append(escapeFn(item.id))
    ; __append("\"")
    ;  }
    ; __append(">\n<div class=\"ph-cover\"><img src=\"")
    ; __append(escapeFn(photo(item)))
    ; __append("\" alt=\"")
    ; __append(escapeFn(item.alt||''))
    ; __append("\" loading=\"lazy\">\n")
    ;  if(group){
    ; __append("<span class=\"ph-chip\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"6\" y=\"6\" width=\"15\" height=\"15\" rx=\"2\"/><path d=\"M3 17V5q0-2 2-2h12\"/></svg>Альбом · ")
    ; __append(escapeFn(item.photos.length))
    ; __append(" фото</span>")
    ;  }
    ; __append("\n</div>\n<div class=\"ph-meta\"><h3>")
    ; __append(escapeFn(item.title))
    ; __append("</h3>\n<div><span class=\"ph-state\" data-live=\"")
    ; __append(escapeFn(!!item.published))
    ; __append("\">")
    ; __append(escapeFn(item.published?'На сайте':'Черновик'))
    ; __append("</span>\n")
    ;  if(item.date){
    ; __append("<time datetime=\"")
    ; __append(escapeFn(item.date))
    ; __append("\">")
    ; __append(escapeFn(item.date.split('-').reverse().join('.')))
    ; __append("</time>")
    ;  }
    ; __append("</div></div>\n</a>\n")
    ;  }
    ; __append("\n</div>\n<p class=\"ph-empty\" ")
    ; __append(escapeFn(items.length?'hidden':''))
    ; __append(">Пока нет фотографий.</p>\n")
    ;  if(items.length){
    ; __append("<p class=\"ph-footnote\">На главной видны первые четыре публикации. От каждого альбома показывается обложка.</p>")
    ;  }
    ; __append("\n</section>\n")
  }
  return __output;

},
"visit":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<details class=\"box\" ")
    ; __append(escapeFn(visits.length?'open':''))
    ; __append("><summary>Расписание богослужений · ")
    ; __append(escapeFn(visits.filter(v=>!v.cancelled).length))
    ; __append("</summary>\n<p>В календаре встречи собраны по месяцам. Ближайшую дату видно также на главной и в контактах. После начала службы карточка исчезнет.</p>\n")
    ;  const pictures=items.filter(i=>i.section==='events'&&i.published&&i.image)
for(const v of [...visits,null]){
    ; __append("\n<details ")
    ; __append(escapeFn(!v&&!visits.length?'open':''))
    ; __append(">\n<summary>")
    ; __append(escapeFn(v?v.day.split('-').reverse().join('.')+' · '+v.time+' МСК · '+(v.service||'Молебен')+(v.cancelled?' · Отменено':''):'Добавить богослужение'))
    ; __append("</summary>\n<form method=\"post\" action=\"/admin/visit/schedule\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n")
    ;  if(v){
    ; __append("<input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(v.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(v.rev))
    ; __append("\">")
    ;  }
    ; __append("\n<label>Название богослужения<input name=\"service\" maxlength=\"100\" required value=\"")
    ; __append(escapeFn(v?.service||'Молебен'))
    ; __append("\"></label>\n<label>Место и адрес<input name=\"place\" maxlength=\"250\" required value=\"")
    ; __append(escapeFn(v?.place||'Шушары, улица Евгения Котова, поклонный крест'))
    ; __append("\"></label>\n<label>Дата<input type=\"date\" name=\"day\" required value=\"")
    ; __append(escapeFn(v?.day))
    ; __append("\"></label>\n<label>Время по Москве<input type=\"time\" name=\"time\" required value=\"")
    ; __append(escapeFn(v?.time))
    ; __append("\"></label>\n<p>Укажите только проверенные сведения. Остальные поля можно оставить пустыми.</p>\n<label>Широта места встречи<input name=\"latitude\" inputmode=\"decimal\" maxlength=\"12\" value=\"")
    ; __append(escapeFn(v?.latitude))
    ; __append("\"></label>\n<label>Долгота места встречи<input name=\"longitude\" inputmode=\"decimal\" maxlength=\"12\" value=\"")
    ; __append(escapeFn(v?.longitude))
    ; __append("\"></label>\n<label>Как пройти к месту встречи<textarea name=\"approach\" maxlength=\"400\">")
    ; __append(escapeFn(v?.approach))
    ; __append("</textarea></label>\n<label>Остановки и маршруты транспорта<textarea name=\"transport\" maxlength=\"400\">")
    ; __append(escapeFn(v?.transport))
    ; __append("</textarea></label>\n<label>Где можно оставить машину<textarea name=\"parking\" maxlength=\"400\">")
    ; __append(escapeFn(v?.parking))
    ; __append("</textarea></label>\n<label>Фото подхода к месту встречи из открытой галереи<select name=\"photo\"><option value=\"\">Без фотографии</option>\n")
    ;  for(const image of pictures){
    ; __append("<option value=\"")
    ; __append(escapeFn(image.id))
    ; __append(":")
    ; __append(escapeFn(image.rev))
    ; __append("\" ")
    ; __append(escapeFn(image.id===v?.photo&&image.rev===v?.photoRev?'selected':''))
    ; __append(">")
    ; __append(escapeFn(image.title))
    ; __append("</option>")
    ;  }
    ; __append("\n</select></label>\n")
    ;  if(v?.photo&&!pictures.some(i=>i.id===v.photo&&i.rev===v.photoRev)){
    ; __append("<p>Фотография изменилась или снята с публикации. Выберите её заново, если она подходит.</p>")
    ;  }
    ; __append("\n<label>Сообщение для тех, кто собирается на службу<textarea name=\"note\" maxlength=\"250\">")
    ; __append(escapeFn(v?.cancelled?'':v?.note))
    ; __append("</textarea></label>\n<label><input name=\"confirm\" type=\"checkbox\" required value=\"yes\"> Настоятель подтвердил название, дату, время и место. Я проверил сведения о дороге и текст объявления.</label>\n<button name=\"op\" value=\"")
    ; __append(escapeFn(v?'move':'add'))
    ; __append("\">")
    ; __append(escapeFn(v?(v.cancelled?'Вернуть в расписание':'Сохранить изменения'):'Опубликовать в расписании'))
    ; __append("</button>\n</form>\n")
    ;  if(v&&!v.cancelled){
    ; __append("<details><summary>Отменить богослужение</summary>\n<form method=\"post\" action=\"/admin/visit/schedule\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(v.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(v.rev))
    ; __append("\">\n<label>Что сообщить об отмене<textarea name=\"note\" maxlength=\"250\"></textarea></label>\n<label><input type=\"checkbox\" required name=\"cancel\" value=\"yes\"> Настоятель подтвердил отмену.</label>\n<button name=\"op\" value=\"remove\">Объявить об отмене</button></form></details>\n")
    ;  }else if(v?.cancelled){
    ; __append("<p>Сообщение об отмене появилось в календаре и контактах. ")
    ; __append(escapeFn(v.note))
    ; __append("</p>")
    ;  }
    ; __append("\n</details>")
    ;  }
    ; __append("</details>\n")
  }
  return __output;

},
"giving":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  if(section==='build'){ for(const [key,label] of Object.entries(goals)){const r=reports[key]
    ; __append("\n<details class=\"box\"><summary>")
    ; __append(escapeFn(label))
    ; __append(" · публичный отчёт</summary>\n<form method=\"post\" action=\"/admin/giving/report\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"goal\" value=\"")
    ; __append(escapeFn(key))
    ; __append("\">\n<label>")
    ; __append(escapeFn(key==='build'?'Этап строительства':'Отчётный период'))
    ; __append("<input name=\"period\" maxlength=\"160\" value=\"")
    ; __append(escapeFn(r.period))
    ; __append("\"></label>\n<label>Текущие нужды<textarea name=\"needs\" maxlength=\"800\">")
    ; __append(escapeFn(r.needs))
    ; __append("</textarea></label>\n<div class=\"fields\">")
    ;  for(const [k,v] of Object.entries({target:'Цель',raised:'Собрано',spent:'Потрачено'})){
    ; __append("\n<label>")
    ; __append(escapeFn(v))
    ; __append(", ₽<input type=\"number\" min=\"")
    ; __append(escapeFn(k==='target'?1:0))
    ; __append("\" name=\"")
    ; __append(escapeFn(k))
    ; __append("\" value=\"")
    ; __append(escapeFn(r[k]))
    ; __append("\"></label>")
    ;  }
    ; __append("</div>\n<label>Дата сверки<input type=\"date\" name=\"date\" value=\"")
    ; __append(escapeFn(r.date))
    ; __append("\"></label>\n<label>На что пошли средства<textarea name=\"report\" maxlength=\"800\">")
    ; __append(escapeFn(r.report))
    ; __append("</textarea></label>\n<p>Неизвестные суммы оставьте пустыми. Указывайте общие итоги по учёту прихода. Тестовые операции в них не входят.</p>\n<button>Опубликовать отчёт</button></form></details>\n")
    ;  }}else{
    ; __append("\n<details class=\"box\" ")
    ; __append(escapeFn(demoPayment?'open':''))
    ; __append("><summary>Проверка пожертвований · только DEMO</summary>\n<p>Эти операции не меняют сбор на сайте. Сверяйте результат после возвращения из банка.</p>\n")
    ;  if(demoPayment){
    ; __append("\n<p>Тестовый заказ создан. ")
    ; __append(escapeFn(goals[demoPayment.goal]))
    ; __append(" · ")
    ; __append(escapeFn(demoPayment.amount))
    ; __append(" ₽.</p>\n<p><a class=\"btn\" href=\"")
    ; __append(escapeFn(demoPayment.url))
    ; __append("\" target=\"_blank\" rel=\"noopener noreferrer\">Открыть тестовую форму банка</a></p>\n<p>После обновления страницы ссылка исчезнет. Чтобы проверить платёж, нажмите «Сверить» у нужного заказа.</p>\n")
    ;  }else if(payments.ready){
    ; __append("<form method=\"post\" action=\"/admin/giving/init\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(payments.key))
    ; __append("\">\n<label>Назначение<select required name=\"goal\"><option value=\"\">Выберите цель</option>")
    ;  for(const [key,label] of Object.entries(goals)){
    ; __append("<option value=\"")
    ; __append(escapeFn(key))
    ; __append("\">")
    ; __append(escapeFn(label))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<label>Сумма, ₽<input required type=\"number\" name=\"amount\" min=\"1\" max=\"9999999\"></label><button>Создать тестовый заказ</button></form>\n")
    ;  }else{
    ; __append("<p>Для проверки нужен HTTPS и тестовый терминал DEMO.</p>")
    ;  }
    ; __append("\n")
    ;  for(const x of payments.totals){
    ; __append("<p>")
    ; __append(escapeFn(goals[x.goal]))
    ; __append(" · подтверждено в тесте ")
    ; __append(escapeFn(x.total/100))
    ; __append(" ₽</p>")
    ;  }
    ; __append("\n")
    ;  for(const x of payments.rows){
    ; __append("<details><summary>")
    ; __append(escapeFn(goals[x.goal]))
    ; __append(" · ")
    ; __append(escapeFn(x.amount/100))
    ; __append(" ₽ · ")
    ; __append(escapeFn(x.state))
    ; __append(" ")
    ; __append(escapeFn(x.issue))
    ; __append("</summary>\n<p>Заказ ")
    ; __append(escapeFn(x.id))
    ; __append(" · Платёж ")
    ; __append(escapeFn(x.payment||'проверяется'))
    ; __append("</p>\n<form method=\"post\" action=\"/admin/giving/sync\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(x.id))
    ; __append("\"><button>Сверить</button>\n")
    ;  if(!x.issue&&['NEW','AUTHORIZED','CONFIRMED'].includes(x.state)){
    ; __append("<label><input type=\"checkbox\" name=\"confirm\" value=\"yes\"> Подтверждаю полную отмену или возврат</label><button formaction=\"/admin/giving/cancel\">Отменить тестовый платёж</button>")
    ;  }
    ; __append("</form></details>")
    ;  }
    ; __append("\n</details>")
    ;  }
    ; __append("\n")
  }
  return __output;

},
"questions":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;
const date=t=>new Date(t).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})
const stages={draft:'Черновик',review:'На согласовании',approved:'Согласовано',published:'На сайте'}
const delivery={incoming:'Письмо прихожанина',sending:'Отправляется',sent:'Принято почтовым сервером',failed:'Отправка не подтверждена',unknown:'Проверьте отправку перед повтором'}

    ; __append("\n<div class=\"q-tools\"><a href=\"/admin/questions\">Все вопросы</a>\n<a href=\"?unread=1\">Непрочитанные · ")
    ; __append(escapeFn(unreadCount))
    ; __append("</a>\n<span class=\"mail-health\">")
    ; __append(escapeFn(questions.mailbox.state))
    ;  if(questions.mailbox.time){
    ; __append(" · ")
    ; __append(escapeFn(date(questions.mailbox.time)))
    ; __append(" МСК")
    ;  }
    ; __append("\n")
    ;  if(questions.mailbox.skipped){
    ; __append(" · Проверьте в ящике письма без текста или сверх лимита (")
    ; __append(escapeFn(questions.mailbox.skipped))
    ; __append(")")
    ;  }
    ; __append("</span></div>\n")
    ;  if(!questions.rows.length){
    ; __append("<p>")
    ; __append(escapeFn(questions.unread?'Нет непрочитанных вопросов.':'Вопросов пока нет.'))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  for(const q of questions.rows){
 const d=q.draft, last=q.replies?.at(-1)
 const locked=last?.state==='sending'&&!q.verifyDelivery
 const actions=()=>{
    ; __append("\n <input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(q.rev))
    ; __append("\">\n ")
    ;  }
    ; __append("\n<article class=\"box q-item\" id=\"q-")
    ; __append(escapeFn(q.id))
    ; __append("\">\n <details class=\"thread\" ")
    ; __append(escapeFn(questions.open===q.id?'open':''))
    ; __append(">\n <summary><span class=\"thread-line\">\n <span>")
    ;  if(!q.seen){
    ; __append("<b class=\"dot\" aria-label=\"Не прочитан\">●</b> ")
    ;  }
    ; __append(escapeFn(q.topic))
    ; __append("</span>\n <span class=\"excerpt\">")
    ; __append(escapeFn(last?.state==='incoming'?last.body.slice(0,160):q.question.slice(0,160)))
    ; __append("</span>\n <span class=\"stage\">")
    ; __append(escapeFn(q.status||'Новый'))
    ; __append(escapeFn(d?' · '+stages[d.stage]:''))
    ; __append(escapeFn(q.overdueSince?' · Ждёт сутки или дольше':''))
    ; __append(escapeFn(q.verifyDelivery?' · Проверьте отправку':''))
    ; __append("</span>\n <time>")
    ; __append(escapeFn(date(last?.time||q.created).slice(0,-3)))
    ; __append("</time></span></summary>\n <div class=\"q-tools\"><strong>")
    ; __append(escapeFn(q.status||'Новый'))
    ; __append("</strong>\n ")
    ;  if(!q.seen){
    ; __append("<b class=\"q-count\">Не прочитан</b>")
    ;  }
    ; __append("\n <small>№ ")
    ; __append(escapeFn(q.id))
    ; __append(" · ")
    ; __append(escapeFn(date(q.created)))
    ; __append(" МСК · ")
    ; __append(escapeFn(q.visibility==='private'?'Только личный ответ':'Автор разрешил публикацию'))
    ; __append("</small></div>\n <h2>")
    ; __append(escapeFn(q.topic))
    ; __append("</h2>\n <p class=\"q-copy\">")
    ; __append(escapeFn(q.question))
    ; __append("</p>\n <p>")
    ; __append(escapeFn(q.name))
    ; __append(" · ")
    ; __append(escapeFn(q.email))
    ; __append("</p>\n ")
    ;  if(q.overdueSince){
    ; __append("<p>Вопрос ждёт ответа с ")
    ; __append(escapeFn(date(q.overdueSince)))
    ; __append(" МСК.</p>")
    ;  }
    ; __append("\n ")
    ;  if(q.verifyDelivery){
    ; __append("<p role=\"alert\"><strong>Почтовый сервер не подтвердил отправку.</strong> Прежде чем отвечать снова, проверьте в почте, ушло ли письмо.</p>")
    ;  }
    ; __append("\n ")
    ;  if(locked){
    ; __append("<p>Ответ отправляется. Обновите страницу через минуту.</p>")
    ;  }else{
    ; __append("\n <form class=\"q-tools\" method=\"post\" action=\"/admin/questions/")
    ; __append(escapeFn(q.id))
    ; __append("\">")
    ;  actions()
    ; __append("\n <button name=\"op\" value=\"")
    ; __append(escapeFn(q.seen?'unread':'read'))
    ; __append("\">")
    ; __append(escapeFn(q.seen?'Отметить непрочитанным':'Прочитано'))
    ; __append("</button>\n ")
    ;  if(can('replyQuestions')&&q.status!=='В работе'){
    ; __append("<button name=\"op\" value=\"work\">")
    ; __append(escapeFn(q.status?'Вернуть в работу':'Взять в работу'))
    ; __append("</button>")
    ;  }
    ; __append("\n </form>")
    ;  }
    ; __append("\n ")
    ;  if(last){
    ; __append("<details open><summary>Переписка · ")
    ; __append(escapeFn(q.replies.length))
    ; __append("</summary>\n ")
    ;  for(const r of q.replies){
    ; __append("<p><small>")
    ; __append(escapeFn(date(r.time)))
    ; __append(" · ")
    ; __append(escapeFn(r.actor))
    ; __append(" · ")
    ; __append(escapeFn(r===last&&r.state==='sending'&&q.verifyDelivery?delivery.unknown:delivery[r.state]))
    ; __append("</small></p><p class=\"q-copy\">")
    ; __append(escapeFn(r.body))
    ; __append("</p>")
    ;  }
    ; __append("</details>")
    ;  }
    ; __append("\n ")
    ;  if(!locked&&can('replyQuestions')){
    ; __append("\n <details><summary>Ответить лично</summary>\n ")
    ;  if(enabled){
    ; __append("\n <form method=\"post\" action=\"/admin/questions/")
    ; __append(escapeFn(q.id))
    ; __append("\">")
    ;  actions()
    ; __append("\n <label>Письмо для ")
    ; __append(escapeFn(q.email))
    ; __append("<textarea name=\"body\" required maxlength=\"6000\" rows=\"6\">")
    ; __append(escapeFn(last?.state==='failed'?last.body:''))
    ; __append("</textarea></label>\n <button name=\"op\" value=\"reply\">Отправить ответ</button></form>\n ")
    ;  }else{
    ; __append("<p>Для отправки письма настройте SMTP на сервере прихода.</p>")
    ;  }
    ; __append("</details>\n ")
    ;  }
    ; __append("\n ")
    ;  if(q.visibility==='public'&&!locked){
    ; __append("\n <details ")
    ; __append(escapeFn(d?'open':''))
    ; __append("><summary>Для сайта · ")
    ; __append(escapeFn(d?stages[d.stage]:'Подготовить ответ'))
    ; __append("</summary>\n ")
    ;  if(d){
    ; __append("<h3>")
    ; __append(escapeFn(d.title))
    ; __append("</h3><p>")
    ; __append(escapeFn(questions.topics.find(t=>t.key===d.category)?.title||"Без подборки"))
    ; __append("</p><p class=\"q-copy\">")
    ; __append(escapeFn(d.answer))
    ; __append("</p>\n ")
    ;  if(q.live){
    ; __append("<a href=\"/questions.html#answer-")
    ; __append(escapeFn(q.id))
    ; __append("\">Посмотреть на сайте</a>")
    ;  }
    ; __append("\n <details><summary>История согласования</summary>\n ")
    ;  for(const event of q.decisions){
    ; __append("<p>")
    ; __append(escapeFn(date(event.time)))
    ; __append(" · ")
    ; __append(escapeFn(event.actor))
    ; __append(" · ")
    ; __append(escapeFn(stages[event.stage]))
    ; __append("</p>")
    ;  }
    ; __append("</details>\n ")
    ;  }
    ; __append("\n ")
    ;  if(can('draftQuestions')&&!q.live){
    ; __append("\n <details ")
    ; __append(escapeFn(d?'':'open'))
    ; __append("><summary>Редактировать текст</summary>\n <p>Уберите имена, контакты и обстоятельства, по которым можно узнать человека. После правок нужно повторное согласование.</p>\n <form method=\"post\" action=\"/admin/questions/")
    ; __append(escapeFn(q.id))
    ; __append("\">")
    ;  actions()
    ; __append("\n <label>Подборка в библиотеке<select name=\"category\"><option value=\"\">Без подборки</option>")
    ;  for(const t of questions.topics){
    ; __append("<option value=\"")
    ; __append(escapeFn(t.key))
    ; __append("\" ")
    ; __append(escapeFn(t.key===d?.category?'selected':''))
    ; __append(">")
    ; __append(escapeFn(t.title))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n <label>Вопрос для сайта<input required maxlength=\"300\" name=\"title\" value=\"")
    ; __append(escapeFn(d?.title||''))
    ; __append("\"></label>\n <label>Публичный ответ<textarea required maxlength=\"6000\" rows=\"6\" name=\"answer\">")
    ; __append(escapeFn(d?.answer||''))
    ; __append("</textarea></label>\n <button name=\"op\" value=\"draft\">Сохранить черновик</button></form></details>\n ")
    ;  }
    ; __append("\n ")
    ;  if(d){
    ; __append("<form method=\"post\" action=\"/admin/questions/")
    ; __append(escapeFn(q.id))
    ; __append("\">")
    ;  actions()
    ; __append("\n ")
    ;  if(d.stage==='draft'&&can('draftQuestions')){
    ; __append("<button name=\"op\" value=\"submit\">Передать на согласование</button>\n ")
    ;  }else if(d.stage==='review'&&can('reviewQuestions')){
    ; __append("\n <label><input type=\"checkbox\" name=\"checked\" value=\"yes\" required> Проверил содержание и убедился, что автора нельзя узнать</label>\n <div class=\"q-tools\"><button name=\"op\" value=\"approve\">Согласовать</button><button name=\"op\" value=\"revise\" formnovalidate>Вернуть на доработку</button></div>\n ")
    ;  }else if(d.stage==='approved'&&can('publishQuestions')){
    ; __append("<button name=\"op\" value=\"publish\">Опубликовать на сайте</button>\n ")
    ;  }else if(q.live&&can('publishQuestions')){
    ; __append("<button name=\"op\" value=\"withdraw\">Снять с сайта</button>")
    ;  }
    ; __append("\n </form>")
    ;  }
    ; __append("</details>")
    ;  }
    ; __append("\n</details></article>\n")
    ;  }
    ; __append("\n")
    ;  if(questions.more){
    ; __append("<a href=\"?before=")
    ; __append(escapeFn(questions.rows.at(-1).id))
    ; __append("&amp;stamp=")
    ; __append(escapeFn(questions.rows.at(-1).activity))
    ; __append("&amp;unread=")
    ; __append(escapeFn(Number(questions.unread)))
    ; __append("\">Ранее полученные вопросы</a>")
    ;  }
    ; __append("\n")
  }
  return __output;

},
"worship":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  const date=d=>d.split('-').reverse().join('.')
const period=(from?'&from='+from:'')+(to?'&to='+to:'')
    ; __append("\n<form class=\"tools nd-day\" method=\"get\" action=\"/admin/notes\">\n<label>Дата службы<input required name=\"day\" type=\"date\" value=\"")
    ; __append(escapeFn(day))
    ; __append("\"></label>\n<button>Показать</button>\n<details class=\"nd-period\" ")
    ; __append(escapeFn(from||to?'open':''))
    ; __append(">\n<summary>Период приёма новых записок</summary>\n<div><label>С<input name=\"from\" type=\"date\" value=\"")
    ; __append(escapeFn(from))
    ; __append("\"></label>\n<label>По<input name=\"to\" type=\"date\" value=\"")
    ; __append(escapeFn(to))
    ; __append("\"></label></div>\n</details></form>\n<p id=\"dateHint\" hidden role=\"status\">Нажмите «Показать», чтобы открыть списки на новую дату.</p>\n<div class=\"nd-shortcuts\"><a href=\"#choose\">Добавить к службе · ")
    ; __append(escapeFn(inbox.length))
    ; __append("</a><a href=\"#lists\">Списки и печать ↓</a></div>\n")
    ; __append( include('notes-inbox',{period}) )
    ; __append("\n<details id=\"choose\" class=\"box\" ")
    ; __append(escapeFn(groups.length?'':'open'))
    ; __append("><summary>Добавить к службе · ")
    ; __append(escapeFn(inbox.length))
    ; __append("</summary>\n")
    ;  if(inbox.length){
    ; __append("\n<form method=\"post\" action=\"/admin/notes/worship\">")
    ; __append(include('worship-fields'))
    ; __append("\n<p>Проверьте имена и выберите только записки одного вида требы. Совпадающие имена сохраняются.</p>\n")
    ;  for(const kind of ['health','repose']){const batch=inbox.filter(n=>n.kind===kind);if(!batch.length)continue
    ; __append("\n<fieldset><legend>")
    ; __append(escapeFn(batch[0].title))
    ; __append("</legend><label><input type=\"checkbox\" class=\"all\"> Выбрать все доступные</label>\n")
    ;  for(const n of batch){
    ; __append("<label class=\"entry\"><input type=\"checkbox\" name=\"id\" value=\"")
    ; __append(escapeFn(n.id))
    ; __append("\" ")
    ; __append(escapeFn(n.received>day?'disabled':''))
    ; __append("> ")
    ; __append(escapeFn(date(n.received)))
    ; __append(" · ")
    ; __append(escapeFn(n.lines.join(', ')))
    ; __append("</label>")
    ;  }
    ; __append("</fieldset>\n")
    ;  }
    ; __append("\n<div class=\"tools\"><label>Вид требы<select name=\"rite\">")
    ;  for(const [k,v] of Object.entries(rites)){
    ; __append("<option value=\"")
    ; __append(escapeFn(k))
    ; __append("\">")
    ; __append(escapeFn(v))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<button name=\"op\" value=\"assign\">Добавить на ")
    ; __append(escapeFn(date(day)))
    ; __append("</button></div></form>\n")
    ;  }else{
    ; __append("<p>Нет новых записок за выбранное время. Свободные просьбы доступны в разделе «Все записки и просьбы».</p>")
    ;  }
    ; __append("</details>\n<section id=\"lists\">\n<div class=\"nd-heading\"><h2>Списки на ")
    ; __append(escapeFn(date(day)))
    ; __append("</h2><a href=\"#all-notes\">К запискам ↑</a><span id=\"selection\" aria-live=\"polite\"></span></div>\n")
    ;  if(groups.length){
    ; __append("\n<div class=\"tools nd-print\">\n<label>Включить в печать<select id=\"pick-rite\">\n<option value=\"pending\">Ожидают поминовения</option>\n<option value=\"all\">Все списки</option>\n")
    ;  for(const [code,title] of Object.entries(rites)){if(groups.some(g=>g.rite===code)){
    ; __append("<option value=\"")
    ; __append(escapeFn(code))
    ; __append("\">")
    ; __append(escapeFn(title))
    ; __append("</option>")
    ;  }}
    ; __append("\n<option value=\"custom\">Выбрать вручную</option></select></label>\n<label>Бумага<select id=\"paper\"><option>A4</option><option>A5</option></select></label>\n<label>Размер имён<select id=\"size\">")
    ;  for(const x of [16,20,24,28]){
    ; __append("<option ")
    ; __append(escapeFn(x===20?'selected':''))
    ; __append(">")
    ; __append(escapeFn(x))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<button type=\"button\" id=\"print\">")
    ; __append(include('icons',{n:3}))
    ; __append(" Печать / PDF</button></div>\n<p>Сорокоуст продолжается до 40 подтверждённых литургий. За одну дату по Москве учитывается одно поминовение. Печать и поминовение отмечаются отдельно.</p>\n")
    ;  }else{
    ; __append("<p>На эту дату списков пока нет. Откройте «Добавить к службе» или выберите другую дату.</p>")
    ;  }
    ; __append("\n</section>\n")
    ;  for(const g of groups){
    ; __append("\n<section class=\"box sheet\" data-rite=\"")
    ; __append(escapeFn(g.rite))
    ; __append("\" data-done=\"")
    ; __append(escapeFn(g.done))
    ; __append("\">\n<label class=\"no\"><input type=\"checkbox\" class=\"pick\" ")
    ; __append(escapeFn(g.done?'':'checked'))
    ; __append("> Включить в печать · ")
    ; __append(escapeFn(g.printed?'Распечатано':'Печать не отмечена'))
    ; __append(" · ")
    ; __append(escapeFn(g.done?'Помянуто':'Ожидает поминовения'))
    ; __append("</label>\n<small>Кирилл и Мефодий · Пулковские высоты</small>\n<div class=\"print-list\">\n<div class=\"print-head\"><div><h2>")
    ; __append(escapeFn(g.title))
    ; __append("</h2><strong>")
    ; __append(escapeFn(rites[g.rite]))
    ; __append(" · ")
    ; __append(escapeFn(date(day)))
    ; __append("</strong></div></div>\n<div class=\"print-body\">\n<p>Имён — ")
    ; __append(escapeFn(g.names.length))
    ; __append(" · Записок — ")
    ; __append(escapeFn(g.items.length))
    ; __append("</p>\n<div class=\"roll\">")
    ;  for(const name of g.names){
    ; __append("<div>")
    ; __append(escapeFn(name))
    ; __append("</div>")
    ;  }
    ; __append("</div>\n</div></div>\n<form method=\"post\" action=\"/admin/notes/worship\" class=\"tools\">")
    ; __append(include('worship-fields'))
    ; __append("<input type=\"hidden\" name=\"key\" value=\"")
    ; __append(escapeFn(g.key))
    ; __append("\">\n")
    ;  if(g.done){
    ; __append("<button name=\"op\" value=\"undo\">Отменить подтверждение списка</button>\n")
    ;  }else{
    ;  if(!g.printed){
    ; __append("<button name=\"op\" value=\"print\">Отметить печать</button>")
    ;  }else{
    ; __append("<button name=\"op\" value=\"unprint\">Снять отметку печати</button>")
    ;  }
    ; __append("\n")
    ;  if(day<=now){
    ; __append("<button name=\"op\" value=\"done\">Помянуто · весь список</button>")
    ;  }else{
    ; __append("Подтверждение с ")
    ; __append(escapeFn(date(day)))
    ;  }
    ;  }
    ; __append("</form>\n")
    ;  if(g.items.length>1&&day<=now){
    ; __append("\n<details class=\"no subset\"><summary>")
    ; __append(escapeFn(g.done?'Отменить отметку у отдельных записок':'Помянули часть списка?'))
    ; __append("</summary>\n<form method=\"post\" action=\"/admin/notes/worship\">\n")
    ; __append(include('worship-fields'))
    ; __append("\n<input type=\"hidden\" name=\"key\" value=\"")
    ; __append(escapeFn(g.key))
    ; __append("\"><input type=\"hidden\" name=\"scope\" value=\"selected\">\n<p>Отметка действует на все имена одной записки.</p>\n")
    ;  for(const n of g.items){
    ; __append("<label class=\"entry\"><input type=\"checkbox\" name=\"selected\" value=\"")
    ; __append(escapeFn(n.id))
    ; __append("\"> № ")
    ; __append(escapeFn(n.id.slice(0,8)))
    ; __append(" · ")
    ; __append(escapeFn(date(n.received)))
    ; __append(" · ")
    ; __append(escapeFn(n.lines.join(', ')))
    ; __append("</label>")
    ;  }
    ; __append("\n<button name=\"op\" value=\"")
    ; __append(escapeFn(g.done?'undo':'done'))
    ; __append("\">")
    ; __append(escapeFn(g.done?'Отменить для выбранных':'Помянуто · только выбранные'))
    ; __append("</button>\n</form></details>")
    ;  }
    ; __append("\n</section>")
    ;  }
    ; __append("\n")
  }
  return __output;

},
"notes-inbox":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;
const moscow=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})
const shortDate=d=>d.slice(2).split('-').reverse().join('.')
const appointments=new Map(),onDay=new Map()
if(service){
 for(const item of service.assigned)appointments.set(item.id,item)
 for(const group of service.groups)for(const item of group.items)onDay.set(item.id,group)
}
const rows=notes.map(n=>{
 const item=appointments.get(n.id),group=onDay.get(n.id),request=n.kind==='request'
 const state=request?'request':!service?(n.confirmed?'done':'unknown'):!item?'new':group?(group.done?'done':'waiting'):item.closed?'closed':'other'
 return {n,item,group,request,state}
})
const states={request:'Свободная просьба',new:'Не назначено',waiting:'Ожидает',done:'Помянуто',closed:'Завершено',other:'Другая дата',unknown:'Нет отметки'}
const mailState={sent:'Отправлено',pending:'В очереди',failed:'Ошибка'}

    ; __append("\n<details id=\"all-notes\" class=\"box\" open>\n<summary>Все записки и просьбы · ")
    ; __append(escapeFn(rows.length))
    ; __append("</summary>\n")
    ;  if(locals.fullPreview){
    ; __append("<p class=\"nd-help\">Имена вымышлены. Можно назначить записку, распечатать список и отметить поминовение. Приём с сайта и отправка писем выключены.</p>\n")
    ;  }else if(locals.sampleDay&&service){
    ; __append("<p class=\"nd-help\">Учебные записки · <a href=\"?day=")
    ; __append(escapeFn(sampleDay))
    ; __append("\">Служба ")
    ; __append(escapeFn(shortDate(sampleDay)))
    ; __append("</a>. Отметки сохраняются после перезапуска. Приём записок с сайта выключен.</p>\n")
    ;  }else if(!ready){
    ; __append("<p>Приём выключен. Настройте SMTP и адрес прихода на сервере.</p>")
    ;  }
    ; __append("\n")
    ;  if(!rows.length){
    ; __append("<p>Записок пока нет.</p>")
    ;  }else{
    ; __append("\n")
    ;  if(service){
    ; __append("\n<div class=\"nd-filters\" role=\"group\" aria-label=\"Показать записки\" hidden>\n")
    ;  for(const [key,label] of [['all','Все'],['new','Без назначения'],['waiting','К поминовению'],['done','Помянуто'],['forty','Сорокоусты']]){
 const count=rows.filter(r=>key==='all'||r.state===key||key==='forty'&&r.item?.rite==='forty').length
    ; __append("\n<button type=\"button\" data-filter=\"")
    ; __append(escapeFn(key))
    ; __append("\" aria-pressed=\"")
    ; __append(escapeFn(key==='all'))
    ; __append("\" ")
    ; __append(escapeFn(count?'':'disabled'))
    ; __append(">")
    ; __append(escapeFn(label))
    ; __append(" <b>")
    ; __append(escapeFn(count))
    ; __append("</b></button>\n")
    ;  }
    ; __append("\n</div>\n<p class=\"nd-help\">Печать и поминовение на ")
    ; __append(escapeFn(service.day.split('-').reverse().join('.')))
    ; __append(". Нажмите на строку, чтобы открыть записку.</p>\n")
    ;  }
    ; __append("\n<div class=\"nd-register ")
    ; __append(escapeFn(service?'':'nd-view'))
    ; __append("\" ")
    ;  if(service){
    ; __append("id=\"assigned\"")
    ;  }
    ; __append(">\n<div class=\"nd-line nd-head\" aria-hidden=\"true\"><span>Принята</span><span>Записка</span><span>Имена</span>\n")
    ;  if(service){
    ; __append("<span>Треба</span><span>Служба</span><span>Печать</span>")
    ;  }
    ; __append("\n<span>Поминовение</span><span>Почта</span></div>\n")
    ;  for(const {n,item,group,state,request} of rows){
 const stamp=moscow.format(new Date(n.created)).replace(',','')
 const names=request?[]:n.body.split('\n')
 const forty=item?.rite==='forty'
 const printState=!group?'—':item.printed?'Отмечена':'Нет отметки'

    ; __append("\n<article class=\"note-item\" data-state=\"")
    ; __append(escapeFn(state))
    ; __append("\" data-rite=\"")
    ; __append(escapeFn(item?.rite||''))
    ; __append("\">\n<details>\n<summary class=\"nd-line\">\n<time class=\"nd-received\" datetime=\"")
    ; __append(escapeFn(new Date(n.created).toISOString()))
    ; __append("\"><span class=\"nd-sr\">Принята </span>")
    ; __append(escapeFn(stamp))
    ; __append("</time>\n<strong class=\"nd-kind\">")
    ; __append(escapeFn(n.title))
    ; __append("</strong>\n<span class=\"nd-names\">")
    ;  if(request){
    ; __append("Открыть просьбу")
    ;  }else{
    ; __append("<span>")
    ; __append(escapeFn(names.join(', ')))
    ; __append("</span><b aria-label=\"Всего имён\">")
    ; __append(escapeFn(names.length))
    ; __append("</b>")
    ;  }
    ; __append("</span>\n")
    ;  if(service){
    ; __append("\n<span class=\"nd-rite\">")
    ; __append(escapeFn(item?service.rites[item.rite]:'—'))
    ; __append("</span>\n<span class=\"nd-start\">")
    ;  if(item){
    ;  if(forty){
    ; __append("с ")
    ;  }
    ; __append(escapeFn(shortDate(item.start)))
    ;  }else{
    ; __append("—")
    ;  }
    ; __append("</span>\n<span class=\"nd-paper\"><span class=\"nd-label\">Печать · </span>")
    ; __append(escapeFn(printState))
    ; __append("</span>\n")
    ;  }
    ; __append("\n<span class=\"nd-status\"><span class=\"nd-label nd-caption\">Поминовение</span><span class=\"nd-badge\">")
    ; __append(escapeFn(states[state]))
    ; __append("</span>")
    ;  if(forty){
    ; __append("<b>")
    ; __append(escapeFn(item.total))
    ; __append(" из 40</b><span class=\"nd-left\"><span>осталось</span> ")
    ; __append(escapeFn(40-item.total))
    ; __append("</span>")
    ;  }else if(!service&&n.confirmed){
    ; __append(" · ")
    ; __append(escapeFn(n.confirmed))
    ;  }
    ; __append("</span>\n<span class=\"nd-mail ")
    ; __append(escapeFn(n.state))
    ; __append("\"><span class=\"nd-label\">Почта · </span>")
    ; __append(escapeFn(mailState[n.state]))
    ; __append("</span>\n</summary>\n<div class=\"nd-card\">\n<small>№ ")
    ; __append(escapeFn(n.id.slice(0,8)))
    ; __append(" · Принята сайтом ")
    ; __append(escapeFn(new Date(n.created).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})))
    ; __append(" мск · ")
    ; __append(escapeFn(n.state==='sent'?'Принято почтовым сервером':n.state==='failed'?'Ошибка отправки':mailState[n.state]))
    ; __append("</small>\n<p><strong>")
    ; __append(escapeFn(n.title))
    ; __append("</strong> · ")
    ; __append(escapeFn(request?n.body:names.join(', ')))
    ; __append("</p>\n")
    ;  if(n.confirmed){
    ; __append("<p>Поминовение подтверждено вручную, чтений — ")
    ; __append(escapeFn(n.confirmed))
    ; __append(".</p>")
    ;  }
    ; __append("\n")
    ;  if(item){
    ; __append("\n<p>")
    ; __append(escapeFn(service.rites[item.rite]))
    ; __append(" · <a href=\"?day=")
    ; __append(escapeFn(item.start))
    ; __append(escapeFn(period))
    ; __append("\">")
    ; __append(escapeFn(item.start.split('-').reverse().join('.')))
    ; __append("</a>")
    ;  if(forty){
    ; __append(" · ")
    ; __append(escapeFn(item.total))
    ; __append(" из 40 · ")
    ; __append(escapeFn(item.closed?'Завершено':'Осталось '+(40-item.total)))
    ;  }
    ; __append("</p>\n")
    ;  if(item.history){
    ; __append("<p>Даты поминовений ")
    ;  for(const d of item.history.split(',').sort()){
    ; __append("<a href=\"?day=")
    ; __append(escapeFn(d))
    ; __append(escapeFn(period))
    ; __append("\">")
    ; __append(escapeFn(d.split('-').reverse().join('.')))
    ; __append("</a> ")
    ;  }
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(group&&(group.done||service.day<=service.now)){
    ; __append("\n<form method=\"post\" action=\"/admin/notes/worship\">")
    ; __append( include('worship-fields') )
    ; __append("\n<input type=\"hidden\" name=\"key\" value=\"")
    ; __append(escapeFn(group.key))
    ; __append("\"><input type=\"hidden\" name=\"scope\" value=\"selected\">\n<input type=\"hidden\" name=\"selected\" value=\"")
    ; __append(escapeFn(n.id))
    ; __append("\"><input type=\"hidden\" name=\"returnTo\" value=\"register\">\n<button name=\"op\" value=\"")
    ; __append(escapeFn(group.done?'undo':'done'))
    ; __append("\">")
    ; __append(escapeFn(group.done?'Отменить поминовение':'Подтвердить поминовение'))
    ; __append(" · ")
    ; __append(escapeFn(shortDate(service.day)))
    ; __append("</button>\n</form>\n")
    ;  }
    ; __append("\n")
    ;  if(!item.total&&!item.hasPrint){
    ; __append("<form method=\"post\" action=\"/admin/notes/worship\">")
    ; __append( include('worship-fields') )
    ; __append("<input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(n.id))
    ; __append("\"><input type=\"hidden\" name=\"returnTo\" value=\"register\"><button name=\"op\" value=\"remove\">Вернуть во входящие</button></form>")
    ;  }
    ; __append("\n")
    ;  }else if(request){
    ; __append("<p>Свободная просьба не включается в списки к службе.</p>\n")
    ;  }else if(service){
    ; __append("<a href=\"#choose\">Добавить к службе</a>")
    ;  }
    ; __append("\n")
    ;  if(n.state==='failed'&&ready&&write){
    ; __append("<form method=\"post\" action=\"/admin/notes\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(n.id))
    ; __append("\"><button>Отправить повторно</button></form>")
    ;  }
    ; __append("\n</div></details></article>\n")
    ;  }
    ; __append("\n</div>\n")
    ;  }
    ; __append("\n")
    ;  if(ready){
    ; __append("<p class=\"nd-help\">Пересылка настроена. Обычные отправленные записки хранятся 30 дней с даты приёма, назначенные на службу — до 30 дней после завершения.</p>")
    ;  }
    ; __append("\n</details>\n")
  }
  return __output;

},
"worship-fields":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"day\" value=\"")
    ; __append(escapeFn(day))
    ; __append("\">\n")
    ;  if(from){
    ; __append("<input type=\"hidden\" name=\"from\" value=\"")
    ; __append(escapeFn(from))
    ; __append("\">")
    ;  }
    ; __append("\n")
    ;  if(to){
    ; __append("<input type=\"hidden\" name=\"to\" value=\"")
    ; __append(escapeFn(to))
    ; __append("\">")
    ;  }
    ; __append("\n")
  }
  return __output;

},
"delivery":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<details class=\"box\"><summary>Приём и доставка записок по видам</summary>\n")
    ;  for(const [key,r] of Object.entries(delivery)){
    ; __append("\n<form method=\"post\" action=\"/admin/notes/delivery\">\n<h2>")
    ; __append(escapeFn(r.title))
    ; __append("</h2>\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"kind\" value=\"")
    ; __append(escapeFn(key))
    ; __append("\">\n<label>Место поминовения<input name=\"place\" maxlength=\"180\" value=\"")
    ; __append(escapeFn(r.place))
    ; __append("\"></label>\n<label>Когда передаём записки<input name=\"term\" maxlength=\"180\" value=\"")
    ; __append(escapeFn(r.term))
    ; __append("\"></label>\n<label>Почта для доставки<input type=\"email\" name=\"to\" value=\"")
    ; __append(escapeFn(r.to))
    ; __append("\"></label>\n<label>Ответственный за ошибки, почта<input type=\"email\" name=\"owner\" value=\"")
    ; __append(escapeFn(r.owner))
    ; __append("\"></label>\n<label><input type=\"checkbox\" name=\"enabled\" value=\"yes\" ")
    ; __append(escapeFn(r.enabled?'checked':''))
    ; __append("> Принимать дистанционно</label>\n<button>Сохранить · ")
    ; __append(escapeFn(r.title))
    ; __append("</button></form>")
    ;  }
    ; __append("</details>\n")
  }
  return __output;

},
"visibility":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ;  if(indexing){
    ; __append("\n<section class=\"box\"><h2>Индексация портала</h2>\n<p><strong>")
    ; __append(escapeFn(indexing.maintenance?'Обслуживание · индексация закрыта':indexing.configured?'Разрешена':'Закрыта'))
    ; __append("</strong> · ")
    ; __append(escapeFn(indexing.origin))
    ; __append("</p>\n<p>Настройка действует на весь портал. Черновики, поиск и личные страницы остаются закрытыми. Запрет индексации не заменяет пароль для стенда.</p>\n")
    ;  if(locals.durable){
    ; __append("<p>")
    ; __append(escapeFn(locals.workstation?'На этом компьютере':'На Render'))
    ; __append(" индексация заблокирована. Публикация статьи не меняет этот запрет.</p>\n")
    ;  }else if(indexing.configured||indexing.https&&!indexing.maintenance){
    ; __append("\n<form method=\"post\" action=\"/admin/visibility/indexing\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n")
    ;  if(indexing.configured){
    ; __append("<button name=\"mode\" value=\"closed\">Закрыть индексацию</button>\n")
    ;  }else{
    ; __append("<details><summary>Подготовить открытие для поиска</summary>\n<label>После согласования запуска введите адрес ")
    ; __append(escapeFn(indexing.origin))
    ; __append(" целиком<input name=\"confirm\" required autocomplete=\"off\"></label>\n<button name=\"mode\" value=\"open\">Разрешить индексацию всего портала</button></details>")
    ;  }
    ; __append("\n</form>")
    ;  }else{
    ; __append("<p>Открытие доступно на основном HTTPS-домене вне режима обслуживания.</p>")
    ;  }
    ; __append("\n</section>")
    ;  }
    ; __append("\n<section class=\"visibility\">\n")
    ; __append( include("monthly") )
    ; __append("\n")
    ; __append( include("formats") )
    ; __append("\n<p>Показы и клики поступают из Яндекс Вебмастера, Google Search Console и таблиц. Автоматические наблюдения, ручные проверки и переходы по ссылкам учитываются отдельно.</p>\n<form class=\"filter\">\n")
    ;  if(showWeb){
    ; __append("<input type=\"hidden\" name=\"web\" value=\"1\">")
    ;  }
    ; __append("\n<label>Дней<select name=\"period\">")
    ;  for(const n of ['7','28','90']){
    ; __append("<option ")
    ; __append(escapeFn(n===period?'selected':''))
    ; __append(">")
    ; __append(escapeFn(n))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<label>По дату включительно<input type=\"date\" name=\"end\" value=\"")
    ; __append(escapeFn(end))
    ; __append("\" required></label>\n<button>Показать</button></form>\n<p>С ")
    ; __append(escapeFn(start))
    ; __append(" по ")
    ; __append(escapeFn(end))
    ; __append(". Сравнение с предыдущими ")
    ; __append(escapeFn(period))
    ; __append(" днями, начиная с ")
    ; __append(escapeFn(previous))
    ; __append(".</p>\n")
    ; __append( include('webmasters') )
    ; __append("\n")
    ; __append( include('ai-monitor') )
    ; __append("\n")
    ;  const labels={search:'Поиск',ai:'Цитирования в ответах ИИ · ручной импорт',ref:'Переходы по источнику'}
const describe=(kind,v)=>!v?'Нет данных':kind==='ref'?v.n+' переходов':(kind==='search'?'Клики / показы ':'Ссылки / проверки ')+v.k+' / '+v.n+(v.n?' · '+(100*v.k/v.n).toFixed(1)+'%':'')
    ; __append("\n<div class=\"v-cards\">")
    ;  for(const s of summary){
    ; __append("<section class=\"box\"><h2>")
    ; __append(escapeFn(labels[s.kind]))
    ; __append("</h2>\n<strong>")
    ; __append(escapeFn(describe(s.kind,s.current)))
    ; __append("</strong><p>Ранее · ")
    ; __append(escapeFn(describe(s.kind,s.before)))
    ; __append("</p></section>")
    ;  }
    ; __append("</div>\n<p>Переходы — запросы страниц с известным источником. Они могут включать повторы. Браузер может скрыть источник. Отсутствие данных не означает нулевой спрос.</p>\n<p>Учёт переходов ")
    ; __append(escapeFn(metrics.active?'включён вместе со счётчиками':'выключен'))
    ; __append(". Для сравнения используйте периоды с одинаковым покрытием.</p>\n")
    ;  if(byTopic.length){
    ; __append("<details class=\"box\"><summary>По темам и источникам · ")
    ; __append(escapeFn(period))
    ; __append(" дней</summary>\n<p>Группировка по текущей библиотеке. Страницы нескольких тем учитываются один раз. Для статей на общем адресе показатели видны только по всей странице.</p>\n")
    ;  for(const r of byTopic){
    ; __append("<div class=\"v-line\"><b>")
    ; __append(escapeFn(r.title))
    ; __append(" · ")
    ; __append(escapeFn(r.source))
    ; __append(" · ")
    ; __append(escapeFn(labels[r.kind]))
    ; __append("</b><span>")
    ; __append(escapeFn(describe(r.kind,r.current)))
    ; __append("</span><span>Ранее · ")
    ; __append(escapeFn(describe(r.kind,r.before)))
    ; __append("</span></div>")
    ;  }
    ; __append("</details>")
    ;  }
    ; __append("\n")
    ;  if(items.length){
    ; __append("<h2>По страницам</h2>\n")
    ;  for(const r of items){
    ; __append("<div class=\"v-line\"><b>")
    ; __append(escapeFn(r.source))
    ; __append(" · ")
    ; __append(escapeFn(labels[r.kind]))
    ; __append("</b><span>")
    ; __append(escapeFn(r.page))
    ; __append("</span><span>")
    ; __append(escapeFn(describe(r.kind,r)))
    ; __append(" · дней с данными — ")
    ; __append(escapeFn(r.days))
    ; __append("</span></div>")
    ;  } }
    ; __append("\n")
    ;  if(can('importVisibility')){
    ; __append("\n<details class=\"box\" ")
    ; __append(escapeFn(preview?'open':''))
    ; __append("><summary>Загрузить сводку из таблицы</summary>\n<p>Одна строка на дату, источник и адрес. Разделитель — табуляция или точка с запятой. Вставляйте без заголовков. До 500 строк.</p>\n<p>Для Яндекс или Google укажите дату, источник, путь страницы, показы, клики. Для ChatGPT, Алиса, Perplexity, Gemini или Copilot — дату, источник, путь, число проверенных ответов, число ответов со ссылкой. Считайте каждый ответ один раз на страницу.</p>\n<p>Только числа и путь без параметров. Не добавляйте тексты вопросов и имена. Если день, источник и адрес совпадают, в отчёт попадёт последняя строка из таблицы. Данные API сохранятся отдельно.</p>\n<form method=\"post\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<textarea aria-label=\"Строки отчёта\" name=\"raw\" rows=\"6\" required ")
    ; __append(escapeFn(preview?'readonly':''))
    ; __append(" placeholder=\"ГГГГ-ММ-ДД;Google;/materials/;показы;клики\">")
    ; __append(escapeFn(raw))
    ; __append("</textarea>\n")
    ;  if(preview){
    ; __append("<p>Проверено строк — ")
    ; __append(escapeFn(preview.length))
    ; __append(". Данные ещё не записаны.</p><button name=\"op\" value=\"import\">Подтвердить замену</button> <a href=\"/admin/visibility?period=")
    ; __append(escapeFn(period))
    ; __append("&amp;end=")
    ; __append(escapeFn(end))
    ; __append(escapeFn(showWeb?'&web=1#web':''))
    ; __append("\">Отменить</a>\n")
    ;  }else{
    ; __append("<button name=\"op\" value=\"preview\">Проверить строки</button>")
    ;  }
    ; __append("</form></details>")
    ;  }
    ; __append("\n</section>\n")
  }
  return __output;

},
"monthly":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<details class=\"box\" id=\"month\" ")
    ; __append(escapeFn(showMonth?'open':''))
    ; __append("><summary>Отчёт за месяц · ")
    ; __append(escapeFn(monthly.month))
    ; __append("</summary>\n<form method=\"get\" action=\"/admin/visibility#month\">\n<label>Месяц<input type=\"month\" name=\"month\" value=\"")
    ; __append(escapeFn(monthly.month))
    ; __append("\" required></label>\n<p>Чтобы сравнить одинаковые периоды, укажите две даты одного праздника. В каждый период войдут сам день и 27 дней перед ним.</p>\n<label>Праздник в этом году<input type=\"date\" name=\"feast\" value=\"")
    ; __append(escapeFn(monthly.feast||''))
    ; __append("\"></label>\n<label>Предыдущий праздник<input type=\"date\" name=\"prior\" value=\"")
    ; __append(escapeFn(monthly.prior||''))
    ; __append("\"></label>\n<button>Показать отчёт</button></form>\n<h3>Поисковый трафик по загруженным отчётам</h3>\n")
    ;  for(const p of monthly.periods){
    ; __append("<p>")
    ; __append(escapeFn(p.start))
    ; __append(" — ")
    ; __append(escapeFn(p.end))
    ; __append(" · дней с данными — ")
    ; __append(escapeFn(p.days))
    ; __append(". Показы — ")
    ; __append(escapeFn(p.shows??'—'))
    ; __append(", клики — ")
    ; __append(escapeFn(p.clicks??'—'))
    ; __append(", CTR — ")
    ; __append(escapeFn(p.ctr))
    ; __append(".</p>")
    ;  }
    ; __append("\n<p>Данные текущего месяца предварительные. Для сравнения проверяйте полноту отчётов.</p>\n")
    ;  for(const s of monthly.scopes){
    ; __append("\n<details class=\"box\"><summary>")
    ; __append(escapeFn(s.title))
    ; __append("</summary>\n<p>Вернулись за 28 дней — ")
    ; __append(escapeFn(s.returns))
    ; __append(". Доля страниц в индексе — ")
    ; __append(escapeFn(s.coverage))
    ; __append(". Принятые записки от начатых — ")
    ; __append(escapeFn(s.notes))
    ; __append(".</p>\n<form method=\"post\" action=\"/admin/visibility/month\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"month\" value=\"")
    ; __append(escapeFn(monthly.month))
    ; __append("\">\n<input type=\"hidden\" name=\"scope\" value=\"")
    ; __append(escapeFn(s.scope))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(s.rev))
    ; __append("\">\n")
    ;  for(const [k,label] of Object.entries(monthly.labels)){
    ; __append("<label>")
    ; __append(escapeFn(label))
    ; __append("\n<input type=\"number\" min=\"0\" max=\"999999999\" name=\"")
    ; __append(escapeFn(k))
    ; __append("\" value=\"")
    ; __append(escapeFn(s.v[k]??''))
    ; __append("\" placeholder=\"Нет данных\" ")
    ; __append(escapeFn(can('importVisibility')?'':'readonly'))
    ; __append("></label>")
    ;  }
    ; __append("\n")
    ;  if(can('importVisibility')){
    ; __append("\n<p>Вносите только итоги за месяц. Для возвратов возьмите последние 28 дней периода. Неизвестные значения оставьте пустыми. Данные разных групп могут пересекаться.</p>\n<label><input required type=\"checkbox\" name=\"verified\" value=\"yes\"> Сверил отчёты, исключил тесты и обращения детей. Персональных данных нет.</label>\n<button>Сохранить сводку</button>")
    ;  }
    ; __append("</form></details>")
    ;  }
    ; __append("\n<h3>Пожертвования по серверной сверке</h3>\n<p>По дате начала операции. Тестовые терминалы исключены. Возвраты меняют итог исходного месяца.</p>\n")
    ;  for(const f of monthly.funding){
    ; __append("<p>")
    ; __append(escapeFn(f.goal==='build'?'Строительство':'Содержание'))
    ; __append(" ·\n")
    ;  if(f.started){
    ; __append("подтверждено ")
    ; __append(escapeFn(f.accepted))
    ; __append(" из ")
    ; __append(escapeFn(f.started))
    ; __append(" · ")
    ; __append(escapeFn(f.share))
    ; __append(" · ")
    ; __append(escapeFn((f.net/100).toLocaleString('ru-RU')))
    ; __append(" ₽")
    ;  }else{
    ; __append("нет рабочих операций")
    ;  }
    ; __append("</p>")
    ;  }
    ; __append("\n</details>\n")
  }
  return __output;

},
"formats":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<details class=\"box\" id=\"formats\" ")
    ; __append(escapeFn(showFormats?'open':''))
    ; __append("><summary>Шесть серий · 28 и 90 дней</summary>\n<p>До ")
    ; __append(escapeFn(end))
    ; __append(" включительно. Сравнение с предыдущим равным периодом. Считаем действия, число людей по этим данным определить нельзя.</p>\n")
    ;  if(!formats.summary.length){
    ; __append("<p>Нет загруженных измерений.</p>")
    ;  }
    ; __append("\n")
    ;  for(const r of formats.summary){
    ; __append("\n<p><b>")
    ; __append(escapeFn(r.kind))
    ; __append(" · ")
    ; __append(escapeFn(formats.measures[r.measure]))
    ; __append(" · ")
    ; __append(escapeFn(r.period))
    ; __append(" дней</b><br>\nСейчас — ")
    ; __append(escapeFn(r.current?.n??'нет данных'))
    ; __append(" (дней с данными — ")
    ; __append(escapeFn(r.current?.days||0))
    ; __append("). Ранее — ")
    ; __append(escapeFn(r.before?.n??'нет данных'))
    ; __append(" (дней с данными — ")
    ; __append(escapeFn(r.before?.days||0))
    ; __append(").</p>\n")
    ;  }
    ; __append("\n")
    ;  if(can('importVisibility')){
    ; __append("\n<form method=\"post\" action=\"/admin/visibility/formats\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\">\n<p>Код серии берите из номера выпуска. W — лист недели, V — беседа, C — памятка, P — разговор с ребёнком, G — совместное занятие, L — письмо соседям.</p>\n<p>Одна строка на дату, серию и действие. Используйте opens, audio, downloads или contacts. Повторный импорт заменяет число за день.</p>\n<label>Сводка за день или несколько дней<textarea name=\"raw\" rows=\"5\" required placeholder=\"ГГГГ-ММ-ДД;W;downloads;12\"></textarea></label>\n<label><input required type=\"checkbox\" name=\"verified\" value=\"yes\"> Проверил итоги. Данные обезличены, тестовые посещения исключены. По детским занятиям учтены только наблюдения взрослых.</label>\n<button>Загрузить сводку</button>\n</form>")
    ;  }
    ; __append("</details>\n")
  }
  return __output;

},
"webmasters":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<details class=\"box ai-report\" id=\"web\" ")
    ; __append(escapeFn(showWeb?'open':''))
    ; __append(">\n")
    ;  const activeCount=webmasters.filter(r=>r.active).length
    ; __append("\n<summary>Статистика поиска · ")
    ; __append(escapeFn(activeCount?'включено '+activeCount+' из 2':'автозагрузка выключена'))
    ; __append(escapeFn(webmasters.some(r=>r.active&&r.issue)?' · проверьте отчёт':''))
    ; __append("</summary>\n<p>Обновление каждый день в 12:00 по Москве. У Яндекса берём последние две недели, у Google при первом подключении — до 180 дней. Свежие данные могут поступать с задержкой.</p>\n")
    ;  const totals=v=>!v?'Нет данных':v.k.toLocaleString('ru')+' из '+v.n.toLocaleString('ru')+' · CTR '+(v.n?(100*v.k/v.n).toLocaleString('ru',{maximumFractionDigits:2})+' %':'—')
    ; __append("\n")
    ;  for(const r of webmasters){
    ; __append("\n<section class=\"web-source\">\n<h3>")
    ; __append(escapeFn(r.label))
    ; __append("</h3>\n<p><strong>")
    ; __append(escapeFn(!r.active?'Выключено':!r.ready?'Приостановлено':r.busy?'Идёт загрузка':r.queued?'В очереди':'Включено'))
    ; __append("</strong>")
    ; __append(escapeFn(r.last?' · Последняя успешная проверка '+r.last+' мск':''))
    ; __append("</p>\n")
    ;  if(r.issue){
    ; __append("<p role=\"status\">")
    ; __append(escapeFn(r.issue))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(r.latest){
    ; __append("<p>Данные сервиса по <time datetime=\"")
    ; __append(escapeFn(r.latest))
    ; __append("\">")
    ; __append(escapeFn(r.latest.split('-').reverse().join('.')))
    ; __append("</time></p>")
    ;  }
    ; __append("\n")
    ;  if(r.skipped){
    ; __append("<p>Пропущено строк с неизвестными или закрытыми адресами — ")
    ; __append(escapeFn(r.skipped))
    ; __append(".</p>")
    ;  }
    ; __append("\n<div class=\"v-line\"><b>Клики и показы</b>\n")
    ;  for(const [label,value] of [['Сейчас',r.current],['Ранее',r.before]]){
    ; __append("\n<span>")
    ; __append(escapeFn(label))
    ; __append(" · ")
    ; __append(escapeFn(totals(value)))
    ;  if(value){
    ; __append("<small>Дней с данными — ")
    ; __append(escapeFn(value.days))
    ; __append(" из ")
    ; __append(escapeFn(period))
    ; __append(". Строк из таблицы — ")
    ; __append(escapeFn(value.manual))
    ; __append(".</small>")
    ;  }
    ; __append("</span>\n")
    ;  }
    ; __append("</div>\n")
    ;  if(ownerView&&(r.active||r.ready)){
    ; __append("\n<form method=\"post\" action=\"/admin/visibility/webmasters\" class=\"ai-setting\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"provider\" value=\"")
    ; __append(escapeFn(r.provider))
    ; __append("\">\n<input type=\"hidden\" name=\"period\" value=\"")
    ; __append(escapeFn(period))
    ; __append("\"><input type=\"hidden\" name=\"end\" value=\"")
    ; __append(escapeFn(end))
    ; __append("\">\n")
    ;  if(r.active){
    ; __append("\n")
    ;  if(r.ready&&!r.busy&&!r.queued){
    ; __append("<button name=\"mode\" value=\"sync\">Обновить сейчас</button>")
    ;  }
    ; __append("\n<button name=\"mode\" value=\"off\">Остановить загрузку</button>\n")
    ;  }else if(r.ready){
    ; __append("\n<label><input required type=\"checkbox\" name=\"accept\" value=\"yes\"> Домен подтверждён. Разрешаю чтение статистики.</label>\n<button name=\"mode\" value=\"on\">Включить и загрузить</button>\n")
    ;  }
    ; __append("\n</form>\n")
    ;  }
    ; __append("\n</section>\n")
    ;  }
    ; __append("\n<p>Считаем только известные публичные страницы. При совпадении дня, источника и адреса берём строку из ручного импорта. Сумма по страницам может отличаться от общего итога в кабинете. Даты Google приведены по тихоокеанскому времени США.</p>\n<p>Загрузка не меняет настройки индексации. Для просмотра новых данных обновите страницу.</p>\n</details>\n")
  }
  return __output;

},
"ai-monitor":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<details class=\"box ai-report\" id=\"ai\" ")
    ; __append(escapeFn(showAI||ai.show?'open':''))
    ; __append(">\n<summary>Автоматическая проверка цитирования · ")
    ; __append(escapeFn(ai.active?'включено систем — '+ai.active:'выключена'))
    ; __append(escapeFn(ai.stalled?' · требуют внимания — '+ai.stalled:''))
    ; __append("</summary>\n<p>По 10 запросов о жизненных ситуациях, действиях и приходе. Для каждой системы один обход в месяц с 09:00 первого числа по Москве. После включения начнётся проверка за текущий месяц. Для обновления результатов перезагрузите страницу.</p>\n<p>Яндекс, OpenAI и Perplexity проверяем через API. Ответы в приложениях могут отличаться. Для Google учитываем только обзор ИИ, полученный через SerpApi. Условия поиска указаны в результатах.</p>\n")
    ;  if(ai.blocked){
    ; __append("<p role=\"status\"><strong>")
    ; __append(escapeFn(ai.blocked))
    ; __append("</strong></p>")
    ;  }
    ; __append("\n")
    ;  if(ai.changed){
    ; __append("<p>Адрес сайта или набор вопросов изменился. Для нового запуска подтвердите настройки заново.</p>")
    ;  }
    ; __append("\n<details><summary>Контрольные запросы · ")
    ; __append(escapeFn(ai.controls.length))
    ; __append("</summary>\n")
    ;  for(const [code,title] of Object.entries(ai.groups)){
    ; __append("<h3>")
    ; __append(escapeFn(title))
    ; __append("</h3>\n")
    ;  for(const q of ai.controls.filter(q=>q.code.startsWith(code))){
    ; __append("<p><b>")
    ; __append(escapeFn(q.code))
    ; __append("</b> · ")
    ; __append(escapeFn(q.query))
    ; __append("</p>")
    ;  }}
    ; __append("</details>\n")
    ;  if(ownerView){
    ; __append("\n<details class=\"ai-options\"><summary>Подключение и расходы</summary>\n<p>Проверяем ссылки на <strong>")
    ; __append(escapeFn(ai.origin))
    ; __append("</strong> и его зеркало www. Ключи задаются на сервере. Индексация управляется независимо.</p>\n<p>Каждой включённой системе передаются только запросы из списка. Ежемесячно до 30 запросов на систему, у Google до 60 из-за загрузки обзоров. Тарифы и повторные запросы оплачиваются отдельно.</p>\n")
    ;  for(const r of ai.reports){
    ; __append("\n<form method=\"post\" action=\"/admin/visibility/ai\" class=\"ai-setting\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"op\" value=\"configure\"><input type=\"hidden\" name=\"provider\" value=\"")
    ; __append(escapeFn(r.provider))
    ; __append("\">\n<b>")
    ; __append(escapeFn(r.label))
    ; __append("</b>\n<p>")
    ; __append(escapeFn(r.ready?'Параметры на сервере заданы. Доступ подтверждает первый ответ.':'Нет параметров подключения на сервере.'))
    ; __append("</p>\n")
    ;  if(r.active){
    ; __append("<button name=\"mode\" value=\"off\">Остановить проверки</button>\n")
    ;  }else if(!ai.blocked&&r.ready){
    ; __append("<label><input type=\"checkbox\" name=\"accept\" value=\"yes\" required> Подтверждаю ежемесячные расходы по тарифу сервиса</label><button name=\"mode\" value=\"on\">Включить проверки</button>")
    ;  }
    ; __append("\n</form>\n")
    ;  }
    ; __append("</details>")
    ;  }
    ; __append("\n<h3>Сравнение за ")
    ; __append(escapeFn(period))
    ; __append(" дней</h3>\n<p>Доля цитирования — число ответов со ссылкой на приход среди ответов с доступными источниками. Один ответ учитывается один раз. Прочерк означает, что данных нет.</p>\n")
    ;  const ratio=m=>m.known?m.share+' ('+m.cited+' из '+m.known+')':'—'
    ; __append("\n")
    ;  for(const r of ai.reports){
    ; __append("\n<div class=\"v-line\"><b>")
    ; __append(escapeFn(r.label))
    ; __append("</b><span>Сейчас · ")
    ; __append(escapeFn(ratio(r.recent)))
    ; __append("</span><span>Ранее · ")
    ; __append(escapeFn(ratio(r.prior)))
    ; __append("</span></div>\n")
    ;  }
    ; __append("\n<h3>Проверки по запросам</h3>\n<form class=\"filter\" method=\"get\" action=\"/admin/visibility#ai\">\n<input type=\"hidden\" name=\"period\" value=\"")
    ; __append(escapeFn(period))
    ; __append("\"><input type=\"hidden\" name=\"end\" value=\"")
    ; __append(escapeFn(end))
    ; __append("\">\n<label>Месяц<input type=\"month\" name=\"aiMonth\" value=\"")
    ; __append(escapeFn(ai.month))
    ; __append("\" max=\"")
    ; __append(escapeFn(ai.current))
    ; __append("\" required></label>\n<button>Показать результаты</button></form>\n<p>Проверки с ошибкой не входят в доли. При недоступных источниках упоминание отмечаем отдельно. Достоверность сведений оценивает человек.</p>\n")
    ;  for(const r of ai.reports){ const m=r.month
    ; __append("\n<details class=\"ai-provider\" ")
    ; __append(escapeFn(r.details.some(d=>d.status==='error')?'open':''))
    ; __append(">\n<summary><b>")
    ; __append(escapeFn(r.label))
    ; __append("</b> · ")
    ; __append(escapeFn(m.complete||m.failures?m.complete+' из 30 · сбоев '+m.failures:'нет завершённых проверок'))
    ; __append("</summary>\n<p>Сейчас · ")
    ; __append(escapeFn(!r.active?'выключено':!r.ready||ai.blocked?'приостановлено':r.details.some(d=>d.status==='error')&&ai.month===ai.current?'остановлено после сбоя':'включено'))
    ; __append("</p>\n")
    ;  if(r.details.length){
    ; __append("\n<p>Доля ответов · ")
    ; __append(escapeFn(m.complete?m.coverage+' ('+m.answers+' из '+m.complete+')':'—'))
    ; __append(". Без ответа · ")
    ; __append(escapeFn(m.absent))
    ; __append(". Источники недоступны · ")
    ; __append(escapeFn(m.unknown))
    ; __append(".</p>\n<p>Доля цитирования · ")
    ; __append(escapeFn(ratio(m)))
    ; __append(". Упоминаний без ссылки · ")
    ; __append(escapeFn(m.mention))
    ; __append(".</p>\n<p>")
    ; __append(escapeFn(m.checked?'Проверено вручную — '+m.checked+'. Подтверждено — '+m.correct+'. Критических ошибок — '+m.critical+'.':'Ручных оценок пока нет.'))
    ; __append("</p>\n")
    ;  for(const g of r.groups){
    ; __append("\n<details><summary>")
    ; __append(escapeFn(g.title))
    ; __append(" · завершено ")
    ; __append(escapeFn(g.complete))
    ; __append(" из 10 · цитирование ")
    ; __append(escapeFn(ratio(g)))
    ; __append("</summary>\n")
    ;  for(const d of r.details.filter(d=>d.code.startsWith(g.code))){
    ; __append("\n<div class=\"ai-row\"><b>")
    ; __append(escapeFn(d.code))
    ; __append(" · ")
    ; __append(escapeFn(d.query))
    ; __append("</b>\n<p>")
    ; __append(escapeFn(d.day))
    ; __append(" · ")
    ; __append(escapeFn(d.label))
    ; __append(escapeFn(d.reason?' · '+d.reason:''))
    ; __append(escapeFn(d.status==='unknown'&&d.mentioned?' · название найдено в тексте':''))
    ; __append("</p>\n")
    ;  if(d.model){
    ; __append("<p>")
    ; __append(escapeFn(d.model))
    ; __append(" · ")
    ; __append(escapeFn(d.region))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(d.page){
    ; __append("<p>Ссылка на приход · <a target=\"_blank\" rel=\"noopener noreferrer\" href=\"")
    ; __append(escapeFn(ai.origin+d.page))
    ; __append("\">")
    ; __append(escapeFn(d.page))
    ; __append("</a></p>")
    ;  }
    ; __append("\n")
    ;  if(d.reviewable){
    ; __append("<p>")
    ; __append(escapeFn(ai.facts[d.fact]))
    ; __append("</p>\n")
    ;  if(can('importVisibility')){
    ; __append("\n<details><summary>Отметить ручную сверку</summary>\n<p>Текст ответа здесь не сохраняется. Если вы его не видели, оставьте «Не сверено». Ссылка сама по себе не подтверждает факты.</p>\n<form method=\"post\" action=\"/admin/visibility/ai\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"op\" value=\"review\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(d.id))
    ; __append("\">\n<input type=\"hidden\" name=\"aiMonth\" value=\"")
    ; __append(escapeFn(ai.month))
    ; __append("\"><input type=\"hidden\" name=\"previous\" value=\"")
    ; __append(escapeFn(d.fact))
    ; __append("\">\n<label>Сверьте факты с первоисточником<select name=\"fact\">")
    ;  for(const [key,label] of Object.entries(ai.facts)){
    ; __append("<option value=\"")
    ; __append(escapeFn(key))
    ; __append("\" ")
    ; __append(escapeFn(key===d.fact?'selected':''))
    ; __append(">")
    ; __append(escapeFn(label))
    ; __append("</option>")
    ;  }
    ; __append("</select></label>\n<button>Сохранить оценку</button>\n</form></details>")
    ;  }}
    ; __append("\n</div>")
    ;  }
    ; __append("</details>\n")
    ;  }
    ; __append("\n")
    ;  for(const d of r.details.filter(d=>d.status==='error'&&ai.month===ai.current)){
    ; __append("\n<p role=\"alert\">Проверки приостановлены · ")
    ; __append(escapeFn(d.code))
    ; __append(" · ")
    ; __append(escapeFn(d.reason))
    ; __append(". Уже полученные ответы сохранятся.</p>\n")
    ;  if(ownerView){
    ; __append("<form method=\"post\" action=\"/admin/visibility/ai\" class=\"actions\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"op\" value=\"recover\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(d.id))
    ; __append("\"><input type=\"hidden\" name=\"attempt\" value=\"")
    ; __append(escapeFn(d.attempt))
    ; __append("\">\n")
    ;  if(d.attempt===1&&r.active&&r.ready&&!ai.blocked){
    ; __append("<button name=\"mode\" value=\"retry\">Повторить один раз по тарифу</button>")
    ;  }
    ; __append("\n<button name=\"mode\" value=\"skip\">Пропустить и продолжить</button>\n</form>")
    ;  }}
    ; __append("\n")
    ;  }
    ; __append("</details>\n")
    ;  }
    ; __append("\n</details>\n")
  }
  return __output;

},
"today":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Сегодня · КиМ</title><link rel=\"stylesheet\" href=\"/admin/home.css\"><link rel=\"stylesheet\" href=\"/admin/studio.css\"></head>\n<body class=\"studio today\">")
    ; __append(include('rail'))
    ; __append("\n")
    ;
const icon=n=>include('icons',{n}),total=counts[0]+counts[1]
const url=filter=>'?'+new URLSearchParams({day,filter})
const worship='/admin/notes?day='+day
const date=new Date(now+'T12:00:00Z').toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Moscow'})

    ; __append("\n<main><header>Управление приходом<em>")
    ;  if(locals.fullPreview){
    ; __append("Закрытый просмотр")
    ;  }else{
    ; __append("<a href=\"/\">")
    ; __append(escapeFn(locals.workstation?'Сайт на этом компьютере':'Открыть сайт'))
    ; __append("　↗</a>")
    ;  }
    ; __append("</em></header>\n<article><h1>Сегодня</h1><span>")
    ; __append(escapeFn(date[0].toUpperCase()+date.slice(1)))
    ; __append("</span><em>")
    ;  if(inbox){
    ; __append("Новых сообщений · ")
    ; __append(escapeFn(unreadCount))
    ;  }
    ; __append("　")
    ;  if(printAllowed){
    ; __append("Имён к печати · ")
    ; __append(escapeFn(total))
    ;  }
    ; __append("</em></article>\n")
    ;  if(locals.fullPreview){
    ; __append("\n<div class=\"preview-links\">\n<a href=\"/admin/articles\">")
    ; __append(icon(4))
    ; __append("<span>Материалы<small>200 черновиков · Только просмотр</small></span>")
    ; __append(icon(10))
    ; __append("</a>\n<a href=\"/admin/notes\">")
    ; __append(icon(2))
    ; __append("<span>Записки и поминовения<small>10 учебных записок · Можно проверить отметки</small></span>")
    ; __append(icon(10))
    ; __append("</a>\n</div>\n")
    ;  }else if(locals.durable&&(names.articles||names.notes)){
    ; __append("\n<div class=\"preview-links\">\n")
    ;  if(names.articles){
    ; __append("<a href=\"/admin/articles\">")
    ; __append(icon(4))
    ; __append("<span>Материалы<small>Открыть список статей</small></span>")
    ; __append(icon(10))
    ; __append("</a>")
    ;  }
    ; __append("\n")
    ;  if(names.notes){
    ; __append("<a href=\"/admin/notes\">")
    ; __append(icon(2))
    ; __append("<span>Записки и поминовения<small>")
    ; __append(escapeFn(locals.sampleDay?'Учебные записки · Отметки сохраняются':'Открыть записки'))
    ; __append("</small></span>")
    ; __append(icon(10))
    ; __append("</a>")
    ;  }
    ; __append("\n</div>\n")
    ;  }
    ; __append("\n")
    ;  if(locals.review){const {link,totals}=review
    ; __append("\n<div class=\"review-summary paper\">\n<div class=\"review-caption\"><a href=\"/admin/articles/desk\">Что проверить ")
    ; __append(icon(10))
    ; __append("</a><small>По последней версии каждого текста</small></div>\n")
    ; for(const [kind,title,main] of [['articles','Статьи','/admin/articles'],['series','Выпуски','/admin/articles/series']]){const n=totals[kind]
    ; __append("\n<div class=\"review-group\" data-kind=\"")
    ; __append(escapeFn(kind))
    ; __append("\"><a class=\"review-title\" href=\"")
    ; __append(escapeFn(main))
    ; __append("\">")
    ; __append(escapeFn(title))
    ; __append(" · ")
    ; __append(escapeFn(n.all))
    ; __append("</a>\n")
    ; for(const [f,label] of [['late','Срок прошёл'],['today','На сегодня'],['unread','Я не читал'],['pending','Не согласованы']]){
    ; __append("\n<a class=\"")
    ; __append(escapeFn(f==='late'&&n[f]?'review-late':''))
    ; __append("\" href=\"")
    ; __append(escapeFn(link(f,kind)))
    ; __append("\"><span>")
    ; __append(escapeFn(label))
    ; __append("</span> <b>")
    ; __append(escapeFn(n[f]))
    ; __append("</b></a>\n")
    ; }
    ; __append("</div>")
    ; }
    ; __append("\n</div>")
    ; }
    ; __append("\n")
    ;  if(primary&&backupWarning){
    ; __append("<a class=\"backup-warning\" role=\"alert\" href=\"/admin/backups\">")
    ; __append(escapeFn(backupWarning))
    ; __append(" <b>Проверить копии →</b></a>")
    ;  }
    ; __append("\n<div class=\"grid ")
    ; __append(escapeFn(!inbox||(!printAllowed&&!names.routes)?'single':''))
    ; __append("\">\n")
    ;  if(inbox){
    ; __append("<div class=\"paper mail\"><section><h2>Входящие</h2><em></em><details class=\"find\" ")
    ; __append(escapeFn(inbox.search?'open':''))
    ; __append("><summary aria-label=\"Поиск по сообщениям\">")
    ; __append(icon(9))
    ; __append("</summary>\n<form method=\"post\"><input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"day\" value=\"")
    ; __append(escapeFn(day))
    ; __append("\"><input name=\"term\" placeholder=\"Поиск по вопросам\" aria-label=\"Поиск по вопросам\" maxlength=\"80\" value=\"")
    ; __append(escapeFn(inbox.search))
    ; __append("\"><button>Найти</button><a href=\"?day=")
    ; __append(escapeFn(day))
    ; __append("\">Сбросить</a></form></details></section>\n<div class=\"tabs\">")
    ;  for(const [key,title] of [['','Все сообщения'],['new','Новые · '+unreadCount],['work','В работе · '+inbox.work]]){
    ; __append("<a href=\"")
    ; __append(escapeFn(url(key)))
    ; __append("\" aria-current=\"")
    ; __append(escapeFn((inbox.filter||'')===key?'page':'false'))
    ; __append("\">")
    ; __append(escapeFn(title))
    ; __append("</a>")
    ;  }
    ; __append("</div>\n")
    ;  if(inbox.delivery){
    ; __append("<div role=\"alert\"><a class=\"status warn\" href=\"")
    ; __append(escapeFn(url('delivery')))
    ; __append("\" aria-current=\"")
    ; __append(escapeFn(inbox.filter==='delivery'?'page':'false'))
    ; __append("\">Отправка ответов не подтверждена<em>Проверить · ")
    ; __append(escapeFn(inbox.delivery))
    ; __append("</em></a></div>")
    ;  }
    ; __append("\n")
    ;  if(inbox.overdue){
    ; __append("<a class=\"status warn\" href=\"")
    ; __append(escapeFn(url('overdue')))
    ; __append("\" aria-current=\"")
    ; __append(escapeFn(inbox.filter==='overdue'?'page':'false'))
    ; __append("\">Без ответа сутки или дольше<em>Открыть · ")
    ; __append(escapeFn(inbox.overdue))
    ; __append("</em></a>")
    ;  }
    ; __append("\n")
    ;  for(const q of inbox.rows){ const t=new Date(q.activity),tz={timeZone:'Europe/Moscow'}
    ; __append("\n<a class=\"row ")
    ; __append(escapeFn(q.seen?'read':''))
    ; __append("\" href=\"/admin/questions?open=")
    ; __append(escapeFn(q.id))
    ; __append("#q-")
    ; __append(escapeFn(q.id))
    ; __append("\"><strong>")
    ; __append(escapeFn(q.subject.slice(0,200)))
    ; __append("</strong><small>")
    ; __append(escapeFn(q.letter?'Почта':'Сайт'))
    ; __append("</small><time>")
    ; __append(escapeFn(t.toLocaleDateString('sv-SE',tz)===now?t.toLocaleTimeString('ru-RU',{...tz,hour:'2-digit',minute:'2-digit'}):t.toLocaleDateString('ru-RU',tz)))
    ; __append("</time>")
    ; __append(icon(10))
    ; __append("</a>\n")
    ;  }if(!inbox.rows.length){
    ; __append("<p>")
    ; __append(escapeFn(inbox.search||inbox.filter?'По этому отбору сообщений нет.':'Здесь появятся вопросы с сайта и ответы по почте.'))
    ; __append("</p>")
    ;  }
    ; __append("\n")
    ;  if(inbox.page||inbox.total>12){
    ; __append("<form class=\"pages\" method=\"post\">\n<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"term\" value=\"")
    ; __append(escapeFn(inbox.search))
    ; __append("\"><input type=\"hidden\" name=\"filter\" value=\"")
    ; __append(escapeFn(inbox.filter))
    ; __append("\"><input type=\"hidden\" name=\"day\" value=\"")
    ; __append(escapeFn(day))
    ; __append("\">\n")
    ;  if(inbox.page){
    ; __append("<button name=\"page\" value=\"")
    ; __append(escapeFn(inbox.page-1))
    ; __append("\">Назад</button>")
    ;  }
    ; __append("\n<span>")
    ; __append(escapeFn(inbox.page+1))
    ; __append(" из ")
    ; __append(escapeFn(Math.ceil(inbox.total/12)))
    ; __append("</span>\n")
    ;  if((inbox.page+1)*12<inbox.total){
    ; __append("<button name=\"page\" value=\"")
    ; __append(escapeFn(inbox.page+1))
    ; __append("\">Далее</button>")
    ;  }
    ; __append("</form>")
    ;  }
    ; __append("\n<a class=\"link\" href=\"/admin/questions\">Все входящие ")
    ; __append(icon(10))
    ; __append("</a></div>")
    ;  }
    ; __append("\n<div class=\"right\">\n")
    ;  if(printAllowed){
    ; __append("<div class=\"paper print\"><section><h2>К богослужению</h2></section>\n<form class=\"date\">")
    ; __append(icon(5))
    ; __append("<label for=\"service-day\">")
    ; __append(escapeFn(new Date(day+'T12:00:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Moscow'})))
    ; __append("</label><input id=\"service-day\" aria-label=\"Дата службы\" type=\"date\" name=\"day\" required value=\"")
    ; __append(escapeFn(day))
    ; __append("\"><button aria-label=\"Показать списки на дату\">")
    ; __append(icon(10))
    ; __append("</button></form>\n")
    ;  if(total){
    ; __append("<div class=\"stats\">")
    ;  counts.forEach((v,n)=>{
    ; __append("<div><b>")
    ; __append(escapeFn(v))
    ; __append("</b><small>")
    ; __append(escapeFn(n?'Об упокоении':'О здравии'))
    ; __append("</small></div>")
    ;  })
    ; __append("</div>\n<a class=\"action\" href=\"")
    ; __append(escapeFn(worship))
    ; __append("#lists\">")
    ; __append(icon(3))
    ; __append("Списки и печать</a>\n")
    ;  }else{
    ; __append("<p>На эту дату нет имён, ожидающих поминовения. Выберите другую дату или добавьте записки.</p><a class=\"link\" href=\"")
    ; __append(escapeFn(worship))
    ; __append("#choose\">Выбрать записки →</a><button disabled>")
    ; __append(icon(3))
    ; __append("Списки и печать</button>")
    ;  }
    ; __append("\n<a class=\"link\" href=\"")
    ; __append(escapeFn(worship))
    ; __append("#all-notes\">Записки и поминовения ")
    ; __append(icon(10))
    ; __append("</a></div>")
    ;  }
    ; __append("\n")
    ;  if(names.routes){ const issue=links.find(l=>!l.ok)
    ; __append("\n")
    ;  if(issue){
    ; __append("<a class=\"mobile health\" href=\"")
    ; __append(escapeFn(issue.url))
    ; __append("\">")
    ; __append(icon(7))
    ; __append(escapeFn(issue.title))
    ; __append(" · проверить<em>Связь →</em></a>")
    ;  }
    ; __append("\n<div class=\"paper\"><section><h2>Связь</h2></section>\n")
    ;  for(const l of links){
    ; __append("<a href=\"")
    ; __append(escapeFn(l.url))
    ; __append("\" class=\"status ")
    ; __append(escapeFn(l.ok?'':'warn'))
    ; __append("\">")
    ; __append(escapeFn(l.title))
    ; __append("<em>")
    ; __append(escapeFn(l.ok?'Настроено':l.warning||'Настроить →'))
    ; __append("</em></a>")
    ;  }
    ; __append("\n<a class=\"link\" href=\"/admin/routes\">Получатели уведомлений ")
    ; __append(icon(10))
    ; __append("</a></div>")
    ;  }
    ; __append("\n")
    ;  if(!inbox&&!printAllowed&&!names.routes){
    ; __append("<div class=\"paper\"><h2>Ваши разделы</h2>")
    ;  for(const [key,title] of Object.entries(names)){
    ; __append("<a class=\"link\" href=\"/admin/")
    ; __append(escapeFn(key))
    ; __append("\">")
    ; __append(escapeFn(title))
    ; __append("</a>")
    ;  }
    ; __append("</div>")
    ;  }
    ; __append("\n</div></div></main></body></html>\n")
  }
  return __output;

},
"series":function anonymous(locals, escapeFn, include, rethrow
) {
escapeFn = escapeFn || function (markup) {
  return markup == undefined
    ? ''
    : String(markup)
      .replace(_MATCH_HTML, encode_char);
};
var _ENCODE_HTML_RULES = {
      "&": "&amp;"
    , "<": "&lt;"
    , ">": "&gt;"
    , '"': "&#34;"
    , "'": "&#39;"
    }
  , _MATCH_HTML = /[&<>'"]/g;
function encode_char(c) {
  return _ENCODE_HTML_RULES[c] || c;
};
;
  var __output = "";
  function __append(s) { if (s !== undefined && s !== null) __output += s }
  with (locals || {}) {
    ; __append("<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"robots\" content=\"noindex,nofollow\"><title>Календарь редакции · КиМ</title><link rel=\"stylesheet\" href=\"/admin/series.css\"><link rel=\"stylesheet\" href=\"/admin/studio.css\"></head>\n")
    ;
 const phases=[
  ['unread','Я не читал',r=>r.body.trim()&&!r.read],
  ['read','Я прочитал',r=>r.read],
  ['late','Срок выпуска прошёл',r=>r.body.trim()&&!published(r)&&r.date<today],
  ['ожидает','На согласовании',r=>r.body.trim()&&!r.reviewer],
  ['согласовано','Согласовано',r=>r.reviewer],
  ['опубликовано','Опубликовано',r=>r.online!=null],
  ['правки','Правки после выпуска',r=>r.online!=null&&!published(r)],
  ['пусто','Без текста',r=>!r.body.trim()],
  ['текст','Проверить текст',r=>!r.checked],
  ['согласование','Нужно согласование',r=>!r.reviewer],
  ['запись','Нужна запись',r=>r.minutes&&!r.audio],
  ['ракурс и подпись','Ракурс и подпись',r=>r.id==='L02'&&!r.image],
  ['текст готов','Текст готов',r=>r.textReady],
  ['готово','Все проверки пройдены',r=>!r.todo.length]]
 const filter=phases.find(([key])=>key===q.f)?.[2]
 const search=typeof q.find==='string'?q.find.trim().slice(0,120):''
 const norm=s=>s.toLowerCase().replaceAll('ё','е')
 const visible=rows.filter(r=>(!q.s||q.s===r.id[0])&&(!filter||filter(r))&&
  (!search||norm([r.id,r.title,r.series,r.body,...r.readers.map(a=>a.actor)].join(' ')).includes(norm(search))))
 const byName=(a,b)=>a.localeCompare(b,'ru',{numeric:true})
 const orders={date:'По дате выпуска',title:'По названию',group:'По сериям',edited:'Сначала свежие правки'}
 const sort=typeof q.sort==='string'&&Object.hasOwn(orders,q.sort)?q.sort:'date'
 if(sort==='title')visible.sort((a,b)=>byName(a.title,b.title))
 if(sort==='group')visible.sort((a,b)=>byName(a.series,b.series))
 if(sort==='edited')visible.sort((a,b)=>(b.editedAt||0)-(a.editedAt||0))
 function link(id){
  const u=new URLSearchParams()
  if(id)u.set('id',id)
  for(const key of ['s','f','find','sort'])if(typeof q[key]==='string'&&q[key])u.set(key,q[key].slice(0,120))
  return u.size?'?'+u:'/admin/articles/series'
 }
 const stamp=n=>n?new Date(n).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):''
 const readers=v=>v.readers.map(m=>m.actor+' · '+stamp(m.stamp)).join(', ')

    ; __append("\n<body class=\"studio series-page\">")
    ; __append( include("rail") )
    ; __append("<main><nav class=\"series-tools\"><a href=\"/admin/articles\">← Материалы</a><a href=\"")
    ; __append(escapeFn(link()))
    ; __append("\">Календарь выпусков</a>\n")
    ;  if(locals.deskEnabled){
    ; __append("<a href=\"/admin/articles/desk\">Что проверить</a>")
    ; }
    ; __append("</nav>\n")
    ;  if(workstation){
    ; __append("<p class=\"series-local\">Выпуск виден только на этом компьютере. Сайт на Render не изменится.</p>")
    ;  }
    ; __append("\n")
    ;  if(card){const r=card,{edit,review,combined,publish,media,withdraw}=rights,current=published(r),due=r.date<=today
    ; __append("\n<p>")
    ; __append(escapeFn(r.id))
    ; __append(" · ")
    ; __append(escapeFn(r.series))
    ; __append(" · ")
    ; __append(escapeFn(r.format))
    ; __append("</p><h1>")
    ; __append(escapeFn(r.title))
    ; __append("</h1>\n<details><summary>Задание, чтение и ссылки</summary>\n<p>")
    ; __append(escapeFn(r.need))
    ; __append(". ")
    ; __append(escapeFn(r.context))
    ; __append(". ")
    ; __append(escapeFn(r.alternative))
    ; __append(".</p>\n<p>Чтение — ")
    ; __append(escapeFn(r.duration?'около '+r.duration+' мин':'нет текста'))
    ; __append(". Следующий шаг — ")
    ; __append(escapeFn(r.link))
    ; __append(".</p>\n<p>Текст проверил — ")
    ; __append(escapeFn(r.checkedBy||'пока не назначен'))
    ; __append(" · ")
    ; __append(escapeFn(r.checkedAt||'дата не указана'))
    ; __append(".</p>\n<p>")
    ; __append(escapeFn(r.brief))
    ; __append(" ")
    ; __append(escapeFn(r.reading))
    ; __append("</p>\n")
    ; if(r.sources.length){
    ; __append("<details><summary>Источники для сверки · ")
    ; __append(escapeFn(r.sources.length))
    ; __append("</summary>\n<ol>")
    ; for(const url of r.sources){
    ; __append("<li><a href=\"")
    ; __append(escapeFn(url))
    ; __append("\" target=\"_blank\" rel=\"noopener noreferrer\" referrerpolicy=\"no-referrer\">")
    ; __append(escapeFn(decodeURI(url)))
    ; __append("</a></li>")
    ; }
    ; __append("</ol></details>")
    ; }
    ; __append("<details><summary>Шаблон рубрики</summary><p>")
    ; __append(escapeFn(styles[r.id[0]]))
    ; __append("</p></details>\n<p>Связанный материал · <a href=\"?id=")
    ; __append(escapeFn(r.link.split(' ')[0]))
    ; __append("\">")
    ; __append(escapeFn(r.link))
    ; __append("</a> · ")
    ; __append(escapeFn(r.condition))
    ; __append(". При переносе сверьте даты и доступность вручную.</p></details>\n")
    ;  function hidden(){
    ; __append("<input type=\"hidden\" name=\"csrf\" value=\"")
    ; __append(escapeFn(csrf))
    ; __append("\"><input type=\"hidden\" name=\"id\" value=\"")
    ; __append(escapeFn(r.id))
    ; __append("\"><input type=\"hidden\" name=\"rev\" value=\"")
    ; __append(escapeFn(r.rev))
    ; __append("\">")
    ;  }
    ; __append("\n<div class=\"series-readers\">\n<div><strong>Версия ")
    ; __append(escapeFn(r.version))
    ; __append(" · ")
    ; __append(escapeFn(r.read?'Вы прочитали':r.body.trim()?'Вы ещё не читали':'Без текста'))
    ; __append("</strong>\n")
    ;  if(r.editedAt){
    ; __append("<p>Последняя правка · ")
    ; __append(escapeFn(r.editor))
    ; __append(" · ")
    ; __append(escapeFn(stamp(r.editedAt)))
    ; __append(" мск</p>")
    ;  }
    ; __append("\n<p>")
    ; __append(escapeFn(r.readers.length?'Прочитали · '+readers(r)+' мск':'Отметок о прочтении пока нет'))
    ; __append("</p></div>\n")
    ;  if(r.body.trim()&&!r.read){
    ; __append("<form method=\"post\">")
    ; hidden()
    ; __append("\n<button name=\"action\" value=\"read\">Я прочитал</button><small>Без согласования</small></form>")
    ; }
    ; __append("\n</div>\n")
    ; const start=visible.findIndex(v=>v.id===r.id)
const nextUnread=visible.slice(start+1).concat(visible.slice(0,Math.max(start,0))).find(v=>v.id!==r.id&&!v.read&&v.body.trim())
    ; __append("\n<p class=\"series-tools\">")
    ;  if(r.body.trim()){
    ; __append("<a href=\"/admin/articles/series/preview/")
    ; __append(escapeFn(r.id))
    ; __append("\">Прочитать и распечатать</a>")
    ;  }
    ; __append("\n")
    ;  if(nextUnread){
    ; __append("<a href=\"")
    ; __append(escapeFn(link(nextUnread.id)))
    ; __append("\">Следующий непрочитанный · ")
    ; __append(escapeFn(nextUnread.id))
    ; __append(" →</a>")
    ; }
    ; __append("</p>\n")
    ;  if(history.length){
    ; __append("<details class=\"series-history\"><summary>История правок · ")
    ; __append(escapeFn(history.length))
    ; __append("</summary>\n<p>Здесь сохранены прежние тексты, плановые даты и отметки о прочтении. Время московское.</p>\n")
    ; for(const old of history){
    ; __append("<details><summary>Версия ")
    ; __append(escapeFn(old.version))
    ; __append(" · ")
    ; __append(escapeFn(old.editedAt?stamp(old.editedAt)+' · '+old.editor:'Дата правки неизвестна'))
    ; __append(escapeFn(r.onlineVersion===old.version?' · На сайте':''))
    ; __append("</summary>\n<p>Плановая дата · ")
    ; __append(escapeFn(old.date.split('-').reverse().join('.')))
    ; __append("</p>\n<p>")
    ; __append(escapeFn(old.readers.length?'Прочитали · '+readers(old):'Отметок о прочтении нет'))
    ; __append("</p>\n<div class=\"series-before\">")
    ; __append(escapeFn(old.body||'В этой версии текста нет.'))
    ; __append("</div>\n")
    ;  if(edit&&(old.body!==r.body||old.date!==r.date)){
    ; __append("\n<form method=\"post\">")
    ; hidden()
    ; __append("<input type=\"hidden\" name=\"version\" value=\"")
    ; __append(escapeFn(old.version))
    ; __append("\">\n<label><input required name=\"confirm\" type=\"checkbox\" value=\"yes\"> Вернуть текст и дату в новый черновик. Отметки останутся в истории. Публикация не изменится.</label>\n<button name=\"action\" value=\"restore\">Восстановить версию ")
    ; __append(escapeFn(old.version))
    ; __append("</button></form>\n")
    ; }
    ; __append("</details>")
    ; }
    ; __append("</details>")
    ; }
    ; __append("\n")
    ;  if(r.online!=null){
    ; __append("\n<p class=\"series-notice\"><a href=\"/materials/?edition=")
    ; __append(escapeFn(r.id))
    ; __append("\">Открыть публикацию · версия ")
    ; __append(escapeFn(r.onlineVersion))
    ; __append("</a>\n")
    ; __append(escapeFn(current?'Эта версия уже опубликована.':'Для читателей пока доступна прежняя версия.'))
    ; __append(" Правки останутся в редакции до нового выпуска.</p>\n")
    ;  }
    ; __append("\n")
    ;  function confirm(){
    ; __append("<label class=\"series-confirm\"><input required type=\"checkbox\" value=\"yes\" name=\"confirm\"> Проверены даты, источники и ссылки. Разрешаю выпустить текст")
    ; __append(escapeFn(r.minutes?' без аудио':''))
    ; __append(".</label>")
    ;  }
    ; __append("\n<form method=\"post\" class=\"series-editor\"><p role=\"status\" class=\"series-unsaved\" hidden>Есть несохранённые правки. Сохраните их перед другими действиями.</p>")
    ; hidden()
    ; __append("\n<label>Плановая дата по Москве <input type=\"date\" name=\"date\" required min=\"1901-01-01\" max=\"2099-12-31\" value=\"")
    ; __append(escapeFn(r.date))
    ; __append("\" ")
    ; __append(escapeFn(edit?'':'disabled'))
    ; __append("></label>\n<label>Текст · версия ")
    ; __append(escapeFn(r.version))
    ; __append("<textarea name=\"body\" rows=\"18\" maxlength=\"30000\" ")
    ; __append(escapeFn(edit?'':'readonly'))
    ; __append(">")
    ; __append(escapeFn(r.body))
    ; __append("</textarea></label>\n")
    ; if(edit){
    ; __append("<button name=\"action\" value=\"save\" formnovalidate>Сохранить правки</button> Изменения текста или даты сбросят проверки.")
    ; }
    ; __append("\n")
    ; if(!current&&combined&&due&&(r.id!=='L02'||r.image)){
    ; confirm()
    ; __append("\n<button name=\"action\" value=\"approvePublish\">")
    ; __append(escapeFn(r.online!=null?'Согласовать и обновить выпуск':'Согласовать и опубликовать'))
    ; __append("</button>\n")
    ; }
    ; __append("</form>\n")
    ; if(!due){
    ; __append("<p>Публикация доступна с ")
    ; __append(escapeFn(r.date.split('-').reverse().join('.')))
    ; __append(" по Москве. В этот день потребуется подтверждение.</p>")
    ; }
    ; __append("\n")
    ; if(!current&&!combined&&publish&&r.textReady&&due){
    ; __append("<form method=\"post\">")
    ; hidden()
    ; confirm()
    ; __append("\n<button name=\"action\" value=\"publish\">Опубликовать согласованную версию</button></form>")
    ; }
    ; __append("\n<h2>")
    ; __append(escapeFn(r.todo.length?'Осталось проверить · '+r.todo.join(', '):'Готово к передаче в редакцию'))
    ; __append("</h2>\n<p>")
    ; if(r.textReady){
    ; __append("Текст готов к передаче. ")
    ; }
    ; __append("По плану проверяют · ")
    ; __append(escapeFn(r.reviewers))
    ; __append("</p>\n<p>Текст · ")
    ; __append(escapeFn(r.checked?'проверен':r.body?'черновик':'нет текста'))
    ; __append("　Согласовал · ")
    ; __append(escapeFn(r.reviewer||'ожидается проверка'))
    ; __append("</p>\n<form method=\"post\">")
    ; hidden()
    ; __append("\n")
    ; if(edit&&r.body.trim()&&!r.checked){
    ; __append("<button name=\"action\" value=\"check\">Текст проверен</button>")
    ; }
    ; __append("\n")
    ; if(review&&r.checked){if(!r.reviewer){
    ; __append("<button name=\"action\" value=\"approve\">Подтвердить согласование священником</button>")
    ; }
    ; __append("\n<button name=\"action\" value=\"return\">Вернуть в работу</button>")
    ; }
    ; __append("\n")
    ; if(media&&r.id==='L02'){
    ; __append("<button name=\"action\" value=\"image\">")
    ; __append(escapeFn(r.image?'Снять отметку о ракурсе':'Ракурс и подпись проверены'))
    ; __append("</button>")
    ; }
    ; __append("</form>\n")
    ; if(r.minutes){
    ; __append("<p>Запись · ")
    ; __append(escapeFn(r.minutes))
    ; __append(" мин · ")
    ; __append(escapeFn(r.audio||'ожидается'))
    ; __append("</p>\n")
    ; if(media&&r.reviewer){
    ; __append("<form method=\"post\">")
    ; hidden()
    ; __append("<label>Имя проверенного файла (очистите для отмены отметки) <input name=\"audio\" maxlength=\"200\" value=\"")
    ; __append(escapeFn(r.audio))
    ; __append("\"></label><button name=\"action\" value=\"audio\">Сохранить отметку</button></form>")
    ; }
    ; }
    ; __append("\n")
    ;  if(r.online!=null&&withdraw){
    ; __append("<details><summary>Снять выпуск с сайта</summary>\n<form method=\"post\">")
    ; hidden()
    ; __append("<label><input required type=\"checkbox\" value=\"yes\" name=\"confirm\"> Страница перестанет открываться по прежней ссылке. Подтверждаю снятие.</label>\n<button name=\"action\" value=\"withdraw\">Снять с сайта</button></form></details>")
    ;  }
    ; __append("\n")
    ; }else{

    ; __append("\n<h1>Календарь выпусков</h1>\n<p>Шесть серий на 90 дней. Выпуски считаются отдельно от статей.</p>\n<details><summary>Отзывы взрослых за 28 и 90 дней</summary>\n<p>Ответы сгруппированы по сериям. Число отметок не показывает, сколько человек участвовало.</p>\n")
    ;  if(!feedback.length){
    ; __append("<p>Отзывов пока нет.</p>")
    ;  }
    ; __append("\n")
    ;  for(const f of feedback){
    ; __append("<p>")
    ; __append(escapeFn(rows.find(r=>r.id[0]===f.kind)?.series))
    ; __append(" · ")
    ; __append(escapeFn(({useful:'Пригодилось',continue:'Хочу продолжение',difficult:'Было неудобно'})[f.answer]))
    ; __append(" · ")
    ; __append(escapeFn(f.n28))
    ; __append(" за 28 дней, ")
    ; __append(escapeFn(f.n90))
    ; __append(" за 90</p>")
    ;  }
    ; __append("</details>\n<p>Всего ")
    ; __append(escapeFn(rows.length))
    ; __append(" · с текстом ")
    ; __append(escapeFn(rows.filter(r=>r.body.trim()).length))
    ; __append(" · согласовано ")
    ; __append(escapeFn(rows.filter(r=>r.reviewer).length))
    ; __append(" · опубликовано ")
    ; __append(escapeFn(rows.filter(r=>r.online!=null).length))
    ; __append(" · записано ")
    ; __append(escapeFn(rows.filter(r=>r.audio).length))
    ; __append(" из ")
    ; __append(escapeFn(rows.filter(r=>r.minutes).length))
    ; __append("</p>\n<div class=\"series-tools\">\n<a href=\"?f=unread\">Я не читал · ")
    ; __append(escapeFn(rows.filter(r=>r.body.trim()&&!r.read).length))
    ; __append("</a>\n<a href=\"?f=read\">Я прочитал · ")
    ; __append(escapeFn(rows.filter(r=>r.read).length))
    ; __append("</a>\n<a href=\"?f=late\">Срок прошёл · ")
    ; __append(escapeFn(rows.filter(r=>r.body.trim()&&!published(r)&&r.date<today).length))
    ; __append("</a></div>\n<form class=\"series-filters\"><input type=\"search\" name=\"find\" aria-label=\"Номер, текст или читатель\" placeholder=\"Номер, текст или читатель\" maxlength=\"120\" value=\"")
    ; __append(escapeFn(search))
    ; __append("\"><select name=\"s\" aria-label=\"Серия\"><option value=\"\">Все серии</option>")
    ; for(const k of Object.keys(styles)){
    ; __append("<option value=\"")
    ; __append(escapeFn(k))
    ; __append("\" ")
    ; __append(escapeFn(q.s===k?'selected':''))
    ; __append(">")
    ; __append(escapeFn(rows.find(r=>r.id[0]===k).series))
    ; __append("</option>")
    ; }
    ; __append("</select>\n<select name=\"f\" aria-label=\"Что осталось\"><option value=\"\">Все этапы</option>")
    ; for(const [key,label] of phases){
    ; __append("<option value=\"")
    ; __append(escapeFn(key))
    ; __append("\" ")
    ; __append(escapeFn(q.f===key?'selected':''))
    ; __append(">")
    ; __append(escapeFn(label))
    ; __append("</option>")
    ; }
    ; __append("</select>\n<select name=\"sort\" aria-label=\"Сортировка\">")
    ; for(const [key,label] of Object.entries(orders)){
    ; __append("<option value=\"")
    ; __append(escapeFn(key))
    ; __append("\" ")
    ; __append(escapeFn(sort===key?'selected':''))
    ; __append(">")
    ; __append(escapeFn(label))
    ; __append("</option>")
    ; }
    ; __append("</select>\n<button>Показать</button> <a href=\"/admin/articles/series\">Сбросить</a></form>\n<p>В выборке ")
    ; __append(escapeFn(visible.length))
    ; __append(" · план аудио ")
    ; __append(escapeFn(visible.reduce((a,r)=>a+r.minutes,0)))
    ; __append(" мин</p>\n")
    ; for(const r of visible){
    ; __append("<article><time>")
    ; __append(escapeFn(r.date.split('-').reverse().join('.')))
    ; __append("</time><div><small>")
    ; __append(escapeFn(r.series))
    ; __append(" · ")
    ; __append(escapeFn(r.id))
    ; __append("</small><br><a href=\"")
    ; __append(escapeFn(link(r.id)))
    ; __append("\">")
    ; __append(escapeFn(r.title))
    ; __append("</a><br><small>Версия ")
    ; __append(escapeFn(r.version))
    ; __append(escapeFn(r.editedAt?' · '+stamp(r.editedAt)+' мск':''))
    ; __append(escapeFn(r.readers.length?' · Прочитали · '+r.readers.map(v=>v.actor).join(', '):''))
    ; __append("</small></div><small><b>")
    ; __append(escapeFn(published(r)?'Опубликовано':r.online!=null?'Правки после выпуска':!r.body.trim()?'Без текста':r.reviewer?'Согласовано':'На согласовании'))
    ; __append("</b>\n")
    ; if(r.body.trim()){
    ; __append("<br>")
    ; __append(escapeFn(r.read?'Вы прочитали':'Вы ещё не читали'))
    ; }
    ; __append("\n")
    ; if(r.minutes&&!r.audio){
    ; __append("<br>Нужна запись · ")
    ; __append(escapeFn(r.minutes))
    ; __append(" мин")
    ; }
    ; __append("</small></article>")
    ; }
    ; __append("\n")
    ; }
    ; __append("<footer>Внутренний план. Отметки ставятся вручную. Здесь можно отметить готовность аудио. Сам файл не загружается. Автоматической публикации нет.</footer></main></body></html>\n")
  }
  return __output;

}}
;const demoPhotos=(()=>{
// Shared by the server and the static demo. Never trust media URLs from a form.
const albumLimit=12
class PhotoError extends Error{}
function requirePhoto(ok,message='Проверьте состав альбома и выберите обложку'){
 if(!ok)throw new PhotoError(message)
}

function caption(value){
 requirePhoto(typeof value==='string'&&value.length<=250,'В подписи к фотографии должно быть не больше 250 символов')
 return value.trim()
}
function composition(b,prev,count){
 const old=prev?.photos||(prev?.image?[{image:prev.image,alt:prev.alt||''}]:[])
 requirePhoto(b.pictures===undefined||typeof b.pictures==='string')
 let rows
 if(b.pictures){
  try{rows=JSON.parse(b.pictures)}catch{throw new PhotoError('Не удалось прочитать список фотографий')}
 }else{
  // Upload without the interactive editor appends to the existing album.
  rows=old.map((_,original)=>({original})).concat(Array.from({length:count},(_,file)=>({file})))
 }
 requirePhoto(Array.isArray(rows)&&rows.length>0&&rows.length<=albumLimit,'Добавьте от 1 до 12 фотографий в альбом')
 const used=new Set()
 let kept=-1,added=0
 const plan=rows.map((entry,i)=>{
  requirePhoto(entry&&typeof entry==='object'&&!Array.isArray(entry))
  const original=Object.hasOwn(entry,'original')
  requirePhoto(original!==Object.hasOwn(entry,'file'))
  const key=original?'original':'file',index=entry[key]
  requirePhoto(Object.keys(entry).every(k=>k===key||k==='alt'))
  requirePhoto(Number.isInteger(index)&&index>=0&&index<(original?old.length:count))
  requirePhoto(!used.has(key+index),'Фотография уже есть в этом списке')
  used.add(key+index)
  if(original&&index===(prev?.cover??0))kept=i
  if(!original)added++
  const prior=original?old[index]:null
  return {image:prior?.image,file:entry.file,alt:caption(entry.alt===undefined?prior?.alt||'':entry.alt)}
 })
 requirePhoto(added===count,'Список фотографий не совпадает с загрузкой')
 const value=b.cover??''
 requirePhoto(typeof value==='string'&&/^(?:0|[1-9]\d?)?$/.test(value))
 const cover=value===''?Math.max(0,kept):Number(value)
 requirePhoto(cover<plan.length,'Выберите обложку среди фотографий альбома')
 return {plan,cover}
}

function planPhotos(section,prev,b,count){
 const kind=b.kind??prev?.kind??'photo'
 requirePhoto(kind==='photo'||(kind==='album'&&section==='events'),'Проверьте вид публикации')
 requirePhoto(prev?.kind!=='album'||kind==='album','Сохраните фотографии в альбоме')
 const clear=b.clearPhoto==='yes'
 requirePhoto(!clear||section==='build'&&!count,'Снять фотографию можно только с этапа строительства')
 if(kind==='album')return {kind,...composition(b,prev,count)}
 requirePhoto(count<=1&&!b.pictures,'Для нескольких фотографий выберите альбом')
 requirePhoto(section==='build'||count||prev?.image,'Добавьте фотографию')
 const alt=clear?'':caption(b.alt===undefined&&!count?prev?.alt||'':b.alt??'')
 return {kind,clear,alt}
}

function photoFields(prev,selection,paths){
 const {kind,plan,cover,clear,alt}=selection
 if(kind==='photo')return {kind,image:clear?'':paths[0]||prev?.image||'',alt}
 const photos=plan.map(({image,file,alt})=>({image:image||paths[file],alt}))
 return {kind,photos,cover,...photos[cover]}
}

return {planPhotos,photoFields}
})()
