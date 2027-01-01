/* Clear Label site settings.
   Everything Hanna or Joe may need to change is in CONFIG. */
const CONFIG = {
  // Paste the Acuity scheduling link here once the account exists.
  bookingUrl: "",
  // The address inquiries and emailed quotes go to.
  email: "",
  // Flat amount charged to hold a date. Placeholder until decided.
  deposit: 250,
  // Where the name, email and location are sent (a form service address).
  // Until this is set, the details a visitor types are not saved anywhere.
  leadEndpoint: "",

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

/* Quote builder (home page only).
   Prices stay hidden until the visitor gives a name, email and location. */
(function quote() {
  const grid = document.getElementById("spaces");
  if (!grid) return;

  let mode = "products";
  let unlocked = false;
  try { unlocked = sessionStorage.getItem("cl-unlocked") === "1"; } catch (e) {}
  const chosen = new Set();
  const $ = id => document.getElementById(id);
  const list = $("summary-list"), empty = $("summary-empty"), getBtn = $("get-price");
  const form = $("lead-form"), priced = $("priced"), total = $("summary-total");
  const book = $("book-btn"), after = $("book-after"), modeHelp = $("mode-help");
  const bar = $("mobile-bar"), barCount = $("mobile-count");

  const help = {
    products: "We edit and organize the space, then choose, buy and install the bins, dividers and hangers that keep it that way. Products are billed at what they cost us, with no markup. Most clients choose this.",
    organize: "We edit and organize the space using what you already own. A good first step if you've never worked with an organizer."
  };
  const priceOf = s => CONFIG.sizes[s.size][mode];
  const timeOf = s => CONFIG.sizes[s.size][mode === "products" ? "timeProducts" : "timeOrganize"];
  const picked = () => CONFIG.spaces.filter(s => chosen.has(s.id));
  const modeName = () => mode === "products" ? "Organizing with products" : "Organizing only";

  function drawSpaces() {
    grid.innerHTML = "";
    CONFIG.spaces.forEach(s => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "space";
      b.setAttribute("aria-pressed", chosen.has(s.id) ? "true" : "false");
      b.innerHTML = '<span><span class="name">' + s.name + '</span><span class="meta">' + timeOf(s) + "</span></span>" +
        '<span class="tick" aria-hidden="true">' + (chosen.has(s.id) ? "Added" : "Add") + "</span>";
      b.addEventListener("click", () => { chosen.has(s.id) ? chosen.delete(s.id) : chosen.add(s.id); draw(); });
      grid.appendChild(b);
    });
  }

  function drawSummary() {
    const p = picked();
    const sum = p.reduce((t, s) => t + priceOf(s), 0);
    list.innerHTML = "";
    p.forEach(s => {
      const li = document.createElement("li");
      li.innerHTML = "<span>" + s.name + "</span><span>" + (unlocked ? money(priceOf(s)) : "") + "</span>";
      list.appendChild(li);
    });
    empty.hidden = p.length > 0;
    barCount.textContent = p.length + (p.length === 1 ? " space" : " spaces");
    bar.classList.toggle("show", p.length > 0);
    bar.querySelector("a").textContent = unlocked ? "See my price" : "Get my price";

    const showPrice = unlocked && p.length > 0;
    priced.hidden = !showPrice;
    getBtn.hidden = unlocked || !form.hidden;
    getBtn.classList.toggle("disabled", p.length === 0);
    getBtn.disabled = p.length === 0;
    getBtn.textContent = p.length === 0 ? "Choose a space to continue" : "Get my price";
    if (p.length === 0 && !unlocked) form.hidden = true;
    if (!showPrice) return;

    total.textContent = money(sum);
    if (CONFIG.bookingUrl) {
      book.textContent = "Hold a date with a " + money(CONFIG.deposit) + " deposit";
      book.classList.remove("disabled");
      book.href = CONFIG.bookingUrl;
      after.textContent = "The rest is due after the work is done.";
    } else {
      book.textContent = "Deposit opens soon";
      book.classList.add("disabled");
      book.removeAttribute("href");
      after.textContent = "Draft: add the booking link in site.js.";
    }
  }

  function draw() { drawSpaces(); drawSummary(); }

  getBtn.addEventListener("click", () => {
    form.hidden = false;
    getBtn.hidden = true;
    form.querySelector("input").focus();
  });

  form.addEventListener("submit", e => {
    e.preventDefault();
    const d = new FormData(form);
    const p = picked();
    const lead = {
      name: d.get("name"), email: d.get("email"), location: d.get("location"),
      service: modeName(),
      spaces: p.map(s => s.name).join(", "),
      total: p.reduce((t, s) => t + priceOf(s), 0)
    };
    // Sends the details to you. Until leadEndpoint is set, nothing is saved.
    if (CONFIG.leadEndpoint) {
      fetch(CONFIG.leadEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(lead)
      }).catch(() => {});
    }
    unlocked = true;
    try { sessionStorage.setItem("cl-unlocked", "1"); } catch (e) {}
    form.hidden = true;
    $("lead-note").hidden = !!CONFIG.leadEndpoint;
    draw();
    priced.scrollIntoView({ block: "nearest" });
  });

  document.querySelectorAll(".mode button").forEach(btn => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      document.querySelectorAll(".mode button").forEach(x => x.setAttribute("aria-pressed", x === btn ? "true" : "false"));
      modeHelp.textContent = help[mode];
      draw();
    });
  });

  modeHelp.textContent = help[mode];
  draw();
})();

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
