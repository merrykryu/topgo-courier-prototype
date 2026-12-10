const view = document.querySelector("#view");
const sheet = document.querySelector("#sheet");
const sheetTitle = document.querySelector("#sheet-title");
const sheetBody = document.querySelector("#sheet-body");
const notice = document.querySelector("#notice");
const noticeMessage = notice.querySelector(".notice-message");
const filterNames = { new: "Новые", available: "Доступные", work: "В работе" };
const stages = {
  accepted: { label: "Прибыл за заказом", next: "at-store" },
  "at-store": { label: "Получить заказ", next: "pickup", note: "Заказ получен" },
  pickup: { label: "Прибыл к клиенту", next: "arrived" },
  arrived: { label: "Доставить заказ", next: "done", note: "Заказ доставлен" }
};
const demoOrders = [
  { id: "833584887", brand: "ozon", price: 145, pickup: "Санкт-Петербург, Запорожская, 23к2А", drop: "Санкт-Петербург, 3-й Рабфаковский переулок 12к3, 32, подъезд 3", state: "new", bonus: true },
  { id: "833584892", brand: "vv", price: 185, pickup: "Санкт-Петербург, ул. Солнечная, 12", drop: "Пер. Северного света, 8, подъезд 1", state: "new", preparation: true },
  { id: "833584893", brand: "ozon", price: 145, pickup: "Санкт-Петербург, Запорожская, 23к2А", drop: "Санкт-Петербург, 3-й Рабфаковский переулок 12к3, 32, подъезд 3", state: "available" },
  { id: "833584894", brand: "vv", price: 185, pickup: "Санкт-Петербург, ул. Лесных фонарей, 18", drop: "Пр-т Тихого ветра, 22, подъезд 1", state: "available" }
];
const orderNotes = {
  age: ["Товары 18+", "При вручении заказа проверь возраст получателя."],
  door: ["Оставить у двери", "Клиент попросил оставить заказ у двери."],
  snow: ["Заморозка", "В заказе есть замороженные продукты. Используй термосумку."],
  comment: ["Комментарий к адресу", "Вход со двора. Если не получается найти подъезд, свяжись с клиентом."]
};
let activeFilter = "new";
let route = "welcome";
let online = false;
let onBreak = false;
let slotDraft;
let lineMode = "free";
let openedOrderId = "";
let ordersFeedScroll = 0;
let autoAssign = false;
let orders = demoOrders.map(order => ({ ...order }));
let toastTimer;
let confirmation = null;

const img = (file, className = "") =>
  '<img src="./assets/' + file + '" alt=""' + (className ? ' class="' + className + '"' : '') + '>';
const action = (label, name, className = "primary", attrs = "") =>
  '<button type="button" class="' + className + '" data-action="' + name + '" ' + attrs + '>' + label + '</button>';

const homeShortcutLimit = 5;
const homeShortcutCatalog = [
  { id: "schedule", label: "График смен", icon: "home-calendar.svg", target: "home-schedule" },
  { id: "benefits", label: "Выгода", icon: "home-percent.svg", target: "benefits" },
  { id: "learning", label: "Обучение", icon: "home-hat.svg", target: "learning-open" },
  { id: "network", label: "Курьерская сеть", icon: "home-people.svg", target: "network" },
  { id: "points", label: "Мои точки", icon: "settings-shop.svg", target: "home-points" },
  { id: "mobile", label: "Связь", icon: "order-phone.svg", target: "home-mobile" },
  { id: "tow", label: "Эвакуатор", icon: "car.svg", target: "home-shortcut-info", unavailable: "Заказать эвакуатор в прототипе пока нельзя." },
  { id: "shop", label: "Магазин", icon: "personal-money.svg", target: "home-shortcut-info", unavailable: "Покупки в магазине пока недоступны в прототипе." }
];
const homeShortcutDefaults = homeShortcutCatalog.slice(0, homeShortcutLimit).map(({ id }) => id);
const homeShortcutSession = new Map();
const homeShortcutKey = () => "topgo.home-shortcuts." + (authActivePhone || "preview");

function savedHomeShortcuts() {
  const key = homeShortcutKey();
  if (homeShortcutSession.has(key)) return homeShortcutSession.get(key);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) return homeShortcutCatalog.filter(({ id }) => saved.includes(id)).map(({ id }) => id).slice(0, homeShortcutLimit);
  } catch {}
  return homeShortcutDefaults;
}

function saveHomeShortcuts(ids) {
  const key = homeShortcutKey();
  const selected = homeShortcutCatalog.filter(({ id }) => ids.includes(id)).map(({ id }) => id).slice(0, homeShortcutLimit);
  homeShortcutSession.set(key, selected);
  try {
    localStorage.setItem(key, JSON.stringify(selected));
  } catch {}
}

function homeShortcuts() {
  const selected = savedHomeShortcuts();
  if (!selected.length) return "";
  return `<nav class="home-shortcuts home-links" aria-label="Быстрый доступ">${homeShortcutCatalog.filter(({ id }) => selected.includes(id))
    .map(({ id, label, icon, target }) => action(
      `<span class="home-shortcut-icon" aria-hidden="true">${img(icon)}</span><span>${label}</span>`,
      target, "home-shortcut-link", `data-shortcut="${id}"${id === "learning" ? ' id="home-link-learning"' : ""}`
    )).join("")}</nav>`;
}

function bar(title, back, decorations = true) {
  return `<header class="app-header${decorations ? "" : " map-header"}">${action(img("back.svg"), back, "icon-button back", 'aria-label="Назад"')}
    <h1 tabindex="-1">${title}</h1>
    ${decorations ? `<div class="header-icons">
      ${action(img("hat.svg"), "learning-open", "icon-button", 'aria-label="Обучение"')}
      ${action(img("book.svg"), "onboarding-open", "icon-button", 'aria-label="Онбординг"')}
    </div>` : ""}</header>`;
}

function dock(activeRoute = route) {
  const tabs = [
    ["home", "Главная", "house.svg"], ["line", "Заказы", "cube.svg"],
    ["support", "Поддержка", "support.svg"], ["profile", "Профиль", "account.svg"]
  ];
  const current = Object.hasOwn(profileViews, activeRoute) ? "profile" : ["jobs", "network"].includes(activeRoute) ? "home" : activeRoute;
  return `<nav class="dock" aria-label="Основная навигация">${tabs.map(([id, label, file]) =>
    action(img(file), id, "dock-tab", `aria-label="${label}" ${current === id ? 'aria-current="page"' : ""} data-dock`)
  ).join("")}</nav>`;
}

function welcome() {
  return `<main class="auth welcome">
    ${authLogo()}
    <div class="courier">${img("logo.png", "courier-scene")}${img("courier.png", "courier-patch")}</div>
    <h1 tabindex="-1">Доставляй с ТопGo</h1>
    <div class="stack welcome-actions">
      ${action("Войти", "login")}
      ${action("Зарегистрироваться", "auth-register-open", "secondary auth-register-link")}
      ${action("Не могу войти", "auth-recovery-open", "link")}
    </div>
  </main>`;
}

function home() {
  const shortcuts = [
    ["Розыгрыш", "home-prize.png", "raffle-open"], ["Связь", "home-connect.png", "home-mobile"],
    ["Обучение", "home-training.png", "learning-open", "home-story-learning"],
    ["Эвакуатор", "home-tow.png"], ["Магазин", "home-shop.png"]
  ];
  return `<main class="content home">
    <div class="greeting"><div><p>Добрый день</p><h1 tabindex="-1">Константин</h1></div>
      <button type="button" class="icon-button" aria-label="Уведомления" disabled>${img("home-notification.svg")}</button>
    </div>
    ${authRegisteredPhones.has(authActivePhone) && !personalReviewPending ?
      action(`${img("home-registration-alert.png", "home-registration-art")}
        <span>Заполни данные о себе, чтобы получать заказы и откликаться на вакансии</span>
        ${img("vacancy-chevron.svg", "vacancy-chevron vacancy-chevron-right")}`,
        "home-personal-info", "home-registration-next") : ""}
    <div class="home-shortcuts">${shortcuts.map(([label, file, target, id]) => {
      const artwork = target === "home-mobile" ? `<span class="home-connect-art">${img(file)}</span>` : img(file);
      const story = `${artwork}<span>${label}</span>`;
      return target ? action(story, target, "home-shortcut-link", id ? `id="${id}"` : "") : `<div>${story}</div>`;
    }).join("")}</div>
    <section class="earnings card">
      ${action('<span>Заработано за месяц</span><strong>30 840 <small>₽</small></strong>', "transactions", "earnings-link")}
      ${action(online ? "На линии" : "Не на линии", "line", "primary")}
      <div class="balance"><span>${img("coin.svg")}Бонусный баланс</span><b>7 985 <small>коинов</small></b></div>
    </section>
    ${action(`<span><b>ТопGo доставка</b><small>Заказы рядом с вами</small><em>ϟ &nbsp; КЭФ +20%</em></span>${img("home-delivery.png")}`, "line", "home-delivery card")}
    <div class="home-services">
      ${action('<span><b>Биржа вакансий</b><small>5 новых</small></span>' + img("home-jobs.png"), "jobs", "card")}
      ${action('<span><b>Курьерская сеть</b><small>Приглашай друзей</small></span>' + img("home-network.png"), "network", "card")}
    </div>
    ${action(img("home-banner.jpg", "home-banner"), "jobs", "home-banner-link", 'aria-label="Открыть биржу вакансий"')}
    <div class="home-dots" aria-hidden="true"><i></i><i></i><i></i></div>
    ${homeShortcuts()}
  </main>${dock()}`;
}

let raffleBack = "home";
let raffleJoined = false;
const rafflePrizes = [
  ["one", ["iPhone 17 Pro 256 GB", "Игровая консоль Steam Deck LCD 512 GB", "Телевизор 50 дюймов", "Электровелосипед ТопGo"]],
  ["two", ["Смартфон POCO — 2 победителя", "Полноразмерные наушники Soundcore — 2 победителя", "Смарт-часы — 2 победителя", "Мини-принтер — 3 победителя"]],
  ["three", ["Зарядная станция — 3 победителя", "Наушники-капельки — 3 победителя", "Powerbank 30000 — 5 победителей", "Станция Алиса Лайт 2 — 3 победителя"]]
];

function rafflePage() {
  const coin = img("lottery2.png", "raffle-coin");
  return `${bar("Новогодний экспресс", raffleBack, false)}
    <main class="content raffle-page">
      <section class="card raffle-copy">
        <p><strong>В период с 1 декабря по 31 января</strong> ты выполняешь обычную работу и зарабатываешь <span class="raffle-coin-label">ТопGo Coin ${coin}.</span></p>
        <p>Это гарантированное начисление для каждого, кто работает в приложении ТопGo.</p>
        <h2>За что можно получить ${coin}</h2>
        <ul><li>За каждый доставленный заказ</li><li>За работу на Бирже</li><li>За отдельные активности</li></ul>
        <p>Следи за новостями в приложении ТопGo и Telegram — мы будем публиковать задания, за которые можно получить дополнительные <span class="raffle-coin-label">коины ${coin}.</span></p>
        <p>Для самых активных участников мы подготовили сюрприз.</p>
      </section>
      <section class="raffle-prizes">
        <h2>В конкурсе можно побороться за крутые призы</h2>
        ${rafflePrizes.map(([type, prizes], index) => `<section class="card raffle-prize raffle-prize-${type}">
          <h3>Категория ${index + 1}</h3>
          <ul>${prizes.map(prize => `<li>${prize}</li>`).join("")}</ul>
        </section>`).join("")}
      </section>
      <figure class="raffle-bonus">
        <div class="raffle-bonus-art">
          ${img("delivery-new-year-express.png")}
          <h2>Супер-бонус</h2>
          <p>Увеличение твоего дохода до <strong>100%</strong>*</p>
        </div>
        <figcaption>*Смотри в условиях новогоднего конкурса.</figcaption>
      </figure>
      <section class="card raffle-copy">
        <p>Осталось только подтвердить участие в конкурсе и собирать коины.</p>
        <p>В январе у тебя будет возможность обменять свои коины ${coin} на крутые призы <b>без розыгрыша</b>.</p>
        <p><strong>Обязательно ознакомься с условиями конкурса, следи за новостями и забирай подарки!</strong></p>
      </section>
      <form class="raffle-form" id="raffle-form">
        <div class="raffle-consent">
          <input id="raffle-consent" type="checkbox" required ${raffleJoined ? "checked disabled" : ""}>
          <p><label for="raffle-consent">Я согласен на обработку персональных данных ООО «ТопГо Сервис» в целях участия в конкурсе «Новогодний конкурс»</label>
            на условиях ${action("Политики конфиденциальности", "raffle-policy", "link", 'data-policy="privacy"')} и в соответствии с
            ${action("условиями проведения конкурса", "raffle-policy", "link", 'data-policy="terms"')}.</p>
        </div>
        <button type="submit" class="primary" disabled>${raffleJoined ? "Участие отмечено" : "Принять участие"}</button>
      </form>
    </main>`;
}

