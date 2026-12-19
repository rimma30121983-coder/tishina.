const $ = (s) => document.querySelector(s);
for (let i = 0; i < 16; i++)
  $("#waves").innerHTML +=
    `<path d="M0 ${40 + i * 12} C280 ${370 - i * 10} 440 ${-100 + i * 17} 900 130"/>`;
const menu = $("nav"),
  toggle = $("#toggle");
function show(open) {
  menu.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", open);
  toggle.textContent = open ? "×" : "☰";
}
toggle.onclick = () => show(!menu.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!toggle.contains(e.target)) show(false);
});
document.onkeydown = (e) => {
  if (e.key === "Escape" && menu.classList.contains("open")) {
    show(false);
    toggle.focus();
  }
};
let slide = 0;
const photos = [
  ["151", "Массаж спины"],
  ["3997993", "Подготовка к массажу"],
  ["6621462", "Масла для массажа"],
];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
function swipe(element, change) {
  let start;
  element.addEventListener("touchstart", (e) => (start = e.touches[0]));
  element.addEventListener("touchend", (e) => {
    const end = e.changedTouches[0],
      dx = end.clientX - start.clientX;
    if (
      Math.abs(dx) > 55 &&
      Math.abs(dx) > Math.abs(end.clientY - start.clientY)
    )
      change(dx < 0 ? 1 : -1);
  });
}
function showPhoto(step) {
  slide = (slide + step + photos.length) % photos.length;
  $("#photo").src = photos[slide][0] + ".webp";
  $("#photo").alt = photos[slide][1];
  $("#count").textContent = "0" + (slide + 1) + "　/　03";
  if (!motion.matches)
    $("#photo").animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 320 });
}
document
  .querySelectorAll(".slides button")
  .forEach((b, i) => (b.onclick = () => showPhoto(i ? 1 : -1)));
swipe($("figure"), showPhoto);
const sections = [...document.querySelectorAll("main section")];
function highlight() {
  const active = sections
    .filter((s) => s.getBoundingClientRect().top <= 135)
    .pop();
  menu.querySelectorAll("a").forEach((a) => {
    if (a.hash === "#" + active?.id) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
}
addEventListener("scroll", highlight, { passive: true });
highlight();
const observer = new IntersectionObserver((entries) =>
  entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    observer.unobserve(target);
    if (!motion.matches)
      target.animate(
        [
          { opacity: 0.6, transform: "translateY(12px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 380, easing: "ease-out" },
      );
  }),
);
sections.slice(1).forEach((s) => observer.observe(s));
const dialog = $("dialog");
$(".close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
const form = $("form"),
  fields = form.elements,
  result = $("#result"),
  send = $("form button");
async function load(url) {
  const r = await fetch(url);
  if (!r.ok) throw Error();
  return r.json();
}
load("catalog.json")
  .then((catalog) => {
    catalog.forEach(({ name, minutes, price, image, intro, detail }, index) => {
      const link = `<a href="#book" data-id="${index + 1}">Записаться →</a>`;
      const info = minutes + " мин · " + price;
      $("#cards").insertAdjacentHTML(
        "beforeend",
        `<article><img loading="lazy" src="${image}.webp" alt=""><h3>${name}</h3>${info}<p>${intro}</p><div class="choices"><button class="link">Подробнее</button>${link}</div></article>`,
      );
      $("#cards article:last-child button").onclick = () => {
        $("#title").textContent = name;
        $("dialog p").textContent = info + ". " + detail;
        $("dialog a").dataset.id = index + 1;
        dialog.showModal();
      };
      $("#rows").insertAdjacentHTML(
        "beforeend",
        `<div class="row"><strong>${name}</strong> ${info} ${link}</div>`,
      );
      $("#service").add(new Option(name));
    });
    send.disabled = false;
  })
  .catch(
    () =>
      (result.textContent = "Не удалось загрузить услуги. Обновите страницу."),
  );
document.addEventListener("click", (e) => {
  const link = e.target.closest('a[href="#book"]');
  if (!link) return;
  if (dialog.open) dialog.close();
  if (!send.disabled) {
    $("#service").selectedIndex = Number(link.dataset.id || 0);
    result.textContent = "";
  }
});
load("reviews.json")
  .then((items) => {
    if (!items.length) return;
    const panel = $("#feedback");
    panel.innerHTML =
      '<blockquote aria-live="polite"></blockquote><button aria-label="Предыдущий отзыв">←</button><button aria-label="Следующий отзыв">→</button>';
    let current = 0;
    function review(step) {
      current = (current + items.length + step) % items.length;
      const item = items[current];
      $("blockquote").textContent = "«" + item.text + "» — " + item.author;
    }
    review(0);
    panel.querySelectorAll("button").forEach((b, i) => {
      b.hidden = items.length === 1;
      b.onclick = () => review(i ? 1 : -1);
    });
    swipe(panel, review);
  })
  .catch(() => ($("#feedback").textContent = "Отзывы временно недоступны."));
$("#copy").onclick = async (e) => {
  const b = e.currentTarget;
  try {
    await navigator.clipboard.writeText($("#address").textContent);
    b.textContent = "Адрес скопирован";
  } catch {
    b.textContent = "Выделите адрес и скопируйте вручную";
  }
};
function hours() {
  const now = new Date(Date.now() + 10800000);
  const today = now.toISOString().slice(0, 10);
  const first = now.getUTCHours() + 1;
  fields.date.min =
    first > 17 ? new Date(+now + 86400000).toISOString().slice(0, 10) : today;
  const old = fields.time.value;
  fields.time.replaceChildren(new Option("Выберите время", ""));
  for (let h = 10; h <= 17; h++) {
    if (fields.date.value === today && h < first) continue;
    fields.time.add(new Option(h + ":00"));
  }
  fields.time.value = old;
}
hours();
fields.date.onchange = hours;
fields.date.onfocus = hours;
fields.phone.oninput = (e) => {
  const input = e.target;
  if (e.inputType?.startsWith("delete")) return;
  let n = input.value.replace(/\D/g, "").replace(/^[78]/, "").slice(0, 10);
  input.value = n
    ? "+7 (" +
      n.slice(0, 3) +
      (n.length > 3 ? ") " + n.slice(3, 6) : "") +
      (n.length > 6 ? "-" + n.slice(6, 8) : "") +
      (n.length > 8 ? "-" + n.slice(8) : "")
    : "";
};
form.oninput = (e) => {
  result.textContent = "";
  e.target.setCustomValidity("");
};
form.onsubmit = (e) => {
  e.preventDefault();
  if (send.disabled) return;
  const data = Object.fromEntries(new FormData(form));
  data.phone = "+" + data.phone.replace(/\D/g, "");

  if (!/^\+7\d{10}$/.test(data.phone))
    fields.phone.setCustomValidity("Введите номер полностью с кодом +7.");
  if (data.name.trim().length < 2 || !/[а-яёa-z]/i.test(data.name))
    fields
      .namedItem("name")
      .setCustomValidity("Укажите имя из двух или более символов.");
  if (Date.parse(data.date + "T" + data.time + ":00+03:00") <= Date.now()) {
    hours();
    fields.time.value = "";
  }
  if (!form.reportValidity()) return;
  result.textContent = "Проверка пройдена. Данные не отправлены. Запись не создана.";
};
