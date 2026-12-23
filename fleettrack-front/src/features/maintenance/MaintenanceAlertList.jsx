import { memo } from "react";
import StatusBadge from "../../components/common/StatusBadge";
import { useLanguage } from "../../app/LanguageContext";

export function MaintenanceAlertListView({ alerts, selectedId, onSelect }) {
  const { t } = useLanguage();
  if (alerts.length === 0) return <p className="empty-state">{t("Aucune alerte pour ces critères.")}</p>;
  return alerts.map((alert) => (
    <button className={`alert-row alert-row-button${selectedId === alert.id ? " selected-row" : ""}`} key={alert.id} onClick={() => onSelect(alert.id)} type="button">
      <span><strong>{alert.title}</strong><span>{alert.subtitle}</span></span>
      <StatusBadge value={alert.severity} />
    </button>
  ));
}

export default memo(MaintenanceAlertListView);
