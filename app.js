"use strict";

const $ = selector => document.querySelector(selector);
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const escapeText = value => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
const carById = id => fleet.find(car => car.id === id);
const time = minutes => String(Math.floor(minutes / 60)).padStart(2,"0") + ":" + String(minutes % 60).padStart(2,"0");
const interval = (start,end) => time(start) + "–" + time(end);
const accounts = {
  employee: { name:"Анна Морозова", login:"anna.m", title:"Сотрудник", initials:"АМ" },
  driver: { name:"Павел Орлов", login:"pavel.o", title:"Водитель", initials:"ПО", car:"octavia" }
};
const pages = { overview:["Главное","grid"], fleet:["Машины","car"], trips:["Поездки","trips"], driver:["Моё расписание","wheel"], profile:["Профиль","user"] };
const dialog = $("#dialog");
let role = null;
let selectedDay = demoDay;
let tripDay = null;
const isEmployee = () => role === "employee";
const bookings = (day,id) => [...blocks,...trips].filter(b => b.car === id && b.day === day).sort((a,b) => a.start-b.start);
const routeText = trip => escapeText(trip.from) + " → " + escapeText(trip.to);
const tripStatus = trip => trip.type === "personal" ? "Записана" : "Подтверждена";
const carImage = car => `<img class="vehicle-art" src="cars/${car.id}.png" alt="">`;
const routeStops = trip => `<span class="stops"><span>${escapeText(trip.from)}</span><span>${escapeText(trip.to)}</span></span>`;
const initials = who => `<span class="avatar">${who?.initials ?? icon("user")}</span>`;

function showDialog(title, body) {
  $("#dialog-title").textContent = title;
  $("#dialog-body").innerHTML = body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $("#dialog-title").focus({preventScroll:true});
}

function renderNav(page) {
  const who = accounts[role];
  const sections = role === "driver" ? ["driver","fleet"] : ["overview","fleet","trips"];
  const link = key => `<a href="#${key}" data-page="${key}" ${key === page ? 'aria-current="page"' : ""}>${icon(pages[key][1])}<span>${pages[key][0]}</span></a>`;
  $("#nav").innerHTML = sections.map(link).join("");
  $("#bottom-nav").innerHTML = [...sections,"profile"].map(link).join("");
  $("#account-card").innerHTML = `${initials(who)}<span><strong>${who?.name ?? "Профиль"}</strong><small>${who?.title ?? "Вход сотрудника"}</small></span><b class="chevron">›</b>`;
  if (page === "profile") $("#account-card").setAttribute("aria-current","page");
  else $("#account-card").removeAttribute("aria-current");
}

function renderDate() {
  $("#schedule-date").textContent = formatDay(selectedDay,{weekday:"short",day:"numeric",month:"long",year:"numeric"});
  $('[data-shift="-1"]').disabled = selectedDay <= "0100-01-01";
  $('[data-shift="1"]').disabled = selectedDay >= "9999-12-31";
}
function renderOverview() {
  const rows = fleet.map(car => {
    const day = bookings(selectedDay,car.id);
    let at = 0;
    const bars = [];
    const bar = (length,tone) => { if(length) bars.push(`<i class="${tone}" style="flex:${length}"></i>`); };
    for(const entry of day) {
      bar(entry.start-at,"free"); bar(entry.end-entry.start,entry.id && isEmployee() ? "mine" : "busy"); at=entry.end;
    }
    bar(1440-at,"free");
    const occupied = day.length ? "Занято " + day.map(b=>interval(b.start,b.end)).join(", ") : "Записей нет";
    return `<a class="schedule-row" href="#overview/${car.id}"><span class="car-line"><strong>${car.name}</strong><span class="driver">${car.driver}</span><b class="chevron">›</b></span><span class="track" aria-hidden="true">${bars.join("")}</span><small>${occupied}</small></a>`;
  }).join("");
  $("#schedule").innerHTML = `<div class="legend"><span><i class="free"></i>Свободно</span><span><i class="busy"></i>Занято</span>${isEmployee() ? '<span><i class="mine"></i>Ваша поездка</span>' : ""}</div>
    <div class="axis" aria-hidden="true">${["00:00","06:00","12:00","18:00","24:00"].map(t=>"<span>"+t+"</span>").join("")}</div>${rows}`;
  $("#upcoming").innerHTML = sortedTrips().filter(b=>b.day >= demoDay).slice(0,2).map(tripCard).join("");
}
function emptyDay() { return '<p class="empty">На эту дату поездок пока нет.</p>'; }
function renderFleet() {
  $("#fleet-list").innerHTML = fleet.map(car=>`<a class="fleet-card glass vehicle-${car.id}" href="#fleet/${car.id}">
    <span class="fleet-type">${car.description}</span><strong>${car.name}</strong>${carImage(car)}
    <span class="fleet-foot">${icon("user")}${car.driver}<b class="chevron">›</b></span></a>`).join("");
}

