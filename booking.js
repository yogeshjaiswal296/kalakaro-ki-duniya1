/* Booking system (customer side) - Kalakaro Ki Duniya
   Vendors come from the admin panel. A booking goes to the vendor, who confirms or rejects it. */

const CATEGORIES = ["All", "DJ", "Decoration", "Event Organizer"];
const STATUS_TEXT = { pending: "Waiting for vendor's reply", confirmed: "Confirmed", rejected: "Declined by vendor" };

let state = { cat: "All", city: "All cities", q: "", sort: "rating" };
let current = null;
let VENDORS = [];

const initials = name => name.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
const statusOf = b => b.status || "pending";     // older bookings had no status

/* ---------- filters ---------- */
function buildFilters() {
  const cities = ["All cities", ...Array.from(new Set(VENDORS.map(v => v.city))).sort()];
  cities.forEach(c => { const o = el("option", "", c); o.value = c; $("bkCity").appendChild(o); });
  CATEGORIES.forEach(c => {
    const b = el("button", "bk-tab" + (c === state.cat ? " active" : ""), c);
    b.type = "button";
    b.addEventListener("click", () => {
      state.cat = c;
      document.querySelectorAll(".bk-tab").forEach(t => t.classList.toggle("active", t.textContent === c));
      render();
    });
    $("bkTabs").appendChild(b);
  });
  $("bkCity").addEventListener("change", e => { state.city = e.target.value; render(); });
  $("bkSearch").addEventListener("input", e => { state.q = e.target.value.trim().toLowerCase(); render(); });
  $("bkSort").addEventListener("change", e => { state.sort = e.target.value; render(); });
}

/* ---------- vendor cards ---------- */
function render() {
  const list = VENDORS.filter(v =>
    (state.cat === "All" || v.cat === state.cat) &&
    (state.city === "All cities" || v.city === state.city) &&
    (!state.q || v.name.toLowerCase().includes(state.q))
  );
  if (state.sort === "low") list.sort((a, b) => a.price - b.price);
  else if (state.sort === "high") list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => b.rating - a.rating);

  $("bkCount").textContent = list.length + " options found";
  const grid = $("bkGrid");
  grid.textContent = "";

  if (!list.length) {
    grid.appendChild(el("p", "bk-empty", "No one found in this city yet. Try another city or category."));
    return;
  }
  list.forEach(v => {
    const card = el("article", "bk-card");
    card.appendChild(el("div", "bk-avatar", initials(v.name)));
    card.appendChild(el("h3", "", v.name));
    card.appendChild(el("p", "bk-tag", v.cat + " • " + v.city));
    card.appendChild(el("p", "bk-info", v.info));
    const row = el("div", "bk-row");
    row.appendChild(el("span", "bk-price", "Starts at " + inr(v.price)));
    row.appendChild(el("span", "bk-rate", v.rating ? "★ " + v.rating.toFixed(1) : "New"));
    card.appendChild(row);
    const btn = el("button", "bk-btn", "Book now");
    btn.type = "button";
    btn.addEventListener("click", () => openModal(v));
    card.appendChild(btn);
    grid.appendChild(card);
  });
}

/* ---------- modal ---------- */
function openModal(v) {
  current = v;
  $("bkTitle").textContent = "Book " + v.name;
  $("bkMeta").textContent = v.cat + " • " + v.city + " • " + "Starts at " + inr(v.price);
  $("bkFields").hidden = false;
  $("bkDone").hidden = true;
  $("bkErr").textContent = "";
  $("fName").value = (currentUser() || {}).name || "";
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  $("fDate").min = today.toISOString().slice(0, 10);
  $("bkModal").classList.add("open");
  $("bkModal").setAttribute("aria-hidden", "false");
  $("fName").focus();
}
function closeModal() {
  $("bkModal").classList.remove("open");
  $("bkModal").setAttribute("aria-hidden", "true");
}

