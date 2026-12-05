# University AI Assistant (OGUZ AI)

Türkmen dilinde döredilen, akademiki işlerde kömek edýän AI we okuw platformasy.

## Öňünden syn (Preview)

**Canlı statik frontend önizlemesi (GitHub Pages):** https://beglibalsayew07-star.github.io/Oguz-ai/

> **Bellik:** GitHub Pages diňe statik React/Vite interfeýsini görkezýär; giriş, MySQL maglumatlar bazasy, faýl ýükleme we Gemini AI API soraglary üçin backend serweriň (`npm run dev` ýa-da `npm start`) işledilmegi zerurdyr.

### Giriş sahypasy
![OGUZ AI Giriş sahypasy](docs/screenshots/login.png)

### Talyp paneli (Baş sahypa)
![OGUZ AI Baş sahypa](docs/screenshots/dashboard.png)

### AI kömekçisi (Markdown we LaTeX/KaTeX goldawy)
![OGUZ AI Kömekçisi](docs/screenshots/ai-assistant.png)

### Okuw materiallary
![OGUZ AI Okuw materiallary](docs/screenshots/materials.png)

## Gysgaça düşünje

Bu platforma talyplar, okuwçylar we professiýallar üçin döredildi. Baş sahypada statistika, dersler, tapşyrgylar, AI kömekçisi, materiallar, testler we sazlamalar bar. Interfeýs tamamyna Türkmen dilinde, dark SaaS stilinde we responsive dizayn bilen işlenildi.

## Teknologiýalar

- Frontend: React + Vite + Tailwind CSS + React Router DOM
- Backend: Node.js + Express.js + MySQL + JWT + bcryptjs
- AI: OpenAI API ýa-da beýleki compatible API
- Säwlik: backend-side `.env` konfigurasiýa

## Proýekt gurluşy

```bash
.
├── public
├── src
│   ├── components
│   ├── context
│   ├── data
│   ├── layouts
│   ├── pages
│   ├── services
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── server
│   ├── config
│   ├── middleware
│   ├── models
│   ├── routes
│   ├── services
│   └── server.js
├── .env.example
├── .env
├── package.json
├── README.md
├── tailwind.config.js
├── postcss.config.js
└── vite.config.js
```

## Aşakydan başla

1. Dependency gurmak:

```bash
npm install
```

2. `.env` bazasy setup etmek:

```bash
cp .env.example .env
```

3. MySQL maglumatlar bazasyny döretmek:

```sql
CREATE DATABASE university_assistant;
```

4. Schema goşmak:

```bash
mysql -u root -p < server/models/schema.sql
```

5. Proýekti işletmek:

```bash
npm run dev
```

Aşakdaky adresler işlenjek:

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## Demo maglumatlar

Platforma demo maglumatlar bar: dersler, tapşyrgylar, sargyt we AI gepleşik. AI API açary nädogry bolanda backendde ýalňyşlyk habary görkezilýär.

## Önemli bellikler

- AI API key Frontend-de saklanmaz.
- Google Gemini API key diňe backend `.env` içinde `AI_API_KEY` hökmünde saklanýar. `AI_MODEL` sazlamasy backendde dolandyrylýar we deslapky ýagdaýda `gemini-3.5-flash-lite` modelini ulanýar; `.env.example` faýlyndaky nusga açar hakyky açar däldir.
- AI kömekçisi Türkmençe, iňlisçe, rusça we türkçe jogap berýär. Dil awtomatiki kesgitlenýär ýa-da ulanyjy tarapyndan saýlanyp bilner.
- Söhbetler giriş eden ulanyjynyň hasaby bilen baglanyşdyrylýar we bar bolan `conversations` hem-de `messages` tablisalarynda saklanýar.
- AI soraglary diňe backend arkaly iberilýär; açar React frontend-e geçirilmeýär.
- Hasaba alyş we giriş şol bir MySQL maglumatlar bazasyny ulanýar; e-poçta boşluklardan arassalanyp kiçi harplara geçirilýär, parol bolsa bcrypt bilen hash edilýär.
- Täze hasaplar diňe backend tarapyndan `STUDENT` roly bilen döredilýär. Girişden soň `SUPER_ADMIN` `/admin` sahypasyna, talyplar bolsa `/dashboard` sahypasyna geçirilýär.
- Arka tarap JWT bilen goraglanýar we her goragly soragda roly häzirki MySQL ýazgysyndan barlaýar.
- Okuw materiallarynyň maglumatlary we duýduryşlar MySQL-da saklanýar. Serwer işe başlanda `server/models/migrations/20261202_add_study_materials_and_notifications.sql` migrasiýasy goşmaça sütünleri we yzarlama tablisalaryny döredýär; bar bolan ulanyjy ýazgylary üýtgedilmeýär.
- Okuw faýllary `server/private-uploads/study-materials` bukjasynda, köpçülige açyk statik faýllardan daşarda saklanýar. Ýüklemek we göçürip almak JWT bilen goralan; diňe çap edilen materiallary talyplar görüp bilýär.
- Materialyň iň uly göwrümi her faýl üçin deslapky 50 MB. Ony serweriň `.env` faýlynda `STUDY_MATERIAL_MAX_FILE_SIZE_MB` bilen sazlap bolýar (1–500 MB); bir gezekde 10-a çenli faýl kabul edilýär.
- Täze bildirişler, okuw materiallary we umumy habarlar degişli talyplar üçin tranzaksiýanyň içinde MySQL-a ýazylýar. Duýduryş jaňy täze ýagdaýy takmynan her 30 sekuntda barlaýar, şonuň üçin ulgamdan çykan talyplar soň girenlerinde hem olary görýärler.
- Interfeýsleriň hemmesi Türkmen dilinde.

## Ösüş we öäeglikler

Bu proýekt başga dillerde hem işlänlik üçin meýilleşdirilip, dil parametrleri backendde üýtgedilip bilner. Iň soňky wersiýa üçin AI API-kä birikdirilende asly jogaplar ulanylýar.
