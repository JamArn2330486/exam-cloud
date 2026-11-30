/**
 * Billet 31 - Photo de profil, stockee chez Supabase. Le bucket est prive : l'affichage
 * passe par une URL signee et temporaire.
 */
import { getSupabaseClient } from "../supabase/client.ts";
import { PROFILE_PHOTOS_BUCKET, SIGNED_URL_TTL, isSupabaseConfigured } from "../supabase/config.ts";
import { getCurrentUid } from "../state/auth-state.ts";

const MAX_BYTES = 2 * 1024 * 1024; // 2 Mo - doit rester coherent avec supabase-storage.sql
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/** Chemin du fichier dans le bucket : "<uid>/avatar" (l'UID en premier segment, exige par les politiques). */
function cheminPhoto(uid: string): string {
  return `${uid}/avatar`;
}

/** Verifie le fichier choisi. Retourne un message d'erreur, ou null si tout va bien. */
export function validatePhotoFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return "Format non supporte. Utilisez une image PNG, JPEG, WebP ou GIF.";
  }
  if (file.size > MAX_BYTES) {
    return "L'image depasse 2 Mo. Choisissez un fichier plus leger.";
  }
  return null;
}

/** URL signee de la photo de l'utilisateur connecte, ou null s'il n'en a pas. */
export async function getProfilePhotoUrl(): Promise<string | null> {
  const uid = getCurrentUid();
  if (!uid || !isSupabaseConfigured()) return null;

  const { data, error } = await getSupabaseClient()
    .storage.from(PROFILE_PHOTOS_BUCKET)
    .createSignedUrl(cheminPhoto(uid), SIGNED_URL_TTL);

  // Pas de photo encore televersee : ce n'est pas une erreur a signaler a l'utilisateur.
  if (error) return null;
  return data?.signedUrl ?? null;
}

/** Televerse l'image et retourne l'URL signee pour l'afficher. */
export async function uploadProfilePhoto(file: File): Promise<string> {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase n'est pas configure : remplissez src/supabase/config.ts (billet 31).");
  }

  const uid = getCurrentUid();
  if (!uid) throw new Error("Aucun utilisateur connecte.");

  const invalid = validatePhotoFile(file);
  if (invalid) throw new Error(invalid);

  const bucket = getSupabaseClient().storage.from(PROFILE_PHOTOS_BUCKET);
  const path = cheminPhoto(uid);
  const upload = await bucket.upload(path, file, { upsert: true, contentType: file.type });
  if (upload.error) throw upload.error;
  const signed = await bucket.createSignedUrl(path, SIGNED_URL_TTL);
  if (signed.error) throw signed.error;
  return signed.data.signedUrl;
}
