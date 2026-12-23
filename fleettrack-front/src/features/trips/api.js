import { apiRequest } from "../../services/api";

export async function getMyTrips({ token, signal, onUnauthorized }) {
  const response = await apiRequest("/trajets/mes-trajets", { token, signal, onUnauthorized });
  return response?.data?.trajets || [];
}

export async function getAllTrips({ token, signal, onUnauthorized }) {
  const response = await apiRequest("/trajets", { token, signal, onUnauthorized });
  return response?.data?.trajets || [];
}

export function createTrip({ payload, token, signal, onUnauthorized }) {
  return apiRequest("/trajets", {
    method: "POST",
    token,
    signal,
    onUnauthorized,
    body: JSON.stringify(payload),
  });
}

export function updateTripStatus({ tripId, action, payload, token, signal, onUnauthorized }) {
  return apiRequest(`/trajets/${tripId}/${action}`, {
    method: "PATCH",
    token,
    signal,
    onUnauthorized,
    body: JSON.stringify(payload),
  });
}

export async function getMissionOrderUrl({ tripId, token, signal, onUnauthorized }) {
  const response = await apiRequest(`/v2/trips/${tripId}/mission-order-url`, {
    token,
    signal,
    onUnauthorized,
  });
  return response?.downloadUrl;
}
