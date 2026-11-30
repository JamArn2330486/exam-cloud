/** Billets 27 et 28 - Pont entre l'etat local et Firestore. */
import { isFirebaseConfigured } from "../firebase/config.ts";
import { getCurrentUid } from "./auth-state.ts";
import { getActivities, replaceAllActivities } from "./activities-repository.ts";
import { appState, notifyAppStateChange } from "./store.ts";
import { logError } from "../utils/logger.ts";
import { saveAppStateToDb } from "./db.ts";
import type { Activity } from "../types/activity.ts";

/** Vrai quand les activites doivent transiter par Firestore plutot que rester locales. */
export function isFirestoreActive(): boolean {
  return isFirebaseConfigured() && getCurrentUid() !== null;
}

/**
 * Billet 28 - Pousse les changements vers Firestore sans bloquer l'appelant.
 * Appele par saveDatabase() apres chaque ecriture locale reussie.
 */
let queuedSync = Promise.resolve();

export function syncActivitiesInBackground(activities: Activity[]): void {
  if (!isFirestoreActive()) return;
  const uid = getCurrentUid();
  const snapshot = structuredClone(activities);
  queuedSync = queuedSync.then(async () => {
    const m = await import("./activities-firestore.ts");
    if (getCurrentUid() === uid) await m.syncActivitiesToFirestore(snapshot);
  })
    .catch(e => logError("firestore", "synchronisation des activites", e));
}

/** Billets 27 et 29 - Remplace les activites en memoire par celles du compte connecte. */
export async function applyMyActivitiesFromFirestore(signal: AbortSignal): Promise<{ loaded: number; adopted: number }> {
  if (!isFirestoreActive()) return { loaded: 0, adopted: 0 };

  const uid = getCurrentUid()!;
  const firestoreModule = await import("./activities-firestore.ts");
  await queuedSync;
  signal.throwIfAborted();
  const remote = await firestoreModule.loadMyActivitiesFromFirestore(signal);

  signal.throwIfAborted();
  if (getCurrentUid() !== uid) throw new Error("Session modifiee.");
  const remoteIds = new Set(remote.map(a => a.id));
  const orphans = getActivities().filter(a => a && a.id && !a.owner_uid && !remoteIds.has(a.id));
  const activities = [...remote, ...orphans.map(a => ({ ...a, owner_uid: uid }))];
  if (orphans.length) await firestoreModule.syncActivitiesToFirestore(activities);
  signal.throwIfAborted();
  if (getCurrentUid() !== uid) throw new Error("Session modifiee.");
  await saveAppStateToDb({ ...appState, activities, activitiesOwnerUid: uid });
  signal.throwIfAborted();
  if (getCurrentUid() !== uid) throw new Error("Session modifiee.");
  replaceAllActivities(activities);
  notifyAppStateChange();

  return { loaded: remote.length, adopted: orphans.length };
}

/** Vide l'instantane de synchronisation (deconnexion, changement d'utilisateur). */
export async function resetActivitiesSync(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const m = await import("./activities-firestore.ts");
  m.resetFirestoreSyncCache();
}
