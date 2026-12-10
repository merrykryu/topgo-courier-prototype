const profileName = "Иванов Иван Иванович";
const initialBalances = { delivery: 19762, jobs: 7653 };
let profileBalances = { ...initialBalances };
let profilePayouts = [];
let profileWithdrawAccount = "delivery";
let profileFinanceRange = "Неделя";
let profileFinanceFilter = null;
let profileFinanceSeries = null;
const financeRanges = ["Неделя", "Месяц", "Год"];
let financeCategory = "Начисления за доставки";
let financeOrigin = "transactions";
let financeDetailOrigin = "transactions";
let financeEntry;
let financePeriod = null;
let financeDay = "2025-12-26";
const historyServices = ["Биржа вакансий", "Доставка ТопGo"];
const historyTabs = { "profile-history-shifts": historyServices[1], "profile-history-payouts": historyServices[0] };
const historyPeriods = {};
const historyDays = {};
const historyDateLabel = day => displayPeriodDate(day).slice(0, 5);
const historyDatePresets = route => route === "profile-history-payouts" ?
  ["2026-04-16", "2026-04-17", "2026-04-18"] : ["2025-08-13", "2025-08-14", "2025-08-16"];
let profileNavigator = "Яндекс Карты";
let profilePointFilter = "Все точки";
let profilePointsOnMap = false;
let profilePointsBack = "settings";
let profilePointQuery = "";
let selectedProfilePoint = null;
const profilePointFilters = ["Все точки", "Чёрный список", "Ждут оценки"];
const profilePointData = [
  ["ul-1", "ул. Запорожская", "д. 23к кв. 2А", "ozon", 37, 21],
  ["per-1", "переулок Бобчинских-Добчинских-Аллилуевых", "д. 23к кв. 2А", "ozon", 46, 8, null, true],
  ["pr-1", "пр-т Маршала Жукова", "д. 278 литр А кв. 8783", "vv", 70, 28, 5],
  ["per-2", "переулок Бобчинских-Добчинских-Аллилуевых", "д. 25 кв. 12", "ozon", 47, 51, null, true],
  ["ul-2", "ул. Запорожская", "д. 25 кв. 2", "ozon", 12, 79],
  ["pr-2", "пр-т Маршала Жукова", "д. 280 литр А кв. 8", "vv", 96, 31, 5],
  ["sah", "ул. Академика Сахарова", "д. 111 кв. 699", "ozon", 41, 90],
  ["rep", "переулок Репина", "д. 443/4 кв. 3456", "vv", 31, 82, 5],
  ["chu", "пр-т Маршала Чуйкова", "д. 2 кв. 4", "ozon", 83, 68]
].map(([id, street, number, brand, x, y, rating = null, blocked = false]) =>
  ({ id, street, number, brand, x, y, rating, blocked }));
const profilePointRatings = ["Общая оценка магазина", "Скорость сборки", "Скорость выдачи", "Удобный паркинг", "Вежливость сотрудников"];
let profileRefuel = { pump: 1, fuel: "АИ-95" };
const profileRubles = amount => new Intl.NumberFormat("ru").format(amount) + " ₽";

function profileRow(label, target, icon, attrs = "", cls = "") {
  return action(`<span class="profile-row-icon">${img(icon)}</span><span>${label}</span>${img("vacancy-chevron.svg", "vacancy-chevron vacancy-chevron-right")}`,
    target, "profile-row " + cls, attrs);
}

function profileGroup(rows) {
  return `<section class="card profile-group">${rows.join("")}</section>`;
}

function profilePage(title, body, back = "profile", showDock = true) {
  return `${bar(title, back, false)}<main class="content profile-subpage">${body}</main>${showDock ? dock() : ""}`;
}

function profile() {
  return `<main class="content tab-page profile-page">
    <div class="profile-identity">
      ${img("profile-portrait.png", "profile-avatar")}
      <h1 tabindex="-1">${profileName}</h1>
      <p>ООО Меркурий</p>
      ${action('<span>Топсы: 25 ' + img("profile-tops.png") + '</span>' + img("vacancy-chevron.svg", "vacancy-chevron vacancy-chevron-right"), "profile-rating", "profile-tops")}
    </div>
    ${action('<span>Мобильные услуги</span><strong>Подробнее</strong>', "profile-mobile", "profile-mobile")}
    ${profileGroup([
      profileRow(`Баланс<strong>${profileRubles(profileBalances.delivery)}</strong>`, "profile-finance", "coin.svg", "", "profile-balance"),
    ])}
    ${profileGroup([
      profileRow("Обучение", "learning-open", "profile-learning.svg", "", "profile-feature"),
      profileRow("Самозанятость", "profile-self", "profile-self.svg", "", "profile-feature"),
      profileRow("Топливо", "profile-fuel", "profile-fuel.svg", "", "profile-feature")
    ])}
    ${profileGroup([
      profileRow("Персональные данные", "profile-personal", "profile-personal.svg"),
      profileRow("История", "profile-history", "profile-history.svg"),
      profileRow("Настройки", "settings", "profile-settings.svg")
    ])}
    ${action("Выйти из аккаунта", "profile-logout", "secondary profile-logout")}
  </main>${dock()}`;
}

function settingsHeader(title, back, infoAction) {
  const header = bar(title, back, false);
  if (!infoAction) return header;
  return header.replace("</header>", action(img("settings-help.svg"), infoAction, "icon-button settings-help", 'aria-label="Справка"') + "</header>");
}

function profileSettings() {
  return `${settingsHeader("Настройки", "profile")}<main class="content settings-page">${profileGroup([
    `<label class="profile-theme">Тёмная тема<input type="checkbox" id="profile-theme" ${document.documentElement.dataset.theme === "dark" ? "checked" : ""}></label>`,
    profileRow("Навигация", "profile-navigation", "settings-nav.svg"),
    profileRow("Конструктор", "profile-constructor", "settings-bike.svg"),
    profileRow("Мои точки", "profile-points", "settings-shop.svg"),
    profileRow("Главное меню", "profile-home-menu", "home-grid.svg")
  ])}</main>${dock()}`;
}

function profileHomeMenu() {
  const selected = savedHomeShortcuts();
  return `${settingsHeader("Главное меню", "settings")}<main class="home-menu-page">
    <form id="home-shortcuts-form">
      <div class="content home-menu-scroll">
        <p id="home-menu-help">Выбери до ${homeShortcutLimit} пунктов для быстрого доступа под баннерами на главном экране.</p>
        <div class="home-menu-heading">
          <h2 id="home-menu-label">Пункты меню</h2>
          <output id="home-menu-count" aria-live="polite">${selected.length} из ${homeShortcutLimit} выбрано</output>
        </div>
        <fieldset class="card home-menu-options" aria-labelledby="home-menu-label" aria-describedby="home-menu-help">
          ${homeShortcutCatalog.map(({ id, label }) => {
            const state = selected.includes(id) ? "checked" : selected.length === homeShortcutLimit ? "disabled" : "";
            return `<label class="home-menu-option"><span>${label}</span><input type="checkbox" name="shortcut" value="${id}" ${state}></label>`;
          }).join("")}
        </fieldset>
      </div>
      <footer class="home-menu-footer"><button class="primary" type="submit">Сохранить</button></footer>
    </form>
  </main>${dock()}`;
}

function syncHomeShortcutForm(form) {
  const options = [...form.elements.namedItem("shortcut")];
  const count = options.filter(option => option.checked).length;
  for (const option of options) option.disabled = !option.checked && count >= homeShortcutLimit;
  form.querySelector("#home-menu-count").value = `${count} из ${homeShortcutLimit} выбрано`;
}

function profileNavigation() {
  const options = ["Apple Карты", "Яндекс Карты", "2ГИС Навигатор"];
  return `${settingsHeader("Навигация", "settings")}<main class="content settings-page">
    <fieldset class="card profile-group settings-navigators">
      <legend>Выбери навигатор</legend>
      ${options.map(name => `<label class="profile-choice"><span>${name}</span><input type="radio" name="profile-navigator" value="${name}" ${name === profileNavigator ? "checked" : ""}></label>`).join("")}
    </fieldset></main>${dock()}`;
}

const profileConstructorLimits = [
  ["max кол-во заказов в маршруте", 1, 8, "", "Max кол-во заказов в маршруте",
    "Ограничивает число заказов, которые могут быть у тебя в работе одновременно. Например, при лимите 3 новый заказ появится после завершения одной из трёх доставок."],
  ["max вес 1 заказа", 1, 30, "кг", "Max вес одного заказа",
    "Ограничивает вес каждого заказа. Например, при лимите 10 кг тебе будут поступать заказы весом до 10 кг."],
  ["max вес маршрута", 1, 50, "кг", "Max вес маршрута",
    "Ограничивает суммарный вес заказов в работе. Если лимит 30 кг, а текущий заказ весит 25 кг, следующий заказ может весить до 5 кг."],
  ["max расстояние от точки А до Б", 1, 30, "км", "Max расстояние от точки до клиента",
    "Ограничивает расстояние от магазина до клиента. При лимите 5 км будут поступать заказы с расстоянием до 5 км. Сервис доплачивает за заказы свыше 3 км."],
  ["max время до точки А", 1, 60, "мин", "Max время до магазина",
    "Ограничивает время от твоего местоположения до магазина. При лимите 15 минут тебе будут поступать заказы из магазинов, до которых можно добраться за 15 минут."]
];

function constructorRange(index, value) {
  const [, min, max, unit] = profileConstructorLimits[index];
  return { label: value + (unit ? " " + unit : ""), progress: (value - min) / (max - min) * 100 };
}

function profileConstructor() {
  return `${settingsHeader("Конструктор", "settings", "profile-constructor-help")}<main class="content settings-page settings-constructor">
    <section class="card">
      <label class="profile-constructor-toggle"><input type="checkbox" id="profile-constructor-enabled"${profileConstructorEnabled ? " checked" : ""}><span><strong>Настройки заказов</strong><small>Задай лимиты для будущих заказов</small></span></label>
    </section>
    <p class="profile-constructor-warning">${img("settings-warning.svg")}Не работает на плановых слотах</p>
    <form id="profile-constructor-form" class="settings-constructor-form" data-enabled="${profileConstructorEnabled}">
      <div class="card profile-constructor-limits">
        ${profileConstructorLimits.map(([label, min, max], index) => {
          const value = profileConstructorValues[index];
          const display = constructorRange(index, value);
          return `<div class="settings-limit">
            <div class="settings-limit-heading"><label for="profile-range-${index}">${label}</label>${action(img("settings-info.svg"), "profile-constructor-limit-help", "icon-button", `data-limit="${index}" aria-label="Подробнее: ${label}"`)}
            <output id="profile-limit-${index}" for="profile-range-${index}">${display.label}</output></div>
            <input id="profile-range-${index}" type="range" min="${min}" max="${max}" value="${value}" style="--range-progress:${display.progress}%" data-limit="${index}" aria-valuetext="${display.label}"${profileConstructorEnabled ? "" : " disabled"}>
          </div>`;
        }).join("")}
      </div>
      <button class="primary settings-constructor-save" type="submit"${profileConstructorEnabled ? "" : " hidden"}>Сохранить</button>
    </form>
  </main>${dock()}`;
}

