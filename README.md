# InternTrack — Prototaip Hermes UMK P01

Sistem pengurusan permohonan latihan industri: rekod permohonan, jejak status,
jadual temu duga, dan cadangan langkah susulan daripada AI.

Dibina ikut skop prototaip seperti SmartBiz AI — **n8n + Data Table + HTML/CSS/JS**.
Tiada login, tiada pangkalan data luaran, tiada e-mel dihantar.

---

## 1. Apa yang ada

| Modul | Status |
|---|---|
| Borang tambah permohonan + AI cadangan `next_step`/`priority` | Berfungsi (draf n8n) |
| Papan pemuka: 6 statistik, carta bar, susulan terdekat, aktiviti terkini | Berfungsi |
| Senarai permohonan: cari, tapis status, susun, tukar status | Berfungsi |
| Kalendar temu duga bulanan + tambah temu duga | Berfungsi |
| AI: cadangan langkah susulan | Berfungsi (DeepSeek) |
| Peringatan automatik melalui e-mel | **Belum** — tiada kredensial e-mel |
| Login / pengguna berbilang | **Tiada** (sengaja) |

---

## 2. Struktur fail

```
InternTrack/
├── frontend/
│   ├── index.html          # borang tambah permohonan
│   ├── dashboard.html      # papan pemuka
│   ├── applications.html   # senarai + carian + tukar status
│   ├── calendar.html       # kalendar temu duga + borang
│   ├── css/styles.css      # tema biru asas
│   ├── css/app.css         # nav, statistik, jadual, kalendar
│   ├── js/common.js        # konfigurasi API + pembantu
│   ├── js/app.js           # logik borang permohonan
│   ├── js/dashboard.js
│   ├── js/applications.js
│   ├── js/calendar.js
│   └── assets/preview-mobile.png
├── _parked-supabase/       # SQL schema + RLS (fasa lanjutan, tidak digunakan)
└── README.md
```

---

## 3. Workflow n8n (semua draf, belum diterbitkan)

| # | Workflow | ID | Nod | Fungsi |
|---|---|---|---|---|
| 01 | Application | `gFW7kvoPiULUkueG` | 9 | POST cipta permohonan + AI |
| 02 | Dashboard API | `dgCB7nNueaBodo9i` | 4 | GET statistik papan pemuka |
| 03 | Status Update | `3fiYd3sF38yNssjD` | 6 | POST tukar status ikut id |
| 04 | Interviews API | `kzCoBiFzJ8GozRPu` | 10 | GET senarai + POST cipta temu duga |
| 05 | Applications List | `BDpV8adnvUGEriVa` | 4 | GET senarai penuh permohonan |

Folder: `Bahagian II - Hermes Agentic Development UMK P01` (`fK6SonoZzruvDJYF`).

### Jadual data

| Jadual | ID | Lajur |
|---|---|---|
| `InternTrack_Applications_UMK_P01` | `A3gioAICrQzHizA9` | 11 lajur |
| `InternTrack_Interviews_UMK_P01` | `1uWTpWj8Mx3Dkyp6` | 12 lajur |

---

## 4. Endpoint API

| Kaedah | Path (selepas `/webhook-test/`) | Guna |
|---|---|---|
| POST | `interntrack-application` | Cipta permohonan (AI) |
| GET | `interntrack-dashboard` | Statistik + susulan + terkini |
| GET | `interntrack-applications` | Senarai penuh permohonan |
| POST | `interntrack-update` | Tukar status (`{id, status}`) |
| GET | `interntrack-interviews` | Senarai temu duga |
| POST | `interntrack-interview-create` | Cipta temu duga |

Setiap endpoint dimiliki workflow berasingan, jadi **setiap satu perlu "Execute workflow"
sendiri** semasa menguji (satu workflow = satu pendengar).

---

## 5. Konfigurasi frontend

Semua halaman berkongsi `frontend/js/common.js`:

```js
var IT = {
  BASE: "https://n8n.demoappchat.com",
  MODE: "test"   // "test" -> /webhook-test/...  |  "production" -> /webhook/...
};
```

Tukar `MODE` kepada `"production"` selepas workflow diterbitkan.

---

## 6. Cara uji (PowerShell + Live Server)

```powershell
cd "C:\Users\HP\OneDrive\Desktop\InternTrack\frontend"
npx --yes http-server . -p 5500 -c-1
```

