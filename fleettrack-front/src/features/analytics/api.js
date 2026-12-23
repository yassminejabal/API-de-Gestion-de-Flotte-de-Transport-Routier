import { apiRequest } from "../../services/api";

function withDateFilters(path, filters = {}) {
  const params = new URLSearchParams();
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export async function getTireHealth({ token, signal, onUnauthorized }) {
  const response = await apiRequest("/v2/analytics/tires/health-matrix", { token, signal, onUnauthorized });
  return response?.data;
}

export async function getDriverEcoPerformance({ token, signal, onUnauthorized }) {
  const response = await apiRequest("/v2/analytics/drivers/eco-performance", { token, signal, onUnauthorized });
  return response?.data;
}

export async function getFinancialEsg({ token, signal, onUnauthorized, filters }) {
  const path = withDateFilters("/v2/analytics/trips/financial-esg", filters);
  const response = await apiRequest(path, { token, signal, onUnauthorized });
  return response?.data;
}

export async function getFleetUtilization({ token, signal, onUnauthorized }) {
  const response = await apiRequest("/v2/analytics/fleet/utilization-trends", { token, signal, onUnauthorized });
  return response?.data;
}