function benefits() {
  const cards = [
    ["Мобильные услуги", "home-connect.png", "mobile", "benefits-mobile"],
    ["Эвакуатор", "home-tow.png", "tow"],
    ["Приветственный бонус", "benefit-welcome.png", "welcome", "benefits-welcome"],
    ["Чаевые", "benefit-tips.png", "tips", "benefits-tips"],
    ["Скидки<br>и промокоды", "benefit-discounts.png", "discounts", "benefits-discounts"],
    ["Наш сайт", "benefit-site.png", "site"]
  ];
  return `${bar("Выгода", "home", false)}
    <main class="content benefits-page">
      ${cards.map(([label, file, type, target]) => {
        const css = `card benefit-card benefit-card-${type}`;
        const content = `<span>${label}</span><div class="benefit-card-art">${img(file)}</div>`;
        return target ? action(content, target, css) : `<div class="${css}">${content}</div>`;
      }).join("")}
    </main>${dock("home")}`;
}

function benefitArticle(title, body, back = "benefits") {
  return `${bar(title, back, false)}
    <main class="content benefit-article-page">
      <article class="card benefit-article">${body}</article>
    </main>${dock("home")}`;
}

function benefitWelcome() {
  const steps = ["Зарегистрируйся в приложении ТопGo", "Доставь 150 заказов в первые 8 дней", "Получи свой Бонус"];
  return benefitArticle("Приветственный<br>бонус", `
    <ul class="benefit-article-list benefit-bonus-steps">${steps.map(step => `<li>${img("benefit-arrow.svg")}<span>${step}</span></li>`).join("")}</ul>
    <p class="benefit-bonus-start">Дата старта акции считается с того дня когда ты <strong>СКАЧАЛ</strong> приложение.</p>
    <h2 class="benefit-bonus-example">Пример расчёта: ${img("benefit-arrow.svg")}</h2>
    <p>5 марта 2024 ты скачал приложение.</p>
    <p>Тебе позвонит менеджер ТопGo для окончания регистрации. И теперь можешь выходить на доставки. Раз в неделю мы считаем количество доставленных заказов.</p>
    <p>Если за период 5–12 марта ты доставил 150 и более заказов, ты получишь бонус в размере 5000 рублей.</p>
    <p>Заказы доставленные 13 марта и позже в зачёт не идут!</p>`);
}

function benefitTips() {
  const fields = ["ФИО", "Номер телефона", "Электронную почту", "Выбери должность — курьер",
    "Выбери сумму чаевых (не менее 100 ₽)", "Нажми кнопку «Присоединиться»."];
  return benefitArticle("Чаевые", `
    <h2 class="benefit-tips-heading">Теперь ты можешь получать чаевые!</h2>
    <p>Чтобы начать их получать, зарегистрируйся в приложении <span class="benefit-article-link">«Сберчаевые»</span></p>
    <h3>При регистрации укажи:</h3>
    <ul class="benefit-article-list">${fields.map(field => `<li>${img("benefit-check.svg")}<span>${field}</span></li>`).join("")}</ul>
    <h3 class="benefit-tips-important">ВАЖНО ${img("benefit-important.svg")}</h3>
    <p>При регистрации обязательно должен быть указан тот номер телефона, который у вас привязан к приложению ТопGo</p>
    <p>Если ваш Сбер ID оформлен на другой номер — вы можете создать ещё один ID.</p>
    <div class="benefit-article-links">${["Пятёрочки", "Перекрёстка"].map(store =>
      `<p>${img("benefit-tip-link.svg")}<span class="benefit-article-link">Ссылка на регистрацию чаевых из ${store}</span></p>`).join("")}</div>`);
}

const discountCategories = [
  ["Транспорт", "transport.png"], ["Питание", "food.png"], ["Связь", "connect.svg"],
  ["Развлечения", "fun.png"], ["Образование", "education.png"], ["Красота", "beauty.png"], ["Здоровье", "health.png"]
];

function benefitDiscounts() {
  return `${bar("Скидки и промокоды", "benefits", false)}
    <main class="content benefit-discounts-page">
      <div class="card benefit-discount-search">
        ${action(img("benefit-discount-menu.svg"), "benefits-discount-menu", "icon-button", 'aria-label="Категории скидок"')}
        <label>${img("training-search.svg")}<input id="benefits-discount-query" type="search" placeholder="Найти" aria-label="Найти категорию"></label>
      </div>
      <div class="benefit-discount-grid">
        ${discountCategories.map(([label, file], index) => {
          const content = `${img("benefit-discount-" + file)}<span>${label}</span>`;
          return action(content, "benefits-discount-offer", "card benefit-discount-tile", `data-category="${index}"`);
        }).join("")}
      </div>
      <p id="benefits-discount-empty" class="empty" hidden>Категории не найдены</p>
    </main>${dock("home")}`;
}

function benefitDiscountOffer() {
  return benefitArticle("ТопGo", `
    ${img("benefit-borsch.png", "benefit-offer-art")}
    <p class="benefit-offer-discount">Скидка до 30% в сети столовых «Борщ»</p>
    <h2>Сеть столовых «Борщ» в Тюмени</h2>
    <p>Пройдите по ссылке в ТГ-бот, зарегистрируйтесь и получите 550 бонусных рублей, которыми можно оплатить до 30% суммы заказа.</p>
    <button type="button" class="primary benefit-offer-cta" disabled>Получить 550 бонусных рублей</button>`, "benefits-discounts");
}

function filterDiscountCategories(query) {
  const search = query.trim().toLocaleLowerCase("ru");
  let anyMatch = false;
  for (const tile of view.querySelectorAll(".benefit-discount-tile")) {
    tile.hidden = !discountCategories[Number(tile.dataset.category)][0].toLocaleLowerCase("ru").includes(search);
    anyMatch ||= !tile.hidden;
  }
  view.querySelector("#benefits-discount-empty").hidden = anyMatch;
}

const vacancyPartners = ["ВкусВилл", "Лента", "Магнит"];
const vacancies = [
  ["Сборщик заказов", 2, "09:00–15:00 (6 часов)", "2 000"],
  ["Сборщик заказов", 2, "10:00–14:00 (4 часа)", "7 000"],
  ["Сотрудник зала", 2, "11:00–18:00 (7 часов)", "9 000"],
  ["Курьер", 0, "09:00–15:00 (6 часов)", "4 000"],
  ["Сборщик заказов", 1, "10:00–16:00 (6 часов)", "2 400"],
  ["Курьер", 2, "11:00–18:00 (7 часов)", "4 400"]
];
const mapVacancies = [
  ["Курьер", 0, "09:00–15:00 (6 часов)", "4 000", 134, 25],
  ["Сборщик заказов", 0, "10:00–14:00 (4 часа)", "7 000", 95, 111],
  ["Сборщик заказов", 1, "09:00–15:00 (6 часов)", "2 000", 261, 150],
  ["Курьер", 2, "11:00–18:00 (7 часов)", "4 400", 164, 294],
  ["Курьер", 2, "10:00–16:00 (6 часов)", "5 000", 278, 382],
  ["Сотрудник зала", 2, "11:00–18:00 (7 часов)", "6 000", 0, 390]
];
const vacancyDates = ["13.08", "14.08", "16.08"];
let vacancyDate = vacancyDates[0];
let vacancyPeriod = null;
let selectedVacancyDate = "";
const vacancyPresetKey = date => "2025-" + date.split(".").reverse().join("-");
const vacancyDateHeading = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", timeZone: "UTC" });
let vacancyBack = "jobs-list";
let selectedVacancy = 0;
let vacancyFilters = { partner: [], role: [] };
let scheduleHistory = false;
let schedulePeriod = null;
let scheduleDraft;
let jobsScheduleBack = "jobs";
let bookedShifts = [];
const vacancyAddress = "Пр-кт Луначарского, д. 109, лит. А";

function jobs() {
  return `${bar("Биржа вакансий", "home")}
    <main class="content jobs-page">
      ${action('Что такое БИРЖА ВАКАНСИЙ?' + img("jobs-info.svg"), "jobs-info", "jobs-info")}
      <nav class="card jobs-tabs" aria-label="Просмотр вакансий">
        ${action("Карта вакансий", "jobs-map", "primary")}
        ${action("Список вакансий", "jobs-list", "")}
      </nav>
      ${action(img("jobs-schedule.svg") + "График смен", "jobs-schedule", "secondary jobs-schedule")}
      <section class="jobs-partners"><h2>Наши партнёры:</h2>
        <div>${[0, 1, 2, 1].map(index => action(img("jobs-partner-" + index + ".png"), "jobs-partner", "", `data-index="${index}" aria-label="${vacancyPartners[index]}"`)).join("")}</div>
      </section>
      ${action(img("home-training.png") + '<span><strong>Пройди обучение!</strong><span>Мы расскажем как получать заказы и зарабатывать больше</span></span>' + img("jobs-training-bg.png", "jobs-book jobs-book-left") + img("jobs-training-bg.png", "jobs-book jobs-book-right"), "jobs-training", "jobs-training")}
    </main>${dock()}`;
}

function vacancyBrowse(map) {
  const firstDate = vacancyPeriod?.from || vacancyPresetKey(vacancyDate);
  const lastDate = vacancyPeriod?.to || firstDate;
  const dates = [];
  if (!map) {
    for (const date = new Date(firstDate); periodDateKey(date) <= lastDate; date.setUTCDate(date.getUTCDate() + 1)) {
      dates.push(periodDateKey(date));
    }
  }
  const available = (map ? mapVacancies : vacancies).map(([role, partner, time, pay, x, y], index) => ({role, partner, time, pay, x, y, index}))
    .filter(({role, partner}) => (!vacancyFilters.role.length || vacancyFilters.role.includes(role)) &&
      (!vacancyFilters.partner.length || vacancyFilters.partner.includes(vacancyPartners[partner])));
  const rowsForDate = date => available.map(({role, partner, time, pay, x, y, index}) => {
    const logo = img("jobs-partner-" + partner + ".png");
    const content = map ? logo + `<b>~${pay} ₽</b>` :
      logo + `<span class="vacancy-row-text"><b>${role}</b><small>${vacancyAddress}</small><span>${time} <b class="vacancy-pay">~${pay} ₽</b></span></span>${img("vacancy-chevron.svg", "vacancy-chevron vacancy-chevron-right")}`;
    return action(content, "vacancy-open", map ? "vacancy-pin" : "vacancy-row",
      `data-index="${index}" data-vacancy-date="${date}" aria-label="${role}, ${vacancyPartners[partner]}, около ${pay} рублей" ${map ? `style="--pin-x:${x / 278};--pin-y:${y}px"` : ""}`);
  }).join("");
  const emptyResults = '<p class="empty">Вакансии по этим фильтрам не найдены</p>';
  const filterLabel = (key, label) => {
    const selected = vacancyFilters[key];
    return selected.length === 1 ? selected[0] : selected.length ? label + " · " + selected.length : label;
  };
  const listResults = () => `<div class="vacancy-list-scroll" tabindex="0" role="region" aria-label="Список вакансий">
    ${available.length ? `<h2>Вакансии:</h2>${dates.map(date =>
      `<section class="card vacancy-results"><h3>${vacancyDateHeading.format(new Date(date))}</h3>${rowsForDate(date)}</section>`).join("")}` : emptyResults}
  </div>`;
  return `${bar("Биржа вакансий", "jobs", false)}<main class="content vacancy-browse${map ? "" : " vacancy-browse-list"}">
    <section class="card vacancy-filters">
      <div class="vacancy-filter-row">
        ${action(filterLabel("partner", "Партнёры") + img("vacancy-chevron.svg", "vacancy-chevron"), "vacancy-filter", "", 'data-filter-key="partner"')}
        ${action(filterLabel("role", "Специальности") + img("vacancy-chevron.svg", "vacancy-chevron"), "vacancy-filter", "", 'data-filter-key="role"')}
      </div>
      <p>Чтобы посмотреть доступные вакансии, выбери дату. ${vacancyPeriod ?
        `Выбранный период: <b>${displayPeriodDate(firstDate)} – ${displayPeriodDate(lastDate)}</b>` :
        `Выбранная дата: <b>${vacancyDate}</b>`}</p>
      <div class="vacancy-date-row">${vacancyDates.map(date => action(date, "vacancy-date", "secondary", `data-date="${date}" aria-pressed="${!vacancyPeriod && date === vacancyDate}"`)).join("")}
      ${action(img("jobs-schedule.svg"), "vacancy-calendar", "secondary calendar-button", 'aria-label="Выбрать период"')}</div>
    </section>
    <div class="line-tabs" aria-label="Способ просмотра">
      ${action("Карта", "jobs-map", "", `aria-pressed="${map}"`)}
      ${action("Список", "jobs-list", "", `aria-pressed="${!map}"`)}
    </div>
    ${map ? (available.length ?
      `<section class="vacancy-map" aria-label="Карта вакансий">${img("vacancy-map.png", "vacancy-map-art")}${rowsForDate(firstDate)}</section>` : emptyResults) : listResults()}
  </main>`;
}

