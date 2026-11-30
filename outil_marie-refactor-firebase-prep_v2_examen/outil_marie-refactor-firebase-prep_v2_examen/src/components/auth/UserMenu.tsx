/**
 * Billets 25 et 31 - Bloc utilisateur au bas de la barre laterale : photo de profil,
 * courriel et deconnexion. L'URL de la photo etant temporaire, elle est redemandee.
 */
import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../../state/auth-state.ts";
import { signOutUser } from "../../services/auth.ts";
import { getProfilePhotoUrl, uploadProfilePhoto } from "../../services/profile-photo.ts";
import { resetActivitiesSync } from "../../state/activities-sync.ts";
import { isSupabaseConfigured } from "../../supabase/config.ts";
import { showToast } from "../../utils/utils.ts";
import { logError } from "../../utils/logger.ts";

function initialsFrom(email: string | null): string {
  if (!email) return "?";
  return email.trim().charAt(0).toUpperCase() || "?";
}

export const UserMenu: React.FC = () => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const uid = user ? user.uid : null;

  // Recharge l'URL signee a chaque changement d'utilisateur. `annule` evite d'ecrire dans
  // l'etat d'un composant deja demonte si la reponse arrive apres une deconnexion.
  useEffect(() => {
    let annule = false;
    if (!uid) {
      setPhotoUrl(null);
      return;
    }
    void getProfilePhotoUrl()
      .then(url => {
        if (!annule) setPhotoUrl(url);
      })
      .catch(e => logError("profil", "lecture de la photo de profil", e));
    return () => {
      annule = true;
    };
  }, [uid]);

  if (!user) return null;

  const handlePickPhoto = () => {
    if (!isSupabaseConfigured()) {
      showToast("Supabase n'est pas configure : remplissez src/supabase/config.ts (billet 31).", "error", 6000);
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Remis a zero tout de suite : sans ca, rechoisir le meme fichier ne declenche pas
    // d'evenement change et l'utilisateur croirait que le bouton ne fonctionne pas.
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadProfilePhoto(file);
      setPhotoUrl(url);
      showToast("Photo de profil mise a jour.", "success");
    } catch (err) {
      logError("profil", "televersement de la photo de profil", err);
      showToast(err instanceof Error ? err.message : "Le televersement a echoue.", "error", 6000);
    } finally {
      setUploading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      await resetActivitiesSync();
    } catch (err) {
      logError("auth", "deconnexion", err);
      showToast("La deconnexion a echoue.", "error");
    }
  };

  return (
    <div className="user-menu">
      <div className="user-menu-identity">
        <button
          type="button"
          className="user-avatar-btn"
          onClick={handlePickPhoto}
          disabled={uploading}
          title="Changer ma photo de profil"
          aria-label="Changer ma photo de profil"
        >
          {photoUrl ? (
            <img src={photoUrl} alt="" className="user-avatar-img" />
          ) : (
            <span className="user-avatar-initials">{initialsFrom(user.email)}</span>
          )}
          <span className="user-avatar-overlay">{uploading ? "..." : "Modifier"}</span>
        </button>

        <span className="user-menu-email" title={user.email || ""}>
          {user.email}
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: "none" }}
        onChange={handleFileChosen}
      />

      <button type="button" className="theme-toggle-btn user-signout-btn" onClick={handleSignOut}>
        <svg viewBox="0 0 24 24">
          <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.59L17 17l5-5zM4 5h8V3H4c-1.1 0-1.99.9-1.99 2L2 19c0 1.1.89 2 2 2h8v-2H4V5z" />
        </svg>
        <span style={{ marginLeft: "8px" }}>Se deconnecter</span>
      </button>
    </div>
  );
};