function agenda(day,car) {
  return bookings(day,car.id).map(b=>`<article class="agenda-row"><div class="time-pair"><strong>${time(b.start)}</strong><small>до ${time(b.end)}</small></div>
    <div>${routeStops(b)}<small class="passenger">${icon("user")}${b.passenger ?? accounts.employee.name}</small></div></article>`).join("") || emptyDay();
}
function renderCar(car,origin) {
  const back = $("#back-to-list");
  back.href = "#" + origin;
  back.innerHTML = icon("back") + (origin === "fleet" ? "Машины" : "Общее расписание");
  $("#car-title").textContent = car.name;
  $("#car-meta").textContent = car.description + " · " + car.driver;
  $("#car-art").src = "cars/"+car.id+".png";
  $("#request-car").dataset.car = car.id;
  $("#request-car").hidden = role === "driver";
  $("#car-slots").innerHTML = agenda(selectedDay,car);
}
function renderDriver() {
  const car = carById(accounts.driver.car);
  $("#driver-identity").innerHTML = `<div class="vehicle-head"><div><p class="muted">${accounts.driver.name}</p><h2>${car.name}</h2><p class="muted">${car.description}</p></div>${carImage(car)}</div><h3>Назначенные поездки</h3>`;
  $("#driver-list").innerHTML = agenda(selectedDay,car);
}

function sortedTrips() { return [...trips].sort((a,b)=>a.day.localeCompare(b.day)||a.start-b.start); }
function tripCard(trip) {
  const car = carById(trip.car);
  return `<button class="trip-item" data-trip="${trip.id}"><span class="trip-top"><span class="trip-time">${interval(trip.start,trip.end)}</span><span class="status">${icon("check")}${tripStatus(trip)}</span></span>
    ${routeStops(trip)}<span class="trip-vehicle">${icon("car")}${car ? car.name+" · "+car.driver : "Личная машина · "+(trip.seats ? "Мест для коллег: "+trip.seats : "Без попутчиков")}</span>
    <small class="trip-date">${shortDate(trip.day)}</small></button>`;
}
function renderTrips() {
  $("#trip-filter").innerHTML = `<button class="button" id="trip-day" aria-haspopup="dialog">${icon("calendar")}${tripDay ? shortDate(tripDay) : "Выбрать дату"}</button>
    ${tripDay ? '<button class="button" id="clear-trip-day">Сбросить</button>' : ""}`;
  const filtered = sortedTrips().filter(trip => !tripDay || trip.day === tripDay);
  const days = [...new Set(filtered.map(b=>b.day))];
  $("#trip-list").innerHTML = days.map(day=>`<section class="trip-group"><h2>${formatDay(day,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</h2><div>${filtered.filter(b=>b.day===day).map(tripCard).join("")}</div></section>`).join("") || '<p class="empty">На выбранную дату поездок нет.</p>';
}
function setTripDay(day) {
  tripDay = day;
  renderTrips();
  $("#trip-day").focus({preventScroll:true});
}

function setRole(next) { role=next; tripDay=null; }
let scheduleLoaded = false;
function loadScheduleData() {
  if (scheduleLoaded) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "data.js";
    script.onload = () => {
      scheduleLoaded = true;
      resolve();
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Schedule data unavailable"));
    };
    document.head.append(script);
  });
}

const entryForm = $("#entry-form");
function prepareLogin(account) {
  entryForm.elements.role.value = account;
  entryForm.elements.login.value = accounts[account].login;
  entryForm.elements.login.setCustomValidity("");
  $("#entry-error").hidden = true;
}
entryForm.addEventListener("change", event => {
  if (event.target.name === "role") prepareLogin(event.target.value);
});
entryForm.elements.login.oninput = () => entryForm.elements.login.setCustomValidity("");
const enterButton = entryForm.querySelector('[type="submit"]');
enterButton.disabled = false;
entryForm.onsubmit = async event => {
  event.preventDefault();
  if (enterButton.disabled) return;
  const account = entryForm.elements.role.value;
  const field = entryForm.elements.login;
  if (field.value.trim().toLowerCase() !== accounts[account].login) {
    field.setCustomValidity("Логин этого профиля — " + accounts[account].login);
    field.reportValidity();
    return;
  }
  enterButton.disabled = true;
  entryForm.querySelector("fieldset").disabled = true;
  field.readOnly = true;
  $("#entry-error").hidden = true;
  try {
    await loadScheduleData();
  } catch {
    $("#entry-error").textContent = "Не удалось загрузить расписание. Попробуйте войти ещё раз.";
    $("#entry-error").hidden = false;
    return;
  } finally {
    enterButton.disabled = false;
    entryForm.querySelector("fieldset").disabled = false;
    field.readOnly = false;
  }
  setRole(account);
  renderPage(true);
};

