import { apiRequest } from "../../services/api";

export async function getMaintenanceAlerts({ token, signal, onUnauthorized }) {
  const response = await apiRequest("/maintenance/alertes", { token, signal, onUnauthorized });
  return response?.data;
}

// The current API exposes alert reads only; rule and alert mutations need backend contract confirmation.
