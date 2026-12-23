import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../app/queryKeys";
import { getAllTrips, getMyTrips } from "./api";

export function useTripsQuery({ role, token, scope, onUnauthorized }) {
  return useQuery({
    queryKey: queryKeys.trips.list(scope, role),
    queryFn: ({ signal }) => role === "ADMIN"
      ? getAllTrips({ token, signal, onUnauthorized })
      : getMyTrips({ token, signal, onUnauthorized }),
    enabled: Boolean(token && scope),
  });
}
