// ⚠️ À REMPLIR avec la config de TON projet Firebase.
// (Console Firebase → ⚙️ Paramètres du projet → "Vos applications" → config SDK)
// Ces valeurs ne sont PAS secrètes : elles identifient le projet côté navigateur.
// La sécurité vient des "règles" de la Realtime Database (voir README).

export const firebaseConfig = {
  apiKey: "A_REMPLIR",
  authDomain: "A_REMPLIR.firebaseapp.com",
  databaseURL: "https://A_REMPLIR-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "A_REMPLIR",
  storageBucket: "A_REMPLIR.appspot.com",
  messagingSenderId: "A_REMPLIR",
  appId: "A_REMPLIR",
};

// Si la config n'est pas remplie, l'app affiche un message au lieu de planter.
export const CONFIG_READY = !firebaseConfig.apiKey.includes("A_REMPLIR");
