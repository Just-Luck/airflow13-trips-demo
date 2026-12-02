"use strict";

function openRequest(type, values={}) {
  const personal = type === "personal";
  const draft = {type, from:"", to:"", day:selectedDay, start:600, duration:60, car:"", seats:0, ...values};
  const title = personal ? "Еду на своей машине" : "Запросить машину";

  function routeStep() {
    showDialog(title,`<form class="request-form">
      <div class="form-step"><span>Маршрут</span><small>1 из 2</small></div>
      <div class="route-fields">
        <label class="field">Откуда<input name="from" required maxlength="80" placeholder="Адрес или название" value="${escapeText(draft.from)}" enterkeyhint="next"></label>
        <div class="shortcuts" aria-label="Частые места отправления">${placeButtons("from",["Офис","Склад «Северный»","Дом"])}</div>
        <label class="field">Куда<input name="to" required maxlength="80" placeholder="Адрес или название" value="${escapeText(draft.to)}" enterkeyhint="go"></label>
        <div class="shortcuts" aria-label="Частые места назначения">${placeButtons("to",["Офис","Склад «Северный»","Вокзал"])}</div>
      </div>
      <div class="form-footer"><button class="button primary" type="submit">Выбрать время</button></div>
    </form>`);
    const form=$("#dialog form");
    for(const input of [form.elements.from,form.elements.to]) input.oninput=()=>input.setCustomValidity("");
    form.querySelectorAll("[data-place]").forEach(b=>b.onclick=()=>{
      const field=form.elements[b.dataset.place];
      field.value=b.textContent; field.setCustomValidity("");
    });
    form.onsubmit=e=>{
      e.preventDefault();
      for(const field of [form.elements.from,form.elements.to]) {
        if(!field.value.trim()) {field.setCustomValidity("Укажите место.");field.reportValidity();return;}
        draft[field.name]=field.value.trim();
      }
      timingStep();
    };
  }
  function timingStep() {
    showDialog(title,`<form class="request-form timing">
      <div class="form-step"><span>Время и транспорт</span><small>2 из 2</small></div>
      <div class="route-summary">${icon("route")}<span>${routeText(draft)}</span></div>
      <div class="when"><label class="field">Дата<button class="button" type="button" id="form-date">${shortDate(draft.day)}</button></label>
        <div class="field"><span id="start-label">Выезд</span><button class="button" type="button" id="form-time" aria-haspopup="dialog" aria-labelledby="start-label time-value">${icon("clock")}<span id="time-value">${time(draft.start)}</span></button></div></div>
      <fieldset><legend>Длительность</legend><div class="segments durations">${[[30,"30 мин"],[60,"1 час"],[90,"1,5 ч"],[120,"2 часа"]].map(([n,t])=>`<button type="button" data-duration="${n}" aria-pressed="${n===draft.duration}">${t}</button>`).join("")}</div></fieldset>
      <p class="time-error" id="time-error" role="alert" hidden>Поездка должна завершиться к концу выбранного дня.</p>
      ${personal ? `<div class="personal-options"><label class="offer-row"><span>Предложить места коллегам</span>
        <input name="offer" class="offer-switch" type="checkbox" role="switch" ${draft.seats ? "checked" : ""}></label>
        <p>Вы остаётесь водителем своего автомобиля.</p>
        <fieldset id="seats-field" ${draft.seats ? "" : "hidden"}><legend>Свободных мест</legend><div class="segments seat-options">
          ${[1,2,3,4].map(n=>`<label><input type="radio" name="seats" value="${n}" ${n===(draft.seats || 1) ? "checked" : ""}><span>${n}</span></label>`).join("")}</div></fieldset></div>` :
        `<div class="field"><span id="car-label">Машина с водителем</span><button class="button" type="button" id="form-car" aria-haspopup="dialog" aria-labelledby="car-label car-value">${icon("car")}<span id="car-value">${carById(draft.car)?.name ?? "Любая свободная"}</span><b class="chevron" aria-hidden="true">›</b></button></div>`}
      <div class="form-footer"><button type="button" class="button" id="previous-step">Назад</button><button type="submit" class="button primary">${personal ? "Записать поездку" : "Подтвердить заявку"}</button></div>
    </form>`);
    const form=$("#dialog form");
    $("#form-date").onclick=()=>chooseDate(draft.day,day=>{draft.day=day;$("#form-date").textContent=shortDate(day);});
    function clearTimeError() {
      $("#time-error").hidden = true;
      $("#form-time").removeAttribute("aria-describedby");
    }
    $("#form-time").onclick = () => chooseTime(draft.start, minutes => {
      draft.start = minutes;
      $("#time-value").textContent = time(minutes);
      clearTimeError();
    });
    form.querySelectorAll("[data-duration]").forEach(b=>b.onclick=()=>{
      draft.duration=Number(b.dataset.duration);
      clearTimeError();
      form.querySelectorAll("[data-duration]").forEach(v=>v.setAttribute("aria-pressed",v===b));
    });
    if (personal) {
      form.elements.offer.onchange = () => {
        $("#seats-field").hidden = !form.elements.offer.checked;
        draft.seats = form.elements.offer.checked ? Number(form.elements.seats.value) : 0;
      };
      $("#seats-field").onchange = () => { draft.seats = Number(form.elements.seats.value); };
    } else {
      $("#form-car").onclick = () => chooseCar(draft.car, id => {
        draft.car = id;
        $("#car-value").textContent = carById(id)?.name ?? "Любая свободная";
      });
    }
    $("#previous-step").onclick = routeStep;
    form.onsubmit=e=>{
      e.preventDefault();
      if (draft.start + draft.duration > 1440) {
        $("#time-error").hidden = false;
        $("#form-time").setAttribute("aria-describedby", "time-error");
        $("#form-time").focus();
        return;
      }
      if(personal) saveTrip(draft);
      else checkRequest(draft,timingStep);
    };
  }
  routeStep();
}

