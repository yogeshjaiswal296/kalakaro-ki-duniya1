/* Admin + Vendor panel - Kalakaro Ki Duniya
   Admin: adds vendors and gives them a login ID/password.
   Vendor: views their own bookings and Confirms / Rejects them. */

const ID_RULE = /^[a-z0-9._-]{3,20}$/;
const ST_LABEL = { pending: "Pending", confirmed: "Confirmed", rejected: "Rejected" };
const stOf = b => b.status || "pending";

function staffLogout() {
  try { localStorage.removeItem(K.staffSession); } catch (e) {}
  location.href = "admin.html";
}
/* the session holds only the ID; role/active is checked from the staff list every time */
function liveStaff() {
  const s = read(K.staffSession, null);
  if (!s) return null;
  return DB.staff().find(a => a.id === s.id && a.active !== false) || null;
}

/* ================= login page (admin.html) ================= */
function initLogin() {
  if (liveStaff()) { location.replace("dashboard.html"); return; }
  const err = $("staffErr");

  function submit() {
    const id = $("sId").value.trim().toLowerCase();
    const pw = $("sPass").value;
    if (!id || !pw) return (err.textContent = "Enter both Login ID and password.");
    const a = DB.staff().find(x => x.id === id);
    if (!a || a.active === false || a.pw !== hashPw(pw)) return (err.textContent = "Incorrect Login ID or password.");
    write(K.staffSession, { id: a.id });
    location.href = "dashboard.html";
  }
  $("staffBtn").addEventListener("click", submit);
  ["sId", "sPass"].forEach(i => $(i).addEventListener("keydown", e => { if (e.key === "Enter") submit(); }));
}

/* ================= dashboard ================= */
function initDash() {
  const me = liveStaff();
  if (!me) { location.replace("admin.html"); return; }
  $("dName").textContent = me.name;
  $("dRole").textContent = me.role === "admin" ? "Admin" : "Vendor";
  $("dLogout").addEventListener("click", staffLogout);
  if (me.role === "admin") {
    $("adminOnly").classList.remove("hide");
    $("vSubmit").addEventListener("click", addVendor);
    $("bkHeading").textContent = "All Bookings";
  } else {
    $("bkHeading").textContent = "Your Bookings";
  }
  refresh(me);
}

function refresh(me) {
  if (me.role === "admin") { renderStats(); renderVendors(); }
  renderBookings(me);
}

/* ---------- admin: stats ---------- */
function renderStats() {
  const bk = DB.bookings();
  const items = [
    ["Vendors", DB.vendors().length],
    ["Total bookings", bk.length],
    ["Pending", bk.filter(b => stOf(b) === "pending").length],
    ["Confirmed", bk.filter(b => stOf(b) === "confirmed").length]
  ];
  const box = $("dStats");
  box.textContent = "";
  items.forEach(([label, n]) => {
    const c = el("div", "stat");
    c.appendChild(el("strong", "", String(n)));
    c.appendChild(el("span", "", label));
    box.appendChild(c);
  });
}

/* ---------- admin: add vendor + login ---------- */
function addVendor() {
  const f = k => $(k).value.trim();
  const err = $("vErr");
  const name = f("vName"), cat = $("vCat").value, price = parseInt(f("vPrice"), 10);
  const city = f("vCity").replace(/\b\w/g, c => c.toUpperCase());
  const phone = f("vPhone"), info = f("vInfo"), id = f("vLogin").toLowerCase(), pw = $("vPass").value;

  if (name.length < 2) return (err.textContent = "Enter the vendor name.");
  if (city.length < 2) return (err.textContent = "Enter the city.");
  if (!(price > 0)) return (err.textContent = "Enter a valid starting price.");
  if (!/^[6-9]\d{9}$/.test(phone)) return (err.textContent = "Enter the vendor's valid 10-digit WhatsApp number.");
  if (!ID_RULE.test(id)) return (err.textContent = "Login ID must be 3-20 characters (a-z, 0-9, . _ -).");
  if (DB.staff().some(s => s.id === id)) return (err.textContent = "This Login ID is already in use.");
  if (pw.length < 6) return (err.textContent = "Password must be at least 6 characters.");

  const vendors = DB.vendors();
  const vid = vendors.reduce((m, v) => Math.max(m, v.id), 0) + 1;
  vendors.push({ id: vid, name, cat, city, price, rating: 0, info: info || (cat + " service"), wa: "91" + phone, active: true });
  DB.saveVendors(vendors);
  DB.saveStaff(DB.staff().concat([{ id, role: "vendor", name, pw: hashPw(pw), vendorId: vid, active: true }]));

  ["vName", "vCity", "vPrice", "vPhone", "vInfo", "vLogin", "vPass"].forEach(i => ($(i).value = ""));
  err.textContent = "";
  $("vOk").textContent = name + " has been added. Send this to the vendor -> Login ID: " + id + " | Password: the one you set. Login page: admin.html";
  refresh(liveStaff());
}