const vacancyDescriptions = {
  "Курьер": "Твоя задача — оперативно забирать заказы в магазине и доставлять их клиентам по указанным адресам. Перед выездом проверь комплектность заказа и передай его клиенту в согласованное время.",
  "Сборщик заказов": "Твоя задача — оперативно и без ошибок собирать товары с полок магазина по готовому маршрутному листу. Тебе предстоит сканировать продукты, аккуратно упаковывать их и подготавливать к выдаче. Опыт не требуется: перед началом смены менеджер объяснит, как работать, выдаст сканер и покажет порядок сборки.",
  "Сотрудник зала": "Твоя задача — выкладывать товары, проверять ценники и сроки годности и поддерживать порядок на полках. В начале смены сотрудник магазина расскажет, за какой участок ты отвечаешь."
};

function vacancyDetail() {
  const [role, partner, time, pay] = (vacancyBack === "jobs-map" ? mapVacancies : vacancies)[selectedVacancy];
  const date = new Date(selectedVacancyDate);
  const weekday = new Intl.DateTimeFormat("ru", { weekday: "long", timeZone: "UTC" }).format(date);
  return `${bar("Биржа вакансий", vacancyBack, false)}<main class="content vacancy-detail-page">
    <article class="card vacancy-detail">
      <h2>${img("jobs-partner-" + partner + ".png")}${role}</h2>
      <div class="vacancy-address-map">${img("vacancy-address.jpg")}</div>
      <div class="vacancy-address"><p>Магазин ${vacancyPartners[partner]}. ${vacancyAddress}</p>
        ${action(img("vacancy-copy.svg"), "vacancy-copy-address", "icon-button", 'aria-label="Скопировать адрес"')}</div>
      <dl>
        <div><dt>Дата</dt><dd>${displayPeriodDate(selectedVacancyDate)}, ${weekday}</dd></div>
        <div><dt>Время</dt><dd>${time}</dd></div>
        <div><dt>Оплата</dt><dd>~${pay} ₽</dd></div>
        <div><dt>Описание вакансии</dt><dd>${vacancyDescriptions[role]}</dd></div>
      </dl>
    </article>
    <footer class="vacancy-detail-actions">
      ${action("Запросить смену", "vacancy-request")}
      ${action("Отмена", vacancyBack, "secondary red")}
    </footer>
  </main>`;
}

function jobsSchedule() {
  const shifts = (scheduleHistory ? [1, 0, 2, 1, 0, 2].map((partner, index) =>
    [partner, "23.07.2025", "10:44–14:44", index % 3 === 0 ? "✓" : "×"]) : bookedShifts).filter(([, date]) => !schedulePeriod || date.startsWith(schedulePeriod));
  return `${bar("График смен", jobsScheduleBack)}<main class="content">
    <div class="card jobs-tabs" aria-label="Раздел графика">
      ${action("Будущие смены", "schedule-upcoming", scheduleHistory ? "" : "primary")}
      ${action("История смен", "schedule-history", scheduleHistory ? "primary" : "")}
    </div>
    ${action(img("jobs-schedule.svg") + (schedulePeriod || "Выбрать период"), "schedule-period", "secondary jobs-schedule")}
    ${shifts.length ? `<section class="card vacancy-results">${shifts.map(([partner, date, time, status]) =>
      `<div class="vacancy-row">${img("jobs-partner-" + partner + ".png")}<span>${date}<small>${time}</small></span><b>${status}</b></div>`).join("")}</section>` :
      '<p class="empty">Будущих смен пока нет</p>'}
  </main>`;
}

const displayPeriodDate = date => date ? date.split("-").reverse().join(".") : "";
const periodDateKey = date => date.toISOString().slice(0, 10);

function renderSchedulePeriod() {
  const { from, to, target, year, month } = scheduleDraft;
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const caption = new Intl.DateTimeFormat("ru", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(first).replace(/\s*г\.$/, "");
  const fields = [["from", "Дата с", from], ["to", "Дата до", to]].map(([key, label, date]) =>
    action(`<span><small>${label}</small>${displayPeriodDate(date)}</span>${img("jobs-schedule.svg")}`,
      "schedule-calendar-open", "schedule-period-field", `data-target="${key}" aria-label="${label}: ${displayPeriodDate(date)}, открыть календарь" aria-expanded="${target === key}"`)).join("");
  const calendar = target ? `<div class="schedule-calendar">
    <div class="schedule-month">${action("‹", "schedule-month", "", 'data-step="-1" aria-label="Предыдущий месяц"')}
      <strong>${caption}</strong>
      ${action("›", "schedule-month", "", 'data-step="1" aria-label="Следующий месяц"')}</div>
    <div class="schedule-days">
      ${["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map(day => `<span>${day}</span>`).join("")}
      ${Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, index) => {
        const date = new Date(Date.UTC(year, month, index - offset + 1));
        const key = periodDateKey(date);
        const selected = key === from || key === to;
        const inRange = from && to && key >= from && key <= to;
        const classes = ["schedule-day", date.getUTCMonth() === month ? "" : "outside",
          inRange ? "in-range" : "", selected ? "endpoint" : "",
          key === from ? "range-start" : "", key === to ? "range-end" : ""].join(" ");
        return action(date.getUTCDate(), "schedule-pick-day", classes,
          `data-date="${key}" aria-label="${displayPeriodDate(key)}" aria-pressed="${selected}"`);
      }).join("")}
    </div>
  </div>` : "";
  const content = `<div class="schedule-period${(Object.hasOwn(profileHistoryPages, route) || route === "profile-finance-ledger" || route === "profile-rating-history") ? " profile-history-period" : ""}"><div class="schedule-period-fields">${fields}</div>${calendar}
    <div class="schedule-period-actions">${action("Отмена", "close", "secondary red")}${action("Выбрать", "schedule-period-apply", "primary", from && to ? "" : "disabled")}</div>
  </div>`;
  if (sheet.open) sheetBody.innerHTML = content;
  else showSheet("Выбрать период", content);
}

const learningScrollSelector = ".orders-feed, .order-detail-scroll";
let learningReturn = { route: "home", windowTop: 0, scrollTop: 0, trigger: "" };
let learningQuery = "";
let selectedLearningArticle = [0, 0];
let onboardingStep = 0;
let onboardingBack = "learning-exit";

function rememberLearningEntry(button) {
  learningReturn = {
    route, trigger: button.id ? `#${button.id}` : `[data-action="${button.dataset.action}"]`, windowTop: window.scrollY,
    scrollTop: view.querySelector(learningScrollSelector)?.scrollTop || 0
  };
  learningQuery = "";
}

function returnFromLearning() {
  const { route: origin, windowTop, scrollTop, trigger } = learningReturn;
  navigate(origin);
  window.scrollTo(0, windowTop);
  const scroller = view.querySelector(learningScrollSelector);
  if (scroller) scroller.scrollTop = scrollTop;
  if (trigger) view.querySelector(trigger)?.focus({ preventScroll: true });
}

function learningTiles() {
  const tokens = learningQuery.trim().toLocaleLowerCase("ru").split(/\s+/).filter(Boolean);
  return courierLearningGroups.map(([group, entries], groupIndex) => {
    const tiles = entries.map(([title, image, body], index) => {
      if (!tokens.every(token => `${group} ${title} ${body}`.toLocaleLowerCase("ru").includes(token))) return "";
      const art = image ? img(image, "learning-tile-art") :
        `<span class="learning-tile-symbol">${img("network-book.svg")}</span>`;
      return action(art + `<span>${title}</span>`, "learning-read", "card learning-tile", `data-group="${groupIndex}" data-index="${index}"`);
    }).join("");
    return tiles ? `<section class="learning-group" id="learning-group-${groupIndex}"><h2>${group}</h2><div class="learning-grid">${tiles}</div></section>` : "";
  }).join("") || '<p class="empty">Ничего не найдено</p>';
}

function learningSearch(menu) {
  return `<div class="card learning-search">
    ${action(img("training-menu.svg"), menu ? "learning-catalog" : "learning-menu-open", "icon-button", `aria-label="${menu ? "Каталог обучения" : "Меню обучения"}"`)}
    <label>${img("training-search.svg")}<input type="search" id="learning-query" placeholder="Найти" aria-label="Найти в обучении"></label>
  </div>`;
}

function learningMenuRows() {
  const query = learningQuery.trim().toLocaleLowerCase("ru");
  const rows = [["Онбординг", -1], ...courierLearningGroups.map(([name], index) => [name, index])];
  return rows.filter(([name]) => name.toLocaleLowerCase("ru").includes(query)).map(([name, index]) =>
    action(`<span>${name}</span>${img("vacancy-chevron.svg", "vacancy-chevron vacancy-chevron-right")}`,
      index === -1 ? "onboarding-from-menu" : "learning-group-open", "learning-menu-row", `data-group="${index}"`)).join("") ||
    '<p class="empty">Ничего не найдено</p>';
}

function learningCatalog() {
  return `${bar("Обучение", "learning-exit", false)}<main class="content learning-page">
    ${learningSearch(false)}<div class="learning-groups" id="learning-results">${learningTiles()}</div>
  </main>`;
}

function learningMenu() {
  return `${bar("Обучение", "learning-catalog", false)}<main class="content learning-page">
    ${learningSearch(true)}<div class="card learning-menu" id="learning-results">${learningMenuRows()}</div>
  </main>`;
}

function learningArticle() {
  const [group, index] = selectedLearningArticle;
  const [title, , body] = courierLearningGroups[group][1][index];
  return `${bar("Обучение", "learning-catalog", false)}<main class="content">
    <article class="card network-article learning-article">
      <h2>${title}</h2><p>${body}</p>
      ${img("training-article.png")}
    </article>
  </main>`;
}

function onboarding() {
  const { title, body, image } = courierOnboarding[onboardingStep];
  const illustrations = {
    2: '<div class="onboarding-demo onboarding-demo-online"><span>Не на линии</span><strong>На линии</strong></div>',
    3: '<div class="onboarding-demo onboarding-demo-arrival">Прибыл в магазин</div>',
    4: '<div class="onboarding-demo onboarding-demo-balance">На твой баланс зачислено 17 400 ₽</div>'
  };
  return `<main class="onboarding-page">
    <header class="onboarding-header">
      ${action(img("back.svg"), "onboarding-prev", "icon-button back", 'aria-label="Назад"')}
      ${action("Пропустить", "onboarding-skip", "onboarding-skip")}
    </header>
    <div class="onboarding-scroll">
      <div class="onboarding-dots" role="img" aria-label="Шаг ${onboardingStep + 1} из ${courierOnboarding.length}">
        ${courierOnboarding.map((_, index) => `<i${index === onboardingStep ? ' class="current"' : ""}></i>`).join("")}
      </div>
      <h1 tabindex="-1">${title}</h1>
      <div class="onboarding-copy">${body.map(text => `<p>${text}</p>`).join("")}</div>
      <div class="onboarding-art onboarding-art-${onboardingStep}">${img(image)}${illustrations[onboardingStep] || ""}</div>
    </div>
    <footer class="onboarding-footer">${action("Далее", "onboarding-next")}</footer>
  </main>`;
}

const referralCode = "H9FK6IUVDJ";
const referralCouriers = [
  ["Баймуратов Тургунбек", "2025-08-13"], ["Саттарова Айдана", "2025-08-14"],
  ["Баймуратов Тургунбек", "2025-08-15"], ["Саттарова Айдана", "2025-08-16"]
];
let referralPeriod = null;

const referralSteps = ["Регистрируешься в приложении, доставляешь заказы", "Приглашаешь друзей, они доставляют заказы", "Получаешь реальные деньги за заказы друзей"];

function network() {
  const couriers = referralCouriers.filter(([, date]) => !referralPeriod || (date >= referralPeriod.from && date <= referralPeriod.to));
  return `${bar("Реферальная программа", "home", false)}<main class="network-page">
    <div class="network-fixed content">
    <section class="card network-intro">
      <h2>Как работает реферальная программа?</h2>
      ${action(img("network-book.svg") + "Пройти обучение", "network-training", "primary network-training")}
      <ol>${referralSteps.map(step => `<li>${step}</li>`).join("")}</ol>
      ${img("network-hero.png", "network-hero")}
    </section>
    ${action(`<b>${referralCode}</b>${img("network-copy.svg")}`, "network-copy", "card network-code", 'aria-label="Скопировать реферальный код"')}
    <div class="network-share">
      ${action("Отправить ссылку", "network-share")}
      ${action(img("network-qr.svg"), "network-qr", "card network-qr", 'aria-label="QR-код приглашения"')}
    </div>
    </div>
    <div class="network-scroll content">
    <section class="card network-total">
      <div><h2>Всего<br>накоплено</h2><strong>3 973</strong></div>
      <dl><div><dt>Уже получено</dt><dd>35</dd></div><div><dt>Неактивные бонусы</dt><dd>175</dd></div></dl>
    </section>
    <section class="card network-stats" aria-label="Статистика приглашений">
      <div><small>Курьеры</small><b>${referralPeriod ? new Set(couriers.map(([name]) => name)).size : 35}</b></div><div><small>Заказы</small><b>${referralPeriod ? couriers.length * 123 : 63}</b></div>
      <div><small>Бонусы</small><b class="network-red">${referralPeriod ? couriers.length * 63 : "3 973"}</b></div>
      ${action(img("jobs-schedule.svg"), "network-period", "secondary", 'aria-label="Выбрать период"')}
    </section>
    ${referralPeriod ? `<div class="network-period-label"><span>${referralPeriod.from.split("-").reverse().join(".")} – ${referralPeriod.to.split("-").reverse().join(".")}</span>${action("Сбросить", "network-period-reset", "link")}</div>` : ""}
    <section class="card network-couriers" aria-label="Приглашённые курьеры">
      ${couriers.length ? couriers.map(([name]) =>
        `<div>${img("network-avatar.png")}<span>${name}</span><small>Заказы: <b>123</b><br>Ты заработал: <b class="network-red">63</b></small></div>`).join("") : '<p class="empty">За этот период данных нет</p>'}
    </section>
    </div>
  </main>${dock()}`;
}

function networkTraining() {
  return `${bar("Обучение", "network", false)}<main class="content network-lesson">
    <article class="card network-article">
      <h2>Курьерская сеть</h2>
      <p>Курьерская сеть позволяет приглашать друзей и знакомых по реферальной ссылке, формируя свою сеть курьеров.</p>
      <p>Так курьеры ТопGo могут развивать свою сеть и получать дополнительный заработок.</p>
      <p>За каждый заказ, доставленный приглашённым курьером, ты получаешь 5 бонусов. Они автоматически зачисляются на счёт первого числа каждого месяца. Один бонус равен одному рублю.</p>
      <div class="network-lesson-video" aria-hidden="true"></div>
      <h3>Простые цифры</h3>
      <p>10 курьеров, доставляющих по 10 заказов в течение 22 дней, принесут 11 000 рублей дополнительного заработка.</p>
      <p>В приложении можно посмотреть, сколько курьеров присоединились, сколько заказов они доставили и сколько бонусов начислено.</p>
    </article>
    <footer class="network-lesson-footer"><button type="button" class="primary" disabled>Подключить курьерскую сеть</button></footer>
  </main>`;
}

const referralStores = [
  ["google-play", "Google Play"], ["app-store", "App Store"], ["rustore", "RuStore"]
];

function networkQr() {
  return `${bar("Мой QR-код", "network", false)}
    <main class="content">
      <section class="card invite-qr-page">
        <div class="invite-logo" role="img" aria-label="ТопGo">${img("invite-logo.png")}</div>
        <h2>Константинопольский Константин</h2>
        ${img("invite-qr-preview.svg", "invite-qr-art")}
        <p>Покажи этот QR-код другу — он отсканирует его при регистрации, и вы оба получите бонусы</p>
        ${action("Поделиться", "network-native-share")}
        ${action(img("network-qr.svg") + "Отсканировать QR-код", "network-scan", "secondary red invite-scan")}
        <input id="invite-scan-photo" type="file" accept="image/*" capture="environment" hidden>
      </section>
    </main>`;
}

function referralLink(store) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("ref", referralCode);
  url.searchParams.set("store", store);
  return url.href;
}