function pointCard(point) {
  const { id, street, number, brand, rating, blocked } = point;
  const badge = blocked ? '<span class="point-badge point-blocked">В чёрном списке</span>' :
    action(rating ? img("settings-star.svg") + rating : "Оценить", "profile-point-rate",
      "point-badge " + (rating ? "point-rated" : "point-pending"), `data-point="${id}"${rating ? ` aria-label="Оценка ${rating} из 5. Изменить оценку"` : ""}`);
  return `<article class="card profile-point">
    ${img(brand + ".png", "point-brand")}
    <div class="point-address"><strong>${street}</strong><p>${number}</p></div>
    ${action(img("settings-dots.svg"), "profile-point-options", "icon-button point-options", `data-point="${id}" aria-label="Действия с адресом ${street}, ${number}"`)}
    ${badge}
  </article>`;
}

function renderProfilePointResults() {
  const results = view.querySelector(".profile-point-results");
  const query = profilePointQuery.trim().toLocaleLowerCase("ru");
  const points = profilePointData.filter(point => {
    const matchesTab = profilePointFilter === "Все точки" ||
      (profilePointFilter === "Чёрный список" ? point.blocked : !point.blocked && point.rating === null);
    return matchesTab && `${point.street} ${point.number}`.toLocaleLowerCase("ru").includes(query);
  });
  const selected = points.find(point => point.id === selectedProfilePoint);
  const emptyLabel = profilePointFilter === "Чёрный список" && !profilePointData.some(point => point.blocked) ?
    "Чёрный список пуст" : "Адреса не найдены";
  if (profilePointsOnMap) {
    results.innerHTML = `<div class="profile-points-map">
      ${img("settings-points-map.png", "points-map-light")}${img("settings-points-map-dark.png", "points-map-dark")}
      ${points.map(point => action(!point.blocked && point.rating ? point.rating : "", "profile-point-marker",
        "point-map-marker " + (point.blocked ? "point-blocked" : point.rating ? "point-rated" : "point-pending"),
        `style="--point-x:${point.x}%;--point-y:${point.y}%" data-point="${point.id}" aria-pressed="${point === selected}" aria-label="${point.street}, ${point.number}"`)).join("")}
      ${selected ? `<div class="point-map-card">${pointCard(selected)}</div>` : ""}
      ${points.length ? "" : `<p class="card empty point-map-card">${emptyLabel}</p>`}
    </div>`;
  } else {
    results.innerHTML = points.length ? points.map(pointCard).join("") : `<p class="empty">${emptyLabel}</p>`;
  }
  results.scrollTop = 0;
}

function profilePoints() {
  const blockedCount = profilePointData.filter(point => point.blocked).length;
  return `${settingsHeader("Мои точки", profilePointsBack, "profile-points-help")}<main class="profile-points-page" data-display="${profilePointsOnMap ? "map" : "list"}" data-blocked="${profilePointFilter === "Чёрный список"}">
    <div class="profile-point-controls">
      <div class="card jobs-tabs">${action("Карта", "profile-points-view", profilePointsOnMap ? "primary" : "", `data-mode="map" aria-pressed="${profilePointsOnMap}"`)}
      ${action("Список", "profile-points-view", profilePointsOnMap ? "" : "primary", `data-mode="list" aria-pressed="${!profilePointsOnMap}"`)}</div>
      <label class="profile-point-search">${img("settings-search.svg")}<input type="search" placeholder="Поиск по адресу" aria-label="Поиск по адресу" id="profile-points-search"></label>
      <div class="profile-point-filters">${profilePointFilters.map(label => action(label + (label === "Чёрный список" && blockedCount ?
        `<span class="point-count">${blockedCount}</span>` : ""), "profile-point-filter", "", `data-filter="${label}" aria-pressed="${profilePointFilter === label}"`)).join("")}</div>
    </div>
    <div class="profile-point-results" role="region" aria-label="${profilePointsOnMap ? "Карта магазинов" : "Список адресов"}" tabindex="0"></div>
    ${profilePointFilter === "Чёрный список" && blockedCount ? `<footer class="profile-points-footer">${action("Очистить чёрный список", "profile-points-clear", "secondary red")}</footer>` : ""}
  </main>`;
}

function showProfilePointRating(point) {
  showSheet(point.street + ", " + point.number, `<form id="profile-point-rating" data-point="${point.id}">
    <h3>Пожалуйста, оцени магазин</h3>
    <p>Поставь оценку от 1 до 5,<br>где 1 — очень плохо, а 5 — отлично.</p>
    ${profilePointRatings.map((label, index) => `<fieldset class="point-rating-field">
      <legend>${label}</legend><div class="point-rating-stars">
      ${Array.from({ length: 5 }, (_, star) => `<label>
        <input type="radio" name="rating-${index}" value="${star + 1}" aria-label="${star + 1} из 5"${index === 0 ? " required" : ""}${point.scores?.[index] === star + 1 || (!point.scores && index === 0 && point.rating === star + 1) ? " checked" : ""}>
        <span aria-hidden="true">☆</span>
      </label>`).join("")}</div></fieldset>`).join("")}
    <label class="point-rating-comment">Дополнительный комментарий<textarea name="comment" placeholder="Ваш комментарий"></textarea></label>
    <div class="point-rating-block"><strong>Чёрный список</strong>
      <label class="profile-theme"><input type="checkbox" name="blocked"${point.blocked ? " checked" : ""}>Не хочу получать заказы из этого магазина</label></div>
    <button class="primary" type="submit"${point.rating === null ? " disabled" : ""}>Отправить оценку</button>
  </form>`);
  sheetBody.querySelector("textarea").value = point.comment || "";
}

function profilePointsLearning() {
  return profilePage("Обучение", `<article class="card profile-article settings-learning">
    <h2>Мои точки</h2>
    <p>В «Моих точках» можно оставить обратную связь о магазинах, в которых ты уже забирал заказы. Оцени работу магазина, сборку, выдачу и отношение к курьерам.</p>
    <p>Если ты не хочешь получать заказы из конкретного магазина, добавь этот адрес в чёрный список.</p>
    <p>Открой «Настройки» → «Мои точки». Найди магазин по адресу в списке или выбери его на карте. Нажми «Оценить», чтобы поставить оценку и при желании оставить комментарий.</p>
  </article>`, "profile-points", false);
}

function profileConstructorLearning() {
  return profilePage("Обучение", `<article class="card profile-article settings-learning">
    <h2>Конструктор</h2>
    <p>Конструктор позволяет настроить параметры заказов под себя. Он работает в свободном режиме.</p>
    <p>Можно задать количество заказов и их общий вес в маршруте, вес одного заказа, расстояние до клиента и время до магазина.</p>
    <p>Открой «Настройки» → «Конструктор». Включи настройки заказов, задай лимиты и нажми «Сохранить». Чтобы вернуться к стандартным настройкам, выключи конструктор.</p>
  </article>`, "profile-constructor", false);
}

const ratingScore = 25;
const ratingLevels = [
  [80, "Доступ к слотам"], [70, "Автоназначение", "Вкладка Доступные"], [50, "Конструктор"],
  [40, "КЭФы"], [20, "Выход на линию"]
];
const ratingEvents = [
  ["Срыв заказа", -15], ["Отказ от заказа", -5], ["Успешно отработанный слот", 5], ["Наличие термокороба", 20]
];
const ratingDates = {
  "2025-08-13": [0, 1, 1, 2, 2, 3],
  "2025-08-14": [1, 2, 3],
  "2025-08-16": [2, 2, 3]
};
let ratingDay = Object.keys(ratingDates)[0];
let ratingPeriod = null;

const ratingAsset = (file, className = "") => img("rating/" + file, className);
const ratingStar = () => img("profile-tops.png", "rating-star");
const ratingBadge = (points, active = true) => `<span class="rating-points${active ? " rating-points-active" : ""}">${points}${ratingStar()}</span>`;

function ratingActivity(title, events, reportLink = false) {
  const heading = `<span>${title}</span>${ratingBadge(ratingScore)}`;
  return `<section class="card rating-activity${reportLink ? " rating-overview-activity" : ""}">
    ${reportLink ? `<h2>${action(heading, "profile-rating-history", "rating-activity-heading", 'aria-label="26 декабря. Открыть отчёт по рейтингу"')}</h2>` :
      `<h2 class="rating-activity-heading">${heading}</h2>`}
    <ul class="rating-events">${events.map(index => {
      const [label, delta] = ratingEvents[index];
      return `<li><span>${label}</span><b class="${delta > 0 ? "rating-gain" : "rating-loss"}">${delta > 0 ? "+ " : "− "}${Math.abs(delta)}</b></li>`;
    }).join("")}</ul>
  </section>`;
}

function profileRating() {
  const shortcut = (label, destination, artwork) => action(
    `<span>${label}${img("vacancy-chevron.svg", "vacancy-chevron vacancy-chevron-right")}</span>${artwork}`,
    destination, "card");
  return `${bar("Рейтинг курьера", "profile", false)}<main class="content courier-rating" aria-label="Сведения о рейтинге" tabindex="0">
    <section class="card profile-rating-header">
      ${ratingAsset("portrait.png", "profile-avatar")}
      <div><h2>Иван Иванов</h2>${action("Что влияет на рейтинг?", "profile-rating-help", "link")}</div>
      <div class="profile-rating-score"><strong>${ratingScore}${ratingStar()}</strong><span>Топсы</span></div>
    </section>
    <div class="profile-rating-shortcuts">
      ${shortcut("Топ Супергероев", "profile-leaders", ratingStar())}
      ${shortcut("Достижения", "profile-achievements", `<span class="rating-shortcut-medals">${[10, 50, 100].map(points => ratingAsset("medal-" + points + ".png")).join("")}</span>`)}
    </div>
    <section class="card profile-article rating-opportunities"><h2>Возможности</h2>
      <ol class="profile-rating-levels">${ratingLevels.map(([level, title, note]) => {
        const unlocked = ratingScore >= level;
        return `<li${unlocked ? ' class="profile-level-current"' : ""}>
          <span class="rating-node">${unlocked ? ratingAsset("check.svg") : ""}</span>
          <div class="rating-level-content">${ratingBadge(level, unlocked)}<div>${title}${note ? `<small>${note}</small>` : ""}</div>
          <span class="rating-level-icon" role="img" aria-label="${unlocked ? "Доступно" : "Закрыто"}">${ratingAsset(unlocked ? "check.svg" : "lock.svg")}</span></div>
        </li>`;
      }).join("")}</ol>
    </section>
    ${ratingActivity("26 декабря", [0, 1, 1, 1, 1, 2, 2, 2, 3], true)}
    ${action("Посмотреть полный расчёт", "profile-rating-history", "link rating-report-link")}
  </main>`;
}

