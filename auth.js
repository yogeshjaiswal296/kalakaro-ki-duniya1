/* Customer login system - Kalakaro Ki Duniya
   Demo version: users are saved in the browser's localStorage (see common.js).
   For a real website, login must be handled on a backend/server. */

function currentUser() { return read(K.session, null); }
function setSession(u) { write(K.session, { name: u.name, email: u.email }); }
function logout() {
  try { localStorage.removeItem(K.session); } catch (e) {}
  location.href = "index.html";
}

/* ---------- login page ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("authBtn");
  if (!btn) return;                                   // runs only on index.html
  if (currentUser()) { location.replace("home.html"); return; }   // already logged in

  let mode = "login";

  function setMode(m) {
    mode = m;
    $("tabLogin").classList.toggle("active", m === "login");
    $("tabSignup").classList.toggle("active", m === "signup");
    $("nameRow").classList.toggle("hide", m === "login");
    $("aPass").autocomplete = m === "login" ? "current-password" : "new-password";
    btn.textContent = m === "login" ? "Log in" : "Create account";
    $("authErr").textContent = "";
  }

  function submit() {
    const name = $("aName").value.trim();
    const email = $("aEmail").value.trim().toLowerCase();
    const pass = $("aPass").value;
    const err = $("authErr");

    if (!/^\S+@\S+\.\S+$/.test(email)) return (err.textContent = "Enter a valid email.");
    if (pass.length < 6) return (err.textContent = "Password must be at least 6 characters.");

    const users = DB.users();
    const found = users.find(u => u.email === email);

    if (mode === "signup") {
      if (name.length < 2) return (err.textContent = "Enter your full name.");
      if (found) return (err.textContent = "An account with this email already exists. Please log in.");
      const u = { name, email, pw: hashPw(pass) };
      users.push(u);
      DB.saveUsers(users);
      setSession(u);
    } else {
      if (!found || found.pw !== hashPw(pass)) return (err.textContent = "Incorrect email or password.");
      setSession(found);
    }
    location.href = "home.html";
  }

  $("tabLogin").addEventListener("click", () => setMode("login"));
  $("tabSignup").addEventListener("click", () => setMode("signup"));
  btn.addEventListener("click", submit);
  ["aName", "aEmail", "aPass"].forEach(i =>
    $(i).addEventListener("keydown", e => { if (e.key === "Enter") submit(); }));
});