function completeReferral(message) {
  if (sheet.open) sheet.close();
  if (route !== "network") navigate("network");
  showNotice(message);
}

async function copyText(value, message, onSuccess = completeReferral) {
  const source = route;
  try {
    await navigator.clipboard.writeText(value);
    if (route === source) onSuccess(message);
  } catch {
    if (route !== source) return;
    if (sheet.open) sheet.close();
    showSheet("Копирование", '<label class="field"><span>Нажми и удерживай, чтобы скопировать</span><input id="network-copy-text" readonly></label>');
    const field = document.querySelector("#network-copy-text");
    field.value = value;
    field.select();
    field.addEventListener("copy", () => setTimeout(() => {
      if (route === source && field.isConnected) onSuccess(message);
    }, 0), { once: true });
  }
}

async function shareReferralCode() {
  if (typeof navigator.share !== "function") {
    await copyText(referralCode, "Код скопирован");
    return;
  }
  try {
    await navigator.share({ title: "ТопGo", text: referralCode });
    if (route === "network-qr") completeReferral("Код отправлен");
  } catch (error) {
    if (error.name !== "AbortError" && route === "network-qr") {
      await copyText(referralCode, "Код скопирован");
    }
  }
}

async function scanReferralPhoto(file) {
  if (!file) return;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    const detector = new globalThis.BarcodeDetector({ formats: ["qr_code"] });
    const [code] = await detector.detect(bitmap);
    if (route !== "network-qr") return;
    if (code) completeReferral("QR-код отсканирован");
    else showSheet("QR-код не найден", "<p>Попробуй сделать фото ещё раз.</p>");
  } catch {
    if (route === "network-qr") showSheet("Не удалось прочитать QR-код", "<p>Попробуй выбрать другое фото.</p>");
  } finally {
    bitmap?.close();
  }
}

function supportPage() {
  const links = [
    ["Позвонить в поддержку", "support-0.svg", "support-info"],
    ["Написать в поддержку", "support-1.png", "support-info"],
    ["Связаться с парком", "support-2.png", "support-park"]
  ];
  return `<main class="content tab-page support-page">
    <h1 tabindex="-1">Поддержка</h1>
    ${links.map(([label, illustration, task]) => action(`<span>${label}</span>${img(illustration)}`, task, "support-card card", `data-label="${label}"`)).join("")}
  </main>${dock()}`;
}

function showParkContacts() {
  const channels = [["MAX", "max"], ["Telegram", "telegram"], ["Телефон парка", "handset"]];
  showSheet("ООО «Меркурий»", `<div class="support-park">
    <p>Связаться с нами</p>
    <div class="support-park-channels">
      ${channels.map(([label, file]) => action(img("support-" + file + ".png"), "support-park-channel", `support-park-channel support-park-${file}`,
        `aria-label="${label}" data-label="${label}"`)).join("")}
    </div>
    ${action("Информационная группа", "support-park-channel", "secondary red", 'data-label="Информационная группа"')}
    <div class="support-park-feedback" role="status"></div>
  </div>`);
}

const deliveryMapZones = [
  { id: "chaykovskogo", address: "Санкт-Петербург, ул. Чайковского, 81 лит. А", orders: 7, delivered: 0, x: 31, y: 62 },
  { id: "rabfakovskiy", address: "Санкт-Петербург, 3-й Рабфаковский переулок, 12к3", orders: 4, delivered: 1, x: 11, y: 77 },
  { id: "zaporozhskaya", address: "Санкт-Петербург, Запорожская, 23к2А", orders: 5, delivered: 2, x: 35, y: 84 }
];
const deliveryZoneNames = ["Качалово", "Центральный", "Центральный район"];
let selectedDeliveryZone = "";
let favoriteZones = [];
let favoriteDraft = [];

function orderMap() {
  const selected = deliveryMapZones.find(zone => zone.id === selectedDeliveryZone);
  return `${bar("Карта заказов", "line", false)}
    <main class="order-map order-map-nearby">
      ${img("vacancy-map.png", "delivery-map-image")}
      <div class="map-legend card order-map-nearby-legend">
        <p>На карте отмечены ближайшие к вам магазины и рестораны с заказами. Чем больше точка, тем больше заказов по адресу. Нажми на точку, чтобы увидеть данные.</p>
        <ul><li>ПЛОХОЙ вывоз</li><li>СРЕДНИЙ вывоз</li><li>ХОРОШИЙ вывоз</li></ul>
        <p>Чтобы больше заработать, направляйся в <span class="delivery-map-red-dot"></span> точки.</p>
      </div>
      ${deliveryMapZones.map(zone => action("", "delivery-map-store", "delivery-zone-hit",
        `data-zone="${zone.id}" style="--zone-x:${zone.x}%;--zone-y:${zone.y}%" aria-label="${zone.address}" aria-pressed="${selected === zone}"`)).join("")}
      ${selected ? `<div class="card order-map-store" role="status"><i aria-hidden="true"></i><span>Адрес: ${selected.address}<br>Количество заказов: ${selected.orders}<br>Доставлено заказов: ${selected.delivered}</span></div>` : ""}
    </main>`;
}

function deliveryZoneChips(chosen, task, options = deliveryZoneNames) {
  return `<div class="delivery-zone-chips">${options.map(zone =>
    action(`<span>${zone}</span>${chosen.includes(zone) ? img("close.svg") : ""}`, task, "delivery-zone-chip",
      `data-zone="${zone}" aria-pressed="${chosen.includes(zone)}"`)).join("")}</div>`;
}

function deliverySlotArtwork() {
  return `<div class="delivery-zone-art delivery-zone-art-slot">
    ${img("delivery-slot-map.png", "delivery-zone-bg")}
    ${img("delivery-slot-zone-a.svg", "delivery-zone-shape-a")}
    ${img("delivery-slot-zone-b.svg", "delivery-zone-shape-b")}
    ${deliveryZoneNames.map((zone, index) =>
      action(img("coin.svg"), "delivery-zone-select", `delivery-slot-marker delivery-slot-marker-${index}`,
        `data-zone="${zone}" aria-label="${zone}" aria-pressed="${slotDraft.zones.includes(zone)}"`)).join("")}
  </div>`;
}

function favoriteZonePage() {
  return `${bar("Любимые зоны", "favorite-zones-cancel", false)}
    <main class="delivery-zone-page delivery-favorite-page">
      <div class="delivery-zone-art delivery-zone-art-favorite" role="group" aria-label="Зоны на карте">
        <div class="favorite-map-scene">
          ${img("delivery-slot-map.png", "delivery-zone-bg")}
          ${deliveryZoneNames.map((zone, index) =>
            action("", "favorite-zone-toggle", `favorite-map-zone favorite-map-zone-${index}`,
              `data-zone="${zone}" aria-label="${zone}" aria-pressed="${favoriteDraft.includes(zone)}"`)).join("")}
        </div>
      </div>
      <section class="content delivery-zone-panel">
        <p>Выбери одну или несколько любимых зон, чтобы получать больше заказов из них</p>
        ${favoriteDraft.length ? deliveryZoneChips(favoriteDraft, "favorite-zone-toggle", favoriteDraft) : ""}
        ${action("Подтвердить", "line-rules", "primary", favoriteDraft.length ? "" : "disabled")}
        ${action("Отмена", "favorite-zones-cancel", "secondary red")}
      </section>
    </main>`;
}

