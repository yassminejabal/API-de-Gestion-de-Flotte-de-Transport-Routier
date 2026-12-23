import { useNavigate } from "react-router-dom";

const steps = [
  {
    title: "Connexion sécurisée",
    description: "Chaque utilisateur se connecte avec son email et son mot de passe. Le serveur vérifie l'identité et le rôle.",
  },
  {
    title: "Gestion des chauffeurs",
    description: "L'administrateur crée, modifie et suspend les comptes chauffeur depuis une liste claire.",
  },
  {
    title: "Gestion des camions",
    description: "Ajout, modification et archivage des véhicules, avec leur statut visible en permanence.",
  },
  {
    title: "Suivi des trajets",
    description: "Chaque chauffeur retrouve ses trajets dans son propre espace.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  function scrollToSection(sectionId) {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="landing-page" dir="ltr">
      <header className="landing-header">
        <a className="landing-brand" href="/" aria-label="Accueil FleetTrackPRO">
          <span className="landing-brand-mark" aria-hidden="true">▰</span>
          <span>FleetTrack<strong>PRO</strong></span>
        </a>

        <nav className="landing-nav" aria-label="Navigation principale">
          <button type="button" onClick={() => scrollToSection("fonctionnalites")}>Fonctionnalités</button>
          <button type="button" onClick={() => scrollToSection("roles")}>Rôles</button>
          <button type="button" onClick={() => scrollToSection("parcours")}>Comment ça marche</button>
        </nav>

        <button className="landing-login-button" type="button" onClick={() => navigate("/login")}>
          Connexion
        </button>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <p className="landing-kicker">GESTION DE FLOTTES</p>
          <h1>Pilotez votre flotte,<br /><span>de la route au bureau.</span></h1>
          <p className="landing-lead">
            Chauffeurs, camions et trajets réunis sur une seule plateforme
            sécurisée, avec un espace adapté à chaque rôle.
          </p>
          <button className="landing-primary-button" type="button" onClick={() => navigate("/login")}>
            Se connecter
          </button>
        </div>

        <div className="landing-status-card" aria-label="Exemple de statut de trajet">
          <div className="landing-status-head">
            <span className="landing-status-dot" />
            <strong>En cours</strong>
          </div>
          <p>Camion · trajet en cours</p>
          <div className="landing-progress" aria-hidden="true"><span /></div>
        </div>
        <div className="landing-route-line" aria-hidden="true" />
      </section>

      <section className="landing-section" id="parcours">
        <p className="landing-section-kicker">COMMENT ÇA MARCHE</p>
        <h2>Un parcours simple, étape par étape</h2>
        <div className="landing-steps">
          {steps.map((step, index) => (
            <article className={`landing-step-card landing-step-${index + 1}`} key={step.title}>
              <span className="landing-step-number">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
          <div className="landing-timeline" aria-hidden="true" />
        </div>
      </section>

      <section className="landing-section landing-roles" id="roles">
        <p className="landing-section-kicker">RÔLES</p>
        <h2>Un espace pour chaque métier</h2>
        <div className="landing-role-grid">
          <article className="landing-role-card">
            <h3>Administrateur</h3>
            <p>Pilote la flotte et les équipes.</p>
            <ul>
              <li>Gère les utilisateurs et les chauffeurs</li>
              <li>Gère les camions et leurs statuts</li>
              <li>Suit les ressources de la flotte</li>
            </ul>
          </article>
          <article className="landing-role-card">
            <h3>Chauffeur</h3>
            <p>Accède uniquement à son espace.</p>
            <ul>
              <li>Consulte ses trajets</li>
              <li>Suit ses missions assignées</li>
              <li>N'accède pas à l'administration</li>
            </ul>
          </article>
        </div>
      </section>

      <section className="landing-section landing-benefits" id="fonctionnalites">
        <p className="landing-section-kicker">POURQUOI FLEETTRACKPRO</p>
        <h2>Conçu pour aller à l'essentiel</h2>
        <div className="landing-benefit-grid">
          <article><h3>Sécurisé</h3><p>Authentification et accès contrôlés par rôle.</p></article>
          <article><h3>Accès par rôle</h3><p>Chaque profil voit uniquement les informations qui le concernent.</p></article>
          <article><h3>Simple à utiliser</h3><p>Une interface claire, adaptée au bureau et au mobile.</p></article>
        </div>
      </section>

      <section className="landing-cta">
        <div>
          <h2>Prêt à prendre la route ?</h2>
          <p>Connectez-vous pour accéder à votre espace FleetTrackPRO.</p>
        </div>
        <button className="landing-dark-button" type="button" onClick={() => navigate("/login")}>
          Connexion
        </button>
      </section>

      <footer className="landing-footer">
        <span>FleetTrackPRO · Transport · Youssoufia</span>
        <span>2026</span>
      </footer>
    </main>
  );
}