function profileLeaders() {
  const leaders = [
    ["Константинопольский Константин", "44 444", 1], ["Васильев Виктор", "29 979", 2], ["Павлов Михаил", "9 540", 3],
    ["Уткин Пётр", "7 450", 4], ["Петров Василий", "6 546", 5], ["Анистратов Егор", "6 445", 6],
    ["Кубынин Евгений", "5 565", 7], ["Козлов Никита", "5 234", 8], ["Золотухин Илья", "4 554", 1],
    ["Петросян Евгений", "4 213", 9], ["Садчиков Максим", "3 227", 10]
  ];
  return profilePage("Топ Супергероев", `<section class="card profile-article rating-leaders"><h2>Больше всех заказов</h2>
    <ol>${leaders.map(([name, count, portrait], index) =>
      `<li><span class="rating-leader-avatar">${ratingAsset("leader-" + portrait + ".png")}<b>${index + 1}</b></span><span>${name}</span><strong>${count}</strong></li>`).join("")}</ol>
    </section>`, "profile-rating", false);
}

function profileAchievements() {
  const milestones = [400, 350, 300, 250, 200, 150, 100, 50, 10, 450, 500, 550, 600, 650, 700, 750,
    800, 850, 900, 950, 1000, 1100, 1500, 2000];
  return profilePage("Достижения", `<section class="card profile-article rating-achievements"><h2>Количество заказов</h2>
    <ul class="rating-medals">${milestones.map(points => `<li${points > 400 ? ' aria-label="Ещё не получено: ' + points + ' заказов"' : ""}>
      ${ratingAsset("medal-" + points + ".png", "rating-medal")}<span>${points.toLocaleString("ru-RU")}</span>
      ${points === 10 ? `<span class="rating-medal-bonus">+1 000 ${ratingAsset("go.svg")}</span>` : ""}
    </li>`).join("")}</ul></section>`, "profile-rating", false);
}

function profileRatingReport() {
  const dates = Object.keys(ratingDates);
  const selectedDates = ratingPeriod ? dates.filter(date => date >= ratingPeriod.from && date <= ratingPeriod.to) : [ratingDay];
  return `${bar("Отчёт <br>по рейтингу", "profile-rating", false)}<main class="rating-report">
    <div class="content rating-report-scroll">
      <section class="card history-dates">
        ${dates.map(date => action(historyDateLabel(date), "profile-rating-day", "secondary",
          `data-date="${date}" aria-pressed="${!ratingPeriod && date === ratingDay}"`)).join("")}
        ${action(img("jobs-schedule.svg"), "profile-rating-period", "secondary calendar-button", 'aria-label="Выбрать период"')}
        ${ratingPeriod ? `<p>${displayPeriodDate(ratingPeriod.from)} – ${displayPeriodDate(ratingPeriod.to)}</p>` : ""}
      </section>
      ${selectedDates.length ? selectedDates.map(date => ratingActivity(vacancyDateHeading.format(new Date(date)), ratingDates[date])).join("") :
        '<p class="empty">За этот период событий нет</p>'}
    </div>
    <footer class="rating-report-footer">${action("Назад", "profile-rating", "secondary red")}</footer>
  </main>`;
}

function profileRatingHelp() {
  return profilePage("Что влияет <br>на рейтинг?", `<article class="card profile-article rating-help">
    <h2>Как рассчитывается рейтинг</h2>
    <p>Рейтинг курьера измеряется в топсах. В отчёте видно, за какие события они начислены или списаны.</p>
    <p>В разделе «Возможности» можно посмотреть, сколько топсов нужно для выхода на линию, доступа к слотам и других функций.</p>
    <h3>За что начисляются топсы</h3>
    <p>В этом примере за успешно отработанный слот начисляется 5 топсов, а за наличие термокороба — 20.</p>
    <h3>За что списываются топсы</h3>
    <ol><li>Срыв заказа — 15 топсов.</li><li>Отказ от заказа — 5 топсов.</li></ol>
    <p>Чтобы проследить изменения за несколько дней, открой полный расчёт и выбери период через календарь.</p>
  </article>`, "profile-rating", false);
}

function profileMobile(back = "profile") {
  const request = (label, type) => action(`<strong>Оставить заявку на подключение</strong><small>${label}</small>`,
    "profile-mobile-request", "primary", `data-type="${type}"`);
  return `${bar("Мобильные услуги", back, false)}
    <main class="profile-mobile-page">
      <div class="profile-mobile-scroll">
        <article class="card profile-article profile-mobile-article">
          <h2>ТопGo × Билайн бизнес =<br>связь для работы по выгодным условиям!</h2>
          <p>Работаешь курьером и всегда на связи? Подключи мобильную связь <strong>от 400 ₽/мес.</strong></p>
          <div><h3>Выбирай подходящий тариф:</h3>
            <p><strong>400 ₽/мес</strong> — 20 ГБ и 600 минут.</p>
            <p><strong>500 ₽/мес</strong> — безлимитный интернет и 1 000 минут.</p>
            <p><strong>600 ₽/мес</strong> — безлимитный интернет и 1 800 минут.</p>
          </div>
          <div><h3>В каждом тарифе:</h3>
            <p>Безлимитные звонки на Билайн.</p>
            <p>Защита от спам-звонков.</p>
            <p>300 бесплатных токенов для нейросетей.</p>
          </div>
          <p class="profile-mobile-eligibility">Предложение доступно самозанятым, ИП и юридическим лицам</p>
          <p>Оставь заявку — специалист Билайн свяжется с тобой, расскажет подробнее и поможет подобрать подходящий тариф.</p>
          <span class="profile-mobile-price">От 400 ₽/мес.</span>
        </article>
      </div>
      <footer class="profile-mobile-actions">${request("как самозанятый", "самозанятый")}${request("как физ. лицо", "физическое лицо")}</footer>
    </main>`;
}

let selfTaxId = "";
let selfConsent = false;
let selfCheckState = "form";
let selfCheckTimer;

function resetSelfCheck() {
  clearTimeout(selfCheckTimer);
  selfTaxId = "";
  selfConsent = false;
  selfCheckState = "form";
}

function profileSelfEmployment() {
  const checked = selfCheckState === "success";
  return profilePage("Самозанятость", `<section class="card self-entry">
    <label class="profile-theme self-toggle"><input type="checkbox" id="self-employment-switch" ${checked ? "checked" : ""}><span>Я самозанятый</span></label>
    ${checked ? action("Проверка ИНН пройдена", "profile-self-check", "link") : action("Я не самозанятый, но хочу им стать", "profile-self-start", "secondary self-outline")}
    ${action("Почему круто быть самозанятым", "profile-self-article", "link")}
  </section>`);
}

function profileSelfArticle() {
  return profilePage("Самозанятость", `<article class="card profile-article">
    <h2>Почему круто быть самозанятым</h2>
    <p>Самозанятость позволяет официально получать оплату за доставки и следить за начислениями в приложении.</p>
    <ol><li>Оформи статус самозанятого.</li><li>Подключи профиль к ТопGo.</li><li>Проверяй начисления и выплаты в разделе «Баланс».</li></ol>
    ${img("profile-self-art.png", "profile-self-art")}
  </article>${route === "profile-self-start" ? action("Перейти к проверке ИНН", "profile-self-check") : ""}`, "profile-self", false);
}

function profileSelfCheck() {
  const editable = selfCheckState === "form";
  const pending = selfCheckState === "pending";
  return profilePage("Самозанятость", `<form id="self-check-form" class="card self-check">
    ${editable ? "" : '<p>Укажи свой ИНН для проверки самозанятости</p>'}
    <label class="self-inn"><span>ИНН</span><input id="self-inn" name="inn" type="text" inputmode="numeric" pattern="[0-9]{12}" maxlength="12" placeholder="ИНН" aria-describedby="self-inn-help" autocomplete="off" required ${editable ? "" : "disabled"}></label>
    ${editable ? `<p id="self-inn-help">Для проверки статуса самозанятого необходимо ввести ИНН</p>
      ${action("Условия работы с самозанятыми", "self-terms", "secondary self-outline")}
      <label class="self-consent"><input type="checkbox" id="self-consent" required ${selfConsent ? "checked" : ""}>С условиями ознакомлен и согласен</label>
      <button class="primary" id="self-check-submit" type="submit" disabled>Пройти проверку</button>` :
      `<div id="self-inn-help" class="self-check-result ${pending ? "self-check-pending" : "self-check-success"}" role="status">
        ${img(pending ? "training-timer.png" : "profile-self-check.png")}
        <p>${pending ? "Твой ИНН на проверке.<br>Подожди, пожалуйста.<br>Это займёт несколько минут." : "Проверка ИНН пройдена!"}</p></div>`}
  </form>`, "profile-self");
}

function updateSelfCheckForm() {
  const submit = view.querySelector("#self-check-submit");
  if (submit) submit.disabled = !/^[0-9]{12}$/.test(selfTaxId) || !selfConsent;
}

const personalMenu = [
  ["profile-personal-info", "Личные данные", "person"],
  ["profile-payment", "Платежные данные", "money"],
  ["profile-equipment", "Арсенал курьера", "gear"],
  ["profile-transport", "Транспорт", "car"]
];
const transportTypes = { bicycle: "Велосипед", electric: "Электровелосипед", car: "Автомобиль" };
let transportType = "";
let personalReviewPending = false;
let paymentUpdate = "";
const personalValues = new Map(Object.entries({
  surname: "Иванов", firstName: "Иван", patronymic: "Иванович",
  email: "courier@example.com", citizenship: "РФ"
}));
const personalPhotos = new Map();
const personalDocuments = [
  ["passport-photo", "Фото паспорта", "Загрузить фото паспорта"],
  ["registration-photo", "Фото прописки", "Загрузить фото прописки"],
  ["selfie", "Селфи", "Сделать селфи", "user"]
];

function personalScreen(title, body, back = "profile-personal") {
  return `${bar(title, back, false)}<main class="content personal-page">${body}</main>${dock()}`;
}

function profilePersonal() {
  return personalScreen("Персональные данные", profileGroup(personalMenu.map(([target, title, icon]) =>
    profileRow(title, target, "personal-" + icon + ".svg"))), "profile");
}

function personalField(key, title, type = "text", required = true, options = [], locked = false) {
  const attrs = `name="${key}" aria-label="${title}"${required ? " required" : ""}${locked ? " disabled" : ""}`;
  const control = type === "select" ?
    `<select ${attrs}><option value="">${title}</option>${options.map(option => `<option>${option}</option>`).join("")}</select>` :
    `<input ${attrs} type="${type === "numeric" ? "text" : type}"${type === "numeric" ? ' inputmode="numeric"' : ""}${type === "date" ? "" : ` placeholder="${title}"`}>`;
  return `<label class="personal-field"><span>${title}</span>${control}</label>`;
}

function personalUpload([key, caption, upload, camera], locked = false) {
  if (personalPhotos.has(key)) {
    return `<figure class="personal-upload-preview">
      <figcaption>${caption}</figcaption>
      <img src="${personalPhotos.get(key)}" alt="${caption}">
      ${locked ? "" : action(img("close.svg"), "personal-photo-remove", "icon-button", `data-photo="${key}" aria-label="Удалить: ${caption}"`)}
    </figure>`;
  }
  return `<label class="personal-upload secondary red">${img("personal-camera.svg")}<span>${upload}</span>
    <input type="file" accept="image/*" name="${key}" data-personal-photo aria-label="${upload}"${camera ? ` capture="${camera}"` : ""}${locked ? " disabled" : ""}>
  </label>`;
}

