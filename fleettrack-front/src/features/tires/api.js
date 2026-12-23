import { apiRequest } from "../../services/api";

export async function getTires({ token, signal, onUnauthorized }) {
  const response = await apiRequest("/pneus", { token, signal, onUnauthorized });
  const tires = response?.data?.pneus;
  if (!Array.isArray(tires)) throw new Error("La réponse pneus ne contient pas de liste.");
  return tires;
}

export function createTire({ payload, token, signal, onUnauthorized }) {
  return apiRequest("/pneus", {
    method: "POST", token, signal, onUnauthorized, body: JSON.stringify(payload),
  });
}

export function updateTire({ tireId, payload, token, signal, onUnauthorized }) {
  return apiRequest(`/pneus/${tireId}`, {
    method: "PUT", token, signal, onUnauthorized, body: JSON.stringify(payload),
  });
}

export function assignTire({ tireId, payload, token, signal, onUnauthorized }) {
  return apiRequest(`/pneus/${tireId}/assigner`, {
    method: "PUT", token, signal, onUnauthorized, body: JSON.stringify(payload),
  });
}

export function archiveTire({ tireId, token, signal, onUnauthorized }) {
  return apiRequest(`/pneus/${tireId}`, { method: "DELETE", token, signal, onUnauthorized });
}
