const demoLogin = { phone: "+7 999 999-99-99", password: "qwerty12345" };
const authLogin = { ...demoLogin };
const authRegistration = {};
const authRecovery = {};
const authDemoAccounts = new Map([[demoLogin.phone.replace(/\D/g, ""), demoLogin.password]]);
const authRegisteredPhones = new Set();
let authActivePhone = "";
let authRegistrationBack = "welcome";
let authRecoveryBack = "welcome";
let authInnStatus = "input";
let authInnTimer;
let authLoginTimer;
const authLoginAnimationMs = 1200;
let registrationExample = 0;
const authPolicies = [
  ["terms", "Я принимаю", "пользовательское соглашение", "Пользовательское соглашение"],
  ["privacy", "Я принимаю", "политику конфиденциальности", "Политика конфиденциальности"],
  ["data", "Я согласен на обработку", "персональных данных", "Обработка персональных данных"]
];
const authCountries = ["Российская Федерация", "Азербайджан", "Армения", "Афганистан", "Беларусь", "Казахстан", "Кыргызстан", "Таджикистан", "Узбекистан", "Другое"];
const authCities = ["Абакан", "Альметьевск", "Ангарск", "Армавир", "Архангельск", "Астрахань", "Балаково", "Балашиха", "Барнаул", "Батайск", "Балтийск",
  "Владивосток", "Волгоград", "Воронеж", "Екатеринбург", "Казань", "Краснодар", "Красноярск", "Москва", "Нижний Новгород",
  "Новосибирск", "Омск", "Пермь", "Ростов-на-Дону", "Самара", "Санкт-Петербург", "Тюмень", "Уфа", "Челябинск"];
const authWorkForms = [
  ["individual", "Физ. лицо", "Гражданство РФ<br>Доход сразу на карту<br>Налоговые льготы"],
  ["self", "Самозанятость", "Гражданство РФ<br>Доход сразу на карту<br>Налоговые льготы"]
];
const authDirections = [
  ["delivery", "ТопGo Доставка", "Платформа для курьеров<br>Подходящие заказы и гибкий график", "auth-delivery.svg"],
  ["jobs", "Биржа вакансий", "Работа под любые навыки<br>Выбирай график и место работы", "auth-jobs.svg"]
];
const authRoles = {
  delivery: [
    ["walk", "Пеший", "Доставка заказов без транспорта", "auth-run.svg", "До 12 кг"],
    ["bike", "Велокурьер", "Доставка заказов на велосипеде", "auth-bike.svg", "До 15 кг · До 3 км"],
    ["electric", "Электро", "На электросамокате, велосипеде или мото", "auth-electric.svg", "До 25 кг · До 5 км"],
    ["car", "Легковой", "На легковом автомобиле", "auth-car.svg", "До 50 кг · До 50 км"]
  ],
  jobs: [
    ["courier", "Курьер", "Доставка заказов в течение смены", "auth-run.svg", "4–12 часов"],
    ["picker", "Сборщик заказов", "Сборка заказов в супермаркете", "auth-basket.svg", "4–12 часов"]
  ]
};
const authExamples = [
  ["Сборщик заказов", "Магнит", "auth-example-1.png"], ["Курьер", "Магнит", "auth-example-2.png"],
  ["Сборщик заказов", "Лента", "auth-example-3.png"], ["Курьер", "Лента", "auth-example-4.png"]
];

function authLogo() {
  return `<div class="logo" role="img" aria-label="ТопGo">${img("group1853.svg", "logo-top")}${img("group1599.svg", "logo-word")}${img("group1852.svg", "logo-bottom")}</div>`;
}

function authBack(back) {
  return action(img("back.svg"), back, "icon-button back auth-back", 'aria-label="Назад"');
}

function authPage(title, back, body) {
  return `<main class="auth auth-account">
    ${authBack(back)}<h1 tabindex="-1">${title}</h1>${body}
  </main>`;
}

