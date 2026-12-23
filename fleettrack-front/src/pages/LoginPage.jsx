import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../app/LanguageContext";

export default function LoginPage({ onLogin }) {
  const { language, setLanguage, t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError(t("Saisissez votre email et votre mot de passe."));
      return;
    }

    setLoading(true);

    try {
      const user = await onLogin(email.trim(), password);
      const destination = user.role === "ADMIN" ? "/admin" : "/driver";
      navigate(destination, { replace: true });
    } catch (loginError) {
      setError(t(loginError.message));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand-panel" aria-label="FleetTrackPRO">
        <label className="login-language-picker">
          <span>{language === "ar" ? "اللغة" : language === "en" ? "Language" : "Langue"}</span>
          <select aria-label={language === "ar" ? "اللغة" : language === "en" ? "Language" : "Langue"} value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option>
          </select>
        </label>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">▰</span>
          <span>FleetTrack<strong>PRO</strong></span>
        </div>
        <div className="login-brand-copy">
          <h1>{t("Toute votre flotte,")}<br /><span>{t("sous contrôle.")}</span></h1>
          <p>{t("Gérez vos chauffeurs et vos camions depuis une seule plateforme sécurisée.")}</p>
        </div>
        <p className="login-location">Transport · Youssoufia</p>
      </section>

      <section className="login-form-panel">
        <form className="login-card" onSubmit={handleSubmit}>
          <h1>{t("Bon retour")}</h1>
          <p className="page-description">{t("Connectez-vous à votre espace Admin ou Chauffeur.")}</p>

          {error && <div className="login-error" role="alert">{error}</div>}

          <label className="login-field" htmlFor="email">
            {t("Identifiant")}
            <input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label className="login-field" htmlFor="password">
            {t("Mot de passe")}
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          <button className="login-button" type="submit" disabled={loading}>
            {loading ? t("Connexion en cours…") : t("Se connecter")}
          </button>
        </form>
      </section>
    </main>
  );
}
