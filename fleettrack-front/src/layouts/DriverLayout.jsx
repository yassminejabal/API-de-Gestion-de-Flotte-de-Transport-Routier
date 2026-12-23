import AppShell from "../components/common/AppShell";

export default function DriverLayout({ session, onLogout }) {
  return <AppShell role="CHAUFFEUR" session={session} onLogout={onLogout} />;
}
