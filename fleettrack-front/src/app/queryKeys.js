export const queryKeys = {
  privateRoot: (scope) => ["private", scope],
  trips: {
    list: (scope, role) => ["private", scope, "trips", "list", role],
    detail: (scope, tripId) => ["private", scope, "trips", "detail", tripId],
  },
  tires: {
    list: (scope, truckId) => ["private", scope, "tires", "truck", truckId || "all"],
    detail: (scope, tireId) => ["private", scope, "tires", "detail", tireId],
  },
  maintenance: {
    alerts: (scope) => ["private", scope, "maintenance", "alerts"],
    rules: (scope) => ["private", scope, "maintenance", "rules"],
  },
  reports: {
    summary: (scope, filters) => ["private", scope, "reports", "summary", filters],
  },
  analytics: {
    eco: (scope, filters = {}) => ["private", scope, "analytics", "eco", filters],
    tires: (scope, filters = {}) => ["private", scope, "analytics", "tires", filters],
    financialEsg: (scope, filters = {}) => ["private", scope, "analytics", "financial-esg", filters],
    utilization: (scope, filters = {}) => ["private", scope, "analytics", "utilization", filters],
  },
};

export function clearPrivateSessionCache(queryClient, scope) {
  if (!scope) return Promise.resolve();
  const queryKey = queryKeys.privateRoot(scope);
  return queryClient.cancelQueries({ queryKey }).then(() => {
    queryClient.removeQueries({ queryKey });
  });
}
