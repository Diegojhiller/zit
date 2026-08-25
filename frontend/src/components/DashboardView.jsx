import React, { useState, useEffect } from 'react';

export default function DashboardView({ setView, backendUrl }) {
  const [stats, setStats] = useState({
    projectsCount: 0,
    linesCount: 0,
    researchersCount: 0,
    reagentsAlerts: 0
  });
  const [supplyAlerts, setSupplyAlerts] = useState([]);
  const [recentPublications, setRecentPublications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        // Fetch projects
        const projRes = await fetch(`${backendUrl}/api/projects`);
        const projects = await projRes.json();
        
        // Fetch lines
        const linesRes = await fetch(`${backendUrl}/api/lines`);
        const lines = await linesRes.json();

        // Fetch researchers
        const resRes = await fetch(`${backendUrl}/api/researchers`);
        const researchers = await resRes.json();

        // Fetch AI supply alerts
        const alertsRes = await fetch(`${backendUrl}/api/ai/supply-chain`);
        const alerts = await alertsRes.json();

        // Fetch publications
        const pubRes = await fetch(`${backendUrl}/api/publications`);
        const publications = await pubRes.json();

        setStats({
          projectsCount: projects.filter(p => p.status === 'execution').length,
          linesCount: lines.length,
          linesAtRisk: lines.filter(l => l.status === 'at_risk').length,
          researchersCount: researchers.filter(r => !r.is_retired).length,
          reagentsAlerts: alerts.length
        });

        setSupplyAlerts(alerts);
        setRecentPublications(publications.slice(0, 3));
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [backendUrl]);

  if (loading) {
    return <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>Cargando Panel de Gestión...</div>;
  }

  return (
    <div>
      <div className="header-actions">
        <div>
          <h2 className="title-gradient">Panel de Control General</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Centro de Investigación y Transferencia Formosa (CIT Formosa)
          </p>
        </div>
        <span style={{ fontSize: '0.9rem', color: 'var(--primary)', fontWeight: '600' }}>
          Actualizado: Hoy, {new Date().toLocaleDateString('es-AR')}
        </span>
      </div>

      {/* AI Logistics Alerts Panel */}
      {supplyAlerts.length > 0 && (
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem', color: 'var(--warning)', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            ⚠️ Alertas Críticas de Logística (Agente IA)
          </h3>
          {supplyAlerts.map(alert => (
            <div key={alert.budgetId} className="alert-box">
              <span className="alert-icon">📦</span>
              <div className="alert-message">
                <strong>{alert.alertMessage}</strong>
                <br />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Insumo: {alert.reagentName} ({alert.leadTime} días entrega) | Demora estimada: {alert.delayDays} días.
                </span>
                <br />
                <span className="alert-action" onClick={() => setView('budget')}>
                  {alert.suggestedAction}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="dashboard-grid">
        <div className="glass-card stat-card" onClick={() => setView('projects')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">Proyectos en Ejecución</span>
            <span className="stat-value">{stats.projectsCount}</span>
          </div>
          <span className="stat-icon icon-cyan">🔬</span>
        </div>

        <div className="glass-card stat-card" onClick={() => setView('lines')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">Líneas de Investigación</span>
            <span className="stat-value">{stats.linesCount}</span>
            {stats.linesAtRisk > 0 && (
              <span style={{ fontSize: '0.75rem', color: 'var(--warning)', fontWeight: '600' }}>
                ⚠️ {stats.linesAtRisk} en riesgo de continuidad
              </span>
            )}
          </div>
          <span className="stat-icon icon-purple">🧬</span>
        </div>

        <div className="glass-card stat-card" onClick={() => setView('researchers')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">Investigadores Activos</span>
            <span className="stat-value">{stats.researchersCount}</span>
          </div>
          <span className="stat-icon icon-green">🧑‍🔬</span>
        </div>

        <div className="glass-card stat-card" onClick={() => setView('budget')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">Alertas Suministro</span>
            <span className="stat-value" style={{ color: stats.reagentsAlerts > 0 ? 'var(--warning)' : 'inherit' }}>
              {stats.reagentsAlerts}
            </span>
          </div>
          <span className="stat-icon icon-orange">✈️</span>
        </div>
      </div>

      {/* Detail Layout */}
      <div className="dashboard-detail-layout">
        {/* Left Side: General Overview and Quick Metrics */}
        <div className="glass-card">
          <div className="panel-header">
            <h3 className="panel-title"><span>📊</span> Estado de Transferencia e Impacto Territorial</h3>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.5rem' }}>
            El CIT Formosa promueve el desarrollo agropecuario y tecnológico local. 
            El 75% de las investigaciones activas se centran en dar respuesta directa a problemáticas ganaderas y agrícolas articuladas con el <strong>Ministerio de la Producción y Ambiente</strong> y el <strong>SENASA</strong>.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                <span>Transferencia Tecnológica (Lista para transferir / Licenciada)</span>
                <span style={{ fontWeight: 'bold', color: 'var(--success)' }}>80% de avance</span>
              </div>
              <div className="progress-bar-container">
                <div className="progress-bar" style={{ width: '80%', background: 'var(--success)' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                <span>Retención del Conocimiento (Líneas activas con director mentor formado)</span>
                <span style={{ fontWeight: 'bold', color: 'var(--primary)' }}>80% de cobertura</span>
              </div>
              <div className="progress-bar-container">
                <div className="progress-bar" style={{ width: '80%' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                <span>Trazabilidad de Convenios con Proyectos de Investigación</span>
                <span style={{ fontWeight: 'bold', color: 'var(--secondary)' }}>95% vinculados</span>
              </div>
              <div className="progress-bar-container">
                <div className="progress-bar" style={{ width: '95%', background: 'linear-gradient(90deg, var(--primary), var(--secondary))' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Recent activity & Publications */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="panel-header">
            <h3 className="panel-title"><span>📝</span> Publicaciones Recientes</h3>
          </div>
          {recentPublications.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No hay publicaciones científicas cargadas aún.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {recentPublications.map(pub => (
                <div key={pub.id} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: '600', color: '#fff', marginBottom: '0.25rem' }}>{pub.title}</h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    DOI: {pub.doi || 'Sin DOI'} | Fecha: {pub.publication_date}
                  </p>
                </div>
              ))}
              <button className="btn btn-secondary" onClick={() => setView('publications')} style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem', padding: '0.5rem' }}>
                Ver Repositorio Bibliográfico
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