/* ---------- admin: vendors list ---------- */
function renderVendors() {
  const box = $("vList");
  box.textContent = "";
  const staff = DB.staff();
  DB.vendors().forEach(v => {
    const acc = staff.find(s => s.vendorId === v.id);
    const row = el("div", "d-row");
    const txt = el("div");
    txt.appendChild(el("strong", "", v.name + (v.active === false ? " (hidden)" : "")));
    txt.appendChild(el("span", "", v.cat + " • " + v.city + " • " + inr(v.price) + " • WhatsApp: +" + (v.wa || "-")));
    txt.appendChild(el("span", acc ? "" : "warn", acc ? "Login ID: " + acc.id : "No login created yet"));
    row.appendChild(txt);

    const acts = el("div", "d-actions");
    const mk = (label, cls, fn) => {
      const b = el("button", "d-btn " + cls, label);
      b.type = "button";
      b.addEventListener("click", fn);
      acts.appendChild(b);
    };
    mk(acc ? "Change password" : "Create login", "", () => setLogin(v, acc));
    mk(v.active === false ? "Show" : "Hide", "", () => toggleVendor(v));
    mk("Delete", "danger", () => deleteVendor(v));
    row.appendChild(acts);
    box.appendChild(row);
  });
}

function setLogin(v, acc) {
  const staff = DB.staff();
  if (acc) {
    const pw = prompt("New password for " + v.name + " (at least 6 characters):");
    if (pw === null) return;
    if (pw.length < 6) return alert("Password must be at least 6 characters.");
    staff.find(s => s.id === acc.id).pw = hashPw(pw);
    DB.saveStaff(staff);
    return alert("Password changed.");
  }
  const id = (prompt("Login ID for " + v.name + " (a-z, 0-9, . _ -):") || "").trim().toLowerCase();
  if (!id) return;
  if (!ID_RULE.test(id)) return alert("Login ID must be 3-20 characters (a-z, 0-9, . _ -).");
  if (staff.some(s => s.id === id)) return alert("This Login ID is already in use.");
  const pw = prompt("Password (at least 6 characters):");
  if (pw === null) return;
  if (pw.length < 6) return alert("Password must be at least 6 characters.");
  staff.push({ id, role: "vendor", name: v.name, pw: hashPw(pw), vendorId: v.id, active: true });
  DB.saveStaff(staff);
  refresh(liveStaff());
}

function toggleVendor(v) {
  const list = DB.vendors();
  const t = list.find(x => x.id === v.id);
  t.active = t.active === false;
  DB.saveVendors(list);
  const staff = DB.staff();                      // also disable the hidden vendor's login
  staff.filter(s => s.vendorId === v.id).forEach(s => (s.active = t.active));
  DB.saveStaff(staff);
  refresh(liveStaff());
}

function deleteVendor(v) {
  if (!confirm("Permanently remove " + v.name + "? Its login will be removed too.")) return;
  DB.saveVendors(DB.vendors().filter(x => x.id !== v.id));
  DB.saveStaff(DB.staff().filter(s => s.vendorId !== v.id));
  refresh(liveStaff());
}

/* ---------- bookings (admin: all, vendor: own) ---------- */
function setStatus(id, status) {
  const all = DB.bookings();
  const b = all.find(x => x.id === id);
  if (!b) return;
  b.status = status;
  DB.saveBookings(all);
  refresh(liveStaff());
}

function renderBookings(me) {
  const box = $("dBookings");
  box.textContent = "";
  const order = { pending: 0, confirmed: 1, rejected: 2 };
  const list = DB.bookings()
    .filter(b => me.role === "admin" || b.vendorId === me.vendorId)
    .sort((a, b) => order[stOf(a)] - order[stOf(b)] || a.date.localeCompare(b.date));

  if (!list.length) {
    box.appendChild(el("p", "bk-empty", "No bookings received yet."));
    return;
  }
  list.forEach(b => {
    const st = stOf(b);
    const row = el("div", "d-row");
    const txt = el("div");
    txt.appendChild(el("strong", "", (me.role === "admin" ? b.vendor + " — " : "") + b.type + " • " + b.date));
    txt.appendChild(el("span", "", "Customer: " + b.name + " • " + b.phone));
    txt.appendChild(el("span", "", "Venue: " + b.place));
    if (b.note) txt.appendChild(el("span", "", "Note: " + b.note));
    txt.appendChild(el("span", "badge st-" + st, ST_LABEL[st]));
    row.appendChild(txt);

    const acts = el("div", "d-actions");
    const mk = (label, cls, fn) => {
      const x = el("button", "d-btn " + cls, label);
      x.type = "button";
      x.addEventListener("click", fn);
      acts.appendChild(x);
    };
    if (me.role === "vendor") {
      if (st !== "confirmed") mk("Confirm", "ok", () => setStatus(b.id, "confirmed"));
      if (st !== "rejected") mk("Reject", "danger", () => setStatus(b.id, "rejected"));
    }
    const wa = el("a", "d-btn", "WhatsApp Customer");
    const word = st === "confirmed" ? "has been confirmed" : st === "rejected" ? "is not possible right now" : "has been received, we will reply soon";
    wa.href = "https://wa.me/91" + b.phone + "?text=" +
      encodeURIComponent(`Hello ${b.name}, from ${b.vendor}: your booking for ${b.date} ${word}. - ${BRAND}`);
    wa.target = "_blank";
    wa.rel = "noopener";
    acts.appendChild(wa);
    row.appendChild(acts);
    box.appendChild(row);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if ($("staffBtn")) initLogin();
  else if ($("dashRoot")) initDash();
});