function personalForm(section, body, options = {}) {
  const { title, button = "Сохранить данные", requiredPhotos = [], pending = false } = options;
  return `<form class="card personal-form" data-personal-form="${section}" data-required-photos="${requiredPhotos.join(" ")}"${pending ? ' data-pending="true"' : ""}>
    ${title ? `<h2>${title}</h2>` : ""}${body}
    <button class="primary personal-submit" type="submit" disabled>${button}</button>
  </form>`;
}

function profilePersonalInfo(back = "profile-personal") {
  const fields = [
    ["surname", "Фамилия", "text", false, [], true], ["firstName", "Имя", "text", false, [], true],
    ["patronymic", "Отчество", "text", false, [], true], ["email", "Email", "email", false, [], true],
    ["citizenship", "Гражданство", "select", true, ["РФ", "Беларусь", "Казахстан", "Кыргызстан", "Другое"]],
    ["passportSeries", "Серия паспорта", "numeric"], ["passportNumber", "Номер паспорта", "numeric"],
    ["birthday", "Дата рождения", "date"], ["gender", "Пол", "select", true, ["Мужской", "Женский"]]
  ];
  const body = fields.map(([key, title, type, required, choices, locked]) =>
    personalField(key, title, type, required, choices, locked || personalReviewPending)).join("") +
    `<div class="personal-uploads">${personalDocuments.map(photo => personalUpload(photo, personalReviewPending)).join("")}</div>`;
  return personalScreen("Личные данные", `${personalReviewPending ?
    `<section class="personal-review"><span>${img("personal-review.png")}</span><p>Твои данные на проверке.<br>Как только проверка завершится, ты сможешь получать заказы и откликаться на вакансии.</p></section>` : ""}
    ${personalForm("identity", body, { button: "Отправить на проверку", requiredPhotos: personalDocuments.map(([key]) => key), pending: personalReviewPending })}`, back);
}

function profilePayment() {
  const body = [
    ["taxId", "ИНН (необязательно)", "numeric", false], ["bankAccount", "Расчётный счёт", "numeric"],
    ["bankCode", "БИК", "numeric"], ["cardNumber", "Номер карты", "numeric"], ["cardholder", "ФИО держателя карты"]
  ].map(field => personalField(...field)).join("") +
    `<div class="personal-uploads">${personalUpload(["bank-card", "Фото карты", "Загрузить фото карты"])}
      ${personalUpload(["bank-details", "Фото реквизитов", "Загрузить фото реквизитов"])}</div>
    ${paymentUpdate ? `<label class="personal-field has-value"><span>Последнее обновление данных</span><input value="${paymentUpdate}" disabled></label>` : ""}`;
  return personalScreen("Платежные данные", personalForm("payment", body));
}

function profileEquipment() {
  const medical = personalForm("medical", personalField("medicalNumber", "Номер медкнижки") +
    personalField("medicalExpiry", "Дата окончания", "date") +
    `<div class="personal-uploads">${personalUpload(["medical-front", "Фото медкнижки", "Загрузить фото"])}
      ${personalUpload(["medical-back", "Дополнительное фото медкнижки", "Загрузить фото"])}</div>
    <label class="personal-check"><input name="vaccinated" type="checkbox">Вакцинация</label>`,
    { title: "Медицинская книжка" });
  const issued = [["курток", 6], ["поло", 12], ["плащей", 2], ["шапок", 1]];
  const gear = personalForm("gear", action("Хочу сумку", "personal-bag-request", "secondary red") +
    `<dl class="personal-issued">${issued.map(([label, count]) => `<div><dt>Количество ${label}</dt><dd>${count} шт.</dd></div>`).join("")}</dl>
    <div class="personal-uploads">${personalUpload(["uniform", "Фото с формой", "Загрузить фото с формой"])}</div>`,
    { title: "Выданные вещи", requiredPhotos: ["uniform"] });
  return personalScreen("Арсенал курьера", medical + gear);
}

function profileTransport() {
  const request = route === "profile-transport-request";
  const title = request ? "Какой вид транспорта ты хочешь получить в T-GO?" : "Укажи свой вид транспорта";
  return personalScreen("Транспорт", `<form class="card personal-form personal-transport-choice" data-personal-form="${request ? "transport-request" : "transport-choice"}">
    <fieldset><legend>${title}</legend>
      ${Object.entries(transportTypes).map(([key, label]) => `<label class="personal-check"><input name="transport-choice" type="radio" value="${key}" required>${label}</label>`).join("")}
    </fieldset>
    <button class="primary personal-submit" type="submit" disabled>Выбрать</button>
    ${request ? "" : `<div class="personal-transport-request">
      <p>Если у тебя нет своего транспорта, но есть навыки и специальные документы для вождения, ты можешь запросить транспорт у нас в компании.</p>
      ${action("Хочу транспорт", "profile-transport-request", "secondary red")}
    </div>`}
  </form>`, request ? "profile-transport" : "profile-personal");
}

function profileTransportDetails() {
  if (transportType !== "car") {
    const title = transportTypes[transportType];
    const label = transportType === "electric" ? "Фото электровелосипеда" : "Фото велосипеда";
    return personalScreen(title, personalForm("bike", `<div class="personal-uploads">
      ${personalUpload([transportType + "-photo", label, "Загрузить фото"])}</div>`,
      { title: "Общее", requiredPhotos: [transportType + "-photo"] }), "profile-transport");
  }
  const main = personalForm("car", [
    ["carMake", "Марка машины"], ["carModel", "Модель"], ["carPlate", "Госномер"],
    ["carColor", "Цвет (необязательно)", "select", false, ["Белый", "Чёрный", "Серый", "Синий", "Красный", "Другой"]]
  ].map(field => personalField(...field)).join(""), { title: "Общее" });
  const documents = personalForm("car-documents", personalField("registrationNumber", "СТС") +
    `<div class="personal-uploads">${personalUpload(["car-registration-front", "Фото СТС", "Загрузить фото СТС"])}
    ${personalUpload(["car-registration-back", "Обратная сторона СТС", "Загрузить фото СТС"])}</div>` +
    personalField("licenseNumber", "Права") +
    `<div class="personal-uploads">${personalUpload(["car-license", "Фото прав", "Загрузить фото прав"])}</div>`,
    { title: "Документы", requiredPhotos: ["car-registration-front", "car-registration-back", "car-license"] });
  const fuel = `<section class="card personal-form">
    <h2>Топливо</h2>${personalField("fuelCardNumber", "Номер топливной карты", "numeric", false)}
    ${action("Перейти к топливу", "profile-fuel-from-car", "secondary red")}
  </section>`;
  const dimensions = personalForm("car-size", [
    ["carVolume", "Кубатура"], ["carLength", "Допустимая длина посылки"],
    ["carWidth", "Допустимая ширина посылки"], ["carHeight", "Допустимая высота посылки"]
  ].map(([key, label]) => personalField(key, label, "numeric")).join(""), { title: "Габариты" });
  return personalScreen("Автомобиль", main + documents + fuel + dimensions, "profile-transport");
}

function updatePersonalControls() {
  for (const form of view.querySelectorAll("form[data-personal-form]")) {
    const requiredPhotos = form.dataset.requiredPhotos?.split(" ").filter(Boolean) || [];
    form.querySelector(".personal-submit").disabled = !!form.dataset.pending ||
      !form.checkValidity() || requiredPhotos.some(key => !personalPhotos.has(key));
  }
}

function renderPersonalState() {
  for (const control of view.querySelectorAll(".personal-field :is(input, select)[name], .personal-check input[type=checkbox]")) {
    const value = personalValues.get(control.name);
    if (control.type === "checkbox") control.checked = value === true;
    else {
      control.value = value || "";
      control.closest(".personal-field").classList.toggle("has-value", !!control.value);
    }
  }
  const selected = view.querySelector(`.personal-transport-choice:not([data-personal-form="transport-request"]) input[value="${transportType}"]`);
  if (selected) {
    selected.checked = true;
    selected.form.querySelector(".personal-transport-request").hidden = true;
  }
  updatePersonalControls();
}

function setPersonalPhoto(key, next) {
  const previous = personalPhotos.get(key);
  if (previous) URL.revokeObjectURL(previous);
  if (next) personalPhotos.set(key, URL.createObjectURL(next));
  else personalPhotos.delete(key);
}

function refreshPersonalPhotos() {
  const scrollTop = view.querySelector(".personal-page").scrollTop;
  navigate(route, false);
  view.querySelector(".personal-page").scrollTop = scrollTop;
}

const financeCategories = ["Удержания", "Начисления за доставки", "Топливо", "Бонусы", "Вывод средств", "Начисления по бирже"];
const financeWeeklyChart = [
  ["22.12", 30, 45], ["23.12", 100, 10], ["24.12", 76, 44], ["25.12", 88, 10],
  ["26.12", 100, 80], ["27.12", 16, 44], ["28.12", 68, 87]
];
const financeMonthlyChart = [
  [42, 19], [64, 34], [48, 23], [74, 47], [65, 36], [38, 22], [28, 14],
  [55, 39], [72, 43], [58, 28], [80, 52], [88, 59], [44, 30], [33, 18],
  [61, 42], [67, 55], [54, 35], [77, 50], [91, 61], [47, 29], [34, 20],
  [30, 45], [100, 10], [76, 44], [88, 10], [100, 80], [16, 44], [68, 87],
  [59, 39], [81, 52]
].map(([delivery, jobs], index) => [index % 2 === 0 ? index + 1 : "", delivery, jobs]);
const financeYearlyChart = [
  ["Янв", 46, 26], ["Фев", 45, 37], ["Мар", 58, 38], ["Апр", 51, 42],
  ["Май", 64, 51], ["Июн", 73, 52], ["Июл", 68, 49], ["Авг", 81, 57],
  ["Сен", 75, 58], ["Окт", 83, 68], ["Ноя", 88, 66], ["Дек", 100, 78]
];
const financeCharts = {
  "Неделя": { points: financeWeeklyChart, label: "по дням недели", className: "" },
  "Месяц": { points: financeMonthlyChart, label: "по дням месяца с 1-го по 30-е", className: " profile-finance-daily" },
  "Год": { points: financeYearlyChart, label: "по месяцам с января по декабрь", className: " profile-finance-monthly" }
};
const financeSeries = [
  { key: "delivery", title: "ТопGo Доставка", total: "15 894 ₽" },
  { key: "jobs", title: "Биржа вакансий", total: "5 430 ₽" }
];
const financeDeliveryEntries = [
  ["1205707997", 510], ["06435916–0639–1", 177], ["35dsgd6857_65", 895], ["1205387303", 444],
  ["1205360561", 444], ["573918208", 1222], ["1205714444", 222], ["1205715894", 217],
  ["1244715894", 365], ["1205444894", 170]
].map(([id, amount]) => ({ id, amount, category: "Начисления за доставки", label: "Начисление за доставку" }));
const profileFinanceEntries = [
  { label: "Начисление за доставку", amount: 4666, category: "Начисления за доставки", day: "2025-12-26", grouped: true },
  { id: "1205714444", label: "Начисление за доставку", amount: 1588, category: "Начисления за доставки", day: "2025-12-26" },
  { id: "1205715894", label: "Повышенный спрос", amount: 17, category: "Бонусы", day: "2025-12-26" },
  { id: "1244715894", label: "Повышенный спрос", amount: 44, category: "Бонусы", day: "2025-12-26" },
  { id: "573918208", label: "Начисление за доставку", amount: 4537, category: "Начисления за доставки", day: "2025-12-26" },
  { id: "64557_65", label: "Опоздание по заказу", amount: -30, category: "Удержания", day: "2025-12-25" },
  { id: "j-4200", label: "Смена на бирже", amount: 4200, category: "Начисления по бирже", day: "2025-12-25" },
  { id: "f-1989", label: "Заправка", amount: -1989, category: "Топливо", day: "2025-12-24" },
  { id: "p-2000", label: "Вывод на карту", amount: -2000, category: "Вывод средств", day: "2025-12-24" }
];
const financeSigned = amount => (amount < 0 ? "− " : "+ ") + profileRubles(Math.abs(amount));
const financeDays = ["2025-12-26", "2025-12-25", "2025-12-24"];

