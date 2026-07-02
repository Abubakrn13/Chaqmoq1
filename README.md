# Chaqmoq — Do'kon avtomatlashtirish SaaS

Offline-first, ko'p-ijarali (multi-tenant) savdo tizimi. Har bir do'kon o'z paneliga
ega, platforma esa **superadmin** orqali barcha do'konlar va obunalarni boshqaradi.

- **Backend** — Node.js + Express, JWT auth, ma'lumot diskka JSON-faylda saqlanadi
- **Frontend** — React + Vite (11 bo'limli sotuvchi paneli + superadmin + landing)
- **Skaner** — telefon/noutbuk kamerasi orqali shtrix-kod (html5-qrcode)
- **Baza** — tashqi baza va C++ build-tool shart emas; faqat **Node.js 18+**

---

## 1. Tez ishga tushirish (bitta terminal)

Backend tayyor `frontend/dist` ni o'zi tarqatadi.

```bash
cd backend
npm install
npm start
```

Brauzerda: **http://localhost:4000**

> **Muhim:** ochiq ro'yxatdan o'tish yo'q. Do'kon loginlari **faqat superadmin**
> tomonidan yaratiladi. Foydalanuvchi login olish uchun Telegram (**@abubakrmirzaev**)
> orqali yozadi — siz unga superadmin paneldan hisob ochib berasiz.

### Superadmin (platforma egasi)

Server birinchi ishga tushganda avtomatik yaratiladi:

```
login:  superadmin
parol:  admin123
```

Kirgach **/superadmin** paneli ochiladi. **"Yangi do'kon"** tugmasi orqali:
do'kon nomi, egasi ismi, **login (telefon)**, **parol** va **necha kun**
kiritasiz → hisob yaratiladi va login/parol ekranda ko'rsatiladi (egasiga berasiz).
Do'kon egasi shu login/parol bilan **http://localhost:4000** dan kiradi.

Superadmin shu yerda barcha do'konlar, tushum va muddat holatini boshqaradi
hamda istalgan do'konga **"Muddat berish"** yoki uni to'xtatishi mumkin.

---

## 2. Dasturlash rejimi (ikki terminal)

```bash
# 1-terminal
cd backend && npm install && npm start        # :4000

# 2-terminal
cd frontend && npm install && npm run dev      # :5173
```

Frontend'ni o'zgartirgach qayta build: `cd frontend && npm run build`.

---

## 3. Sotuvchi panelidagi bo'limlar

| Bo'lim | Vazifa |
|--------|--------|
| **Boshqaruv paneli** | Bugungi tushum/foyda, 7 kunlik grafik, oxirgi sotuvlar, tez havolalar |
| **Sotish** | Kassa: qidiruv, kategoriya, **kamera skaner**, savat, 6 to'lov turi, **Nasiya** (mijozga bog'lab). Yuqoridagi **filial almashtirgich** orqali istalgan filialga o'tib sotasiz — sotuv o'sha filialga yoziladi |
| **Bugungi sotuvlar** | Kunlik cheklar ro'yxati, foyda va qarz bilan |
| **Mahsulotlar** | Ombor: qo'shish/tahrirlash/o'chirish, kam qoldiq holati, ombor qiymati |
| **Qaytarish** | Tovar qaytarish — ombor avtomatik to'ldiriladi |
| **Mijozlar** | Mijozlar bazasi, har birining joriy qarzi |
| **Qarzlar** | Nasiya (kredit) sotuvlar, qisman/to'liq to'lovni qabul qilish |
| **Foyda** | Tushum, sof foyda, marja %, eng ko'p sotilganlar, to'lov turlari |
| **Arenda** | Ijara va boshqa xarajatlar (Kommunal, Ish haqi…), to'landi belgisi |
| **Filiallar** | Filiallar bo'yicha tushum/foyda taqqoslash, yetakchi filial |
| **Sozlamalar** | Do'kon nomi + foydalanish muddati holati va "Vaqt sotib olish" |
| **AI tahlilchi** | *(o'rnatilgan, kalitsiz)* Do'kon ma'lumotlari asosida savol-javob, foyda/qoldiq/qarz tahlili va tavsiyalar |

---

## 4. Foydalanish modeli — muddat (vaqt) asosida

Tariflar yo'q. Do'kon **faollik muddati** (necha kun) asosida ishlaydi — superadmin
kerakli kunga faollashtiradi.

- Do'kon egasi muddatni uzaytirish uchun **Telegram (@abubakrmirzaev)** orqali bog'lanadi
  (Sozlamalar → "Vaqt sotib olish", yoki landing sahifasidan).
- To'lov kelishilgach **superadmin** panelidan do'kon topiladi → **"Muddat berish"** →
  **necha kun** (7 / 30 / 90 / 180 / 365 yoki qo'lda) → tasdiqlanadi.
- Faollashtirilgach do'kon paneli **darhol ochiladi** — panel har 15 soniyada va oynaga
  qaytilganda holatni avtomatik tekshiradi (qayta yuklash shart emas).
- Muddat tugasa yoki superadmin to'xtatsa, do'konda **qulflangan ekran** chiqadi
  (Telegram tugmasi bilan). Bu faqat ko'rinish emas — server ham barcha savdo/ombor
  amallarini bloklaydi (HTTP 402), ya'ni muddatsiz do'kon ishlata olmaydi.

> Superadmin: `superadmin` / `admin123` → `/superadmin`. To'lov integratsiyasi (Click/Payme/
> Uzum) ulanmagan; hozircha faollashtirish qo'lda — kelishuvdan so'ng superadmin bajaradi.

---

## 5. Kamera bilan skanerlash

Sotish → **"Skanerlash"** → kamera ochiladi → shtrix-kodni ko'rsating → tovar
savatga tushadi (ketma-ket skanerlash mumkin).

⚠️ Brauzer kameraga faqat **`localhost`** yoki **`https://`** da ruxsat beradi.
Kamera bo'lmasa skaner oynasida shtrix-kodni qo'lda kiritish mumkin.

---

## 6. API qisqacha

Barcha `/api/*` (auth'dan tashqari) `Authorization: Bearer <token>` talab qiladi va
faqat o'z do'koningiz ma'lumotini qaytaradi (multi-tenant).

| Guruh | Asosiy endpointlar |
|-------|--------------------|
| auth | `POST /login`, `GET /me`, `PUT /shop`, `POST /subscription` (faqat bepul) |
| products | `GET /`, `GET /barcode/:code`, `POST /`, `PUT/DELETE /:id`, `POST /seed` |
| sales | `POST /` (nasiya, filial), `GET /today`, `GET /stats`, `GET /summary` |
| customers | `GET /` (qarz bilan), `POST /`, `PUT/DELETE /:id` |
| debts | `GET /`, `POST /pay` |
| returns | `GET /`, `POST /` (ombor to'ldiradi) |
| expenses | `GET /?category=`, `POST /`, `PUT/DELETE /:id` |
| branches | `GET /` (30 kunlik ko'rsatkich), `POST /`, `PUT/DELETE /:id` |
| superadmin | `GET /shops`, `POST /shops` (yangi login yaratish), `POST /shops/:id/subscription` |

---

## 7. Sozlash (ixtiyoriy)

`backend/.env.example` → `.env`:

```
PORT=4000
JWT_SECRET=uzun-tasodifiy-maxfiy-satr
```

---

## 8. Keyingi bosqich (yo'l xaritasi)

Quyidagilar ulanishga tayyor, ammo merchant akkaunt / davlat API kalitlari
talab qilgani uchun real ulanmagan:

- **To'lov:** Click, Payme, Uzum (muddatni avtomatik uzaytirish uchun ham)
- **Fiskal chek (OFD):** soliq provayderiga chek yuborish
- **Markirovka (TURON / Data Matrix)**
- **Telegram bot:** kunlik hisobot + kam qoldiq xabarlari
- **AI tahlil:** sotuv tarixidan bashorat

---

## 9. JSON-ombordan MongoDB'ga o'tish

Barcha o'qish/yozish bitta joyda — `backend/db.js`. Kattalashganda:
`npm install mongoose` → `db.js` ichini Mongoose bilan almashtirasiz →
`routes/*.js` deyarli o'zgarmaydi (ular faqat `shopId` bo'yicha filtrlaydi).

---

Savdolaringiz baroridan kelsin! ⚡

---

## 10. Railway'ga joylash (deploy)

Kod GitHub'ga yuboriladi va Railway uni o'zi quradi. `frontend/dist` git'ga
kirmaydi (`.gitignore`da) — Railway build paytida o'zi yasaydi.

**1) Kodni yuboring** (faqat manba, `node_modules` va `dist` kerak emas).

**2) Railway → New Project → Deploy from GitHub repo.**
Ildizdagi `package.json` tufayli Railway avtomatik:
`npm run build` (frontend'ni yasaydi) → `npm start` (backendni ishga tushiradi).
Agar qo'lda sozlash kerak bo'lsa:
- Build Command: `npm run build`
- Start Command: `npm start`

**3) O'zgaruvchilar** (Settings → Variables):
| O'zgaruvchi | Qiymat |
|-------------|--------|
| `JWT_SECRET` | uzun tasodifiy maxfiy satr (tokenlar shunga bog'liq) |
| `DATA_DIR` | `/data` |

> `PORT` ni **qo'ymang** — Railway o'zi beradi, kod uni o'qiydi.

**4) Volume qo'shing** (Settings → Volumes → Add Volume):
- Mount path: `/data` (yuqoridagi `DATA_DIR` bilan bir xil)

⚠️ **Eng muhimi shu.** Volume bo'lmasa, Railway'da har deployda fayl tizimi
o'chadi → `db.json` (barcha hisoblar, loginlar, sotuvlar) yo'qoladi va qaytadan
login qilishga to'g'ri keladi. Volume bilan hammasi saqlanadi.

**5) Redeploy.** Birinchi ishga tushishda superadmin urug'i yaratiladi
(`superadmin` / `admin123`). Kirib, do'kon loginlarini yaratasiz.

Railway HTTPS beradi — shuning uchun **kamera skaner telefonda ham ishlaydi**.

### Nega qayta login so'ralayotgan edi?
Token brauzerda 30 kun saqlanadi, lekin Railway'da baza (`db.json`) har deployda
o'chib ketsa, hisob yo'qoladi va token bekor bo'ladi. Yechim — yuqoridagi
`DATA_DIR` + Volume. Bundan tashqari, endi vaqtinchalik xatolikda sessiya
tushib qolmaydi (faqat token haqiqatan yaroqsiz bo'lsagina chiqadi).
