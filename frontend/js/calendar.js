/* InternTrack — kalendar temu duga + borang tambah */
(function () {
  "use strict";

  var DOW = ["Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu", "Ahad"];
  var MONTHS = ["Januari", "Februari", "Mac", "April", "Mei", "Jun",
                "Julai", "Ogos", "September", "Oktober", "November", "Disember"];

  var interviews = [];
  var cursor = new Date();
  cursor.setDate(1);

  var grid = document.getElementById("cal-grid");
  var title = document.getElementById("cal-title");
  var form = document.getElementById("iv-form");
  var submitBtn = document.getElementById("iv-submit");
  var statusEl = document.getElementById("iv-status");

  var typeSel = document.getElementById("iv_type");
  var wrapLoc = document.getElementById("wrap-location");
  var wrapLink = document.getElementById("wrap-link");

  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function iso(d) {
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function renderCalendar() {
    var y = cursor.getFullYear();
    var m = cursor.getMonth();
    title.textContent = MONTHS[m] + " " + y;
    grid.textContent = "";

    DOW.forEach(function (d) { grid.appendChild(el("div", "cal-dow", d.slice(0, 3))); });

    var first = new Date(y, m, 1);
    var offset = (first.getDay() + 6) % 7; // Isnin = 0
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var prevDays = new Date(y, m, 0).getDate();
    var today = iso(new Date());

    for (var i = 0; i < offset; i++) {
      var cellPrev = el("div", "cal-day out");
      cellPrev.appendChild(el("div", "d", String(prevDays - offset + i + 1)));
      grid.appendChild(cellPrev);
    }

    for (var d = 1; d <= daysInMonth; d++) {
      var dateStr = iso(new Date(y, m, d));
      var cell = el("div", "cal-day");
      if (dateStr === today) cell.className += " today";
      cell.appendChild(el("div", "d", String(d)));

      var dayEvents = interviews.filter(function (iv) { return iv.interview_date === dateStr; });
      if (dayEvents.length) cell.className += " has";
      dayEvents.slice(0, 2).forEach(function (iv) {
        cell.appendChild(el("div", "cal-event", IT.fmtTime(iv.interview_time) + " " + (iv.company || "")));
      });
      if (dayEvents.length > 2) cell.appendChild(el("div", "cal-event", "+" + (dayEvents.length - 2) + " lagi"));

      grid.appendChild(cell);
    }

    var total = offset + daysInMonth;
    var trail = (7 - (total % 7)) % 7;
    for (var t = 1; t <= trail; t++) {
      grid.appendChild(el("div", "cal-day out")).appendChild(el("div", "d", String(t)));
    }
  }

  function load() {
    IT.api("list_interviews")
      .then(function (data) {
        interviews = (data && data.interviews) || [];
        renderCalendar();
        fillPrepSelect();
      })
      .catch(function (err) {
        IT.toast("Gagal memuatkan temu duga: " + err.message, "error");
        renderCalendar();
      });
  }

  function fillPrepSelect() {
    var sel = document.getElementById("prep-select");
    var current = sel.value;
    sel.textContent = "";
    var first = el("option", null, "— Pilih temu duga —");
    first.value = "";
    sel.appendChild(first);
    interviews.forEach(function (iv) {
      var o = el("option", null, (iv.company || "") + " · " + (iv.position || "") + " · " + IT.fmtDate(iv.interview_date));
      o.value = String(iv.id);
      sel.appendChild(o);
    });
    if (current) sel.value = current;
  }

  document.getElementById("prep-btn").addEventListener("click", function () {
    var sel = document.getElementById("prep-select");
    var host = document.getElementById("prep-result");
    var iv = interviews.filter(function (x) { return String(x.id) === sel.value; })[0];
    var button = this;

    host.textContent = "";
    if (!iv) { IT.toast("Pilih temu duga dahulu.", "error"); return; }

    button.disabled = true;
    host.appendChild(el("div", "empty", "AI sedang menjana soalan…"));

    IT.api("prep", {
      company: iv.company,
      position: iv.position,
      interview_type: iv.interview_type,
      notes: iv.notes || ""
    })
      .then(function (d) {
        host.textContent = "";
        var ol = el("ol");
        ol.style.paddingLeft = "20px";
        ol.style.margin = "0 0 12px";
        (d.questions || []).forEach(function (q) { ol.appendChild(el("li", null, q)); });
        host.appendChild(ol);
        if (d.tips) host.appendChild(el("p", "improvement", d.tips));
      })
      .catch(function (e) {
        host.textContent = "";
        host.appendChild(el("div", "empty", "Gagal menjana: " + e.message));
      })
      .finally(function () { button.disabled = false; });
  });

  function setError(name, message) {
    var slot = document.querySelector('[data-error-for="' + name + '"]');
    if (slot) slot.textContent = message || "";
    var input = document.getElementById(name);
    if (input) input.classList.toggle("invalid", Boolean(message));
  }

  function clearErrors() {
    ["iv_student", "iv_email", "iv_company", "iv_position", "iv_date", "iv_time", "iv_location", "iv_link"]
      .forEach(function (n) { setError(n, ""); });
    statusEl.textContent = "";
    statusEl.className = "status";
  }

  function toggleType() {
    var t = typeSel.value;
    wrapLink.hidden = t !== "Online";
    wrapLoc.hidden = t !== "On-site";
  }

  function loading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle("loading", on);
    submitBtn.querySelector(".btn-label").textContent = on ? "Menyimpan…" : "Simpan Temu Duga";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();

    var payload = {
      student_name: document.getElementById("iv_student").value.trim(),
      email: document.getElementById("iv_email").value.trim().toLowerCase(),
      company: document.getElementById("iv_company").value.trim(),
      position: document.getElementById("iv_position").value.trim(),
      interview_date: document.getElementById("iv_date").value,
      interview_time: document.getElementById("iv_time").value,
      interview_type: typeSel.value,
      location: document.getElementById("iv_location").value.trim(),
      meeting_link: document.getElementById("iv_link").value.trim(),
      notes: document.getElementById("iv_notes").value.trim()
    };

    var bad = false;
    if (payload.student_name.length < 2) { setError("iv_student", "Sila masukkan nama."); bad = true; }
    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(payload.email)) { setError("iv_email", "Emel tidak sah."); bad = true; }
    if (payload.company.length < 2) { setError("iv_company", "Sila masukkan syarikat."); bad = true; }
    if (payload.position.length < 2) { setError("iv_position", "Sila masukkan jawatan."); bad = true; }
    if (!payload.interview_date) { setError("iv_date", "Pilih tarikh."); bad = true; }
    if (!payload.interview_time) { setError("iv_time", "Pilih masa."); bad = true; }
    if (payload.interview_type === "Online" && payload.meeting_link.length < 5) { setError("iv_link", "Pautan diperlukan untuk temu duga online."); bad = true; }
    if (payload.interview_type === "On-site" && payload.location.length < 2) { setError("iv_location", "Lokasi diperlukan."); bad = true; }

    if (bad) { statusEl.textContent = "Sila semak medan bertanda."; statusEl.className = "status is-error"; return; }

    loading(true);
    statusEl.textContent = "Menyimpan…";
    statusEl.className = "status is-info";

    IT.api("create_interview", payload)
      .then(function (data) {
        statusEl.textContent = "Temu duga disimpan.";
        statusEl.className = "status is-ok";
        IT.toast("Temu duga disimpan", "ok");
        form.reset();
        toggleType();

        /* Kemas kini senarai setempat — jangan panggil pelayan lagi,
           kerana mod test n8n hanya melayan SATU permintaan. */
        interviews.push({
          id: (data && data.recordId) || Date.now(),
          company: payload.company,
          position: payload.position,
          interview_date: payload.interview_date,
          interview_time: payload.interview_time,
          interview_type: payload.interview_type,
          location: payload.location,
          meeting_link: payload.meeting_link,
          notes: payload.notes,
          reminder_status: "pending"
        });
        renderCalendar();
        fillPrepSelect();
      })
      .catch(function (err) {
        statusEl.textContent = "Gagal: " + err.message;
        statusEl.className = "status is-error";
      })
      .finally(function () { loading(false); });
  });

  document.getElementById("prev").addEventListener("click", function () {
    cursor.setMonth(cursor.getMonth() - 1);
    renderCalendar();
  });

  document.getElementById("next").addEventListener("click", function () {
    cursor.setMonth(cursor.getMonth() + 1);
    renderCalendar();
  });

  typeSel.addEventListener("change", toggleType);

  toggleType();
  load();
})();
