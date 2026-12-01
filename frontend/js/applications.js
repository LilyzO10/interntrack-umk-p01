/* InternTrack — senarai permohonan: cari, tapis, susun, kemas kini status */
(function () {
  "use strict";

  var STATUSES = ["Applied", "Under Review", "Interview", "Accepted", "Rejected"];
  var all = [];
  var host = document.getElementById("host");
  var q = document.getElementById("q");
  var filterStatus = document.getElementById("filter-status");
  var sortBy = document.getElementById("sort");
  var countEl = document.getElementById("count");

  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function visible() {
    var term = q.value.trim().toLowerCase();
    var st = filterStatus.value;
    var rows = all.filter(function (r) {
      var hay = ((r.company || "") + " " + (r.position || "")).toLowerCase();
      if (term && hay.indexOf(term) < 0) return false;
      if (st && r.status !== st) return false;
      return true;
    });

    if (sortBy.value === "date-asc") {
      rows.sort(function (a, b) { return (a.application_date || "") < (b.application_date || "") ? -1 : 1; });
    } else if (sortBy.value === "company") {
      rows.sort(function (a, b) { return (a.company || "").localeCompare(b.company || ""); });
    } else {
      rows.sort(function (a, b) { return (a.application_date || "") > (b.application_date || "") ? -1 : 1; });
    }
    return rows;
  }

  function updateStatus(id, status, select) {
    select.disabled = true;
    IT.post("interntrack-update", { id: id, status: status })
      .then(function () {
        var row = all.filter(function (r) { return r.id === id; })[0];
        if (row) row.status = status;
        render();
        IT.toast("Status dikemas kini: " + status, "ok");
      })
      .catch(function (err) {
        IT.toast("Gagal kemas kini: " + err.message, "error");
        select.value = (all.filter(function (r) { return r.id === id; })[0] || {}).status || status;
      })
      .finally(function () { select.disabled = false; });
  }

  function render() {
    var rows = visible();
    countEl.textContent = rows.length + " / " + all.length + " permohonan";
    host.textContent = "";

    if (!all.length) {
      host.appendChild(el("div", "empty", "Belum ada permohonan direkod. Tambah melalui halaman Tambah Permohonan."));
      return;
    }
    if (!rows.length) {
      host.appendChild(el("div", "empty", "Tiada permohonan sepadan dengan carian atau tapisan."));
      return;
    }

    var wrap = el("div", "table-wrap");
    var table = el("table", "data");
    var thead = el("thead");
    var hr = el("tr");
    ["Syarikat", "Jawatan", "Mohon", "Susulan", "Keutamaan", "Cadangan AI", "Status"].forEach(function (h) {
      hr.appendChild(el("th", null, h));
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = el("tbody");
    rows.forEach(function (r) {
      var tr = el("tr");
      tr.appendChild(el("td", null, r.company || "—"));
      tr.appendChild(el("td", "muted", r.position || "—"));
      tr.appendChild(el("td", null, IT.fmtDate(r.application_date)));
      tr.appendChild(el("td", "muted", IT.fmtDate(r.follow_up_date)));

      var prio = el("td");
      prio.appendChild(el("span", IT.priorityClass(r.priority), r.priority || "Normal"));
      tr.appendChild(prio);

      var next = el("td", "muted", r.next_step ? r.next_step.slice(0, 70) + (r.next_step.length > 70 ? "…" : "") : "—");
      if (r.next_step) next.title = r.next_step;
      tr.appendChild(next);

      var tdStatus = el("td");
      var select = el("select");
      select.setAttribute("aria-label", "Status untuk " + (r.company || "permohonan"));
      select.style.padding = "6px 8px";
      select.style.fontSize = ".82rem";
      STATUSES.forEach(function (s) {
        var opt = el("option", null, s);
        opt.value = s;
        if (s === r.status) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener("change", function () { updateStatus(r.id, select.value, select); });
      tdStatus.appendChild(select);
      tr.appendChild(tdStatus);

      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    host.appendChild(wrap);
  }

  function load() {
    IT.get("interntrack-applications")
      .then(function (data) {
        all = (data && data.applications) || [];
        render();
      })
      .catch(function (err) {
        host.textContent = "";
        host.appendChild(el("div", "empty", "Gagal memuatkan permohonan: " + err.message));
        IT.toast("Gagal memuatkan data", "error");
      });
  }

  [q, filterStatus, sortBy].forEach(function (n) {
    n.addEventListener("input", render);
    n.addEventListener("change", render);
  });

  load();
})();
