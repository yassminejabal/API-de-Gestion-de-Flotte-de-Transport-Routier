import { useLanguage } from "../../app/LanguageContext";

export default function StatusBadge({ value }) {
  const { t } = useLanguage();
  const normalizedStatus = String(value || "INCONNU").toLowerCase();
  const className = normalizedStatus.replaceAll("_", "-");

  const label = String(value || "Inconnu").replaceAll("_", " ");
  return <span className={`status-badge status-${className}`}>{t(label)}</span>;
}