function authRegistrationPage(title, back, body, className = "") {
  const steps = ["auth-details", "auth-city", "auth-work"];
  if (authRegistration.work === "self" || route === "auth-inn") steps.push("auth-inn");
  steps.push("auth-direction", "auth-specialization");

  const current = steps.indexOf(route);
  const preceding = view.querySelector(".registration-dots")?.dataset.step;
  const previous = preceding === undefined ? current : Number(preceding);
  const isMoving = previous !== current;
  return `<main class="auth registration-page ${className}">
    ${authBack(back)}
    <div class="registration-progress"><strong>Регистрация</strong>
      <span class="registration-dots" role="progressbar" aria-label="Шаг регистрации" aria-valuemin="1" aria-valuemax="${steps.length}"
        aria-valuenow="${current + 1}" data-step="${current}" ${isMoving ? "data-moving" : ""}
        style="--registration-step:${current};--registration-previous:${previous}">
        ${steps.map((_, index) => index === current ? '<i class="current"></i>' : "<i></i>").join("")}
      </span>
    </div>
    <h1 tabindex="-1">${title}</h1>${body}
  </main>`;
}

function authInput(name, label, options = {}) {
  const { type = "text", required = true, attrs = "", password = false, hint = "" } = options;
  return `<div class="auth-field-wrap"><div class="auth-control${password ? " auth-password" : ""}">
    <label><span>${label}</span><input name="${name}" type="${type}" placeholder="${label}" aria-label="${label}" ${required ? "required" : ""} ${attrs}></label>
    ${password ? action(img("eye.svg"), "password", "auth-eye", 'aria-label="Показать пароль"') : ""}
  </div><small class="auth-field-error" hidden>Это поле обязательно для заполнения</small>
  ${hint ? `<small class="auth-field-hint">${hint}</small>` : ""}</div>`;
}

function authPassword(label, name = "password", attrs = "") {
  return authInput(name, label, { type: "password", password: true, attrs: `id="password" ${attrs}` });
}

function login() {
  return authPage("Авторизация", "welcome", `<form id="login-form" class="auth-form" data-auth-form="login" autocomplete="off">
    ${authInput("phone", "Номер телефона", { type: "tel", attrs: 'autocomplete="tel"' })}
    ${authPassword("Пароль", "password", 'autocomplete="current-password"')}
    <p class="auth-login-error" id="auth-login-error" role="alert" hidden>Неверный номер телефона или пароль. Проверь данные и попробуй ещё раз.</p>
    <button class="primary auth-submit auth-gradient" type="submit">Войти</button>
    ${action("Забыл пароль", "auth-recovery-open", "link")}
    ${action("Зарегистрироваться", "auth-register-open", "link")}
  </form>`);
}

function loginLoading() {
  return `<main class="auth auth-loading">${authLogo()}
    <div class="auth-load-progress" role="progressbar" aria-label="Вход в аккаунт">
      <div class="auth-load-fill" style="--login-animation-duration: ${authLoginAnimationMs}ms">
        ${img("auth-loading-bike.png")}
      </div>
    </div>
    <h1 tabindex="-1">Входим в аккаунт</h1><p>Это займёт несколько секунд</p>
    ${action("Сообщить об ошибке", "auth-support", "link auth-bottom-link")}
  </main>`;
}

function authRecoveryPage() {
  const code = route === "auth-recovery-code";
  const reset = route === "auth-recovery-password";
  const fields = reset ? authPassword("Новый пароль", "newPassword", 'minlength="8" autocomplete="new-password"') :
    code ? `<p>Введи код из письма</p>${authInput("code", "Проверочный код", { attrs: 'inputmode="numeric" maxlength="6" autocomplete="one-time-code"' })}` :
    authInput("email", "Email", { type: "email", attrs: 'autocomplete="email"' });
  return authPage("Восстановление пароля", reset ? "auth-recovery-code" : code ? "auth-recovery" : authRecoveryBack,
    `<form class="auth-form" data-auth-form="recovery" autocomplete="off">
      ${fields}<p class="auth-login-error" role="alert" hidden></p>
      <button class="primary auth-submit" type="submit">${reset ? "Сохранить пароль" : code ? "Далее" : "Восстановить"}</button>
      ${action("Обратиться в поддержку", "auth-support", "link")}
    </form>`);
}

