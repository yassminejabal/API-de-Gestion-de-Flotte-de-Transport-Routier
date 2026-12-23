import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { apiRequest, getApiErrorMessage } from "../services/api";
import { useTiresQuery } from "../features/tires/queries";
import { archiveTire, assignTire, createTire, updateTire } from "../features/tires/api";
import { queryKeys } from "../app/queryKeys";
import StatusBadge from "../components/common/StatusBadge";
import { useRetryAfter } from "../shared/useRetryAfter";
import { useLanguage } from "../app/LanguageContext";

const emptyForm = { numeroSerie: "", position: "", kilometrageActuel: "0", seuilUsureKm: "" };

export default function TruckTiresPage({ session, onSessionExpired }) {
  const { t } = useLanguage();
  const { id: truckId } = useParams();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const truckQuery = useQuery({
    queryKey: [...queryKeys.privateRoot(session.scope), "trucks", "list"],
    queryFn: async ({ signal }) => {
      const response = await apiRequest("/camions", { token: session.token, signal, onUnauthorized: onSessionExpired });
      return response?.data?.camions || [];
    },
    enabled: Boolean(session.token && session.scope),
    select: (trucks) => trucks.find((truck) => truck._id === truckId) || null,
  });
  const tiresQuery = useTiresQuery({ token: session.token, scope: session.scope, truckId, onUnauthorized: onSessionExpired });
  const { remainingSeconds } = useRetryAfter(tiresQuery);

  async function refreshRelatedData() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [...queryKeys.privateRoot(session.scope), "trucks", "list"] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.tires.list(session.scope, truckId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.tires.list(session.scope) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.alerts(session.scope) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.tires(session.scope) }),
    ]);
  }
  const saveMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      if (!id) return createTire({ payload, token: session.token, onUnauthorized: onSessionExpired });
      const { camion, position, ...tireFields } = payload;
      await updateTire({ tireId: id, payload: tireFields, token: session.token, onUnauthorized: onSessionExpired });
      return assignTire({ tireId: id, payload: { camionId: camion, position }, token: session.token, onUnauthorized: onSessionExpired });
    },
    onSettled: refreshRelatedData,
  });
  const archiveMutation = useMutation({
    mutationFn: (tireId) => archiveTire({ tireId, token: session.token, onUnauthorized: onSessionExpired }),
    onSettled: refreshRelatedData,
  });
  const { remainingSeconds: saveRetrySeconds } = useRetryAfter(saveMutation);
  const { remainingSeconds: archiveRetrySeconds } = useRetryAfter(archiveMutation);

  function editTire(tire) {
    setEditingId(tire._id);
    setForm({ numeroSerie: tire.numeroSerie || "", position: tire.position || "", kilometrageActuel: String(tire.kilometrageActuel ?? 0), seuilUsureKm: String(tire.seuilUsureKm ?? "") });
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const normalizedPosition = form.position.trim().toUpperCase();
    const occupied = tires.some((tire) => tire._id !== editingId && String(tire.position || "").trim().toUpperCase() === normalizedPosition);
    if (normalizedPosition && occupied) {
      setError("Cette position est déjà occupée par un autre pneu de ce camion.");
      return;
    }
    try {
      await saveMutation.mutateAsync({
        id: editingId,
        payload: { numeroSerie: form.numeroSerie.trim(), position: form.position.trim(), kilometrageActuel: Number(form.kilometrageActuel), seuilUsureKm: Number(form.seuilUsureKm), camion: truckId },
      });
      setNotice(editingId ? "Pneu modifié et liste actualisée." : "Pneu créé sur ce camion et liste actualisée.");
      setEditingId(null);
      setForm(emptyForm);
    } catch (mutationError) { setError(getApiErrorMessage(mutationError)); }
  }

  async function handleArchive(tire) {
    if (!window.confirm(`Archiver le pneu ${tire.numeroSerie} ?`)) return;
    setError("");
    setNotice("");
    try { await archiveMutation.mutateAsync(tire._id); setNotice("Pneu archivé et liste actualisée."); }
    catch (mutationError) { setError(getApiErrorMessage(mutationError)); }
  }

  const tires = tiresQuery.data || [];
  const busy = saveMutation.isPending || archiveMutation.isPending;

  return (
    <>
      <div className="page-heading"><span className="page-kicker">{t("ADMINISTRATION")}</span><h1>{t("Pneus du camion")}</h1><p className="page-description">{truckQuery.data?.immatriculation || t("Chargement du camion…")} — {t("modifications confirmées puis relues depuis l’API.")}</p><Link className="text-button" to="/admin/tires">{t("Ouvrir le parc complet")}</Link></div>
      {(error || truckQuery.error || tiresQuery.error) && <div className="feedback feedback-error" role="alert">{error || getApiErrorMessage(truckQuery.error || tiresQuery.error)}</div>}
      {notice && <div className="feedback feedback-success" role="status">{notice}</div>}
      {truckQuery.isLoading && <p className="empty-state panel" role="status">{t("Chargement du camion…")}</p>}
      {!truckQuery.isLoading && !truckQuery.error && !truckQuery.data && <p className="empty-state panel">{t("Camion introuvable ou archivé.")}</p>}
      <div className="trips-layout">
        <section className="panel collection-panel">
          <div className="panel-heading"><div><h2>{t("Pneus associés")}</h2><p>{tires.length} {t("pneu(x)")}</p></div><button className="text-button" onClick={() => tiresQuery.refetch()} disabled={tiresQuery.isFetching || remainingSeconds > 0} type="button">{tiresQuery.isFetching ? t("Actualisation…") : remainingSeconds > 0 ? `${t("Réessayer dans")} ${remainingSeconds}s` : t("Actualiser")}</button></div>
          {tiresQuery.isLoading && <p className="empty-state">{t("Chargement des pneus…")}</p>}
          {!tiresQuery.isLoading && tires.length === 0 && <p className="empty-state">{t("Aucun pneu associé à ce camion.")}</p>}
          {tires.length > 0 && <div className="table-scroll"><table className="data-table"><thead><tr><th>{t("Série")}</th><th>{t("Position")}</th><th>{t("Usure")}</th><th>{t("Seuil")}</th><th>{t("État")}</th><th>{t("Actions")}</th></tr></thead><tbody>{tires.map((tire) => <tr key={tire._id}><td>{tire.numeroSerie}</td><td>{tire.position || "—"}</td><td>{tire.kilometrageActuel ?? "—"} km</td><td>{tire.seuilUsureKm ?? "—"} km</td><td><StatusBadge value={tire.alerteRemplacement ? "A_REMPLACER" : "OK"} /></td><td><button className="text-button" onClick={() => editTire(tire)} type="button">{t("Modifier")}</button><button className="text-button" onClick={() => handleArchive(tire)} disabled={busy || archiveRetrySeconds > 0} type="button">{archiveRetrySeconds > 0 ? `${t("Réessayer dans")} ${archiveRetrySeconds}s` : t("Archiver")}</button></td></tr>)}</tbody></table></div>}
        </section>
        <section className="panel resource-form"><div className="panel-heading"><div><h2>{t(editingId ? "Modifier un pneu" : "Ajouter un pneu")}</h2><p>{t("Le camion courant sera lié à l’enregistrement.")}</p></div></div><form onSubmit={submit}>
          <label className="form-field">{t("Numéro de série")}<input value={form.numeroSerie} onChange={(event) => setForm({ ...form, numeroSerie: event.target.value })} required /></label>
          <label className="form-field">{t("Position")}<input value={form.position} onChange={(event) => setForm({ ...form, position: event.target.value })} required /></label>
          <label className="form-field">{t("Kilométrage actuel (km)")}<input type="number" min="0" step="1" value={form.kilometrageActuel} onChange={(event) => setForm({ ...form, kilometrageActuel: event.target.value })} required /></label>
          <label className="form-field">{t("Seuil d’usure (km)")}<input type="number" min="0" step="1" value={form.seuilUsureKm} onChange={(event) => setForm({ ...form, seuilUsureKm: event.target.value })} required /></label>
          <button className="button button-primary form-submit" disabled={busy || !truckQuery.data || saveRetrySeconds > 0}>{busy ? t("Enregistrement…") : saveRetrySeconds > 0 ? `${t("Réessayer dans")} ${saveRetrySeconds}s` : editingId ? t("Enregistrer") : t("Créer le pneu")}</button>
          {editingId && <button className="button button-secondary form-submit" onClick={() => { setEditingId(null); setForm(emptyForm); }} type="button">{t("Annuler la modification")}</button>}
        </form></section>
      </div>
    </>
  );
}
