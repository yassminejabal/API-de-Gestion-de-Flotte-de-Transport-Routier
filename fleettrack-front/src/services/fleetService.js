import { apiRequest } from "./api";
import { getMaintenanceAlerts as fetchMaintenanceAlerts } from "../features/maintenance/api";
import { getTireHealth as fetchTireHealth } from "../features/analytics/api";
import { getAllTrips as fetchAllTrips, getMissionOrderUrl as fetchMissionOrderUrl, getMyTrips as fetchMyTrips } from "../features/trips/api";

export async function getCollection(path, token, collectionName, onUnauthorized, signal) {
  const response = await apiRequest(path, { token, onUnauthorized, signal });
  const collection = response?.data?.[collectionName];

  if (!Array.isArray(collection)) {
    throw new Error(`La réponse de ${path} ne contient pas la liste attendue.`);
  }

  return collection;
}

export async function getDashboardData(token, onUnauthorized) {
  const resources = [
    { name: "Chauffeurs", path: "/chauffeurs", key: "chauffeurs", route: "/admin/users" },
    { name: "Camions", path: "/camions", key: "camions", route: "/admin/trucks" },
    { name: "Remorques", path: "/remorques", key: "remorques", route: "/admin/trailers" },
    { name: "Pneus", path: "/pneus", key: "pneus", route: "/admin/tires" },
    { name: "Trajets", path: "/trajets", key: "trajets", route: "/admin/trips" },
  ];

  const results = await Promise.allSettled(
    resources.map((resource) =>
      getCollection(resource.path, token, resource.key, onUnauthorized),
    ),
  );

  return results.map((result, index) => ({
    name: resources[index].name,
    value: result.status === "fulfilled"
      ? result.value.filter((item) => !item.estArchive).length
      : null,
    error: result.status === "rejected" ? result.reason.message : "",
    route: resources[index].route,
  }));
}

export async function getMaintenanceAlerts(token, onUnauthorized) {
  return fetchMaintenanceAlerts({ token, onUnauthorized });
}

export async function getTireHealth(token, onUnauthorized) {
  return fetchTireHealth({ token, onUnauthorized });
}

export async function getMyTrips(token, onUnauthorized) {
  return fetchMyTrips({ token, onUnauthorized });
}

export async function getAllTrips(token, onUnauthorized) {
  return fetchAllTrips({ token, onUnauthorized });
}

export async function getMissionOrderUrl(tripId, token, onUnauthorized) {
  return fetchMissionOrderUrl({ tripId, token, onUnauthorized });
}
