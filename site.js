/* Clear Label site settings.
   Everything Hanna or Joe may need to change is in CONFIG. */
const CONFIG = {
  // Paste the Acuity scheduling link here once the account exists.
  bookingUrl: "",
  // The address inquiries and emailed quotes go to.
  email: "",
  // Flat amount charged to hold a date. Placeholder until decided.
  deposit: 250,

  // Prices by size, from the model (12/31): $125 per organizer hour.
  // organize = organizing only. products = organizing plus choosing,
  // buying and installing products (the products themselves are billed at cost).
  sizes: {
    small:  { organize: 500,  products: 1250, timeOrganize: "About half a day",            timeProducts: "Two visits" },
    medium: { organize: 1000, products: 2500, timeOrganize: "About half a day, team of two", timeProducts: "Two days, team of two" },
    large:  { organize: 1500, products: 3500, timeOrganize: "One day, team of two",        timeProducts: "Two days, team of two" }
  },

  // Which size each space is. These are Claude's guesses - Hanna to correct.
  spaces: [
    { id: "kitchen",  name: "Kitchen",        size: "large" },
    { id: "primary",  name: "Primary closet", size: "large" },
    { id: "pantry",   name: "Pantry",         size: "medium" },
    { id: "kids",     name: "Kids' closet",   size: "medium" },
    { id: "nursery",  name: "Nursery",        size: "medium" },
    { id: "office",   name: "Home office",    size: "medium" },
    { id: "storage",  name: "Storage space",  size: "medium" },
    { id: "guest",    name: "Guest closet",   size: "small" },
    { id: "entry",    name: "Entry closet",   size: "small" },
    { id: "linen",    name: "Linen closet",   size: "small" },
    { id: "bath",     name: "Bathroom",       size: "small" }
  ]
};

const money = n => "$" + n.toLocaleString("en-US");

/* Mobile menu */
document.querySelectorAll(".nav-toggle").forEach(btn => {
  btn.addEventListener("click", () => {
    const nav = document.querySelector(".nav");
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
});

/* Quote builder (home page only) */
(function quote() {
  const grid = document.getElementById("spaces");
  if (!grid) return;

  let mode = "products";
  const chosen = new Set();
  const list = document.getElementById("summary-list");
  const empty = document.getElementById("summary-empty");
  const total = document.getElementById("summary-total");
  const book = document.getElementById("book-btn");
  const after = document.getElementById("book-after");
  const modeHelp = document.getElementById("mode-help");

  const help = {
    products: "We edit and organize the space, then choose, buy and install the bins, dividers and hangers that keep it that way. Products are billed at what they cost us, with no markup. Most clients choose this.",
    organize: "We edit and organize the space using what you already own. A good first step if you've never worked with an organizer."
  };

  const priceOf = s => CONFIG.sizes[s.size][mode];
  const timeOf = s => CONFIG.sizes[s.size][mode === "products" ? "timeProducts" : "timeOrganize"];

  function drawSpaces() {
    grid.innerHTML = "";
    CONFIG.spaces.forEach(s => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "space";
      b.setAttribute("aria-pressed", chosen.has(s.id) ? "true" : "false");
      b.innerHTML =
        '<span><span class="name">' + s.name + '</span><span class="meta">' + timeOf(s) + "</span></span>" +
        '<span class="price">' + money(priceOf(s)) + "</span>";
      b.addEventListener("click", () => {
        chosen.has(s.id) ? chosen.delete(s.id) : chosen.add(s.id);
        draw();
      });
      grid.appendChild(b);
    });
  }

  function drawSummary() {
    const picked = CONFIG.spaces.filter(s => chosen.has(s.id));
    list.innerHTML = "";
    picked.forEach(s => {
      const li = document.createElement("li");
      li.innerHTML = "<span>" + s.name + "</span><span>" + money(priceOf(s)) + "</span>";
      list.appendChild(li);
    });
    const sum = picked.reduce((t, s) => t + priceOf(s), 0);
    empty.hidden = picked.length > 0;
    total.textContent = money(sum);
    document.getElementById("mobile-total").textContent = money(sum);
    document.getElementById("mobile-bar").classList.toggle("show", picked.length > 0);

    const ready = picked.length > 0;
    if (!ready) {
      book.textContent = "Choose a space to continue";
      book.classList.add("disabled");
      book.removeAttribute("href");
      after.textContent = "";
    } else if (CONFIG.bookingUrl) {
      book.textContent = "Choose a date";
      book.classList.remove("disabled");
      book.href = CONFIG.bookingUrl;
      after.textContent = money(CONFIG.deposit) + " holds your date. The rest is due after the work is done.";
    } else if (CONFIG.email) {
      const lines = picked.map(s => "- " + s.name + ": " + money(priceOf(s))).join("\n");
      const body = "I'd like to book:\n" + lines + "\nTotal: " + money(sum) +
        "\n(" + (mode === "products" ? "Organizing with products" : "Organizing only") + ")\n\nDates that work for me:\n";
      book.textContent = "Request a date";
      book.classList.remove("disabled");
      book.href = "mailto:" + CONFIG.email + "?subject=" + encodeURIComponent("Booking request") + "&body=" + encodeURIComponent(body);
      after.textContent = "We'll reply with available dates.";
    } else {
      book.textContent = "Booking opens soon";
      book.classList.add("disabled");
      book.removeAttribute("href");
      after.textContent = "Draft: add the booking link or an email address in site.js.";
    }
  }

  function draw() { drawSpaces(); drawSummary(); }

  document.querySelectorAll(".mode button").forEach(btn => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      document.querySelectorAll(".mode button").forEach(x =>
        x.setAttribute("aria-pressed", x === btn ? "true" : "false"));
      modeHelp.textContent = help[mode];
      draw();
    });
  });

  modeHelp.textContent = help[mode];
  draw();
})();

/* Hero shelf: show real prices from CONFIG so the two never disagree */
document.querySelectorAll("[data-shelf]").forEach(el => {
  const s = CONFIG.spaces.find(x => x.id === el.dataset.shelf);
  if (s) el.textContent = "From " + money(CONFIG.sizes[s.size].organize);
});

/* Inquiry forms: compose an email until a form service is chosen */
document.querySelectorAll("form.inquiry").forEach(form => {
  form.addEventListener("submit", e => {
    e.preventDefault();
    const note = form.querySelector(".form-note");
    if (!CONFIG.email) {
      note.textContent = "Draft: add an email address in site.js and this form will open a ready-to-send email.";
      return;
    }
    const data = new FormData(form);
    const body = Array.from(data.entries()).map(([k, v]) => k + ": " + v).join("\n");
    window.location.href = "mailto:" + CONFIG.email +
      "?subject=" + encodeURIComponent(form.dataset.subject || "Inquiry") +
      "&body=" + encodeURIComponent(body);
  });
});
