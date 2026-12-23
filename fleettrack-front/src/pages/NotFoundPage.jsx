import { Link } from "react-router-dom";
import { useLanguage } from "../app/LanguageContext";

export default function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <main className="not-found-page">
      <div className="not-found-card">
        <span className="page-kicker">ERREUR 404</span>
        <h1>{t("Page introuvable")}</h1>
        <p className="page-description">{t("Cette adresse ne correspond à aucune route FleetTrackPRO.")}</p>
        <Link className="primary-link" to="/login">{t("Retour à la connexion")} <span>→</span></Link>
      </div>
    </main>
  );
}
