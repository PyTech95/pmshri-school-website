# पीएम श्री राजकीयकृत महावीर उच्च माध्यमिक विद्यालय, मटिहानी — वेबसाइट (डेमो / MVP)

React (frontend) + Python FastAPI (backend) + MongoDB (database)।
एक ही Python process API भी चलाता है और बनी हुई React साइट भी दिखाता है, इसलिए छोटे VPS पर host करना आसान है।

## इसमें क्या-क्या है

**Public वेबसाइट** (पूरी साइट हिंदी और English दोनों में, मोबाइल पर ठीक चलती है)

| पृष्ठ | क्या दिखता है |
|---|---|
| मुख्य पृष्ठ | स्लाइडर फोटो, सूचना पट्ट, परिचय, सुविधाएँ, मेधावी छात्र, गैलरी |
| विद्यालय | परिचय, ध्येय वाक्य, “एक नज़र में” तथ्य, प्रधानाध्यापक का संदेश |
| शिक्षक | फोटो, पद, विषय, योग्यता, कब से पढ़ा रहे हैं |
| सुविधाएँ, गैलरी, मेधावी छात्र, संपर्क | जैसा नाम है |
| सूचनाएँ | तारीख-वार सूचनाएँ, PDF संलग्न करने की सुविधा |
| ऑनलाइन फ़ॉर्म | स्कूल का बनाया फ़ॉर्म बच्चे भरते हैं, रसीद संख्या मिलती है |
| परीक्षा परिणाम | रोल नंबर / प्रवेश संख्या + जन्म तिथि + captcha → अंक-पत्र, प्रिंट बटन |

**Admin panel** (`/admin`, हिंदी और English दोनों में)

- विद्यालय की जानकारी: नाम, पता, फ़ोन नंबर, ईमेल, परिचय, प्रधानाध्यापक का संदेश
- सूचनाएँ, स्लाइडर फोटो, शिक्षक, सुविधाएँ, गैलरी एल्बम, मेधावी छात्र: जोड़ें / बदलें / हटाएँ
- फ़ॉर्म बनाना (प्रश्न और उत्तर का प्रकार चुनकर), आए हुए आवेदन देखना, Excel (CSV) सूची डाउनलोड
- परीक्षा परिणाम: Excel/CSV अपलोड (पहले जाँच, फिर सेव), हाथ से एक-एक छात्र जोड़ना, जारी/बंद करना, पहले 3 को मेधावी सूची में भेजना
- पासवर्ड बदलना
- भाषा चुनना: हिंदी या English (पूरा सॉफ्टवेयर उसी भाषा में दिखता है)

## दो भाषाएँ: हिंदी और English

पूरा सॉफ्टवेयर दोनों भाषाओं में चलता है: public वेबसाइट भी और admin panel भी। भाषा चुनते ही menu, बटन, तालिकाएँ, फ़ॉर्म, अंक-पत्र और error संदेश उसी भाषा में दिखते हैं। चुनी हुई भाषा उसी browser में याद रहती है।

भाषा कहाँ से चुनें:

- **वेबसाइट पर:** हर पृष्ठ के सबसे ऊपर “हिंदी / English” बटन।
- **Admin में:** menu में “भाषा / Language” पृष्ठ (दो बड़े विकल्प: हिंदी और English), और login पृष्ठ पर भी वही दो बटन।

सामग्री (जो स्टाफ लिखता है) के बारे में:

- Admin में हर चीज़ के दो खाने हैं: हिंदी वाला और “English में” वाला। **English वाला खाना भरना ज़रूरी नहीं**; खाली हो तो English में भी हिंदी वाला ही दिखता है।
- Admin की सूचियों में चुनी हुई भाषा वाला पाठ ऊपर और दूसरी भाषा वाला उसके नीचे हल्के रंग में दिखता है, ताकि पता चले किसका अनुवाद बाकी है।
- फ़ॉर्म के विकल्प दोनों भाषाओं में उसी क्रम में लिखें। बच्चा किसी भी भाषा में भरे, उत्तर हिंदी विकल्प के रूप में सेव होता है; admin की सूची और Excel सूची में वह चुनी हुई भाषा में दिखता है।
- Result की Excel में `Name (English)` और `Father Name (English)` कॉलम वैकल्पिक हैं। आम विषयों के नाम (हिंदी, गणित, Science…), सूचना की श्रेणियाँ और श्रेणी/उत्तीर्ण जैसे शब्द अपने आप बदलते हैं; सूची `frontend/src/lib/i18n.jsx` में है।
- अनुवाद अपने आप नहीं होता: English वाला पाठ स्टाफ को खुद लिखना होगा। Automatic translation बाद में जोड़ा जा सकता है (उसके लिए paid translation API लगेगी)।

