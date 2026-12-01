/* InternTrack — login / daftar (simulasi, tanpa sesi pelayan) */
(function () {
  "use strict";

  var mode = "login"; // "login" | "register"

  var form = document.getElementById("auth-form");
  var btn = document.getElementById("auth-submit");
  var statusEl = document.getElementById("auth-status");
  var nameField = document.getElementById("field-name");
  var tabLogin = document.getElementById("tab-login");
  var tabRegister = document.getElementById("tab-register");

  var fullName = document.getElementById("full_name");
  var email = document.getElementById("email");
  var password = document.getElementById("password");

  function setMode(next) {
    mode = next;
    var isReg = mode === "register";
    nameField.hidden = !isReg;
    tabLogin.classList.toggle("active", !isReg);
    tabRegister.classList.toggle("active", isReg);
    btn.querySelector(".btn-label").textContent = isReg ? "Daftar" : "Masuk";
    password.setAttribute("autocomplete", isReg ? "new-password" : "current-password");
    clearErrors();
    statusEl.textContent = "";
    statusEl.className = "status";
  }

  function setError(name, message) {
    var slot = document.querySelector('[data-error-for="' + name + '"]');
    if (slot) slot.textContent = message || "";
    var input = document.getElementById(name);
    if (input) input.classList.toggle("invalid", Boolean(message));
  }

  function clearErrors() {
    ["full_name", "email", "password"].forEach(function (n) { setError(n, ""); });
  }

  function loading(on) {
    btn.disabled = on;
    btn.classList.toggle("loading", on);
    btn.querySelector(".btn-label").textContent = on
      ? "Memproses…"
      : (mode === "register" ? "Daftar" : "Masuk");
  }

  function submitLogin(payload) {
    return IT.api("login", payload).then(function (data) {
      if (!data || data.success !== true || !data.user) {
        throw new Error((data && data.error) || "Emel atau kata laluan tidak sah.");
      }
      IT.auth.set({ name: data.user.name, email: data.user.email });
      statusEl.textContent = "Berjaya. Membuka papan pemuka…";
      statusEl.className = "status is-ok";
      setTimeout(function () { location.replace("dashboard.html"); }, 500);
    });
  }

  function submitRegister(payload) {
    return IT.api("register", payload).then(function (data) {
      if (!data || data.success !== true) {
        var msg = (data && data.error) || "Pendaftaran gagal.";
        if (/sudah didaftarkan/i.test(msg)) {
          setError("email", "Emel ini sudah ada akaun. Sila guna tab Masuk.");
          msg = "Emel ini sudah didaftarkan. Sila klik tab “Masuk” untuk log masuk.";
        }
        throw new Error(msg);
      }
      IT.auth.set({ name: data.user.name, email: data.user.email });
      statusEl.textContent = "Akaun dicipta. Membuka papan pemuka…";
      statusEl.className = "status is-ok";
      setTimeout(function () { location.replace("dashboard.html"); }, 600);
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();
    statusEl.textContent = "";
    statusEl.className = "status";

    var payload = {
      email: email.value.trim().toLowerCase(),
      password: password.value
    };
    var bad = false;

    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(payload.email)) {
      setError("email", "Emel tidak sah.");
      bad = true;
    }
    if (payload.password.length < 6) {
      setError("password", "Kata laluan sekurang-kurangnya 6 aksara.");
      bad = true;
    }
    if (mode === "register") {
      payload.full_name = fullName.value.trim();
      if (payload.full_name.length < 2) {
        setError("full_name", "Sila masukkan nama penuh.");
        bad = true;
      }
    }
    if (bad) { statusEl.textContent = "Sila semak medan bertanda."; statusEl.className = "status is-error"; return; }

    loading(true);
    statusEl.textContent = mode === "register" ? "Mendaftar…" : "Mengesahkan…";
    statusEl.className = "status is-info";

    var action = mode === "register" ? submitRegister : submitLogin;
    action(payload)
      .catch(function (err) {
        statusEl.textContent = err && err.message ? err.message : "Gagal.";
        statusEl.className = "status is-error";
      })
      .finally(function () { loading(false); });
  });

  tabLogin.addEventListener("click", function () { setMode("login"); });
  tabRegister.addEventListener("click", function () { setMode("register"); });

  [fullName, email, password].forEach(function (n) {
    n.addEventListener("input", function () {
      setError(n.id, "");
    });
  });

  setMode("login");

  // Jika sudah ada sesi, terus ke papan pemuka.
  if (IT.auth.get()) location.replace("dashboard.html");
})();
