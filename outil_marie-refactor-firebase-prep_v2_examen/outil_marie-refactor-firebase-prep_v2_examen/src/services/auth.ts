/** Billets 23 a 25 - Authentification Firebase : compte, connexion, deconnexion. */
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut, type User } from "firebase/auth";
import { getFirebaseAuth } from "../firebase/app.ts";
import { isFirebaseConfigured } from "../firebase/config.ts";
import { setAuthUser, setAuthUnavailable } from "../state/auth-state.ts";
import { logError } from "../utils/logger.ts";

function toAuthUser(user: User | null) {
  if (!user) return null;
  return { uid: user.uid, email: user.email, photoURL: user.photoURL };
}

/** Billet 25 - Ecoute de l'etat de connexion, branchee une fois au montage de App.tsx. */
export function initAuthListener(): (() => void) | undefined {
  if (!isFirebaseConfigured()) {
    setAuthUnavailable();
    return;
  }
  try {
    return onAuthStateChanged(getFirebaseAuth(), user => setAuthUser(toAuthUser(user)));
  } catch (e) {
    logError("auth", "ecoute de l'etat de connexion", e);
    setAuthUnavailable();
  }
}

/** Billet 24 - Creation de compte. */
export async function signUp(email: string, password: string): Promise<void> {
  // Billet 24
  await createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
}

/** Billet 25 - Connexion. */
export async function signIn(email: string, password: string): Promise<void> {
  // Billet 25
  await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
}

/** Billet 25 - Deconnexion. */
export async function signOutUser(): Promise<void> {
  await signOut(getFirebaseAuth());
  setAuthUser(null);
}

/** Traduit les codes d'erreur Firebase les plus courants en messages affichables. */
export function describeAuthError(e: unknown): string {
  const code = typeof e === "object" && e !== null && "code" in e ? String((e as { code: unknown }).code) : "";
  switch (code) {
    case "auth/invalid-email":
      return "Adresse courriel invalide.";
    case "auth/missing-password":
      return "Veuillez saisir un mot de passe.";
    case "auth/weak-password":
      return "Le mot de passe doit compter au moins 6 caracteres.";
    case "auth/email-already-in-use":
      return "Un compte existe deja avec cette adresse.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Courriel ou mot de passe incorrect.";
    case "auth/too-many-requests":
      return "Trop de tentatives. Reessayez dans quelques minutes.";
    case "auth/network-request-failed":
      return "Probleme de reseau. Verifiez votre connexion.";
    default:
      return "La connexion a echoue. Voir la console pour les details.";
  }
}
