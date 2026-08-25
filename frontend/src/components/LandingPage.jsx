import React from 'react';

export default function LandingPage({ onSelectRole }) {
  const roles = [
    {
      id: 'admin',
      title: 'Administrador de Gestión',
      description: 'Acceso total para gestionar líneas de investigación, registrar personal, y autorizar presupuestos consolidados.',
      icon: '⚙️',
      color: 'var(--primary)'
    },
    {
      id: 'director',
      title: 'Director de Proyecto / Mentor',
      description: 'Acceso para formular metas, revisar y firmar informes de avance de becarios, e iniciar agentes de emparejamiento IA.',
      icon: '👨‍🔬',
      color: 'var(--secondary)'
    },
    {
      id: 'scholar',
      title: 'Investigador / Becario',
      description: 'Acceso para redactar cronogramas, registrar publicaciones científicas con DOI, y presentar informes periódicos.',
      icon: '🧬',
      color: 'var(--success)'
    }
  ];

  return (
    <div className="landing-container">
      {/* Background decoration elements */}
      <div className="landing-glow landing-glow-1"></div>
      <div className="landing-glow landing-glow-2"></div>

      <header className="landing-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '1.8rem' }}>🧬</span>
          <span style={{ fontWeight: 'bold', fontSize: '1.25rem', color: '#fff', letterSpacing: '-0.5px' }}>CIT Formosa</span>
        </div>
        <span className="landing-badge">CONICET | IPF</span>
      </header>

      <main className="landing-hero">
        <span className="hero-sub">Plataforma Estratégica CIT Nexus</span>
        <h1 className="hero-title">
          Gestión Integral del Conocimiento <br />
          <span style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Científico y Tecnológico
          </span>
        </h1>
        <p className="hero-description">
          El Centro de Investigación y Transferencia Formosa (con más de 40 años de trayectoria desde su origen en 1978) 
          centraliza sus líneas de investigación, planes operativos, producción científica y convenios para asegurar 
          la continuidad de la excelencia e innovación al servicio del desarrollo territorial.
        </p>

        {/* Portals Split Layout */}
        <div className="portals-grid">
          {/* Left Portal: Internal Roles Management */}
          <div className="portal-card internal-gate">
            <h2 className="portal-title"><span>🔐</span> Portal Científico y Administrativo</h2>
            <p className="portal-subtitle">Seleccione su rol asignado para ingresar a la plataforma de gestión:</p>
            
            <div className="roles-list">
              {roles.map(r => (
                <div 
                  key={r.id} 
                  className="role-select-card" 
                  onClick={() => onSelectRole(r.id)}
                  style={{ borderLeft: `3px solid ${r.color}` }}
                >
                  <span className="role-icon" style={{ backgroundColor: `${r.color}15`, color: r.color }}>
                    {r.icon}
                  </span>
                  <div style={{ textAlign: 'left' }}>
                    <h3 className="role-title-text">{r.title}</h3>
                    <p className="role-desc-text">{r.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Portal: External Public Catalog */}
          <div className="portal-card public-gate" onClick={() => onSelectRole('public')}>
            <div className="public-gate-content">
              <span className="public-icon">🟢</span>
              <h2 className="portal-title">Portal de Difusión Abierto</h2>
              <p className="portal-subtitle" style={{ maxWidth: '320px', margin: '0 auto 1.5rem auto' }}>
                Acceso libre para pequeños productores locales, empresas y ciudadanos. 
                Explore servicios de diagnóstico, tecnologías listas para transferir y papers publicados.
              </p>
              <button className="btn btn-primary" style={{ alignSelf: 'center' }}>
                Ingresar como Visitante Externo
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="landing-footer">
        <p>© 2026 Centro de Investigación y Transferencia Formosa. Fortaleciendo el NEA argentino.</p>
      </footer>
    </div>
  );
}