function placeButtons(field,places) {
  return places.map(p=>`<button type="button" data-place="${field}">${p}</button>`).join("");
}

function checkRequest(request, edit) {
  const choices=request.car ? [carById(request.car)] : fleet;
  const windows=[];
  for(const car of choices) {
    let cursor=0;
    for(const b of [...bookings(request.day,car.id),{start:1440,end:1440}]) {
      if(b.start-cursor>=request.duration) windows.push({car:car.id,first:cursor,last:b.start-request.duration});
      cursor=b.end;
    }
  }
  const exact=windows.find(w=>w.first<=request.start && request.start<=w.last);
  if(exact) { saveTrip({...request,car:exact.car});return; }
  const later=windows.filter(w=>w.first>request.start).sort((a,b)=>a.first-b.first)[0];
  const earlier=windows.filter(w=>w.last<request.start).sort((a,b)=>b.last-a.last)[0];
  const other=later ?? earlier;
  const departure=later ? later.first : earlier?.last;
  showDialog("Это время занято",`<div class="notice warning">${icon("alert")}<div><strong>${shortDate(request.day)} · ${interval(request.start,request.start+request.duration)}</strong><p>${carById(request.car)?.name ?? "Все машины"} · ${routeText(request)}</p></div></div>
    ${other ? `<div class="alternative"><small>Свободное время</small><strong>${interval(departure,departure+request.duration)}</strong><span>${carById(other.car).name}</span></div>` : '<p>На эту дату подходящих интервалов нет.</p>'}
    <div class="form-footer"><button class="button" id="edit-request">Изменить</button>${other ? `<button class="button primary" id="accept">Выбрать ${time(departure)}</button>` : ""}</div>`);
  $("#edit-request").onclick=edit;
  if(other) $("#accept").onclick=()=>checkRequest({...request,start:departure,car:other.car},edit);
}

function saveTrip(request) {
  const trip={...request,id:trips.length+1,end:request.start+request.duration};
  trips.push(trip);tripDay=null;renderPage();showTrip(trip,true);
}
function showTrip(trip,saved=false) {
  const car=carById(trip.car);
  const title=saved ? (car ? "Машина забронирована" : "Поездка записана") : "Детали поездки";
  showDialog(title,`<div class="trip-detail"><span class="status">${icon("check")}${tripStatus(trip)}</span>${routeStops(trip)}
    <div class="detail-line">${icon("calendar")}<span>${shortDate(trip.day)}<strong>${interval(trip.start,trip.end)}</strong></span></div>
    <div class="detail-line">${icon("car")}<span>${car?.name ?? "Личный автомобиль"}<strong>${car ? car.driver : trip.seats ? "Мест для коллег: "+trip.seats : "Места для коллег не предложены"}</strong></span></div></div>
    ${saved ? '<div class="form-footer"><button class="button primary" id="go-to-trip">Открыть в поездках</button></div>' : ""}`);
  if(saved) $("#go-to-trip").onclick=()=>{
    dialog.close();
    if(location.hash!=="#trips") history.pushState(null,"","#trips");
    renderPage(true);
    $('#trip-list [data-trip="'+trip.id+'"]')?.focus();
  };
}

