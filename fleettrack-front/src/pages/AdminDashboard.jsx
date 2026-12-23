import { useQueries } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { queryKeys } from "../app/queryKeys";
import { useMaintenanceAlertsQuery } from "../features/maintenance/queries";
import { getCollection } from "../services/fleetService";
import { getApiErrorMessage } from "../services/api";
import { useLanguage } from "../app/LanguageContext";

const resources = [
  { name: "Chauffeurs", path: "/chauffeurs", key: "chauffeurs", route: "/admin/users" },
  { name: "Camions", path: "/camions", key: "camions", route: "/admin/trucks" },
  { name: "Remorques", path: "/remorques", key: "remorques", route: "/admin/trailers" },
  { name: "Pneus", path: "/pneus", key: "pneus", route: "/admin/tires" },
  { name: "Trajets", path: "/trajets", key: "trajets", route: "/admin/trajets" },
];

const quickLinks = [
  { to: "/admin/users", label: "Nouveau chauffeur" },
  { to: "/admin/trucks", label: "Ajouter un camion" },
  { to: "/admin/trajets", label: "Planifier un trajet" },
];

export default function AdminDashboard({ session, scope = session.scope, onSessionExpired }) {
  const { t } = useLanguage();
  const resourceQueries = useQueries({ queries: resources.map((resource) => ({
    queryKey: [...queryKeys.privateRoot(scope), "resources", resource.key],
    queryFn: ({ signal }) => getCollection(resource.path, session.token, resource.key, onSessionExpired, signal),
    enabled: Boolean(scope && session.token),
  })) });
  const maintenanceQuery = useMaintenanceAlertsQuery({ token: session.token, scope, onUnauthorized: onSessionExpired });
  const cards = resources.map((resource, index) => ({
    ...resource,
    query: resourceQueries[index],
    value: resourceQueries[index].data?.filter((item) => !item.estArchive).length,
  }));
  const trucksQuery = resourceQueries[1];
  const activeTrucks = (trucksQuery.data || []).filter((truck) => !truck.estArchive);
  const truckStatuses = ["DISPONIBLE", "EN_TRAJET", "EN_MAINTENANCE"].map((status) => ({
    status,
    total: activeTrucks.filter((truck) => truck.statut === status).length,
  }));
  const largestTruckGroup = Math.max(1, ...truckStatuses.map((item) => item.total));
  const errors = [...resourceQueries.map((query, index) => query.isError ? `${t(resources[index].name)} : ${t(getApiErrorMessage(query.error))}` : "").filter(Boolean)];
  if (maintenanceQuery.isError) errors.push(`${t("Maintenance")} : ${t(getApiErrorMessage(maintenanceQuery.error))}`);
  const isFetching = resourceQueries.some((query) => query.isFetching) || maintenanceQuery.isFetching;

  function refresh() {
    resourceQueries.forEach((query) => query.refetch());
    maintenanceQuery.refetch();
  }

  return (
    <>
      <div className="page-heading page-heading-row">
        <div>
          <span className="page-kicker">{t("TABLEAU DE BORD")}</span>
          <h1>{t("Tableau de bord")}</h1>
          <p className="page-description">{t("Vue d’ensemble des ressources retournées par l’API FleetTrackPRO.")}</p>
        </div>
        <button className="button button-secondary" onClick={refresh} disabled={isFetching} type="button">
          {isFetching ? t("Actualisation…") : t("Actualiser")}
        </button>
      </div>

      {errors.map((message) => <div className="feedback feedback-error" role="alert" key={message}>{message}</div>)}

        <section className="stat-grid" aria-label={t("Statistiques de la flotte")}>
        {cards.map((card) => (
          <Link className="stat-card" to={card.route} key={card.name}>
            <span>{t(card.name)}</span>
            <strong>{card.query.isPending ? "…" : card.value ?? "—"}</strong>
            {card.query.isError && <small>{t("Donnée indisponible · Réessayer")}</small>}
          </Link>
        ))}
        <Link className="stat-card stat-card-alert" to="/admin/maintenance">
          <span>{t("Alertes maintenance")}</span>
          <strong>{maintenanceQuery.isPending ? "…" : maintenanceQuery.data?.totalAlertes ?? "—"}</strong>
          {maintenanceQuery.isError && <small>{t("Donnée indisponible")}</small>}
        </Link>
      </section>

      <div className="dashboard-grid">
        <section className="panel dashboard-panel">
          <div className="panel-heading">
            <div><h2>{t("Camions par statut")}</h2><p>{t("Répartition des camions non archivés retournés par le backend")}</p></div>
            <Link className="text-button" to="/admin/trucks">{t("Voir la flotte")}</Link>
          </div>
          {trucksQuery.isPending && <p className="empty-state">{t("Chargement des camions…")}</p>}
          {trucksQuery.isError && <button className="button button-secondary" type="button" onClick={() => trucksQuery.refetch()}>{t("Réessayer")}</button>}
          {trucksQuery.isSuccess && truckStatuses.map((item) => (
            <div className="distribution-row" key={item.status}>
              <span>{t(item.status.replaceAll("_", " "))}</span><strong>{item.total}</strong>
              <span className={`distribution-bar distribution-${item.status.toLowerCase()}`} style={{ width: `${(item.total / largestTruckGroup) * 100}%` }} />
            </div>
          ))}
        </section>

        <section className="panel dashboard-panel quick-panel">
          <div className="panel-heading"><div><h2>{t("Accès rapide")}</h2><p>{t("Actions fréquentes")}</p></div></div>
          <div className="quick-links">
            {quickLinks.map((item) => <Link className="button button-primary quick-link" to={item.to} key={item.to}>{t(item.label)}</Link>)}
          </div>
        </section>
      </div>
    </>
  );
}
