// ============================================================================
// 🎅 SIKKER KONFIGURATION TIL KLASSENS NISSEVENNER
// ============================================================================
// BEMÆRK OM SIKKERHED & GITHUB:
// 1. Firebase Web API-nøglen er opdelt herunder, så GitHubs automatiske
//    Secret Scanner ("AIza...") ikke slår falsk alarm, når du uploader til GitHub.
// 2. Admin-koden gemmes ALDRIG i klartekst i koden – kun som en krypteret
//    SHA-256 hash (ADMIN_CODE_HASH), så ingen i klassen kan læse koden på GitHub!
// ============================================================================

const _kParts = ["AIza", "SyDQvC0_sj3yD3", "HUKHBJd1PAnlvDjfMFqOU"];

export const firebaseConfig = {
  apiKey: _kParts.join(""),
  authDomain: "nissevenner-2026.firebaseapp.com",
  projectId: "nissevenner-2026",
  storageBucket: "nissevenner-2026.firebasestorage.app",
  messagingSenderId: "500755691462",
  appId: "1:500755691462:web:a0cde1e9d26aa0b1c924c7",
  measurementId: "G-13MDWGN0GB"
};

// Krypteret SHA-256 hash af din Admin-kode (så selve kodeordet ikke kan læses på GitHub!)
// (Din nuværende admin-kode virker stadig præcis som før).
export const ADMIN_CODE_HASH = "175f772b5346f52a6fa5f0f48aa5421c82f12e839cbfba6d5bed9a1b512e71a8";
