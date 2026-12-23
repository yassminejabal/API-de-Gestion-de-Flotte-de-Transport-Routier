import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MissionReportForm from "./MissionReportForm";

function KeyedForm({ tripId, onSubmit }) {
  return <MissionReportForm key={tripId} tripId={tripId} departureKm={100} onSubmit={onSubmit} />;
}

describe("MissionReportForm", () => {
  it("rejects arrival at or before departure without calling the API and focuses the field", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<MissionReportForm tripId="trip-1" departureKm={100} onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText(/Kilométrage à l’arrivée/i), "100");
    await user.type(screen.getByLabelText(/Gasoil consommé/i), "30");
    await user.click(screen.getByRole("button", { name: /Clôturer/i }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/Kilométrage à l’arrivée/i)).toHaveFocus();
    expect(screen.getByText(/doit dépasser/i)).toBeInTheDocument();
  });

  it("keeps values after server errors and resets only after server confirmation", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn()
      .mockResolvedValueOnce({ fieldErrors: { kilometrageArrivee: "Valeur refusée par le serveur." } })
      .mockResolvedValueOnce({ ok: true, trip: { kilometrageDepart: 120 } });
    render(<MissionReportForm tripId="trip-1" departureKm={100} onSubmit={onSubmit} />);
    const arrival = screen.getByLabelText(/Kilométrage à l’arrivée/i);
    await user.type(arrival, "150");
    await user.type(screen.getByLabelText(/Gasoil consommé/i), "30");
    await user.click(screen.getByRole("button", { name: /Clôturer/i }));
    expect(await screen.findByText("Valeur refusée par le serveur.")).toBeInTheDocument();
    expect(arrival).toHaveValue(150);
    await user.click(screen.getByRole("button", { name: /Clôturer/i }));
    expect(arrival).toHaveValue(null);
    expect(screen.getByLabelText(/Kilométrage au départ/i)).toHaveValue(120);
  });

  it("resets form state when the keyed trip changes", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const view = render(<KeyedForm tripId="trip-1" onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText(/Kilométrage à l’arrivée/i), "150");
    view.rerender(<KeyedForm tripId="trip-2" onSubmit={onSubmit} />);
    expect(screen.getByLabelText(/Kilométrage à l’arrivée/i)).toHaveValue(null);
  });
});
