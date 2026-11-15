document.documentElement.classList.add("js");

const IG_DM = "https://ig.me/m/ssncee";
const params = new URLSearchParams(location.search);
const LIVE_WINDOW = 60 * 60 * 1000;
const IST_OFFSET = 330 * 60 * 1000;

/** Most recent and next Tuesday or Saturday 6 PM IST around `now`. */
function dropTimes(now) {
  const shifted = new Date(now + IST_OFFSET);
  const day = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
  const slots = [];
  for (let i = -7; i <= 7; i++) {
    const date = new Date(day + i * 864e5);
    if ([2, 6].includes(date.getUTCDay())) slots.push(date.getTime() + 18 * 36e5 - IST_OFFSET);
  }
  return { last: slots.filter((t) => t <= now).pop(), next: slots.find((t) => t > now) };
}

const pad = (n) => String(n).padStart(2, "0");
const whenFormat = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "short" });

function tick() {
  const now = Date.now();
  const { last, next } = dropTimes(now);
  const state = params.get("state");
  const live = state === "live" || (state !== "soon" && now - last < LIVE_WINDOW);
  document.documentElement.classList.toggle("is-live", live);

  const left = Math.max(0, next - now);
  const total = Math.floor(left / 1000);
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60].map(pad);
  document.querySelectorAll("[data-clock]").forEach((el) => {
    [...parts.join("")].forEach((digit, i) => {
      if (el.children[i * 1 + Math.floor(i / 2)]) el.querySelectorAll("b")[i].textContent = digit;
    });
    el.setAttribute("aria-label", `${Number(parts[0])} hours ${Number(parts[1])} minutes until the next drop`);
  });
  document.querySelectorAll("[data-tick]").forEach((el) => { el.textContent = parts.join(":"); });
  document.querySelectorAll("[data-when]").forEach((el) => { el.textContent = live ? "The drop is open." : `Next drop ${whenFormat.format(next)}, 6 PM IST`; });
}
tick();
setInterval(tick, 1000);

/* Sample data for the prototype only. */
const DROP = [
  ["black-hooded-puffer", "Black Yak", "Extreme Peak Down Puffer", "Fits M/L", 6499, false, true],
  ["satoshi-nakamoto-ls-tee", "Satoshi Nakamoto", "L/S Tee", "Fits M", 2199, false],
  ["maison-margiela-numeric-ls-tee", "Maison Margiela", "Numeric L/S Tee", "Fits S/M", 5299, true],
  ["washed-wide-leg-jeans", "Carhartt", "Washed Wide Denim", "Waist 32", 2799, false],
  ["striped-knit-zip-hoodie", "Polo Ralph Lauren", "Striped Knit Hoodie", "Fits M", 3999, true],
  ["distressed-bootcut-jeans", "Diesel", "Bootcut Jeans", "Waist 30", 2499, false],
  ["cropped-hooded-puffer", "Oakley", "Cropped Hooded Puffer", "Fits S", 4799, true],
  ["grey-carpenter-jeans", "Carhartt", "Carpenter Pants", "Waist 32", 3299, true],
];
const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const stripEl = document.querySelector("[data-strip]");
if (stripEl) {
  const limit = Number(stripEl.dataset.limit || DROP.length);
  const skip = Number(stripEl.dataset.skip || 0);
  stripEl.innerHTML = DROP.slice(skip, skip + limit).map(([id, brand, name, size, price, sold, open]) => `
    <li><a class="tile ${sold ? "is-sold" : ""}" href="${open ? "product.html" : "#"}" ${open ? "" : 'data-soon="Only one sample product page exists so far."'}>
      <div class="tile__img">
        <img src="../products/${id}/1.jpg" alt="${brand} ${name}" loading="lazy" width="1400" height="1750">
        <img src="../products/${id}/2.jpg" alt="" loading="lazy" width="1400" height="1750">
        ${sold ? '<span class="stamp display">Sold</span>' : ""}
      </div>
      <div class="tile__meta"><span><strong>${brand}</strong>${name}<br><span class="soft">${size}</span></span><span class="tile__price">${sold ? "Sold" : inr.format(price)}</span></div>
    </a></li>`).join("");
}

if (params.get("sold") === "1") document.documentElement.classList.add("is-sold-page");

const seen = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-seen"); seen.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll(".is-sold, [data-stamp]").forEach((el) => seen.observe(el));

const toast = document.querySelector(".toast");
let toastTimer;
function say(text) {
  toast.textContent = text;
  toast.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("on"), 2600);
}
document.addEventListener("click", (event) => {
  const link = event.target.closest("[data-soon]");
  if (link) { event.preventDefault(); say(link.dataset.soon); }
});

const form = document.querySelector("[data-notify]");
if (form) form.addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("[data-status]").textContent = "You're on the list. (Prototype: nothing was sent.)";
  form.reset();
});

const track = document.querySelector("[data-track]");
if (track) track.addEventListener("scroll", () => {
  document.querySelector("[data-count]").textContent = `${Math.round(track.scrollLeft / track.clientWidth) + 1} / ${track.children.length}`;
}, { passive: true });