1. Buka `http://127.0.0.1:5500/dashboard.html` — statistik dimuatkan (kosong jika belum ada data).
2. Tambah permohonan: buka workflow **01** → **Execute workflow** → hantar borang di `index.html`.
3. Senarai: buka workflow **05** → **Execute workflow** → buka `applications.html`.
4. Tukar status: workflow **03** mendengar → tukar dropdown status.
5. Kalendar: workflow **04** mendengar → buka `calendar.html` (senarai) atau tambah temu duga (cipta).
6. Papan pemuka memerlukan workflow **02** (statistik) dan **04** (temu duga).

Kerana draf tidak aktif, hanya satu permintaan setiap "Execute workflow".

---

## 7. Had

- Semua workflow **draf**: URL produksi 404; URL test hanya hidup selepas Execute ditekan.
- Webhook tanpa pengesahan (`allowedOrigins: *`) — latihan sahaja.
- Peringatan automatik (Schedule Trigger + e-mel) **belum dibina**; `reminder_status`
  dalam jadual temu duga masih sentiasa `pending`.
- Tiada pengasingan pengguna: semua rekod dalam satu jadual kongsi.
- Ujian HTTP hidup dari pelayar belum dijalankan; UI disahkan dengan respons tiruan.

---

## 8. Fasa lanjutan (parked)

`_parked-supabase/database/` menyimpan `schema.sql` + `rls_policies.sql` (6 jadual,
19 polisi RLS) jika projek mahu dinaik taraf kepada berbilang pengguna. Kedua-dua fail
lulus parser PostgreSQL tetapi **belum pernah dijalankan** pada pangkalan data sebenar.

---

## 9. Kemas kini v2 — login, notifikasi, persediaan AI

### Workflow tambahan

| # | Workflow | ID | Nod | Fungsi |
|---|---|---|---|---|
| 06 | Auth | `3syxWR5e852Dbuke` | 17 | Daftar + login (kata laluan di-hash SHA-256) |
| 07 | Interview Prep AI | `WAOFPLhz4qeHsTlz` | 8 | 5 soalan temu duga + tips (DeepSeek) |
| 08 | Reminder Scheduler | `5WW8vV7nPyV7dN6A` | 5 | Setiap jam: temu duga ≤24j → cipta notifikasi |
| 09 | Notifications API | `qDQR6c7zjTIaMrKb` | 16 | Senarai + tanda dibaca + padam notifikasi |

### Jadual tambahan

| Jadual | ID | Lajur |
|---|---|---|
| `InternTrack_Users_UMK_P01` | `HJ0lzvziCaQ8e5KF` | timestamp, full_name, email, password_hash, salt |
| `InternTrack_Notifications_UMK_P01` | `zDNRAEeNTVH7lzvA` | timestamp, student_name, email, company, position, title, message, notif_type, status |

### Endpoint tambahan

| Kaedah | Path | Guna |
|---|---|---|
| POST | `interntrack-register` | Daftar akaun |
| POST | `interntrack-login` | Log masuk (200) / 401 jika salah |
| POST | `interntrack-interview-prep` | Jana soalan temu duga |
| GET | `interntrack-notifications` | Senarai notifikasi |
| POST | `interntrack-notification-read` | Tanda dibaca (`{id}`) |
| POST | `interntrack-notification-delete` | Padam notifikasi (`{id}`) |

### Login (simulasi)

- Kata laluan **tidak** disimpan sebagai teks. `06` mengira `SHA-256("interntrack-v1:" + email + ":" + password)`
  melalui nod Crypto dan menyimpan hash itu sahaja (kolum `password_hash`, `salt = interntrack-v1`).
- Sesi disimpan dalam `localStorage` (`it_user`) — bukan sesi pelayan. Semua halaman
  memanggil `common.js` yang mengalihkan ke `login.html` jika tiada sesi.
- Nod Code n8n **tidak** membenarkan `require('crypto')`; sebab itu hashing dibuat dengan
  nod `Crypto` (`n8n-nodes-base.crypto`, action `hash`, type `SHA256`).

### Notifikasi (simulasi, tiada e-mel)

`08` berjalan setiap jam: baca temu duga → jika masa temu duga ≤ 24 jam dan
`reminder_status != 'sent'` → tulis satu baris ke jadual notifikasi dan tanda
`reminder_status = 'sent'`. Papan pemuka memaparkan notifikasi melalui `09`.

Pepijat yang ditemui semasa ujian (sudah dibetulkan):

