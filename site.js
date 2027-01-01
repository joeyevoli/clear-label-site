/* Clear Label site settings.
   Everything Hanna or Joe may need to change is in CONFIG. */
// Closet types, shared by the primary, kids' and guest closets. Hours are Hanna's (2027-01-01).
const CLOSET_OPTIONS = [
  { id: "reach-in", name: "Reach-in",     desc: "One closet you reach into",  hours: { organize: 12, products: 24 } },
  { id: "walk-in",  name: "Walk-in",      desc: "A closet you step inside",   hours: { organize: 16, products: 32 } },
  { id: "multi",    name: "Multi-closet", desc: "More than one closet",       hours: { organize: 16, products: 32 } }
];

const CONFIG = {
  // Paste the Acuity scheduling link here once the account exists.
  bookingUrl: "https://app.acuityscheduling.com/schedule.php?owner=41187184&appointmentType=102333948",
  // The address inquiries and emailed quotes go to.
  email: "",
  // Flat amount charged to hold a date. Placeholder until decided.
  deposit: 100,
  // Price per organizer hour, used for spaces that are priced by hours.
  rate: 125,
  // Where the name, email and location are sent (a form service address).
  // Until this is set, the details a visitor types are not saved anywhere.
  leadEndpoint: "https://formspree.io/f/xrpkdwlo",

  // Prices by size, from the model (12/31): $125 per organizer hour.
  // organize = organizing only. products = organizing plus choosing,
  // buying and installing products (the products themselves are billed at cost).
  sizes: {
    small:  { organize: 500,  products: 1250, timeOrganize: "About half a day",            timeProducts: "Two days, team of one" },
    medium: { organize: 1000, products: 2500, timeOrganize: "About half a day, team of two", timeProducts: "Two days, team of two" },
    large:  { organize: 1500, products: 3500, timeOrganize: "One day, team of two",        timeProducts: "Two days, team of two" }
  },

  // Which size each space is. These are Claude's guesses - Hanna to correct.
  spaces: [
    // Kitchen asks a follow-up question. Hours are Hanna's (2027-01-01);
    // the price is hours x rate.
    { id: "kitchen",  name: "Kitchen", question: "How big is your kitchen?", options: [
      { id: "small",  name: "Small",  desc: "One wall",                         hours: { organize: 12, products: 28 } },
      { id: "medium", name: "Medium", desc: "Two walls, or one wall and an island", hours: { organize: 16, products: 32 } },
      { id: "large",  name: "Large",  desc: "A full-room kitchen",              hours: { organize: 24, products: 48 } }
    ] },
    { id: "primary", name: "Primary closet", question: "What kind of closet is it?", options: CLOSET_OPTIONS },
    { id: "pantry",   name: "Pantry",         size: "medium" },
    { id: "kids", name: "Kids' closet", question: "What kind of closet is it?", options: CLOSET_OPTIONS },
    { id: "nursery",  name: "Nursery",        size: "medium" },
    { id: "office",   name: "Home office",    size: "medium" },
    { id: "storage",  name: "Storage space",  size: "medium" },
    { id: "guest", name: "Guest closet", question: "What kind of closet is it?", options: CLOSET_OPTIONS },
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
  const choice = {};          // space id -> chosen option id, for spaces with a follow-up
  const open = new Set();     // spaces whose follow-up is showing
  const optOf = s => s.options && s.options.find(o => o.id === choice[s.id]);
  const priceOf = s => s.options ? CONFIG.rate * optOf(s).hours[mode] : CONFIG.sizes[s.size][mode];
  const timeOf = s => CONFIG.sizes[s.size][mode === "products" ? "timeProducts" : "timeOrganize"];
  const labelOf = s => s.options ? s.name + ", " + optOf(s).name.toLowerCase() : s.name;
  const picked = () => CONFIG.spaces.filter(s => chosen.has(s.id));
  const modeName = () => mode === "products" ? "Organizing with products" : "Organizing only";

  function spaceButton(s) {
    const on = chosen.has(s.id);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "space";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    const meta = s.options ? (on ? optOf(s).name + ": " + optOf(s).desc.toLowerCase() : "Choose one") : timeOf(s);
    const tick = on ? (s.options ? "Remove" : "Added") : (s.options ? "Choose" : "Add");
    b.innerHTML = '<span><span class="name">' + s.name + '</span><span class="meta">' + meta + "</span></span>" +
      '<span class="tick" aria-hidden="true">' + tick + "</span>";
    return b;
  }

  function drawSpaces() {
    grid.innerHTML = "";
    // Spaces with a follow-up question take a full row, so they are listed first.
    [...CONFIG.spaces.filter(s => s.options), ...CONFIG.spaces.filter(s => !s.options)].forEach(s => {
      const b = spaceButton(s);
      if (!s.options) {
        b.addEventListener("click", () => { chosen.has(s.id) ? chosen.delete(s.id) : chosen.add(s.id); draw(); });
        grid.appendChild(b);
        return;
      }
      // A space with a follow-up question: it only counts once an option is chosen.
      const group = document.createElement("div");
      group.className = "space-group";
      b.setAttribute("aria-expanded", open.has(s.id) ? "true" : "false");
      b.addEventListener("click", () => {
        if (chosen.has(s.id)) { chosen.delete(s.id); delete choice[s.id]; open.delete(s.id); }
        else { open.has(s.id) ? open.delete(s.id) : open.add(s.id); }
        draw();
      });
      group.appendChild(b);
      if (open.has(s.id)) {
        const box = document.createElement("div");
        box.className = "opts";
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", s.question);
        box.innerHTML = '<p class="opts-q">' + s.question + "</p>";
        const row = document.createElement("div");
        row.className = "opts-row";
        s.options.forEach(o => {
          const ob = document.createElement("button");
          ob.type = "button";
          ob.className = "opt";
          ob.setAttribute("aria-pressed", choice[s.id] === o.id ? "true" : "false");
          ob.innerHTML = '<span class="name">' + o.name + '</span><span class="meta">' + o.desc + "</span>";
          ob.addEventListener("click", () => { choice[s.id] = o.id; chosen.add(s.id); draw(); });
          row.appendChild(ob);
        });
        box.appendChild(row);
        group.appendChild(box);
      }
      grid.appendChild(group);
    });
  }

  function drawSummary() {
    const p = picked();
    const sum = p.reduce((t, s) => t + priceOf(s), 0);
    list.innerHTML = "";
    p.forEach(s => {
      const li = document.createElement("li");
      li.innerHTML = "<span>" + labelOf(s) + "</span><span>" + (unlocked ? money(priceOf(s)) : "") + "</span>";
      list.appendChild(li);
    });
    empty.hidden = p.length > 0;
    barCount.textContent = p.length + (p.length === 1 ? " space" : " spaces");
    bar.classList.toggle("show", p.length > 0);
    bar.querySelector("a").textContent = unlocked ? "See my price" : "Get my price";

    const showPrice = unlocked && p.length > 0;
    priced.hidden = !showPrice;
    // The form shows as soon as one space is chosen; the price only after it is sent.
    form.hidden = unlocked || p.length === 0;
    getBtn.hidden = unlocked || p.length > 0;
    if (!showPrice) return;

    total.textContent = money(sum);
    if (CONFIG.bookingUrl) {
      book.textContent = "Hold a date with a " + money(CONFIG.deposit) + " deposit";
      book.classList.remove("disabled");
      book.href = CONFIG.bookingUrl;
      after.textContent = "We start at 10 AM. The deposit is refundable up to 24 hours before your start time. The rest is due after the work is done.";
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
      spaces: p.map(labelOf).join(", "),
      total: p.reduce((t, s) => t + priceOf(s), 0)
    };
    lead._subject = "Price request: " + lead.spaces;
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

/* Inquiry forms (call request, moves, offices).
   With leadEndpoint set, the details are sent there. Otherwise, with an email
   set, a ready-to-send email opens. With neither, nothing is saved. */
document.querySelectorAll("form.inquiry").forEach(form => {
  form.addEventListener("submit", e => {
    e.preventDefault();
    const note = form.querySelector(".form-note");
    const subject = form.dataset.subject || "Inquiry";
    const data = Object.fromEntries(new FormData(form).entries());
    const done = form.dataset.success || "Thank you. We'll be in touch.";
    if (CONFIG.leadEndpoint) {
      const btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      fetch(CONFIG.leadEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(Object.assign({ type: subject, _subject: subject }, data))
      }).then(r => {
        if (!r.ok) throw new Error();
        form.reset();
        note.textContent = done;
      }).catch(() => {
        note.textContent = "Something went wrong and this wasn't sent. Please try again.";
      }).finally(() => { btn.disabled = false; });
    } else if (CONFIG.email) {
      const body = Object.entries(data).map(([k, v]) => k + ": " + v).join("\n");
      window.location.href = "mailto:" + CONFIG.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    } else {
      note.textContent = "Draft: this was not sent. Add a form service address in site.js.";
    }
  });
});
