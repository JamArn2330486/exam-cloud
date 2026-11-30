/** Billets 26 a 29 - Les activites dans Firestore ; la configuration reste dans IndexedDB. */
import { collection, getDocsFromServer, query, where, deleteDoc, doc, setDoc, writeBatch, type DocumentData, type QuerySnapshot } from "firebase/firestore";
import { getFirestoreDb } from "../firebase/app.ts";
import { isFirebaseConfigured } from "../firebase/config.ts";
import { getCurrentUid } from "./auth-state.ts";
import type { Activity } from "../types/activity.ts";

export const ACTIVITIES_COLLECTION = "activities";

/** Instantane "id -> JSON" du dernier envoi reussi, pour n'ecrire que les differences. */
let lastSyncedById = new Map<string, string>();

/** Vrai quand les ecritures/lectures Firestore doivent avoir lieu. */
export function isFirestoreSyncActive(): boolean {
  return isFirebaseConfigured() && getCurrentUid() !== null;
}

/** Firestore refuse les champs `undefined` : on les retire avant l'envoi. */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (item !== undefined) out[key] = stripUndefined(item);
    }
    return out as T;
  }
  return value;
}

function fingerprint(activity: Activity): string {
  return JSON.stringify(stripUndefined(activity));
}

/** Billets 27 et 29 - Lit les activites de l'utilisateur connecte. */
export async function loadMyActivitiesFromFirestore(signal?: AbortSignal): Promise<Activity[]> {
  const uid = getCurrentUid();
  if (!uid) return [];
  const mine = query(collection(getFirestoreDb(), ACTIVITIES_COLLECTION), where("owner_uid", "==", uid));
  const snapshot = await getDocsFromServer(mine);
  signal?.throwIfAborted();
  if (getCurrentUid() !== uid) return [];
  return adoptSnapshot(snapshot);
}

/** Transforme l'instantane Firestore en tableau d'Activity et amorce le cache de synchronisation. */
function adoptSnapshot(snapshot: QuerySnapshot<DocumentData>): Activity[] {
  const activities = snapshot.docs.map(d => ({ ...(d.data() as Activity), id: d.id }));
  lastSyncedById = new Map(activities.map(a => [a.id, fingerprint(a)]));
  return activities;
}

/** Billet 28 - Ecrit une activite (creation ou modification). */
export async function saveActivityToFirestore(activity: Activity): Promise<void> {
  const uid = getCurrentUid();
  if (!uid) return;

  const payload = stripUndefined({ ...activity, owner_uid: activity.owner_uid || uid });
  await setDoc(doc(getFirestoreDb(), ACTIVITIES_COLLECTION, activity.id), payload);
  lastSyncedById.set(activity.id, fingerprint(payload as Activity));
}

/** Supprime definitivement le document (la suppression douce `deleted` reste une modification). */
export async function deleteActivityFromFirestore(id: string): Promise<void> {
  await deleteDoc(doc(getFirestoreDb(), ACTIVITIES_COLLECTION, id));
  lastSyncedById.delete(id);
}

/**
 * Billet 28 - Pousse vers Firestore tout ce qui a change depuis le dernier envoi.
 *
 * Appele par saveDatabase() (state.ts). Ne fait rien si Firebase n'est pas configure ou si
 * personne n'est connecte : l'application reste alors purement locale.
 */
export async function syncActivitiesToFirestore(activities: Activity[]): Promise<void> {
  if (!isFirestoreSyncActive()) return;

  const uid = getCurrentUid()!;
  const db = getFirestoreDb();
  const baseline = lastSyncedById;
  const changes: { id: string; activity?: Activity; print?: string }[] = [];
  const seen = new Set<string>();

  for (const activity of activities) {
    if (!activity?.id || (activity.owner_uid && activity.owner_uid !== uid)) continue;
    seen.add(activity.id);
    const payload = stripUndefined({ ...activity, owner_uid: uid });
    const print = fingerprint(payload);
    if (baseline.get(activity.id) !== print) changes.push({ id: activity.id, activity: payload, print });
  }
  for (const id of baseline.keys()) {
    if (!seen.has(id)) changes.push({ id });
  }

  for (let start = 0; start < changes.length; start += 450) {
    if (getCurrentUid() !== uid || baseline !== lastSyncedById) return;
    const chunk = changes.slice(start, start + 450);
    const batch = writeBatch(db);
    for (const change of chunk) {
      const ref = doc(db, ACTIVITIES_COLLECTION, change.id);
      if (change.activity) batch.set(ref, change.activity);
      else batch.delete(ref);
    }
    await batch.commit();
    for (const change of chunk) {
      if (change.print !== undefined) baseline.set(change.id, change.print);
      else baseline.delete(change.id);
    }
  }
}

/** Vide l'instantane (deconnexion, changement d'utilisateur). */
export function resetFirestoreSyncCache(): void {
  lastSyncedById = new Map();
}