Developer के लिए:

- Public साइट के शब्द `frontend/src/lib/i18n.jsx` में हैं (`hi` और `en` दो सूचियाँ)।
- Admin panel हिंदी में लिखा है और हर पाठ `h()` से गुज़रता है (`frontend/src/admin/words.js`)। उसका English `frontend/src/admin/words-en.js` में है: हिंदी पाठ key है, English उसका मान। Admin में नया पाठ जोड़ें तो उसे `h('…')` या ``h`…` `` में लिखें और `words-en.js` में उसकी English पंक्ति जोड़ दें; `npm run dev` में जो पंक्ति छूट गई हो उसका नाम browser console में दिखता है।
- Browser हर request के साथ `X-Lang: hi|en` भेजता है; server के संदेश उसी भाषा में आते हैं (`backend/app/lang.py`)।

## डेमो चलाना (अपने कंप्यूटर पर)

ज़रूरत: Python 3.10+, MongoDB (चल रहा हो)। Node सिर्फ़ तब चाहिए जब frontend का code बदलना हो, क्योंकि बनी हुई साइट `frontend/dist` में पहले से है।

```bash
cp .env.example .env            # JWT_SECRET और ADMIN_PASSWORD बदल लें
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

अब खोलें: <http://localhost:8000> (वेबसाइट) और <http://localhost:8000/admin> (admin panel)।

- Admin login: `.env` में लिखा `ADMIN_USERNAME` / `ADMIN_PASSWORD` (नमूना फ़ाइल में `admin` / `Mahavir@1953`)।
- `.env` में `SEED_DEMO=true` हो तो खाली database में डेमो सामग्री अपने आप भर जाती है।
- डेमो परिणाम देखने के लिए: रोल नंबर `1001`, जन्म तिथि `15-08-2011`।
- डेमो सामग्री दोबारा भरनी हो: `python -m app.seed --reset` (admin login वैसा ही रहता है)।

### Frontend में बदलाव करना

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173 , API अपने आप :8000 पर जाती है
npm run build    # नया frontend/dist बनता है, backend वही दिखाता है
```

## VPS पर host करना

### तरीका 1: सीधे (systemd + nginx)

```bash
# 1. project को /var/www/pmshri-school में रखें, MongoDB install करके चालू करें
# 2. .env बनाएँ (JWT_SECRET, ADMIN_PASSWORD बदलें, TRUST_PROXY=true रखें)
cd /var/www/pmshri-school/backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
chown -R www-data /var/www/pmshri-school/backend/uploads

# 3. service और nginx
cp ../deploy/school-website.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now school-website
cp ../deploy/nginx.conf /etc/nginx/sites-available/school     # server_name में domain लिखें
ln -s /etc/nginx/sites-available/school /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d school-domain.in                            # HTTPS
```

### तरीका 2: Docker

```bash
cp .env.example .env     # मान बदलें
docker compose up -d --build
```

साइट `127.0.0.1:8000` पर चलेगी; domain और HTTPS के लिए ऊपर वाला nginx config लगाएँ।
(Docker files लिखी गई हैं पर इस डेमो को बनाते समय चलाकर नहीं जाँची गईं; पहली बार चलाते समय ध्यान से देखें।)

### तरीका 3: Render (demo link के लिए)

Render पर **एक Web Service** काफ़ी है; वही वेबसाइट, admin panel और API तीनों दिखाती है।

| Setting | मान |
|---|---|
| Service type | Web Service (Static Site नहीं) |
| Runtime | Python 3 |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |

Environment में ये रखें:

| नाम | मान |
|---|---|
| `MONGO_URL` | MongoDB Atlas का connection string (Atlas के Network Access में `0.0.0.0/0` allow करें) |
| `MONGO_DB` | `pmshri_school` |
| `SEED_DEMO` | `true` (खाली database में डेमो सामग्री भरने के लिए) |
| `ADMIN_PASSWORD` | अपना पासवर्ड; पहली बार चलने से **पहले** रखें। न रखा हो तो पहला पासवर्ड Logs में “Created admin” वाली पंक्ति में मिलेगा |
| `JWT_SECRET` | लंबा random पाठ (न हो तो हर restart पर admin logout हो जाता है) |
| `TRUST_PROXY` | `true` |

ध्यान रखें:

