# 🎅 Klassens Nissevenner (GitHub Pages + Firebase Edition)

En gennemarbejdet jule-webapp til klassen med **3D-julekugler med nissehuer**, **glidende sider**, **4-cifret PIN-login**, **Nisse-Arkade med 3 minispil & multiplayer-udfordringer**, og **direkte Kopiér & Indsæt fra Google Sheets**.

---

## 🚀 Sådan lægger du den på GitHub Pages + Firebase (Tager 3 minutter)

Alle filerne i denne mappe er klar til at blive uploadet direkte til et GitHub repository!

### Trin 1: Opret Firebase Database (Gratis)
1. Gå til [Firebase Console](https://console.firebase.google.com/) og klik på **"Create a project"** (f.eks. `klasse-nissevenner`).
2. På projektets forside: Klik på **Web-ikonet (`</>`)** for at oprette en Web-app.
3. Kopiér nøglerne fra `const firebaseConfig = { ... }` og indsæt dem i [`firebase-config.js`](./firebase-config.js).
   - *Husk også at ændre `ADMIN_CODE` nederst i [`firebase-config.js`](./firebase-config.js) til din egen hemmelige admin-kode!*
4. I menuen til venstre i Firebase: Gå til **Build -> Firestore Database** og klik **"Create database"**.
5. Gå til fanen **Rules** inde i Firestore Database, kopiér indholdet fra [`firestore.rules`](./firestore.rules) derind, og klik **Publish**.

### Trin 2: Upload filerne til GitHub
1. Opret et nyt repository på GitHub (f.eks. `nissevenner`).
2. Upload alle filerne fra denne mappe (`index.html`, `styles.css`, `app.js`, `minigames.js`, `firebase-config.js`, `.nojekyll`, `firestore.rules`, `README.md`).
3. Gå til **Settings -> Pages** i dit GitHub repository.
4. Under **Branch**, vælg `main` (eller `master`) og klik **Save**.
5. Efter ca. 30 sekunder er din side live på `https://dit-brugernavn.github.io/nissevenner/`!

### Trin 3: Indsæt klasselisten fra Google Sheets
1. Åbn din nye hjemmeside og klik på **"⚙️ Admin / Indlæs fra Google Sheets"** nederst.
2. Log ind med din `ADMIN_CODE`.
3. Kopiér dine rækker fra Google Sheets (`Navn` og `Nisse for`) og sæt dem ind i boksen.
4. Klik på **"🎲 Generér 4-cifrede PIN-koder"** og derefter **"📋 Kopiér tabel med PIN-koder (til Google Sheets)"**, så du kan sætte PIN-koderne tilbage ind i dit eget Sheet.
5. Klik på **"🚀 Gem & Upload nissefordelingen til databasen"** – nu kan hele klassen logge ind!