function lineRulesPage() {
  return `${bar("Правила поведения<br>на линии", "favorite-zones", false)}
    <main class="line-rules-page">
      <section class="card line-rules-copy" tabindex="0" aria-label="Правила поведения">
        <ol>
          <li>Доставляй заказы без опозданий, полностью и без повреждений.</li>
          <li>Не отменяй заказ без веской причины.
            <p class="line-rules-note">Отмена заказа без веской причины приведёт к блокировке приложения.</p>
          </li>
          <li>Не пропускай доступные заказы.
            <p class="line-rules-note">Систематические пропуски заказов приведут к снижению рейтинга и дальнейшей блокировке аккаунта.</p>
          </li>
          <li>Подъезжай за экспресс-заказами не позднее 15 минут с момента его взятия.
            <p class="line-rules-note">При 2 отменённых заказах из-за долгого подлёта твоё приложение заблокируется.</p>
          </li>
          <li>Будь вежлив с сотрудниками и покупателями.</li>
        </ol>
        <p>В случае нарушений правил работы сервиса, курьеру может быть выставлена корректировка. Сумма корректировки зависит от типа нарушения.</p>
        <details class="line-rules-corrections">
          <summary>Список основных корректировок</summary>
          <ul>
            <li>Опоздание, неполная доставка или повреждение заказа.</li>
            <li>Отмена заказа без веской причины.</li>
            <li>Систематические пропуски доступных заказов.</li>
            <li>Опоздание за экспресс-заказом.</li>
          </ul>
        </details>
      </section>
      <footer class="line-rules-footer">${action("Подтверждаю", "line-rules-accept")}</footer>
    </main>`;
}

function deliverySlotZone() {
  return `${bar("Запрос смены", "line", false)}
    <main class="delivery-zone-page delivery-slot-zone">
      ${deliverySlotArtwork()}
      <section class="content delivery-zone-panel delivery-slot-guide">
        ${img("coin.svg", "delivery-slot-guide-coin")}
        <ol><li>Зоны, доступные для слотов, отмечены</li><li>Подтверди выбранные зоны</li><li>Выбери дату слота*</li><li>Выбери время начала и конца слота**</li><li>Отправь заявку</li><li>Дождись подтверждения слота</li><li>Выходи на заявленный слот и зарабатывай!</li></ol>
        <p>*за один раз можно выбрать только один слот</p>
        <p>** время слотов — московское, выход на слот осуществляется также по московскому времени</p>
        ${slotDraft.zones.length ? deliveryZoneChips(slotDraft.zones, "delivery-zone-select", slotDraft.zones) : ""}
        ${action("Подтвердить", "delivery-slot-open", "primary", slotDraft.zones.length ? "" : "disabled")}
      </section>
    </main>`;
}

function priorityZones() {
  const bonusRows = [["Мурино", 20], ["Парголово", 3], ["Левокировский центральный район", 2], ["Парголово", 10], ["Парголово", 4], ...Array.from({ length: 5 }, () => ["Парголово", 6])];
  return `${bar("Приоритетные зоны", "line", false)}
    <main class="content priority-page">
      <section class="card priority-summary">
        <h2>Заказы из зон повышенного дохода</h2>
        <div class="priority-rail"><i></i><b>12</b></div>
        <p>Ты заработал дополнительно: <strong>100</strong>${img("coin.svg")}</p>
      </section>
      <section class="card priority-bonuses">
        <h2>Бонусы по зонам</h2>
        <p>Приоритетные зоны — это районы города, где заказы оцениваются дороже. Выполняй заказы в этих зонах, чтобы получить повышенные коэффициенты.</p>
        <ul>${bonusRows.map(([name, bonus]) => `<li><span>${name}</span><b>${bonus}%</b>${img("delivery-priority-bolt.svg")}</li>`).join("")}</ul>
      </section>
      <footer class="priority-footer">${action("Посмотреть на карте", "delivery-priority-map")}</footer>
    </main>`;
}

function priorityMap() {
  const zoom = route === "delivery-map-zoom";
  return `${bar("Карта заказов", zoom ? "delivery-priority-map" : "delivery-priority", false)}
    <main class="order-map ${zoom ? "order-map-zoom" : "order-map-priority"}">
      ${zoom ? img("vacancy-map.png", "delivery-map-image") + img("delivery-priority-zone.svg", "delivery-priority-shape") : ""}
      <div class="map-legend card"><p>Синий цвет — зоны повышенного КЭФа</p><p><i></i> — зоны повышенного КЭФа</p></div>
      ${zoom ? '<span class="priority-map-percent">44%</span>' :
        `<div class="priority-map-targets">${[[24, 73], [46, 47], [63, 83]].map(([x,y]) =>
          action("", "delivery-map-zoom", "delivery-zone-hit priority-zone-hit", `style="--zone-x:${x}%;--zone-y:${y}%" aria-label="Увеличить зону повышенного КЭФа"`)).join("")}</div>`}
    </main>`;
}

function deliveryBreakBanner() {
  return onBreak ? action('<strong>Ты на перерыве</strong><span class="delivery-break-time">44:44</span>',
    "delivery-break-status", "card delivery-break-status", 'aria-label="Ты на перерыве. Управление перерывом"') : "";
}

function line() {
  const slots = lineMode === "slots";
  const pauseIcon = `<svg class="delivery-tool-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M14 19H18V5H14
      M6 19H10V5H6
      V19Z"/>
  </svg>`;
  const mapIcon = `<svg class="delivery-tool-icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 11.5C11.337 11.5 10.7011 11.2366 10.2322 10.7678C9.76339 10.2989 9.5 9.66304 9.5 9C9.5 8.33696 9.76339 7.70107 10.2322 7.23223
      C10.7011 6.76339 11.337 6.5 12 6.5C12.663 6.5 13.2989 6.76339 13.7678 7.23223C14.2366 7.70107 14.5 8.33696 14.5 9C14.5 9.3283 14.4353 9.65339 14.3097 9.95671
      C14.1841 10.26 13.9999 10.5356 13.7678 10.7678C13.5356 10.9999 13.26 11.1841 12.9567 11.3097C12.6534 11.4353 12.3283 11.5 12 11.5Z
      M12 2C10.1435 2 8.36301 2.7375 7.05025 4.05025C5.7375 5.36301 5 7.14348 5 9C5 14.25 12 22 12 22
      C12 22 19 14.25 19 9C19 7.14348 18.2625 5.36301 16.9497 4.05025C15.637 2.7375 13.8565 2 12 2Z"/>
  </svg>`;
  return `${bar("Доставка Топ Go", "home")}
    <main class="content delivery-page">
      ${deliveryBreakBanner()}
      <div class="line-tabs" aria-label="Режим доставки">
        ${action("Свободный", "line-mode", "", `data-mode="free" aria-pressed="${!slots}"`)}
        ${action("Слоты", "line-mode", "", `data-mode="slots" aria-pressed="${slots}"`)}
      </div>
      ${action(`Что такое ${slots ? "СЛОТЫ" : "СВОБОДНЫЙ"}?` + img("info.svg"), "delivery-mode-info", "line-help")}
      <div class="segmented card">
        ${action("Не на линии", "offline", "", 'aria-pressed="' + (!online || onBreak) + '"')}
        ${action("На линии", "online", "", 'aria-pressed="' + (online && !onBreak) + '"')}
      </div>
      ${slots ? action("Запросить смену", "slot-request", "secondary slot-request") :
        `<div class="delivery-auto"><label class="setting-toggle"><input id="auto-assign" type="checkbox" ${autoAssign ? "checked" : ""}><span>Автоназначение заказов</span></label>${action(img("info.svg"), "delivery-auto-info", "icon-button", 'aria-label="Об автоназначении"')}</div>`}
      <div class="toolbar">
        ${action(pauseIcon, "delivery-break", "secondary delivery-tool", `aria-label="Перерыв" ${online && !onBreak ? "" : "disabled"}`)}
        ${action(mapIcon + "Карта", "map", "secondary delivery-tool")}
        ${action(img("car.svg") + "Заказы", "orders", "primary")}
      </div>
      ${slots ? "" : `${action(img("coin.svg") + "Зоны повышенного КЭФа" + img("vacancy-chevron.svg", "vacancy-chevron-right"), "delivery-zones", "zone")}`}
      <div class="delivery-banners">
        <section class="delivery-lottery" aria-labelledby="delivery-lottery-title">
          ${img("delivery-new-year-express.png", "delivery-lottery-background")}
          <h2 id="delivery-lottery-title">НОВОГОДНИЙ<br>Экспресс</h2>
          <p><span>Количество ${img("lottery2.png")}</span><strong>4444</strong></p>
          ${action("<span>Посмотреть условия</span>", "raffle-open", "delivery-lottery-terms")}
        </section>
        ${action(img("jobs-banner.png", "line-banner"), "jobs", "delivery-jobs-banner", 'aria-label="Биржа вакансий ТопGo"')}
      </div>
    </main>${dock()}`;
}

const deliveryHelp = {
  free: {
    title: "Что такое СВОБОДНЫЙ?",
    body: `<p>Тариф для тех, кто привык к свободному графику и хочет совмещать доставку с другими делами.</p>
      <h3>Преимущества работы на СВОБОДНОМ</h3>
      <ul>
        <li>Работай в любой точке города и области, в удобное для тебя время.</li>
        <li>Смотри на карте, где больше заказов в реальном времени.</li>
        <li>Получай максимальную фиксированную ставку за заказ на свободном тарифе.</li>
        <li>Получай доплату за дальность от магазина до клиента.</li>
        <li>Получай выплаты ежедневно за доставки прошлого дня.</li>
      </ul>
      <p>Если ты готов спланировать график на несколько дней вперёд, подай запрос на смену. Так ты сможешь получать минимальную почасовую гарантию и участвовать в акциях и мотивационных программах.</p>`
  },
  slots: {
    title: "Что такое СЛОТЫ?",
    body: `<p>Тариф для тех, кто хочет закрепиться за определённой территорией, работать по графику и получать дополнительную премию за выполнение показателей.</p>
      <h3>Преимущества работы на СЛОТЕ</h3>
      <ul>
        <li>Выбирай зоны старта, дни и часы работы.</li>
        <li>Получай фиксированную ставку за заказ и минимальную почасовую гарантию при отсутствии заказов на слоте.</li>
        <li>Получай доплату за дальность от магазина до клиента.</li>
        <li>Получай ежедневную оплату за слоты вчерашнего дня.</li>
        <li>Участвуй в акциях и мотивационных программах.</li>
      </ul>
      <p>Слоты подтверждаются для постоянной работы. Заявки могут отклонить, если курьер нарушает сроки доставки, опаздывает на смены или нарушает правила сервиса.</p>
      <p><strong>Курьеры на тарифе СЛОТЫ имеют приоритет по заказам.</strong></p>`
  },
  auto: {
    title: "Автоназначение заказов",
    body: `<h3>Что это даёт?</h3>
      <p>Доступные заказы будут автоматически назначаться и попадать во вкладку «В работе».</p>
      <p>Тебе больше не нужно принимать их самостоятельно.</p>
      <p>Любой автоматически назначенный заказ <strong class="delivery-help-important">обязательно</strong> должен быть доставлен.</p>`
  },
  progress: {
    title: "Шкала достижений",
    body: `<p>Шкала достижений показывает твои дневные цели и прогресс по выполнению заказов.</p>
      <h3>Как это работает?</h3>
      <ol>
        <li><strong>Цели.</strong> На шкале указано, сколько заказов нужно выполнить за день.</li>
        <li><strong>Увеличение заработка.</strong> Достигнув цели, ты получаешь повышенную стоимость заказов за этот день. При 15 заказах — +20%, при 25 — +25%.</li>
        <li><strong>Прогресс.</strong> Шкала показывает, сколько заказов ты уже выполнил и сколько осталось до следующей цели.</li>
      </ol>
      <p>Следи за прогрессом, чтобы видеть, сколько осталось до следующего бонуса.</p>`
  }
};

