/** Billet 31 - Client Supabase, relie a l'authentification Firebase. */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig, isSupabaseConfigured } from "./config.ts";
import { getFirebaseAuth } from "../firebase/app.ts";
import { isFirebaseConfigured } from "../firebase/config.ts";

let client: SupabaseClient | null = null;

/** Jeton Firebase courant, ou null si personne n'est connecte. */
async function jetonFirebase(): Promise<string | null> {
  if (!isFirebaseConfigured()) return null;
  const user = getFirebaseAuth().currentUser;
  if (!user) return null;
  // getIdToken() renvoie le jeton en cache et le renouvelle tout seul quand il a expire.
  return user.getIdToken();
}

export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase n'est pas configure : remplissez src/supabase/config.ts (billet 31).");
  }
  if (!client) {
    client = createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
      accessToken: jetonFirebase
    });
  }
  return client;
}
