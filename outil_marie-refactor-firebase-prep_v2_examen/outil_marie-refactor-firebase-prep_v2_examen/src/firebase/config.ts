/**
 * Billet 22 - Configuration Firebase. Console Firebase > Parametres du projet >
 * Vos applications > Web (</>) : coller ici les valeurs affichees.
 */
export const firebaseConfig = {
  apiKey: "AIzaSyAxxHyrPLWwRkGNtKYUdzkI5T2Lw21myEk",
  authDomain: "exam-cloud-e3a67.firebaseapp.com",
  projectId: "exam-cloud-e3a67",
  storageBucket: "exam-cloud-e3a67.firebasestorage.app",
  messagingSenderId: "952915289466",
  appId: "1:952915289466:web:d4ca9de50bdd3aa677a2c3",
  measurementId: "G-C1CHT7DJMV"
};
/** Faux tant que la configuration est vide : l'application reste alors 100 % locale. */
export function isFirebaseConfigured(): boolean {
  return firebaseConfig.apiKey !== "";
}
