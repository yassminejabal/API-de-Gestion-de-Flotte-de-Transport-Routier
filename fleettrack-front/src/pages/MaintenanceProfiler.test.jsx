import { Profiler, memo, useCallback, useMemo, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MaintenanceAlertListView } from "../features/maintenance/MaintenanceAlertList";

const sourceAlerts = [
  { id: "alert-1", title: "Pneu PN-1", subtitle: "AA-100 · AVANT", severity: "CRITIQUE" },
  { id: "alert-2", title: "Camion AA-200", subtitle: "Maintenance périodique", severity: "A_SURVEILLER" },
];

function ProfiledAlertList({ alerts, selectedId, onSelect, onProfile }) {
  return <Profiler id="alert-list" onRender={(_id, phase) => onProfile(phase)}><MaintenanceAlertListView alerts={alerts} selectedId={selectedId} onSelect={onSelect} /></Profiler>;
}

const MemoizedProfiledAlertList = memo(ProfiledAlertList);

function ProfilerProbe({ memoizeData, memoizeCallback, memoizeComponent, onProfile }) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const stableAlerts = useMemo(() => sourceAlerts.map((alert) => ({ ...alert })), []);
  const unstableAlerts = sourceAlerts.map((alert) => ({ ...alert }));
  const stableSelect = useCallback((id) => setSelectedId(id), []);
  const unstableSelect = (id) => setSelectedId(id);
  return (
    <>
      {memoizeComponent
        ? <MemoizedProfiledAlertList alerts={memoizeData ? stableAlerts : unstableAlerts} selectedId={selectedId} onSelect={memoizeCallback ? stableSelect : unstableSelect} onProfile={onProfile} />
        : <ProfiledAlertList alerts={memoizeData ? stableAlerts : unstableAlerts} selectedId={selectedId} onSelect={memoizeCallback ? stableSelect : unstableSelect} onProfile={onProfile} />}
      <button type="button" onClick={() => setHelpOpen((open) => !open)}>Ouvrir l’aide</button>
      {helpOpen && <p>Aide ouverte</p>}
    </>
  );
}

describe("Maintenance memoization Profiler", () => {
  it.each([
    [true, true, true, 0, "useMemo + useCallback + memo"],
    [false, true, true, 1, "sans useMemo"],
    [true, false, true, 1, "sans useCallback"],
    [true, true, false, 1, "sans memo"],
  ])("compares list commits for the same help-panel click: %s", async (memoizeData, memoizeCallback, memoizeComponent, expectedAdditionalCommits) => {
    const user = userEvent.setup();
    const profiledPhases = [];
    const onProfile = vi.fn((_phase) => profiledPhases.push(_phase));
    render(<ProfilerProbe memoizeData={memoizeData} memoizeCallback={memoizeCallback} memoizeComponent={memoizeComponent} onProfile={onProfile} />);
    const before = profiledPhases.length;
    await user.click(screen.getByRole("button", { name: "Ouvrir l’aide" }));
    expect(await screen.findByText("Aide ouverte")).toBeInTheDocument();
    await waitFor(() => expect(profiledPhases.length - before).toBe(expectedAdditionalCommits));
  });
});
