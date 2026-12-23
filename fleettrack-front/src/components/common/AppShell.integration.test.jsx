import { describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AppProviders from "../../app/AppProviders";
import { createAppStore } from "../../app/store";
import { createAppQueryClient } from "../../app/queryClient";
import AppShell from "./AppShell";
import LandingPage from "../../pages/LandingPage";

describe("Admin shared UI state", () => {
  it("keeps table density after navigation between admin views", async () => {
    const user = userEvent.setup();
    const session = { user: { prenom: "Admin", email: "admin@example.test" } };
    render(
      <AppProviders store={createAppStore()} queryClient={createAppQueryClient()}>
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes><Route path="/admin" element={<AppShell role="ADMIN" session={session} onLogout={() => {}} />}>
            <Route index element={<h1>Dashboard</h1>} />
            <Route path="maintenance" element={<h1>Maintenance view</h1>} />
          </Route></Routes>
        </MemoryRouter>
      </AppProviders>,
    );
    await user.selectOptions(screen.getByRole("combobox", { name: /densité des tableaux/i }), "compact");
    expect(document.querySelector(".app-shell")).toHaveClass("density-compact");
    await user.click(screen.getByRole("link", { name: /maintenance/i }));
    expect(await screen.findByRole("heading", { name: "Maintenance view" })).toBeInTheDocument();
    expect(document.querySelector(".app-shell")).toHaveClass("density-compact");
  });

  it("returns to the public home page after logout", async () => {
    const user = userEvent.setup();
    const session = { user: { nom: "Admin", email: "admin@example.test" } };
    render(
      <AppProviders store={createAppStore()} queryClient={createAppQueryClient()}>
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes>
            <Route path="/admin" element={<AppShell role="ADMIN" session={session} onLogout={() => {}} />}>
              <Route index element={<h1>Dashboard</h1>} />
            </Route>
            <Route path="/" element={<LandingPage />} />
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    );

    await user.click(screen.getByRole("button", { name: /déconnexion/i }));

    expect(await screen.findByRole("heading", { name: /Pilotez votre flotte/i })).toBeInTheDocument();
  });
});