function authCreate() {
  const terms = authPolicies.map(([name, intro, link]) => `<div class="auth-consent">
    <input type="checkbox" name="${name}" id="auth-${name}" required aria-labelledby="auth-label-${name}">
    <label for="auth-${name}" id="auth-label-${name}">${intro} ${action(link, "auth-policy", "link", `data-policy="${name}"`)}</label>
  </div>`).join("");
  return authPage("Создай аккаунт", authRegistrationBack,
    `<form class="auth-form" data-auth-form="registration" autocomplete="off">
      ${authInput("phone", "Номер телефона", { type: "tel", attrs: 'autocomplete="tel"' })}
      ${authPassword("Придумай пароль", "password", 'minlength="8" autocomplete="new-password"')}
      <p class="auth-login-error" role="alert" hidden></p>
      <button class="primary auth-submit" type="submit" disabled>Зарегистрироваться</button>
      <div class="auth-consents">${terms}</div>
    </form>`);
}

function authPermission() {
  const geo = route === "auth-geo";
  const next = geo ? "auth-notifications" : "auth-details";
  const title = geo ? "Разреши доступ к геопозиции" : "Разреши уведомления";
  const description = geo ? "Это нужно, чтобы подобрать для тебя подходящие заказы и вакансии" :
    "Так ты не пропустишь уведомления о новых заказах и вакансиях";
  return `<main class="auth auth-permission">
    ${img(geo ? "auth-geo.png" : "auth-notifications.png", "auth-permission-art")}
    <div class="auth-permission-copy"><h1 tabindex="-1">${title}</h1><p>${description}</p>
      ${action("Разрешить", next)}${action("Не сейчас", next, "link auth-skip")}</div>
  </main>`;
}

function authStepForm(body, label = "Продолжить регистрацию") {
  return `<form class="auth-step-form" data-auth-form="registration">${body}
    <button class="primary auth-step-submit" type="submit" disabled>${label}</button>
  </form>`;
}

function authDetails() {
  return authRegistrationPage("Укажи свои данные, чтобы получать заказы", "auth-notifications", authStepForm(
    authInput("surname", "Фамилия") + authInput("givenName", "Имя") +
    authInput("patronymic", "Отчество (необязательно)", { required: false }) +
    authInput("email", "Email (необязательно)", { type: "email", required: false, hint: "Почта нужна для того, чтобы мочь изменить пароль." }) +
    `<div class="auth-field-wrap"><div class="auth-control auth-select">
      <label><span>Гражданство</span><select name="citizenship" aria-label="Гражданство" required>
        <option value="">Гражданство</option>${authCountries.map(country => `<option>${country}</option>`).join("")}
      </select></label></div><small class="auth-field-error" hidden>Это поле обязательно для заполнения</small></div>` +
    authInput("promo", "Приветственный промокод", { required: false })
  ));
}

function authCity() {
  return authRegistrationPage("Укажи свой город", "auth-details", authStepForm(`<label class="auth-city-search">
    ${img("settings-search.svg")}<input type="search" id="auth-city-search" placeholder="Поиск" aria-label="Поиск города"></label>
    <fieldset class="auth-city-list" aria-label="Города">
      ${authCities.map(city => `<label><input type="radio" name="city" value="${city}" required>${city}</label>`).join("")}
      <p class="empty" hidden>Города не найдены</p>
    </fieldset>`), "registration-city");
}

function authChoiceCard(name, [id, label, description, file, badge]) {
  return `<label class="card auth-choice">
    <input type="radio" name="${name}" value="${id}" required>
    ${file ? `<span class="auth-choice-icon">${img(file)}</span>` : ""}
    <span class="auth-choice-copy"><strong>${label}</strong><span>${description}</span>
    ${badge ? `<small>${badge}</small>` : ""}</span>
  </label>`;
}

function authWork() {
  return authRegistrationPage("Выбери форму работы", "auth-city", authStepForm(
    `<div class="auth-choices">${authWorkForms.map(type => authChoiceCard("work", type)).join("")}</div>`
  ));
}