function submitBooking() {
  const name = $("fName").value.trim();
  const phone = $("fPhone").value.trim();
  const date = $("fDate").value;
  const place = $("fPlace").value.trim();
  const err = $("bkErr");

  if (name.length < 2) return (err.textContent = "Enter your full name.");
  if (!/^[6-9]\d{9}$/.test(phone)) return (err.textContent = "Enter a valid 10-digit mobile number.");
  if (!date) return (err.textContent = "Choose the event date.");
  if (date < $("fDate").min) return (err.textContent = "You cannot choose a past date.");
  if (!place) return (err.textContent = "Enter the event venue.");

  const all = DB.bookings();
  if (all.some(b => b.vendorId === current.id && b.date === date && statusOf(b) !== "rejected")) {
    return (err.textContent = current.name + " is already booked on this date. Please choose another date.");
  }

  const booking = {
    id: Date.now(), vendorId: current.id, vendor: current.name, cat: current.cat, city: current.city,
    email: currentUser().email, status: "pending",
    name, phone, date, place, type: $("fType").value, note: $("fNote").value.trim()
  };
  all.push(booking);
  DB.saveBookings(all);
  renderMine();

  const msg = `Hello, I am ${name}. I would like to book ${booking.vendor} (${booking.cat}, ${booking.city}) for a ${booking.type} ` +
              `on ${date}. Venue: ${place}. Mobile: ${phone}.` + (booking.note ? " Note: " + booking.note : "") +
              ` (Booking ID: ${booking.id}) - ${BRAND}`;
  $("bkWa").href = "https://wa.me/" + (current.wa || OWNER_WHATSAPP) + "?text=" + encodeURIComponent(msg);
  $("bkDoneText").textContent = "Your booking request for " + booking.vendor + " on " + date + " has been saved. " +
    "Once the vendor confirms, the status will change here in 'My Bookings'. For a quicker reply, also send the details on WhatsApp.";
  $("bkFields").hidden = true;
  $("bkDone").hidden = false;
  ["fName", "fPhone", "fDate", "fPlace", "fNote"].forEach(i => ($(i).value = ""));
}

/* ---------- my bookings ---------- */
function renderMine() {
  const box = $("bkMine");
  box.textContent = "";
  const me = currentUser();
  const list = DB.bookings().filter(b => b.email === me.email).sort((a, b) => a.date.localeCompare(b.date));
  if (!list.length) {
    $("mineCount").textContent = "";
    box.appendChild(el("p", "bk-empty", "You have no bookings yet. Book someone from above."));
    return;
  }
  $("mineCount").textContent = "You have " + list.length + " booking(s) in total";
  list.forEach(b => {
    const st = statusOf(b);
    const row = el("div", "bk-mine-row");
    const txt = el("div");
    txt.appendChild(el("strong", "", b.vendor));
    txt.appendChild(el("span", "", b.type + " • " + b.date + " • " + b.place));
    txt.appendChild(el("span", "badge st-" + st, STATUS_TEXT[st] || st));
    row.appendChild(txt);
    const x = el("button", "bk-cancel", "Cancel");
    x.type = "button";
    x.addEventListener("click", () => {
      if (!confirm("Cancel your booking with " + b.vendor + "?")) return;
      DB.saveBookings(DB.bookings().filter(i => i.id !== b.id));
      renderMine();
    });
    row.appendChild(x);
    box.appendChild(row);
  });
}

/* ---------- init ---------- */
document.addEventListener("DOMContentLoaded", () => {
  if (!$("bkGrid")) return;                               // runs only on home.html
  const me = currentUser();
  if (!me) { location.replace("index.html"); return; }    // this page cannot be opened without logging in
  VENDORS = DB.vendors().filter(v => v.active !== false);
  $("userName").textContent = me.name;
  $("logoutBtn").addEventListener("click", logout);
  buildFilters();
  render();
  renderMine();
  $("bkClose").addEventListener("click", closeModal);
  $("bkSubmit").addEventListener("click", submitBooking);
  $("bkModal").addEventListener("click", e => { if (e.target === $("bkModal")) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
  $("fPhone").addEventListener("input", e => { e.target.value = e.target.value.replace(/\D/g, ""); });
});
