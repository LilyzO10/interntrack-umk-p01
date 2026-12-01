/* ============================================================
   InternTrack — Mod Demo (setempat)
   ------------------------------------------------------------
   Tujuan: membolehkan SEMUA fungsi UI diuji tanpa n8n dan tanpa
   menekan Execute. Data disimpan dalam localStorage pelayar.

   Hidupkan dengan:
     - tambah ?demo=1 pada URL, ATAU
     - localStorage.setItem('it_demo','1')

   Matikan dengan ?demo=0 atau localStorage.removeItem('it_demo').

   PENTING: mod ini TIDAK menulis ke Data Table n8n. Ia untuk
   demo UI sahaja. Mod hidup (tanpa ?demo=1) tetap guna workflow.
   ============================================================ */
(function () {
  "use strict";

  if (!window.IT) return;

  var qs = String(location.search || "");

  if (qs.indexOf("demo=0") >= 0) {
    try { localStorage.removeItem("it_demo"); } catch (e) {}
    return;
  }

  var on = qs.indexOf("demo=1") >= 0;

  /* Bendera lama dibuang: mod demo TIDAK kekal antara sesi.
     Ini punca akaun baharu nampak data contoh. */
  try { localStorage.removeItem("it_demo"); } catch (e) {}

  var DB_KEY = "it_demo_db_v2";

  function seed() {
    return {
      nextAppId: 12,
      nextIvId: 9,
      applications: [
        { id: 1, company: "Petronas Digital", position: "Software Engineering Intern", status: "Under Review", application_date: "2026-10-02", follow_up_date: "2026-12-05", priority: "High", notes: "Mohon melalui portal kerjaya.", next_step: "Hantar e-mel susulan kepada Petronas Digital pada 5 Disember untuk bertanya status semakan teknikal." },
        { id: 2, company: "Axiata", position: "Data Analyst Intern", status: "Applied", application_date: "2026-10-15", follow_up_date: "2026-12-08", priority: "Normal", notes: "Belum ada balasan.", next_step: "Sediakan satu projek analisis data ringkas sebagai portfolio sebelum 8 Disember." },
        { id: 3, company: "Grab Malaysia", position: "Product Intern", status: "Interview", application_date: "2026-10-20", follow_up_date: "2026-12-01", priority: "High", notes: "Temu duga peringkat pertama 3 Disember.", next_step: "Ulang kaji kajian kes produk Grab sebelum temu duga 3 Disember." },
        { id: 4, company: "Telekom Malaysia", position: "Network Engineering Intern", status: "Applied", application_date: "2026-11-01", follow_up_date: "2026-12-12", priority: "Normal", notes: "Melalui career fair kampus.", next_step: "Kemas kini resume dengan kursus rangkaian terkini." },
        { id: 5, company: "Maybank", position: "Digital Banking Intern", status: "Under Review", application_date: "2026-11-05", follow_up_date: "2026-12-06", priority: "High", notes: "Temu duga telefon selesai.", next_step: "Hantar nota terima kasih kepada penemuduga dan susuli keputusan pada 6 Disember." },
        { id: 6, company: "Shopee Malaysia", position: "Marketing Intern", status: "Rejected", application_date: "2026-11-10", follow_up_date: "", priority: "Low", notes: "Tidak berjaya pada saringan awal.", next_step: "Minta maklum balas ringkas daripada perekrut untuk penambahbaikan resume." },
        { id: 7, company: "Intel Malaysia", position: "Embedded Systems Intern", status: "Interview", application_date: "2026-11-12", follow_up_date: "2026-12-02", priority: "High", notes: "Temu duga di tapak Penang.", next_step: "Ulang kaji asas mikropengawal C sebelum sesi 7 Disember." },
        { id: 8, company: "CIMB", position: "Risk Analytics Intern", status: "Accepted", application_date: "2026-11-18", follow_up_date: "", priority: "Normal", notes: "Tawaran diterima 25 November.", next_step: "Sahkan tarikh mula dengan HR dan lengkapkan borang pra-latihan." },
        { id: 9, company: "Sunway Group", position: "HR Intern", status: "Applied", application_date: "2026-11-22", follow_up_date: "2026-12-15", priority: "Low", notes: "Pilihan sandaran.", next_step: "Susuli hanya jika tiada tawaran lain menjelang 15 Disember." },
        { id: 11, company: "grab", position: "IT", status: "Applied", application_date: "2026-12-01", follow_up_date: "2026-12-10", priority: "Normal", notes: "", next_step: "Kekalkan tarikh susulan pada 10 Disember dan sediakan portfolio projek IT." }
      ],
      interviews: [
        { id: 1, company: "Maybank", position: "Digital Banking Intern", interview_date: "2026-11-27", interview_time: "15:00", interview_type: "Phone", location: "", meeting_link: "", notes: "Temu duga telefon. Selesai.", reminder_status: "sent" },
        { id: 2, company: "Grab Malaysia", position: "Product Intern", interview_date: "2026-12-03", interview_time: "10:00", interview_type: "Online", location: "", meeting_link: "https://meet.google.com/grab-prod-intern", notes: "Peringkat pertama dengan Hiring Manager.", reminder_status: "pending" },
        { id: 3, company: "Intel Malaysia", position: "Embedded Systems Intern", interview_date: "2026-12-07", interview_time: "14:30", interview_type: "On-site", location: "Intel Penang, Bayan Lepas", meeting_link: "", notes: "Sesi teknikal di tapak.", reminder_status: "pending" },
        { id: 4, company: "Petronas Digital", position: "Software Engineering Intern", interview_date: "2026-12-10", interview_time: "09:00", interview_type: "Online", location: "", meeting_link: "https://teams.microsoft.com/l/meetup-join/petronas-digital", notes: "Panel 3 orang.", reminder_status: "pending" },
        { id: 8, company: "grab", position: "IT", interview_date: "2026-12-10", interview_time: "08:30", interview_type: "On-site", location: "Perak", meeting_link: "", notes: "", reminder_status: "pending" }
      ],
      notifications: [
        { id: 1, title: "Temu duga dalam 2 hari", message: "Grab Malaysia — 3 Disember, 10:00", status: "unread", company: "Grab Malaysia" },
        { id: 2, title: "Tawaran diterima", message: "CIMB — Risk Analytics Intern", status: "read", company: "CIMB" },
        { id: 3, title: "Susulan perlu dibuat", message: "Petronas Digital — 5 Disember", status: "unread", company: "Petronas Digital" }
      ]
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    var d = seed();
    store(d);
    return d;
  }

  function store(d) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(d)); } catch (e) {}
  }

  function reply(body, ms) {
    return new Promise(function (resolve) {
      setTimeout(function () { resolve(body); }, ms === undefined ? 160 : ms);
    });
  }

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  var api = {
    login: function (p) {
      var email = String(p.email || "").toLowerCase();
      var pw = String(p.password || "");
      if (email === "demo@interntrack.my" && pw === "demo1234") {
        return reply({ success: true, user: { name: "Nur Aisyah", email: email } });
      }
      return reply({ success: false, error: "Mod demo: guna demo@interntrack.my / demo1234." });
    },

    register: function (p) {
      if (String(p.password || "").length < 6) {
        return reply({ success: false, error: "Kata laluan perlu 6 aksara." });
      }
      return reply({ success: true, user: { name: p.full_name || "Pelajar", email: p.email } });
    },

    dashboard: function () {
      var d = load();
      var apps = d.applications.slice();
      var count = function (s) {
        return apps.filter(function (r) { return r.status === s; }).length;
      };
      var t = today();
      return reply({
        success: true,
        stats: {
          total: apps.length,
          applied: count("Applied"),
          under_review: count("Under Review"),
          interview: count("Interview"),
          accepted: count("Accepted"),
          rejected: count("Rejected")
        },
        upcoming: apps
          .filter(function (r) { return r.follow_up_date && r.follow_up_date >= t; })
          .sort(function (a, b) { return a.follow_up_date < b.follow_up_date ? -1 : 1; })
          .slice(0, 5),
        recent: apps.slice().sort(function (a, b) { return a.application_date < b.application_date ? 1 : -1; }).slice(0, 6),
        interviews: d.interviews.slice(),
        notifications: d.notifications.slice()
      });
    },

    create_application: function (p) {
      var d = load();
      var id = d.nextAppId++;
      var rec = {
        id: id,
        company: p.company,
        position: p.position,
        status: p.status || "Applied",
        application_date: p.application_date || today(),
        follow_up_date: p.follow_up_date || "",
        priority: "Normal",
        notes: p.notes || "",
        next_step:
          "Mod demo: susuli " + (p.company || "syarikat") +
          " dalam 5–7 hari bekerja. Semak portfolio dan kemas kini resume sebelum menghubungi pihak mereka."
      };
      d.applications.unshift(rec);
      store(d);
      return reply({
        success: true,
        recordId: id,
        company: rec.company,
        position: rec.position,
        status: rec.status,
        priority: rec.priority,
        next_step: rec.next_step,
        timestamp: new Date().toISOString()
      }, 900);
    },

    list_applications: function () {
      var d = load();
      return reply({
        success: true,
        total: d.applications.length,
        applications: d.applications.slice().sort(function (a, b) {
          return a.application_date < b.application_date ? 1 : -1;
        })
      });
    },

    update_status: function (p) {
      var d = load();
      var id = Number(p.id);
      var hit = null;
      d.applications.forEach(function (r) {
        if (r.id === id) { r.status = p.status; hit = r; }
      });
      if (!hit) return reply({ success: false, error: "Rekod tidak dijumpai." });
      store(d);
      return reply({ success: true, id: id, status: p.status });
    },

    list_interviews: function () {
      var d = load();
      return reply({ success: true, total: d.interviews.length, interviews: d.interviews.slice() });
    },

    create_interview: function (p) {
      var d = load();
      var id = d.nextIvId++;
      d.interviews.push({
        id: id,
        company: p.company,
        position: p.position,
        interview_date: p.interview_date,
        interview_time: p.interview_time,
        interview_type: p.interview_type,
        location: p.location || "",
        meeting_link: p.meeting_link || "",
        notes: p.notes || "",
        reminder_status: "pending"
      });
      store(d);
      return reply({ success: true, recordId: id, company: p.company, interview_date: p.interview_date, interview_time: p.interview_time });
    },

    prep: function (p) {
      var c = p.company || "syarikat ini";
      var j = p.position || "jawatan ini";
      return reply({
        success: true,
        company: c,
        position: j,
        questions: [
          "Ceritakan tentang diri anda dan mengapa anda memohon " + j + " di " + c + "?",
          "Apa yang anda tahu tentang " + c + " dan cabaran utama dalam industri ini?",
          "Berikan satu contoh apabila anda menyelesaikan masalah di bawah tekanan.",
          "Bagaimana anda bekerja dalam pasukan apabila pendapat berbeza?",
          "Apa soalan yang anda ingin tanyakan kepada kami pada akhir sesi ini?"
        ],
        tips: "Guna struktur STAR (Situation, Task, Action, Result) untuk setiap jawapan. Sediakan dua contoh konkrit dan tutup dengan soalan yang menunjukkan minat terhadap " + c + "."
      }, 1200);
    },

    list_notifications: function () {
      var d = load();
      return reply({
        success: true,
        total: d.notifications.length,
        unread: d.notifications.filter(function (r) { return r.status === "unread"; }).length,
        notifications: d.notifications.slice()
      });
    },

    read_notification: function (p) {
      var d = load();
      var id = Number(p.id);
      d.notifications.forEach(function (r) { if (r.id === id) r.status = "read"; });
      store(d);
      return reply({ success: true, id: id, status: "read" });
    }
  };

  function localCall(action, payload) {
    var fn = api[action];
    if (!fn) {
      return Promise.reject(new Error("Aksi tidak dikenali: " + action));
    }
    return fn(payload || {});
  }

  /* Cuba data hidup dahulu. Kalau n8n tidak menjawab (tiada listener,
     404, atau rangkaian putus), papar data setempat serta-merta. Ralat
     sebenar (400/401/409/500) TIDAK ditutup — ia tetap dilaporkan. */
  var liveApi = IT.api;

  /* Sandaran data setempat kini OPT-IN (?fallback=1). Lalai: tiada sandaran,
     kerana backend sudah hidup dan data setiap pengguna berbeza. */
  var ALLOW_FALLBACK = /[?&]fallback=1/.test(String(location.search || ""));

  /* Aksi yang MENULIS data. Untuk aksi ini, sandaran setempat TIDAK
     digunakan — lebih baik gagal dengan jelas daripada menyimpan
     senyap ke pelayar sedangkan pengguna sangka ia masuk ke pangkalan data. */
  var WRITE_ACTIONS = {
    create_application: 1,
    create_interview: 1,
    update_status: 1,
    read_notification: 1,
    register: 1
  };

  IT.api = function (action, payload) {
    if (on) return localCall(action, payload);

    return liveApi.call(IT, action, payload)
      .then(function (r) {
        badge("live");
        return r;
      })
      .catch(function (err) {
        var offline = !err || !err.status || err.status === 404;
        if (!offline) {
          badge("live");
          throw err;
        }

        if (WRITE_ACTIONS[action]) {
          badge("local");
          var e = new Error(
            "n8n tidak menjawab, jadi data TIDAK disimpan. Tekan Execute pada workflow " +
            "InternTrack API, kemudian cuba simpan semula."
          );
          e.status = 503;
          throw e;
        }

        if (!ALLOW_FALLBACK) {
          badge("live");
          throw err;
        }

        badge("local");
        return localCall(action, payload);
      });
  };

  /* Lencana ikon kecil: kurang mengganggu berbanding pil teks */
  var STYLE_BASE =
    "position:fixed;z-index:9999;top:12px;right:12px;width:30px;height:30px;" +
    "display:grid;place-items:center;border-radius:50%;border:none;padding:0;" +
    "box-shadow:0 6px 16px rgba(40,48,96,.24);cursor:pointer;transition:transform .15s ease";

  var ICONS = {
    live: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    local: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="10" rx="3"/><path d="M6 12h.01M10 12h.01"/></svg>',
    demo: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6.5L5.5 18a2 2 0 0 0 1.8 3h9.4a2 2 0 0 0 1.8-3L14 9.5V3"/></svg>'
  };

  var TEXT = {
    live: ["Data hidup", "Data daripada workflow n8n."],
    local: ["Data setempat", "n8n tidak menjawab (workflow belum di-Execute). Data dipaparkan dari pelayar ini, bukan dari Data Table."],
    demo: ["Mod demo", "Mod demo kekal. Buka dengan ?demo=0 untuk kembali ke data hidup."]
  };

  var COLOR = { live: "#1f7a5c", local: "#b5731f", demo: "#333d73" };

  var badgeEl = null;

  /* Penunjuk hanya muncul jika diminta: ?badge=1 */
  var SHOW_BADGE = /[?&]badge=1/.test(String(location.search || ""));

  function badge(mode) {
    mode = mode || "live";

    /* Simpan keadaan untuk semakan (console / alat pembangun) */
    window.IT_DATA_MODE = mode;
    try { console.info("[InternTrack] mod data:", mode); } catch (e) {}

    if (!SHOW_BADGE) return;

    if (!document.body) {
      document.addEventListener("DOMContentLoaded", function () { badge(mode); });
      return;
    }

    if (!badgeEl) {
      badgeEl = document.createElement("button");
      badgeEl.id = "demo-banner";
      badgeEl.type = "button";
      badgeEl.addEventListener("click", function () {
        var t = TEXT[badgeEl.dataset.mode] || TEXT.live;
        if (window.IT && IT.toast) IT.toast(t[0] + " — " + t[1], badgeEl.dataset.mode === "live" ? "ok" : "info");
      });
      document.body.appendChild(badgeEl);
    }

    var t = TEXT[mode];
    badgeEl.dataset.mode = mode;
    badgeEl.setAttribute("style", STYLE_BASE + ";background:" + COLOR[mode] + ";color:#fff");
    badgeEl.setAttribute("aria-label", t[0]);
    badgeEl.title = t[0] + " — " + t[1];
    badgeEl.innerHTML = ICONS[mode];
  }

  if (on) badge("demo");
})();