- **Nod `Validate Id` dikongsi dua cabang.** Ia disambung ke kedua-dua "tanda dibaca" dan
  "padam", jadi setiap permintaan tanda-dibaca turut memadam baris itu. Diperbaiki dalam v3
  dengan nod `Validate Id Baca` dan `Validate Id Padam` yang berasingan.
- **Notifikasi pendua** boleh tercipta jika langkah "Tanda Peringatan" gagal selepas
  notifikasi disimpan (tiada kunci unik pada jadual notifikasi).

### Persediaan AI

`07` menerima `company`, `position`, `interview_type`, `notes` dan memulangkan
`questions` (5) + `tips` melalui Structured Output Parser (skema manual). Dipaparkan di
halaman Temu Duga → "Persediaan Temu Duga AI".

---

## 10. Tema & susun atur (Soft Blush, v4)

Diinspirasikan daripada rujukan UI yang diberikan: latar pink lembut, kad putih beradius
besar, aksen pastel, butang indigo dan dock navigasi bawah.

- Satu stylesheet sahaja: **`css/theme.css`**. `css/styles.css` dan `css/app.css` (tema biru
  asal) tidak lagi dirujuk — boleh dipadam.
- Palet: latar `#fdf1f0` dengan gradien pink, kad `#ffffff`, indigo `#333d73` untuk butang
  dan FAB, pastel `#e9ecfa` (lavender), `#d8f0fb` (sky), `#fff2cf` (butter), `#d9f4ea` (mint),
  `#ffdcd8` (coral).
- Susun atur: **topbar** (avatar bulat dengan inisial, tajuk di tengah, loceng notifikasi),
  kandungan tengah maksimum 1040px, dan **dock bawah** (4 pautan + butang `+` terapung).
  Tiada sidebar lagi.
- Statistik: 6 kad pastel 3-lajur (2-lajur pada mobil), label kecil di atas, nombor besar.
- Tipografi: **Nunito** (Google Fonts) dengan fallback Segoe UI; tajuk kad dalam huruf
  biasa (bukan huruf besar) supaya lebih dekat dengan rujukan.
- Carta bar: setiap bar warna pastel berbeza (lavender, butter, sky, mint, coral).

Pembetulan CSS yang ditemui semasa ujian:

- `[hidden] { display: none !important; }` — tanpa ini `.field { display:flex }` menang atas
  atribut `hidden` dan medan tersembunyi tetap kelihatan.
- `#interviews, #followups, #recent { overflow-x:auto }` + `table.data { min-width:440px }`
  pada mobil — tanpa ini jadual papan pemuka menyebabkan skrol mendatar seluruh halaman.
- `.toolbar select { width:auto }` dan `table.data select { min-width:136px }` — tanpa ini
  toolbar bertindan menegak dan teks status terpotong.

---

## 11. Akaun demo & tangkapan skrin

**Log masuk demo (jangan daftar semula):**

| Medan | Nilai |
|---|---|
| Emel | `demo@interntrack.my` |
| Kata laluan | `demo1234` |
| Nama | Nur Aisyah |

Data yang sudah sedia: **9 permohonan** (3 Applied, 2 Under Review, 2 Interview, 1 Accepted,
1 Rejected), **4 temu duga**, **3 notifikasi**. Semua baris menggunakan emel di atas, jadi
jangan tukar emel semasa menguji atau dashboard akan kosong.

**Kosongkan semula (kekalkan hanya data demo):** workflow `00 - InternTrack Demo Reset`
(`TJ9NioxPkXaNRMXw`) — padam semua baris yang bukan milik `demo@interntrack.my`.

Tangkapan skrin siap kongsi ada di `frontend/assets/screenshots/`:
`01-login.png`, `02-dashboard.png`, `03-applications.png`, `04-calendar-dec.png`,
`05-dashboard-mobile.png`.

---

## 12. API bersatu (v5) — satu workflow, satu endpoint

Semua 11 aksi kini dalam **satu workflow**: `InternTrack API (satu endpoint)`
(`aZpHUBj2gAr4NQeM`) — 47 nod, webhook + Switch.

```
POST https://n8n.demoappchat.com/webhook-test/interntrack-api
Content-Type: application/x-www-form-urlencoded

action=<aksi>&<medan lain>
```