function orderFooter(order) {
  const attrs = `data-order="${order.id}"`;
  if (order.state === "new") return `<div class="order-controls order-offer">
    ${action(img("order-dismiss.svg"), "order-dismiss", "primary order-dismiss", attrs + ' aria-label="Пропустить заказ"')}
    ${action(img("order-accept.svg") + '<span>Принять заказ</span><span class="timer">44:44</span>', "advance", "order-offer-accept", attrs)}
  </div>`;
  const step = stages[order.state];
  const variant = order.state === "at-store" ? " order-pickup" : ["available", "arrived"].includes(order.state) ? " deliver" : "";
  return `<div class="order-controls">${action(step?.label || "Доставить заказ", "advance", "primary order-button" + variant, attrs)}
    ${order.state === "accepted" ? '<span class="timer order-arrival-timer">44:44</span>' : ""}
  </div>`;
}

function orderHead(order, full = false) {
  const attrs = `data-order="${order.id}"`;
  return `<div class="order-head">
        ${img(order.brand + ".png", "store " + order.brand)}
        <div class="order-data"><div class="order-title">
          <span>${order.id}</span>${action(img("vacancy-copy.svg"), "order-copy", "order-copy", attrs + ' aria-label="Скопировать номер заказа"')}
          <span class="price">${order.price} ₽</span></div>
          <div class="badges"><span class="badge">${img("weight.svg")}6 кг</span>
            ${["age", "door", "snow"].map(type => action(img("order-" + type + ".svg"), "order-note", "badge badge-" + type, `data-note="${type}" aria-label="${orderNotes[type][0]}"`)).join("")}
            ${full ? "" : '<span class="timer">44:44</span>'}</div>
        </div>
      </div>`;
}

function card(order) {
  const attrs = `data-order="${order.id}"`;
  return `<article class="order card" aria-label="Заказ ${order.id}">
    ${action("", "order-detail", "order-card-open", attrs + ` aria-label="Открыть заказ ${order.id}"`)}
    ${order.brand === "ozon" ? img("ozon-stripe.png", "stripe") : '<div class="stripe stripe-green"></div>'}
    ${order.bonus ? '<span class="order-bonus">' + img("coin.svg") + '+44</span>' : ""}
    <div class="order-content">
      ${orderHead(order)}
      <dl class="addresses">
        <div class="address address-pickup"><dt>Получить:</dt><dd>${order.pickup}</dd>
          ${action(img("order-nav.svg"), "order-address", "order-navigation", attrs + ' aria-label="Показать адрес получения"')}</div>
        <div class="address"><dt>Доставить:</dt><dd>${order.drop}</dd></div>
        ${order.brand === "ozon" ? `<div class="address order-comment"><dt>Комментарий клиента:</dt><dd>${action("Комментарий к адресу", "order-note", "link", 'data-note="comment"')}</dd></div>` : ""}
      </dl>
      ${order.preparation && order.state === "new" ?
        `<div class="order-preparation"><span>Заказ будет готовиться: <b>10 мин</b></span>${action(order.preparing ? "Готовится" : "Начать готовить", "order-prepare", "primary button-solid-red", attrs + (order.preparing ? " disabled" : ""))}</div>` :
        `<div class="note">${img("order-clock.svg")}Доставить с 18:10 до 20:00</div>`}
      ${orderFooter(order)}
    </div>
  </article>`;
}

function orderDetailAddress(order, delivery) {
  const target = delivery ? "drop" : "pickup";
  const attrs = `data-order="${order.id}" data-address="${target}"`;
  const name = "Иванов Иван Иванович";
  return `<section class="card order-detail-address">
    <div class="order-detail-address-top">
      <p><strong>${delivery ? "Доставить:" : "Получить:"}</strong> ${order[target]}</p>
      ${action(img("order-nav.svg"), "order-address", "order-navigation", attrs + ' aria-label="Показать адрес"')}
    </div>
    <dl class="order-detail-fields">
      ${[["Подъезд", delivery ? "4" : "14"], ["Квартира", "14"], ["Код домофона", delivery ? "82" : "92384"], ["Этаж", delivery ? "5" : "12"]]
        .map(([label, value]) => `<div><dt>${label}:</dt><dd>${value}</dd></div>`).join("")}
    </dl>
    <div class="order-detail-contact">
      <p><span>${delivery ? "Клиент:" : "Контактное лицо:"}</span> ${name}</p>
      ${delivery ? action(img("order-phone.svg"), "order-contact", "primary order-phone", 'aria-label="Позвонить клиенту"') :
        `<p><span>Телефон:</span> ${action("+7 999 999-99-99", "order-contact", "link")}</p>`}
    </div>
    <div class="order-detail-comment">
      <span>Комментарий клиента:</span>
      <p>${delivery ? "Подъезд 4, домофон 82, этаж 5. Вход со двора. Если не получается найти подъезд, свяжись с клиентом." :
        "Обратись в клиентский зал к оператору без очереди. Для получения заказа назови трек-номер и проверочный код. Шорткод для получения заказа: LK623707439CN."}</p>
    </div>
    ${delivery ? `<details class="order-contents" open>
      <summary><span>Состав заказа</span><strong>${order.price} ₽</strong></summary>
      <ul><li>Пункт 1</li><li>Пункт 2</li><li>Пункт 3</li></ul>
    </details>
    <dl class="order-detail-fields">
      <div><dt>Комментарий:</dt><dd>${action("Комментарий", "order-note", "link", 'data-note="comment"')}</dd></div>
      <div><dt>Забрать до:</dt><dd>13:10</dd></div>
      <div><dt>Доставить с:</dt><dd>18:10 до 20:00</dd></div>
    </dl>` : ""}
  </section>`;
}

function fullOrder() {
  const order = orders.find(item => item.id === openedOrderId);
  const label = stages[order.state]?.label || (order.state === "available" ? "Доставить заказ" : "Принять заказ");
  return `${bar("Заказы", "order-detail-back")}<main class="order-detail-screen">
    <div class="order-detail-scroll" role="region" aria-label="Подробности заказа" tabindex="0">
      <div class="order-detail-map">${img("order-detail-map.png")}</div>
      <div class="order-detail-stack">
        <section class="card order-detail-summary">
          ${action(label, "advance", "primary", `data-order="${order.id}"`)}
          ${orderHead(order, true)}
        </section>
        ${orderDetailAddress(order, false)}
        ${orderDetailAddress(order, true)}
      </div>
    </div>
    <footer class="order-detail-footer">
      ${action("Назад", "order-detail-back", "secondary red")}
    </footer>
  </main>`;
}

function orderProgress(completed) {
  const firstGoal = 15;
  const secondGoal = 25;
  const firstStop = 46.5;
  const secondStop = 90.5;
  const position = completed <= firstGoal ? Math.max(2.5, firstStop - (firstGoal - completed) * 4.4) :
    Math.min(secondStop, firstStop + (completed - firstGoal) * 4.4);
  const nextGoal = completed < firstGoal ? firstGoal : secondGoal;
  const nextBonus = nextGoal === firstGoal ? "+20%" : "+25%";
  return `<section class="progress card" aria-label="Шкала достижений">
    <div class="order-progress-head">
      <span><b>${completed}</b> выполнено сегодня</span>
      <span>${completed >= secondGoal ? '<b>+25%</b> достигнуто' : `Ещё <b>${nextGoal - completed}</b> до <b>${nextBonus}</b>`}</span>
      ${action(img("order-progress-info.svg"), "order-bonus-info", "order-bonus-info", 'aria-label="О шкале достижений"')}
    </div>
    <div class="order-progress-rail" style="--order-progress:${position}%">
      <div class="order-progress-fill"></div>
      ${img("order-progress-courier.svg", "order-progress-courier")}
      ${[[firstGoal, "15%", firstStop], [secondGoal, "25%", secondStop]].map(([goal, badge, stop]) =>
        `<div class="order-progress-mark${completed >= secondGoal || goal === nextGoal || completed >= goal ? " order-progress-mark-active" : ""}" style="--marker:${stop}%">
          <span class="order-progress-badge">${badge}</span>${completed === goal ? "" : `<span class="order-progress-target">${goal}</span>`}
        </div>`).join("")}
      <span class="order-progress-number">${completed}</span>
    </div>
  </section>`;
}

function orderList() {
  const feeds = {
    new: orders.filter(order => order.state === "new"),
    available: orders.filter(order => order.state === "available"),
    work: orders.filter(order => Object.hasOwn(stages, order.state))
  };
  const shown = feeds[activeFilter];
  const completed = orders.filter(order => order.state === "done").length;
  return `${bar("Заказы", "line")}
    <main class="content orders-page${onBreak ? " orders-page-on-break" : ""}">
      ${deliveryBreakBanner()}
      ${orderProgress(12 + completed)}
      <nav class="filters card" aria-label="Статус заказов">
        ${Object.entries(filterNames).map(([id, name]) =>
          action(`${name}<span>${feeds[id].length}</span>`, "filter", "", `data-filter="${id}" aria-pressed="${id === activeFilter}"`)).join("")}
      </nav>
      <div class="orders-feed" tabindex="0" role="region" aria-label="Лента заказов">
        ${shown.length ? shown.map(card).join("") : '<p class="empty">' + (completed && activeFilter === "work" ? "Все заказы доставлены" : "В этом списке пока нет заказов") + '</p>'}
      </div>
    </main>`;
}

