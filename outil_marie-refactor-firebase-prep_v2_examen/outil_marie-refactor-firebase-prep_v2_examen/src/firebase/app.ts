/** Billets 22, 23 et 26 - Initialisation de Firebase, au premier appel seulement. */
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { initializeApp, type FirebaseApp } from "firebase/app";
import { firebaseConfig, isFirebaseConfigured } from "./config.ts";

let app: FirebaseApp | null = null;

/** Billet 22 - l'application Firebase, initialisee une seule fois. */
export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase n'est pas configure : remplissez src/firebase/config.ts (billet 22).");
  }
  if (app) return app;

  app = initializeApp(firebaseConfig);
  if (typeof window !== "undefined" && firebaseConfig.measurementId) {
    void import("firebase/analytics").then(async ({ getAnalytics, isSupported }) => {
      if (await isSupported()) getAnalytics(getFirebaseApp());
    }).catch(error => console.warn("Analytics indisponible", error));
  }
  return app;
}

/** Billet 23 - service d'authentification de cette application. */
export function getFirebaseAuth(): Auth {
  // Billet 23
  return getAuth(getFirebaseApp());
}

/** Billet 26 - base de donnees Firestore de cette application. */
export function getFirestoreDb(): Firestore {
  // Billet 26
  return getFirestore(getFirebaseApp());
}
