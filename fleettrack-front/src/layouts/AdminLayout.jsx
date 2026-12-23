import AppShell from "../components/common/AppShell";

export default function AdminLayout({ session, onLogout }) {
  return <AppShell role="ADMIN" session={session} onLogout={onLogout} />;
}
