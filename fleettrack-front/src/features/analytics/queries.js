import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../../app/queryKeys";
import {
  getDriverEcoPerformance,
  getFinancialEsg,
  getFleetUtilization,
  getTireHealth,
} from "./api";

export function useTireHealthQuery({ token, scope, onUnauthorized }) {
  return useQuery({
    queryKey: queryKeys.analytics.tires(scope),
    queryFn: ({ signal }) => getTireHealth({ token, signal, onUnauthorized }),
    enabled: Boolean(token && scope),
  });
}

export function useEcoPerformanceQuery({ token, scope, onUnauthorized }) {
  return useQuery({
    queryKey: queryKeys.analytics.eco(scope),
    queryFn: ({ signal }) => getDriverEcoPerformance({ token, signal, onUnauthorized }),
    enabled: Boolean(token && scope),
  });
}

export function useFinancialEsgQuery({ token, scope, filters, onUnauthorized, enabled = true }) {
  return useQuery({
    queryKey: queryKeys.analytics.financialEsg(scope, filters),
    queryFn: ({ signal }) => getFinancialEsg({ token, signal, onUnauthorized, filters }),
    enabled: Boolean(token && scope && enabled),
  });
}

export function useFleetUtilizationQuery({ token, scope, onUnauthorized }) {
  return useQuery({
    queryKey: queryKeys.analytics.utilization(scope),
    queryFn: ({ signal }) => getFleetUtilization({ token, signal, onUnauthorized }),
    enabled: Boolean(token && scope),
  });
}
