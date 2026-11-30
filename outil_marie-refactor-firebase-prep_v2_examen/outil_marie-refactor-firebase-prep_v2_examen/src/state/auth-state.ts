/**
 * Billets 23 a 25 - Etat de l'utilisateur connecte. Meme patron que view-state.ts ; aucun
 * module Firebase ici, c'est services/auth.ts qui pousse le resultat via setAuthUser().
 */
import { useSyncExternalStore } from "react";

/** Le strict minimum dont l'interface a besoin - pas le User complet de Firebase. */
export interface AuthUser {
  uid: string;
  email: string | null;
  photoURL: string | null;
}

export type AuthStatus = "loading" | "signed-in" | "signed-out";

let currentUser: AuthUser | null = null;
let status: AuthStatus = "loading";
const listeners = new Set<() => void>();

// Un seul objet-instantane, remplace a chaque changement : useSyncExternalStore compare les
// references, donc renvoyer un objet neuf a chaque appel de getSnapshot ferait boucler React.
let snapshot: { user: AuthUser | null; status: AuthStatus } = { user: null, status: "loading" };

function emit(): void {
  snapshot = { user: currentUser, status };
  listeners.forEach(listener => listener());
}

export function setAuthUser(user: AuthUser | null): void {
  currentUser = user;
  status = user ? "signed-in" : "signed-out";
  emit();
}

/** Appele quand Firebase n'est pas configure : on sort de l'etat "loading" sans utilisateur. */
export function setAuthUnavailable(): void {
  currentUser = null;
  status = "signed-out";
  emit();
}

/** Lecture synchrone, pour le code non-React (repositories, modules DOM-vanille). */
export function getAuthUser(): AuthUser | null {
  return currentUser;
}

/** Raccourci utilise par la couche Firestore pour etiqueter et filtrer les activites. */
export function getCurrentUid(): string | null {
  return currentUser ? currentUser.uid : null;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): { user: AuthUser | null; status: AuthStatus } {
  return snapshot;
}

export function useAuth(): { user: AuthUser | null; status: AuthStatus } {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
