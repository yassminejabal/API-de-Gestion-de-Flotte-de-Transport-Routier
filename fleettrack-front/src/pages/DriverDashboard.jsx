import { Link } from "react-router-dom";
import StatusBadge from "../components/common/StatusBadge";
import { useTripsQuery } from "../features/trips/queries";
import { getApiErrorMessage } from "../services/api";
import { useLanguage } from "../app/LanguageContext";

export default function DriverDashboard({ session, scope = session.scope, onSessionExpired }) {
  const { t } = useLanguage();
  const tripsQuery = useTripsQuery({ role: "CHAUFFEUR", token: session.token, scope, onUnauthorized: onSessionExpired });
  const trips = tripsQuery.data || [];
  const displayName = [session.user.prenom, session.user.nom].filter(Boolean).join(" ");

  return (
    <>
      <div className="page-heading page-heading-row">
        <div>
          <span className="page-kicker">{t("MON ESPACE")}</span>
          <h1>{t("Bonjour, ")}{displayName || session.user.email}</h1>
          <p className="page-description">{t("Retrouvez les trajets qui vous sont assignés.")}</p>
        </div>
        <button className="button button-secondary" onClick={() => tripsQuery.refetch()} disabled={tripsQuery.isFetching} type="button">
          {tripsQuery.isFetching ? t("Chargement…") : tripsQuery.isFetched ? t("Actualiser") : t("Charger mes trajets")}
        </button>
      </div>

      {tripsQuery.isError && <div className="feedback feedback-error" role="alert">{t(getApiErrorMessage(tripsQuery.error))}</div>}

      <section className="driver-welcome">
        <h2>{t("Bonjour, ")}{displayName || session.user.email}</h2>
        <p>{t("Les trajets affichés ci-dessous proviennent de votre espace chauffeur.")}</p>
      </section>

      <section className="panel dashboard-panel driver-trips-panel">
        <div className="panel-heading">
          <div>
            <h2>{t("Mes trajets")}</h2>
            <p>{tripsQuery.isSuccess ? `${trips.length} trajet(s)` : t("Vos missions assignées")}</p>
          </div>
          <Link className="text-button" to="/chauffeur/trajets">{t("Ouvrir la liste")}</Link>
        </div>
        {tripsQuery.isPending && <p className="empty-state">{t("Chargement des trajets…")}</p>}
        {tripsQuery.isSuccess && trips.length === 0 && <p className="empty-state">{t("Aucun trajet pour le moment.")}</p>}
        {tripsQuery.isSuccess && trips.slice(0, 5).map((trip) => (
          <Link className="trip-summary-row" to={`/chauffeur/trajets/${trip._id}`} key={trip._id}>
            <span className="trip-route">{trip.pointDepart} <span aria-hidden="true">→</span> {trip.pointArrivee}</span>
            <StatusBadge value={trip.statut} />
          </Link>
        ))}
      </section>
    </>
  );
}