function showChoice(title, markup) {
  const panel = $("#choice-dialog");
  $("#choice-title").textContent = title;
  $("#choice-body").innerHTML = markup;
  $("#cancel-choice").onclick = () => panel.close();
  panel.showModal();
  return panel;
}

function chooseCar(current, apply) {
  const cars = [{id:"", name:"Любая свободная"}, ...fleet];
  const panel = showChoice("Машина с водителем", `<div class="car-options">
    ${cars.map(car => `<button type="button" class="car-option" data-choice="${car.id}" aria-pressed="${current === car.id}">
      <span><strong>${car.name}</strong>${car.driver ? `<small>${car.driver}</small>` : ""}</span>
      ${current === car.id ? icon("check") : ""}
    </button>`).join("")}</div>`);
  const options = panel.querySelector(".car-options");
  options.onclick = event => {
    const button = event.target.closest("[data-choice]");
    if (!button) return;
    panel.close();
    apply(button.dataset.choice);
  };
  options.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
}

function chooseTime(current, apply) {
  const [hours, minutes] = time(current).split(":");
  function column(name, label, value, max) {
    return `<div class="clock-column"><label for="clock-${name}">${label}</label>
      <button class="clock-step" type="button" data-part="${name}" data-step="1" aria-label="Увеличить ${label.toLowerCase()}">+</button>
      <input id="clock-${name}" name="${name}" type="text" inputmode="numeric" pattern="[0-9]{1,2}" required maxlength="2" data-max="${max}" value="${value}" autocomplete="off">
      <button class="clock-step" type="button" data-part="${name}" data-step="-1" aria-label="Уменьшить ${label.toLowerCase()}">−</button></div>`;
  }
  const panel = showChoice("Время выезда", `<form class="clock-form">
    <div class="clock-columns">${column("hours","Часы",hours,23)}<span class="clock-colon" aria-hidden="true">:</span>${column("minutes","Минуты",minutes,59)}</div>
    <div class="minute-presets" role="group" aria-label="Быстрый выбор минут">${["00","15","30","45"].map(m=>`<button class="button" type="button" data-minute="${m}" aria-pressed="${minutes === m}">:${m}</button>`).join("")}</div>
    <p class="time-error" id="clock-error" role="alert" hidden></p>
    <button class="button primary" type="submit">Готово</button></form>`);
  const form = panel.querySelector("form");
  const presets = form.querySelectorAll("[data-minute]");
  const error = $("#clock-error");
  function refresh() {
    error.hidden = true;
    presets.forEach(button => button.setAttribute("aria-pressed",
      form.elements.minutes.value !== "" && Number(button.dataset.minute) === Number(form.elements.minutes.value)));
  }
  form.oninput = refresh;
  form.onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.part) {
      const field = form.elements[button.dataset.part];
      const count = Number(field.dataset.max) + 1;
      const value = Number(field.value) || 0;
      field.value = String((value + Number(button.dataset.step) + count) % count).padStart(2,"0");
      refresh();
    } else if (button.hasAttribute("data-minute")) {
      form.elements.minutes.value = button.dataset.minute;
      refresh();
    }
  };
  form.noValidate = true;
  form.onsubmit = event => {
    event.preventDefault();
    for (const field of [form.elements.hours, form.elements.minutes]) {
      if (/^[0-9]{1,2}$/.test(field.value) && Number(field.value) <= Number(field.dataset.max)) continue;
      error.textContent = field.name === "hours" ? "Введите часы от 0 до 23." : "Введите минуты от 0 до 59.";
      error.hidden = false;
      field.focus();
      field.select();
      return;
    }
    const value = Number(form.elements.hours.value)*60 + Number(form.elements.minutes.value);
    panel.close();
    apply(value);
  };
  for (const field of [form.elements.hours, form.elements.minutes]) {
    field.onfocus = () => field.select();
  }
}