function financeRecord(entry, index, inLedger = false) {
  const subtitle = entry.category === "Начисления по бирже" ? "Биржа вакансий" : "ТопGo Доставка";
  return action(`<span>${inLedger ? entry.id : entry.label + `<small>${subtitle}</small>`}</span>
    <b class="${entry.amount < 0 ? "history-negative" : "history-positive"}">${financeSigned(entry.amount)}</b>
    ${img("vacancy-chevron.svg", "vacancy-chevron vacancy-chevron-right")}`,
    "profile-finance-entry", "profile-record finance-record", `data-index="${index}"`);
}

function financeLedgerEntries() {
  const days = financePeriod ? financeDays.filter(day => day >= financePeriod.from && day <= financePeriod.to) : [financeDay];
  return days.flatMap(day => financeCategory === "Начисления за доставки" && day === financeDays[0] ?
    financeDeliveryEntries.map(entry => ({ ...entry, day })) :
    profileFinanceEntries.filter(entry => entry.day === day && entry.category === financeCategory));
}

function financeLedger() {
  const entries = financeLedgerEntries();
  const total = entries.reduce((sum, entry) => sum + entry.amount, 0);
  const title = financeCategory === "Начисления за доставки" ? "Начисления за доставку" : financeCategory;
  return profilePage(title, `<section class="card history-dates">
    ${financeDays.map(day => action(historyDateLabel(day), "profile-finance-day", "secondary",
      `data-date="${day}" aria-pressed="${!financePeriod && financeDay === day}"`)).join("")}
    ${action(img("jobs-schedule.svg"), "profile-finance-period", "secondary calendar-button", 'aria-label="Выбрать период"')}
    ${financePeriod ? `<p>${displayPeriodDate(financePeriod.from)} – ${displayPeriodDate(financePeriod.to)}</p>` : ""}
    </section>
    <section class="card history-results finance-ledger-results">
      <h2 class="history-result-heading"><span>${financeCategory === "Начисления за доставки" ? "Начисление за доставку" : financeCategory}</span><b class="${total < 0 ? "history-negative" : "history-positive"}">${profileRubles(total)}</b></h2>
      ${entries.length ? entries.map((entry, index) => financeRecord(entry, index, true)).join("") : '<p class="empty">За этот период операций нет</p>'}
    </section>`, financeOrigin, false);
}

function financeOperation() {
  const entry = financeEntry;
  const delivery = entry.category === "Начисления за доставки" || entry.category === "Удержания";
  const service = entry.category === "Начисления по бирже" ? "Биржа вакансий" : "ТопGo Доставка";
  const displayAmount = entry.category === "Удержания" ? 895 : entry.amount;
  const summary = delivery ? "Почта РФ" : entry.label;
  const date = displayPeriodDate(entry.day);
  const numberLabel = delivery ? "Номер заказа" : "Номер операции";
  const copy = action(img("finance-copy.svg"), "profile-finance-copy", "icon-button", `aria-label="Скопировать ${numberLabel.toLowerCase()}"`);
  return `${bar("Детали операции", financeDetailOrigin, false)}<main class="finance-operation">
    <div class="finance-operation-scroll">
      <section class="finance-operation-intro">
        <p>${date} · 12:44</p>
        ${img(delivery ? "finance-post-logo.png" : "coin.svg", "finance-operation-brand")}
        <p class="fuel-muted">${summary}</p>
        <h2>${displayAmount < 0 ? "− " : ""}${profileRubles(Math.abs(displayAmount))}</h2>
        <div class="finance-operation-tools">
          ${action(img("finance-dispute.svg") + "<span>Оспорить корректировку</span>", "profile-finance-dispute", "")}
          ${action(img("finance-chat.svg") + "<span>Задать вопрос в чат</span>", "support", "")}
        </div>
      </section>
      <dl class="card finance-operation-values">
        <div><dt>${displayAmount < 0 ? "Кошелёк списания:" : "Кошелёк зачисления:"}</dt><dd class="history-negative">${service}</dd></div>
        <div><dt>${numberLabel}:</dt><dd class="finance-operation-number"><span>${entry.id}</span>${copy}</dd></div>
        ${delivery ? '<div><dt>Адрес доставки:</dt><dd>Пр-кт Луначарского, д. 8/2, кв. 398</dd></div>' : ""}
        <div><dt>${delivery ? "Начисление за заказ:<small>Стоимость самого заказа</small>" : "Сумма операции:"}</dt><dd>${financeSigned(displayAmount)}</dd></div>
        ${delivery ? '<div><dt>Корректировка:<small>Бонус за клиента</small></dt><dd>+ 30 ₽</dd></div><div><dt>Корректировка:<small>Опоздание по заказу</small></dt><dd class="history-negative">− 30 ₽</dd></div>' : ""}
      </dl>
    </div>
    <footer class="finance-operation-footer">${action("Назад", financeDetailOrigin)}</footer>
  </main>`;
}

function profileFinance() {
  const chart = financeCharts[profileFinanceRange];
  const visibleSeries = financeSeries.filter(({ key }) => !profileFinanceSeries || profileFinanceSeries.has(key));
  const chartLabel = visibleSeries.length ?
    `Начисления ${chart.label}. ${visibleSeries.map(({ title }) => title).join(", ")}` : "Выбери серию для графика";
  const records = financeDays.map(day => {
    const entries = profileFinanceEntries.filter(entry => entry.day === day &&
      (!profileFinanceFilter || entry.category === profileFinanceFilter));
    if (!entries.length) return "";
    const total = entries.reduce((sum, entry) => sum + entry.amount, 0);
    const totalClass = total < 0 ? "history-negative" : total > 0 ? "history-positive" : "";
    return `<section class="card profile-article profile-finance-records">
      <h2><span>${vacancyDateHeading.format(new Date(day))}</span><b class="${totalClass}">${total ? financeSigned(total) : profileRubles(0)}</b></h2>
      <div class="profile-records">${entries.map(entry => financeRecord(entry, profileFinanceEntries.indexOf(entry))).join("")}</div>
    </section>`;
  }).join("");
  return profilePage("Финансы", `
    <div class="profile-finance-balances">${[["delivery", "ТопGo Доставка"], ["jobs", "Биржа вакансий"]].map(([key, title]) =>
      `<section class="card profile-finance-balance">
        ${img("profile-wallet-" + key + ".svg")}
        <div><p>Баланс ${title}:</p><strong>${profileRubles(profileBalances[key])}</strong></div>
        ${action("Вывести", "profile-withdraw", "primary", `data-account="${key}"`)}</section>`).join("")}</div>
    <div class="card jobs-tabs profile-finance-tabs">${financeRanges.map(label =>
      action(label, "profile-finance-range", label === profileFinanceRange ? "primary" : "", `data-range="${label}" aria-pressed="${label === profileFinanceRange}"`)).join("")}</div>
    <section class="card profile-article">
      <div class="profile-finance-legend" role="group" aria-label="Серии графика">${financeSeries.map(({ key, title, total }) =>
        action(`<span>${title}</span><strong>${total}</strong>`, "profile-finance-series", "",
          `data-series="${key}" data-visible="${profileFinanceSeries?.has(key) ?? true}" aria-label="${title}" aria-pressed="${profileFinanceSeries?.has(key) ?? false}"`)).join("")}</div>
      <div class="profile-finance-chart${chart.className}" role="img" aria-label="${chartLabel}">
        ${visibleSeries.length ? chart.points.map(([label, delivery, jobs]) => {
          const heights = { delivery, jobs };
          return `<div><div class="profile-finance-bars">${visibleSeries.map(({ key }) =>
            `<i class="finance-bar-${key}" style="--column-height:${heights[key]}%"></i>`).join("")}</div><small>${label}</small></div>`;
        }).join("") : `<div class="profile-finance-chart-empty">${chartLabel}</div>`}
      </div>
      <div class="profile-finance-filters">${financeCategories.map(category => action(category, "profile-finance-category", "secondary",
        `data-category="${category}" aria-pressed="${profileFinanceFilter === category}"`)).join("")}</div>
    </section>
    <div class="profile-finance-feed" aria-live="polite">${records || '<p class="empty">В этой категории пока нет операций</p>'}</div>
  `, route === "transactions" ? "home" : "profile", false);
}

const profileHistoryPages = {
  "profile-history-shifts": "История смен",
  "profile-history-orders": "История заказов",
  "profile-history-canceled": "Отменённые заказы",
  "profile-history-payouts": "Заявки на вывод"
};

function profileHistory() {
  return profilePage("История", profileGroup(Object.entries(profileHistoryPages).map(([page, title], index) =>
    profileRow(title, page, ["profile-history.svg", "profile-orders.svg", "profile-canceled.svg", "profile-payout.svg"][index]))));
}

function historyMatchesDate(date, singleDate) {
  const period = historyPeriods[route];
  if (period) return date >= period.from && date <= period.to;
  return !singleDate || date === (historyDays[route] || historyDatePresets(route)[0]);
}

function historyDateBar() {
  const presets = historyDatePresets(route);
  const selected = historyDays[route] || presets[0];
  if (!presets.includes(selected)) presets[0] = selected;
  const period = historyPeriods[route];
  return `<section class="card history-dates">
    ${presets.map(day => action(historyDateLabel(day), "profile-history-date", "secondary",
      `data-date="${day}" aria-pressed="${!period && day === selected}"`)).join("")}
    ${action(img("jobs-schedule.svg"), "profile-history-period", "secondary calendar-button", 'aria-label="Выбрать период"')}
    ${period ? `<p>${displayPeriodDate(period.from)} – ${displayPeriodDate(period.to)} ${action("Сбросить", "profile-history-period-clear", "link")}</p>` : ""}
  </section>`;
}

function historyServiceTabs() {
  return `<div class="line-tabs history-service-tabs" aria-label="Сервис">${historyServices.map(label =>
    action(label, "profile-history-filter", "", `data-filter="${label}" aria-pressed="${label === historyTabs[route]}"`)).join("")}</div>`;
}

