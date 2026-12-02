"use strict";

const fleet = [
  { id: "octavia", description: "Лифтбек · 4 места", name: "Škoda Octavia", driver: "Павел Орлов" },
  { id: "camry", description: "Седан · 4 места", name: "Toyota Camry", driver: "Роман Лебедев" },
  { id: "vesta", description: "Седан · 4 места", name: "Lada Vesta", driver: "Илья Соколов" },
  { id: "transit", description: "Микроавтобус · 8 мест", name: "Ford Transit", driver: "Денис Климов" },
];
const blocks = [
  { day: "2026-12-02", car: "octavia", start: 540, end: 720, from: "Офис", to: "Склад «Северный»", passenger: "Сергей Белов" },
  { day: "2026-12-02", car: "octavia", start: 900, end: 1020, from: "Площадка «Восток»", to: "Офис", passenger: "Ольга Седова" },
  { day: "2026-12-02", car: "camry", start: 720, end: 900, from: "Офис", to: "Вокзал", passenger: "Виктор Астахов" },
  { day: "2026-12-02", car: "vesta", start: 600, end: 780, from: "Склад «Северный»", to: "Цех № 2", passenger: "Марина Лукина" },
  { day: "2026-12-02", car: "vesta", start: 960, end: 1080, from: "Цех № 2", to: "Офис", passenger: "Иван Денисов" },
  { day: "2026-12-02", car: "transit", start: 540, end: 660, from: "Офис", to: "Проходная завода", passenger: "Елена Зорина" },
  { day: "2026-12-03", car: "octavia", start: 780, end: 900, from: "Офис", to: "Склад «Северный»", passenger: "Сергей Белов" },
  { day: "2026-12-03", car: "camry", start: 600, end: 720, from: "Площадка «Восток»", to: "Офис", passenger: "Ольга Седова" },
  { day: "2026-12-03", car: "vesta", start: 660, end: 900, from: "Офис", to: "Вокзал", passenger: "Виктор Астахов" },
  { day: "2026-12-03", car: "transit", start: 540, end: 780, from: "Склад «Северный»", to: "Цех № 2", passenger: "Марина Лукина" },
  { day: "2026-12-04", car: "octavia", start: 600, end: 720, from: "Цех № 2", to: "Офис", passenger: "Иван Денисов" },
  { day: "2026-12-04", car: "camry", start: 780, end: 900, from: "Офис", to: "Проходная завода", passenger: "Елена Зорина" },
  { day: "2026-12-04", car: "vesta", start: 540, end: 660, from: "Офис", to: "Склад «Северный»", passenger: "Сергей Белов" },
  { day: "2026-12-04", car: "transit", start: 840, end: 1080, from: "Площадка «Восток»", to: "Офис", passenger: "Ольга Седова" },
];
const trips = [
  { id: 1, type: "company", car: "transit", day: "2026-12-02", start: 840, end: 960, from: "Офис", to: "Склад «Северный»" },
  { id: 2, type: "personal", day: "2026-12-03", start: 570, end: 630, from: "Дом", to: "Бизнес-центр «Маяк»", seats: 0 },
];