function authInn() {
  const pending = authInnStatus === "pending";
  const ready = authInnStatus === "ready";
  const status = pending || ready ? `<div class="auth-inn-status${ready ? " auth-inn-ready" : ""}" role="status">
    ${img(ready ? "auth-inn-ready.png" : "personal-review.png")}
    <p>${ready ? "Проверка ИНН пройдена. Можно продолжить регистрацию." :
      "Твой ИНН на проверке. Подожди, пожалуйста. Это займёт несколько минут."}</p></div>` : "";
  return authRegistrationPage("Укажи свой ИНН для проверки самозанятости", "auth-work", authStepForm(
    authInput("inn", "ИНН", { attrs: `inputmode="numeric" maxlength="12" pattern="[0-9]{12}"${pending || ready ? " readonly" : ""}` }) + status
  ));
}

function authDirection() {
  return authRegistrationPage("Выбери, чем хочешь заниматься", authRegistration.work === "self" ? "auth-inn" : "auth-work",
    authStepForm(`<p class="auth-direction-note">Укажи, какая работа тебе более интересна. Далее ты сможешь как брать заказы, так и откликаться на любые вакансии.</p>
      <div class="auth-choices auth-direction-choices">${authDirections.map(type => authChoiceCard("direction", type)).join("")}</div>
      ${action("Примеры вакансий на бирже", "auth-examples", "link auth-example-link", authRegistration.direction === "jobs" ? "" : "hidden")}`));
}

function authSpecialization() {
  const direction = authRegistration.direction || "delivery";
  return authRegistrationPage("Выбери специализацию", "auth-direction", authStepForm(
    `<div class="auth-choices auth-specializations">${authRoles[direction].map(type => authChoiceCard("role", type)).join("")}</div>`,
    direction === "jobs" ? "Выбрать" : "Продолжить регистрацию"
  ));
}

function authExampleList() {
  return `<main class="auth registration-page auth-examples">${authBack("auth-direction")}<h1 tabindex="-1">Примеры вакансий</h1>
    <div class="stack">${authExamples.map(([role, partner, image], index) => `<article class="card auth-example">
      ${img(image)}<div><strong>${role} ${partner}</strong><b>~2 000–8 000 ₽</b><small>~6–12 часов</small></div>
      ${action("Подробнее", "auth-example-open", "primary button-solid-red", `data-example="${index}" aria-label="Подробнее: ${role}, ${partner}"`)}</article>`).join("")}</div>
    ${action("Назад", "auth-direction", "secondary red auth-step-submit")}
  </main>`;
}

function authExampleDetail() {
  const [role, partner] = authExamples[registrationExample];
  const picker = role === "Сборщик заказов";
  const logo = partner === "Магнит" ? "jobs-partner-2.png" : "jobs-partner-1.png";
  return `<main class="auth registration-page auth-examples">${authBack("auth-examples")}
    <article class="card auth-example-detail">
      <h1 tabindex="-1">${img(logo)}${role}</h1>
      <small>О партнёре</small><p>На бирже вакансий можно выбрать подходящую смену в магазине «${partner}».</p>
      <p class="auth-example-note">Подробности о месте и условиях работы доступны в карточке конкретной вакансии.</p>
      <small>Среднее время смен</small><p>~6–12 часов</p>
      <small>Средняя оплата за смену</small><p class="auth-example-pay">~2 000–8 000 ₽</p>
      <small>Описание вакансии</small><p>${picker ?
        "Собирай товары по маршрутному листу, сканируй продукты, упаковывай их и готовь к выдаче." :
        "Забирай собранные заказы в магазине и доставляй их клиентам в течение смены."}</p>
    </article>
    ${action("Назад", "auth-examples", "secondary red auth-step-submit")}
  </main>`;
}

function authComplete() {
  return `<main class="auth auth-complete">
    <h1 tabindex="-1">Поздравляем!<br>Ты прошёл регистрацию!</h1>
    <p>Теперь заполни данные о себе в личном кабинете приложения, чтобы получать заказы и откликаться на вакансии.</p>
    ${img("auth-welcome-done.png")}${action("Погнали!", "auth-complete-next", "primary auth-gradient auth-step-submit")}
  </main>`;
}

