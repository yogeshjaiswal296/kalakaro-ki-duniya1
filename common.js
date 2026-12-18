/* Common helpers - Kalakaro Ki Duniya
   Demo version: all data is stored in the browser's localStorage.
   For a real website, replace the DB functions below with a backend (Firebase / Supabase);
   the rest of the code stays the same. */

const BRAND = "Kalakaro Ki Duniya";

/* Fallback number (with 91) for vendors who have not provided their own WhatsApp */
const OWNER_WHATSAPP = "918450880874";

/* Default admin account, created on first run  -->  CHANGE this before going LIVE */
const DEFAULT_ADMIN = { id: "yogesh", pass: "yogesh296@#" };

const K = {
  users: "ambuj_users_v1",          // customers
  session: "ambuj_session_v1",      // customer login
  bookings: "ambuj_bookings_v1",
  vendors: "kd_vendors_v1",
  staff: "kd_staff_v1",             // admin + vendor accounts
  staffSession: "kd_staff_session_v1"
};

const $ = id => document.getElementById(id);
const inr = n => "₹" + n.toLocaleString("en-IN");
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function read(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
  catch (e) { return fallback; }
}
function write(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
}

function hashPw(s) {               // simple demo hash, the password is not stored as plain text
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

/* Sample vendors - you can remove them or add new ones from the admin panel */
const SEED_VENDORS = [
  { id: 1,  name: "Ambuj DJ Amahiya",     cat: "DJ",              city: "Bhopal",   price: 8000,  rating: 4.9, info: "DJ + Sound + Lighting, 4 bass box setup" },
  { id: 2,  name: "Raja Sound Studio",    cat: "DJ",              city: "Indore",   price: 9500,  rating: 4.6, info: "Special DJ for wedding processions (baraat)" },
  { id: 3,  name: "Beat Masters",         cat: "DJ",              city: "Jabalpur", price: 7000,  rating: 4.4, info: "Birthday & party DJ night" },
  { id: 4,  name: "Mahakal DJ Sound",     cat: "DJ",              city: "Ujjain",   price: 6500,  rating: 4.7, info: "Sound for Kirtan, Ramayan and Navratri" },
  { id: 5,  name: "Shree Flower Decor",   cat: "Decoration",      city: "Bhopal",   price: 12000, rating: 4.8, info: "Stage, mandap and flower decoration" },
  { id: 6,  name: "Royal Tent & Decor",   cat: "Decoration",      city: "Indore",   price: 15000, rating: 4.5, info: "Tent, lighting and theme decoration" },
  { id: 7,  name: "Sapno Ki Sajavat",     cat: "Decoration",      city: "Gwalior",  price: 9000,  rating: 4.3, info: "Birthday balloon and theme decor" },
  { id: 8,  name: "Gold Star Decorators", cat: "Decoration",      city: "Jabalpur", price: 11000, rating: 4.6, info: "Wedding stage and entry gate" },
  { id: 9,  name: "Shubh Event Planners", cat: "Event Organizer", city: "Bhopal",   price: 35000, rating: 4.7, info: "Complete wedding planning, from catering to decor" },
  { id: 10, name: "Dream Events MP",      cat: "Event Organizer", city: "Indore",   price: 40000, rating: 4.8, info: "Corporate and wedding events" },
  { id: 11, name: "Celebration Hub",      cat: "Event Organizer", city: "Gwalior",  price: 25000, rating: 4.2, info: "Birthday, anniversary and party management" },
  { id: 12, name: "Utsav Event Co.",      cat: "Event Organizer", city: "Ujjain",   price: 22000, rating: 4.5, info: "Religious and social events" }
].map(v => Object.assign({ wa: OWNER_WHATSAPP, active: true }, v));

/* ---------- "database" ---------- */
const DB = {
  users:        () => read(K.users, []),
  saveUsers:    l => write(K.users, l),
  vendors() {
    let v = read(K.vendors, null);
    if (!v) { v = SEED_VENDORS; write(K.vendors, v); }
    return v;
  },
  saveVendors:  l => write(K.vendors, l),
  bookings:     () => read(K.bookings, []),
  saveBookings: l => write(K.bookings, l),
  staff:        () => read(K.staff, []),
  saveStaff:    l => write(K.staff, l)
};

/* create the admin account on first run */
function ensureAdmin() {
  if (!DB.staff().some(s => s.role === "admin")) {
    DB.saveStaff(DB.staff().concat([{
      id: DEFAULT_ADMIN.id, role: "admin", name: "Admin",
      pw: hashPw(DEFAULT_ADMIN.pass), active: true
    }]));
  }
}
ensureAdmin();
