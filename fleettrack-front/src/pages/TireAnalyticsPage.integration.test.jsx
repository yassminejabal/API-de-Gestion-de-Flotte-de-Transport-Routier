import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AppProviders from "../app/AppProviders";
import { createAppStore } from "../app/store";
import { createAppQueryClient } from "../app/queryClient";
import { server } from "../test/server";
import TireAnalyticsPage from "./TireAnalyticsPage";

describe("TireAnalyticsPage independent cards", () => {
  it("keeps successful analytics visible and retries only a failed card", async () => {
    const user = userEvent.setup();
    let utilizationAvailable = false;
    let utilizationCalls = 0;
    server.use(
      http.get("http://localhost:5000/api/v2/analytics/tires/health-matrix", () => HttpResponse.json({ data: [{ _id: "AVANT", nombrePneus: 4 }] })),
      http.get("http://localhost:5000/api/v2/analytics/drivers/eco-performance", () => HttpResponse.json({ message: "missing" }, { status: 404 })),
      http.get("http://localhost:5000/api/v2/analytics/trips/financial-esg", () => HttpResponse.json({ data: { marge: 1200, carburantLitres: 90 } })),
      http.get("http://localhost:5000/api/v2/analytics/fleet/utilization-trends", () => {
        utilizationCalls += 1;
        return utilizationAvailable
          ? HttpResponse.json({ data: { tauxUtilisation: 0.7 } })
          : HttpResponse.json({ message: "temporary" }, { status: 500 });
      }),
    );
    const session = { token: "mock-token", scope: "admin-a:session-1" };
    render(
      <AppProviders store={createAppStore()} queryClient={createAppQueryClient()}>
        <MemoryRouter><TireAnalyticsPage session={session} onSessionExpired={() => {}} /></MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByText(/AVANT/)).toBeInTheDocument();
    expect(screen.getByText(/Cette fonction n’est pas fournie/)).toBeInTheDocument();
    const utilizationCard = screen.getByRole("heading", { name: /Utilisation et immobilisation/i }).closest("section");
    expect(await within(utilizationCard).findByRole("alert")).toBeInTheDocument();
    const callsBeforeRetry = utilizationCalls;
    utilizationAvailable = true;
    await user.click(within(utilizationCard).getByRole("button", { name: "Réessayer" }));
    await waitFor(() => expect(within(utilizationCard).getByText(/tauxUtilisation/)).toBeInTheDocument());
    expect(utilizationCalls).toBe(callsBeforeRetry + 1);
    expect(screen.getByText(/AVANT/)).toBeInTheDocument();
  });

  it("honors a 429 Retry-After countdown and waits for an explicit retry", async () => {
    const user = userEvent.setup();
    let quotaCalls = 0;
    server.use(
      http.get("http://localhost:5000/api/v2/analytics/tires/health-matrix", () => HttpResponse.json({ data: [] })),
      http.get("http://localhost:5000/api/v2/analytics/drivers/eco-performance", () => HttpResponse.json({ data: [] })),
      http.get("http://localhost:5000/api/v2/analytics/trips/financial-esg", () => HttpResponse.json({ data: {} })),
      http.get("http://localhost:5000/api/v2/analytics/fleet/utilization-trends", () => {
        quotaCalls += 1;
        return quotaCalls === 1
          ? HttpResponse.json({ message: "Quota dépassé" }, { status: 429, headers: { "Retry-After": "1" } })
          : HttpResponse.json({ data: { utilization: 0.6 } });
      }),
    );
    const session = { token: "mock-token", scope: "admin-quota:session-1" };
    render(<AppProviders store={createAppStore()} queryClient={createAppQueryClient()}><MemoryRouter><TireAnalyticsPage session={session} onSessionExpired={() => {}} /></MemoryRouter></AppProviders>);
    const card = screen.getByRole("heading", { name: /Utilisation et immobilisation/i }).closest("section");
    const retry = await within(card).findByRole("button", { name: /Réessayer dans/i });
    expect(retry).toBeDisabled();
    expect(within(card).getByRole("alert")).toHaveTextContent(/Réessayez dans environ 1 seconde/);
    await waitFor(() => expect(within(card).getByRole("button", { name: "Réessayer" })).toBeEnabled(), { timeout: 2500 });
    await user.click(within(card).getByRole("button", { name: "Réessayer" }));
    await waitFor(() => expect(within(card).getByText(/utilization/)).toBeInTheDocument());
    expect(quotaCalls).toBe(2);
  });
});
