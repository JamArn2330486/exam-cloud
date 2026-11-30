/**
 * Billets 24 et 25 - Ecran de connexion / creation de compte.
 *
 * Ce projet n'a pas de routeur (pas de Next.js, pas de react-router) : App.tsx choisit quoi
 * afficher par rendu conditionnel. Cet ecran remplace donc toute l'application tant que
 * personne n'est connecte - c'est l'equivalent ici d'une "nouvelle page".
 */
import React, { useState } from "react";
import { signIn, signUp, describeAuthError } from "../../services/auth.ts";
import { isFirebaseConfigured } from "../../firebase/config.ts";
import { logError } from "../../utils/logger.ts";
import logoUrl from "../../assets/logo.png";

type Mode = "signin" | "signup";

export const AuthView: React.FC = () => {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const configured = isFirebaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "signup" && password !== confirmPassword) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signup") {
        await signUp(email.trim(), password);
      } else {
        await signIn(email.trim(), password);
      }
      // Pas de redirection a faire : App.tsx re-rend tout seul des que auth-state change.
    } catch (err) {
      logError("auth", mode === "signup" ? "creation de compte" : "connexion", err);
      setError(describeAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-header">
          <img src={logoUrl} alt="" className="auth-logo" />
          <h1 className="auth-title">Outil Marie</h1>
          <p className="auth-subtitle">Gestion des services communautaires</p>
        </div>

        {!configured && (
          <div className="auth-alert auth-alert-warning" role="alert">
            Firebase n'est pas configure. Remplissez <code>src/firebase/config.ts</code> avec les
            valeurs de votre projet (billet 22) avant de pouvoir vous connecter.
          </div>
        )}

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signin"}
            className={`auth-tab ${mode === "signin" ? "active" : ""}`}
            onClick={() => switchMode("signin")}
          >
            Connexion
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            className={`auth-tab ${mode === "signup" ? "active" : ""}`}
            onClick={() => switchMode("signup")}
          >
            Creer un compte
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span>Courriel</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={!configured || busy}
            />
          </label>

          <label className="auth-field">
            <span>Mot de passe</span>
            <input
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={!configured || busy}
            />
          </label>

          {mode === "signup" && (
            <label className="auth-field">
              <span>Confirmer le mot de passe</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                disabled={busy}
              />
            </label>
          )}

          {error && (
            <div className="auth-alert auth-alert-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary auth-submit" disabled={!configured || busy}>
            {busy ? "Un instant..." : mode === "signup" ? "Creer mon compte" : "Se connecter"}
          </button>
        </form>
      </div>
    </div>
  );
};
