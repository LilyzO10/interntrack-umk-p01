/* InternTrack — papan pemuka */
(function () {
  "use strict";

  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function renderStats(d) {
    var map = {
      "s-total": d.total, "s-applied": d.applied, "s-review": d.under_review,
      "s-interview": d.interview, "s-accepted": d.accepted, "s-rejected": d.rejected
    };
    Object.keys(map).forEach(function (id) {
      var n = document.getElementById(id);
      if (n) n.textContent = String(map[id] || 0);
    });
  }

  function renderBars(d) {
    var wrap = document.getElementById("bars");
    wrap.textContent = "";

    /* Pengguna baharu: jangan papar lima bar sifar — tunjuk keadaan kosong */
    if (!Number(d.total || 0)) {
      wrap.appendChild(el("div", "empty", "Belum ada permohonan. Tekan “Tambah Permohonan” untuk mula merekod."));
      return;
    }

    var rows = [
      ["Dipohon", Number(d.applied || 0)],
      ["Dalam Semakan", Number(d.under_review || 0)],
      ["Temu Duga", Number(d.interview || 0)],
      ["Diterima", Number(d.accepted || 0)],
      ["Ditolak", Number(d.rejected || 0)]
    ];
    var max = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r[1]; })));

    rows.forEach(function (r) {
      var row = el("div", "bar-row");
      row.appendChild(el("span", "k", r[0]));
      var track = el("div", "bar-track");
      var fill = el("div", "bar-fill");
      fill.style.width = Math.round((r[1] / max) * 100) + "%";
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el("span", "v", String(r[1])));
      wrap.appendChild(row);
    });
  }

  function renderInterviews(data) {
    var host = document.getElementById("interviews");
    host.textContent = "";
    var list = (data && data.interviews ? data.interviews : []).filter(function (i) {
      return i.interview_date >= new Date().toISOString().slice(0, 10);
    }).slice(0, 4);

    if (!list.length) {
      host.appendChild(el("div", "empty", "Belum ada temu duga akan datang. Tambah di halaman Temu Duga."));
      return;
    }

    var table = el("table", "data");
    var thead = el("thead");
    var hr = el("tr");
    ["Syarikat", "Jawatan", "Tarikh", "Masa", "Jenis"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = el("tbody");
    list.forEach(function (i) {
      var tr = el("tr");
      tr.appendChild(el("td", null, i.company || "—"));
      tr.appendChild(el("td", "muted", i.position || "—"));
      tr.appendChild(el("td", null, IT.fmtDate(i.interview_date)));
      tr.appendChild(el("td", null, IT.fmtTime(i.interview_time)));
      var td = el("td");
      td.appendChild(el("span", "chip " + (i.interview_type === "Online" ? "chip-interview" : "chip-review"), i.interview_type || "—"));
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    host.appendChild(table);
  }

  function renderFollowUps(list) {
    var host = document.getElementById("followups");
    host.textContent = "";
    if (!list || !list.length) {
      host.appendChild(el("div", "empty", "Tiada tarikh susulan akan datang. Tetapkan tarikh susulan semasa menambah permohonan."));
      return;
    }

    var table = el("table", "data");
    var thead = el("thead");
    var hr = el("tr");
    ["Syarikat", "Jawatan", "Tarikh Susulan", "Status"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = el("tbody");
    list.forEach(function (r) {
      var tr = el("tr");
      tr.appendChild(el("td", null, r.company || "—"));
      tr.appendChild(el("td", "muted", r.position || "—"));
      tr.appendChild(el("td", null, IT.fmtDate(r.follow_up_date)));
      var td = el("td");
      td.appendChild(el("span", "chip " + IT.statusClass(r.status), r.status || "—"));
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    host.appendChild(table);
  }

  function renderRecent(list) {
    var host = document.getElementById("recent");
    host.textContent = "";
    if (!list || !list.length) {
      host.appendChild(el("div", "empty", "Belum ada permohonan direkod."));
      return;
    }

    var table = el("table", "data");
    var thead = el("thead");
    var hr = el("tr");
    ["Syarikat", "Jawatan", "Status", "Tarikh Mohon"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
    thead.appendChild(hr);
    table.appendChild(thead);

    var tbody = el("tbody");
    list.forEach(function (r) {
      var tr = el("tr");
      tr.appendChild(el("td", null, r.company || "—"));
      tr.appendChild(el("td", "muted", r.position || "—"));
      var td = el("td");
      td.appendChild(el("span", "chip " + IT.statusClass(r.status), r.status || "—"));
      tr.appendChild(td);
      tr.appendChild(el("td", "muted", IT.fmtDate(r.application_date)));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    host.appendChild(table);
  }

  function renderNotifications(data) {
    var host = document.getElementById("notifications");
    host.textContent = "";
    var list = (data && data.notifications) || [];

    if (!list.length) {
      host.appendChild(el("div", "empty", "Tiada notifikasi. Peringatan temu duga akan muncul di sini."));
      return;
    }

    var wrap = el("div");
    list.slice(0, 6).forEach(function (n) {
      var box = el("div", "metric");
      box.style.marginBottom = "10px";
      var head = el("div");
      head.style.display = "flex";
      head.style.justifyContent = "space-between";
      head.style.gap = "10px";
      head.appendChild(el("strong", null, n.title || "Notifikasi"));

      var chip = el("span", "chip " + (n.status === "unread" ? "chip-review" : "chip-plain"),
                    n.status === "unread" ? "Baharu" : "Dibaca");
      head.appendChild(chip);
      box.appendChild(head);
      box.appendChild(el("p", "muted", n.message || ""));

      if (n.status === "unread") {
        var actions = el("div");
        actions.style.marginTop = "8px";
        var btn = el("button", "btn btn-ghost", "Tanda dibaca");
        btn.type = "button";
        btn.style.width = "auto";
        btn.style.marginTop = "0";
        btn.style.padding = "7px 14px";
        btn.style.fontSize = ".82rem";
        btn.addEventListener("click", function () {
          btn.disabled = true;
          IT.api("read_notification", { id: n.id })
            .then(function () {
              chip.textContent = "Dibaca";
              chip.className = "chip chip-plain";
              actions.remove();
              IT.toast("Notifikasi ditanda dibaca", "ok");
            })
            .catch(function (err) {
              btn.disabled = false;
              IT.toast("Gagal: " + err.message, "error");
            });
        });
        actions.appendChild(btn);
        box.appendChild(actions);
      }

      wrap.appendChild(box);
    });
    host.appendChild(wrap);
  }

  function fail(message) {
    IT.toast(message, "error");
    ["interviews", "followups", "recent"].forEach(function (id) {
      var host = document.getElementById(id);
      if (host) { host.textContent = ""; host.appendChild(el("div", "empty", "Data tidak dapat dimuatkan.")); }
    });
  }

  function load() {
    IT.api("dashboard")
      .then(function (data) {
        var stats = (data && data.stats) || {};
        renderStats(stats);
        renderBars(stats);
        renderFollowUps(data.upcoming);
        renderRecent(data.recent);
        renderInterviews({ interviews: data.interviews || [] });
        renderNotifications({ notifications: data.notifications || [] });
      })
      .catch(function (err) {
        fail("Gagal memuatkan data: " + err.message);
      });
  }

  load();
})();