function orderHistoryContent(canceled) {
  const orderState = canceled ? "skipped" : "done";
  const demo = canceled ? [["1205444894", 2000], ["1205444895", 786], ["875654909_7665", 358],
    ["978655646", 864], ["53479897767", 333], ["1205444896", 145]] :
    [["875654909_7665", 358], ["978655646", 864], ["53479897767", 333], ["1205444894", 2000]];
  const recorded = orders.filter(order => order.state === orderState).map(order =>
    ({ id: order.id, address: canceled ? order.pickup : order.drop, amount: order.price, date: historyDatePresets(route)[0] }));
  const dates = historyDatePresets(route);
  const samples = dates.flatMap((date, index) => (index ? demo.slice(index, index + 2) : demo)
    .map(([id, amount]) => ({ id: index ? id + "-" + index : id, amount, address: "Пр-кт Луначарского 73/2", date })));
  const rows = [...recorded, ...samples].filter(record => historyMatchesDate(record.date, true));
  return historyDateBar() + `<section class="card history-results">
    <h2 class="history-result-heading"><span>${canceled ? "Отменено заказов:" : "Выполнено заказов:"}</span><b>${rows.length}</b></h2>
    ${rows.length ? rows.map(record => `<div class="history-row">
      <span>${record.id}<small>${record.address}</small></span><b class="${canceled ? "history-negative" : "history-positive"}">${profileRubles(record.amount)}</b>
    </div>`).join("") : '<p class="empty">За этот период заказов нет</p>'}
  </section>`;
}

function payoutHistoryContent() {
  const selected = historyTabs[route];
  const statuses = ["Одобрено", "Оплачено", "Одобрено", "Оплачено", "Ошибка", "Оплачено", "Оплачено"];
  const amounts = [3060, 2000, 2000, 7650, 7650, 4000, 4000];
  const demos = amounts.map((amount, index) => ({
    amount, service: selected, date: "2026-04-16", time: "18:44", status: statuses[index],
    note: index === 5 ? "Некорректная заявка" : index === 6 ? "Отказ от банка" : ""
  }));
  const rows = [...profilePayouts, ...demos].filter(record => record.service === selected && historyMatchesDate(record.date, true));
  return historyServiceTabs() + historyDateBar() + `<section class="card history-results">
    ${rows.length ? rows.map(record => `<div class="history-row">
      <span>${displayPeriodDate(record.date)} · ${record.time}
        <small class="${record.status === "Ошибка" ? "history-negative" : record.status === "Оплачено" ? "history-positive" : ""}">${record.status}</small>
        ${record.note ? `<small>${record.note}</small>` : ""}
      </span>
      <b class="history-negative">− ${profileRubles(record.amount)}</b>
    </div>`).join("") : '<p class="empty">За этот период заявок нет</p>'}
  </section>`;
}

function shiftHistoryContent() {
  const selected = historyTabs[route];
  const market = selected === historyServices[0];
  const samples = (market ? [false, false, true, true, true, true, true, false, false] :
    [true, false, false, true, true, true, true, false, false]).map((done, index) =>
      ({ date: "2026-04-16", time: "10:44–14:44", done, zone: index === (market ? 4 : 5) ? "Рыбацкое 1" : "" }));
  const recorded = market ? bookedShifts.map(([, date, time]) =>
    ({ date: date.split(".").reverse().join("-"), time, done: true, zone: "" })) : [];
  const rows = [...recorded, ...samples].filter(record => historyMatchesDate(record.date, false));
  const period = historyPeriods[route];
  return historyServiceTabs() + `${period ?
    `<div class="history-selected-period">${displayPeriodDate(period.from)} – ${displayPeriodDate(period.to)} ${action("Сбросить", "profile-history-period-clear", "link")}</div>` : ""}
    <section class="card history-results history-shifts">
      ${rows.length ? rows.map(record => `${record.zone ? `<span class="history-zone">${record.zone}</span>` : ""}<div class="history-row">
        <span>${displayPeriodDate(record.date)} · ${record.time}</span>
        <span class="history-shift-state ${record.done ? "history-shift-done" : "history-shift-missed"}" role="img" aria-label="${record.done ? "Смена завершена" : "Смена отменена"}">
          ${img(record.done ? "history-shift-check.svg" : "history-shift-cross.svg")}
        </span></div>`).join("") : '<p class="empty">За этот период смен нет</p>'}
    </section>`;
}

function profileHistoryDetails() {
  const isShifts = route === "profile-history-shifts";
  const content = isShifts ? shiftHistoryContent() :
    route === "profile-history-payouts" ? payoutHistoryContent() : orderHistoryContent(route === "profile-history-canceled");
  const header = bar(profileHistoryPages[route], "profile-history", false);
  return `${isShifts ? header.replace("</header>", action(img("jobs-schedule.svg"), "profile-history-period", "icon-button history-period-header", 'aria-label="Выбрать период"') + "</header>") : header}
    <main class="content profile-history-detail">${content}</main>${dock()}`;
}

const fuelProducts = [
  ["АИ-95 G-95", 62.58], ["ДТ ПРЕМИУМ", 70.92], ["АИ-92", 56.33], ["АИ-95", 60.88], ["ДТ", 69.42]
];
const fuelStationName = "«Газпромнефть-Региональные продажи» ИНН 4703105075";
const fuelStationAddress = "просп. Обуховской Обороны, 303, Санкт-Петербург, Россия, 192076";
const fuelLiters = (amount, price) => (amount / price).toFixed(1);
let fuelBalance = 3000;
let fuelPaymentTimer;
let fuelPaymentState = "idle";
const fuelTransactions = Array.from({ length: 7 }, (_, index) =>
  ({ liters: "8.49", oldPrice: "499.72 ₽", total: "474.72 ₽", canceled: index < 3, month: "дек.", day: "15" }));

function fuelPage(title, body, back, footer = "") {
  return `${bar(title, back, false)}<main class="fuel-page">
    <div class="fuel-scroll">${body}</div>
    ${footer ? `<footer class="fuel-footer">${footer}</footer>` : ""}
  </main>`;
}

function fuelMetrics(leftLabel, leftValue, rightLabel, rightValue) {
  return `<div class="fuel-metrics">
    <div class="card"><span>${leftLabel}</span><strong>${leftValue}</strong></div>
    <div class="card"><span>${rightLabel}</span><strong>${rightValue}</strong></div>
  </div>`;
}

function fuelTransactionList(records, title = "") {
  return `<section class="card fuel-transactions">${title ? `<h2>${title}</h2>` : ""}
    ${records.map(record => `<div class="fuel-transaction">
      <span class="fuel-station-icon">${img("fuel-station-icon.svg")}</span>
      <span><span class="fuel-muted">${record.liters} л</span><strong${record.oldPrice ? ' class="fuel-old-price"' : ""}>${record.oldPrice || record.total}</strong></span>
      <span><span class="${record.canceled ? "fuel-canceled" : "fuel-debited"}">${record.canceled ? "Отмена" : "Списание"}</span><strong>${record.total}</strong></span>
      <span class="fuel-transaction-date"><small>${record.month}</small><strong>${record.day}</strong></span>
    </div>`).join("")}
  </section>`;
}

function profileFuel(back = "profile") {
  return fuelPage("Топливо", `<div class="content fuel-overview">
    <p class="fuel-card-number">300****022</p>
    ${fuelMetrics("Скидка:", "5%", "Баланс:", profileRubles(fuelBalance))}
    ${action("Заправиться", "profile-fuel-map")}
    ${fuelTransactionList(fuelTransactions.slice(0, 3), "Последние транзакции")}
  </div>`, back, action("Все транзакции", "profile-fuel-history", "secondary red"));
}

function profileFuelHistory() {
  return fuelPage("Транзакции", `<div class="content">${fuelTransactionList(fuelTransactions)}</div>`, "profile-fuel", action("Назад", "profile-fuel", "secondary red"));
}

function profileFuelMapView(station = false) {
  return `<div class="profile-fuel-map${station ? " profile-fuel-map-station" : ""}">
    ${img("profile-fuel-map.png")}
    ${[[53, 36], [44, 44], [62, 46], [51, 53], [41, 58]].map(([x, y], index) =>
      action(img("fuel-map-marker.svg"), "profile-fuel-station", "fuel-map-marker", `style="--fuel-x:${x}%;--fuel-y:${y}%" aria-label="АЗС Газпромнефть, точка ${index + 1}"`)).join("")}
  </div>`;
}

function profileFuelMap() {
  return fuelPage("Топливо", `<h2 class="profile-fuel-prompt">Выберите подходящую АЗС</h2>${profileFuelMapView()}`,
    "profile-fuel", action("Назад", "profile-fuel", "secondary red"));
}

function fuelStationCard() {
  return `<section class="card fuel-station-card">
    <span class="fuel-station-icon">${img("fuel-station-icon.svg")}</span>
    <div><h2>${fuelStationName}</h2><p>${fuelStationAddress}</p></div>
    ${img("fuel-route.svg", "fuel-route-icon")}
  </section>`;
}

function profileStation() {
  const withPrices = route === "profile-fuel-prices";
  return fuelPage("Топливо", `<div class="fuel-station-layout">
    ${profileFuelMapView(true)}
    <div class="fuel-station-content">
      ${fuelStationCard()}
      ${withPrices ? `<section class="card fuel-station-prices">
        <h2>${img("fuel-mobile.svg")}Заправиться из машины</h2>
        <div class="fuel-station-warning"><p>Пока не снимайте пистолет<br>Мы скажем, когда можно</p><p>Скажите заправщику, что оплачиваете только через приложение</p></div>
        <dl>${fuelProducts.map(([name, price]) => `<div><dt>${name}</dt><dd>${price.toFixed(2)} ₽</dd></div>`).join("")}</dl>
        ${action("Заправиться", "profile-fuel-pump")}
      </section>` : action(img("fuel-mobile.svg") + "Заправиться из машины", "profile-fuel-prices", "primary fuel-car-action")}
    </div>
  </div>`, withPrices ? "profile-fuel-station" : "profile-fuel-map",
    withPrices ? action("Назад", "profile-fuel-station", "secondary red") : "");
}

function profileFuelPump() {
  return fuelPage("Выбери колонку", `<div class="content fuel-pump-grid">
    ${Array.from({ length: 10 }, (_, index) => {
      const pump = index + 1;
      const products = pump >= 9 ? fuelProducts.slice(0, 1) : fuelProducts.slice(0, 4);
      return action(`<strong>${pump}</strong><span>${products.map(([name]) => `<span>${name}</span>`).join("")}</span>`,
        "profile-fuel-pump-choose", "card fuel-pump", `data-pump="${pump}" aria-label="Колонка ${pump}"`);
    }).join("")}
  </div>`, "profile-fuel-prices", action("Назад", "profile-fuel-prices", "secondary red"));
}

function profileFuelType() {
  const available = profileRefuel.pump >= 9 ? fuelProducts.slice(0, 1) : fuelProducts;
  return fuelPage("Выберите топливо", `<div class="content fuel-product-list">${available.map(([name, price]) =>
    action(`<span>${name}</span><span>${price.toFixed(2)} ₽</span>`, "profile-fuel-type-choose", "card fuel-product", `data-fuel="${name}"`)).join("")}</div>`,
    "profile-fuel-pump", action("Назад", "profile-fuel-pump", "secondary red"));
}

