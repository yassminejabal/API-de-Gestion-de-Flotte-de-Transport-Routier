import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AppProviders from "../app/AppProviders";
import { createAppStore } from "../app/store";
import { createAppQueryClient } from "../app/queryClient";
import { server } from "../test/server";
import MaintenancePage from "./MaintenancePage";

function CurrentPath() {
  const location = useLocation();
  return <output data-testid="current-path">{location.pathname}{location.search}</output>;
}

describe("Maintenance filters and alert selection", () => {
  it("reads severity from the URL, filters the API rows and links the selected alert to its resource", async () => {
    const user = userEvent.setup();
    server.use(http.get("http://localhost:5000/api/maintenance/alertes", () => HttpResponse.json({ data: {
      totalAlertes: 2,
      camions: { total: 1, liste: [{ _id: "truck-a", immatriculation: "AA-100", alerteMaintenance: true }] },
      pneus: { total: 1, liste: [{ _id: "tire-a", numeroSerie: "PN-100", camion: { _id: "truck-a", immatriculation: "AA-100" }, alerteRemplacement: true }] },
    } })));
    const session = { token: "mock-token", scope: "admin-maint:session-1" };
    render(
      <AppProviders store={createAppStore()} queryClient={createAppQueryClient()}>
        <MemoryRouter initialEntries={["/admin/maintenance?severity=Critique"]}>
          <CurrentPath />
          <Routes><Route path="/admin/maintenance" element={<MaintenancePage session={session} onSessionExpired={() => {}} />} /></Routes>
        </MemoryRouter>
      </AppProviders>,
    );
    const tireAlert = await screen.findByRole("button", { name: /Pneu PN-100/i });
    expect(tireAlert).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Camion AA-100/i })).not.toBeInTheDocument();
    await user.click(tireAlert);
    expect(screen.getByRole("link", { name: /Ouvrir la ressource/i })).toHaveAttribute("href", "/admin/camions/truck-a/pneus");
    await user.selectOptions(screen.getByRole("combobox", { name: /sévérité/i }), "À surveiller");
    expect(await screen.findByRole("button", { name: /Camion AA-100/i })).toBeInTheDocument();
    expect(screen.getByTestId("current-path")).toHaveTextContent("severity=%C3%80+surveiller");
  });
});
