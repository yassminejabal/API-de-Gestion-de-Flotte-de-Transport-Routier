import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../app/queryKeys";
import { getMaintenanceAlerts } from "./api";

export function useMaintenanceAlertsQuery({ token, scope, onUnauthorized }) {
  return useQuery({
    queryKey: queryKeys.maintenance.alerts(scope),
    queryFn: ({ signal }) => getMaintenanceAlerts({ token, signal, onUnauthorized }),
    enabled: Boolean(token && scope),
  });
}
