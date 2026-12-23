import { useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import AdminLayout from "../layouts/AdminLayout";
import DriverLayout from "../layouts/DriverLayout";
import ProtectedView from "../components/ProtectedView";
import CollectionManager from "../components/common/CollectionManager";
import LoginPage from "../pages/LoginPage";
import LandingPage from "../pages/LandingPage";
import AdminDashboard from "../pages/AdminDashboard";
import DriverDashboard from "../pages/DriverDashboard";
import MaintenancePage from "../pages/MaintenancePage";
import TireAnalyticsPage from "../pages/TireAnalyticsPage";
import TripsPage from "../pages/TripsPage";
import TruckTiresPage from "../pages/TruckTiresPage";
import { login } from "../services/authService";
import { driverConfig, tireConfig, trailerConfig, truckConfig } from "../pages/resourceConfigs";
import NotFoundPage from "../pages/NotFoundPage";
import { clearPrivateSessionCache } from "../app/queryKeys";

const SESSION_STORAGE_KEY = "fleettrack.session";

function restoreSession() {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem(SESSION_STORAGE_KEY) || "null");
    if (!stored?.token || !stored?.user || !["ADMIN", "CHAUFFEUR"].includes(stored.user.role)) {
      return null;
    }
    return { ...stored, scope: createSessionScope(stored.user) };
  } catch {
    return null;
  }
}

function createSessionScope(user) {
  const accountId = user._id || user.id || user.email || "unknown-account";
  const nonce = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${accountId}:${nonce}`;
}

export default function AppRouter() {
  const [session, setSession] = useState(restoreSession);
  const sessionScopeRef = useRef(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    sessionScopeRef.current = session?.scope || null;
  }, [session]);

  async function handleLogin(email, password) {
    const authenticatedSession = await login(email, password);
    const nextSession = {
      ...authenticatedSession,
      scope: createSessionScope(authenticatedSession.user),
    };
    sessionScopeRef.current = nextSession.scope;
    setSession(nextSession);
    try {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
        user: nextSession.user,
        token: nextSession.token,
      }));
    } catch {
      // Keep the signed-in session in memory if browser storage is unavailable.
    }
    return authenticatedSession.user;
  }

  function handleLogout() {
    const oldScope = sessionScopeRef.current;
    sessionScopeRef.current = null;
    setSession(null);
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // The in-memory session is still cleared.
    }
    void clearPrivateSessionCache(queryClient, oldScope);
  }

  function handleSessionExpired() {
    const oldScope = session?.scope;
    if (!oldScope || sessionScopeRef.current !== oldScope) return;
    sessionScopeRef.current = null;
    setSession(null);
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // The in-memory session is still cleared.
    }
    void clearPrivateSessionCache(queryClient, oldScope);
  }

  const home = session?.user.role === "ADMIN" ? "/admin" : "/driver";

  return (
    <Routes>
      <Route
        path="/login"
        element={session ? <Navigate to={home} replace /> : <LoginPage onLogin={handleLogin} />}
      />
      <Route path="/" element={session ? <Navigate to={home} replace /> : <LandingPage />} />
      <Route
        path="/admin"
        element={
          <ProtectedView session={session} roles={["ADMIN"]}>
            <AdminLayout session={session} onLogout={handleLogout} />
          </ProtectedView>
        }
      >
        <Route index element={<AdminDashboard session={session} onSessionExpired={handleSessionExpired} />} />
        <Route path="users" element={<CollectionManager config={driverConfig} token={session?.token} scope={session?.scope} onSessionExpired={handleSessionExpired} />} />
        <Route path="trucks" element={<CollectionManager config={truckConfig} token={session?.token} scope={session?.scope} onSessionExpired={handleSessionExpired} />} />
        <Route path="trailers" element={<CollectionManager config={trailerConfig} token={session?.token} scope={session?.scope} onSessionExpired={handleSessionExpired} />} />
        <Route path="tires" element={<CollectionManager config={tireConfig} token={session?.token} scope={session?.scope} onSessionExpired={handleSessionExpired} />} />
        <Route path="trips" element={<TripsPage sessiony={session} role="ADMIN" onSessionExpired={handleSessionExpired} />} />
        <Route path="trajets" element={<TripsPage session={session} role="ADMIN" onSessionExpired={handleSessionExpired} />} />
        <Route path="trajets/:id" element={<TripsPage session={session} role="ADMIN" onSessionExpired={handleSessionExpired} />} />
        <Route path="camions/:id/pneus" element={<TruckTiresPage session={session} onSessionExpired={handleSessionExpired} />} />
        <Route path="maintenance" element={<MaintenancePage session={session} onSessionExpired={handleSessionExpired} />} />
        <Route path="analytics/tires" element={<TireAnalyticsPage session={session} onSessionExpired={handleSessionExpired} />} />
        <Route path="analytics" element={<TireAnalyticsPage session={session} onSessionExpired={handleSessionExpired} />} />
        <Route path="rapports" element={<TireAnalyticsPage session={session} onSessionExpired={handleSessionExpired} />} />
      </Route>
      <Route
        path="/driver"
        element={
          <ProtectedView session={session} roles={["CHAUFFEUR"]}>
            <DriverLayout session={session} onLogout={handleLogout} />
          </ProtectedView>
        }
      >
        <Route index element={<DriverDashboard session={session} onSessionExpired={handleSessionExpired} />} />
        <Route path="trips" element={<TripsPage session={session} role="CHAUFFEUR" onSessionExpired={handleSessionExpired} />} />
        <Route path="trips/:id" element={<TripsPage session={session} role="CHAUFFEUR" onSessionExpired={handleSessionExpired} />} />
      </Route>
      <Route
        path="/chauffeur"
        element={
          <ProtectedView session={session} roles={["CHAUFFEUR"]}>
            <DriverLayout session={session} onLogout={handleLogout} />
          </ProtectedView>
        }
      >
        <Route index element={<DriverDashboard session={session} onSessionExpired={handleSessionExpired} />} />
        <Route path="trajets" element={<TripsPage session={session} role="CHAUFFEUR" onSessionExpired={handleSessionExpired} />} />
        <Route path="trajets/:id" element={<TripsPage session={session} role="CHAUFFEUR" onSessionExpired={handleSessionExpired} />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