function signOut(nextAccount = "employee") {
  setRole(null);
  selectedDay = demoDay;
  prepareLogin(nextAccount);
  history.replaceState(null, "", "#login");
  renderPage(true);
}

function renderProfile() {
  const who = accounts[role];
  $("#profile").innerHTML = `<div class="profile-id">${initials(who)}<div><h2>${who.name}</h2><p class="muted">${who.login}</p></div></div>
    <h3>Рабочий режим</h3><div class="segments">${Object.keys(accounts).map(k=>`<button data-switch="${k}" aria-pressed="${k===role}">${accounts[k].title}</button>`).join("")}</div>
    <p class="muted role-hint">${role==="driver" ? "Расписание и маршруты закреплённой машины." : "Заявки на машину и личные поездки."}</p>
    <button class="button" id="sign-out">Выйти из профиля</button>`;
}
function renderPage(focus=false) {
  const guest = !role;
  $("#entry").hidden = !guest;
  $(".shell").hidden = guest;
  $("#mobile-dock").hidden = guest;
  if (guest) {
    if (focus) {
      window.scrollTo(0,0);
      $("#entry-title").focus({preventScroll:true});
    }
    return;
  }
  const [target,id]=location.hash.slice(1).split("/");
  const allowed=role==="driver" ? ["driver","fleet","profile"] : ["overview","fleet","trips","profile"];
  const page=allowed.includes(target) ? target : allowed[0];
  if (page !== target) history.replaceState(null, "", "#" + page);
  const car=["overview","fleet"].includes(page) && carById(id);
  const visible=car ? "car-page" : page;
  for(const name of ["overview","fleet","car-page","driver","profile","trips"]) $("#"+name).hidden=name!==visible;
  $("#page-title").textContent=car ? "Карточка машины" : pages[page][0];
  $("#actions").hidden = visible !== "overview";
  $(car ? "#date-car" : page==="driver" ? "#date-driver" : "#date-home").append($("#date-tools"));
  renderNav(page); renderDate();
  if(car) renderCar(car,page);
  else if(page==="overview") renderOverview();
  else if(page==="fleet") renderFleet();
  else if(page==="driver") renderDriver();
  else if(page==="profile") renderProfile();
  else if(page==="trips") renderTrips();
  if(focus) { window.scrollTo(0,0); $("#page-title").focus({preventScroll:true}); }
}
document.addEventListener("click", event=>{
  if (!role) return;
  const b=event.target.closest("button"); if(!b) return;
  if(b.dataset.request) {
    if(isEmployee()) openRequest(b.dataset.request,{car:b.dataset.car||"",day:selectedDay});
  } else if(b.dataset.trip) showTrip(trips.find(t=>t.id===Number(b.dataset.trip)));
  else if(b.id==="sign-out") signOut();
  else if(b.dataset.switch && b.dataset.switch !== role) signOut(b.dataset.switch);
  else if(b.id==="trip-day") chooseDate(tripDay || selectedDay, day => setTripDay(day));
  else if(b.id==="clear-trip-day") setTripDay(null);
  else if(b.id==="calendar") chooseDate(selectedDay,day=>{selectedDay=day;renderPage();});
  else if(b.dataset.shift) { selectedDay=shiftDay(selectedDay,Number(b.dataset.shift)); renderPage(); }
  else if(b.id==="close-dialog") dialog.close();
});
window.addEventListener("hashchange", () => {
  document.querySelectorAll("dialog[open]").forEach(panel => panel.close());
  renderPage(true);
});
const mobileLayout = matchMedia("(max-width: 720px)");
function placeActions() {
  const host = mobileLayout.matches ? $("#mobile-dock") : $("#desktop-actions");
  host.prepend($("#actions"));
}
mobileLayout.addEventListener("change", placeActions);
placeActions();
renderPage();