const authViews = {
  login, "auth-login-loading": loginLoading,
  "auth-recovery": authRecoveryPage, "auth-recovery-code": authRecoveryPage, "auth-recovery-password": authRecoveryPage,
  "auth-create": authCreate, "auth-geo": authPermission, "auth-notifications": authPermission, "auth-details": authDetails,
  "auth-city": authCity, "auth-work": authWork, "auth-inn": authInn, "auth-direction": authDirection, "auth-specialization": authSpecialization,
  "auth-examples": authExampleList, "auth-example-detail": authExampleDetail, "auth-complete": authComplete
};

const authDrafts = { login: authLogin, registration: authRegistration, recovery: authRecovery };
const authPhone = phone => (phone || "").replace(/\D/g, "");

function authFormReady(form) {
  if (!form.checkValidity()) return false;
  if (route === "auth-create") return authPhone(form.elements.phone.value).length === 11 && form.elements.password.value.length >= 8;
  if (route === "login") return authPhone(form.elements.phone.value).length === 11;
  if (route === "auth-inn") return authInnStatus !== "pending";
  return true;
}

function renderAuthState() {
  const form = view.querySelector("[data-auth-form]");
  if (!form) return;
  const draft = authDrafts[form.dataset.authForm];
  for (const control of form.elements) {
    if (!control.name) continue;
    if (control.type === "radio") control.checked = draft[control.name] === control.value;
    else if (control.type === "checkbox") control.checked = !!draft[control.name];
    else control.value = draft[control.name] || "";
    control.closest(".auth-control")?.classList.toggle("has-value", !!control.value);
  }
  if (form.dataset.authForm !== "recovery") form.querySelector('button[type="submit"]').disabled = !authFormReady(form);
}

function handleAuthInput(control) {
  if (control.id === "auth-city-search") {
    const query = control.value.trim().toLocaleLowerCase("ru");
    let count = 0;
    for (const city of view.querySelectorAll(".auth-city-list label")) {
      city.hidden = !city.textContent.toLocaleLowerCase("ru").includes(query);
      if (!city.hidden) count++;
    }
    view.querySelector(".auth-city-list .empty").hidden = count !== 0;
    return;
  }
  const form = control.form;
  if (!form?.dataset.authForm || !control.name) return;
  const draft = authDrafts[form.dataset.authForm];
  if (control.name === "direction" && control.value !== draft.direction) delete draft.role;
  if (control.name === "work" && control.value !== draft.work) authInnStatus = "input";
  draft[control.name] = control.type === "checkbox" ? control.checked : control.value;
  control.closest(".auth-control")?.classList.toggle("has-value", !!control.value);
  if (control.closest(".auth-control")?.classList.contains("auth-invalid")) showAuthFieldError(control);
  const formError = form.querySelector(".auth-login-error");
  if (formError) {
    formError.hidden = true;
    form.querySelectorAll('[aria-invalid="true"]').forEach(input => {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    });
  }
  if (route === "auth-direction") form.querySelector(".auth-example-link").hidden = draft.direction !== "jobs";
  if (form.dataset.authForm !== "recovery") form.querySelector('button[type="submit"]').disabled = !authFormReady(form);
}

function showAuthFieldError(input) {
  const field = input.closest(".auth-field-wrap");
  if (!field) return;
  const error = field.querySelector(".auth-field-error");
  field.querySelector(".auth-control").classList.toggle("auth-invalid", !input.validity.valid);
  error.hidden = input.validity.valid;
  if (input.validity.typeMismatch) error.textContent = "Проверь адрес электронной почты";
  else error.textContent = "Это поле обязательно для заполнения";
  if (input.validity.valid) input.removeAttribute("aria-invalid");
  else input.setAttribute("aria-invalid", "true");
}

function authFormError(form, message) {
  const error = form.querySelector(".auth-login-error");
  error.textContent = message;
  error.hidden = false;
  if (route === "login") {
    form.elements.password.setAttribute("aria-invalid", "true");
    form.elements.password.setAttribute("aria-describedby", "auth-login-error");
    form.elements.password.focus();
  }
}

