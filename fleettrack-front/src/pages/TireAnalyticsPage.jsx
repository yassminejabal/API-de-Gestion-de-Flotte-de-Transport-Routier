import { useState } from "react";
import { useEcoPerformanceQuery, useFinancialEsgQuery, useFleetUtilizationQuery, useTireHealthQuery } from "../features/analytics/queries";
import { getApiErrorMessage } from "../services/api";
import { useRetryAfter } from "../shared/useRetryAfter";
import { useLanguage } from "../app/LanguageContext";

const metricLabels = {
  _id: "Position",
  nombrePneus: "Nombre de pneus",
  kilometrageMoyen: "Kilométrage moyen",
  nombrePneusCritiques: "Pneus critiques",
  budgetEstime: "Budget estimé",
  totalGasoil: "Carburant total",
  distanceTotale: "Distance totale",
  consommationMoyenne: "Consommation moyenne",
  scoreEco: "Score d’éco-conduite",
};

function displayMetric(value) {
  if (value === null || value === undefined || value === "") return "Non fourni";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function metricValue(key, value) {
  if (value === null || value === undefined || value === "") return "Non fourni";
  if (typeof value === "number") {
    const formatted = value.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
    if (/kilometrage|distance/i.test(key)) return `${formatted} km`;
    if (/gasoil|carburant/i.test(key)) return `${formatted} L`;
    if (/consommationmoyenne/i.test(key)) return `${formatted} L/100 km`;
    if (/scoreeco/i.test(key)) return `${formatted} / 100`;
    return formatted;
  }
  return displayMetric(value);
}

function AnalyticsData({ data }) {
  const { t } = useLanguage();
  if (Array.isArray(data)) {
    if (data.length === 0) return <p className="empty-state">{t("Aucune donnée retournée.")}</p>;
    const columns = [...new Set(data.flatMap((row) => row && typeof row === "object" ? Object.keys(row) : ["Valeur"]))];
    return <div className="table-scroll"><table className="data-table"><thead><tr>{columns.map((column) => <th key={column}>{t(metricLabels[column] || column)}</th>)}</tr></thead><tbody>{data.map((row, index) => <tr key={row?._id || row?.id || index}>{columns.map((column) => <td key={column}>{metricValue(column, row && typeof row === "object" ? row[column] : row)}</td>)}</tr>)}</tbody></table></div>;
  }
  if (data && typeof data === "object") {
    const entries = Object.entries(data);
    if (entries.length === 0) return <p className="empty-state">{t("Aucune donnée retournée.")}</p>;
    return <dl className="analytics-metrics">{entries.map(([label, value]) => <div key={label}><dt>{t(metricLabels[label] || label)}</dt><dd>{metricValue(label, value)}</dd></div>)}</dl>;
  }
  return <p className="analytics-metric-value">{displayMetric(data)}</p>;
}

function DataCard({ title, query, emptyMessage, unavailable = false, disabledMessage = "" }) {
  const { t } = useLanguage();
  const { remainingSeconds } = useRetryAfter(query);
  return (
    <section className="panel analytics-panel">
      <div className="panel-heading"><div><h2>{t(title)}</h2></div><button className="text-button" onClick={() => query.refetch()} disabled={query.isFetching || remainingSeconds > 0} type="button">{query.isFetching ? t("Chargement…") : remainingSeconds > 0 ? `${t("Réessayer dans")} ${remainingSeconds}s` : t("Réessayer")}</button></div>
      {disabledMessage && query.fetchStatus === "idle" && <p className="empty-state" role="status">{t(disabledMessage)}</p>}
      {!disabledMessage && query.isLoading && <p className="empty-state" role="status">{t("Chargement…")}</p>}
      {query.isError && <div className="feedback feedback-error" role="alert">{unavailable && query.error?.status === 404 ? t("Cette fonction n’est pas fournie par le backend actuel.") : getApiErrorMessage(query.error)}{query.data && <span> — {t("données précédentes affichées.")}</span>}</div>}
      {query.data == null && query.isSuccess && <p className="empty-state">{t(emptyMessage)}</p>}
      {query.data != null && <AnalyticsData data={query.data} />}
    </section>
  );
}

export default function TireAnalyticsPage({ session, onSessionExpired }) {
  const { t } = useLanguage();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const filtersValid = !startDate || !endDate || startDate <= endDate;
  const options = { token: session.token, scope: session.scope, onUnauthorized: onSessionExpired };
  const tires = useTireHealthQuery(options);
  const eco = useEcoPerformanceQuery(options);
  const financial = useFinancialEsgQuery({ ...options, filters: { startDate, endDate }, enabled: filtersValid });
  const utilization = useFleetUtilizationQuery(options);

  return (
    <>
      <div className="page-heading"><span className="page-kicker">{t("ANALYTICS")}</span><h1>{t("Rapports et analyses")}</h1><p className="page-description">{t("Chaque indicateur charge et se relance indépendamment. Les données affichées viennent de l’API.")}</p></div>
      <section className="panel maintenance-filters" aria-label={t("Période des analyses")}>
        <label className="form-field">{t("Du")}<input type="date" value={startDate} max={endDate || undefined} onChange={(event) => setStartDate(event.target.value)} /></label>
        <label className="form-field">{t("Au")}<input type="date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)} /></label>
        {!filtersValid && <p className="feedback feedback-error" role="alert">{t("La date de début doit précéder la date de fin.")}</p>}
      </section>
      <div className="dashboard-grid">
        <DataCard title="Matrice de santé des pneus" query={tires} emptyMessage="Aucune donnée renvoyée par l’API." />
        <DataCard title="Éco-conduite" query={eco} emptyMessage="Aucune donnée renvoyée par l’API." unavailable />
        <DataCard title="Rentabilité et ESG" query={financial} emptyMessage="Aucune donnée renvoyée par l’API." unavailable disabledMessage={!filtersValid ? "Corrigez la période pour charger ces données." : ""} />
        <DataCard title="Utilisation et immobilisation" query={utilization} emptyMessage="Aucune donnée renvoyée par l’API." unavailable />
        <section className="panel analytics-panel"><div className="panel-heading"><h2>{t("Rapports v1")}</h2></div><p className="empty-state">{t("Indisponible : aucun endpoint de rapports v1 n’est défini dans le contrat backend audité.")}</p></section>
      </div>
    </>
  );
}
