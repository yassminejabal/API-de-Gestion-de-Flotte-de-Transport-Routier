import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AppProviders from "../app/AppProviders";
import { createAppStore } from "../app/store";
import { createAppQueryClient } from "../app/queryClient";
import { server } from "../test/server";
import TripsPage from "./TripsPage";

describe("TripsPage end-of-trip flow", () => {
  it("reads an assigned trip, submits measurements, and displays server-confirmed values after refetch", async () => {
    const user = userEvent.setup();
    const tripId = "trip-42";
    let confirmedTrip = {
      _id: tripId,
      statut: "EN_COURS",
      pointDepart: "Rabat",
      pointArrivee: "Casa",
      kilometrageDepart: 1200,
      chauffeur: { prenom: "Karim", nom: "Test" },
      camion: { immatriculation: "AA-123" },
      remorque: { immatriculation: "BB-456" },
    };
    server.use(
      http.get("http://localhost:5000/api/trajets/mes-trajets", () => HttpResponse.json({ data: { trajets: [confirmedTrip] } })),
      http.patch(`http://localhost:5000/api/trajets/${tripId}/terminer`, async ({ request }) => {
        const body = await request.json();
        confirmedTrip = { ...confirmedTrip, ...body, coutCarburant: 39, statut: "TERMINE" };
        return HttpResponse.json({ data: { trajet: confirmedTrip } });
      }),
    );
    const session = { token: "mock-session-token", scope: "driver-42:session-1", user: { role: "CHAUFFEUR" } };
    render(
      <AppProviders store={createAppStore()} queryClient={createAppQueryClient()}>
        <MemoryRouter initialEntries={["/chauffeur/trajets"]}>
          <Routes>
            <Route path="/chauffeur/trajets" element={<TripsPage session={session} role="CHAUFFEUR" onSessionExpired={() => {}} />} />
            <Route path="/chauffeur/trajets/:id" element={<TripsPage session={session} role="CHAUFFEUR" onSessionExpired={() => {}} />} />
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    );

    await user.click(await screen.findByRole("link", { name: "Détail" }));
    expect(screen.getByLabelText(/Kilométrage au départ/i)).toHaveValue(1200);
    await user.type(screen.getByLabelText(/Kilométrage à l’arrivée/i), "1450");
    await user.type(screen.getByLabelText(/Gasoil consommé/i), "30");
    await user.click(screen.getByRole("button", { name: /Clôturer/i }));

    expect(await screen.findByText(/Trajet a été clôturé|trajet a été clôturé/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("1450 km")).toBeInTheDocument());
    expect(screen.getByText("30 L")).toBeInTheDocument();
    expect(screen.getByText(/39/)).toBeInTheDocument();
  });
});
