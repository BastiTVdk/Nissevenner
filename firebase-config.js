// ============================================================================
// 🎅 KONFIGURATION TIL KLASSENS NISSEVENNER
// ============================================================================
//
// SÅDAN FORBINDER DU DIN FIREBASE DATABASE (Tager 2 minutter):
// 1. Gå til https://console.firebase.google.com/ og log ind med din Google-konto.
// 2. Klik på "Create a project" (eller "Opret et projekt") og kald det f.eks. "nissevenner".
// 3. På projektets forside: Klik på Web-ikonet "</>" for at oprette en Web-app.
// 4. Kopiér værdierne fra "export const firebaseConfig = { ... }" og indsæt dem herunder!
// 5. Gå til "Build" -> "Firestore Database" i menuen til venstre og klik "Create database"
//    (vælg "Start in test mode" eller brug reglerne fra firestore.rules).
// ============================================================================

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export const firebaseConfig = {
  apiKey: "AIzaSyDQvC0_sj3yD3HUKHBJd1PAnlvDjfMFqOU",
  authDomain: "nissevenner-2026.firebaseapp.com",
  projectId: "nissevenner-2026",
  storageBucket: "nissevenner-2026.firebasestorage.app",
  messagingSenderId: "500755691462",
  appId: "1:500755691462:web:a0cde1e9d26aa0b1c924c7",
  measurementId: "G-13MDWGN0GB"
};

// Adgangskode til Admin-panelet (hvor du indsætter listen fra Google Sheets)
// Skift denne til din egen hemmelige kode, så kun du kan indlæse/ændre nissefordelingen!
export const ADMIN_CODE = "#WilliamWW3";