const views = { welcome, ...authViews, home, raffle: rafflePage, benefits, "benefits-mobile": () => profileMobile("benefits"),
  "benefits-welcome": benefitWelcome, "benefits-tips": benefitTips, "benefits-discounts": benefitDiscounts,
  "benefits-discount-offer": benefitDiscountOffer,
  line, orders: orderList, "order-detail": fullOrder, map: orderMap, "favorite-zones": favoriteZonePage, "line-rules": lineRulesPage, "delivery-priority": priorityZones, "delivery-priority-map": priorityMap, "delivery-map-zoom": priorityMap, "delivery-slot-zone": deliverySlotZone, support: supportPage, ...profileViews, transactions: profileFinance, jobs, network,
  "jobs-map": () => vacancyBrowse(true), "jobs-list": () => vacancyBrowse(false),
  "vacancy-detail": vacancyDetail, "jobs-schedule": jobsSchedule,
  learning: learningCatalog, "learning-menu": learningMenu, "learning-article": learningArticle, onboarding,
  "network-training": networkTraining, "network-qr": networkQr, "home-mobile": () => profileMobile("home")
};
function navigate(destination, focus = true) {
  route = destination;
  view.innerHTML = views[route]();
  const queryField = view.querySelector("#learning-query");
  if (queryField) queryField.value = learningQuery;
  renderProfileState();
  renderAuthState();
  if (focus) {
    view.querySelector("h1").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function showNotice(message) {
  clearTimeout(toastTimer);
  notice.classList.remove("notice-visible");
  noticeMessage.textContent = message;
  requestAnimationFrame(() => { if (noticeMessage.textContent) notice.classList.add("notice-visible"); });
  toastTimer = setTimeout(() => {
    notice.classList.remove("notice-visible");
    toastTimer = setTimeout(() => { noticeMessage.textContent = ""; }, 320);
  }, 5600);
}

function showSheet(title, body) {
  sheetTitle.textContent = title;
  sheetBody.innerHTML = body;
  if (!sheet.open) sheet.showModal();
}

function reset() {
  resetSelfCheck();
  raffleJoined = false;
  online = false;
  onBreak = false;
  favoriteZones = [];
  autoAssign = false;
  lineMode = "free";
  vacancyDate = vacancyDates[0];
  vacancyPeriod = null;
  vacancyFilters = { partner: [], role: [] };
  scheduleHistory = false;
  schedulePeriod = null;
  bookedShifts = [];
  referralPeriod = null;
  activeFilter = "new";
  orders = demoOrders.map(order => ({ ...order }));
  clearTimeout(toastTimer);
  notice.classList.remove("notice-visible");
  noticeMessage.textContent = "";
  sheet.close();
  navigate("welcome");
}

function changeOrder(order) {
  const current = stages[order.state];
  const next = current?.next ?? "accepted";
  confirmation = { order, next, note: current?.note ?? (next === "accepted" ? "Заказ принят" : "") };
  if (next === "at-store" || next === "arrived") {
    finishOrderChange();
    return;
  }
  const labels = {
    accepted: ["Принять заказ?", "Принять заказ", "Отмена", "close"],
    pickup: ["Получить заказ", "Получено", "Заказ не готов", "order-not-ready"],
    done: ["Доставить заказ", "Доставил заказ", "Нужна помощь", "order-help"]
  };
  const [title, confirm, alternate, alternateAction] = labels[next];
  showSheet(title, action(confirm, "confirm") + action(alternate, alternateAction, "secondary red"));
}

function finishOrderChange() {
  const { order, next, note } = confirmation;
  confirmation = null;
  order.state = next;
  const keepDetail = route === "order-detail" && next !== "done";
  if (sheet.open) sheet.close();
  if (keepDetail) {
    const scrollTop = view.querySelector(".order-detail-scroll").scrollTop;
    navigate("order-detail", false);
    view.querySelector(".order-detail-scroll").scrollTop = scrollTop;
    view.querySelector(".order-detail-summary [data-action=advance]").focus({ preventScroll: true });
  } else {
    activeFilter = "work";
    navigate("orders");
  }
  if (note) showNotice(note);
}

function renderDeliverySlots() {
  const { date, start, end, zones, field } = slotDraft;
  const dates = Array.from({ length: 3 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() + index + 1);
    return new Intl.DateTimeFormat("ru", { day: "numeric", month: "short", weekday: "short" }).format(day);
  });
  const hourLabel = hour => hour === null ? "" : String(hour).padStart(2, "0") + ":00";
  sheetBody.innerHTML = `<div class="delivery-slot-picker">
    <div class="field delivery-slot-selected"><span>Выбранные зоны</span><p>${zones.join(", ")}</p></div>
    <div class="delivery-slot-dates">${dates.map((label, index) => action(label, "delivery-slot-date", "secondary", `data-index="${index}" aria-pressed="${date === index}"`)).join("")}</div>
    <div class="delivery-slot-dates">${[["start", "Время с", start], ["end", "Время до", end]].map(([key, label, value]) =>
      action(`<small>${label}</small>${hourLabel(value)}`, "delivery-slot-field", "secondary", `data-field="${key}" aria-pressed="${field === key}"`)).join("")}</div>
    <div class="delivery-slot-hours">${Array.from({ length: 25 }, (_, hour) => action(hourLabel(hour), "delivery-slot-hour", "secondary",
      `data-hour="${hour}" aria-pressed="${hour === start || hour === end}" ${field === "end" && start !== null && (hour - start < 4 || hour - start > 16) ? "disabled" : ""}`)).join("")}</div>
    ${action("Запросить смену", "delivery-slot-submit", "primary", date !== null && start !== null && end !== null && end - start >= 4 && end - start <= 16 ? "" : "disabled")}
  </div>`;
}

function assignAvailableOrder() {
  if (!autoAssign || !online || onBreak || orders.some(order => Object.hasOwn(stages, order.state))) return;
  const order = orders.find(item => item.state === "new");
  if (order) {
    order.state = "accepted";
    showNotice("Заказ назначен автоматически");
  }
}

document.addEventListener("submit", event => {
  if (event.target.id === "raffle-form") {
    event.preventDefault();
    const consent = event.target.querySelector("#raffle-consent");
    if (!consent.checked || raffleJoined) return;
    raffleJoined = true;
    consent.disabled = true;
    const submit = event.target.querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.textContent = "Участие отмечено";
    showNotice("Участие отмечено в прототипе");
    return;
  }
  if (event.target.id === "home-shortcuts-form") {
    event.preventDefault();
    saveHomeShortcuts(new FormData(event.target).getAll("shortcut"));
    navigate("home");
    return;
  }
  if (!handleAuthSubmit(event)) handleProfileSubmit(event);
});
document.addEventListener("focusout", event => {
  if (event.target.closest('.registration-page [data-auth-form]') && event.target.required) showAuthFieldError(event.target);
});
document.addEventListener("input", event => {
  handleAuthInput(event.target);
  if (event.target.id === "benefits-discount-query") filterDiscountCategories(event.target.value);
  if (["profile-points-search", "self-inn"].includes(event.target.id) || event.target.matches("#profile-constructor-form input[type=range], #profile-fuel-form input, .personal-field input:not([type=date])")) handleProfileInput(event.target);
  if (event.target.id !== "learning-query") return;
  learningQuery = event.target.value;
  view.querySelector("#learning-results").innerHTML = route === "learning-menu" ? learningMenuRows() : learningTiles();
});
document.addEventListener("change", event => {
  handleAuthInput(event.target);
  handleProfileInput(event.target);
  if (event.target.id === "raffle-consent") {
    event.target.form.querySelector('button[type="submit"]').disabled = !event.target.checked || raffleJoined;
  }
  if (event.target.form?.id === "home-shortcuts-form") syncHomeShortcutForm(event.target.form);
  if (event.target.id === "auto-assign") {
    autoAssign = event.target.checked;
    assignAvailableOrder();
  }
  if (event.target.id === "invite-scan-photo") {
    const [file] = event.target.files;
    event.target.value = "";
    void scanReferralPhoto(file);
  }
});
sheet.addEventListener("close", () => {
  confirmation = null;
  if (route === "profile-fuel-processing" && fuelPaymentState === "paid") navigate("profile-fuel");
  if (onBreak && sheetTitle.textContent === "Ты на перерыве") {
    view.querySelector(".delivery-break-status")?.focus({ preventScroll: true });
  }
});
document.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const { action: task } = button.dataset;
  if (task === "home-schedule" || task === "jobs-schedule") {
    jobsScheduleBack = task === "home-schedule" ? "home" : "jobs";
    navigate("jobs-schedule");
  } else if (task === "home-points") {
    profilePointsBack = "home";
    navigate("profile-points");
  } else if (task === "profile-points" && route === "settings") {
    profilePointsBack = "settings";
    navigate("profile-points");
  } else if (task === "home-shortcut-info") {
    const shortcut = homeShortcutCatalog.find(({ id }) => id === button.dataset.shortcut);
    showSheet(shortcut.label, `<p>${shortcut.unavailable}</p>`);
  } else if (["learning-open", "jobs-training", "onboarding-open"].includes(task)) {
    rememberLearningEntry(button);
    if (task === "onboarding-open") {
      onboardingStep = 0;
      onboardingBack = "learning-exit";
      navigate("onboarding");
    } else navigate("learning");
  } else if (task === "learning-exit") {
    returnFromLearning();
  } else if (task === "learning-menu-open" || task === "learning-catalog") {
    navigate(task === "learning-menu-open" ? "learning-menu" : "learning");
  } else if (task === "learning-group-open") {
    learningQuery = "";
    navigate("learning");
    view.querySelector(`#learning-group-${button.dataset.group}`)?.scrollIntoView({ block: "start" });
  } else if (task === "learning-read") {
    selectedLearningArticle = [Number(button.dataset.group), Number(button.dataset.index)];
    navigate("learning-article");
  } else if (task === "onboarding-from-menu") {
    onboardingStep = 0;
    onboardingBack = "learning-menu";
    navigate("onboarding");
  } else if (task === "onboarding-skip") {
    learningQuery = "";
    navigate("learning-menu");
  } else if (task === "onboarding-next" || task === "onboarding-prev") {
    const next = onboardingStep + (task === "onboarding-next" ? 1 : -1);
    if (next < 0 || next >= courierOnboarding.length) {
      if (onboardingBack === "learning-exit") returnFromLearning();
      else navigate(onboardingBack);
    } else {
      onboardingStep = next;
      navigate("onboarding");
    }
  } else if (task === "orders") {
    activeFilter = autoAssign && orders.some(order => Object.hasOwn(stages, order.state)) ? "work" : "new";
    navigate("orders");
  } else if (task === "line-mode") {
    lineMode = button.dataset.mode;
    navigate("line", false);
    view.querySelector('[data-mode="' + lineMode + '"]').focus({ preventScroll: true });
  } else if (task === "slot-request") {
    slotDraft = { date: null, start: null, end: null, zones: [], field: "start" };
    navigate("delivery-slot-zone");
  } else if (task === "delivery-zone-select") {
    const zone = button.dataset.zone;
    slotDraft.zones = slotDraft.zones.includes(zone) ? slotDraft.zones.filter(name => name !== zone) : [...slotDraft.zones, zone];
    navigate(route, false);
    view.querySelector(`.delivery-slot-marker[data-zone="${zone}"]`).focus({ preventScroll: true });
  } else if (task === "favorite-zone-toggle") {
    const zone = button.dataset.zone;
    favoriteDraft = favoriteDraft.includes(zone) ? favoriteDraft.filter(name => name !== zone) : [...favoriteDraft, zone];
    navigate(route, false);
    view.querySelector(`.favorite-map-zone[data-zone="${zone}"]`).focus({ preventScroll: true });
  } else if (task === "delivery-slot-open") {
    showSheet("Выбрать слот", "");
    renderDeliverySlots();
  } else if (task === "delivery-slot-date" || task === "delivery-slot-field" || task === "delivery-slot-hour") {
    if (task === "delivery-slot-date") slotDraft.date = Number(button.dataset.index);
    if (task === "delivery-slot-field") slotDraft.field = button.dataset.field;
    if (task === "delivery-slot-hour") {
      slotDraft[slotDraft.field] = Number(button.dataset.hour);
      if (slotDraft.field === "start") {
        slotDraft.end = null;
        slotDraft.field = "end";
      }
    }
    const selector = task === "delivery-slot-hour" ? `[data-hour="${button.dataset.hour}"]` :
      task === "delivery-slot-date" ? `[data-index="${button.dataset.index}"]` : `[data-field="${button.dataset.field}"]`;
    renderDeliverySlots();
    const focusTarget = sheetBody.querySelector(selector);
    (focusTarget.disabled ? sheetBody.querySelector('[data-action="delivery-slot-hour"]:not(:disabled)') : focusTarget)?.focus({ preventScroll: true });
  } else if (task === "delivery-slot-submit") {
    sheet.close();
    navigate("line");
    showNotice("Запрос на смену отправлен");
  } else if (task === "delivery-mode-info" || task === "delivery-auto-info" || task === "order-bonus-info") {
    const key = task === "delivery-mode-info" ? lineMode : task === "delivery-auto-info" ? "auto" : "progress";
    const { title, body } = deliveryHelp[key];
    showSheet(title, `<div class="delivery-help">${body}</div>`);
  } else if (task === "raffle-open") {
    raffleBack = route;
    navigate("raffle");
  } else if (task === "raffle-policy") {
    const title = button.dataset.policy === "privacy" ? "Политика конфиденциальности" : "Условия проведения конкурса";
    showSheet(title, "<p>Полный документ пока не добавлен в прототип.</p>");
  } else if (task === "delivery-zones") {
    navigate("delivery-priority");
  } else if (task === "map") {
    selectedDeliveryZone = "";
    navigate("map");
  } else if (task === "delivery-map-store") {
    selectedDeliveryZone = button.dataset.zone;
    navigate("map", false);
    view.querySelector('.delivery-zone-hit[aria-pressed="true"]')?.focus({ preventScroll: true });
  } else if (task === "favorite-zones-cancel") {
    navigate("line");
  } else if (task === "delivery-break") {
    showSheet("Взять перерыв?", action("Отмена", "close") + action("Да", "delivery-break-confirm", "secondary red"));
  } else if (task === "delivery-break-end") {
    onBreak = false;
    sheet.close();
    assignAvailableOrder();
    navigate(route);
  } else if (task === "delivery-break-confirm" || task === "delivery-break-status") {
    onBreak = true;
    if (task === "delivery-break-confirm") navigate("line", false);
    showSheet("Ты на перерыве", '<div class="delivery-break-sheet"><span class="delivery-break-time">44:44</span>' +
      action("Вернуться на линию", "delivery-break-end") + '</div>');
  } else if (task === "network-copy") {
    void copyText(referralCode, "Реферальный код скопирован");
  } else if (task === "network-share") {
    showSheet("Выбрать ссылку", `<div class="invite-store-list">${referralStores.map(([store, label]) =>
      action(img("invite-" + store + ".png"), "network-copy-link", "", `data-store="${store}" aria-label="Скопировать ссылку для ${label}"`)).join("")}</div>`);
  } else if (task === "network-copy-link") {
    void copyText(referralLink(button.dataset.store), "Ссылка скопирована");
  } else if (task === "network-native-share") {
    void shareReferralCode();
  } else if (task === "network-scan") {
    if (typeof globalThis.BarcodeDetector === "function") document.querySelector("#invite-scan-photo").click();
    else showSheet("Сканирование QR-кода", "<p>В этом браузере сканирование недоступно. Можно поделиться кодом вручную.</p>");
  } else if (task === "network-period") {
    const now = referralPeriod ? new Date(referralPeriod.from + "T12:00:00") : new Date();
    scheduleDraft = { from: referralPeriod?.from || "", to: referralPeriod?.to || "", target: "from",
      year: now.getFullYear(), month: now.getMonth() };
    renderSchedulePeriod();
  } else if (task === "network-period-reset") {
    referralPeriod = null;
    navigate("network");
  } else if (task === "jobs-info") {
    showSheet("Что такое биржа вакансий", `<div class="jobs-help">
      <p><strong><span>Биржа вакансий</span> — это новый сервис, который откроет двери к работе в сетях наших партнёров.</strong></p>
      <p>Ищешь работу с гибким графиком и хорошим заработком?</p>
      <p>Всё, что тебе нужно сделать — это запросить смену через приложение ТопGo!</p>
      <p class="jobs-help-accent">Как это работает?</p>
      <ol>
        <li>Забронируй смену у нашего партнёра через приложение ТопGo.</li>
        <li>Мы расскажем тебе все подробности о вакансии и условиях работы.</li>
        <li>Отработай смену в приложении выбранного партнёра.</li>
        <li>Получай выплаты прямо в приложении ТопGo!</li>
      </ol>
      <p class="jobs-help-accent">Начни зарабатывать уже сегодня с Биржей вакансий!</p>
    </div>`);
  } else if (task === "jobs-partner") {
    const partner = vacancyPartners[Number(button.dataset.index)];
    vacancyFilters = { partner: [partner], role: [] };
    navigate("jobs-list");
  } else if (task === "vacancy-open") {
    selectedVacancy = Number(button.dataset.index);
    selectedVacancyDate = button.dataset.vacancyDate;
    vacancyBack = route;
    navigate("vacancy-detail");
  } else if (task === "vacancy-filter") {
    const key = button.dataset.filterKey;
    const options = key === "partner" ? [...vacancyPartners].reverse() : [...new Set(vacancies.map(([role]) => role))];
    showSheet(key === "partner" ? "Партнёры" : "Специальности", `<div class="vacancy-filter-options">
      ${options.map(option => `<label class="vacancy-filter-option">
        <input type="checkbox" value="${option}" ${vacancyFilters[key].includes(option) ? "checked" : ""}>
        <span>${option}</span>
      </label>`).join("")}
    </div><div class="vacancy-filter-actions">
      ${action("Отмена", "close", "secondary red")}
      ${action("Выбрать", "vacancy-filter-apply", "primary", `data-filter-key="${key}"`)}
    </div>`);
  } else if (task === "vacancy-filter-apply") {
    const key = button.dataset.filterKey;
    vacancyFilters[key] = [...sheetBody.querySelectorAll(".vacancy-filter-option input:checked")].map(input => input.value);
    sheet.close();
    navigate(route, false);
    view.querySelector(`[data-action="vacancy-filter"][data-filter-key="${key}"]`).focus({ preventScroll: true });
  } else if (task === "vacancy-calendar") {
    const [year, month] = (vacancyPeriod?.from || vacancyPresetKey(vacancyDate)).split("-").map(Number);
    scheduleDraft = { from: vacancyPeriod?.from || "", to: vacancyPeriod?.to || "", target: "from", year, month: month - 1 };
    renderSchedulePeriod();
  } else if (task === "vacancy-date") {
    if (sheet.open) sheet.close();
    vacancyDate = button.dataset.date;
    vacancyPeriod = null;
    navigate(route, false);
    view.querySelector('[data-date="' + vacancyDate + '"]').focus({ preventScroll: true });
  } else if (task === "schedule-period") {
    showSheet("Выбрать период", vacancyDates.map(date => action(date, "schedule-date", "secondary", `data-date="${date}"`)).join(""));
  } else if (task === "schedule-date") {
    schedulePeriod = button.dataset.date;
    sheet.close();
    navigate("jobs-schedule");
  } else if (task === "schedule-calendar-open") {
    scheduleDraft.target = button.dataset.target;
    const date = scheduleDraft[scheduleDraft.target] || scheduleDraft.from;
    if (date) {
      const [year, month] = date.split("-").map(Number);
      scheduleDraft.year = year;
      scheduleDraft.month = month - 1;
    }
    renderSchedulePeriod();
    sheetBody.querySelector(".schedule-day[aria-pressed=true], .schedule-day:not(.outside)")?.focus();
  } else if (task === "schedule-month") {
    const next = new Date(Date.UTC(scheduleDraft.year, scheduleDraft.month + Number(button.dataset.step), 1));
    scheduleDraft.year = next.getUTCFullYear();
    scheduleDraft.month = next.getUTCMonth();
    renderSchedulePeriod();
    sheetBody.querySelector('[data-step="' + button.dataset.step + '"]').focus();
  } else if (task === "schedule-pick-day") {
    const key = scheduleDraft.target;
    scheduleDraft[key] = button.dataset.date;
    if (scheduleDraft.from && scheduleDraft.to && scheduleDraft.to < scheduleDraft.from) {
      [scheduleDraft.from, scheduleDraft.to] = [scheduleDraft.to, scheduleDraft.from];
    }
    if (!scheduleDraft.to) scheduleDraft.target = "to";
    renderSchedulePeriod();
    sheetBody.querySelector('[data-date="' + button.dataset.date + '"]').focus();
  } else if (task === "schedule-period-apply") {
    if (!scheduleDraft.from || !scheduleDraft.to) return;
    const period = { from: scheduleDraft.from, to: scheduleDraft.to };
    if (route === "network") referralPeriod = period;
    else if (Object.hasOwn(profileHistoryPages, route)) historyPeriods[route] = period;
    else if (route === "profile-finance-ledger") financePeriod = period;
    else if (route === "profile-rating-history") ratingPeriod = period;
    else vacancyPeriod = period;
    sheet.close();
    navigate(route);
  } else if (task === "vacancy-copy-address") {
    void copyText(vacancyAddress, "Адрес скопирован", message => {
      if (sheet.open) sheet.close();
      showNotice(message);
    });
  } else if (task === "vacancy-request") {
    showSheet("Запросить смену?", action("Подтвердить", "vacancy-confirm") + action("Отмена", "close", "secondary red"));
  } else if (task === "vacancy-confirm") {
    const [, partner, time] = (vacancyBack === "jobs-map" ? mapVacancies : vacancies)[selectedVacancy];
    const shiftDate = displayPeriodDate(selectedVacancyDate);
    if (!bookedShifts.some(([brand, date, hours]) => brand === partner && date === shiftDate && hours === time)) {
      bookedShifts.push([partner, shiftDate, time, "✓"]);
    }
    scheduleHistory = false;
    schedulePeriod = null;
    jobsScheduleBack = "jobs";
    sheet.close();
    navigate("jobs-schedule");
    showNotice("Смена запрошена");
  } else if (task === "schedule-upcoming" || task === "schedule-history") {
    scheduleHistory = task === "schedule-history";
    schedulePeriod = null;
    navigate(route);
  } else if (task === "support-park") {
    showParkContacts();
  } else if (task === "support-park-channel") {
    sheetBody.querySelector(".support-park-feedback").textContent = button.dataset.label + " — контакт для прототипа не задан.";
  } else if (task === "support-info") {
    showSheet(button.dataset.label, "<p>В прототипе обращение в поддержку не отправляется.</p>");
  } else if (task === "offline" && online) {
    showSheet("Уйти с линии?", "<p>Заказы перестанут поступать.</p>" +
      action("Уйти с линии", "offline-confirm") + action("Отмена", "close", "secondary red"));
  } else if (task === "online") {
    if (!online || onBreak) {
      favoriteDraft = [...favoriteZones];
      navigate("favorite-zones");
    }
  } else if (task === "line-rules-accept" || task === "offline" || task === "offline-confirm") {
    if (sheet.open) sheet.close();
    online = task === "line-rules-accept";
    if (online) favoriteZones = [...favoriteDraft];
    onBreak = false;
    assignAvailableOrder();
    navigate("line", false);
    view.querySelector(online ? '[data-action="online"]' : '[data-action="offline"]').focus({ preventScroll: true });
  } else if (task === "filter") {
    activeFilter = button.dataset.filter;
    navigate("orders", false);
    view.querySelector('[data-filter="' + activeFilter + '"]').focus({ preventScroll: true });
  } else if (task === "order-detail") {
    openedOrderId = button.dataset.order;
    ordersFeedScroll = view.querySelector(".orders-feed").scrollTop;
    navigate("order-detail");
  } else if (task === "order-detail-back") {
    const order = orders.find(item => item.id === openedOrderId);
    if (Object.hasOwn(stages, order.state)) activeFilter = "work";
    navigate("orders");
    view.querySelector(".orders-feed").scrollTop = ordersFeedScroll;
    view.querySelector(`[data-action="order-detail"][data-order="${openedOrderId}"]`)?.focus({ preventScroll: true });
  } else if (task === "advance") {
    changeOrder(orders.find(order => order.id === button.dataset.order));
  } else if (task === "confirm" && confirmation) {
    finishOrderChange();
  } else if (task === "order-not-ready") {
    sheet.close();
    showNotice("Отмечено: заказ не готов");
  } else if (task === "order-help") {
    sheetTitle.textContent = "Нужна помощь";
    sheetBody.innerHTML = "<p>Если возникла проблема с заказом, свяжись с поддержкой.</p>" + action("Открыть поддержку", "order-support");
  } else if (task === "order-support") {
    sheet.close();
    navigate("support");
  } else if (task === "order-note") {
    const [title, body] = orderNotes[button.dataset.note];
    showSheet(title, `<p>${body}</p>`);
  } else if (task === "order-address") {
    const order = orders.find(item => item.id === button.dataset.order);
    const target = button.dataset.address === "drop" ? "drop" : "pickup";
    showSheet(target === "drop" ? "Адрес доставки" : "Адрес получения", `<p>${order[target]}</p>` +
      action("Скопировать адрес", "order-copy-address", "primary", `data-order="${order.id}" data-address="${target}"`));
  } else if (task === "order-contact") {
    showSheet("Телефон", "<p>+7 999 999-99-99</p>");
  } else if (task === "order-copy" || task === "order-copy-address") {
    const order = orders.find(item => item.id === button.dataset.order);
    void copyText(task === "order-copy" ? order.id : order[button.dataset.address === "drop" ? "drop" : "pickup"], task === "order-copy" ? "Номер заказа скопирован" : "Адрес скопирован", message => {
      if (sheet.open) sheet.close();
      showNotice(message);
    });
  } else if (task === "order-dismiss") {
    showSheet("Пропустить заказ?", action("Пропустить", "order-dismiss-confirm", "primary", `data-order="${button.dataset.order}"`) +
      action("Отмена", "close", "secondary red"));
  } else if (task === "order-dismiss-confirm" || task === "order-prepare") {
    const order = orders.find(item => item.id === button.dataset.order);
    if (task === "order-dismiss-confirm") {
      order.state = "skipped";
      sheet.close();
    } else order.preparing = true;
    navigate("orders", false);
  } else if (task === "password") {
    const input = document.querySelector("#password");
    input.type = input.type === "password" ? "text" : "password";
    button.setAttribute("aria-label", input.type === "password" ? "Показать пароль" : "Скрыть пароль");
  } else if (task === "reset") {
    reset();
  } else if (task === "close") {
    sheet.close();
  } else if (handleAuthAction(button)) {
    return;
  } else if (task === "benefits-discount-menu") {
    showSheet("Категории скидок", `<div class="benefit-discount-menu">
      ${action("Все категории", "benefits-discount-filter", "secondary", 'data-query=""')}
      ${discountCategories.map(([label]) => action(label, "benefits-discount-filter", "secondary", `data-query="${label}"`)).join("")}
    </div>`);
  } else if (task === "benefits-discount-filter") {
    const query = view.querySelector("#benefits-discount-query");
    query.value = button.dataset.query;
    filterDiscountCategories(query.value);
    sheet.close();
  } else if (Object.hasOwn(views, task)) {
    navigate(task);
  } else {
    handleProfileAction(button);
  }
});
openPrototypeEntry();
