import { useReducer, useRef } from "react";
import { useLanguage } from "../../app/LanguageContext";

const fields = ["startKm", "endKm", "fuelLitres", "note"];
const labels = {
  startKm: "Kilométrage au départ",
  endKm: "Kilométrage à l’arrivée",
  fuelLitres: "Gasoil consommé (L)",
  note: "Remarques chauffeur",
};

function createState(startKm, trip = {}) {
  return { values: {
    startKm: String(trip.kilometrageDepart ?? startKm ?? ""),
    endKm: String(trip.kilometrageArrivee ?? ""),
    fuelLitres: String(trip.volumeGasoilConsommeLitres ?? ""),
    note: String(trip.remarquesChauffeur ?? ""),
  }, errors: {}, submitting: false };
}

function reducer(state, action) {
  switch (action.type) {
    case "FIELD_CHANGED": {
      const errors = { ...state.errors };
      delete errors[action.field];
      return { ...state, values: { ...state.values, [action.field]: action.value }, errors };
    }
    case "VALIDATION_FAILED":
    case "SERVER_FIELD_ERRORS":
      return { ...state, errors: action.errors, submitting: false };
    case "SUBMITTING":
      return { ...state, errors: {}, submitting: true };
    case "SUBMIT_FAILED":
      return { ...state, submitting: false };
    case "RESET_FROM_SERVER":
      return createState(action.startKm, action.trip);
    default:
      return state;
  }
}

function validate(values, departureKm, t) {
  const errors = {};
  const startKm = Number(values.startKm);
  const endKm = Number(values.endKm);
  const fuelLitres = Number(values.fuelLitres);
  if (values.startKm === "" || !Number.isFinite(startKm) || startKm < departureKm) errors.startKm = t("Saisissez un kilométrage valide, au moins égal au départ enregistré.");
  if (values.endKm === "" || !Number.isFinite(endKm) || endKm <= startKm) errors.endKm = t("Le kilométrage d’arrivée doit dépasser celui du départ.");
  if (values.fuelLitres === "" || !Number.isFinite(fuelLitres) || fuelLitres <= 0) errors.fuelLitres = t("Saisissez une consommation supérieure à zéro.");
  return errors;
}

export default function MissionReportForm({ tripId, departureKm, initialTrip, onSubmit, isPending = false, retryAfterSeconds = 0 }) {
  const { t } = useLanguage();
  const [state, dispatch] = useReducer(reducer, { departureKm, trip: initialTrip }, (initial) => createState(initial.departureKm, initial.trip));
  const refs = useRef({});

  async function submit(event) {
    event.preventDefault();
    const errors = validate(state.values, Number(departureKm) || 0, t);
    if (Object.keys(errors).length) {
      dispatch({ type: "VALIDATION_FAILED", errors });
      refs.current[fields.find((field) => errors[field])]?.focus();
      return;
    }
    dispatch({ type: "SUBMITTING" });
    try {
      const result = await onSubmit({
        kilometrageArrivee: Number(state.values.endKm),
        volumeGasoilConsommeLitres: Number(state.values.fuelLitres),
        remarquesChauffeur: state.values.note,
      });
      if (result?.fieldErrors && Object.keys(result.fieldErrors).length) {
        const normalized = {};
        for (const [key, value] of Object.entries(result.fieldErrors)) {
          const field = ({ kilometrageDepart: "startKm", kilometrageArrivee: "endKm", volumeGasoilConsommeLitres: "fuelLitres", remarquesChauffeur: "note" })[key] || key;
          if (fields.includes(field)) normalized[field] = Array.isArray(value) ? value[0] : String(value);
        }
        dispatch({ type: "SERVER_FIELD_ERRORS", errors: normalized });
        refs.current[fields.find((field) => normalized[field])]?.focus();
      } else if (result?.ok) {
        dispatch({ type: "RESET_FROM_SERVER", startKm: departureKm, trip: result.trip });
      } else {
        dispatch({ type: "SUBMIT_FAILED" });
      }
    } catch (error) {
      dispatch({ type: "SUBMIT_FAILED" });
      throw error;
    }
  }

  return (
    <form className="trip-action-form" key={tripId} onSubmit={submit}>
      {fields.map((field) => {
        const multiline = field === "note";
        return (
          <label className="form-field" key={field}>
            {t(labels[field])}
            {multiline ? (
              <textarea ref={(node) => { refs.current[field] = node; }} value={state.values[field]} onChange={(event) => dispatch({ type: "FIELD_CHANGED", field, value: event.target.value })} rows="3" aria-invalid={Boolean(state.errors[field])} aria-describedby={state.errors[field] ? `${tripId}-${field}-error` : undefined} />
            ) : (
              <input ref={(node) => { refs.current[field] = node; }} type="number" min={field === "fuelLitres" ? "0.1" : "1"} step={field === "fuelLitres" ? "0.1" : "1"} value={state.values[field]} readOnly={field === "startKm"} onChange={field === "startKm" ? undefined : (event) => dispatch({ type: "FIELD_CHANGED", field, value: event.target.value })} required aria-invalid={Boolean(state.errors[field])} aria-describedby={state.errors[field] ? `${tripId}-${field}-error` : undefined} />
            )}
            {state.errors[field] && <span className="field-error" id={`${tripId}-${field}-error`}>{t(state.errors[field])}</span>}
          </label>
        );
      })}
      <button className="button button-primary form-submit" disabled={state.submitting || isPending || retryAfterSeconds > 0} type="submit">{state.submitting || isPending ? t("Enregistrement…") : retryAfterSeconds > 0 ? `${t("Réessayer dans")} ${retryAfterSeconds}s` : t("Clôturer le trajet")}</button>
    </form>
  );
}
