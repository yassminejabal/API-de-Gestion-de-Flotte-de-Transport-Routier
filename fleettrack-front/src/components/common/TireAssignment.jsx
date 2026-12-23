import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { assignTire } from "../../features/tires/api";
import { getApiErrorMessage } from "../../services/api";
import { getCollection } from "../../services/fleetService";
import { queryKeys } from "../../app/queryKeys";
import { useRetryAfter } from "../../shared/useRetryAfter";
import { useLanguage } from "../../app/LanguageContext";

export default function TireAssignment({ item, token, scope, onSuccess, onSessionExpired }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [truckId, setTruckId] = useState("");
  const [position, setPosition] = useState(item.position || "");
  const [error, setError] = useState("");
  const trucksQuery = useQuery({
    queryKey: [...queryKeys.privateRoot(scope), "trucks", "list"],
    queryFn: ({ signal }) => getCollection("/camions", token, "camions", onSessionExpired, signal),
    enabled: Boolean(token && scope),
    select: (trucks) => trucks.filter((truck) => !truck.estArchive),
  });
  const { remainingSeconds } = useRetryAfter(trucksQuery);
  const assignMutation = useMutation({
    mutationFn: () => assignTire({ tireId: item._id, payload: { camionId: truckId, position: position.trim() }, token, onUnauthorized: onSessionExpired }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tires.list(scope, truckId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tires.list(scope, item.camion?._id || item.camion) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tires.list(scope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.maintenance.alerts(scope) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.analytics.tires(scope) }),
      ]);
      await onSuccess();
    },
  });
  const { remainingSeconds: assignRetrySeconds } = useRetryAfter(assignMutation);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try { await assignMutation.mutateAsync(); }
    catch (assignmentError) { setError(getApiErrorMessage(assignmentError)); }
  }

  const trucks = trucksQuery.data || [];
  return (
    <form className="assignment-form" onSubmit={handleSubmit}>
      <div className="section-heading compact-section-heading">
        <h3>{t("Affecter à un camion")}</h3>
        <button className="text-button" onClick={() => trucksQuery.refetch()} disabled={trucksQuery.isFetching || remainingSeconds > 0} type="button">
          {trucksQuery.isFetching ? t("Chargement…") : remainingSeconds > 0 ? `${t("Réessayer dans")} ${remainingSeconds}s` : t("Actualiser les camions")}
        </button>
      </div>
      {trucksQuery.isLoading && <p role="status">{t("Chargement des camions…")}</p>}
      {(error || trucksQuery.error) && <p className="inline-error" role="alert">{error || getApiErrorMessage(trucksQuery.error)}</p>}
      <label className="form-field">{t("Camion")}<select value={truckId} onChange={(event) => setTruckId(event.target.value)} required><option value="">{t("Choisir un camion")}</option>{trucks.map((truck) => <option value={truck._id} key={truck._id}>{truck.immatriculation} · {truck.marque} {truck.modele}</option>)}</select></label>
      <label className="form-field">{t("Position")}<input value={position} onChange={(event) => setPosition(event.target.value)} required /></label>
      <button className="button button-primary form-submit" disabled={assignMutation.isPending || assignRetrySeconds > 0} type="submit">{assignMutation.isPending ? t("Affectation…") : assignRetrySeconds > 0 ? `${t("Réessayer dans")} ${assignRetrySeconds}s` : t("Affecter le pneu")}</button>
    </form>
  );
}