- अलग **Static Site न बनाएँ**। उसमें सिर्फ़ frontend होता है, API नहीं, इसलिए वहाँ “जानकारी लोड नहीं हो सकी” दिखता है। Link हमेशा Web Service वाला दें।
- Free plan में service कुछ देर खाली रहने पर सो जाती है; अगली बार खुलने में लगभग एक मिनट लगता है। Client को दिखाने से पहले link एक बार खोल लें।
- Free plan की disk स्थायी नहीं है: admin से अपलोड की गई फोटो और PDF restart पर हट जाती हैं (database की जानकारी बनी रहती है, और डेमो चित्र हर start पर दोबारा बन जाते हैं)। असली साइट के लिए VPS लें, या Render का paid plan और Disk।

### Live करने से पहले

1. `.env` में `JWT_SECRET` लंबा और random रखें, admin पासवर्ड बदलें।
2. Admin → “विद्यालय की जानकारी” में असली फ़ोन, ईमेल, पता, संदेश भरें और **“डेमो पट्टी दिखाएँ” बंद करें**। जब तक यह चालू है, साइट Google को index न करने को कहती है।
3. नमूना शिक्षक, छात्र, सूचनाएँ, फोटो और परिणाम हटाकर असली डालें।
4. HTTPS ज़रूर लगाएँ: परिणाम में बच्चों की जन्म तिथि रहती है।
5. Backup: रोज़ `mongodump --db pmshri_school --out /backup/$(date +%F)` और `backend/uploads` फ़ोल्डर की copy।
6. uvicorn का **एक ही worker** रखें (rate limit और captcha की गिनती process की memory में रहती है)।

## क्या असली है और क्या नमूना

- **असली** (logo और सार्वजनिक BSEB सूचियों से): विद्यालय का नाम, स्थापना 1953, ध्येय वाक्य, मैट्रिक कोड 51010, इंटर कोड 31127, तीनों संकाय, गाँव/थाना/ज़िला।
- **पुष्टि करनी है**: पिन कोड (843116 या 843117), PM SHRI से जुड़ी पंक्तियाँ।
- **नमूना**: शिक्षकों और छात्रों के नाम, अंक, सूचनाएँ, सुविधाओं का विवरण, फ़ोन नंबर, ईमेल, प्रधानाध्यापक का संदेश, सभी चित्र (code से बने illustration हैं, असली फोटो नहीं)।

## Result की Excel फ़ाइल

Admin → परीक्षा परिणाम → परीक्षा खोलें → “नमूना Excel फ़ाइल”।
ज़रूरी कॉलम: `Roll No`, `Name`, `DOB`। वैकल्पिक: `Admission No`, `Father Name`, `Section`, `Name (English)`, `Father Name (English)`। हिंदी शीर्षक (रोल नंबर, नाम, जन्म तिथि) भी चलते हैं।
बाकी हर कॉलम एक विषय माना जाता है; पूर्णांक कोष्ठक में लिखें, जैसे `Physics (70)`। अनुपस्थित के लिए `AB`।
उत्तीर्ण का नियम: हर विषय में परीक्षा के “न्यूनतम प्रतिशत” (default 33) जितने अंक। श्रेणी: 60%+ प्रथम, 45%+ द्वितीय, बाकी तृतीय।
यह नियम `backend/app/results_service.py` के `compute()` में है; स्कूल का नियम अलग हो तो वहीं बदलें।

## Project की बनावट

```
backend/app/main.py             app, security headers, React build serve करना
backend/app/routers/public.py   public API (साइट, सूचनाएँ, फ़ॉर्म जमा, परिणाम खोज)
backend/app/routers/admin_*.py  admin API (content, forms, results)
backend/app/security.py         पासवर्ड, JWT, captcha, rate limit
backend/app/lang.py             server के संदेश हिंदी या English में (X-Lang header से)
backend/app/results_service.py  अंक गणना, Excel/CSV import
backend/app/seed.py             पहला admin, default जानकारी, डेमो सामग्री
backend/tests/                  API tests
frontend/src/pages/             public पृष्ठ
frontend/src/admin/             admin panel
frontend/src/admin/words-en.js  admin panel के हर हिंदी पाठ का English
frontend/src/lib/i18n.jsx       हिंदी / English शब्द, विषयों के नाम, भाषा चुनने वाले helper
deploy/                         nginx और systemd के नमूने
```

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest                                                   # in-memory database (mongomock) पर
TEST_MONGO_URL=mongodb://127.0.0.1:27017 pytest          # असली MongoDB server पर
```

## आगे जो जोड़ा जा सकता है (इस MVP में नहीं है)

- हटाई गई फोटो की फ़ाइल disk से साफ़ करना (अभी database से हटती है, फ़ाइल `uploads` में रह जाती है)
- एक से ज़्यादा admin user और उनके अलग अधिकार
- सूचनाओं और परिणाम के लिए SMS / WhatsApp सूचना
- SEO के लिए server-side rendering / prerender
- छात्र की फोटो वाला अंक-पत्र, PDF डाउनलोड
