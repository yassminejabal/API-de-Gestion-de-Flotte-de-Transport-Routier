import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { selectTableDensity, setTableDensity } from "../../features/ui/uiSlice";
import { useLanguage } from "../../app/LanguageContext";

const adminLinks = [
  { to: "/admin", label: "Accueil", end: true, icon: "⌂" },
  { to: "/admin/users", label: "Utilisateurs", icon: "♙" },
  { to: "/admin/trucks", label: "Camions", icon: "▰" },
  { to: "/admin/trailers", label: "Remorques", icon: "▱" },
  { to: "/admin/tires", label: "Pneus", icon: "◉" },
  { to: "/admin/trajets", label: "Trajets", icon: "⇢" },
  { to: "/admin/maintenance", label: "Maintenance", icon: "⚙" },
  { to: "/admin/analytics", label: "Rapports et analyses", icon: "◌" },
];

const driverLinks = [
  { to: "/driver", label: "Accueil", end: true, icon: "⌂" },
  { to: "/chauffeur/trajets", label: "Mes trajets", icon: "⇢" },
];

function getUserInitials(user) {
  return `${user.prenom?.[0] || ""}${user.nom?.[0] || user.email?.[0] || "U"}`.toUpperCase();
}

export default function AppShell({ role, session, onLogout }) {
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const tableDensity = useSelector(selectTableDensity);
  const isAdmin = role === "ADMIN";
  const links = isAdmin ? adminLinks : driverLinks;
  const rootPath = isAdmin ? "/admin" : "/chauffeur";
  const displayName = [session.user.prenom, session.user.nom]
    .filter(Boolean)
    .join(" ") || session.user.email;

  function handleLogout() {
    onLogout();
    navigate("/", { replace: true });
  }

  return (
    <div className={`app-shell density-${tableDensity}`}>
      <aside className="sidebar">
        <NavLink className="brand" to={rootPath}>
          <span className="brand-mark" aria-hidden="true">▰</span>
          <span>FleetTrack<strong>PRO</strong></span>
        </NavLink>

        <p className="sidebar-label">{t(isAdmin ? "ADMINISTRATION" : "MON ESPACE")}</p>

        <nav className="sidebar-nav" aria-label="Navigation principale">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
            >
              <span className="nav-icon" aria-hidden="true">{link.icon}</span>
              <span>{t(link.label)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-footer-dot" />
          <span>FleetTrackPRO</span>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-title">
            <span className="topbar-mobile-brand">FleetTrackPRO</span>
            <strong>{t(isAdmin ? "Tableau de bord" : "Mon espace")}</strong>
          </div>
          <div className="account-menu">
            <label className="density-control language-control">
              <span>{language === "ar" ? "اللغة" : language === "en" ? "Language" : "Langue"}</span>
              <select aria-label={language === "ar" ? "اللغة" : language === "en" ? "Language" : "Langue"} value={language} onChange={(event) => setLanguage(event.target.value)}>
                <option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option>
              </select>
            </label>
            {isAdmin && (
              <label className="density-control">
                <span>{t("Densité")}</span>
                <select
                  aria-label={t("Densité des tableaux")}
                  value={tableDensity}
                  onChange={(event) => dispatch(setTableDensity(event.target.value))}
                >
                  <option value="comfortable">{t("Confortable")}</option>
                  <option value="compact">{t("Compacte")}</option>
                </select>
              </label>
            )}
            <span className="avatar" aria-hidden="true">{getUserInitials(session.user)}</span>
            <span className="account-copy">
              <strong>{displayName}</strong>
              <small>{t(isAdmin ? "Administrateur" : "Chauffeur")}</small>
            </span>
            <button className="logout-button" onClick={handleLogout} type="button">
              <span aria-hidden="true">⇥</span>
              <span>{t("Déconnexion")}</span>
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
