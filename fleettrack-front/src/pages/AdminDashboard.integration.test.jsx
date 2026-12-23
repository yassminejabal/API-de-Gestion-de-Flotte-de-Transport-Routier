import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AppProviders from "../app/AppProviders";
import { createAppStore } from "../app/store";
import { createAppQueryClient } from "../app/queryClient";
import { server } from "../test/server";
import AdminDashboard from "./AdminDashboard";

describe("AdminDashboard queries", () => {
  it("loads account scoped resource counts and maintenance alerts", async () => {
    server.use(
      http.get("http://localhost:5000/api/chauffeurs", () => HttpResponse.json({ data: { chauffeurs: [{ _id: "driver-1" }] } })),
      http.get("http://localhost:5000/api/camions", () => HttpResponse.json({ data: { camions: [{ _id: "truck-1", statut: "DISPONIBLE" }] } })),
      http.get("http://localhost:5000/api/remorques", () => HttpResponse.json({ data: { remorques: [] } })),
      http.get("http://localhost:5000/api/pneus", () => HttpResponse.json({ data: { pneus: [{ _id: "tire-1" }] } })),
      http.get("http://localhost:5000/api/trajets", () => HttpResponse.json({ data: { trajets: [] } })),
      http.get("http://localhost:5000/api/maintenance/alertes", () => HttpResponse.json({ data: { totalAlertes: 3, alertes: [] } })),
    );
    const session = { token: "admin-token", scope: "admin-1:session-1" };
    render(<AppProviders store={createAppStore()} queryClient={createAppQueryClient()}><MemoryRouter><AdminDashboard session={session} onSessionExpired={() => {}} /></MemoryRouter></AppProviders>);

    await waitFor(() => expect(screen.getByText("Chauffeurs").closest("a")).toHaveTextContent("1"));
    await waitFor(() => expect(screen.getByText("Alertes maintenance").closest("a")).toHaveTextContent("3"));
    expect(await screen.findByText("DISPONIBLE")).toBeInTheDocument();
  });
});
