import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getCollection, getMissionOrderUrl } from "../services/fleetService";
import StatusBadge from "../components/common/StatusBadge";
import MissionReportForm from "../features/trips/MissionReportForm";
import { createTrip as createTripRequest, updateTripStatus as updateTripRequest } from "../features/trips/api";
import { useTripsQuery } from "../features/trips/queries";
import { queryKeys } from "../app/queryKeys";
import { getApiErrorMessage } from "../services/api";
import { useRetryAfter } from "../shared/useRetryAfter";
import { useLanguage } from "../app/LanguageContext";

const emptyTrip = {
  pointDepart: "",
  pointArrivee: "",
  marchandise: "",
  dateDepartPrevue: "",
  dateArriveePrevue: "",
  chauffeur: "",
  camion: "",
  remorque: "",
};

export default function TripsPage({ session, role, onSessionExpired }) {
  const { t, language } = useLanguage();
  const { id: routeTripId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = role === "ADMIN";
  const queryClient = useQueryClient();
  const tripsQuery = useTripsQuery({ role, token: session.token, scope: session.scope, onUnauthorized: onSessionExpired });
  const { remainingSeconds } = useRetryAfter(tripsQuery);
  const trips = tripsQuery.data || [];
  const selectedTrip = routeTripId ? trips.find((trip) => trip._id === routeTripId) || null : null;
  const [drivers, setDrivers] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [trailers, setTrailers] = useState([]);
  const [tripForm, setTripForm] = useState(emptyTrip);
  const [startKilometers, setStartKilometers] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(false);
  const loaded = tripsQuery.isFetched;

  const invalidateTrips = () => queryClient.invalidateQueries({ queryKey: [...queryKeys.privateRoot(session.scope), "trips"] });
  const createMutation = useMutation({
    mutationFn: (payload) => createTripRequest({ payload, token: session.token, onUnauthorized: onSessionExpired }),
    onSuccess: async () => { await invalidateTrips(); },
  });
  const statusMutation = useMutation({
    mutationFn: ({ tripId, action, payload }) => updateTripRequest({ tripId, action, payload, token: session.token, onUnauthorized: onSessionExpired }),
    onSuccess: async () => { await invalidateTrips(); },
  });

  const loading = tripsQuery.isFetching || optionsLoading;
  const saving = createMutation.isPending || statusMutation.isPending;
  const { remainingSeconds: createRetrySeconds } = useRetryAfter(createMutation);
  const { remainingSeconds: statusRetrySeconds } = useRetryAfter(statusMutation);

  async function loadTrips() {
    setError("");
    const result = await tripsQuery.refetch();
    if (result.error) setError(t(getApiErrorMessage(result.error)));
  }

  async function loadCreationOptions() {
    setOptionsLoading(true);
    setError("");

    const results = await Promise.allSettled([
      getCollection("/chauffeurs", session.token, "chauffeurs", onSessionExpired),
      getCollection("/camions", session.token, "camions", onSessionExpired),
      getCollection("/remorques", session.token, "remorques", onSessionExpired),
    ]);

    if (results.some((result) => result.status === "rejected")) {
      setError(t(getApiErrorMessage(results.find((result) => result.status === "rejected").reason)));
    } else {
      setDrivers(results[0].value.filter((driver) => !driver.isSuspended && !driver.estSuspendu));
      setTrucks(results[1].value.filter((truck) => !truck.estArchive && truck.statut === "DISPONIBLE"));
      setTrailers(results[2].value.filter((trailer) => !trailer.estArchive && trailer.statut === "DISPONIBLE"));
    }

    setOptionsLoading(false);
  }

  function handleTripFieldChange(event) {
    const { name, value } = event.target;
    setTripForm({ ...tripForm, [name]: value });
  }

  async function createTrip(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const departureTimestamp = new Date(tripForm.dateDepartPrevue).getTime();
    const arrivalTimestamp = new Date(tripForm.dateArriveePrevue).getTime();

    if (
      !Number.isFinite(departureTimestamp)
      || !Number.isFinite(arrivalTimestamp)
      || arrivalTimestamp < departureTimestamp
    ) {
      setError(t("La date d’arrivée prévue doit suivre la date de départ prévue."));
      return;
    }

    const payload = {
      ...tripForm,
      dateDepartPrevue: new Date(tripForm.dateDepartPrevue).toISOString(),
      dateArriveePrevue: new Date(tripForm.dateArriveePrevue).toISOString(),
    };

    try {
      await createMutation.mutateAsync(payload);
      setSuccess(t("Le trajet a été créé par le serveur."));
      setTripForm(emptyTrip);
    } catch (createError) {
      setError(t(getApiErrorMessage(createError)));
    }
  }

  async function updateTripStatus(action, payload) {
    if (!selectedTrip) {
      return { ok: false };
    }

    setError("");
    setSuccess("");

    if (
      action === "terminer"
      && Number(payload.kilometrageArrivee) <= Number(selectedTrip.kilometrageDepart)
    ) {
      setError(t("Le kilométrage d’arrivée doit dépasser celui du départ."));
      return { ok: false };
    }

    try {
      const response = await statusMutation.mutateAsync({ tripId: selectedTrip._id, action, payload });
      setSuccess(t(action === "demarrer" ? "Le trajet a démarré." : "Le trajet a été clôturé."));
      return { ok: true, trip: response?.data?.trajet || response?.data || response?.trajet || response };
    } catch (updateError) {
      setError(t(getApiErrorMessage(updateError)));
      return { ok: false, fieldErrors: updateError.fieldErrors };
    }
  }

  async function loadMissionOrder() {
    setError("");

    try {
      const url = await getMissionOrderUrl(selectedTrip._id, session.token, onSessionExpired);

      if (!url) {
        throw new Error(t("Le backend n’a pas retourné d’URL de téléchargement."));
      }

      // Keep the short-lived signed URL out of React state and persistent storage.
      window.location.assign(url);
    } catch (missionError) {
      setError(t(getApiErrorMessage(missionError)));
    }
  }

  function closeTripDetails() {
    navigate(isAdmin ? "/admin/trajets" : location.pathname.startsWith("/chauffeur/") ? "/chauffeur/trajets" : "/driver/trips");
  }

  function handleStartSubmit(event) {
    event.preventDefault();
    updateTripStatus("demarrer", {
      kilometrageDepart: Number(startKilometers),
    });
  }

  return (
    <>
      <div className="page-heading page-heading-row">
        <div>
          <span className="page-kicker">{t(isAdmin ? "ADMINISTRATION" : "MON ESPACE")}</span>
          <h1>{t(isAdmin ? "Trajets" : "Mes trajets")}</h1>
          <p className="page-description">{t(isAdmin ? "Consultez les trajets et planifiez les missions." : "Seuls les trajets qui vous sont assignés apparaissent ici.")}</p>
        </div>
        <button className="button button-secondary" onClick={loadTrips} disabled={loading || remainingSeconds > 0} type="button">
          {loading ? t("Chargement…") : remainingSeconds > 0 ? `${t("Réessayer dans")} ${remainingSeconds}s` : loaded ? t("Actualiser") : t("Charger les trajets")}
        </button>
      </div>

      {(error || tripsQuery.error) && <div className="feedback feedback-error" role="alert">{error || t(getApiErrorMessage(tripsQuery.error))}</div>}
      {tripsQuery.isLoading && <p className="empty-state" role="status">{t("Chargement des trajets…")}</p>}
      {success && <div className="feedback feedback-success" role="status">{success}</div>}

      <div className="trips-layout">
        <section className="panel collection-panel">
          <div className="panel-heading">
            <div>
              <h2>{t(isAdmin ? "Tous les trajets" : "Trajets assignés")}</h2>
              <p>{loaded ? `${trips.length} ${t("trajet(s)")}` : t("Données du backend")}</p>
            </div>
          </div>
          {!loaded && !tripsQuery.isLoading && !tripsQuery.isError && <p className="empty-state">{t("Charge les trajets pour consulter les données réelles.")}</p>}
          {loaded && !tripsQuery.isError && trips.length === 0 && <p className="empty-state">{t("Aucun trajet disponible.")}</p>}
          {trips.length > 0 && (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("Trajet")}</th>
                    <th>{t("Chauffeur")}</th>
                    <th>{t("Camion")}</th>
                    <th>{t("Départ prévu")}</th>
                    <th>{t("Statut")}</th>
                    <th>{t("Action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map((trip) => (
                    <tr className={selectedTrip?._id === trip._id ? "selected-row" : ""} key={trip._id}>
                      <td>{trip.pointDepart} <span aria-hidden="true">→</span> {trip.pointArrivee}</td>
                      <td>{trip.chauffeur?.prenom} {trip.chauffeur?.nom}</td>
                      <td>{trip.camion?.immatriculation || "—"}</td>
                      <td>{trip.dateDepartPrevue ? new Date(trip.dateDepartPrevue).toLocaleDateString(language === "ar" ? "ar" : language === "en" ? "en-GB" : "fr-FR") : "—"}</td>
                      <td><StatusBadge value={trip.statut} /></td>
                      <td>
                        <Link className="button button-small button-secondary" to={isAdmin ? `/admin/trajets/${trip._id}` : location.pathname.startsWith("/chauffeur/") ? `/chauffeur/trajets/${trip._id}` : `/driver/trips/${trip._id}`}>{t("Détail")}</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="trip-side-column">
          {routeTripId && loaded && !selectedTrip && !tripsQuery.isError && <p className="feedback feedback-error" role="alert">{t("Ce trajet est absent de la liste autorisée pour ce compte.")}</p>}
          {isAdmin && (
            <section className="panel resource-form trip-create-panel">
              <div className="panel-heading compact-heading">
                <div>
                  <h2>{t("Nouveau trajet")}</h2>
                  <p>{t("Assignez un chauffeur et des véhicules disponibles.")}</p>
                </div>
                <button className="text-button" onClick={loadCreationOptions} disabled={loading} type="button">{t("Charger les listes")}</button>
              </div>
              <form onSubmit={createTrip}>
                <label className="form-field">{t("Point de départ")}<input name="pointDepart" value={tripForm.pointDepart} onChange={handleTripFieldChange} required /></label>
                <label className="form-field">{t("Point d’arrivée")}<input name="pointArrivee" value={tripForm.pointArrivee} onChange={handleTripFieldChange} required /></label>
                <label className="form-field">{t("Marchandise")}<input name="marchandise" value={tripForm.marchandise} onChange={handleTripFieldChange} required /></label>
                <label className="form-field">{t("Départ prévu")}<input name="dateDepartPrevue" type="datetime-local" value={tripForm.dateDepartPrevue} onChange={handleTripFieldChange} required /></label>
                <label className="form-field">{t("Arrivée prévue")}<input name="dateArriveePrevue" type="datetime-local" value={tripForm.dateArriveePrevue} onChange={handleTripFieldChange} required /></label>
                <label className="form-field">{t("Chauffeur")}<select name="chauffeur" value={tripForm.chauffeur} onChange={handleTripFieldChange} required><option value="">{t("Choisir")}</option>{drivers.map((driver) => <option value={driver._id} key={driver._id}>{driver.prenom} {driver.nom}</option>)}</select></label>
                <label className="form-field">{t("Camion")}<select name="camion" value={tripForm.camion} onChange={handleTripFieldChange} required><option value="">{t("Choisir")}</option>{trucks.map((truck) => <option value={truck._id} key={truck._id}>{truck.immatriculation} · {truck.statut}</option>)}</select></label>
                <label className="form-field">{t("Remorque")}<select name="remorque" value={tripForm.remorque} onChange={handleTripFieldChange} required><option value="">{t("Choisir")}</option>{trailers.map((trailer) => <option value={trailer._id} key={trailer._id}>{trailer.immatriculation} · {trailer.statut}</option>)}</select></label>
                <button className="button button-primary form-submit" type="submit" disabled={saving || createRetrySeconds > 0}>{saving ? t("Création…") : createRetrySeconds > 0 ? `${t("Réessayer dans")} ${createRetrySeconds}s` : t("Créer le trajet")}</button>
              </form>
            </section>
          )}

          {selectedTrip && (
            <section className="panel trip-detail-panel">
              <div className="panel-heading compact-heading">
                <div>
                  <h2>{t("Détail du trajet")}</h2>
                  <p>{selectedTrip.pointDepart} → {selectedTrip.pointArrivee}</p>
                </div>
                <button className="text-button" onClick={closeTripDetails} type="button">{t("Fermer")}</button>
              </div>
              <div className="detail-row"><span>{t("Statut")}</span><StatusBadge value={selectedTrip.statut} /></div>
              <div className="detail-row"><span>{t("Marchandise")}</span><strong>{selectedTrip.marchandise}</strong></div>
              <div className="detail-row"><span>{t("Chauffeur")}</span><strong>{selectedTrip.chauffeur?.prenom} {selectedTrip.chauffeur?.nom}</strong></div>
              <div className="detail-row"><span>{t("Camion")}</span><strong>{selectedTrip.camion?.immatriculation || "—"}</strong></div>
              <div className="detail-row"><span>{t("Remorque")}</span><strong>{selectedTrip.remorque?.immatriculation || "—"}</strong></div>
              {selectedTrip.kilometrageDepart != null && <div className="detail-row"><span>{t("Départ mesuré")}</span><strong>{selectedTrip.kilometrageDepart} km</strong></div>}
              {selectedTrip.kilometrageArrivee != null && <div className="detail-row"><span>{t("Arrivée mesurée")}</span><strong>{selectedTrip.kilometrageArrivee} km</strong></div>}
              {selectedTrip.volumeGasoilConsommeLitres != null && <div className="detail-row"><span>{t("Gasoil consommé")}</span><strong>{selectedTrip.volumeGasoilConsommeLitres} L</strong></div>}
              {selectedTrip.coutCarburant != null && <div className="detail-row"><span>{t("Coût carburant confirmé")}</span><strong>{Number(selectedTrip.coutCarburant).toLocaleString(language === "en" ? "en-GB" : language === "ar" ? "ar" : "fr-FR")} MAD</strong></div>}
              {selectedTrip.remarquesChauffeur && <div className="detail-row"><span>{t("Remarques chauffeur")}</span><strong>{selectedTrip.remarquesChauffeur}</strong></div>}
              {selectedTrip.statut === "A_FAIRE" && !isAdmin && (
                <form className="trip-action-form" onSubmit={handleStartSubmit}>
                  <label className="form-field">{t("Kilométrage au départ")}<input type="number" min="1" step="1" value={startKilometers} onChange={(event) => setStartKilometers(event.target.value)} required /></label>
                  <button className="button button-primary form-submit" disabled={saving || statusRetrySeconds > 0} type="submit">{statusRetrySeconds > 0 ? `${t("Réessayer dans")} ${statusRetrySeconds}s` : t("Démarrer le trajet")}</button>
                </form>
              )}
              {selectedTrip.statut === "EN_COURS" && !isAdmin && (
                <MissionReportForm key={selectedTrip._id} tripId={selectedTrip._id} departureKm={selectedTrip.kilometrageDepart} initialTrip={selectedTrip} isPending={statusMutation.isPending} retryAfterSeconds={statusRetrySeconds} onSubmit={(payload) => updateTripStatus("terminer", payload)} />
              )}
              <button className="button button-secondary form-submit" onClick={loadMissionOrder} type="button">{t("Ouvrir PDF (nouveau lien temporaire)")}</button>
              {routeTripId && !isAdmin && <Link className="text-button" to={location.pathname.startsWith("/chauffeur/") ? "/chauffeur/trajets" : "/driver/trips"}>{t("Retour à mes trajets")}</Link>}
            </section>
          )}
        </aside>
      </div>
    </>
  );
}


