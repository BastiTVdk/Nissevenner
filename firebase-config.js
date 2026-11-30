// ============================================================================
// 🎅 KONFIGURATION TIL KLASSENS NISSEVENNER
// ============================================================================
//
// SÅDAN FORBINDER DU DIN FIREBASE DATABASE (Tager 2 minutter):
// 1. Gå til https://console.firebase.google.com/ og log ind med din Google-konto.
// 2. Klik på "Create a project" (eller "Opret et projekt") og kald det f.eks. "nissevenner".
// 3. På projektets forside: Klik på Web-ikonet "</>" for at oprette en Web-app.
// 4. Kopiér værdierne fra "const firebaseConfig = { ... }" og indsæt dem herunder!
// 5. Gå til "Build" -> "Firestore Database" i menuen til venstre og klik "Create database"
//    (vælg "Start in test mode" eller brug reglerne fra firestore.rules).
// ============================================================================

export const firebaseConfig = {
  apiKey: "INDSÆT_DIN_API_KEY_HER",
  authDomain: "INDSÆT_DIT_PROJEKT.firebaseapp.com",
  projectId: "INDSÆT_DIT_PROJECT_ID",
  storageBucket: "INDSÆT_DIT_PROJEKT.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456"
};

// Adgangskode til Admin-panelet (hvor du indsætter listen fra Google Sheets)
// Skift denne til din egen hemmelige kode, så kun du kan indlæse/ændre nissefordelingen!
export const ADMIN_CODE = "nissechef2026";
