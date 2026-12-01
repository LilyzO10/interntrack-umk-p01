/* InternTrack — logik frontend (vanilla JS, tiada build step) */
(function () {
  "use strict";

  // ============================================================
  // KONFIGURASI
  // ============================================================
  var CONFIG = {
    BASE_URL: "https://n8n.demoappchat.com",
    PATH: "interntrack-application",
    MODE: "test" // "test" -> /webhook-test/...  |  "production" -> /webhook/...
  };

  function endpoint() {
    var prefix = CONFIG.MODE === "test" ? "/webhook-test/" : "/webhook/";
    return CONFIG.BASE_URL.replace(/\/+$/, "") + prefix + CONFIG.PATH;
  }

  // ============================================================
  // DOM
  // ============================================================
  var form = document.getElementById("app-form");
  var btn = document.getElementById("submit-btn");
  var statusEl = document.getElementById("form-status");
  var counter = document.getElementById("char-count");
  var resultCard = document.getElementById("result-card");
  var againBtn = document.getElementById("again-btn");

  var fields = {
    student_name: document.getElementById("student_name"),
    email: document.getElementById("email"),
    company: document.getElementById("company"),
    position: document.getElementById("position"),
    application_date: document.getElementById("application_date"),
    status: document.getElementById("status"),
    follow_up_date: document.getElementById("follow_up_date")
  };
  var notesEl = document.getElementById("notes");

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

  // tarikh hari ini sebagai lalai
  fields.application_date.value = new Date().toISOString().slice(0, 10);

  // ============================================================
  // UI helpers
  // ============================================================
  function setStatus(message, kind) {
    statusEl.textContent = message || "";
    statusEl.className = "status" + (kind ? " is-" + kind : "");
  }

  function setError(name, message) {
    var el = fields[name];
    var slot = document.querySelector('[data-error-for="' + name + '"]');
    if (slot) slot.textContent = message || "";
    if (el) {
      el.classList.toggle("invalid", Boolean(message));
      el.setAttribute("aria-invalid", message ? "true" : "false");
    }
  }

  function clearErrors() {
    Object.keys(fields).forEach(function (k) { setError(k, ""); });
    var slot = document.querySelector('[data-error-for="notes"]');
    if (slot) slot.textContent = "";
  }

  function setLoading(loading) {
    btn.disabled = loading;
    btn.classList.toggle("loading", loading);
    btn.querySelector(".btn-label").textContent = loading
      ? "Memproses…"
      : "Simpan & Dapatkan Cadangan";
  }

  // ============================================================
  // Validation
  // ============================================================
  function validate(v) {
    var ok = true;

    if (v.student_name.length < 2) { setError("student_name", "Sila masukkan nama (min. 2 aksara)."); ok = false; }
    if (!EMAIL_RE.test(v.email)) { setError("email", "Sila masukkan emel yang sah."); ok = false; }
    if (v.company.length < 2) { setError("company", "Sila masukkan nama syarikat."); ok = false; }
    if (v.position.length < 2) { setError("position", "Sila masukkan jawatan yang dimohon."); ok = false; }
    if (!v.application_date) { setError("application_date", "Sila pilih tarikh permohonan."); ok = false; }

    if (v.follow_up_date && v.application_date && v.follow_up_date < v.application_date) {
      setError("follow_up_date", "Tarikh susulan tidak boleh sebelum tarikh mohon.");
      ok = false;
    }
    return ok;
  }

  // ============================================================
  // Render
  // ============================================================
  function priorityClass(p) {
    var s = String(p || "").toLowerCase();
    if (s === "high" || s === "tinggi") return "badge-high";
    if (s === "low" || s === "rendah") return "badge-low";
    return "badge-normal";
  }

  function statusClass(st) {
    var map = {
      "Applied": "badge-st-applied",
      "Under Review": "badge-st-review",
      "Interview": "badge-st-interview",
      "Accepted": "badge-st-accepted",
      "Rejected": "badge-st-rejected"
    };
    return map[st] || "badge-neutral";
  }

  function renderResult(d) {
    var badge = document.getElementById("r-priority");
    badge.textContent = d.priority || "Normal";
    badge.className = "badge " + priorityClass(d.priority);

    var st = document.getElementById("r-status");
    st.textContent = d.status || "Applied";
    st.className = "badge " + statusClass(d.status);

    document.getElementById("r-next").textContent = d.next_step || "Tiada cadangan dijana.";
    document.getElementById("r-student").textContent = d.student_name || "—";
    document.getElementById("r-company").textContent = d.company || "—";
    document.getElementById("r-position").textContent = d.position || "—";

    resultCard.hidden = false;
    resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ============================================================
  // Submit
  // ============================================================
  function submit(payload) {
    setLoading(true);
    setStatus("Menghantar maklumat…", "info");

    IT.post("interntrack-application", payload)
      .then(function (data) {
        if (!data || data.success !== true) {
          throw new Error("Respons tidak sah daripada pelayan.");
        }
        return data;
      })
      .then(function (data) {
        renderResult(data);
        setStatus("Berjaya disimpan.", "ok");
        form.reset();
        counter.textContent = "0";
        fields.application_date.value = new Date().toISOString().slice(0, 10);
      })
      .catch(function (err) {
        var msg = err && err.name === "AbortError"
          ? "Permintaan tamat masa. Cuba lagi."
          : "Gagal menghantar: " + (err && err.message ? err.message : "ralat") +
            ". Pastikan workflow n8n aktif atau sedang mendengar.";
        setStatus(msg, "error");
      })
      .finally(function () {
        setLoading(false);
      });
  }

  // ============================================================
  // Events
  // ============================================================
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();
    setStatus("");

    var v = {
      student_name: fields.student_name.value.trim(),
      email: fields.email.value.trim().toLowerCase(),
      company: fields.company.value.trim(),
      position: fields.position.value.trim(),
      application_date: fields.application_date.value,
      status: fields.status.value,
      follow_up_date: fields.follow_up_date.value,
      notes: notesEl.value.trim()
    };

    if (!validate(v)) {
      setStatus("Sila semak medan yang bertanda.", "error");
      return;
    }
    submit(v);
  });

  notesEl.addEventListener("input", function () {
    counter.textContent = String(notesEl.value.length);
  });

  Object.keys(fields).forEach(function (k) {
    fields[k].addEventListener("input", function () { setError(k, ""); });
    fields[k].addEventListener("change", function () { setError(k, ""); });
  });

  againBtn.addEventListener("click", function () {
    resultCard.hidden = true;
    setStatus("");
    fields.student_name.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();
