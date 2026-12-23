import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../app/queryKeys";
import { getTires } from "./api";

export function useTiresQuery({ token, scope, truckId, onUnauthorized }) {
  return useQuery({
    queryKey: queryKeys.tires.list(scope, truckId),
    queryFn: ({ signal }) => getTires({ token, signal, onUnauthorized }),
    enabled: Boolean(token && scope),
    select: (tires) => truckId
      ? tires.filter((tire) => String(tire.camion?._id || tire.camion || "") === String(truckId))
      : tires,
  });
}