function handleAuthSubmit(event) {
  const form = event.target;
  const kind = form.dataset.authForm;
  if (!kind) return false;
  event.preventDefault();
  if (!authFormReady(form)) return true;
  if (kind === "login") {
    const phone = authPhone(form.elements.phone.value);
    const password = form.elements.password.value;
    if (authDemoAccounts.get(phone) !== password) {
      authFormError(form, "Неверный номер телефона или пароль. Проверь данные и попробуй ещё раз.");
      return true;
    }
    authActivePhone = phone;
    navigate("auth-login-loading");
    clearTimeout(authLoginTimer);
    authLoginTimer = setTimeout(() => {
      if (route === "auth-login-loading") navigate("home");
    }, authLoginAnimationMs + 100);
  } else if (kind === "recovery") {
    if (route === "auth-recovery") showSheet("Проверь почту",
      "<p>В прототипе письмо не отправляется. Для проверки введи код 123456.</p>" + action("ОК", "auth-code-open"));
    else if (route === "auth-recovery-code") {
      if (form.elements.code.value === "123456") navigate("auth-recovery-password");
      else authFormError(form, "Неверный код. Для проверки в прототипе введи 123456.");
    } else {
      authDemoAccounts.set(authPhone(demoLogin.phone), form.elements.newPassword.value);
      Object.assign(authLogin, { phone: demoLogin.phone, password: "" });
      navigate("login");
      showNotice("Пароль изменён");
    }
  } else if (route === "auth-inn" && authInnStatus === "input") {
    authInnStatus = "pending";
    navigate("auth-inn", false);
    clearTimeout(authInnTimer);
    authInnTimer = setTimeout(() => {
      if (authInnStatus !== "pending") return;
      authInnStatus = "ready";
      if (route === "auth-inn") navigate("auth-inn", false);
    }, 850);
  } else {
    if (route === "auth-create" && authDemoAccounts.has(authPhone(authRegistration.phone))) {
      authFormError(form, "Аккаунт с таким номером уже существует. Попробуй войти или укажи другой номер.");
      return true;
    }
    const next = {
      "auth-create": "auth-geo", "auth-details": "auth-city", "auth-city": "auth-work",
      "auth-work": authRegistration.work === "self" ? "auth-inn" : "auth-direction", "auth-inn": "auth-direction",
      "auth-direction": "auth-specialization", "auth-specialization": "auth-complete"
    };
    navigate(next[route]);
  }
  return true;
}

function handleAuthAction(button) {
  const task = button.dataset.action;
  if (task === "auth-register-open") {
    authRegistrationBack = route;
    navigate("auth-create");
  } else if (task === "auth-recovery-open") {
    authRecoveryBack = route;
    delete authRecovery.code;
    delete authRecovery.newPassword;
    navigate("auth-recovery");
  } else if (task === "auth-support") {
    if (route === "auth-login-loading") {
      clearTimeout(authLoginTimer);
      authRecoveryBack = "login";
      navigate("login");
    }
    showSheet("Помощь со входом", "<p>Проверь номер телефона и пароль. В демонстрационной версии можно восстановить пароль с кодом 123456.</p>" +
      action("Восстановить пароль", "auth-support-recover"));
  } else if (task === "auth-support-recover") {
    sheet.close();
    navigate("auth-recovery");
  } else if (task === "auth-code-open") {
    sheet.close();
    navigate("auth-recovery-code");
  } else if (task === "auth-policy") {
    const item = authPolicies.find(([key]) => key === button.dataset.policy);
    showSheet(item[3], "<p>В тестовой версии приложения этот экран показывает, где открывается документ.</p>" + action("Понятно", "close"));
  } else if (task === "auth-example-open") {
    registrationExample = Number(button.dataset.example);
    navigate("auth-example-detail");
  } else if (task === "auth-complete-next") {
    authActivePhone = authPhone(authRegistration.phone);
    authDemoAccounts.set(authActivePhone, authRegistration.password);
    authRegisteredPhones.add(authActivePhone);
    navigate("home");
  } else return false;
  return true;
}

function openPrototypeEntry() {
  const flow = new URLSearchParams(location.search).get("flow");
  if (flow === "registration") navigate("auth-create", false);
  else if (flow === "login" || flow === "login-error") {
    if (flow === "login-error") authLogin.password = "wrongpass";
    navigate("login", false);
    if (flow === "login-error") {
      authFormError(view.querySelector("#login-form"), "Неверный номер телефона или пароль. Проверь данные и попробуй ещё раз.");
    }
  } else navigate("welcome", false);
}