function profileFuelAmount() {
  return fuelPage("Сколько заправить?", `<div class="content">
    ${fuelMetrics("Цена за литр:", profileRefuel.price.toFixed(2) + " ₽", "Баланс:", profileRubles(fuelBalance))}
    <form id="profile-fuel-form" class="card fuel-amount-form">
      <label><span>Рубли</span><input name="amount" type="number" min="1" max="${fuelBalance}" step="1" placeholder="0 ₽" value="${profileRefuel.amount || ""}" required></label>
      <span class="fuel-amount-equals">=</span>
      <div><span>Литры</span><output id="fuel-liters">${fuelLiters(profileRefuel.amount || 0, profileRefuel.price)}</output></div>
    </form>
  </div>`, "profile-fuel-type", '<button type="submit" form="profile-fuel-form" class="primary" id="fuel-continue" disabled>Далее</button>' +
    action("Назад", "profile-fuel-type", "secondary red"));
}

function profileFuelReview() {
  return fuelPage("Проверь заказ", `<div class="content"><section class="card fuel-review">
    <div class="fuel-review-order"><div><strong>${img("fuel-pump-red.svg")}${profileRefuel.pump}</strong><p>${profileRefuel.fuel}</p></div>
      <div><p>${fuelLiters(profileRefuel.amount, profileRefuel.price)} л</p><strong>${profileRubles(profileRefuel.amount)}</strong></div></div>
    <h2>${fuelStationName}</h2><p class="fuel-muted">${fuelStationAddress}</p>
  </section></div>`, "profile-fuel-amount", action("Оплатить", "profile-fuel-confirm") + action("Назад", "profile-fuel-amount", "secondary red"));
}

function profileFuelProcessing() {
  return fuelPage("Топливо", `<div class="fuel-processing">
    ${fuelPaymentState === "error" ? `<aside class="card fuel-payment-error" role="alert">${img("fuel-error.svg")}
      <p>Произошла ошибка. Для отмены транзакции обратись на кассу АЗС.</p></aside>` : ""}
    <div class="fuel-processing-state"><h2>Заказ в обработке</h2><p>Ожидай оплату</p>${img("fuel-loading.svg")}</div>
  </div>`, "profile-fuel", action("Отмена", fuelPaymentState === "error" ? "profile-fuel" : "profile-fuel-cancel", "secondary red"));
}

function updateFuelAmount(field) {
  view.querySelector("#fuel-liters").value = fuelLiters(Number(field.value) || 0, profileRefuel.price);
  view.querySelector("#fuel-continue").disabled = !field.validity.valid;
}

function simulateFuelPayment() {
  fuelPaymentState = "pending";
  navigate("profile-fuel-processing");
  clearTimeout(fuelPaymentTimer);
  fuelPaymentTimer = setTimeout(() => {
    if (route !== "profile-fuel-processing" || fuelPaymentState !== "pending") return;
    fuelPaymentState = "paid";
    fuelBalance -= profileRefuel.amount;
    const now = new Date();
    fuelTransactions.unshift({ liters: fuelLiters(profileRefuel.amount, profileRefuel.price), total: profileRubles(profileRefuel.amount),
      canceled: false, month: now.toLocaleDateString("ru", {month: "short", timeZone: "Europe/Moscow"}), day: now.toLocaleDateString("ru", {day: "numeric", timeZone: "Europe/Moscow"}) });
    showSheet("Можешь приступать к заправке", action("OK", "profile-fuel-finish"));
  }, 1800);
}

const profileViews = {
  profile, settings: profileSettings, "profile-home-menu": profileHomeMenu,
  "profile-navigation": profileNavigation, "profile-constructor": profileConstructor, "profile-points": profilePoints,
  "profile-points-learning": profilePointsLearning, "profile-constructor-learning": profileConstructorLearning,
  "profile-rating": profileRating, "profile-leaders": profileLeaders, "profile-achievements": profileAchievements,
  "profile-rating-history": profileRatingReport, "profile-rating-help": profileRatingHelp,
  "profile-mobile": profileMobile, "profile-self": profileSelfEmployment, "profile-self-start": profileSelfArticle,
  "profile-self-article": profileSelfArticle, "profile-self-check": profileSelfCheck,
  "profile-personal": profilePersonal,
  "profile-personal-info": profilePersonalInfo, "profile-payment": profilePayment, "profile-equipment": profileEquipment,
  "home-personal-info": () => profilePersonalInfo("home"),
  "profile-transport": profileTransport, "profile-transport-request": profileTransport,
  "profile-transport-details": profileTransportDetails, "profile-fuel-from-car": () => profileFuel("profile-transport-details"),
  "profile-finance": profileFinance, "profile-finance-ledger": financeLedger, "profile-finance-operation": financeOperation, "profile-history": profileHistory,
  ...Object.fromEntries(Object.keys(profileHistoryPages).map(key => [key, profileHistoryDetails])),
  "profile-fuel": profileFuel, "profile-fuel-history": profileFuelHistory, "profile-fuel-map": profileFuelMap,
  "profile-fuel-station": profileStation, "profile-fuel-prices": profileStation, "profile-fuel-pump": profileFuelPump,
  "profile-fuel-type": profileFuelType, "profile-fuel-amount": profileFuelAmount, "profile-fuel-review": profileFuelReview,
  "profile-fuel-processing": profileFuelProcessing
};

function renderProfileState() {
  if (view.querySelector(".personal-page")) renderPersonalState();
  if (route === "profile-self-check") {
    view.querySelector("#self-inn").value = selfTaxId;
    updateSelfCheckForm();
  }
  if (route === "profile-points") {
    view.querySelector("#profile-points-search").value = profilePointQuery;
    renderProfilePointResults();
  }
  if (route === "profile-fuel-amount") updateFuelAmount(view.querySelector("#profile-fuel-form input"));
}

let profileConstructorValues = [2, 10, 15, 4, 15];
let profileConstructorEnabled = false;
function handleProfileInput(control) {
  if (control.matches("[data-personal-photo]")) {
    const file = control.files[0];
    if (file?.type.startsWith("image/")) {
      setPersonalPhoto(control.name, file);
      refreshPersonalPhotos();
    }
  } else if (control.matches(".personal-field :is(input, select)[name], .personal-check input")) {
    if (control.type !== "radio") {
      personalValues.set(control.name, control.type === "checkbox" ? control.checked : control.value);
      control.closest(".personal-field")?.classList.toggle("has-value", !!control.value);
    } else if (control.form.dataset.personalForm === "transport-choice") {
      control.form.querySelector(".personal-transport-request").hidden = true;
    }
    updatePersonalControls();
  } else if (control.id === "self-employment-switch") {
    if (control.checked) navigate("profile-self-check");
    else {
      resetSelfCheck();
      navigate("profile-self", false);
      view.querySelector("#self-employment-switch").focus({ preventScroll: true });
    }
  } else if (control.id === "self-inn" || control.id === "self-consent") {
    if (control.id === "self-inn") {
      selfTaxId = control.value.replace(/[^0-9]/g, "").slice(0, 12);
      if (control.value !== selfTaxId) control.value = selfTaxId;
    } else selfConsent = control.checked;
    updateSelfCheckForm();
  } else if (control.id === "profile-theme") document.documentElement.dataset.theme = control.checked ? "dark" : "light";
  else if (control.name === "profile-navigator") profileNavigator = control.value;
  else if (control.id === "profile-constructor-enabled") {
    profileConstructorEnabled = control.checked;
    const form = view.querySelector("#profile-constructor-form");
    form.dataset.enabled = String(control.checked);
    form.querySelectorAll('input[type="range"]').forEach(range => { range.disabled = !control.checked; });
    form.querySelector(".settings-constructor-save").hidden = !control.checked;
  } else if (control.matches("#profile-fuel-form input")) {
    updateFuelAmount(control);
  } else if (control.matches("#profile-constructor-form input[type=range]")) {
    const display = constructorRange(Number(control.dataset.limit), Number(control.value));
    view.querySelector("#profile-limit-" + control.dataset.limit).value = display.label;
    control.style.setProperty("--range-progress", display.progress + "%");
    control.setAttribute("aria-valuetext", display.label);
  } else if (control.id === "profile-points-search") {
    profilePointQuery = control.value;
    selectedProfilePoint = null;
    renderProfilePointResults();
  } else if (control.name === "rating-0" && control.form?.id === "profile-point-rating") {
    control.form.querySelector('[type="submit"]').disabled = false;
  }
}

