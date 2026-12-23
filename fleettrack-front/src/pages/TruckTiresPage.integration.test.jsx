import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AppProviders from "../app/AppProviders";
import { createAppStore } from "../app/store";
import { createAppQueryClient } from "../app/queryClient";
import { server } from "../test/server";
import TruckTiresPage from "./TruckTiresPage";

describe("TruckTiresPage", () => {
  it("creates a tire for the selected truck and reloads the filtered API list", async () => {
    const user = userEvent.setup();
    const truckId = "truck-7";
    let tires = [];
    server.use(
      http.get("http://localhost:5000/api/camions", () => HttpResponse.json({ data: { camions: [{ _id: truckId, immatriculation: "AA-007" }] } })),
      http.get("http://localhost:5000/api/pneus", () => HttpResponse.json({ data: { pneus: tires } })),
      http.post("http://localhost:5000/api/pneus", async ({ request }) => {
        const payload = await request.json();
        tires = [{ ...payload, _id: "tire-9", camion: truckId }];
        return HttpResponse.json({ data: { pneu: tires[0] } }, { status: 201 });
      }),
    );
    const session = { token: "mock-token", scope: "admin-7:session-1", user: { role: "ADMIN" } };
    render(
      <AppProviders store={createAppStore()} queryClient={createAppQueryClient()}>
        <MemoryRouter initialEntries={[`/admin/camions/${truckId}/pneus`]}>
          <Routes><Route path="/admin/camions/:id/pneus" element={<TruckTiresPage session={session} onSessionExpired={() => {}} />} /></Routes>
        </MemoryRouter>
      </AppProviders>,
    );
    await screen.findByText(/AA-007/);
    await user.type(screen.getByLabelText(/Numéro de série/i), "PN-NEW-7");
    await user.type(screen.getByLabelText("Position"), "ARRIERE_GAUCHE");
    await user.type(screen.getByLabelText(/Seuil d’usure/i), "45000");
    await user.click(screen.getByRole("button", { name: /Créer le pneu/i }));
    await waitFor(() => expect(screen.getByText("PN-NEW-7")).toBeInTheDocument());
    expect(screen.getByText("45000 km")).toBeInTheDocument();
    expect(await screen.findByRole("status")).toHaveTextContent(/créé sur ce camion/i);
  });

  it("keeps an edited tire draft visible when the server rejects an occupied position", async () => {
    const user = userEvent.setup();
    const truckId = "truck-conflict";
    const tire = { _id: "tire-conflict", numeroSerie: "PN-OLD", position: "AVANT_GAUCHE", kilometrageActuel: 12000, seuilUsureKm: 40000, camion: { _id: truckId, immatriculation: "CC-123" } };
    server.use(
      http.get("http://localhost:5000/api/camions", () => HttpResponse.json({ data: { camions: [{ _id: truckId, immatriculation: "CC-123" }] } })),
      http.get("http://localhost:5000/api/pneus", () => HttpResponse.json({ data: { pneus: [tire] } })),
      http.put("http://localhost:5000/api/pneus/:id", () => HttpResponse.json({ data: { pneu: tire } })),
      http.put("http://localhost:5000/api/pneus/:id/assigner", () => HttpResponse.json({ message: "Position déjà occupée" }, { status: 409 })),
    );
    const session = { token: "mock-token", scope: "admin-conflict:session-1", user: { role: "ADMIN" } };
    render(<AppProviders store={createAppStore()} queryClient={createAppQueryClient()}><MemoryRouter initialEntries={[`/admin/camions/${truckId}/pneus`]}><Routes><Route path="/admin/camions/:id/pneus" element={<TruckTiresPage session={session} onSessionExpired={() => {}} />} /></Routes></MemoryRouter></AppProviders>);
    await user.click(await screen.findByRole("button", { name: "Modifier" }));
    const position = screen.getByLabelText("Position");
    await user.clear(position);
    await user.type(position, "AVANT_DROIT");
    await user.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Position déjà occupée");
    expect(position).toHaveValue("AVANT_DROIT");
  });
});