| `action` | Medan | Guna |
|---|---|---|
| `login` | email, password | Log masuk |
| `register` | full_name, email, password | Daftar akaun |
| `dashboard` | — | Statistik + temu duga + notifikasi (SATU permintaan) |
| `create_application` | student_name, email, company, position, application_date, status, follow_up_date, notes | Cipta permohonan + AI |
| `list_applications` | — | Senarai permohonan |
| `update_status` | id, status | Tukar status |
| `list_interviews` | — | Senarai temu duga |
| `create_interview` | student_name, email, company, position, interview_date, interview_time, interview_type, location, meeting_link, notes | Cipta temu duga |
| `prep` | company, position, interview_type, notes | Soalan temu duga AI |
| `list_notifications` | — | Senarai notifikasi |
| `read_notification` | id | Tanda dibaca |

Kesan pada demo:

- **Satu workflow sahaja** perlu dibuka dan di-Execute.
- Papan pemuka kini **1 permintaan** (dahulu 3), jadi cukup satu arm.
- Setiap Execute masih melayani **satu permintaan** — had mod test, bukan had reka bentuk.

Workflow lama 01–10 **tidak lagi digunakan** oleh aplikasi (boleh diarkib di n8n).
Dua alat sokongan kekal berasingan: `00 - Demo Reset` (bersihkan data) dan
`08 - Reminder Scheduler` (Schedule Trigger).

---

## 13. Mod demo + sandaran automatik

**A. Mod demo penuh** (tidak hubungi n8n sama sekali):

```
http://127.0.0.1:5500/login.html?demo=1
```

- Kesebelas aksi berfungsi; data dalam `localStorage` (kekal selepas refresh).
- Kredensial: `demo@interntrack.my` / `demo1234`.
- Penunjuk biru **MOD DEMO** di penjuru atas.
- Matikan: `login.html?demo=0`.

**B. Sandaran automatik** (tanpa `?demo=1`, ini lalai):

Frontend cuba data hidup dahulu. Kalau n8n tidak menjawab (workflow belum
di-Execute, 404, atau rangkaian putus), ia terus memaparkan data setempat
supaya demo tidak terhenti:

| Keadaan | Penunjuk |
|---|---|
| n8n menjawab | hijau **DATA HIDUP** — data sebenar dari Data Table |
| n8n senyap | jingga **DATA SETEMPAT** — data dari pelayar, bukan pangkalan data |

Ralat sebenar **tidak** disembunyikan: kata laluan salah (401), medan tidak sah
(400) dan ralat pelayan (500) tetap dipaparkan kepada pengguna.

**Had yang perlu diakui:** dalam keadaan *DATA SETEMPAT*, tiada apa yang ditulis
ke Data Table dan AI dijawab templat. Gunakan mod hidup (Execute + F5) bila anda
mahu membuktikan storan atau DeepSeek sebenar.

---

## 14. Sistem hidup (v2) — berbilang pengguna, tiada Execute manual

Workflow `InternTrack API v2 (pelbagai pengguna)` (`g3VY1frpiiXwPSGN`, 47 nod)
telah **diterbitkan**. Endpoint produksi kekal hidup 24/7:

```
POST https://n8n.demoappchat.com/webhook/interntrack-api
```

Tiada lagi butang Execute. Frontend kini menggunakan `MODE: "production"` dalam
`js/common.js`.

### Pengasingan pengguna

Setiap permintaan membawa `email` pengguna yang sedang log masuk (ditambah
automatik oleh `IT.api`). Pelayan menapis semua bacaan dengan emel itu:

| Aksi | Tapisan |
|---|---|
| `dashboard` | permohonan, temu duga, notifikasi — hanya `email` sendiri |
| `list_applications` | hanya `email` sendiri |
| `list_interviews` | hanya `email` sendiri |
| `list_notifications` | hanya `email` sendiri |
| `update_status` | `id` **dan** `email` mesti sepadan |
| `read_notification` | `id` **dan** `email` mesti sepadan |
| `create_*` | rekod ditulis dengan `email` pemilik |

Tiada lajur baharu diperlukan — keempat-empat jadual (`users`, `applications`,
`interviews`, `notifications`) sudah ada lajur `email`.

### Aliran pengguna baharu

1. Buka `login.html` → tab **Daftar** → nama, emel, kata laluan (min. 6 aksara).
2. Sistem mencipta akaun (kata laluan dicincang SHA-256 dengan salt) dan log masuk.
3. Papan pemuka kosong (0 permohonan) — setiap pengguna bermula bersih.
4. Tambah permohonan → disimpan ke Data Table dengan emel mereka + cadangan AI.

### Mod setempat

- `?demo=1` — mod demo penuh (data contoh, tiada rangkaian).
- `?fallback=1` — benarkan sandaran data setempat bila n8n senyap (lalai: mati).
- `?badge=1` — tunjukkan lencana status data.






