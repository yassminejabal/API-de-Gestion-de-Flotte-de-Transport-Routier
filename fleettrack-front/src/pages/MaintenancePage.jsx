import { useCallback, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import StatusBadge from "../components/common/StatusBadge";
import MaintenanceAlertList from "../features/maintenance/MaintenanceAlertList";
import { useMaintenanceAlertsQuery } from "../features/maintenance/queries";
import { getApiErrorMessage } from "../services/api";
import { useLanguage } from "../app/LanguageContext";
import { useRetryAfter } from "../shared/useRetryAfter";

const EMPTY_LIST = [];

function alertSeverity(resource, type) {
  const supplied = resource.severity || resource.criticite || resource.niveauAlerte;
  if (supplied) return String(supplied).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replaceAll(" ", "_");
  if (type === "Pneu" && resource.alerteRemplacement === true) return "CRITIQUE";
  if (type === "Camion" && resource.alerteMaintenance === true) return "A_SURVEILLER";
  if (typeof resource.alerteMaintenance === "string") return resource.alerteMaintenance.toUpperCase().replaceAll(" ", "_");
  return "NON_CLASSEE";
}

function matchesSeverity(value, filter) {
  if (filter === "Toutes") return true;
  const severity = value.toUpperCase();
  if (filter === "Critique") return /CRITIQUE|URGENT|REMPLACER/.test(severity);
  if (filter === "Bloquante") return /BLOQUANT|BLOCKING/.test(severity);
  if (filter === "Informative") return /INFO|INFORMAT/.test(severity);
  if (filter === "Non classée") return /NON_CLASSEE/.test(severity);
  return /SURVEILL|A_VERIFIER/.test(severity);
}

export default function MaintenancePage({ session, onSessionExpired }) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSeverity = searchParams.get("severity");
  const validSeverities = ["Critique", "Bloquante", "Informative", "À surveiller", "Non classée"];
  const severityFilter = validSeverities.includes(requestedSeverity) ? requestedSeverity : "Toutes";
  const [selectedAlertId, setSelectedAlertId] = useState(null);
  const query = useMaintenanceAlertsQuery({ token: session.token, scope: session.scope, onUnauthorized: onSessionExpired });
  const { remainingSeconds } = useRetryAfter(query);
  const alerts = query.data;
  const loading = query.isFetching;
  const error = query.error ? t(getApiErrorMessage(query.error)) : "";
  const loadAlerts = () => query.refetch();

  const trucks = alerts?.camions?.liste || EMPTY_LIST;
  const tires = alerts?.pneus?.liste || EMPTY_LIST;
  const alertRows = useMemo(() => [
    ...trucks.map((truck) => ({ id: `truck-${truck._id}`, title: `${t("Camion")} ${truck.immatriculation}`, subtitle: `${truck.marque || ""} ${truck.modele || ""} · ${truck.kilometrageActuel ?? 0} km`, severity: alertSeverity(truck, "Camion"), kind: "Camion", to: `/admin/camions/${truck._id}/pneus` })),
    ...tires.map((tire) => ({ id: `tire-${tire._id}`, title: `${t("Pneu")} ${tire.numeroSerie}`, subtitle: `${tire.camion?.immatriculation || t("Non affecté")} · ${tire.position || t("Position non renseignée")}`, severity: alertSeverity(tire, "Pneu"), kind: "Pneu", to: tire.camion?._id ? `/admin/camions/${tire.camion._id}/pneus` : "/admin/tires" })),
  ].filter((alert) => `${alert.title} ${alert.subtitle} ${alert.severity}`.toLowerCase().includes(search.trim().toLowerCase())
    && matchesSeverity(alert.severity, severityFilter)), [trucks, tires, search, severityFilter, t]);
  const selectedAlert = alertRows.find((alert) => alert.id === selectedAlertId) || null;
  const selectAlert = useCallback((alertId) => setSelectedAlertId(alertId), []);

  function changeSeverity(event) {
    const next = new URLSearchParams(searchParams);
    if (event.target.value === "Toutes") next.delete("severity");
    else next.set("severity", event.target.value);
    setSearchParams(next, { replace: true });
  }

  return (
    <>
      <div className="page-heading page-heading-row">
        <div>
          <span className="page-kicker">{t("ADMINISTRATION")}</span>
          <h1>{t("Maintenance")}</h1>
          <p className="page-description">{t("Alertes de maintenance calculées et retournées par le backend.")}</p>
        </div>
        <button className="button button-secondary" onClick={loadAlerts} disabled={loading || remainingSeconds > 0} type="button">
          {loading ? t("Actualisation…") : remainingSeconds > 0 ? `${t("Réessayer dans")} ${remainingSeconds}s` : alerts ? t("Actualiser") : t("Charger les alertes")}
        </button>
      </div>

      {error && <div className="feedback feedback-error" role="alert">{error}</div>}
      {query.isLoading && <p className="empty-state panel" role="status">{t("Chargement des alertes…")}</p>}
      {alerts && (
        <>
          <section className="panel maintenance-filters" aria-label={t("Filtres des alertes")}>
            <label className="form-field">{t("Recherche")}<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Camion, pneu, position…")} /></label>
            <label className="form-field">{t("Sévérité")}<select value={severityFilter} onChange={changeSeverity}><option value="Toutes">{t("Toutes")}</option><option value="Critique">{t("Critique")}</option><option value="Bloquante">{t("Bloquante")}</option><option value="Informative">{t("Informative")}</option><option value="À surveiller">{t("À surveiller")}</option><option value="Non classée">{t("Non classée")}</option></select></label>
          </section>
          <section className="panel dashboard-panel">
            <div className="panel-heading"><div><h2>{t("Alertes filtrées")}</h2><p>{alertRows.length} {t("élément(s)")}</p></div></div>
            <MaintenanceAlertList alerts={alertRows} selectedId={selectedAlert?.id} onSelect={selectAlert} />
            {selectedAlert && <p className="feedback feedback-info" role="status">{t(selectedAlert.kind)} {t("sélectionné :")} {selectedAlert.title} — {t(selectedAlert.severity)} <Link to={selectedAlert.to}>{t("Ouvrir la ressource")}</Link></p>}
          </section>
          <section className="stat-grid maintenance-stat-grid">
            <article className="stat-card"><span>{t("Total des alertes")}</span><strong>{alerts.totalAlertes ?? 0}</strong></article>
            <article className="stat-card"><span>{t("Camions en alerte")}</span><strong>{alerts.camions?.total ?? 0}</strong></article>
            <article className="stat-card"><span>{t("Pneus en alerte")}</span><strong>{alerts.pneus?.total ?? 0}</strong></article>
          </section>

          <div className="dashboard-grid maintenance-grid">
            <section className="panel dashboard-panel">
              <div className="panel-heading"><div><h2>{t("Camions concernés")}</h2><p>{trucks.length} {t("alerte(s) camion")}</p></div><Link className="text-button" to="/admin/trucks">{t("Voir les camions")}</Link></div>
              {trucks.length === 0 && <p className="empty-state">{t("Aucun camion signalé.")}</p>}
              {trucks.map((truck) => (
                <div className="alert-row" key={truck._id}>
                  <div><strong>{truck.immatriculation}</strong><span>{truck.marque} {truck.modele} · {truck.kilometrageActuel ?? 0} km</span></div>
                  <StatusBadge value={truck.statut} />
                </div>
              ))}
            </section>
            <section className="panel dashboard-panel">
              <div className="panel-heading"><div><h2>{t("Pneus concernés")}</h2><p>{tires.length} {t("alerte(s) pneu")}</p></div><Link className="text-button" to="/admin/tires">{t("Voir les pneus")}</Link></div>
              {tires.length === 0 && <p className="empty-state">{t("Aucun pneu signalé.")}</p>}
              {tires.map((tire) => (
                <div className="alert-row" key={tire._id}>
                  <div><strong>{tire.numeroSerie}</strong><span>{tire.camion?.immatriculation || t("Non affecté")} · {tire.position || t("Position non renseignée")}</span></div>
                  <StatusBadge value={tire.statut} />
                </div>
              ))}
            </section>
          </div>
        </>
      )}
      {!alerts && !error && <p className="empty-state panel">{t("Charge les alertes de maintenance pour voir les données réelles.")}</p>}
    </>
  );
}