function handleProfileSubmit(event) {
  const form = event.target;
  if (form.id === "profile-point-rating") {
    event.preventDefault();
    if (!form.checkValidity()) return true;
    const point = profilePointData.find(item => item.id === form.dataset.point);
    const data = new FormData(form);
    point.scores = profilePointRatings.map((_, index) => Number(data.get("rating-" + index)));
    point.rating = point.scores[0];
    point.comment = form.elements.comment.value;
    point.blocked = form.elements.blocked.checked;
    sheet.close();
    navigate("profile-points", false);
    showNotice("Оценка отправлена");
    return true;
  }
  if (form.matches("[data-personal-form]")) {
    event.preventDefault();
    const section = form.dataset.personalForm;
    if (form.querySelector(".personal-submit").disabled || !form.checkValidity()) return true;
    if (section === "transport-choice") {
      transportType = new FormData(form).get("transport-choice");
      navigate("profile-transport-details");
    } else if (section === "transport-request") {
      navigate("profile-transport");
      showNotice("Заявка на транспорт отправлена");
    } else if (section === "identity") {
      personalReviewPending = true;
      navigate(route);
    } else {
      if (section === "payment") {
        paymentUpdate = new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow" }).format(new Date());
        navigate("profile-payment", false);
      }
      showNotice("Данные сохранены");
    }
    return true;
  }
  if (!["profile-withdraw-form", "profile-constructor-form", "profile-fuel-form", "self-check-form"].includes(form.id)) return false;
  event.preventDefault();
  if (form.id === "self-check-form") {
    if (selfCheckState !== "form" || !/^[0-9]{12}$/.test(selfTaxId) || !selfConsent) return true;
    selfCheckState = "pending";
    navigate("profile-self-check");
    selfCheckTimer = setTimeout(() => {
      selfCheckState = "success";
      if (route === "profile-self-check") navigate(route, false);
    }, 1400);
  } else if (form.id === "profile-withdraw-form") {
    const amount = Number(form.elements.amount.value);
    if (!Number.isInteger(amount) || amount < 1 || amount > profileBalances[profileWithdrawAccount]) return true;
    profileBalances[profileWithdrawAccount] -= amount;
    const now = new Date();
    const service = profileWithdrawAccount === "jobs" ? historyServices[0] : historyServices[1];
    const date = new Intl.DateTimeFormat("sv", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    profilePayouts.unshift({ amount, service, date,
      time: now.toLocaleTimeString("ru", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow" }), status: "На проверке" });
    historyTabs["profile-history-payouts"] = service;
    historyDays["profile-history-payouts"] = date;
    delete historyPeriods["profile-history-payouts"];
    sheet.close();
    navigate(route);
    showNotice("Заявка на вывод создана");
  } else if (form.id === "profile-constructor-form") {
    profileConstructorValues = [...form.elements].filter(control => control.type === "range").map(input => Number(input.value));
    showNotice("Настройки сохранены");
  } else {
    if (!form.checkValidity()) return true;
    profileRefuel.amount = Number(form.elements.amount.value);
    navigate("profile-fuel-review");
  }
  return true;
}

function handleProfileAction(button) {
  const { action: task } = button.dataset;
  if (task === "self-terms") {
    showSheet("Условия работы с самозанятыми", `<div class="self-terms">
      <p><strong>Для подключения выплат самозанятого необходимо ввести ИНН, после чего мы проведём проверку в ФНС. Если ИНН пройдёт проверку и статус самозанятого будет подтверждён:</strong></p>
      <ol><li>Выплаты со стороны ТопGo будут производиться как самозанятому.</li>
        <li>Формирование чека об оказании услуг и оплата налога остаются на твоей стороне.</li>
        <li>Сформированные чеки необходимо предоставить в финансовый отдел через чат-бот в разделе «Самозанятость».</li></ol>
    </div>`);
  } else if (task === "profile-logout") {
    showSheet("Выйти из аккаунта?", action("Выйти", "reset") + action("Отмена", "close", "secondary red"));
  } else if (task === "profile-withdraw") {
    profileWithdrawAccount = button.dataset.account;
    showSheet("Вывод средств", `<form id="profile-withdraw-form" class="stack">
      <p>Доступно: ${profileRubles(profileBalances[profileWithdrawAccount])}</p>
      <label class="field"><span>Сумма, ₽</span><input name="amount" type="number" min="1" max="${profileBalances[profileWithdrawAccount]}" step="1" required></label>
      <button class="primary" type="submit">Отправить заявку</button>
    </form>`);
  } else if (task === "profile-finance-range") {
    profileFinanceRange = button.dataset.range;
    navigate(route, false);
    view.querySelector(`[data-range="${profileFinanceRange}"]`).focus({ preventScroll: true });
  } else if (task === "profile-finance-series") {
    const { series } = button.dataset;
    profileFinanceSeries ??= new Set();
    if (profileFinanceSeries.has(series)) profileFinanceSeries.delete(series);
    else profileFinanceSeries.add(series);
    navigate(route, false);
    view.querySelector(`[data-series="${series}"]`).focus({ preventScroll: true });
  } else if (task === "profile-finance-category") {
    const { category } = button.dataset;
    profileFinanceFilter = profileFinanceFilter === category ? null : category;
    navigate(route, false);
    view.querySelector(`[data-category="${category}"]`).focus({ preventScroll: true });
  } else if (task === "profile-finance-day") {
    financeDay = button.dataset.date;
    financePeriod = null;
    navigate(route, false);
    view.querySelector(`[data-date="${financeDay}"]`).focus({ preventScroll: true });
  } else if (task === "profile-finance-period") {
    const [year, month] = (financePeriod?.from || financeDay).split("-").map(Number);
    scheduleDraft = { from: financePeriod?.from || "", to: financePeriod?.to || "", target: "", year, month: month - 1 };
    renderSchedulePeriod();
  } else if (task === "profile-finance-entry") {
    const entries = route === "profile-finance-ledger" ? financeLedgerEntries() : profileFinanceEntries;
    const entry = entries[Number(button.dataset.index)];
    if (entry.grouped) {
      financeCategory = entry.category;
      financeOrigin = route;
      financePeriod = null;
      financeDay = entry.day;
      navigate("profile-finance-ledger");
      return;
    }
    financeEntry = entry;
    financeDetailOrigin = route;
    navigate("profile-finance-operation");
  } else if (task === "profile-finance-copy") {
    const order = financeEntry.category === "Начисления за доставки" || financeEntry.category === "Удержания";
    void copyText(financeEntry.id, order ? "Номер заказа скопирован" : "Номер операции скопирован", message => {
      if (sheet.open) sheet.close();
      showNotice(message);
    });
  } else if (task === "profile-finance-dispute") {
    showSheet("Оспорить корректировку", "<p>Если сумма начисления отличается от ожидаемой, задай вопрос в чате поддержки.</p>" + action("Открыть поддержку", "order-support"));
  } else if (task === "profile-history-filter" || task === "profile-history-date") {
    const { filter, date } = button.dataset;
    if (filter) historyTabs[route] = filter;
    if (date) {
      historyDays[route] = date;
      delete historyPeriods[route];
    }
    navigate(route, false);
    view.querySelector(filter ? `[data-filter="${filter}"]` : `[data-date="${date}"]`).focus({ preventScroll: true });
  } else if (task === "profile-history-period") {
    const period = historyPeriods[route];
    const [year, month] = (period?.from || historyDays[route] ||
      (route === "profile-history-shifts" ? "2026-04-16" : historyDatePresets(route)[0])).split("-").map(Number);
    scheduleDraft = { from: period?.from || "", to: period?.to || "", target: "", year, month: month - 1 };
    renderSchedulePeriod();
  } else if (task === "profile-history-period-clear") {
    delete historyPeriods[route];
    delete historyDays[route];
    navigate(route);
  } else if (task === "profile-rating-day") {
    ratingDay = button.dataset.date;
    ratingPeriod = null;
    navigate(route, false);
    view.querySelector(`[data-date="${ratingDay}"]`).focus({ preventScroll: true });
  } else if (task === "profile-rating-period") {
    const [year, month] = (ratingPeriod?.from || ratingDay).split("-").map(Number);
    scheduleDraft = { from: ratingPeriod?.from || "", to: ratingPeriod?.to || "", target: "", year, month: month - 1 };
    renderSchedulePeriod();
  } else if (task === "profile-mobile-request") {
    showSheet("Заявка на подключение", `<p>Тип заявки: ${button.dataset.type}.</p><p>Заявка демонстрационная.</p>` + action("Подтвердить", "profile-mobile-confirm"));
  } else if (task === "profile-mobile-confirm") {
    sheet.close();
    showNotice("Демонстрационная заявка оформлена");
  } else if (task === "personal-photo-remove") {
    setPersonalPhoto(button.dataset.photo);
    refreshPersonalPhotos();
    view.querySelector(`input[name="${button.dataset.photo}"]`)?.focus({ preventScroll: true });
  } else if (task === "personal-bag-request") {
    showSheet("Хочу сумку", "<p>Отправь заявку на сумку для доставки.</p>" + action("Отправить заявку", "personal-bag-confirm") +
      action("Отмена", "close", "secondary red"));
  } else if (task === "personal-bag-confirm") {
    sheet.close();
    showNotice("Заявка на сумку отправлена");
  } else if (task === "profile-constructor-help") {
    showSheet("Что такое конструктор?", `<div class="settings-sheet-copy">
      <p><strong>Конструктор</strong> помогает настроить лимиты под себя. Чем выше лимит, тем больше заказов могут тебе подойти.</p>
      <p><strong>Внимание.</strong> Если не знаешь, какое значение поставить, или после изменений заказов стало меньше, выключи конструктор. Тогда приложение подберёт настройки автоматически с учётом твоей специальности.</p>
      ${action("Пройти обучение", "profile-constructor-help-learn", "link")}
    </div>`);
  } else if (task === "profile-constructor-help-learn") {
    sheet.close();
    navigate("profile-constructor-learning");
  } else if (task === "profile-constructor-limit-help") {
    const [, , , , title, body] = profileConstructorLimits[Number(button.dataset.limit)];
    showSheet(title, `<div class="settings-sheet-copy"><p>${body}</p></div>`);
  } else if (task === "profile-points-help") {
    showSheet("Что такое Мои точки?", `<div class="settings-sheet-copy settings-sheet-actions">
      <p><strong>Мои точки</strong> — это инструмент, который помогает тебе влиять на доставку из магазинов.</p>
      <p>Ты можешь поставить оценку каждому магазину, чтобы они могли улучшить свою работу.</p>
      <p>Адреса, с которых не хочешь получать заказы, отправляй в <strong>«Чёрный список».</strong></p>
      ${action("Пройти обучение", "profile-points-help-learn")}${action("Отмена", "close", "secondary red")}
    </div>`);
  } else if (task === "profile-points-help-learn") {
    sheet.close();
    navigate("profile-points-learning");
  } else if (task === "profile-points-view" || task === "profile-point-filter") {
    if (task === "profile-points-view") profilePointsOnMap = button.dataset.mode === "map";
    else profilePointFilter = button.dataset.filter;
    selectedProfilePoint = null;
    navigate("profile-points", false);
    view.querySelector(task === "profile-points-view" ? `[data-mode="${button.dataset.mode}"]` : `[data-filter="${profilePointFilter}"]`).focus({ preventScroll: true });
  } else if (task === "profile-point-marker") {
    selectedProfilePoint = selectedProfilePoint === button.dataset.point ? null : button.dataset.point;
    renderProfilePointResults();
    view.querySelector(`.point-map-marker[data-point="${button.dataset.point}"]`).focus({ preventScroll: true });
  } else if (task === "profile-point-options") {
    const point = profilePointData.find(item => item.id === button.dataset.point);
    const attrs = `data-point="${point.id}"`;
    const label = point.blocked ? "Убрать из чёрного списка" : "Добавить в чёрный список";
    showSheet(point.street + ", " + point.number, action(point.rating ? "Изменить оценку" : "Оценить", "profile-point-rate", "primary", attrs) +
      action(label, "profile-point-toggle", "secondary red", attrs));
  } else if (task === "profile-point-rate") {
    showProfilePointRating(profilePointData.find(item => item.id === button.dataset.point));
  } else if (task === "profile-points-clear") {
    showSheet("Ты уверен, что хочешь удалить адреса из чёрного списка?", `<div class="settings-sheet-copy settings-sheet-actions">
      <p>Все адреса из чёрного списка будут удалены. Ты снова будешь получать заказы из магазинов, которые ранее были отмечены нежелательными.</p>
      ${action("Да, удалить", "profile-points-clear-confirm")}${action("Отмена", "close", "secondary red")}
    </div>`);
  } else if (task === "profile-point-toggle" || task === "profile-points-clear-confirm") {
    const clearAll = task === "profile-points-clear-confirm";
    if (clearAll) {
      profilePointData.forEach(point => { point.blocked = false; });
      profilePointFilter = "Все точки";
      profilePointQuery = "";
      selectedProfilePoint = null;
    } else {
      const point = profilePointData.find(item => item.id === button.dataset.point);
      point.blocked = !point.blocked;
    }
    sheet.close();
    navigate("profile-points");
    showNotice(clearAll ? "Чёрный список очищен" : "Список обновлён");
  } else if (task === "profile-fuel-pump-choose" || task === "profile-fuel-type-choose") {
    if (task === "profile-fuel-pump-choose") {
      profileRefuel.pump = Number(button.dataset.pump);
      navigate("profile-fuel-type");
    } else {
      profileRefuel.fuel = button.dataset.fuel;
      profileRefuel.price = fuelProducts.find(([name]) => name === profileRefuel.fuel)[1];
      navigate("profile-fuel-amount");
    }
  } else if (task === "profile-fuel-confirm") {
    simulateFuelPayment();
  } else if (task === "profile-fuel-cancel") {
    clearTimeout(fuelPaymentTimer);
    fuelPaymentState = "error";
    navigate("profile-fuel-processing");
  } else if (task === "profile-fuel-finish") {
    sheet.close();
    navigate("profile-fuel");
  } else return false;
  return true;
}
