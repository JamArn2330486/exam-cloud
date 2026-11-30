/**
 * Billet 31 - Configuration publique de Supabase fournie par Vite.
 */
export const supabaseConfig = {
  url: import.meta.env?.VITE_SUPABASE_URL ?? "",
  publishableKey: import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY ?? ""
};

/** Nom du bucket qui contient les photos de profil (cree par supabase-storage.sql). */
export const PROFILE_PHOTOS_BUCKET = "profile-photos";

/** Duree de validite des URL signees servant a afficher une photo, en secondes. */
export const SIGNED_URL_TTL = 3600;

/** Faux tant que la configuration est vide : la photo de profil est alors desactivee. */
export function isSupabaseConfigured(): boolean {
  return supabaseConfig.url !== "" && supabaseConfig.publishableKey !== "";
}
