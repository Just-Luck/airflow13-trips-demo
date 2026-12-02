"use strict";

const demoDay = "2026-12-02";
const dateObject = day => new Date(day + "T12:00:00Z");
const isoDay = date => date.toISOString().slice(0, 10);
const formatDay = (day, options) => new Intl.DateTimeFormat("ru-RU", { timeZone: "UTC", ...options }).format(dateObject(day));
const shortDate = day => formatDay(day, { day: "numeric", month: "long", year: "numeric" });

function shiftDay(day, step) {
  const date = dateObject(day);
  date.setUTCDate(date.getUTCDate() + step);
  return isoDay(date);
}

function chooseDate(value, apply) {
  const picker = document.querySelector("#calendar-dialog");
  const content = document.querySelector("#month-view");
  let month = value.slice(0, 7) + "-01";
  function draw(focusDay) {
    const first = dateObject(month);
    const offset = (first.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    let cells = '<span aria-hidden="true"></span>'.repeat(offset);
    for (let i = 1; i <= daysInMonth; i++) {
      const day = month.slice(0, 8) + String(i).padStart(2, "0");
      cells += `<button type="button" class="cal-day" data-date="${day}" aria-pressed="${day === value}" aria-label="${shortDate(day)}">${i}</button>`;
    }
    content.innerHTML = `<header class="dialog-header"><h2>Выберите дату</h2><button class="icon-button" aria-label="Закрыть календарь" data-dismiss>×</button></header>
      <div class="month-nav"><button class="icon-button" aria-label="Предыдущий месяц" data-month="-1">‹</button><strong aria-live="polite">${formatDay(month,{month:"long",year:"numeric"})}</strong><button class="icon-button" aria-label="Следующий месяц" data-month="1">›</button></div>
      <div class="month-grid">${["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(w=>"<small>"+w+"</small>").join("")}${cells}</div>`;
    content.querySelector('[data-date="'+focusDay+'"]')?.focus({preventScroll:true});
  }
  content.onclick = event => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.date) { picker.close(); apply(b.dataset.date); }
    else if (b.hasAttribute("data-dismiss")) picker.close();
    else if (b.dataset.month) {
      const next = dateObject(month);
      next.setUTCMonth(next.getUTCMonth() + Number(b.dataset.month));
      if (next.getUTCFullYear() < 100 || next.getUTCFullYear() > 9999) return;
      month = isoDay(next);
      draw(month);
    }
  };
  content.onkeydown = event => {
    const offsets = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7};
    if (!event.target.dataset.date || !(event.key in offsets)) return;
    event.preventDefault();
    const day = shiftDay(event.target.dataset.date, offsets[event.key]);
    if (day.length !== 10 || day < "0100-01-01") return;
    month = day.slice(0,7) + "-01";
    draw(day);
  };
  draw(value);
  picker.showModal();
  content.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}
