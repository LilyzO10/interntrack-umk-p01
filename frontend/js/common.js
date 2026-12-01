/* InternTrack — konfigurasi + pembantu API yang dikongsi semua halaman */
(function () {
  "use strict";

  var IT = {
    BASE: "https://n8n.demoappchat.com",
    MODE: "production", // "test" -> /webhook-test/...  |  "production" -> /webhook/...

    url: function (path) {
      var prefix = IT.MODE === "test" ? "/webhook-test/" : "/webhook/";
      return IT.BASE.replace(/\/+$/, "") + prefix + path;
    },

    request: function (path, options) {
      var opts = options || {};
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 45000);

      var init = {
        method: opts.method || "GET",
        signal: controller.signal,
        mode: "cors"
      };

      if (opts.body) {
        // application/x-www-form-urlencoded = "simple request" -> tiada preflight CORS,
        // yang gagal pada webhook-test n8n (OPTIONS dibalas 404 tanpa header CORS).
        init.headers = { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" };
        init.body = new URLSearchParams(opts.body).toString();
      }

      return fetch(IT.url(path), init)
        .then(function (res) {
          return res.text().then(function (text) {
            var data = null;
            try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }

            if (!res.ok) {
              var msg = (data && (data.error || data.message)) || ("HTTP " + res.status);
              var err = new Error(msg);
              err.status = res.status;
              throw err;
            }
            if (!data) throw new Error("Respons bukan JSON.");
            return data;
          });
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") {
            err.message = "Permintaan tamat masa. Cuba lagi.";
            throw err;
          }
          if (err && !err.status) {
            err.message = "Tidak dapat menghubungi n8n. Semak: (1) workflow sedang "
              + "'Listening for test event', (2) anda buka halaman melalui http:// "
              + "(Live Server), bukan fail terus dari folder.";
          }
          throw err;
        })
        .finally(function () { clearTimeout(timer); });
    },

    get: function (path) { return IT.request(path, { method: "GET" }); },
    post: function (path, body) { return IT.request(path, { method: "POST", body: body }); },

    /* Satu endpoint, routing ikut aksi di dalam body */
    api: function (action, payload) {
      var body = { action: action };
      if (payload) {
        Object.keys(payload).forEach(function (k) { body[k] = payload[k]; });
      }
      /* Sertakan emel sesi supaya pelayan hanya pulangkan rekod pengguna ini */
      if (action !== "login" && action !== "register") {
        var u = IT.auth && IT.auth.get ? IT.auth.get() : null;
        if (u && u.email && !body.email) { body.email = String(u.email).toLowerCase(); }
      }
      return IT.post("interntrack-api", body);
    },

    statusClass: function (s) {
      var map = {
        "Applied": "chip-applied",
        "Under Review": "chip-review",
        "Interview": "chip-interview",
        "Accepted": "chip-accepted",
        "Rejected": "chip-rejected"
      };
      return map[s] || "chip-plain";
    },

    priorityClass: function (p) {
      var s = String(p || "").toLowerCase();
      if (s === "high") return "prio-high";
      if (s === "low") return "prio-low";
      return "prio-normal";
    },

    fmtDate: function (iso) {
      if (!iso) return "—";
      var d = new Date(iso.length <= 10 ? iso + "T00:00:00" : iso);
      if (isNaN(d.getTime())) return iso;
      return d.toLocaleDateString("ms-MY", { day: "2-digit", month: "short", year: "numeric" });
    },

    fmtTime: function (t) {
      if (!t) return "";
      return String(t).slice(0, 5);
    },

    toast: function (message, kind) {
      var el = document.getElementById("toast");
      if (!el) return;
      el.textContent = message;
      el.className = "toast show" + (kind ? " toast-" + kind : "");
      clearTimeout(IT._t);
      IT._t = setTimeout(function () { el.className = "toast"; }, 4000);
    },

    /* ---- Auth simulasi (localStorage) ---- */
    auth: {
      KEY: "it_user",
      get: function () {
        try { return JSON.parse(localStorage.getItem(IT.auth.KEY) || "null"); } catch (e) { return null; }
      },
      set: function (user) { localStorage.setItem(IT.auth.KEY, JSON.stringify(user)); },
      clear: function () { localStorage.removeItem(IT.auth.KEY); },
      logout: function () { IT.auth.clear(); location.replace("login.html"); }
    }
  };

  // Halaman yang dilindungi: redirect ke login jika tiada sesi.
  // login.html menetapkan window.IT_NO_AUTH = true sebelum skrip ini.
  if (!window.IT_NO_AUTH && !IT.auth.get()) {
    location.replace("login.html");
    return;
  }

  // Isi avatar dengan inisial, sapaan nama, dan pautkan log keluar.
  document.addEventListener("DOMContentLoaded", function () {
    var user = IT.auth.get();
    var name = (user && (user.name || user.email)) || "Pelajar";

    var avatar = document.getElementById("avatar");
    if (avatar) {
      var parts = String(name).split(/[\s@._-]+/).filter(Boolean);
      var initials = (parts[0] || "I").charAt(0);
      if (parts[1]) initials += parts[1].charAt(0);
      avatar.textContent = initials.toUpperCase();
    }

    var greet = document.getElementById("greet");
    if (greet) greet.textContent = String(name).split(" ")[0];

    var out = document.getElementById("logout");
    if (out) {
      out.addEventListener("click", function (e) {
        e.preventDefault();
        IT.auth.logout();
      });
    }
  });

  window.IT = IT;
})();
